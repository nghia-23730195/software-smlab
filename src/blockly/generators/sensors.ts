import { Order, pythonGenerator } from 'blockly/python';
import { formatMicroPythonPin, getActiveBoard } from '../../boards';

function addDef(name: string, code: string): void {
  const defs = (pythonGenerator as unknown as { definitions_: Record<string, string> }).definitions_;
  if (defs && !defs[name]) {
    defs[name] = code;
  }
}

function ensureI2c(): void {
  const board = getActiveBoard();
  addDef('import_pin', 'from machine import Pin');
  addDef('import_softi2c', 'from machine import SoftI2C');
  addDef(
    'i2c_default',
    `_i2c = SoftI2C(scl=Pin(${formatMicroPythonPin(board.defaultI2c.scl)}), sda=Pin(${formatMicroPythonPin(board.defaultI2c.sda)}), freq=100000)`,
  );
}

function ensureAdcReader(pin: string): { adcVar: string; readExpr: string; maxVal: number } {
  const board = getActiveBoard();
  addDef('import_adc', 'from machine import ADC');
  if (board.adcStyle === 'esp8266') {
    addDef('adc_0', '_adc_0 = ADC(0)');
    return { adcVar: '_adc_0', readExpr: '_adc_0.read()', maxVal: 1023 };
  }
  addDef('import_pin', 'from machine import Pin');
  const pinArg = formatMicroPythonPin(pin);
  if (board.adcStyle === 'rp2' || board.adcStyle === 'stm32') {
    addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))`);
    return { adcVar: `_adc_${pin}`, readExpr: `_adc_${pin}.read_u16()`, maxVal: 65535 };
  }
  addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))\n_adc_${pin}.atten(ADC.ATTN_11DB)`);
  return { adcVar: `_adc_${pin}`, readExpr: `_adc_${pin}.read()`, maxVal: 4095 };
}

const ESP32_INPUT_ONLY_PINS = new Set(['34', '35', '36', '39']);

function ensurePullDownPin(pin: string): string {
  const board = getActiveBoard();
  addDef('import_pin', 'from machine import Pin');
  const pinArg = formatMicroPythonPin(pin);
  const supportsPullDown =
    board.adcStyle !== 'esp8266' && !(board.adcStyle === 'esp32' && ESP32_INPUT_ONLY_PINS.has(String(pin)));
  const varName = supportsPullDown ? `_pin_pd_${pin}` : `_pin_in_${pin}`;
  const defKey = supportsPullDown ? `pin_pd_${pin}` : `pin_in_${pin}`;
  addDef(
    defKey,
    supportsPullDown ? `${varName} = Pin(${pinArg}, Pin.IN, Pin.PULL_DOWN)` : `${varName} = Pin(${pinArg}, Pin.IN)`,
  );
  return varName;
}

