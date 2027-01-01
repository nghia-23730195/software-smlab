import { arduinoMega, arduinoNano, arduinoUno, arduinoUnoR4 } from './arduino';
import { esp32C3 } from './esp32C3';
import { lolin32Lite, nodeMcu32s } from './classroomEsp32';
import { esp32Devkit } from './esp32Devkit';
import { esp32S3 } from './esp32S3';
import { esp32C6, esp32S2, esp8266Board } from './espressifExtra';
import { rp2040Pico, rp2350Pico2, stm32BlackPill } from './rp2AndStm32';
import type { BoardConfig, BoardGroup, BoardId } from './types';

export { formatMicroPythonPin } from './types';
export type { AdcStyle, BoardConfig, BoardGroup, BoardId, CodeTarget, FlashMethod, PinOption } from './types';

export const BOARDS: Record<BoardId, BoardConfig> = {
  'esp32-devkit': esp32Devkit,
  'nodemcu-32s': nodeMcu32s,
  'lolin32-lite': lolin32Lite,
  'esp32-s3': esp32S3,
  'esp32-c3': esp32C3,
  'esp32-s2': esp32S2,
  'esp32-c6': esp32C6,
  esp8266: esp8266Board,
  'arduino-uno': arduinoUno,
  'arduino-nano': arduinoNano,
  'arduino-mega': arduinoMega,
  'arduino-uno-r4': arduinoUnoR4,
  'rp2040-pico': rp2040Pico,
  'rp2350-pico2': rp2350Pico2,
  'stm32-blackpill': stm32BlackPill,
};

export const BOARD_LIST: BoardConfig[] = [
  esp32Devkit,
  nodeMcu32s,
  lolin32Lite,
  esp32S3,
  esp32C3,
  esp32S2,
  esp32C6,
  esp8266Board,
  arduinoUno,
  arduinoNano,
  arduinoMega,
  arduinoUnoR4,
  rp2040Pico,
  rp2350Pico2,
  stm32BlackPill,
];

export const BOARD_GROUPS: { id: BoardGroup; label: { vi: string; en: string } }[] = [
  { id: 'espressif', label: { vi: 'Espressif (ESP32 / ESP8266 — MicroPython)', en: 'Espressif (ESP32 / ESP8266 — MicroPython)' } },
  { id: 'arduino', label: { vi: 'Arduino (Uno / Nano / Mega — C++ .ino)', en: 'Arduino (Uno / Nano / Mega — C++ .ino)' } },
  { id: 'rp2', label: { vi: 'Raspberry Pi (RP2040 / RP2350 — MicroPython)', en: 'Raspberry Pi (RP2040 / RP2350 — MicroPython)' } },
  { id: 'stm32', label: { vi: 'STM32 (ARM Cortex-M — MicroPython)', en: 'STM32 (ARM Cortex-M — MicroPython)' } },
];

let activeBoardId: BoardId = 'esp32-devkit';

export function getActiveBoard(): BoardConfig {
  return BOARDS[activeBoardId];
}

export function setActiveBoard(boardId: BoardId): BoardConfig {
  activeBoardId = boardId;
  return BOARDS[activeBoardId];
}

export function getBoardById(boardId: string): BoardConfig {
  if (boardId in BOARDS) {
    return BOARDS[boardId as BoardId];
  }
  return esp32Devkit;
}
