import { esp32Devkit } from './esp32Devkit';
import type { BoardConfig, PinOption } from './types';

export const nodeMcu32s: BoardConfig = {
  ...esp32Devkit,
  id: 'nodemcu-32s',
  name: 'Ai-Thinker NodeMCU-32S (38 pin, LED GPIO2)',
  shortName: 'NodeMCU-32S (38 pin, GPIO2)',
  description: 'NodeMCU-32S với LED người dùng trên GPIO2, I2C trên GPIO21/22.',
};

// The Lite header omits GPIO21. Its LED and default I2C bus also differ from DevKit V1.
function litePins(options: PinOption[]): PinOption[] {
  const labels: Record<string, string> = {
    '2': 'GPIO 2',
    '19': 'GPIO 19 (SDA)',
    '22': 'GPIO 22 (LED)',
    '23': 'GPIO 23 (SCL)',
  };
  return options.filter(({ value }) => value !== '21')
    .map((pin) => ({ ...pin, label: labels[pin.value] ?? pin.label }));
}

export const lolin32Lite: BoardConfig = {
  ...esp32Devkit,
  id: 'lolin32-lite',
  name: 'WEMOS LOLIN32 Lite',
  shortName: 'LOLIN32 Lite (GPIO22)',
  description: 'LED xanh GPIO22 bật ở mức thấp. I2C dùng GPIO19/23.',
  ledPin: '22',
  ledActiveLow: true,
  defaultI2c: { sda: '19', scl: '23' },
  digitalOutputPins: litePins(esp32Devkit.digitalOutputPins),
  digitalInputPins: litePins(esp32Devkit.digitalInputPins),
  pwmPins: litePins(esp32Devkit.pwmPins),
};
