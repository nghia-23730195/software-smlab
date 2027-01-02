export type BoardId =
  | 'esp32-devkit'
  | 'nodemcu-32s'
  | 'lolin32-lite'
  | 'esp32-s3'
  | 'esp32-c3'
  | 'esp32-s2'
  | 'esp32-c6'
  | 'esp8266'
  | 'arduino-uno'
  | 'arduino-nano'
  | 'arduino-mega'
  | 'arduino-uno-r4'
  | 'rp2040-pico'
  | 'rp2350-pico2'
  | 'stm32-blackpill';

export type BoardGroup = 'espressif' | 'arduino' | 'rp2' | 'stm32';
export type CodeTarget = 'micropython' | 'arduino-cpp';
export type AdcStyle = 'esp32' | 'esp8266' | 'rp2' | 'stm32' | 'arduino';
export type FlashMethod = 'esptool' | 'uf2' | 'dfu' | 'arduino-ide';

export interface PinOption {
  label: string;
  value: string;
}

export interface BoardConfig {
  id: BoardId;
  group: BoardGroup;
  codeTarget: CodeTarget;
  name: string;
  shortName: string;
  chipFamily: string;
  description: string;
  ledPin: string;
  ledActiveLow?: boolean;
  adcStyle: AdcStyle;
  flashMethod: FlashMethod;
  supportsWifi: boolean;
  supportsBle?: boolean;
  defaultI2c: { sda: string; scl: string };
  digitalOutputPins: PinOption[];
  digitalInputPins: PinOption[];
  pwmPins: PinOption[];
  adcPins: PinOption[];
  flashOffset: number;
  localFirmwarePath: string;
  officialFirmwareUrl: string;
}

export function formatMicroPythonPin(pin: string): string {
  return /^\d+$/.test(pin) ? pin : `"${pin}"`;
}
