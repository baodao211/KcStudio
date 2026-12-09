import { useCallback, useState } from "react";
import { BlocksView } from "../../features/blocks/BlocksView";
import { EditorView } from "../../features/editor/EditorView";
import { SerialMonitor } from "../../features/serial/SerialMonitor";
import type { SerialState } from "../../features/serial/serial";

type Mode = "blocks" | "cpp" | "serial";

export function App() {
  const [mode, setMode] = useState<Mode>("blocks");
  const [serialState, setSerialState] = useState<SerialState>({ connected: false, port_name: null, error: null });
  const handleSerialState = useCallback((state: SerialState) => setSerialState(state), []);

  return (
    <main className="flex h-screen min-h-[600px] flex-col bg-[#0f1115] text-[#e6edf3]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#262c36] bg-[#161b22] px-5">
        <div className="flex items-center gap-3">
          <div className="grid size-7 place-items-center rounded-md bg-[#2f81f7] text-sm font-bold text-white">K</div>
          <span className="text-sm font-semibold tracking-wide">KcStudio</span>
        </div>
        <nav aria-label="Programming mode" className="flex rounded-lg border border-[#303744] bg-[#0f1115] p-1">
          {(["blocks", "cpp", "serial"] as const).map((value) => (
            <button
              key={value}
              aria-pressed={mode === value}
              className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${mode === value ? "bg-[#2f81f7] text-white" : "text-[#8b949e] hover:text-white"}`}
              onClick={() => setMode(value)}
            >
              {value === "blocks" ? "Blocks" : value === "cpp" ? "C++" : "Serial"}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button disabled className="rounded-md border border-[#303744] px-3 py-1.5 text-xs text-[#6e7681] disabled:cursor-not-allowed">Verify</button>
          <button disabled className="rounded-md bg-[#1f6feb]/40 px-3 py-1.5 text-xs text-[#8b949e] disabled:cursor-not-allowed">Upload</button>
        </div>
      </header>
      <section className="flex min-h-0 flex-1 p-4" aria-label={`${mode === "blocks" ? "Blocks" : mode === "cpp" ? "C++" : "Serial monitor"} workspace`}>
        {mode === "blocks" ? <BlocksView /> : mode === "cpp" ? <EditorView /> : <SerialMonitor onStateChange={handleSerialState} />}
      </section>
      <footer className="flex h-8 shrink-0 items-center justify-between border-t border-[#262c36] bg-[#161b22] px-4 text-[11px] text-[#8b949e]">
        <span>Target: <span className="text-[#c9d1d9]">KCBot</span></span>
        <span className="flex items-center gap-2"><span className={`size-1.5 rounded-full ${serialState.connected ? "bg-[#3fb950]" : "bg-[#6e7681]"}`} />{serialState.connected ? `Connected${serialState.port_name ? `: ${serialState.port_name}` : ""}` : "Disconnected"}</span>
      </footer>
    </main>
  );
}
