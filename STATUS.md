# Project Status

## Working
- Tauri v2 desktop shell with a dark theme and Blocks/C++ mode switch.
- React 19, TypeScript, Vite, Tailwind CSS v4, and the Rust app compile.
- Vite ignores Rust build output to avoid file watcher lock errors.
- Serial port discovery, real-port reader/writer workers, and the built-in KCBot simulator with a shared event stream.
- Serial monitor with port/baud controls, connect/disconnect, log, send, and line-ending selection; the status bar reflects serial events.
- Local Monaco C++ editor with starter sketch, read-only preview, and `.ino`/`.kcproj` open/save actions.
- Native Rust file dialogs, extension checks, project JSON validation, and friendly file error messages.
- Blockly workspace with a KCBot starter program, motor/servo/ultrasonic/LED blocks, standard control/math blocks, generated Arduino C++ preview, and `.kcproj` workspace persistence.
- KCBot defaults centralized in `src/features/blocks/blocksConfig.ts`: `kmotor` channels 0/1, status LED 13, 9600 baud, Uno FQBN, servo pin 9, and ultrasonic pins 11/12.

## Placeholder
- Compile and firmware upload remain placeholders.
- Physical COM port behavior has not been exercised with a KCBot attached.

## Next milestones
4. `arduino-cli` compile and firmware upload.
