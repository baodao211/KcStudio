# Project Status

## Working
- Tauri v2 desktop shell with a dark theme and Blocks/C++ mode switch.
- React 19, TypeScript, Vite, Tailwind CSS v4, and the Rust app compile.
- Vite ignores Rust build output to avoid file watcher lock errors.
- Serial port discovery, real-port reader/writer workers, and the built-in KCBot simulator with a shared event stream.
- Serial monitor with port/baud controls, connect/disconnect, log, send, and line-ending selection; the status bar reflects serial events.
- Local Monaco C++ editor with starter sketch, read-only preview, and `.ino`/`.kcproj` open/save actions.
- Native Rust file dialogs, extension checks, project JSON validation, and friendly file error messages.

## Placeholder
- Blocks workspace, live generated-code sync, compile, and firmware upload remain placeholders.
- Physical COM port behavior has not been exercised with a KCBot attached.

## Next milestones
2. C++ editor, project files, and generated-code preview.
3. Blockly workspace and KCBot Arduino C++ generator.
4. `arduino-cli` compile and firmware upload.
