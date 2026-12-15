# KcStudio Implementation Plan

**Goal:** Complete the four milestones in `STATUS.md` while keeping device access and subprocesses in Rust, and Blockly/code generation in the frontend.

**Architecture:** Add one small Rust service per system boundary and keep React views in the existing feature folders. Use typed Tauri commands for request/response work and named Tauri events for continuous serial/build output. The simulator uses the same serial contract as hardware.

**Current baseline:** React 19, TypeScript, Vite 6, Tailwind CSS 4; Tauri and `tauri-build` 2; `@tauri-apps/api` and CLI 2. Current capability is `default` for window `main` with `core:default`. `src/` currently contains `main.tsx`, `style.css`, `components/layout/App.tsx`, `features/blocks/BlocksView.tsx`, and `features/editor/EditorView.tsx`. `src-tauri/src/` contains only `lib.rs` and `main.rs`.

**Rules:** Keep `vite.config.ts` unchanged. Keep UI/codegen out of Rust and hardware/file/process I/O out of React. Use fallible Rust APIs without `unwrap()`. Preserve lockfiles; add npm dependencies with `npm install --save-exact` so `package.json` and `package-lock.json` record exact versions. Keep `core:default`; add only permissions required by a plugin.

## Milestone 1 — Serial/COM Port Discovery, Connection, KCBot (Simulator), & Serial Monitor

**Outcome:** Select and connect to a real COM port or `KCBot (Simulator)`. Both feed the same monitor events and send API.

**Files to create / modify**
- Create `src-tauri/src/serial.rs`: port list, manager, hardware and simulator transports, reader/telemetry threads.
- Modify `src-tauri/src/lib.rs`: register `SerialManager` state and commands.
- Modify `src-tauri/Cargo.toml` and `src-tauri/Cargo.lock`: add Rust `serialport` crate (default platform support; keep defaults unless target builds prove otherwise).
- Create `src/features/serial/SerialMonitor.tsx` and `src/features/serial/serial.ts`: monitor view and typed invoke/event adapter.
- Modify `src/components/layout/App.tsx`: render the monitor and replace mocked connection status with real state.
- Modify `src-tauri/capabilities/default.json` only if event access is not covered by existing `core:default`; do not grant filesystem, shell, or broad permissions here.
- Modify `STATUS.md` when the milestone is complete.

**Dependencies**
- Rust: `serialport` 4.x, added with Cargo and locked in `Cargo.lock`.
- npm: no new package; use existing `@tauri-apps/api` 2.x `invoke`, `listen`, and `UnlistenFn`.
- Capability: retain `core:default`, which supplies event access; serial commands are app commands, not a plugin permission.

**Rust ↔ frontend contracts**
- `#[tauri::command] fn list_serial_ports() -> Result<Vec<SerialPortInfo>, String>` where `SerialPortInfo { port_name: String, port_type: String }`. Add `{ port_name: "simulator://kcbot", port_type: "simulator" }` to the discovered results. Baud choices are frontend constants `[9600, 19200, 38400, 57600, 115200]`.
- `#[tauri::command] fn connect_serial(state: State<'_, SerialManager>, app: AppHandle, port_name: String, baud_rate: u32) -> Result<(), String>`.
- `#[tauri::command] fn disconnect_serial(state: State<'_, SerialManager>) -> Result<(), String>`.
- `#[tauri::command] fn send_serial_data(state: State<'_, SerialManager>, data: String) -> Result<(), String>`.
- Listen to `serial://data` with `{ port_name: string, text: string, received_at_ms: number }`; listen to `serial://state` with `{ connected: boolean, port_name: string | null, error: string | null }`.
- One active connection at a time. Reader thread owns the port; disconnect signals and joins/stops it. Propagate read/write errors as state events and return strings from command errors. Simulator echoes each outgoing line and periodically emits deterministic ultrasonic readings and status acknowledgements through the same events.

**Offline verification (Windows)**
1. `npm run tauri dev`; refresh ports and confirm the simulator appears without a device attached.
2. Connect to the simulator at 115200, send a line, confirm echo, status acknowledgement, and repeated distance telemetry; disconnect and reconnect.
3. Confirm real port discovery returns installed COM devices when present; confirm no-device and busy-port errors are visible and do not panic.
4. Run `npm run check`.

## Milestone 2 — C++ Editor, Project Files (.ino / .kcproj), & Generated-Code Preview

**Outcome:** Edit `.ino` files and save/load a project containing source plus optional Blockly workspace state. Generated preview is read-only; direct C++ mode is editable.

