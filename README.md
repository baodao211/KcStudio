# KcStudio

A desktop IDE for programming KCBot robots.

## Prerequisites

- Node.js LTS and Rust stable.
- Tauri v2 platform dependencies: Windows needs Microsoft C++ Build Tools and WebView2; macOS needs Xcode Command Line Tools; Linux needs WebKitGTK 4.1 and the platform build libraries. See the [Tauri prerequisites](https://v2.tauri.app/start/prerequisites/) for distribution-specific details.

## Quick start

```sh
npm install
npm run tauri dev
```

Run `npm run check` to verify the frontend and Rust project.
