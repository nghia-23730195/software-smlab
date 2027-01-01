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

function ensureAdcReader(pin: string): { readExpr: string; maxVal: number; vRef: number } {
  const board = getActiveBoard();
  addDef('import_adc', 'from machine import ADC');
  if (board.adcStyle === 'esp8266') {
    addDef('adc_0', '_adc_0 = ADC(0)');
    return { readExpr: '_adc_0.read()', maxVal: 1023, vRef: 3.3 };
  }
  addDef('import_pin', 'from machine import Pin');
  const pinArg = formatMicroPythonPin(pin);
  if (board.adcStyle === 'rp2' || board.adcStyle === 'stm32') {
    addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))`);
    return { readExpr: `_adc_${pin}.read_u16()`, maxVal: 65535, vRef: 3.3 };
  }
  addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))\n_adc_${pin}.atten(ADC.ATTN_11DB)`);
  return { readExpr: `_adc_${pin}.read()`, maxVal: 4095, vRef: 3.3 };
}

export function registerAdvancedSensorMicroPython(): void {
  // =========================================================================
  // 1. Agriculture & Hydroponics
  // =========================================================================
  pythonGenerator.forBlock['esp32_water_float_switch'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // =========================================================================
  // 2. Advanced Weather, Dust & Gas (BMP180, BME280, MQ-4/7/135, PMS5003, Raindrop)
  // =========================================================================
  pythonGenerator.forBlock['esp32_bmp180_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef('import_time', 'import time');
    addDef(
      'helper_bmp180',
      [
        '_bmp180_cal = None',
        'def _read_bmp180(metric):',
        '  global _bmp180_cal',
        '  if _bmp180_cal is None:',
        '    _bmp180_cal = struct.unpack(">hhhHHHhhhhh", _i2c.readfrom_mem(0x77, 0xAA, 22))',
        '  AC1, AC2, AC3, AC4, AC5, AC6, B1, B2, MB, MC, MD = _bmp180_cal',
        '  _i2c.writeto_mem(0x77, 0xF4, b"\\x2E"); time.sleep_ms(5)',
        '  ut = struct.unpack(">H", _i2c.readfrom_mem(0x77, 0xF6, 2))[0]',
        '  x1 = ((ut - AC6) * AC5) >> 15',
        '  x2 = (MC << 11) // (x1 + MD) if (x1 + MD) != 0 else 0',
        '  b5 = x1 + x2',
        '  temp = ((b5 + 8) >> 4) / 10.0',
        '  if metric == "TEMP": return round(temp, 1)',
        '  _i2c.writeto_mem(0x77, 0xF4, b"\\x34"); time.sleep_ms(5)',
        '  up = struct.unpack(">H", _i2c.readfrom_mem(0x77, 0xF6, 2))[0]',
        '  b6 = b5 - 4000',
        '  x1 = (B2 * ((b6 * b6) >> 12)) >> 11; x2 = (AC2 * b6) >> 11; x3 = x1 + x2',
        '  b3 = (((AC1 * 4 + x3) + 2) >> 2)',
        '  x1 = (AC3 * b6) >> 13; x2 = (B1 * ((b6 * b6) >> 12)) >> 16; x3 = ((x1 + x2) + 2) >> 2',
        '  b4 = (AC4 * (x3 + 32768)) >> 15',
        '  b7 = (up - b3) * 50000',
        '  if b4 == 0: return 0',
        '  p = (b7 * 2) // b4 if b7 < 0x80000000 else (b7 // b4) * 2',
        '  x1 = (p >> 8) * (p >> 8); x1 = (x1 * 3038) >> 16; x2 = (-7357 * p) >> 16',
        '  pa = p + ((x1 + x2 + 3791) >> 4)',
        '  hpa = pa / 100.0',
        '  if metric == "PRESSURE": return round(hpa, 1)',
        '  return round(44330.0 * (1.0 - (hpa / 1013.25) ** 0.1903), 1)',
      ].join('\n'),
    );
    return [`_read_bmp180("${block.getFieldValue('METRIC')}")`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_bme280_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef('import_time', 'import time');
    addDef(
      'helper_bme280',
      [
        '_bme280_cal = {}',
        'def _read_bme280(addr, metric):',
        '  if addr not in _bme280_cal:',
        '    tp = struct.unpack("<HhhHhhhhhhhh", _i2c.readfrom_mem(addr, 0x88, 24))',
        '    h1 = _i2c.readfrom_mem(addr, 0xA1, 1)[0]',
        '    hb = _i2c.readfrom_mem(addr, 0xE1, 7)',
        '    h2 = struct.unpack("<h", hb[0:2])[0]; h3 = hb[2]',
        '    h4 = (hb[3] << 4) | (hb[4] & 0x0F); h4 = h4 - 4096 if h4 > 2047 else h4',
        '    h5 = (hb[5] << 4) | (hb[4] >> 4); h5 = h5 - 4096 if h5 > 2047 else h5',
        '    h6 = hb[6] - 256 if hb[6] > 127 else hb[6]',
        '    _bme280_cal[addr] = (tp, (h1, h2, h3, h4, h5, h6))',
        '    _i2c.writeto_mem(addr, 0xF2, b"\\x01"); _i2c.writeto_mem(addr, 0xF4, b"\\x27"); time.sleep_ms(30)',
        '  (T1, T2, T3, P1, P2, P3, P4, P5, P6, P7, P8, P9), (H1, H2, H3, H4, H5, H6) = _bme280_cal[addr]',
        '  d = _i2c.readfrom_mem(addr, 0xF7, 8)',
        '  adc_p = (d[0] << 12) | (d[1] << 4) | (d[2] >> 4)',
        '  adc_t = (d[3] << 12) | (d[4] << 4) | (d[5] >> 4)',
        '  adc_h = (d[6] << 8) | d[7]',
        '  t_fine = (adc_t / 16384.0 - T1 / 1024.0) * T2 + ((adc_t / 131072.0 - T1 / 8192.0) ** 2) * T3',
        '  if metric == "TEMP": return round(t_fine / 5120.0, 1)',
        '  if metric == "HUM":',
        '    vh = t_fine - 76800.0',
        '    vh = (adc_h - (H4 * 64.0 + H5 / 16384.0 * vh)) * (H2 / 65536.0 * (1.0 + H6 / 67108864.0 * vh * (1.0 + H3 / 67108864.0 * vh)))',
        '    vh = vh * (1.0 - H1 * vh / 524288.0)',
        '    return round(max(0.0, min(100.0, vh)), 1)',
        '  p1 = t_fine / 2.0 - 64000.0',
        '  p2 = (p1 * p1 * P6 / 32768.0 + p1 * P5 * 2.0) / 4.0 + P4 * 65536.0',
        '  p1 = (1.0 + ((P3 * p1 * p1 / 524288.0 + P2 * p1) / 524288.0) / 32768.0) * P1',
        '  if p1 == 0: return 0',
        '  p = ((1048576.0 - adc_p) - p2 / 4096.0) * 6250.0 / p1',
        '  hpa = (p + (P9 * p * p / 2147483648.0 + p * P8 / 32768.0 + P7) / 16.0) / 100.0',
        '  if metric == "PRESSURE": return round(hpa, 1)',
        '  return round(44330.0 * (1.0 - (hpa / 1013.25) ** 0.1903), 1)',
      ].join('\n'),
    );
    const addr = block.getFieldValue('ADDR');
    const metric = block.getFieldValue('METRIC');
    return [`_read_bme280(${addr}, "${metric}")`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_mq4_methane_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_mq7_co_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_mq135_air_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_pms5003_read'] = (block) => {
    addDef('import_uart', 'from machine import UART');
    const rx = formatMicroPythonPin(block.getFieldValue('RX'));
    const tx = formatMicroPythonPin(block.getFieldValue('TX'));
    const metric = block.getFieldValue('METRIC');
    // Only the ESP32 and ESP32-S3 have a UART2
    const uartId = ['ESP32', 'ESP32-S3'].includes(getActiveBoard().chipFamily) ? 2 : 1;
    addDef('pms_uart_init', `_pms_uart = UART(${uartId}, baudrate=9600, rx=${rx}, tx=${tx})`);
    addDef(
      'helper_pms5003',
      [
        '_pms_cache = {"PM1": 0, "PM25": 0, "PM10": 0}',
        'def _read_pms5003(metric):',
        '  if _pms_uart.any() >= 32:',
        '    buf = _pms_uart.read()',
        '    idx = buf.rfind(b"BM") if buf else -1',
        '    if idx >= 0 and len(buf) >= idx + 32:',
        '      f = buf[idx:idx + 32]',
        '      _pms_cache["PM1"]  = (f[10] << 8) | f[11]',
        '      _pms_cache["PM25"] = (f[12] << 8) | f[13]',
        '      _pms_cache["PM10"] = (f[14] << 8) | f[15]',
        '  return _pms_cache.get(metric, 0)',
      ].join('\n'),
    );
    return [`_read_pms5003("${metric}")`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_raindrop_analog'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(max(0, min(100, (${maxVal} - ${readExpr}) * 100 / ${maxVal})), 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_raindrop_digital'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // =========================================================================
  // 3. Medical & Biometrics (XD-58C, MAX30100, AS608/R307 Fingerprint, EMG, MLX90614)
  // =========================================================================
  pythonGenerator.forBlock['esp32_pulse_xd58c_read'] = (block) => {
    const mode = block.getFieldValue('MODE');
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    if (mode === 'RAW') {
      return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
    }
    addDef('import_time', 'import time');
    addDef(
      'helper_xd58c',
      [
        '_pulse_state = {"above": False, "last_ms": 0, "bpm": 72}',
        'def _read_xd58c_bpm(raw, max_val):',
        '  pct = raw * 100.0 / max_val',
        '  now = time.ticks_ms()',
        '  if pct > 58 and not _pulse_state["above"]:',
        '    _pulse_state["above"] = True',
        '    dt = time.ticks_diff(now, _pulse_state["last_ms"])',
        '    if 300 < dt < 1600:',
        '      _pulse_state["bpm"] = int(round(60000.0 / dt))',
        '    _pulse_state["last_ms"] = now',
        '  elif pct < 48:',
        '    _pulse_state["above"] = False',
        '  return _pulse_state["bpm"]',
      ].join('\n'),
    );
    return [`_read_xd58c_bpm(${readExpr}, ${maxVal})`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_max30100_read'] = (block) => {
    ensureI2c();
    const ch = block.getFieldValue('CH');
    addDef(
      'helper_max30100',
      [
        '_max30100_ready = False',
        'def _read_max30100(ch):',
        '  global _max30100_ready',
        '  if not _max30100_ready:',
        '    _i2c.writeto_mem(0x57, 0x06, b"\\x03"); _i2c.writeto_mem(0x57, 0x07, b"\\x03"); _i2c.writeto_mem(0x57, 0x09, b"\\x33")',
        '    _max30100_ready = True',
        '  d = _i2c.readfrom_mem(0x57, 0x05, 4)',
        '  ir = (d[0] << 8) | d[1]',
        '  red = (d[2] << 8) | d[3]',
        '  return ir if ch == "IR" else red',
      ].join('\n'),
    );
    return [`_read_max30100("${ch}")`, Order.FUNCTION_CALL];
  };

  const ensureFingerprintDriver = (rxPin: string, txPin: string) => {
    addDef('import_uart', 'from machine import UART');
    addDef('import_time', 'import time');
    const rx = formatMicroPythonPin(rxPin);
    const tx = formatMicroPythonPin(txPin);
    addDef('fp_uart_init', `_fp_uart = UART(1, baudrate=57600, rx=${rx}, tx=${tx})`);
    addDef(
      'helper_as608',
      [
        'def _fp_cmd(payload):',
        '  ln = len(payload) + 2',
        '  chk = (1 + (ln >> 8) + (ln & 0xFF) + sum(payload)) & 0xFFFF',
        '  pkt = bytearray([0xEF, 0x01, 0xFF, 0xFF, 0xFF, 0xFF, 0x01, ln >> 8, ln & 0xFF]) + bytearray(payload) + bytearray([chk >> 8, chk & 0xFF])',
        '  while _fp_uart.any(): _fp_uart.read()',
        '  _fp_uart.write(pkt); time.sleep_ms(120)',
        '  resp = _fp_uart.read() or b""',
        '  return resp if len(resp) >= 12 and resp[0] == 0xEF and resp[9] == 0x00 else None',
        'def _read_fingerprint_id():',
        '  if not _fp_cmd([0x01]): return -1',
        '  if not _fp_cmd([0x02, 0x01]): return -1',
        '  r = _fp_cmd([0x04, 0x01, 0x00, 0x00, 0x01, 0x2C])',
        '  return ((r[10] << 8) | r[11]) if r and len(r) >= 14 else -1',
      ].join('\n'),
    );
  };

  pythonGenerator.forBlock['esp32_fingerprint_check'] = (block) => {
    ensureFingerprintDriver(block.getFieldValue('RX'), block.getFieldValue('TX'));
    return ['_read_fingerprint_id()', Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_fingerprint_detected'] = (block) => {
    ensureFingerprintDriver(block.getFieldValue('RX'), block.getFieldValue('TX'));
    return ['(_read_fingerprint_id() >= 0)', Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_emg_muscle_read'] = (block) => {
    const { readExpr, maxVal } = ensureAdcReader(block.getFieldValue('PIN'));
    return [`round(${readExpr} * 100 / ${maxVal}, 1)`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_mlx90614_read'] = (block) => {
    ensureI2c();
    const target = block.getFieldValue('TARGET');
    const reg = target === 'OBJ' ? '0x07' : '0x06';
    addDef(
      'helper_mlx90614',
      [
        'def _read_mlx90614(reg):',
        '  d = _i2c.readfrom_mem(0x5A, reg, 3)',
        '  return round((((d[1] & 0x7F) << 8) | d[0]) * 0.02 - 273.15, 2)',
      ].join('\n'),
    );
    return [`_read_mlx90614(${reg})`, Order.FUNCTION_CALL];
  };

  // =========================================================================
  // 4. Robotics, Navigation & Precision (MPU9250 9-Axis, HMC5883L, TCS3200)
  // =========================================================================
  pythonGenerator.forBlock['esp32_mpu9250_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef('import_math', 'import math');
    const metric = block.getFieldValue('METRIC');
    addDef(
      'helper_mpu9250',
      [
        '_mpu9250_ready = False',
        'def _read_mpu9250(m):',
        '  global _mpu9250_ready',
        '  if not _mpu9250_ready:',
        '    _i2c.writeto_mem(0x68, 0x6B, b"\\x00")',
        '    _i2c.writeto_mem(0x68, 0x37, b"\\x02")',
        '    try: _i2c.writeto_mem(0x0C, 0x0A, b"\\x16")',
        '    except Exception: pass',
        '    _mpu9250_ready = True',
        '  if m in ("MX", "MY", "MZ"):',
        '    try:',
        '      md = struct.unpack("<hhhB", _i2c.readfrom_mem(0x0C, 0x03, 7))',
        '      idx = 0 if m == "MX" else (1 if m == "MY" else 2)',
        '      return round(md[idx] * 0.15, 1)',
        '    except Exception: return 0.0',
        '  raw = struct.unpack(">hhhhhhh", _i2c.readfrom_mem(0x68, 0x3B, 14))',
        '  ax, ay, az = raw[0] / 16384.0, raw[1] / 16384.0, raw[2] / 16384.0',
        '  if m == "PITCH": return round(math.atan2(-ax, math.sqrt(ay * ay + az * az)) * 180.0 / math.pi, 1)',
        '  if m == "ROLL":  return round(math.atan2(ay, az) * 180.0 / math.pi, 1)',
        '  if m == "AX": return round(ax, 2)',
        '  if m == "AY": return round(ay, 2)',
        '  if m == "AZ": return round(az, 2)',
        '  if m == "GX": return round(raw[4] / 131.0, 1)',
        '  if m == "GY": return round(raw[5] / 131.0, 1)',
        '  return round(raw[6] / 131.0, 1)',
      ].join('\n'),
    );
    return [`_read_mpu9250("${metric}")`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_hmc5883l_read'] = (block) => {
    ensureI2c();
    addDef('import_struct', 'import struct');
    addDef('import_math', 'import math');
    const metric = block.getFieldValue('METRIC');
    addDef(
      'helper_hmc5883l',
      [
        '_hmc_ready = False',
        'def _read_hmc5883l(m):',
        '  global _hmc_ready',
        '  if not _hmc_ready:',
        '    _i2c.writeto_mem(0x1E, 0x00, b"\\x70"); _i2c.writeto_mem(0x1E, 0x01, b"\\xA0"); _i2c.writeto_mem(0x1E, 0x02, b"\\x00")',
        '    _hmc_ready = True',
        '  x, z, y = struct.unpack(">hhh", _i2c.readfrom_mem(0x1E, 0x03, 6))',
        '  if m == "X": return x',
        '  if m == "Y": return y',
        '  if m == "Z": return z',
        '  deg = math.atan2(y, x) * 180.0 / math.pi',
        '  return round(deg + 360.0 if deg < 0 else deg, 1)',
      ].join('\n'),
    );
    return [`_read_hmc5883l("${metric}")`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_tcs3200_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time_pulse', 'from machine import time_pulse_us');
    const s2 = block.getFieldValue('S2');
    const s3 = block.getFieldValue('S3');
    const out = block.getFieldValue('OUT');
    const ch = block.getFieldValue('CHANNEL');
    addDef(`pin_out_${s2}`, `_pin_out_${s2} = Pin(${formatMicroPythonPin(s2)}, Pin.OUT)`);
    addDef(`pin_out_${s3}`, `_pin_out_${s3} = Pin(${formatMicroPythonPin(s3)}, Pin.OUT)`);
    addDef(`pin_in_${out}`, `_pin_in_${out} = Pin(${formatMicroPythonPin(out)}, Pin.IN)`);
    addDef(
      'helper_tcs3200',
      [
        'def _read_tcs3200(s2, s3, out, ch):',
        '  s2.value(1 if ch == "G" else 0)',
        '  s3.value(0 if ch == "R" else 1)',
        '  pw = time_pulse_us(out, 0, 25000)',
        '  if pw <= 0: return 0',
        '  return max(0, min(255, int(255 - (pw - 20) * 255 / 400)))',
      ].join('\n'),
    );
    return [`_read_tcs3200(_pin_out_${s2}, _pin_out_${s3}, _pin_in_${out}, "${ch}")`, Order.FUNCTION_CALL];
  };

  // =========================================================================
  // 5. Industrial & Power Monitoring (ACS712 AC RMS, ZMPT101B AC 220V, LJ12A3, LJC18A3)
  // =========================================================================
  pythonGenerator.forBlock['esp32_acs712_ac_read'] = (block) => {
    addDef('import_time', 'import time');
    const sens = block.getFieldValue('SENS');
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal, vRef } = ensureAdcReader(pin);
    const fnName = `_read_acs_ac_${pin}_${sens}`;
    addDef(
      fnName,
      [
        `def ${fnName}():`,
        '  lo, hi = 999999, 0',
        '  for _ in range(80):',
        `    v = ${readExpr}`,
        '    if v < lo: lo = v',
        '    if v > hi: hi = v',
        '    time.sleep_us(500)',
        `  vpp_mv = (hi - lo) * (${vRef} * 1000.0) / ${maxVal}`,
        `  arms = (vpp_mv * 0.35355) / ${sens}.0`,
        '  return 0.0 if arms < 0.08 else round(arms, 2)',
      ].join('\n'),
    );
    return [`${fnName}()`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_zmpt101b_read'] = (block) => {
    addDef('import_time', 'import time');
    addDef('import_math', 'import math');
    const pin = block.getFieldValue('PIN');
    const { readExpr, maxVal, vRef } = ensureAdcReader(pin);
    const fnName = `_read_zmpt_${pin}`;
    addDef(
      fnName,
      [
        `def ${fnName}():`,
        '  vals = []',
        '  for _ in range(80):',
        `    vals.append(${readExpr})`,
        '    time.sleep_us(500)',
        '  mid = sum(vals) / len(vals)',
        '  sq = sum((v - mid) ** 2 for v in vals) / len(vals)',
        `  v_rms = (math.sqrt(sq) * ${vRef} / ${maxVal}) * 260.0`,
        '  return 0.0 if v_rms < 8.0 else round(v_rms, 1)',
      ].join('\n'),
    );
    return [`${fnName}()`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_lj12a3_inductive'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const typ = block.getFieldValue('TYPE');
    if (typ === 'PNP') {
      addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
      return [`(_pin_in_${pin}.value() == 1)`, Order.RELATIONAL];
    }
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  pythonGenerator.forBlock['esp32_ljc18a3_capacitive'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const typ = block.getFieldValue('TYPE');
    if (typ === 'PNP') {
      addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
      return [`(_pin_in_${pin}.value() == 1)`, Order.RELATIONAL];
    }
    addDef(`pin_pu_${pin}`, `_pin_pu_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_pin_pu_${pin}.value() == 0)`, Order.RELATIONAL];
  };
}