**Files to create / modify**
- Create `src-tauri/src/projects.rs`: validated `.ino` and `.kcproj` file operations and project data types.
- Modify `src-tauri/src/lib.rs`: register project commands and the dialog plugin.
- Modify `src-tauri/Cargo.toml` / `Cargo.lock`: add `tauri-plugin-dialog` 2.x and `serde`/`serde_json` only if not already transitive; declare direct dependencies explicitly.
- Modify `src-tauri/capabilities/default.json`: add only `dialog:allow-open` and `dialog:allow-save` for native pickers.
- Create `src/features/editor/CodeEditor.tsx` and `src/features/editor/project.ts`; modify `src/features/editor/EditorView.tsx` and `src/components/layout/App.tsx` to wire mode, source, and project actions.
- Modify `package.json` / `package-lock.json`: add `@monaco-editor/react` and its direct peer `monaco-editor` with `npm install --save-exact`; Monaco assets must resolve from local npm packages through Vite, with no CDN URL.
- Modify `STATUS.md` when complete.

**Dependencies**
- npm: `@monaco-editor/react` plus `monaco-editor`, exact versions written by `--save-exact` and `package-lock.json`.
- Rust: `tauri-plugin-dialog` 2.x, `serde` with `derive`, and `serde_json`, exact crate versions recorded by `Cargo.lock`.
- Capability: `core:default`, `dialog:allow-open`, `dialog:allow-save`. Do not add `fs:*`; Rust performs the selected-path I/O.

**Rust ↔ frontend contracts**
- `#[derive(Serialize, Deserialize)] struct ProjectFile { version: u32, code: String, workspace: Option<serde_json::Value> }`.
- `#[tauri::command] async fn open_sketch(app: AppHandle) -> Result<Option<OpenedSketch>, String>`; `OpenedSketch { path: String, code: String }`.
- `#[tauri::command] async fn save_sketch(app: AppHandle, path: Option<String>, code: String) -> Result<String, String>`; use a save picker when path is absent, require `.ino` extension, return saved path.
- `#[tauri::command] async fn open_project(app: AppHandle) -> Result<Option<OpenedProject>, String>`; `OpenedProject { path: String, project: ProjectFile }`.
- `#[tauri::command] async fn save_project(app: AppHandle, path: Option<String>, project: ProjectFile) -> Result<String, String>`; require `.kcproj`, serialize JSON, return saved path.
- Frontend `ProjectFile` mirrors the Rust fields exactly. Keep save/load state in the existing app/editor state; do not add a state library.

**Offline verification (Windows)**
1. Start with `npm run tauri dev`; open an `.ino`, edit/save/reopen it and compare contents.
2. Save/reopen a `.kcproj`; verify `version`, `code`, and null workspace round-trip. Reject malformed JSON and wrong extensions with visible errors.
3. Disconnect network and run the app; confirm Monaco loads locally and the editor renders in both editable and read-only modes.
4. Run `npm run check`.

## Milestone 3 — Blockly Workspace & KCBot Arduino C++ Generator

**Outcome:** Blocks mode edits a Blockly workspace, generates compilable Arduino C++, and updates the read-only preview. Hardware-specific values are centralized in `blocksConfig.ts`.

**Files to create / modify**
- Create `src/features/blocks/blocksConfig.ts`: confirmed KCBot include, pin map, board-specific constants; do not invent these values before hardware answers.
- Create `src/features/blocks/kcbotBlocks.ts`: custom motor, servo, ultrasonic, delay, and basic control/math block definitions.
- Create `src/features/blocks/kcbotGenerator.ts`: generator registration and code emitters for `setup`, `loop`, DC motor speed/direction, servo angle, ultrasonic read, delay, control, and math.
- Create `src/features/blocks/BlocksWorkspace.tsx`; replace placeholder in `src/features/blocks/BlocksView.tsx`.
- Create `src/features/blocks/blocks.css` for the dark Blockly canvas/toolbox theme.
- Modify `src/components/layout/App.tsx` and `src/features/editor/EditorView.tsx` to pass generated source to read-only preview and preserve editable C++ mode.
- Modify `src/features/editor/project.ts` to serialize/restore Blockly workspace JSON in `.kcproj`.
- Modify `package.json` / `package-lock.json`: add `blockly` exact via `npm install --save-exact`; do not add a React wrapper unless Blockly requires it for a verified gap.
- Modify `STATUS.md` when complete.

