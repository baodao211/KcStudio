use std::{
    io::{Read, Write},
    sync::{
        atomic::{AtomicBool, Ordering},
        mpsc::{self, Receiver, RecvTimeoutError, Sender},
        Arc, Mutex,
    },
    thread::{self, JoinHandle},
    time::{Duration, SystemTime, UNIX_EPOCH},
};

use serde::Serialize;
use tauri::{AppHandle, Emitter, State};

const SIMULATOR_PORT: &str = "simulator://kcbot";
const DATA_EVENT: &str = "serial://data";
const STATE_EVENT: &str = "serial://state";

#[derive(Clone, Serialize)]
pub struct SerialPortInfo {
    port_name: String,
    port_type: String,
}

#[derive(Clone, Serialize)]
struct SerialData {
    port_name: String,
    text: String,
    received_at_ms: u64,
}

#[derive(Clone, Serialize)]
struct SerialState {
    connected: bool,
    port_name: Option<String>,
    error: Option<String>,
}

enum Outbound {
    Data(Vec<u8>),
    Stop,
}

struct Connection {
    port_name: String,
    app: AppHandle,
    stop: Arc<AtomicBool>,
    outbound: Sender<Outbound>,
    workers: Vec<JoinHandle<()>>,
}

#[derive(Default)]
pub struct SerialManager {
    connection: Mutex<Option<Connection>>,
}

impl SerialManager {
    pub(crate) fn disconnect(&self) -> Result<Option<String>, String> {
        let connection = self.connection.lock().map_err(|e| e.to_string())?.take();
        let Some(connection) = connection else {
            return Ok(None);
        };
        connection.stop.store(true, Ordering::Relaxed);
        let _ = connection.outbound.send(Outbound::Stop);
        let mut errors = Vec::new();
        for worker in connection.workers {
            if worker.join().is_err() {
                errors.push("serial worker panicked".to_string());
            }
        }
        emit_state(
            &connection.app,
            false,
            Some(connection.port_name.clone()),
            None,
        );
        if errors.is_empty() {
            Ok(Some(connection.port_name))
        } else {
            Err(errors.join("; "))
        }
    }
}

impl Drop for SerialManager {
    fn drop(&mut self) {
        if let Ok(slot) = self.connection.get_mut() {
            if let Some(connection) = slot.take() {
                connection.stop.store(true, Ordering::Relaxed);
                let _ = connection.outbound.send(Outbound::Stop);
                for worker in connection.workers {
                    let _ = worker.join();
                }
            }
        }
    }
}

#[tauri::command]
pub fn list_serial_ports() -> Result<Vec<SerialPortInfo>, String> {
    let mut ports = serialport::available_ports()
        .map_err(|e| format!("Could not list serial ports: {e}"))?
        .into_iter()
        .map(|port| SerialPortInfo {
            port_name: port.port_name,
            port_type: "serial".to_string(),
        })
        .collect::<Vec<_>>();
    ports.push(SerialPortInfo {
        port_name: SIMULATOR_PORT.to_string(),
        port_type: "simulator".to_string(),
    });
    Ok(ports)
}

#[tauri::command]
pub fn connect_serial(
    state: State<'_, SerialManager>,
    app: AppHandle,
    port_name: String,
    baud_rate: u32,
) -> Result<(), String> {
    state.disconnect()?;
    if port_name == SIMULATOR_PORT {
        start_simulator(&state, app, port_name)
    } else {
        start_device(&state, app, port_name, baud_rate)
    }
}

#[tauri::command]
pub fn disconnect_serial(state: State<'_, SerialManager>) -> Result<(), String> {
    state.disconnect()?;
    Ok(())
}

#[tauri::command]
pub fn send_serial_data(state: State<'_, SerialManager>, data: String) -> Result<(), String> {
    let guard = state.connection.lock().map_err(|e| e.to_string())?;
    let connection = guard
        .as_ref()
        .ok_or_else(|| "No serial connection".to_string())?;
    connection
        .outbound
        .send(Outbound::Data(data.into_bytes()))
        .map_err(|_| "Serial connection has stopped".to_string())
}

fn start_simulator(state: &SerialManager, app: AppHandle, port_name: String) -> Result<(), String> {
    let stop = Arc::new(AtomicBool::new(false));
    let worker_stop = Arc::clone(&stop);
    let (outbound, receiver) = mpsc::channel();
    let event_app = app.clone();
    let event_port = port_name.clone();
    let worker = thread::Builder::new()
        .name("kcbot-simulator".into())
        .spawn(move || simulator_loop(receiver, worker_stop, event_app, event_port))
        .map_err(|e| format!("Could not start simulator: {e}"))?;
    set_connection(
        state,
        Connection {
            port_name: port_name.clone(),
            app: app.clone(),
            stop,
            outbound,
            workers: vec![worker],
        },
    )?;
    emit_state(&app, true, Some(port_name), None);
    Ok(())
}

