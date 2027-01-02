import type { ElementPin } from '@wokwi/elements';
import type { BoardConfig } from '../boards';
import type { ConnectedModule, PinWire, WireRole } from '../wiring/extractConnections';

export interface WokwiPartInstance {
  id: string;
  tag: string;
  label: string;
  x: number;
  y: number;
  attrs?: Record<string, string>;
  sourceModule?: ConnectedModule;
  isCustomBreakout?: boolean;
  breakoutPins?: string[];
}

export interface WokwiWireConnection {
  id: string;
  fromPartId: string;
  fromPin: string;
  toPartId: string;
  toPin: string;
  color: string;
  isAuto?: boolean;
}

export interface CatalogPartDef {
  typeId: string;
  tag: string;
  label: { vi: string; en: string };
  attrs?: Record<string, string>;
}

export const WOKWI_PART_CATALOG: CatalogPartDef[] = [
  { typeId: 'led-red', tag: 'wokwi-led', label: { vi: 'Đèn LED Đỏ', en: 'Red LED' }, attrs: { color: 'red' } },
  { typeId: 'led-green', tag: 'wokwi-led', label: { vi: 'Đèn LED Xanh lá', en: 'Green LED' }, attrs: { color: 'green' } },
  { typeId: 'pushbutton', tag: 'wokwi-pushbutton', label: { vi: 'Nút nhấn', en: 'Pushbutton' }, attrs: { color: 'green' } },
  { typeId: 'potentiometer', tag: 'wokwi-potentiometer', label: { vi: 'Biến trở xoay', en: 'Potentiometer' } },
  { typeId: 'servo', tag: 'wokwi-servo', label: { vi: 'Động cơ Servo', en: 'Servo Motor' } },
  { typeId: 'hc-sr04', tag: 'wokwi-hc-sr04', label: { vi: 'Siêu âm HC-SR04', en: 'HC-SR04 Ultrasonic' } },
  { typeId: 'dht22', tag: 'wokwi-dht22', label: { vi: 'Cảm biến DHT22', en: 'DHT22 Temp/Hum' } },
  { typeId: 'ssd1306', tag: 'wokwi-ssd1306', label: { vi: 'Màn hình OLED SSD1306', en: 'SSD1306 OLED' } },
  { typeId: 'lcd1602', tag: 'wokwi-lcd1602', label: { vi: 'Màn hình LCD 1602 I2C (16×2)', en: 'LCD 1602 I2C (16×2)' }, attrs: { pins: 'i2c' } },
  { typeId: 'lcd2004', tag: 'wokwi-lcd2004', label: { vi: 'Màn hình LCD 2004 I2C (20×4)', en: 'LCD 2004 I2C (20×4)' }, attrs: { pins: 'i2c' } },
  { typeId: 'pir', tag: 'wokwi-pir-motion-sensor', label: { vi: 'Chuyển động PIR', en: 'PIR Motion Sensor' } },
  { typeId: 'ldr', tag: 'wokwi-photoresistor-sensor', label: { vi: 'Quang trở LDR', en: 'Photoresistor LDR' } },
  { typeId: 'mpu6050', tag: 'wokwi-mpu6050', label: { vi: 'Gia tốc MPU6050', en: 'MPU6050 IMU' } },
  { typeId: 'buzzer', tag: 'wokwi-buzzer', label: { vi: 'Còi Active Buzzer / Loa', en: 'Active Buzzer / Speaker' } },
  { typeId: 'rgb-led', tag: 'wokwi-rgb-led', label: { vi: 'Đèn LED 3 màu RGB', en: 'Common Cathode RGB LED' } },
  { typeId: 'neopixel-ring', tag: 'wokwi-led-ring', label: { vi: 'LED 6812 RGB / NeoPixel', en: '6812 RGB / NeoPixel Ring' }, attrs: { pixels: '12' } },
  { typeId: 'ds1307', tag: 'wokwi-ds1307', label: { vi: 'Đồng hồ DS1307 RTC', en: 'DS1307 Clock RTC' } },
  { typeId: 'relay', tag: 'wokwi-ks2e-m-dc5', label: { vi: 'Module Rơ-le (Relay)', en: 'Relay Module' } },
  { typeId: 'encoder', tag: 'wokwi-ky-040', label: { vi: 'Núm xoay Rotary Encoder', en: 'Rotary Encoder KY-040' } },
  { typeId: 'ir-receiver', tag: 'wokwi-ir-receiver', label: { vi: 'Mắt thu Hồng ngoại IR', en: 'IR Receiver 38kHz' } },
  { typeId: 'tilt', tag: 'wokwi-tilt-switch', label: { vi: 'Cảm biến Nghiêng (Tilt)', en: 'Tilt Sensor Switch' } },
  { typeId: 'joystick', tag: 'wokwi-analog-joystick', label: { vi: 'Cần gạt Joystick', en: 'Analog Joystick' } },
  { typeId: 'keypad', tag: 'wokwi-membrane-keypad', label: { vi: 'Bàn phím ma trận 4x4', en: '4x4 Membrane Keypad' } },
];

