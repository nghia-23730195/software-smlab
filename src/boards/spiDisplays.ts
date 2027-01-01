import type { BoardConfig } from './types';

export const SPI_DISPLAYS = {
  ST7789: 'TFT 1.54″ ST7789 240×240',
  SSD1309: 'OLED 1.54″ SSD1309 128×64',
  ST7735: 'TFT 1.8″ ST7735 128×160',
  ILI9341: 'TFT 2.4″ / 2.8″ ILI9341 240×320',
};

export type SpiDisplayModel = keyof typeof SPI_DISPLAYS;
export const SPI_SIGNALS = ['CLK', 'DIN', 'CS', 'DC', 'RST'] as const;

export function displayPins(board: BoardConfig) {
  const outputs = board.digitalOutputPins.map(p => p.value);
  const preferred = ['18', '23', '27', '26', '25'];
  const pins = board.chipFamily === 'ESP32' && preferred.every(p => outputs.includes(p))
    ? preferred : outputs.slice(0, 5);
  return Object.fromEntries(SPI_SIGNALS.map((name, i) => [name, pins[i]]));
}
