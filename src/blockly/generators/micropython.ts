import * as Blockly from 'blockly';
import { Order, pythonGenerator } from 'blockly/python';
import { formatMicroPythonPin, getActiveBoard, type BoardConfig } from '../../boards';
import { getTranslations, type Language } from '../../i18n';
import { stripDiacritics } from '../diacritics';
import { registerMarketSensorGenerators } from './sensors';
import { registerExtraMarketSensorGenerators } from './sensorsExtra';
import { registerDisplayGenerators } from './displays';
import { registerSensorKit42MicroPython } from './sensorKit42Py';
import { registerAdvancedSensorMicroPython } from './sensorsAdvancedPy';

let generatorsRegistered = false;

function addDef(name: string, code: string): void {
  const defs = (pythonGenerator as unknown as { definitions_: Record<string, string> }).definitions_;
  if (defs && !defs[name]) {
    defs[name] = code;
  }
}

export function registerMicroPythonGenerators(): void {
  if (generatorsRegistered) return;
  generatorsRegistered = true;

  // 1. Lifecycle
  pythonGenerator.forBlock['esp32_on_start'] = (block, generator) => {
    const branch = generator.statementToCode(block, 'DO');
    if (!branch.trim()) return '# Khởi động\npass\n';
    // Unindent 1 level because on_start runs at top-level
    return branch
      .split('\n')
      .map((line) => (line.startsWith(generator.INDENT) ? line.slice(generator.INDENT.length) : line))
      .join('\n');
  };

  pythonGenerator.forBlock['esp32_forever'] = (block, generator) => {
    const branch = generator.statementToCode(block, 'DO') || `${generator.INDENT}pass\n`;
    return `while True:\n${branch}`;
  };

  // 2. GPIO & LED
  pythonGenerator.forBlock['esp32_builtin_led'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const board = getActiveBoard();
    const state = block.getFieldValue('STATE');
    const isOn = state === 'ON';
    const rawLevel = board.ledActiveLow ? (isOn ? 0 : 1) : isOn ? 1 : 0;
    const pinArg = formatMicroPythonPin(board.ledPin);
    addDef(`led_builtin_${board.ledPin}`, `_led_builtin = Pin(${pinArg}, Pin.OUT)`);
    return `_led_builtin.value(${rawLevel})\n`;
  };

  pythonGenerator.forBlock['esp32_digital_write'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    const level = block.getFieldValue('LEVEL');
    addDef(`pin_out_${pin}`, `_pin_out_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.OUT)`);
    return `_pin_out_${pin}.value(${level})\n`;
  };

  pythonGenerator.forBlock['esp32_digital_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
    return [`_pin_in_${pin}.value()`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_ldr_digital_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time', 'import time');
    const pin = block.getFieldValue('PIN');
    addDef(`pin_in_${pin}`, `_pin_in_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN)`);
    addDef(
      'helper_ldr_do',
      [
        'def _read_ldr_do(pin_obj):',
        '  ones = 0',
        '  for _ in range(5):',
        '    ones += 1 if pin_obj.value() else 0',
        '    time.sleep_ms(2)',
        '  return 1 if ones >= 3 else 0',
      ].join('\n'),
    );
    return [`_read_ldr_do(_pin_in_${pin})`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_button_pressed'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    const pin = block.getFieldValue('PIN');
    addDef(`btn_${pin}`, `_btn_${pin} = Pin(${formatMicroPythonPin(pin)}, Pin.IN, Pin.PULL_UP)`);
    return [`(_btn_${pin}.value() == 0)`, Order.RELATIONAL];
  };

  // 3. PWM, Servo & ADC
  pythonGenerator.forBlock['esp32_pwm_write'] = (block, generator) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    addDef(
      'helper_pwm',
      [
        'def _set_pwm_percent(pwm_obj, percent):',
        '  p = max(0, min(100, float(percent)))',
        '  pwm_obj.duty_u16(int(p * 65535 / 100))',
      ].join('\n'),
    );
    const pin = block.getFieldValue('PIN');
    const duty = generator.valueToCode(block, 'DUTY', Order.NONE) || '0';
    addDef(`pwm_${pin}`, `_pwm_${pin} = PWM(Pin(${formatMicroPythonPin(pin)}), freq=1000)`);
    return `_set_pwm_percent(_pwm_${pin}, ${duty})\n`;
  };

  pythonGenerator.forBlock['esp32_servo_angle'] = (block, generator) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_pwm', 'from machine import PWM');
    addDef(
      'helper_servo',
      [
        'def _set_servo_angle(pwm_obj, angle):',
        '  a = max(0, min(180, float(angle)))',
        '  duty_u16 = int(1638 + (a / 180.0) * (8192 - 1638))',
        '  pwm_obj.duty_u16(duty_u16)',
      ].join('\n'),
    );
    const pin = block.getFieldValue('PIN');
    const angle = generator.valueToCode(block, 'ANGLE', Order.NONE) || '90';
    addDef(`servo_${pin}`, `_servo_${pin} = PWM(Pin(${formatMicroPythonPin(pin)}), freq=50)`);
    return `_set_servo_angle(_servo_${pin}, ${angle})\n`;
  };

  pythonGenerator.forBlock['esp32_adc_read'] = (block) => {
    const board = getActiveBoard();
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    addDef('import_adc', 'from machine import ADC');

    if (board.adcStyle === 'esp8266') {
      addDef('adc_0', '_adc_0 = ADC(0)');
      if (mode === 'PERCENT') {
        return ['round(_adc_0.read() * 100 / 1023, 1)', Order.FUNCTION_CALL];
      }
      return ['_adc_0.read()', Order.FUNCTION_CALL];
    }

    addDef('import_pin', 'from machine import Pin');
    const pinArg = formatMicroPythonPin(pin);
    if (board.adcStyle === 'rp2' || board.adcStyle === 'stm32') {
      addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))`);
      if (mode === 'PERCENT') {
        return [`round(_adc_${pin}.read_u16() * 100 / 65535, 1)`, Order.FUNCTION_CALL];
      }
      return [`(_adc_${pin}.read_u16() >> 4)`, Order.BITWISE_SHIFT];
    }

    addDef(`adc_${pin}`, `_adc_${pin} = ADC(Pin(${pinArg}))\n_adc_${pin}.atten(ADC.ATTN_11DB)`);
    if (mode === 'PERCENT') {
      return [`round(_adc_${pin}.read() * 100 / 4095, 1)`, Order.FUNCTION_CALL];
    }
    return [`_adc_${pin}.read()`, Order.FUNCTION_CALL];
  };

  // 4. Sensors
  pythonGenerator.forBlock['esp32_dht_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_dht', 'import dht');
    addDef('import_time', 'import time');
    const sensor = block.getFieldValue('SENSOR');
    const pin = block.getFieldValue('PIN');
    const metric = block.getFieldValue('METRIC');
    const varName = `_dht_${sensor.toLowerCase()}_${pin}`;
    addDef(varName, `${varName} = dht.${sensor}(Pin(${formatMicroPythonPin(pin)}))`);
    addDef(
      'helper_dht',
      [
        '_dht_last = {}',
        'def _read_dht(sensor, metric):',
        '  # The sensor fails when asked again too soon, so reuse the last measurement',
        '  now = time.ticks_ms()',
        '  last = _dht_last.get(id(sensor))',
        '  if last is None or time.ticks_diff(now, last) >= 2000:',
        '    try:',
        '      sensor.measure()',
        '    except OSError:',
        '      time.sleep_ms(2000)',
        '      sensor.measure()',
        '    _dht_last[id(sensor)] = time.ticks_ms()',
        '  return sensor.temperature() if metric == "TEMP" else sensor.humidity()',
      ].join('\n'),
    );
    return [`_read_dht(${varName}, "${metric}")`, Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_ultrasonic_read'] = (block) => {
    addDef('import_pin', 'from machine import Pin');
    addDef('import_time_pulse', 'from machine import time_pulse_us');
    addDef('import_time', 'import time');
    addDef(
      'helper_hcsr04',
      [
        'def _read_hcsr04(trig_pin, echo_pin):',
        '  trig_pin.value(0)',
        '  time.sleep_us(2)',
        '  trig_pin.value(1)',
        '  time.sleep_us(10)',
        '  trig_pin.value(0)',
        '  duration = time_pulse_us(echo_pin, 1, 30000)',
        '  if duration < 0:',
        '    return -1',
        '  return round((duration / 2) / 29.1, 1)',
      ].join('\n'),
    );
    const trig = block.getFieldValue('TRIG');
    const echo = block.getFieldValue('ECHO');
    addDef(`pin_out_${trig}`, `_pin_out_${trig} = Pin(${formatMicroPythonPin(trig)}, Pin.OUT)`);
    addDef(`pin_in_${echo}`, `_pin_in_${echo} = Pin(${formatMicroPythonPin(echo)}, Pin.IN)`);
    return [`_read_hcsr04(_pin_out_${trig}, _pin_in_${echo})`, Order.FUNCTION_CALL];
  };

  // 5. Timing & Serial
  pythonGenerator.forBlock['esp32_sleep_s'] = (block, generator) => {
    addDef('import_time', 'import time');
    const sec = generator.valueToCode(block, 'SEC', Order.NONE) || '1';
    return `time.sleep(${sec})\n`;
  };

  pythonGenerator.forBlock['esp32_sleep_ms'] = (block, generator) => {
    addDef('import_time', 'import time');
    const ms = generator.valueToCode(block, 'MS', Order.NONE) || '500';
    return `time.sleep_ms(int(${ms}))\n`;
  };

  pythonGenerator.forBlock['esp32_serial_print'] = (block, generator) => {
    const text = generator.valueToCode(block, 'TEXT', Order.NONE) || '""';
    return `print(${text})\n`;
  };

  // 6. Wi-Fi
  pythonGenerator.forBlock['esp32_wifi_connect'] = (block, generator) => {
    addDef('import_network', 'import network');
    addDef('import_time', 'import time');
    addDef(
      'helper_wifi',
      [
        '_wlan = network.WLAN(network.STA_IF)',
        'def _wifi_connect(ssid, password):',
        '  _wlan.active(True)',
        '  if not _wlan.isconnected():',
        '    print("Dang ket noi Wi-Fi:", ssid)',
        '    _wlan.connect(ssid, password)',
        '    for _ in range(20):',
        '      if _wlan.isconnected():',
        '        break',
        '      time.sleep(0.5)',
        '  print("Wi-Fi IP:", _wlan.ifconfig()[0] if _wlan.isconnected() else "Chua ket noi")',
      ].join('\n'),
    );
    const ssid = generator.valueToCode(block, 'SSID', Order.NONE) || '""';
    const pass = generator.valueToCode(block, 'PASS', Order.NONE) || '""';
    return `_wifi_connect(${ssid}, ${pass})\n`;
  };

  pythonGenerator.forBlock['esp32_wifi_is_connected'] = () => {
    addDef('import_network', 'import network');
    addDef('wlan_init', '_wlan = network.WLAN(network.STA_IF)');
    return ['_wlan.isconnected()', Order.FUNCTION_CALL];
  };

  pythonGenerator.forBlock['esp32_wifi_ip'] = () => {
    addDef('import_network', 'import network');
    addDef('wlan_init', '_wlan = network.WLAN(network.STA_IF)');
    return ['_wlan.ifconfig()[0]', Order.MEMBER];
  };

  pythonGenerator.forBlock['esp32_wifi_start_ap'] = (block, generator) => {
    addDef('import_network', 'import network');
    addDef(
      'helper_wifi_ap',
      [
        '_ap = network.WLAN(network.AP_IF)',
        'def _wifi_start_ap(ssid, password):',
        '  _ap.active(True)',
        '  try:',
        '    if len(str(password)) >= 8: _ap.config(ssid=str(ssid), password=str(password), authmode=3)',
        '    else: _ap.config(ssid=str(ssid), authmode=0)',
        '  except Exception:',
        '    if len(str(password)) >= 8: _ap.config(essid=str(ssid), password=str(password), authmode=3)',
        '    else: _ap.config(essid=str(ssid), authmode=0)',
        '  print("AP IP:", _ap.ifconfig()[0])',
      ].join('\n'),
    );
    const ssid = generator.valueToCode(block, 'SSID', Order.NONE) || '"SMLAB-ESP32"';
    const pass = generator.valueToCode(block, 'PASS', Order.NONE) || '"12345678"';
    return `_wifi_start_ap(${ssid}, ${pass})\n`;
  };

  registerMarketSensorGenerators();
  registerExtraMarketSensorGenerators();
  registerDisplayGenerators();
  registerSensorKit42MicroPython();
  registerAdvancedSensorMicroPython();
}

/** Blockly percent-encodes non-ASCII names, turning "tốc độ" into "t_E1_BB_91c__C4_91...". */
class ReadableNames extends Blockly.Names {
  override getDistinctName(name: string, type: string): string {
    return super.getDistinctName(stripDiacritics(name), type);
  }
}

/**
 * workspaceToCode() emits top blocks by their position on the canvas, so a "forever" sitting
 * above "on start" would loop before set-up ever ran. Emit "forever" stacks last instead.
 */
function workspaceToPython(workspace: Blockly.Workspace): string {
  const gen = pythonGenerator;
  if (!(gen.nameDB_ instanceof ReadableNames)) {
    const reserved = (gen as unknown as { RESERVED_WORDS_: string }).RESERVED_WORDS_;
    gen.nameDB_ = new ReadableNames(reserved);
  }
  gen.init(workspace);
  const top = workspace.getTopBlocks(true);
  const ordered = [
    ...top.filter((b) => b.type !== 'esp32_forever'),
    ...top.filter((b) => b.type === 'esp32_forever'),
  ];
  const chunks: string[] = [];
  for (const block of ordered) {
    let line = gen.blockToCode(block);
    if (Array.isArray(line)) line = line[0];
    if (!line) continue;
    chunks.push(block.outputConnection ? gen.scrubNakedValue(line) : line);
  }
  return gen.finish(chunks.join('\n')).replace(/[ \t]+\n/g, '\n');
}

export function generateMicroPythonCode(
  workspace: Blockly.Workspace,
  board: BoardConfig,
  lang?: Language,
): string {
  registerMicroPythonGenerators();
  const body = workspaceToPython(workspace).trim();
  const g = getTranslations(lang).generator;
  const header = `${g.boardComment(board.name)}\n${g.createdByComment}\n`;
  if (!body) {
    return `${header}\n${g.emptyWorkspaceComment}\n`;
  }
  return `${header}\n${body}\n`;
}
