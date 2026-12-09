import Editor from "@monaco-editor/react";
import { loader } from "@monaco-editor/react";
import * as monaco from "../../../node_modules/monaco-editor/esm/vs/editor/editor.api.js";
import "../../../node_modules/monaco-editor/esm/vs/basic-languages/cpp/cpp.contribution.js";
import editorWorker from "../../../node_modules/monaco-editor/esm/vs/editor/editor.worker?worker";

loader.config({ monaco });
monaco.editor.defineTheme("kcstudio-dark", {
  base: "vs-dark",
  inherit: true,
  rules: [],
  colors: { "editor.background": "#161b22", "editorGutter.background": "#161b22", "editorLineNumber.foreground": "#6e7681" },
});
self.MonacoEnvironment = { getWorker: () => new editorWorker() };

export function CodeEditor({ value, readOnly, onChange }: {
  value: string;
  readOnly: boolean;
  onChange: (value: string) => void;
}) {
  return (
    <Editor
      height="100%"
      language="cpp"
      theme="kcstudio-dark"
      value={value}
      onChange={(next) => { if (next !== undefined) onChange(next); }}
      options={{ readOnly, minimap: { enabled: false }, scrollBeyondLastLine: false, automaticLayout: true, fontSize: 13 }}
    />
  );
}