export function getWokwiBoardTag(board: BoardConfig): string {
  if (board.id === 'arduino-uno' || board.id === 'arduino-uno-r4') return 'wokwi-arduino-uno';
  if (board.id === 'arduino-nano') return 'wokwi-arduino-nano';
  if (board.id === 'arduino-mega') return 'wokwi-arduino-mega';
  if (board.group === 'rp2' || board.group === 'stm32') return 'wokwi-nano-rp2040-connect';
  return 'wokwi-esp32-devkit-v1';
}

export function mapModuleToWokwiTag(mod: ConnectedModule): {
  tag: string;
  attrs?: Record<string, string>;
  isCustomBreakout?: boolean;
} {
  const t = mod.blockType;
  if (t === 'esp32_spi_display_text') return { tag: 'custom-breakout', isCustomBreakout: true };
  if (t.startsWith('esp32_oled_') || t.startsWith('esp32_lcd128x32_')) return { tag: 'wokwi-ssd1306' };
  if (t.startsWith('esp32_lcd2004_') || (t.startsWith('esp32_lcd_') && mod.title.includes('2004'))) {
    return { tag: 'wokwi-lcd2004', attrs: { pins: 'i2c' } };
  }
  if (t.startsWith('esp32_lcd1602_') || t.startsWith('esp32_lcd_')) {
    return { tag: 'wokwi-lcd1602', attrs: { pins: 'i2c' } };
  }
  if (t === 'esp32_servo_angle') return { tag: 'wokwi-servo' };
  if (t === 'esp32_ultrasonic_read') return { tag: 'wokwi-hc-sr04' };
  if (t === 'esp32_dht_read' || t === 'esp32_aht20_read' || t === 'esp32_sht3x_read' || t === 'esp32_bme280_read') {
    return { tag: 'wokwi-dht22' };
  }
  if (
    t === 'esp32_button_pressed' ||
    t === 'esp32_collision_sensor' ||
    t === 'esp32_encoder_sw_pressed' ||
    t === 'esp32_joystick_sw_pressed'
  ) {
    return { tag: 'wokwi-pushbutton', attrs: { color: 'green' } };
  }
  if (
    t === 'esp32_digital_write' ||
    t === 'esp32_pwm_write' ||
    t === 'esp32_led_module' ||
    t === 'esp32_led_brightness' ||
    t === 'esp32_laser_module'
  ) {
    return { tag: 'wokwi-led', attrs: { color: 'red' } };
  }
  if (t === 'esp32_rgb_led_module') return { tag: 'wokwi-rgb-led' };
  if (t === 'esp32_sk6812_set_pixel' || t === 'esp32_sk6812_fill') {
    return { tag: 'wokwi-led-ring', attrs: { pixels: '12' } };
  }
  if (
    t === 'esp32_active_buzzer' ||
    t === 'esp32_active_buzzer_beep' ||
    t === 'esp32_amp8002b_tone' ||
    t === 'esp32_amp8002b_stop'
  ) {
    return { tag: 'wokwi-buzzer' };
  }
  if (t === 'esp32_relay_module') return { tag: 'custom-breakout', isCustomBreakout: true };
  if (t === 'esp32_ds1307_set' || t === 'esp32_ds1307_read') return { tag: 'wokwi-ds1307' };
  if (t === 'esp32_adc_read' || t === 'esp32_potentiometer_read') {
    return { tag: 'wokwi-potentiometer' };
  }
  if (t === 'esp32_ldr_read' || t === 'esp32_ldr_digital_read' || t === 'esp32_bh1750_read' || t === 'esp32_uv_read') {
    return { tag: 'wokwi-photoresistor-sensor' };
  }
  if (t === 'esp32_pir_motion' || t === 'esp32_radar_motion') {
    return { tag: 'wokwi-pir-motion-sensor' };
  }
  if (t === 'esp32_ntc_read' || t === 'esp32_ds18b20_read' || t === 'esp32_lm35_read' || t === 'esp32_mlx90614_read') {
    return { tag: 'wokwi-ntc-temperature-sensor' };
  }
  if (t === 'esp32_flame_detected' || t === 'esp32_flame_analog_read') {
    return { tag: 'wokwi-flame-sensor' };
  }
  if (
    t === 'esp32_gas_sensor_read' ||
    t === 'esp32_mq2_gas_read' ||
    t === 'esp32_mq3_alcohol_read' ||
    t === 'esp32_mq4_methane_read' ||
    t === 'esp32_mq7_co_read' ||
    t === 'esp32_mq135_air_read' ||
    t === 'esp32_ccs811_read' ||
    t === 'esp32_dust_pm25_read' ||
    t === 'esp32_pms5003_read'
  ) {
    return { tag: 'wokwi-gas-sensor' };
  }
  if (t === 'esp32_sound_read') return { tag: 'wokwi-big-sound-sensor' };
  if (
    t === 'esp32_mpu6050_read' ||
    t === 'esp32_mpu9250_read' ||
    t === 'esp32_adxl345_read' ||
    t === 'esp32_qmc5883_read' ||
    t === 'esp32_hmc5883l_read'
  ) {
    return { tag: 'wokwi-mpu6050' };
  }
  if (t === 'esp32_hx711_read') return { tag: 'wokwi-hx711' };
  if (t === 'esp32_encoder_read') return { tag: 'wokwi-ky-040' };
  if (t === 'esp32_joystick_read' || t === 'esp32_joystick_axis_read') {
    return { tag: 'wokwi-analog-joystick' };
  }
  if (
    t === 'esp32_max30102_read' ||
    t === 'esp32_max30100_read' ||
    t === 'esp32_pulse_xd58c_read' ||
    t === 'esp32_emg_muscle_read'
  ) {
    return { tag: 'wokwi-heart-beat-sensor' };
  }
  if (
    t === 'esp32_ir_recv_active' ||
    t === 'esp32_ir_recv_code' ||
    t === 'esp32_ir_obstacle' ||
    t === 'esp32_obstacle_avoidance' ||
    t === 'esp32_line_tracking' ||
    t === 'esp32_photo_interrupter'
  ) {
    return { tag: 'wokwi-ir-receiver' };
  }
  if (
    t === 'esp32_vibration_sensor' ||
    t === 'esp32_tilt_sensor' ||
    t === 'esp32_magnetic_detected' ||
    t === 'esp32_hall_sensor' ||
    t === 'esp32_reed_switch' ||
    t === 'esp32_water_float_switch' ||
    t === 'esp32_raindrop_digital' ||
    t === 'esp32_lj12a3_inductive' ||
    t === 'esp32_ljc18a3_capacitive'
  ) {
    return { tag: 'wokwi-tilt-switch' };
  }
  return { tag: 'custom-breakout', isCustomBreakout: true };
}

