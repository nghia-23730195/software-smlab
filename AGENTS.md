# AGENTS.md — Codex & AI Agent Guide for `software.smlab`

`software.smlab` is a bilingual (`VI` / `EN`) browser-based Blockly visual IDE, interactive Wokwi circuit simulator (`@wokwi/elements`), automatic SVG wiring diagram generator, library of 112 lessons and 77 sample projects, and direct 1-click USB (`Web Serial API` + `esptool-js`) / independent Wi-Fi Hotspot OTA (`WebREPL` `192.168.4.1`) programmer for 13 microcontroller boards and 85+ sensors, displays, and actuators.

- **Production URL:** `https://software-smlab.vercel.app`
- **GitHub Repository:** `https://github.com/nghia-23730195/software-smlab.git` (`main`)

---

## 1. Quick Commands

- **Install dependencies:** `npm install` (Node.js >= 20)
- **Start dev server:** `npm run dev` (`http://localhost:5173`)
- **Run test suite (Vitest):** `npm test`
- **Run linter (Oxlint):** `npm run lint`
- **Type-check & production build:** `npm run build` (`tsc -b && vite build`)

Always run `npm test && npm run lint && npm run build` before committing or pushing.

---

## 2. Directory Architecture

```text
public/
└── firmware/                  # Pre-bundled offline MicroPython .bin images (ESP32, ESP32-S3, ESP32-C3)
src/
├── boards/                    # 13 MCU pinouts, ADC/PWM/I2C capabilities & flash offsets (Espressif, Arduino, RP2, STM32)
├── blockly/
│   ├── blocks/                # Block definitions: core, sensorKit42 (42-in-1 kit), sensorsAdvanced (5 pro suites), sensorsExtra, displays (OLED + LCD 1602/2004)
│   ├── generators/            # Dual code generators: zero-dependency MicroPython (.py) & compile-ready Arduino C++ (.ino)
│   ├── blockSearch.ts         # Diacritic-insensitive VI/EN instant block search
│   ├── categoryIcons.ts       # Custom SVG icons mapped by toolboxitemid
│   ├── looseBlocks.ts         # Detects & dims detached blocks that are not inside an entry hat block
│   ├── palette.ts             # Scratch-style category rail styling & snap distance tuning
│   └── toolbox.ts             # Categorized STEM toolbox definition
├── components/                # React 19 UI (HeaderBar, BlocklyWorkspace, WokwiWorkbench, WiringPanel, CodePanel, SerialMonitor, FirmwareModal, DocsPanel, BlockPreview, WirelessOtaModal, PaneResizer)
├── docs/                      # Library: lessons (lessons*.ts), samples.ts (lists src/projects samples next to their lesson), program.ts (free pins per board, append to project)
├── i18n/                      # Full Vietnamese (vi) & English (en) translations
├── projects/                  # Project JSON serializer & 77 per-module STEM sample projects (samples.ts, samplesKit42.ts, samplesAdvanced.ts)
├── serial/                    # WebSerialClient, WindowsSafeTransport (esptool-js), MicroPythonRepl (Raw REPL), WebReplClient (Wi-Fi OTA)
├── wiring/                    # AST-like Blockly workspace scanner -> SVG wiring schematic & pin table
├── wokwi/                     # Maps boards/modules to @wokwi/elements custom elements + live browser circuit simulator
└── __tests__/                 # Vitest suites: platform.test.ts, blockEditor.test.ts & docs.test.ts
```

---

## 3. Critical Invariants (Enforced by Tests)

1. **Toolbox Structure (`src/blockly/toolbox.ts` & `src/blockly/categoryIcons.ts`):**
   - Every toolbox category **must** have a unique `toolboxitemid` registered in `CATEGORY_ICONS` (`src/blockly/categoryIcons.ts`).
   - `category.contents` **must only** contain `{ kind: 'block', type: '...' }` items — **never** `{ kind: 'label' }` items (`blockSearch.ts` and `src/__tests__/blockEditor.test.ts` enforce `ToolboxBlock[]` strictly).
2. **Sample Projects (`src/projects/samples*.ts`):**
   - Every entry in `SAMPLE_PROJECTS` must have **zero detached/loose blocks** (`markLooseBlocks(workspace)` must return `[]`) and must generate valid code for both MicroPython (`esp32-devkit`) and Arduino C++ (`arduino-uno`).
   - Take pins only from the lists of the `board` argument (`board.adcPins[0]`, `board.pwmPins[1]`...). The library replaces them with free pins, so one position in one list must mean one signal of one part.
   - Link a new sample to its lesson in `SAMPLE_TOPICS` (`src/docs/samples.ts`), and give every new hardware block a lesson in `src/docs/lessons*.ts` (`docs.test.ts` checks both).
3. **Dual Codegen + Wiring + Wokwi Coverage:**
   - Every hardware/sensor block added to `src/blockly/blocks/` must have:
     1. MicroPython generator (`src/blockly/generators/*Py.ts` / `micropython.ts`)
     2. Arduino C++ generator (`src/blockly/generators/*Cpp.ts` / `arduino.ts`)
     3. Wiring connection extraction (`src/wiring/extractConnections.ts`)
     4. Wokwi element mapping (`src/wokwi/partMapper.ts`)
4. **TypeScript Compiler Constraints (`tsconfig.app.json`):**
   - `"erasableSyntaxOnly": true` and `"verbatimModuleSyntax": true` are enabled. Use `import type` for type-only imports and avoid TypeScript constructor parameter properties (`constructor(public x: number)`).
5. **Tailwind CSS v4 + Blockly SVG Compatibility (`src/index.css`):**
   - Do **not** remove `.injectionDiv [display="none"], svg[display="none"] { display: none !important; }`. Tailwind v4 Preflight sets `svg { display: block }`, which otherwise forces Blockly's hidden `<svg class="blocklyFlyoutScrollbar" display="none">` visible across the workspace.
6. **Windows WebSerial COM Port Lifecycle (`src/serial/webSerialClient.ts` & `src/serial/firmwareFlasher.ts`):**
   - Windows CP210x (`silabser.sys`) and CH340 (`ch341ser.sys`) drivers require stream-lock verification plus a `~380ms` settle delay between `SerialPort.close()` and `SerialPort.open()`. Keep `forceCloseSerialPort()` and `WindowsSafeTransport` intact whenever modifying USB serial or `esptool-js` flashing logic.
7. **UI / Visual House Style:**
   - Maintain the clean, precision laboratory light theme: `IBM Plex Sans` UI typography + `JetBrains Mono` for pins/code/serial, `#F5F6F4` canvas surface, `#FFFFFF` panels, `1px` `#E2E5E0` borders, and `#0F766E` teal primary accent. Avoid generic purple/neon gradients.
