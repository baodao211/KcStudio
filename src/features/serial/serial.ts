import { invoke } from "@tauri-apps/api/core";
import { listen, type UnlistenFn } from "@tauri-apps/api/event";

export interface SerialPortInfo {
  port_name: string;
  port_type: string;
}

export interface SerialData {
  port_name: string;
  text: string;
  received_at_ms: number;
}

export interface SerialState {
  connected: boolean;
  port_name: string | null;
  error: string | null;
}

export const baudRates = [9600, 19200, 38400, 57600, 115200] as const;

export const listSerialPorts = () => invoke<SerialPortInfo[]>("list_serial_ports");
export const connectSerial = (port_name: string, baud_rate: number) =>
  invoke<void>("connect_serial", { portName: port_name, baudRate: baud_rate });
export const disconnectSerial = () => invoke<void>("disconnect_serial");
export const sendSerialData = (data: string) => invoke<void>("send_serial_data", { data });
export const onSerialData = (callback: (data: SerialData) => void): Promise<UnlistenFn> =>
  listen<SerialData>("serial://data", (event) => callback(event.payload));
export const onSerialState = (callback: (state: SerialState) => void): Promise<UnlistenFn> =>
  listen<SerialState>("serial://state", (event) => callback(event.payload));