// Width and height (with the name above the part) of parts that do not fit in one layout slot
const LARGE_PARTS: Record<string, [number, number]> = {
  'wokwi-lcd1602': [302, 161],
  'wokwi-lcd2004': [355, 205],
  'wokwi-membrane-keypad': [266, 312],
  'wokwi-stepper-motor': [220, 260],
  'wokwi-neopixel-matrix': [198, 203],
};

export function partSize(tag: string): { width: number; height: number } {
  const [width, height] = LARGE_PARTS[tag] ?? [165, 138];
  return { width, height };
}

export function buildAutoLayoutParts(
  modules: ConnectedModule[],
  existingPositions?: Map<string, { x: number; y: number }>,
  minSlotX = 205,
): WokwiPartInstance[] {
  const externalModules = modules.filter((m) => m.id !== 'builtin_led');
  const col1 = Math.max(205, Math.round(minSlotX));
  const col2 = col1 + 185;
  const col3 = col2 + 185;
  // Compact coordinates tailored so MCU + peripherals fit cleanly without overlapping wide boards
  const slots = [
    { x: col1, y: 28 },
    { x: col1, y: 185 },
    { x: col2, y: 28 },
    { x: col2, y: 185 },
    { x: 34, y: 278 },
    { x: col1, y: 335 },
    { x: col2, y: 335 },
    { x: col3, y: 28 },
    { x: col3, y: 185 },
  ];

  const placed: { x: number; y: number; width: number; height: number }[] = [];
  for (const mod of externalModules) {
    const saved = existingPositions?.get(mod.id);
    if (saved) placed.push({ ...saved, ...partSize(mapModuleToWokwiTag(mod).tag) });
  }
  const findSpot = (tag: string) => {
    const size = partSize(tag);
    const isFree = (s: { x: number; y: number }) =>
      placed.every(
        (p) => s.x >= p.x + p.width || p.x >= s.x + size.width || s.y >= p.y + p.height || p.y >= s.y + size.height,
      ) &&
      // The slot under the board is only as wide as compact MCUs
      (s.x >= col1 || (col1 <= 215 && size.width <= 165));
    const maxBottom = placed.length > 0 ? Math.max(...placed.map((p) => p.y + p.height)) : 165;
    const spot = slots.find(isFree) ?? { x: col1, y: maxBottom + 24 };
    placed.push({ ...spot, ...size });
    return spot;
  };

  return externalModules.map((mod) => {
    const mapped = mapModuleToWokwiTag(mod);
    const spot = existingPositions?.get(mod.id) ?? findSpot(mapped.tag);
    return {
      id: mod.id,
      tag: mapped.tag,
      label: mod.title,
      x: spot.x,
      y: spot.y,
      attrs: mapped.attrs,
      sourceModule: mod,
      isCustomBreakout: mapped.isCustomBreakout,
      breakoutPins: mod.wires.map((w) => w.modulePin),
    };
  });
}