export function registerMarketSensorGenerators(): void {
  // 1. DS18B20 (1-Wire)
  pythonGenerator.forBlock['esp32_ds18b20_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_onewire', 'import onewire');
    addDef('import_ds18x20', 'import ds18x20');
    addDef('import_time', 'import time');
    const pin = block.getFieldValue('PIN');
    addDef(`ds18_${pin}`, `_ds_${pin} = ds18x20.DS18X20(onewire.OneWire(Pin(${formatMicroPythonPin(pin)})))`);
    addDef(
      'helper_ds18b20',
      [
        'def _read_ds18b20(ds):',
        '  roms = ds.scan()',
        '  if not roms:',
        '    return -999',
        '  ds.convert_temp()',
        '  time.sleep_ms(750)',
        '  return round(ds.read_temp(roms[0]), 1)',
      ].join('\n'),
    );
    return [`_read_ds18b20(_ds_${pin})`, Order.FUNCTION_CALL];
  };

  // 2. BMP280 / BME280 (I2C)
  pythonGenerator.forBlock['esp32_bmp280_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef('import_time', 'import time');
    addDef(
      'helper_bmp280',
      [
        '_bmp280_cal = {}',
        'def _read_bmp280(addr, metric):',
        '  if addr not in _bmp280_cal:',
        '    raw_cal = _i2c.readfrom_mem(addr, 0x88, 24)',
        '    _bmp280_cal[addr] = struct.unpack("<HhhHhhhhhhhh", raw_cal)',
        '    _i2c.writeto_mem(addr, 0xF4, b"\\x27")',
        '    time.sleep_ms(50)',
        '  T1, T2, T3, P1, P2, P3, P4, P5, P6, P7, P8, P9 = _bmp280_cal[addr]',
        '  data = _i2c.readfrom_mem(addr, 0xF7, 6)',
        '  adc_p = (data[0] << 12) | (data[1] << 4) | (data[2] >> 4)',
        '  adc_t = (data[3] << 12) | (data[4] << 4) | (data[5] >> 4)',
        '  v1 = (adc_t / 16384.0 - T1 / 1024.0) * T2',
        '  v2 = ((adc_t / 131072.0 - T1 / 8192.0) ** 2) * T3',
        '  t_fine = v1 + v2',
        '  temp = t_fine / 5120.0',
        '  if metric == "TEMP":',
        '    return round(temp, 1)',
        '  p1 = t_fine / 2.0 - 64000.0',
        '  p2 = p1 * p1 * P6 / 32768.0 + p1 * P5 * 2.0',
        '  p2 = p2 / 4.0 + P4 * 65536.0',
        '  p1 = (P3 * p1 * p1 / 524288.0 + P2 * p1) / 524288.0',
        '  p1 = (1.0 + p1 / 32768.0) * P1',
        '  if p1 == 0:',
        '    return 0',
        '  p = 1048576.0 - adc_p',
        '  p = (p - p2 / 4096.0) * 6250.0 / p1',
        '  p = p + (P9 * p * p / 2147483648.0 + p * P8 / 32768.0 + P7) / 16.0',
        '  hpa = p / 100.0',
        '  if metric == "PRESSURE":',
        '    return round(hpa, 1)',
        '  return round(44330.0 * (1.0 - (hpa / 1013.25) ** 0.1903), 1)',
      ].join('\n'),
    );
    const addr = block.getFieldValue('ADDR');
    const metric = block.getFieldValue('METRIC');
    return [`_read_bmp280(${addr}, "${metric}")`, Order.FUNCTION_CALL];
  };

  // 3. Soil Moisture (ADC: Resistive or Capacitive v1.2/v2.0)
  pythonGenerator.forBlock['esp32_soil_moisture_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    const typ = block.getFieldValue('TYPE') || 'RESISTIVE';
    if (typ === 'CAPACITIVE') {
      const dry = Math.round(maxVal * 0.78);
      const wet = Math.round(maxVal * 0.34);
      return [`round(max(0, min(100, (${dry} - ${readExpr}) * 100 / ${dry - wet})), 1)`, Order.FUNCTION_CALL];
    }
    return [`round(max(0, min(100, (${maxVal} - ${readExpr}) * 100 / ${maxVal})), 1)`, Order.FUNCTION_CALL];
  };

  // 4. Water / Rain Level (ADC)
  pythonGenerator.forBlock['esp32_water_level_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  // 5. LDR Light Level (ADC: 16x oversampled over 10ms 100Hz lamp cycle + ESP32 eFuse read_uv + fast-snap EMA)
  pythonGenerator.forBlock['esp32_ldr_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const { adcVar, maxVal } = ensureAdcReader(pin);
    const dark = Number(block.getFieldValue('DARK') ?? 92);
    const bright = Number(block.getFieldValue('BRIGHT') ?? 8);
    if (dark === bright) return ['0', Order.ATOMIC];
    addDef('import_time', 'import time');
    addDef(
      'helper_ldr',
      [
        '_ldr_ema = {}',
        'def _read_ldr(key, adc, max_val, dark_pct, bright_pct):',
        '  if dark_pct == bright_pct:',
        '    return 0.0',
        '  use_uv = hasattr(adc, "read_uv")',
        '  use_u16 = (not use_uv) and hasattr(adc, "read_u16") and max_val == 65535',
        '  samples = []',
        '  for _ in range(16):',
        '    if use_uv:',
        '      ratio = adc.read_uv() / 3150000.0',
        '    elif use_u16:',
        '      ratio = adc.read_u16() / 65535.0',
        '    else:',
        '      ratio = adc.read() / float(max_val)',
        '    samples.append(max(0.0, min(1.0, ratio)) * 100.0)',
        '    time.sleep_us(625)',
        '  samples.sort()',
        '  adc_pct = sum(samples[2:14]) / 12.0',
        '  val = max(0.0, min(100.0, (adc_pct - dark_pct) * 100.0 / (bright_pct - dark_pct)))',
        '  prev = _ldr_ema.get(key)',
        '  smoothed = val if (prev is None or abs(val - prev) >= 12.0) else (prev * 0.35 + val * 0.65)',
        '  _ldr_ema[key] = smoothed',
        '  return round(smoothed, 1)',
      ].join('\n'),
    );
    return [`_read_ldr("${pin}", ${adcVar}, ${maxVal}, ${dark}, ${bright})`, Order.FUNCTION_CALL];
  };

  // 6. BH1750 Lux (I2C)
  pythonGenerator.forBlock['esp32_bh1750_read'] = (block) => {
    ensureI2c();
    addDef('import_time', 'import time');
    addDef(
      'helper_bh1750',
      [
        'def _read_bh1750(addr):',
        '  _i2c.writeto(addr, b"\\x10")',
        '  time.sleep_ms(120)',
        '  d = _i2c.readfrom(addr, 2)',
        '  return round(((d[0] << 8) | d[1]) / 1.2, 1)',
      ].join('\n'),
    );
    const addr = block.getFieldValue('ADDR');
    return [`_read_bh1750(${addr})`, Order.FUNCTION_CALL];
  };

  // 7. PIR Motion (Digital, active HIGH with pull-down + 5ms glitch filter + optional rising-edge trigger)
  pythonGenerator.forBlock['esp32_pir_motion'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const trigger = block.getFieldValue('TRIGGER') || 'ACTIVE';
    const pinVar = ensurePullDownPin(pin);
    addDef('import_time', 'import time');
    addDef(
      'helper_pir',
      [
        '_pir_level = {}',
        '_pir_prev = {}',
        'def _read_pir(key, pin_obj, edge=False):',
        '  v = _pir_level.get(key, 0)',
        '  candidate = pin_obj.value()',
        '  if candidate != v:',
        '    for _ in range(6):',
        '      time.sleep_ms(10)',
        '      if pin_obj.value() != candidate: break',
        '    else:',
        '      v = candidate',
        '      _pir_level[key] = v',
        '  if not edge: return v == 1',
        '  prev = _pir_prev.get(key, 0)',
        '  _pir_prev[key] = v',
        '  return v == 1 and prev == 0',
      ].join('\n'),
    );
    return [`_read_pir("${pin}", ${pinVar}, ${trigger === 'EDGE' ? 'True' : 'False'})`, Order.FUNCTION_CALL];
  };

  // 8. IR Obstacle / Line Tracking
  pythonGenerator.forBlock['esp32_ir_obstacle'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
    const targetLevel = mode === 'OBSTACLE' ? 0 : 1;
    return [`(_pin_in_${pin}.value() == ${targetLevel})`, Order.RELATIONAL];
  };

  // 9. TTP223 Capacitive Touch (active HIGH)
  pythonGenerator.forBlock['esp32_touch_sensor'] = (block) => {
    const pinVar = ensurePullDownPin(block.getFieldValue('PIN'));
    return [`(${pinVar}.value() == 1)`, Order.RELATIONAL];
  };

  // 10. Vibration / Tilt (SW-420, active HIGH)
  pythonGenerator.forBlock['esp32_vibration_sensor'] = (block) => {
    const pinVar = ensurePullDownPin(block.getFieldValue('PIN'));
    return [`(${pinVar}.value() == 1)`, Order.RELATIONAL];
  };

  // 11. MQ-2 / MQ-5 / MQ-135 Gas Sensor (ADC)
  pythonGenerator.forBlock['esp32_gas_sensor_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  // 12. Flame Sensor (active LOW)
  pythonGenerator.forBlock['esp32_flame_detected'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // 13. Sound / Mic Level (ADC)
  pythonGenerator.forBlock['esp32_sound_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  // 14. MPU6050 6-Axis IMU (I2C 0x68)
  pythonGenerator.forBlock['esp32_mpu6050_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef(
      'helper_mpu6050',
      [
        '_mpu6050_ready = False',
        'def _read_mpu6050(metric):',
        '  global _mpu6050_ready',
        '  if not _mpu6050_ready:',
        '    _i2c.writeto_mem(0x68, 0x6B, b"\\x00")',
        '    _mpu6050_ready = True',
        '  raw = struct.unpack(">hhhhhhh", _i2c.readfrom_mem(0x68, 0x3B, 14))',
        '  if metric == "AX": return round(raw[0] / 16384.0, 2)',
        '  if metric == "AY": return round(raw[1] / 16384.0, 2)',
        '  if metric == "AZ": return round(raw[2] / 16384.0, 2)',
        '  if metric == "TEMP": return round(raw[3] / 340.0 + 36.53, 1)',
        '  if metric == "GX": return round(raw[4] / 131.0, 1)',
        '  if metric == "GY": return round(raw[5] / 131.0, 1)',
        '  return round(raw[6] / 131.0, 1)',
      ].join('\n'),
    );
    const metric = block.getFieldValue('METRIC');
    return [`_read_mpu6050("${metric}")`, Order.FUNCTION_CALL];
  };

  // 15. Hall / Reed Magnetic Sensor (active LOW)
  pythonGenerator.forBlock['esp32_magnetic_detected'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // 16. Analog Joystick Axis (-100 to +100)
  pythonGenerator.forBlock['esp32_joystick_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    const mid = Math.round(maxVal / 2);
    return [`max(-100, min(100, int((${readExpr} - ${mid}) * 100 / ${mid})))`, Order.FUNCTION_CALL];
  };
}
