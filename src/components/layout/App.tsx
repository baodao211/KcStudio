import { useCallback, useState } from "react";
import { BlocksView } from "../../features/blocks/BlocksView";
import { EditorView, type EditorActions } from "../../features/editor/EditorView";
import { openProject, openSketch, saveProject, saveSketch, starterCode, type ProjectFile } from "../../features/editor/project";
import { SerialMonitor } from "../../features/serial/SerialMonitor";
import type { SerialState } from "../../features/serial/serial";
import type { KcbotWorkspaceState } from "../../features/editor/project";

type Mode = "blocks" | "cpp" | "serial";
type DocumentKind = "sketch" | "project";

function userMessage(error: unknown): string {
  if (typeof error === "string") return error;
  if (error instanceof Error) return error.message;
  return "Something went wrong. Please try again.";
}

export function App() {
  const [mode, setMode] = useState<Mode>("blocks");
  const [serialState, setSerialState] = useState<SerialState>({ connected: false, port_name: null, error: null });
  const [code, setCode] = useState(starterCode);
  const [path, setPath] = useState<string | null>(null);
  const [kind, setKind] = useState<DocumentKind>("sketch");
  const [workspace, setWorkspace] = useState<KcbotWorkspaceState | null>(null);
  const [preview, setPreview] = useState(false);
  const [dirty, setDirty] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const handleSerialState = useCallback((state: SerialState) => setSerialState(state), []);

  const run = async (operation: () => Promise<void>) => {
    try { setError(null); await operation(); }
    catch (cause) {
      const message = userMessage(cause);
      if (message !== "Save cancelled.") setError(message);
    }
  };
  const loadSketch = () => run(async () => {
    if (dirty && !window.confirm("Discard unsaved changes and open another file?")) return;
    const opened = await openSketch();
    if (!opened) return;
    setCode(opened.code); setPath(opened.path); setKind("sketch"); setWorkspace(null); setDirty(false); setPreview(false); setMode("cpp");
  });
  const loadProject = () => run(async () => {
    if (dirty && !window.confirm("Discard unsaved changes and open another file?")) return;
    const opened = await openProject();
    if (!opened) return;
    setCode(opened.project.code); setWorkspace(opened.project.workspace); setPath(opened.path); setKind("project"); setDirty(false); setPreview(Boolean(opened.project.workspace)); setMode("cpp");
  });
  const saveAsSketch = (savePath: string | null = null) => run(async () => {
    const savedPath = await saveSketch(savePath, code);
    setPath(savedPath); setKind("sketch"); setDirty(false);
  });
  const saveAsProject = (savePath: string | null = null) => run(async () => {
    const project: ProjectFile = { version: 1, code, workspace };
    const savedPath = await saveProject(savePath, project);
    setPath(savedPath); setKind("project"); setDirty(false);
  });
  const save = () => kind === "project" ? saveAsProject(path) : saveAsSketch(path);
  const actions: EditorActions = {
    openSketch: loadSketch,
    openProject: loadProject,
    save,
    saveSketchAs: () => saveAsSketch(),
    saveProjectAs: () => saveAsProject(),
  };
  const fileName = path?.split(/[\\/]/).at(-1) ?? "";

  return (
    <main className="flex h-screen min-h-[600px] flex-col bg-[#0f1115] text-[#e6edf3]">
      <header className="flex h-14 shrink-0 items-center justify-between border-b border-[#262c36] bg-[#161b22] px-5">
        <div className="flex items-center gap-3">
          <div className="grid size-7 place-items-center rounded-md bg-[#2f81f7] text-sm font-bold text-white" aria-hidden="true">K</div>
          <span className="text-sm font-semibold tracking-wide">KcStudio</span>
        </div>
        <nav aria-label="Programming mode" className="flex rounded-lg border border-[#303744] bg-[#0f1115] p-1">
          {(["blocks", "cpp", "serial"] as const).map((value) => (
            <button key={value} title={value === "blocks" ? "Program KCBot with visual blocks" : value === "cpp" ? "View generated code or edit Arduino C++" : "Connect to a robot and view serial messages"} aria-pressed={mode === value} className={`rounded-md px-4 py-1.5 text-xs font-medium transition-colors ${mode === value ? "bg-[#2f81f7] text-white" : "text-[#8b949e] hover:text-white"}`} onClick={() => { if (value === "cpp" && mode === "blocks") setPreview(true); setMode(value); }}>
              {value === "blocks" ? "Blocks" : value === "cpp" ? "C++" : "Serial"}
            </button>
          ))}
        </nav>
        <div className="flex items-center gap-2">
          <button title="Compile and check the sketch (coming soon)" disabled className="rounded-md border border-[#303744] px-3 py-1.5 text-xs text-[#6e7681] disabled:cursor-not-allowed">Verify</button>
          <button title="Upload firmware to KCBot (coming soon)" disabled className="rounded-md bg-[#1f6feb]/40 px-3 py-1.5 text-xs text-[#8b949e] disabled:cursor-not-allowed">Upload</button>
        </div>
      </header>
      <section className="flex min-h-0 flex-1 p-4" aria-label={`${mode === "blocks" ? "Blocks" : mode === "cpp" ? "C++" : "Serial monitor"} workspace`}>
        {mode === "blocks" ? <BlocksView workspaceState={workspace} onWorkspaceChange={setWorkspace} onCodeChange={(value, changed) => { if (value !== code) { setCode(value); if (changed) setDirty(true); } }} /> : mode === "cpp" ? <EditorView code={code} onCodeChange={(value) => { setCode(value); setDirty(true); setPreview(false); }} fileName={fileName} dirty={dirty} error={error} onDismissError={() => setError(null)} actions={actions} onReturnToBlocks={() => setMode("blocks")} preview={preview} onPreviewChange={setPreview} /> : <SerialMonitor onStateChange={handleSerialState} />}
      </section>
      <footer className="flex h-8 shrink-0 items-center justify-between border-t border-[#262c36] bg-[#161b22] px-4 text-[11px] text-[#8b949e]">
        <span title="The selected robot target">Target: <span className="text-[#c9d1d9]">KCBot</span></span>
        <span title={serialState.connected ? `Serial connection to ${serialState.port_name ?? "device"}` : "No serial device is connected"} className="flex items-center gap-2"><span className={`size-1.5 rounded-full ${serialState.connected ? "bg-[#3fb950]" : "bg-[#6e7681]"}`} />{serialState.connected ? `Connected${serialState.port_name ? `: ${serialState.port_name}` : ""}` : "Disconnected"}</span>
      </footer>
    </main>
  );
}
