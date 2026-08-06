# 🍅 Tomato Alarm

A minimal, pink, menu bar Pomodoro timer and time tracking app for macOS. Track what you actually spend your day on: study, work, French, reading, or anything else you define, with a stopwatch or countdown timer. Then look back at a day timeline, weekly summaries, and yearly summaries.

## Features

* **Lives in the menu bar.** Click the tomato icon for a quick popover, no dock clutter.
* **Stopwatch or countdown** timer modes, started in one click.
* **Custom categories** with your own names and colors.
* **Day timeline.** See exactly what you did, and when, on a 24 hour view.
* **Weekly and yearly history** with category breakdowns and charts.
* **Native notifications** when a countdown finishes.
* **100% local.** All data is stored in a local SQLite database. No account, no cloud.

## Download

Grab the latest build from the [Releases page](https://github.com/Joynnncode/tomato-alarm/releases/latest), open the `.dmg`, and drag Tomato Alarm into Applications. Currently built for Apple Silicon Macs (M1 and newer). Intel Mac users should run from source below.

Since this build isn't code signed, macOS Gatekeeper will warn that it's from an unidentified developer the first time you open it. Right click (or Control click) the app and choose Open, then confirm, to bypass this once.

## Getting started (run from source)

Requirements: [Node.js](https://nodejs.org) 20+ and npm.

```bash
npm install
npm run dev
```

This launches the app in development mode. Look for the 🍅 icon in your macOS menu bar.

## Building a standalone macOS app

```bash
npm run build:mac
```

This produces a `.dmg` and `.zip` in the `dist/` folder that you can install like any other Mac app, or share with others.

> Note: the first `npm install` compiles a native SQLite module for your machine, so build the `.dmg` on the same architecture (Apple Silicon or Intel) you intend to run it on, or run `npm run build:mac` on each target architecture.

## Project structure

```
electron/
  main/       # Electron main process: tray, windows, SQLite, timer state machine
  preload/    # contextBridge API exposed to the renderer
shared/       # Types and IPC channel names shared between main and renderer
src/renderer/ # React UI: the menu bar popover and the dashboard window
```

## Tech stack

Electron, React, TypeScript, Vite (via `electron-vite`), better-sqlite3, Recharts.

## License

MIT
