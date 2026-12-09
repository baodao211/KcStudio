import { useEffect, useRef, useState } from "react";
import {
  baudRates,
  connectSerial,
  disconnectSerial,
  listSerialPorts,
  onSerialData,
  onSerialState,
  sendSerialData,
  type SerialData,
  type SerialPortInfo,
  type SerialState,
} from "./serial";

const panel = "rounded-md border border-[#262c36] bg-[#161b22]";
const friendlyError = "The serial operation failed. Check the device connection and make sure no other app is using the port.";

export function SerialMonitor({ onStateChange }: { onStateChange: (state: SerialState) => void }) {
  const [ports, setPorts] = useState<SerialPortInfo[]>([]);
  const [portName, setPortName] = useState("simulator://kcbot");
  const [baudRate, setBaudRate] = useState<number>(115200);
  const [connected, setConnected] = useState(false);
  const [lineEnding, setLineEnding] = useState("\n");
  const [input, setInput] = useState("");
  const [log, setLog] = useState<SerialData[]>([]);
  const [error, setError] = useState<string | null>(null);
  const consoleRef = useRef<HTMLDivElement>(null);

  const refresh = async () => {
    try {
      const available = await listSerialPorts();
      setPorts(available);
      if (!available.some((port) => port.port_name === portName)) {
        setPortName(available[0]?.port_name ?? "simulator://kcbot");
      }
    } catch (cause) {
      setError(friendlyError);
    }
  };

  useEffect(() => {
    let mounted = true;
    let unlistenData: (() => void) | undefined;
    let unlistenState: (() => void) | undefined;
    void onSerialData((data) => setLog((current) => [...current.slice(-999), data]))
      .then((unlisten) => { if (mounted) unlistenData = unlisten; else unlisten(); });
    void onSerialState((state) => {
      setConnected(state.connected);
      setError(state.error ? friendlyError : null);
      onStateChange(state);
    }).then((unlisten) => { if (mounted) unlistenState = unlisten; else unlisten(); });
    void refresh();
    return () => { mounted = false; unlistenData?.(); unlistenState?.(); };
  }, [onStateChange]);

  useEffect(() => {
    if (consoleRef.current) consoleRef.current.scrollTop = consoleRef.current.scrollHeight;
  }, [log]);

  const toggleConnection = async () => {
    try {
      setError(null);
      if (connected) await disconnectSerial();
      else await connectSerial(portName, baudRate);
    } catch (cause) {
      setError(friendlyError);
    }
  };

  const send = async () => {
    if (!input.trim()) return;
    try {
      await sendSerialData(input + lineEnding);
      setInput("");
    } catch (cause) {
      setError(friendlyError);
    }
  };

  return (
    <section className="flex min-h-0 flex-1 flex-col gap-3" aria-label="Serial monitor">
      <div className={`${panel} flex flex-wrap items-center gap-2 p-3`}>
        <select title="Choose the KCBot serial port" aria-label="Serial port" value={portName} onChange={(event) => setPortName(event.target.value)} className="rounded border border-[#303744] bg-[#0f1115] px-2 py-1.5 text-xs">
          {ports.map((port) => <option key={port.port_name} value={port.port_name}>{port.port_type === "simulator" ? "KCBot (Simulator)" : port.port_name}</option>)}
        </select>
        <button title="Find connected serial ports" onClick={() => void refresh()} className="rounded border border-[#303744] px-2 py-1.5 text-xs hover:bg-[#262c36]">Refresh</button>
        <select title="Choose the communication speed" aria-label="Baud rate" value={baudRate} onChange={(event) => setBaudRate(Number(event.target.value))} className="rounded border border-[#303744] bg-[#0f1115] px-2 py-1.5 text-xs">
          {baudRates.map((rate) => <option key={rate} value={rate}>{rate} baud</option>)}
        </select>
        <button title={connected ? "Close the current serial connection" : "Connect to the selected port"} onClick={() => void toggleConnection()} className={`ml-auto rounded px-3 py-1.5 text-xs font-medium ${connected ? "border border-[#f85149]/50 text-[#ff7b72]" : "bg-[#238636] text-white hover:bg-[#2ea043]"}`}>
          {connected ? "Disconnect" : "Connect"}
        </button>
      </div>
      {error && <div role="alert" className="text-xs text-[#ff7b72]">{error}</div>}
      <div ref={consoleRef} className={`${panel} min-h-0 flex-1 overflow-auto p-3 font-mono text-xs leading-5`} aria-live="polite">
        {log.map((entry, index) => <div key={`${entry.received_at_ms}-${index}`}><span className="text-[#6e7681]">{new Date(entry.received_at_ms).toLocaleTimeString()}</span><span className="text-[#8b949e]"> {entry.text}</span></div>)}
        {log.length === 0 && <span className="text-[#6e7681]">Serial output will appear here.</span>}
      </div>
      <div className={`${panel} flex gap-2 p-2`}>
        <input aria-label="Serial message" value={input} onChange={(event) => setInput(event.target.value)} onKeyDown={(event) => { if (event.key === "Enter") void send(); }} placeholder="Send a message" disabled={!connected} className="min-w-0 flex-1 bg-transparent px-2 text-xs outline-none placeholder:text-[#6e7681] disabled:opacity-50" />
        <select title="Choose the line ending sent after each message" aria-label="Line ending" value={lineEnding} onChange={(event) => setLineEnding(event.target.value)} className="rounded border border-[#303744] bg-[#0f1115] px-2 text-xs">
          <option value="\n">\n</option><option value="\r\n">\r\n</option><option value="">None</option>
        </select>
        <button title="Send this message to the connected device" disabled={!connected || !input.trim()} onClick={() => void send()} className="rounded bg-[#2f81f7] px-3 py-1.5 text-xs text-white disabled:cursor-not-allowed disabled:opacity-40">Send</button>
        <button title="Clear the monitor output" onClick={() => setLog([])} className="rounded border border-[#303744] px-2 py-1.5 text-xs hover:bg-[#262c36]">Clear</button>
      </div>
    </section>
  );
}
