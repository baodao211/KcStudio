import { invoke } from "@tauri-apps/api/core";

export interface ProjectFile {
  version: number;
  code: string;
  workspace: KcbotWorkspaceState | null;
}

export type KcbotWorkspaceState = Record<string, unknown>;

export interface OpenedSketch {
  path: string;
  code: string;
}

export interface OpenedProject {
  path: string;
  project: ProjectFile;
}

export const starterCode = `void setup() {
  // Runs once when KCBot starts.
}

void loop() {
  // Runs continuously while KCBot is on.
}`;

export const openSketch = () => invoke<OpenedSketch | null>("open_sketch");
export const saveSketch = (path: string | null, code: string) =>
  invoke<string>("save_sketch", { path, code });
export const openProject = () => invoke<OpenedProject | null>("open_project");
export const saveProject = (path: string | null, project: ProjectFile) =>
  invoke<string>("save_project", { path, project });