function stripPinDecorations(raw: string): string {
  return raw.replace(/\s*\(.*?\)\s*/g, '').trim();
}

export function resolveMcuElementPin(pinInfo: ElementPin[], mcuPinLabel: string, role: WireRole): ElementPin | null {
  if (!pinInfo || pinInfo.length === 0) return null;
  const clean = stripPinDecorations(mcuPinLabel).toUpperCase();

  if (role === 'power' || clean === '3.3V' || clean === '5V' || clean === 'VCC') {
    const want5V = clean === '5V';
    const exact = pinInfo.find((p) =>
      want5V
        ? ['5V', 'VIN', 'VBUS'].includes(p.name.toUpperCase())
        : ['3V3', '3.3V', 'VCC', '5V', 'VIN'].includes(p.name.toUpperCase()),
    );
    if (exact) return exact;
    return (
      pinInfo.find((p) => p.signals?.some((s) => s.type === 'power' && s.signal === 'VCC')) ??
      pinInfo[0]
    );
  }

  if (role === 'ground' || clean === 'GND') {
    return (
      pinInfo.find((p) => p.name.toUpperCase().startsWith('GND')) ??
      pinInfo.find((p) => p.signals?.some((s) => s.type === 'power' && s.signal === 'GND')) ??
      pinInfo[0]
    );
  }

  if (role === 'i2c_sda') {
    const bySig = pinInfo.find((p) => p.signals?.some((s) => s.type === 'i2c' && s.signal === 'SDA'));
    if (bySig) return bySig;
  }
  if (role === 'i2c_scl') {
    const bySig = pinInfo.find((p) => p.signals?.some((s) => s.type === 'i2c' && s.signal === 'SCL'));
    if (bySig) return bySig;
  }

  // Extract pin number or token: "GPIO 21" -> "21", "D13" -> "13", "GP4" -> "4", "A0" -> "A0"
  const numMatch = clean.match(/^(?:GPIO\s*|GP|D|IO)?(\d+)$/);
  if (numMatch) {
    const n = numMatch[1];
    const candidates = [`D${n}`, n, `GP${n}`, `IO${n}`];
    if (n === '16') candidates.push('RX2');
    if (n === '17') candidates.push('TX2');
    if (n === '36') candidates.push('VP', 'A0');
    if (n === '39') candidates.push('VN', 'A3');
    if (n === '1') candidates.push('TX0', 'TX');
    if (n === '3') candidates.push('RX0', 'RX');

    for (const c of candidates) {
      const found = pinInfo.find((p) => p.name.toUpperCase() === c || p.name.toUpperCase().startsWith(`${c}.`));
      if (found) return found;
    }
  }

  // Analog or named pins like A0..A7, PC13
  const direct = pinInfo.find(
    (p) => p.name.toUpperCase() === clean || p.name.toUpperCase().startsWith(`${clean}.`),
  );
  if (direct) return direct;

  return pinInfo[0];
}

