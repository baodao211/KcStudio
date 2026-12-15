import { CodeEditor } from "./CodeEditor";

export interface EditorActions {
  openSketch: () => void;
  openProject: () => void;
  save: () => void;
  saveSketchAs: () => void;
  saveProjectAs: () => void;
}

export function EditorView({ code, onCodeChange, fileName, dirty, error, onDismissError, actions, onReturnToBlocks, preview, onPreviewChange }: {
  code: string;
  onCodeChange: (code: string) => void;
  fileName: string;
  dirty: boolean;
  error: string | null;
  onDismissError: () => void;
  actions: EditorActions;
  onReturnToBlocks: () => void;
  preview: boolean;
  onPreviewChange: (preview: boolean) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#262c36] bg-[#161b22]">
      <div className="flex flex-wrap items-center gap-2 border-b border-[#262c36] px-3 py-2">
        <div className="flex flex-1 items-center gap-2 text-xs text-[#c9d1d9]" title={dirty ? "This file has unsaved changes" : "Current file"}>
          <span>{fileName || "Untitled sketch"}</span>{dirty && <span className="text-[#f2cc60]" aria-label="Unsaved changes">●</span>}
        </div>
        <div className="flex gap-1" aria-label="File actions">
          <button title="Open an Arduino .ino sketch" onClick={actions.openSketch} className="toolbar-button">Open .ino</button>
          <button title="Save the current file" onClick={actions.save} className="toolbar-button">Save</button>
          <button title="Choose where to save an Arduino .ino sketch" onClick={actions.saveSketchAs} className="toolbar-button">Save As .ino</button>
          <button title="Open a KcStudio .kcproj project" onClick={actions.openProject} className="toolbar-button">Open .kcproj</button>
          <button title="Choose where to save this project" onClick={actions.saveProjectAs} className="toolbar-button">Save As .kcproj</button>
        </div>
      </div>
      {error && <div role="alert" className="flex items-center justify-between border-b border-[#f85149]/30 px-3 py-2 text-xs text-[#ff7b72]">
        <span>{error}</span><button title="Dismiss this message" aria-label="Dismiss error" onClick={onDismissError} className="px-2">×</button>
      </div>}
      <div className="flex items-center justify-between gap-3 border-b border-[#262c36] px-3 py-2">
        <div className="text-xs">
          {preview ? <><span title="Generated from your visual blocks and locked to prevent accidental edits" className="rounded bg-[#1f6feb]/20 px-2 py-1 text-[#79c0ff]">Generated preview · read only</span><span className="ml-2 text-[#8b949e]">Switch to Edit C++ to make direct changes.</span></> : <span className="text-[#8b949e]">Editable Arduino C++</span>}
        </div>
        <div className="flex gap-2">
          <button title={preview ? "Detach from Blocks and edit the C++ code directly" : "Show the current generated code read-only"} onClick={() => onPreviewChange(!preview)} className="toolbar-button">{preview ? "Edit C++" : "Preview code"}</button>
          <button title="Return to visual Blocks mode" onClick={onReturnToBlocks} className="toolbar-button">Return to Blocks</button>
        </div>
      </div>
      <div className="min-h-0 flex-1 py-2">
        <CodeEditor value={code} readOnly={preview} onChange={onCodeChange} />
      </div>
    </div>
  );
}
