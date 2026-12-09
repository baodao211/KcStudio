mod serial;

use serial::{
    connect_serial, disconnect_serial, list_serial_ports, send_serial_data, SerialManager,
};

#[cfg_attr(mobile, tauri::mobile_entry_point)]
pub fn run() {
    tauri::Builder::default()
        .manage(SerialManager::default())
        .invoke_handler(tauri::generate_handler![
            list_serial_ports,
            connect_serial,
            disconnect_serial,
            send_serial_data
        ])
        .run(tauri::generate_context!())
        .expect("failed to run KcStudio");
}