export function resolveModuleElementPin(
  pinInfo: ElementPin[],
  wire: PinWire,
  signalIndex = 0,
): ElementPin | null {
  if (!pinInfo || pinInfo.length === 0) return null;
  const target = stripPinDecorations(wire.modulePin).toUpperCase();

  // 1. Exact name match
  const exact = pinInfo.find((p) => p.name.toUpperCase() === target);
  if (exact) return exact;

  // 2. Role-based match
  if (wire.role === 'power') {
    return (
      pinInfo.find((p) => ['VCC', '3V3', '5V', 'V+', 'VDD', 'VIN', '+'].includes(p.name.toUpperCase())) ??
      pinInfo.find((p) => p.signals?.some((s) => s.type === 'power' && s.signal === 'VCC')) ??
      pinInfo[0]
    );
  }

  if (wire.role === 'ground') {
    return (
      pinInfo.find((p) => ['GND', 'C', '2.R', 'GND.1', '-'].includes(p.name.toUpperCase())) ??
      pinInfo.find((p) => p.signals?.some((s) => s.type === 'power' && s.signal === 'GND')) ??
      pinInfo[pinInfo.length - 1]
    );
  }

  if (wire.role === 'i2c_sda') {
    return (
      pinInfo.find((p) => ['SDA', 'DATA', 'SDI'].includes(p.name.toUpperCase())) ??
      pinInfo.find((p) => p.signals?.some((s) => s.type === 'i2c' && s.signal === 'SDA')) ??
      pinInfo[0]
    );
  }

  if (wire.role === 'i2c_scl') {
    return (
      pinInfo.find((p) => ['SCL', 'CLK', 'SCK'].includes(p.name.toUpperCase())) ??
      pinInfo.find((p) => p.signals?.some((s) => s.type === 'i2c' && s.signal === 'SCL')) ??
      pinInfo[0]
    );
  }

  // 3. Common component pin aliases (LED 'A', Pushbutton '1.l', DHT 'SDA', Pot 'SIG', Sensor 'OUT'/'AO'/'DO')
  const aliasMap: Record<string, string[]> = {
    'IN / +': ['A', 'IN', 'SIG', 'DIN', '1'],
    'PIN 1': ['1.L', '1', 'SIG', 'OUT'],
    PWM: ['PWM', 'SIG', 'IN'],
    DATA: ['SDA', 'DATA', 'OUT', 'SIG', 'DQ'],
    TRIG: ['TRIG', 'TRG'],
    ECHO: ['ECHO', 'ECH'],
    'DT': ['DT', 'DOUT', 'DAT'],
    'SCK': ['SCK', 'CLK'],
    'CLK': ['CLK', 'SCK'],
    'VRX / VRY': ['HORZ', 'VERT', 'SIG', 'OUT'],
  };
  const aliases = aliasMap[target] ?? ['SIG', 'OUT', 'AO', 'DO', 'SDA', 'A', '1.L', 'DAT'];
  for (const a of aliases) {
    const m = pinInfo.find((p) => p.name.toUpperCase() === a);
    if (m) return m;
  }

  // 4. Fallback to Nth non-power, non-NC pin
  const nonPower = pinInfo.filter(
    (p) =>
      !['VCC', 'GND', '3V3', '5V', 'V+', 'NC'].includes(p.name.toUpperCase()) &&
      !p.signals?.some((s) => s.type === 'power'),
  );
  return nonPower[signalIndex % Math.max(1, nonPower.length)] ?? pinInfo[0];
}