**Dependencies**
- npm: `blockly` exact, lockfile recorded. Use Blockly built-in serialization and generator APIs.
- Rust: none. Capability changes: none.

**Rust ↔ frontend contracts**
- No new Rust commands or Tauri events.
- Define TypeScript `KcbotWorkspaceState` as Blockly serialization JSON and keep `ProjectFile.workspace` compatible with it.
- `generateKcbotCode(workspace: Blockly.Workspace): string` is the frontend boundary to the editor preview.

**Offline verification (Windows)**
1. Run `npm run tauri dev` disconnected from the network; confirm Blockly assets load locally.
2. Exercise each requested block family, inspect generated `setup()`/`loop()` and ensure no workspace generates valid empty Arduino functions.
3. Switch Blocks → C++ and back; verify generated preview is read-only and saved workspace restores after reopening `.kcproj`.
4. Run `npm run check`.

## Milestone 4 — arduino-cli Compile (Verify), Firmware Upload, & Hardening

**Outcome:** Compile and upload the current `.ino` from Rust, stream tool output, and report missing tools, cores, or serial disconnections without freezing the UI.

**Files to create / modify**
- Create `src-tauri/src/arduino_cli.rs`: resolve configured/default executable, spawn `arduino-cli` with argument arrays (never a shell string), capture both output streams, manage child cancellation and exit status.
- Modify `src-tauri/src/lib.rs`: register commands and manage active jobs.
- Modify `src-tauri/Cargo.toml` / `Cargo.lock`: add Tokio only if required for non-blocking subprocess I/O and not already available through Tauri; prefer `std::process` threads if sufficient.
- Create `src/features/serial/BuildOutput.tsx` and `src/features/serial/build.ts`; wire Verify/Upload from `src/components/layout/App.tsx` and port state from `src/features/serial/SerialMonitor.tsx`.
- Modify `src-tauri/capabilities/default.json` only if a new plugin is introduced; direct Rust subprocess commands need no shell plugin permission.
- Modify `STATUS.md` when complete.

**Dependencies**
- npm: none.
- Rust: no `arduino-cli` crate; use `std::process::Command`. Add no shell plugin. Add Tokio only if the implementation demonstrates that Tauri's runtime plus threads cannot provide responsive streaming.
- Capability: retain `core:default`; no additional permission for app commands/events.

**Rust ↔ frontend contracts**
- `#[tauri::command] fn verify_sketch(state: State<'_, ArduinoJobs>, app: AppHandle, sketch_path: String, fqbn: String) -> Result<String, String>`.
- `#[tauri::command] fn upload_sketch(state: State<'_, ArduinoJobs>, app: AppHandle, sketch_path: String, fqbn: String, port_name: String) -> Result<String, String>`.
- Commands return a job ID after spawn; emit `arduino://output` with `{ job_id: string, stream: "stdout" | "stderr", line: string }` and `arduino://finished` with `{ job_id: string, success: boolean, exit_code: number | null, error: string | null }`.
- Frontend listens to both events and filters by job ID. Check child launch/exit, close pipes, and emit a failed completion for missing executable, missing core, spawn errors, or disconnected/busy port. Use an explicit FQBN and selected port; never infer either from the display name.

**Offline verification (Windows)**
1. With no Arduino CLI installed/configured, click Verify and Upload; confirm actionable missing-tool feedback and no panic/hang.
2. Use a temporary fake `arduino-cli` executable/script that emits stdout and stderr and exits success/failure; confirm ordered output, completion status, and error propagation without USB hardware.
3. With the simulator still available, verify compile uses the selected FQBN and upload refuses the simulator port with a clear message.
4. Run `npm run check`.

## Hardware assumptions used

Milestone 3 uses the hardware defaults provided for this implementation: `arduino:avr:uno`, `kmotor.h` (`kmotor motor(true)`, `cauhinh()`, `tien(channel, signedSpeed)`, `run(direction, speed)`, `stop()`), motor channels 0/1, status LED 13, servo pin 9, ultrasonic pins 11/12, and 9600 baud. The checked-in `kmotor` archive maps direction values 0/1/2/3 to forward/backward/left/right. Milestone 4 still needs upload protocol/board package and `arduino-cli` installation/configuration policy; simulator upload must remain disabled.

## Execution order

Complete and verify each milestone before starting the next. Update `STATUS.md` at each completed milestone and keep this plan aligned if contracts or hardware decisions change. Final gate for every milestone: `npm run check`.