fn start_device(
    state: &SerialManager,
    app: AppHandle,
    port_name: String,
    baud_rate: u32,
) -> Result<(), String> {
    let mut writer = serialport::new(&port_name, baud_rate)
        .timeout(Duration::from_millis(100))
        .open()
        .map_err(|e| format!("Could not open {port_name}: {e}"))?;
    let mut reader = writer
        .try_clone()
        .map_err(|e| format!("Could not clone {port_name}: {e}"))?;
    let stop = Arc::new(AtomicBool::new(false));
    let reader_stop = Arc::clone(&stop);
    let reader_app = app.clone();
    let reader_port = port_name.clone();
    let reader_worker = thread::Builder::new()
        .name("serial-reader".into())
        .spawn(move || {
            let mut buffer = [0_u8; 1024];
            while !reader_stop.load(Ordering::Relaxed) {
                match reader.read(&mut buffer) {
                    Ok(0) => continue,
                    Ok(count) => emit_data(
                        &reader_app,
                        &reader_port,
                        String::from_utf8_lossy(&buffer[..count]).into_owned(),
                    ),
                    Err(e)
                        if e.kind() == std::io::ErrorKind::TimedOut
                            || e.kind() == std::io::ErrorKind::WouldBlock =>
                    {
                        continue
                    }
                    Err(e) => {
                        reader_stop.store(true, Ordering::Relaxed);
                        emit_state(
                            &reader_app,
                            false,
                            Some(reader_port.clone()),
                            Some(format!("Serial read failed: {e}")),
                        );
                        break;
                    }
                }
            }
        })
        .map_err(|e| format!("Could not start serial reader: {e}"))?;
    let writer_stop = Arc::clone(&stop);
    let writer_app = app.clone();
    let writer_port = port_name.clone();
    let (outbound, receiver) = mpsc::channel();
    let writer_worker = match thread::Builder::new()
        .name("serial-writer".into())
        .spawn(move || writer_loop(&mut writer, receiver, writer_stop, writer_app, writer_port))
    {
        Ok(worker) => worker,
        Err(e) => {
            stop.store(true, Ordering::Relaxed);
            let _ = reader_worker.join();
            return Err(format!("Could not start serial writer: {e}"));
        }
    };
    set_connection(
        state,
        Connection {
            port_name: port_name.clone(),
            app: app.clone(),
            stop,
            outbound,
            workers: vec![reader_worker, writer_worker],
        },
    )?;
    emit_state(&app, true, Some(port_name), None);
    Ok(())
}

fn writer_loop(
    port: &mut Box<dyn serialport::SerialPort>,
    receiver: Receiver<Outbound>,
    stop: Arc<AtomicBool>,
    app: AppHandle,
    port_name: String,
) {
    while !stop.load(Ordering::Relaxed) {
        match receiver.recv_timeout(Duration::from_millis(100)) {
            Ok(Outbound::Data(data)) => {
                if let Err(e) = port.write_all(&data) {
                    stop.store(true, Ordering::Relaxed);
                    emit_state(
                        &app,
                        false,
                        Some(port_name.clone()),
                        Some(format!("Serial write failed: {e}")),
                    );
                    break;
                }
            }
            Ok(Outbound::Stop) | Err(RecvTimeoutError::Disconnected) => break,
            Err(RecvTimeoutError::Timeout) => continue,
        }
    }
}

fn simulator_loop(
    receiver: Receiver<Outbound>,
    stop: Arc<AtomicBool>,
    app: AppHandle,
    port_name: String,
) {
    let mut tick = 0_u32;
    while !stop.load(Ordering::Relaxed) {
        match receiver.recv_timeout(Duration::from_millis(1000)) {
            Ok(Outbound::Data(data)) => {
                let command = String::from_utf8_lossy(&data).into_owned();
                emit_data(&app, &port_name, format!("{command}\r\n"));
                emit_data(&app, &port_name, "[KCBot] ACK\r\n".to_string());
            }
            Ok(Outbound::Stop) | Err(RecvTimeoutError::Disconnected) => break,
            Err(RecvTimeoutError::Timeout) => {
                let distance = 20 + (tick % 31);
                emit_data(
                    &app,
                    &port_name,
                    format!("[KCBot] distance_cm={distance}\r\n"),
                );
                tick = tick.wrapping_add(1);
            }
        }
    }
}

fn set_connection(state: &SerialManager, connection: Connection) -> Result<(), String> {
    let mut slot = state.connection.lock().map_err(|e| e.to_string())?;
    *slot = Some(connection);
    Ok(())
}

fn emit_data(app: &AppHandle, port_name: &str, text: String) {
    let received_at_ms = SystemTime::now()
        .duration_since(UNIX_EPOCH)
        .map(|time| time.as_millis() as u64)
        .unwrap_or_default();
    let _ = app.emit(
        DATA_EVENT,
        SerialData {
            port_name: port_name.to_string(),
            text,
            received_at_ms,
        },
    );
}

fn emit_state(app: &AppHandle, connected: bool, port_name: Option<String>, error: Option<String>) {
    let _ = app.emit(
        STATE_EVENT,
        SerialState {
            connected,
            port_name,
            error,
        },
    );
}
