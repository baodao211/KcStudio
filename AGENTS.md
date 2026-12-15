# KcStudio Engineering Guide

## Product scope
KcStudio is a lightweight Tauri desktop IDE for KCBot robots, with synchronized/switchable visual Blocks and C++ workflows, a Serial Monitor, and firmware upload.

## Stack
Tauri v2 (Rust), React 19, TypeScript, Vite, and Tailwind CSS v4. Planned modules: `blockly` for visual blocks and Arduino C++ generation, `@monaco-editor/react` for C++ editing, the Rust `serialport` crate for COM port streaming, and an `arduino-cli` subprocess runner for compile/upload.

## Boundaries
- `src-tauri/src/`: system layer only: COM discovery and I/O, serial stream Tauri events, `.ino`/`.kcproj` file read/write, and `arduino-cli` subprocesses. Keep UI and code generation out of Rust.
- `src/features/blocks/`: Blockly workspace, KCBot blocks, and C++ generator.
- `src/features/editor/`: C++/Arduino source editor and read-only generated-code preview.
- `src/features/serial/`: COM selector, baud control, monitor console, and compile/upload triggers.
- `src/components/layout/`: app shell, top toolbar, mode switcher, and bottom status bar.

## Standards
Use strict TypeScript. In Rust, handle fallible I/O without `unwrap()`. Use standard international naming, minimal comments, and concise, direct English communication.

## Agent Execution & Verification
At session start, read `STATUS.md`; update it when completing milestones. Run `npm run check` before concluding tasks.

## UX & Beginner-Friendliness
- Use plain labels and brief `title` tooltips for toolbar actions, mode switches, and status badges.
- Show helpful starter hints and clear mode indicators instead of unexplained blank screens.
- Translate technical errors into calm, actionable UI messages; never show raw stacks or serde errors.

## Git Workflow
- Keep small tweaks uncommitted and bundle them into the next medium or large milestone commit; always commit and push completed milestones.
