import { BlocksWorkspace } from "./BlocksWorkspace";
import type { KcbotWorkspaceState } from "../editor/project";

export function BlocksView({ workspaceState, onWorkspaceChange, onCodeChange }: {
  workspaceState: KcbotWorkspaceState | null;
  onWorkspaceChange: (state: KcbotWorkspaceState) => void;
  onCodeChange: (code: string, changed: boolean) => void;
}) {
  return (
    <div className="flex min-h-0 flex-1 flex-col overflow-hidden rounded-xl border border-[#262c36] bg-[#161b22]">
      <div className="flex items-center justify-between gap-4 border-b border-[#262c36] px-4 py-2.5">
        <div>
          <h1 className="text-xs font-medium text-[#c9d1d9]">Blocks · visual program</h1>
          <p className="mt-1 text-[11px] text-[#8b949e]">Drag blocks from a category into the setup or loop. Switch to C++ to see the generated sketch.</p>
        </div>
        <span title="This workspace generates Arduino C++ for KCBot" className="rounded-md bg-[#1f6feb]/15 px-2 py-1 text-[10px] text-[#79c0ff]">KCBot</span>
      </div>
      <BlocksWorkspace workspaceState={workspaceState} onWorkspaceChange={onWorkspaceChange} onCodeChange={onCodeChange} />
    </div>
  );
}
