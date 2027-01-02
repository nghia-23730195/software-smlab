import { SPI_SIGNALS } from '../../boards/spiDisplays';
import * as Blockly from 'blockly';
import type { BoardConfig } from '../../boards';
import type { Language } from '../../i18n';
import { stripDiacritics } from '../diacritics';
import { registerExtraArduinoSensors } from './arduinoSensorsExtra';
import { registerSensorKit42Arduino } from './sensorKit42Cpp';
import { registerAdvancedSensorArduino } from './sensorsAdvancedCpp';

const ORDER_ATOMIC = 0;
const ORDER_UNARY = 1;
const ORDER_MULTIPLICATIVE = 2;
const ORDER_ADDITIVE = 3;
const ORDER_RELATIONAL = 4;
const ORDER_LOGICAL_AND = 5;
const ORDER_LOGICAL_OR = 6;
const ORDER_NONE = 99;

class ArduinoGenerator extends Blockly.CodeGenerator {
  includes = new Map<string, string>();
  globals = new Map<string, string>();
  setups = new Map<string, string>();
  loopBody = '';

  constructor() {
    super('Arduino');
    this.INDENT = '  ';
  }

  override init(workspace: Blockly.Workspace): void {
    super.init(workspace);
    this.includes.clear();
    this.globals.clear();
    this.setups.clear();
    this.loopBody = '';

    const vars = workspace.getVariableMap().getAllVariables();
    for (const v of vars) {
      const safe = this.sanitizeName(v.getName());
      this.globals.set(`var_${safe}`, `float ${safe} = 0;`);
    }
  }

  sanitizeName(name: string): string {
    const clean = stripDiacritics(name).replace(/[^a-zA-Z0-9_]/g, '_');
    return /^\d/.test(clean) ? `v_${clean}` : clean || 'var_x';
  }

  override scrub_(block: Blockly.Block, code: string, thisOnly?: boolean): string {
    const nextBlock = block.nextConnection && block.nextConnection.targetBlock();
    if (nextBlock && !thisOnly) {
      return code + this.blockToCode(nextBlock);
    }
    return code;
  }

  addInclude(key: string, line: string): void {
    if (!this.includes.has(key)) this.includes.set(key, line);
  }

  addGlobal(key: string, code: string): void {
    if (!this.globals.has(key)) this.globals.set(key, code);
  }

  addSetup(key: string, line: string): void {
    if (!this.setups.has(key)) this.setups.set(key, line);
  }

  override finish(code: string): string {
    const incStr = Array.from(this.includes.values()).join('\n');
    const globStr = Array.from(this.globals.values()).join('\n');
    const setupLines = Array.from(this.setups.values());
    const trimmedSetupCode = code.trim();
    if (trimmedSetupCode) {
      setupLines.push(
        ...trimmedSetupCode.split('\n').map((l) => (l.trim() ? l : '')),
      );
    }

    const setupBlock = [
      'void setup() {',
      ...setupLines.filter(Boolean).map((l) => `${this.INDENT}${l}`),
      '}',
    ].join('\n');

    const loopLines = this.loopBody
      .trimEnd()
      .split('\n')
      .filter((l) => l.length > 0);
    const loopBlock = [
      'void loop() {',
      ...(loopLines.length > 0 ? loopLines : [`${this.INDENT}// loop`]),
      '}',
    ].join('\n');

    return [incStr, globStr, setupBlock, loopBlock].filter(Boolean).join('\n\n');
  }
}

const arduinoGen = new ArduinoGenerator();
let registered = false;

function quoteString(text: string): string {
  return `"${text.replace(/\\/g, '\\\\').replace(/"/g, '\\"')}"`;
}

function registerArduinoBlocks(): void {
  if (registered) return;
  registered = true;

  // --- Lifecycle ---
  arduinoGen.forBlock['esp32_on_start'] = (block) => {
    const inner = arduinoGen.statementToCode(block, 'DO');
    return inner
      .split('\n')
      .map((l) => (l.startsWith(arduinoGen.INDENT) ? l.slice(arduinoGen.INDENT.length) : l))
      .join('\n');
  };

  arduinoGen.forBlock['esp32_forever'] = (block) => {
    const inner = arduinoGen.statementToCode(block, 'DO');
    arduinoGen.loopBody += `${inner}\n`;
    return '';
  };

  // --- GPIO & LED ---
  arduinoGen.forBlock['esp32_builtin_led'] = (block) => {
    const state = block.getFieldValue('STATE');
    arduinoGen.addSetup('pin_led_builtin', 'pinMode(LED_BUILTIN, OUTPUT);');
    return `digitalWrite(LED_BUILTIN, ${state === 'ON' ? 'HIGH' : 'LOW'});\n`;
  };

  arduinoGen.forBlock['esp32_digital_write'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const level = block.getFieldValue('LEVEL') === '1' ? 'HIGH' : 'LOW';
    arduinoGen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `digitalWrite(${pin}, ${level});\n`;
  };

  arduinoGen.forBlock['esp32_digital_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`digitalRead(${pin})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_ldr_digital_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    arduinoGen.addGlobal(
      'helper_ldr_do',
      [
        'int readLdrDigital(uint8_t pin) {',
        '  int ones = 0;',
        '  for (uint8_t i = 0; i < 5; i++) { if (digitalRead(pin) == HIGH) ones++; delay(2); }',
        '  return (ones >= 3) ? 1 : 0;',
        '}',
      ].join('\n'),
    );
    return [`readLdrDigital(${pin})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_button_pressed'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  // --- PWM, Servo & ADC ---
  arduinoGen.forBlock['esp32_pwm_write'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const duty = arduinoGen.valueToCode(block, 'DUTY', ORDER_NONE) || '0';
    arduinoGen.addSetup(`pin_out_${pin}`, `pinMode(${pin}, OUTPUT);`);
    return `analogWrite(${pin}, map(constrain((int)(${duty}), 0, 100), 0, 100, 0, 255));\n`;
  };

  arduinoGen.forBlock['esp32_servo_angle'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const angle = arduinoGen.valueToCode(block, 'ANGLE', ORDER_NONE) || '90';
    arduinoGen.addInclude('servo', '#include <Servo.h>');
    arduinoGen.addGlobal(`servo_${pin}`, `Servo servo_${pin};`);
    arduinoGen.addSetup(`servo_${pin}`, `servo_${pin}.attach(${pin});`);
    return `servo_${pin}.write(constrain((int)(${angle}), 0, 180));\n`;
  };

  arduinoGen.forBlock['esp32_adc_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    if (mode === 'PERCENT') {
      return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
    }
    return [`analogRead(${pin})`, ORDER_ATOMIC];
  };

  // --- Timing & Serial ---
  arduinoGen.forBlock['esp32_sleep_s'] = (block) => {
    const sec = arduinoGen.valueToCode(block, 'SEC', ORDER_NONE) || '1';
    return `delay((unsigned long)((${sec}) * 1000));\n`;
  };

  arduinoGen.forBlock['esp32_sleep_ms'] = (block) => {
    const ms = arduinoGen.valueToCode(block, 'MS', ORDER_NONE) || '500';
    return `delay((unsigned long)(${ms}));\n`;
  };

  arduinoGen.forBlock['esp32_serial_print'] = (block) => {
    const text = arduinoGen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    arduinoGen.addSetup('serial', 'Serial.begin(115200);');
    return `Serial.println(${text});\n`;
  };

  // --- Wi-Fi (Uno R4 WiFi) ---
  arduinoGen.forBlock['esp32_wifi_connect'] = (block) => {
    const ssid = arduinoGen.valueToCode(block, 'SSID', ORDER_NONE) || '""';
    const pass = arduinoGen.valueToCode(block, 'PASS', ORDER_NONE) || '""';
    arduinoGen.addInclude('wifi', '#include <WiFiS3.h>');
    arduinoGen.addSetup('serial', 'Serial.begin(115200);');
    return `WiFi.begin(${ssid}, ${pass});\nwhile (WiFi.status() != WL_CONNECTED) { delay(500); }\n`;
  };

  arduinoGen.forBlock['esp32_wifi_is_connected'] = () => {
    arduinoGen.addInclude('wifi', '#include <WiFiS3.h>');
    return ['(WiFi.status() == WL_CONNECTED)', ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['esp32_wifi_ip'] = () => {
    arduinoGen.addInclude('wifi', '#include <WiFiS3.h>');
    return ['WiFi.localIP().toString()', ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_wifi_start_ap'] = (block) => {
    const ssid = arduinoGen.valueToCode(block, 'SSID', ORDER_NONE) || '"SMLAB-AP"';
    const pass = arduinoGen.valueToCode(block, 'PASS', ORDER_NONE) || '"12345678"';
    arduinoGen.addInclude('wifi', '#include <WiFiS3.h>');
    return `WiFi.beginAP(${ssid}, ${pass});\n`;
  };

  // --- All 18 Market Sensors ---
  arduinoGen.forBlock['esp32_dht_read'] = (block) => {
    const sensor = block.getFieldValue('SENSOR');
    const pin = block.getFieldValue('PIN');
    const metric = block.getFieldValue('METRIC');
    arduinoGen.addInclude('dht', '#include <DHT.h>');
    arduinoGen.addGlobal(`dht_${pin}`, `DHT dht_${pin}(${pin}, ${sensor});`);
    arduinoGen.addSetup(`dht_${pin}`, `dht_${pin}.begin();`);
    const fn = metric === 'TEMP' ? 'readTemperature()' : 'readHumidity()';
    return [`dht_${pin}.${fn}`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_ultrasonic_read'] = (block) => {
    const trig = block.getFieldValue('TRIG');
    const echo = block.getFieldValue('ECHO');
    arduinoGen.addSetup(`pin_out_${trig}`, `pinMode(${trig}, OUTPUT);`);
    arduinoGen.addSetup(`pin_in_${echo}`, `pinMode(${echo}, INPUT);`);
    arduinoGen.addGlobal(
      'helper_hcsr04',
      [
        'float readHCSR04(int trigPin, int echoPin) {',
        '  digitalWrite(trigPin, LOW); delayMicroseconds(2);',
        '  digitalWrite(trigPin, HIGH); delayMicroseconds(10);',
        '  digitalWrite(trigPin, LOW);',
        '  long dur = pulseIn(echoPin, HIGH, 30000);',
        '  return dur == 0 ? -1.0 : (dur / 2.0) / 29.1;',
        '}',
      ].join('\n'),
    );
    return [`readHCSR04(${trig}, ${echo})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_ds18b20_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addInclude('onewire', '#include <OneWire.h>');
    arduinoGen.addInclude('dallas', '#include <DallasTemperature.h>');
    arduinoGen.addGlobal(`ow_${pin}`, `OneWire oneWire_${pin}(${pin});\nDallasTemperature ds18_${pin}(&oneWire_${pin});`);
    arduinoGen.addSetup(`ds18_${pin}`, `ds18_${pin}.begin();`);
    arduinoGen.addGlobal(
      'helper_ds18',
      'float readDS18B20(DallasTemperature &ds) { ds.requestTemperatures(); return ds.getTempCByIndex(0); }',
    );
    return [`readDS18B20(ds18_${pin})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_bmp280_read'] = (block) => {
    const addr = block.getFieldValue('ADDR');
    const metric = block.getFieldValue('METRIC');
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addInclude('bmp280', '#include <Adafruit_BMP280.h>');
    arduinoGen.addGlobal('bmp280_obj', 'Adafruit_BMP280 bmp280;');
    arduinoGen.addSetup('bmp280_init', `bmp280.begin(${addr});`);
    if (metric === 'TEMP') return ['bmp280.readTemperature()', ORDER_ATOMIC];
    if (metric === 'PRESSURE') return ['(bmp280.readPressure() / 100.0)', ORDER_MULTIPLICATIVE];
    return ['bmp280.readAltitude(1013.25)', ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_soil_moisture_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const typ = block.getFieldValue('TYPE') || 'RESISTIVE';
    if (typ === 'CAPACITIVE') {
      return [`constrain((798 - analogRead(${pin})) * 100.0 / 450.0, 0, 100)`, ORDER_ATOMIC];
    }
    return [`constrain((1023 - analogRead(${pin})) * 100.0 / 1023.0, 0, 100)`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_water_level_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  arduinoGen.forBlock['esp32_ldr_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const dark = Number(block.getFieldValue('DARK') ?? 92);
    const bright = Number(block.getFieldValue('BRIGHT') ?? 8);
    if (dark === bright) return ['0', ORDER_ATOMIC];
    arduinoGen.addGlobal(
      'ldr_percent',
      [
        'float ldrPercent(int pin, float darkPct, float brightPct) {',
        '  if (darkPct == brightPct) return 0.0f;',
        '  int s[16];',
        '  for (uint8_t i = 0; i < 16; i++) { s[i] = analogRead(pin); delayMicroseconds(625); }',
        '  for (uint8_t i = 0; i < 16; i++) {',
        '    for (uint8_t j = i + 1; j < 16; j++) { if (s[j] < s[i]) { int t = s[i]; s[i] = s[j]; s[j] = t; } }',
        '  }',
        '  long sum = 0;',
        '  for (uint8_t i = 2; i < 14; i++) sum += s[i];',
        '  float adcPct = (sum / 12.0f) * 100.0f / 1023.0f;',
        '  float val = constrain((adcPct - darkPct) * 100.0f / (brightPct - darkPct), 0.0f, 100.0f);',
        '  return roundf(val * 10.0f) / 10.0f;',
        '}',
      ].join('\n'),
    );
    return [`ldrPercent(${pin}, ${dark}, ${bright})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_bh1750_read'] = (block) => {
    const addr = block.getFieldValue('ADDR');
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addSetup('wire', 'Wire.begin();');
    arduinoGen.addGlobal(
      'helper_bh1750',
      [
        'float readBH1750(uint8_t addr) {',
        '  Wire.beginTransmission(addr); Wire.write(0x10); Wire.endTransmission();',
        '  delay(120); Wire.requestFrom(addr, (uint8_t)2);',
        '  if (Wire.available() < 2) return -1;',
        '  uint16_t raw = ((uint16_t)Wire.read() << 8) | Wire.read();',
        '  return raw / 1.2;',
        '}',
      ].join('\n'),
    );
    return [`readBH1750(${addr})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_pir_motion'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const trigger = block.getFieldValue('TRIGGER') || 'ACTIVE';
    arduinoGen.addGlobal(
      'helper_pir_mode',
      [
        'void initPirPin(uint8_t pin) {',
        '#if defined(INPUT_PULLDOWN)',
        '  pinMode(pin, INPUT_PULLDOWN);',
        '#else',
        '  pinMode(pin, INPUT);',
        '#endif',
        '}',
        'bool readPirMotion(uint8_t pin, bool edgeOnly, bool &level, bool &previous) {',
        '  bool candidate = (digitalRead(pin) == HIGH);',
        '  if (candidate != level) {',
        '    bool confirmed = true;',
        '    for (int i = 0; i < 6; ++i) {',
        '      delay(10);',
        '      if ((digitalRead(pin) == HIGH) != candidate) { confirmed = false; break; }',
        '    }',
        '    if (confirmed) level = candidate;',
        '  }',
        '  if (!edgeOnly) return level;',
        '  bool rising = level && !previous;',
        '  previous = level;',
        '  return rising;',
        '}',
      ].join('\n'),
    );
    arduinoGen.addGlobal(`pir_state_${pin}`, `bool pirLevel_${pin} = false, pirPrev_${pin} = false;`);
    arduinoGen.addSetup(`pin_pir_${pin}`, `initPirPin(${pin});`);
    return [`readPirMotion(${pin}, ${trigger === 'EDGE' ? 'true' : 'false'}, pirLevel_${pin}, pirPrev_${pin})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_ir_obstacle'] = (block) => {
    const pin = block.getFieldValue('PIN');
    const mode = block.getFieldValue('MODE');
    arduinoGen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`(digitalRead(${pin}) == ${mode === 'OBSTACLE' ? 'LOW' : 'HIGH'})`, ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['esp32_touch_sensor'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`(digitalRead(${pin}) == HIGH)`, ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['esp32_vibration_sensor'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_in_${pin}`, `pinMode(${pin}, INPUT);`);
    return [`(digitalRead(${pin}) == HIGH)`, ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['esp32_gas_sensor_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  arduinoGen.forBlock['esp32_flame_detected'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['esp32_sound_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`(analogRead(${pin}) * 100.0 / 1023.0)`, ORDER_MULTIPLICATIVE];
  };

  arduinoGen.forBlock['esp32_mpu6050_read'] = (block) => {
    const metric = block.getFieldValue('METRIC');
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addSetup('wire', 'Wire.begin();');
    arduinoGen.addSetup('mpu_wake', 'Wire.beginTransmission(0x68); Wire.write(0x6B); Wire.write(0); Wire.endTransmission(true);');
    arduinoGen.addGlobal(
      'helper_mpu6050',
      [
        'float readMPU6050(const char* m) {',
        '  Wire.beginTransmission(0x68); Wire.write(0x3B); Wire.endTransmission(false);',
        '  Wire.requestFrom((uint8_t)0x68, (uint8_t)14, (uint8_t)true);',
        '  int16_t v[7]; for (int i = 0; i < 7; i++) v[i] = (Wire.read() << 8) | Wire.read();',
        '  if (strcmp(m, "AX") == 0) return v[0] / 16384.0;',
        '  if (strcmp(m, "AY") == 0) return v[1] / 16384.0;',
        '  if (strcmp(m, "AZ") == 0) return v[2] / 16384.0;',
        '  if (strcmp(m, "TEMP") == 0) return v[3] / 340.0 + 36.53;',
        '  if (strcmp(m, "GX") == 0) return v[4] / 131.0;',
        '  if (strcmp(m, "GY") == 0) return v[5] / 131.0;',
        '  return v[6] / 131.0;',
        '}',
      ].join('\n'),
    );
    return [`readMPU6050("${metric}")`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_magnetic_detected'] = (block) => {
    const pin = block.getFieldValue('PIN');
    arduinoGen.addSetup(`pin_pu_${pin}`, `pinMode(${pin}, INPUT_PULLUP);`);
    return [`(digitalRead(${pin}) == LOW)`, ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['esp32_joystick_read'] = (block) => {
    const pin = block.getFieldValue('PIN');
    return [`constrain(map(analogRead(${pin}), 0, 1023, -100, 100), -100, 100)`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['esp32_spi_display_text'] = (block) => {
    const model = block.getFieldValue('MODEL');
    const [clk, din, cs, dc, rst] = SPI_SIGNALS.map(name => block.getFieldValue(name));
    const id = `screen_${model}_${clk}_${din}_${cs}_${dc}_${rst}`;
    const value = arduinoGen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    if (model === 'SSD1309') {
      arduinoGen.addInclude('u8g2', '#include <U8g2lib.h>');
      arduinoGen.addGlobal(id, `U8G2_SSD1309_128X64_NONAME0_1_4W_SW_SPI ${id}(U8G2_R0, ${clk}, ${din}, ${cs}, ${dc}, ${rst});`);
      arduinoGen.addSetup(id, `${id}.begin(); ${id}.setFont(u8g2_font_6x10_tf);`);
      return `{ String message = String(${value}); ${id}.firstPage(); do { ${id}.drawStr(0, 10, message.c_str()); } while (${id}.nextPage()); }\n`;
    }
    const ili = model === 'ILI9341';
    const driver = `Adafruit_${model}`;
    arduinoGen.addInclude(driver, `#include <${driver}.h>`);
    const args = [cs, dc, din, clk, rst];
    arduinoGen.addGlobal(id, `${driver} ${id}(${args.join(', ')});`);
    const init = ili ? 'begin()' : model === 'ST7789' ? 'init(240, 240)' : 'initR(INITR_BLACKTAB)';
    arduinoGen.addSetup(id, `${id}.${init}; ${id}.fillScreen(0); ${id}.setTextColor(0xFFFF, 0);`);
    return `${id}.fillRect(0, 0, ${id}.width(), 8, 0); ${id}.setCursor(0, 0); ${id}.print(${value});\n`;
  };
  // --- OLED SSD1306 & LCD I2C ---
  const ensureArduinoOled = (height = 64, addr = '0x3C') => {
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addInclude('gfx', '#include <Adafruit_GFX.h>');
    arduinoGen.addInclude('ssd1306', '#include <Adafruit_SSD1306.h>');
    arduinoGen.addGlobal('oled_obj', `Adafruit_SSD1306 oled(128, ${height}, &Wire, -1);`);
    arduinoGen.addSetup(
      'oled_init',
      `oled.begin(SSD1306_SWITCHCAPVCC, ${addr}); oled.clearDisplay(); oled.setTextSize(1); oled.setTextColor(SSD1306_WHITE); oled.display();`,
    );
  };

  arduinoGen.forBlock['esp32_oled_init'] = (block) => {
    const size = block.getFieldValue('SIZE');
    const addr = block.getFieldValue('ADDR');
    ensureArduinoOled(size === '128x32' ? 32 : 64, addr);
    return '';
  };

  arduinoGen.forBlock['esp32_oled_text'] = (block) => {
    ensureArduinoOled();
    const text = arduinoGen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    const x = arduinoGen.valueToCode(block, 'X', ORDER_NONE) || '0';
    const y = arduinoGen.valueToCode(block, 'Y', ORDER_NONE) || '0';
    return `oled.setCursor((int)(${x}), (int)(${y})); oled.print(${text}); oled.display();\n`;
  };

  arduinoGen.forBlock['esp32_oled_shape'] = (block) => {
    ensureArduinoOled();
    const shape = block.getFieldValue('SHAPE');
    const x1 = arduinoGen.valueToCode(block, 'X1', ORDER_NONE) || '0';
    const y1 = arduinoGen.valueToCode(block, 'Y1', ORDER_NONE) || '0';
    const x2 = arduinoGen.valueToCode(block, 'X2', ORDER_NONE) || '32';
    const y2 = arduinoGen.valueToCode(block, 'Y2', ORDER_NONE) || '16';
    const fn = shape === 'LINE' ? 'drawLine' : shape === 'FILL_RECT' ? 'fillRect' : 'drawRect';
    return `oled.${fn}((int)(${x1}), (int)(${y1}), (int)(${x2}), (int)(${y2}), SSD1306_WHITE); oled.display();\n`;
  };

  arduinoGen.forBlock['esp32_oled_clear'] = () => {
    ensureArduinoOled();
    return 'oled.clearDisplay(); oled.display();\n';
  };

  arduinoGen.forBlock['esp32_oled_invert'] = (block) => {
    ensureArduinoOled();
    const inv = block.getFieldValue('INV') === '1' ? 'true' : 'false';
    return `oled.invertDisplay(${inv});\n`;
  };

  const ensureArduinoLcd = (cols = 16, rows = 2, addr = '0x27') => {
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addInclude('lcd_i2c', '#include <LiquidCrystal_I2C.h>');
    arduinoGen.addGlobal('lcd_obj', `LiquidCrystal_I2C lcd(${addr}, ${cols}, ${rows});`);
    arduinoGen.addSetup('lcd_init', 'lcd.init(); lcd.backlight();');
  };

  arduinoGen.forBlock['esp32_lcd_init'] = (block) => {
    const size = block.getFieldValue('SIZE');
    const addr = block.getFieldValue('ADDR');
    const [cols, rows] = size === '20x4' ? [20, 4] : [16, 2];
    ensureArduinoLcd(cols, rows, addr);
    return '';
  };

  arduinoGen.forBlock['esp32_lcd_print'] = (block) => {
    ensureArduinoLcd();
    const text = arduinoGen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    const row = arduinoGen.valueToCode(block, 'ROW', ORDER_NONE) || '0';
    const col = arduinoGen.valueToCode(block, 'COL', ORDER_NONE) || '0';
    return `lcd.setCursor((int)(${col}), (int)(${row})); lcd.print(${text});\n`;
  };

  arduinoGen.forBlock['esp32_lcd_clear'] = () => {
    ensureArduinoLcd();
    return 'lcd.clear();\n';
  };

  arduinoGen.forBlock['esp32_lcd_backlight'] = (block) => {
    ensureArduinoLcd();
    return block.getFieldValue('STATE') === '1' ? 'lcd.backlight();\n' : 'lcd.noBacklight();\n';
  };

  const ensureArduinoLcd1602 = (addr = '0x27') => {
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addInclude('lcd_i2c', '#include <LiquidCrystal_I2C.h>');
    arduinoGen.addGlobal('lcd1602_obj', `LiquidCrystal_I2C lcd1602(${addr}, 16, 2);`);
    arduinoGen.addGlobal(
      'helper_lcd_pad',
      'void lcdPrintPadded(LiquidCrystal_I2C &d, int cols, int row, String s) { while ((int)s.length() < cols) s += " "; d.setCursor(0, row); d.print(s.substring(0, cols)); }',
    );
    arduinoGen.addSetup('lcd1602_init', 'lcd1602.init(); lcd1602.backlight();');
  };

  const ensureArduinoLcd2004 = (addr = '0x27') => {
    arduinoGen.addInclude('wire', '#include <Wire.h>');
    arduinoGen.addInclude('lcd_i2c', '#include <LiquidCrystal_I2C.h>');
    arduinoGen.addGlobal('lcd2004_obj', `LiquidCrystal_I2C lcd2004(${addr}, 20, 4);`);
    arduinoGen.addGlobal(
      'helper_lcd_pad',
      'void lcdPrintPadded(LiquidCrystal_I2C &d, int cols, int row, String s) { while ((int)s.length() < cols) s += " "; d.setCursor(0, row); d.print(s.substring(0, cols)); }',
    );
    arduinoGen.addSetup('lcd2004_init', 'lcd2004.init(); lcd2004.backlight();');
  };

  arduinoGen.forBlock['esp32_lcd1602_init'] = (block) => {
    ensureArduinoLcd1602(block.getFieldValue('ADDR'));
    return '';
  };

  arduinoGen.forBlock['esp32_lcd1602_lines'] = (block) => {
    ensureArduinoLcd1602(block.getFieldValue('ADDR'));
    const l1 = arduinoGen.valueToCode(block, 'LINE1', ORDER_NONE) || '""';
    const l2 = arduinoGen.valueToCode(block, 'LINE2', ORDER_NONE) || '""';
    return `lcdPrintPadded(lcd1602, 16, 0, String(${l1})); lcdPrintPadded(lcd1602, 16, 1, String(${l2}));\n`;
  };

  arduinoGen.forBlock['esp32_lcd1602_print'] = (block) => {
    ensureArduinoLcd1602();
    const text = arduinoGen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    const row = block.getFieldValue('ROW') || '0';
    const col = arduinoGen.valueToCode(block, 'COL', ORDER_NONE) || '0';
    return `lcd1602.setCursor((int)(${col}), ${row}); lcd1602.print(${text});\n`;
  };

  arduinoGen.forBlock['esp32_lcd1602_clear'] = () => {
    ensureArduinoLcd1602();
    return 'lcd1602.clear();\n';
  };

  arduinoGen.forBlock['esp32_lcd1602_backlight'] = (block) => {
    ensureArduinoLcd1602();
    return block.getFieldValue('STATE') === '1' ? 'lcd1602.backlight();\n' : 'lcd1602.noBacklight();\n';
  };

  arduinoGen.forBlock['esp32_lcd2004_init'] = (block) => {
    ensureArduinoLcd2004(block.getFieldValue('ADDR'));
    return '';
  };

  arduinoGen.forBlock['esp32_lcd2004_lines'] = (block) => {
    ensureArduinoLcd2004(block.getFieldValue('ADDR'));
    const l1 = arduinoGen.valueToCode(block, 'LINE1', ORDER_NONE) || '""';
    const l2 = arduinoGen.valueToCode(block, 'LINE2', ORDER_NONE) || '""';
    const l3 = arduinoGen.valueToCode(block, 'LINE3', ORDER_NONE) || '""';
    const l4 = arduinoGen.valueToCode(block, 'LINE4', ORDER_NONE) || '""';
    return `lcdPrintPadded(lcd2004, 20, 0, String(${l1})); lcdPrintPadded(lcd2004, 20, 1, String(${l2})); lcdPrintPadded(lcd2004, 20, 2, String(${l3})); lcdPrintPadded(lcd2004, 20, 3, String(${l4}));\n`;
  };

  arduinoGen.forBlock['esp32_lcd2004_print'] = (block) => {
    ensureArduinoLcd2004();
    const text = arduinoGen.valueToCode(block, 'TEXT', ORDER_NONE) || '""';
    const row = block.getFieldValue('ROW') || '0';
    const col = arduinoGen.valueToCode(block, 'COL', ORDER_NONE) || '0';
    return `lcd2004.setCursor((int)(${col}), ${row}); lcd2004.print(${text});\n`;
  };

  arduinoGen.forBlock['esp32_lcd2004_clear'] = () => {
    ensureArduinoLcd2004();
    return 'lcd2004.clear();\n';
  };

  arduinoGen.forBlock['esp32_lcd2004_backlight'] = (block) => {
    ensureArduinoLcd2004();
    return block.getFieldValue('STATE') === '1' ? 'lcd2004.backlight();\n' : 'lcd2004.noBacklight();\n';
  };

  arduinoGen.forBlock['esp32_lcd_scroll'] = (block) => {
    const is2004 = block.getFieldValue('MODEL') === '2004';
    if (is2004) ensureArduinoLcd2004();
    else ensureArduinoLcd1602();
    const obj = is2004 ? 'lcd2004' : 'lcd1602';
    const fn = block.getFieldValue('DIR') === 'LEFT' ? 'scrollDisplayLeft' : 'scrollDisplayRight';
    return `${obj}.${fn}();\n`;
  };

  arduinoGen.forBlock['esp32_lcd_cursor'] = (block) => {
    const is2004 = block.getFieldValue('MODEL') === '2004';
    if (is2004) ensureArduinoLcd2004();
    else ensureArduinoLcd1602();
    const obj = is2004 ? 'lcd2004' : 'lcd1602';
    const mode = block.getFieldValue('MODE');
    if (mode === 'BLINK') return `${obj}.cursor(); ${obj}.blink();\n`;
    if (mode === 'LINE') return `${obj}.noBlink(); ${obj}.cursor();\n`;
    return `${obj}.noBlink(); ${obj}.noCursor();\n`;
  };

  registerExtraArduinoSensors(arduinoGen);
  registerSensorKit42Arduino(arduinoGen);
  registerAdvancedSensorArduino(arduinoGen);

  // --- Standard Blockly: Logic, Loops, Math, Text, Variables ---
  arduinoGen.forBlock['controls_if'] = (block) => {
    let n = 0;
    let code = '';
    do {
      const cond = arduinoGen.valueToCode(block, `IF${n}`, ORDER_NONE) || 'false';
      const branch = arduinoGen.statementToCode(block, `DO${n}`);
      code += `${n === 0 ? 'if' : 'else if'} (${cond}) {\n${branch}}\n`;
      n += 1;
    } while (block.getInput(`IF${n}`));
    if (block.getInput('ELSE')) {
      const branch = arduinoGen.statementToCode(block, 'ELSE');
      code += `else {\n${branch}}\n`;
    }
    return code;
  };

  arduinoGen.forBlock['logic_compare'] = (block) => {
    const ops: Record<string, string> = {
      EQ: '==',
      NEQ: '!=',
      LT: '<',
      LTE: '<=',
      GT: '>',
      GTE: '>=',
    };
    const op = ops[block.getFieldValue('OP')] ?? '==';
    const a = arduinoGen.valueToCode(block, 'A', ORDER_RELATIONAL) || '0';
    const b = arduinoGen.valueToCode(block, 'B', ORDER_RELATIONAL) || '0';
    return [`(${a} ${op} ${b})`, ORDER_RELATIONAL];
  };

  arduinoGen.forBlock['logic_operation'] = (block) => {
    const isAnd = block.getFieldValue('OP') === 'AND';
    const op = isAnd ? '&&' : '||';
    const order = isAnd ? ORDER_LOGICAL_AND : ORDER_LOGICAL_OR;
    const a = arduinoGen.valueToCode(block, 'A', order) || 'false';
    const b = arduinoGen.valueToCode(block, 'B', order) || 'false';
    return [`(${a} ${op} ${b})`, order];
  };

  arduinoGen.forBlock['logic_negate'] = (block) => {
    const arg = arduinoGen.valueToCode(block, 'BOOL', ORDER_UNARY) || 'true';
    return [`(!${arg})`, ORDER_UNARY];
  };

  arduinoGen.forBlock['logic_boolean'] = (block) => {
    return [block.getFieldValue('BOOL') === 'TRUE' ? 'true' : 'false', ORDER_ATOMIC];
  };

  arduinoGen.forBlock['controls_repeat_ext'] = (block) => {
    const times = arduinoGen.valueToCode(block, 'TIMES', ORDER_NONE) || '0';
    const branch = arduinoGen.statementToCode(block, 'DO');
    return `for (int _i = 0; _i < (int)(${times}); _i++) {\n${branch}}\n`;
  };

  arduinoGen.forBlock['controls_whileUntil'] = (block) => {
    const until = block.getFieldValue('MODE') === 'UNTIL';
    const cond = arduinoGen.valueToCode(block, 'BOOL', ORDER_NONE) || 'false';
    const branch = arduinoGen.statementToCode(block, 'DO');
    return `while (${until ? `!(${cond})` : cond}) {\n${branch}}\n`;
  };

  arduinoGen.forBlock['controls_for'] = (block) => {
    const varName = arduinoGen.sanitizeName(block.getField('VAR')?.getText() ?? 'i');
    const from = arduinoGen.valueToCode(block, 'FROM', ORDER_NONE) || '0';
    const to = arduinoGen.valueToCode(block, 'TO', ORDER_NONE) || '10';
    const by = arduinoGen.valueToCode(block, 'BY', ORDER_NONE) || '1';
    const branch = arduinoGen.statementToCode(block, 'DO');
    return `for (float ${varName} = ${from}; ${varName} <= ${to}; ${varName} += ${by}) {\n${branch}}\n`;
  };

  arduinoGen.forBlock['controls_flow_statements'] = (block) => {
    return block.getFieldValue('FLOW') === 'BREAK' ? 'break;\n' : 'continue;\n';
  };

  arduinoGen.forBlock['math_number'] = (block) => {
    return [String(Number(block.getFieldValue('NUM'))), ORDER_ATOMIC];
  };

  arduinoGen.forBlock['math_arithmetic'] = (block) => {
    const opMap: Record<string, [string, number]> = {
      ADD: ['+', ORDER_ADDITIVE],
      MINUS: ['-', ORDER_ADDITIVE],
      MULTIPLY: ['*', ORDER_MULTIPLICATIVE],
      DIVIDE: ['/', ORDER_MULTIPLICATIVE],
    };
    const opKey = block.getFieldValue('OP');
    if (opKey === 'POWER') {
      const a = arduinoGen.valueToCode(block, 'A', ORDER_NONE) || '0';
      const b = arduinoGen.valueToCode(block, 'B', ORDER_NONE) || '1';
      return [`pow(${a}, ${b})`, ORDER_ATOMIC];
    }
    const [op, order] = opMap[opKey] ?? ['+', ORDER_ADDITIVE];
    const a = arduinoGen.valueToCode(block, 'A', order) || '0';
    const b = arduinoGen.valueToCode(block, 'B', order) || '0';
    return [`(${a} ${op} ${b})`, order];
  };

  arduinoGen.forBlock['math_round'] = (block) => {
    const op = block.getFieldValue('OP');
    const num = arduinoGen.valueToCode(block, 'NUM', ORDER_NONE) || '0';
    const fn = op === 'ROUNDUP' ? 'ceil' : op === 'ROUNDDOWN' ? 'floor' : 'round';
    return [`${fn}(${num})`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['math_random_int'] = (block) => {
    const from = arduinoGen.valueToCode(block, 'FROM', ORDER_NONE) || '0';
    const to = arduinoGen.valueToCode(block, 'TO', ORDER_NONE) || '100';
    return [`random((long)(${from}), (long)(${to}) + 1)`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['text'] = (block) => {
    return [quoteString(block.getFieldValue('TEXT') ?? ''), ORDER_ATOMIC];
  };

  arduinoGen.forBlock['text_join'] = (block) => {
    const itemCount = (block as unknown as { itemCount_?: number }).itemCount_ ?? 2;
    const parts: string[] = [];
    for (let i = 0; i < itemCount; i += 1) {
      const part = arduinoGen.valueToCode(block, `ADD${i}`, ORDER_NONE) || '""';
      parts.push(`String(${part})`);
    }
    return [parts.length ? `(${parts.join(' + ')})` : 'String("")', ORDER_ADDITIVE];
  };

  arduinoGen.forBlock['text_length'] = (block) => {
    const val = arduinoGen.valueToCode(block, 'VALUE', ORDER_NONE) || '""';
    return [`String(${val}).length()`, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['variables_get'] = (block) => {
    const varName = arduinoGen.sanitizeName(block.getField('VAR')?.getText() ?? 'x');
    return [varName, ORDER_ATOMIC];
  };

  arduinoGen.forBlock['variables_set'] = (block) => {
    const varName = arduinoGen.sanitizeName(block.getField('VAR')?.getText() ?? 'x');
    const val = arduinoGen.valueToCode(block, 'VALUE', ORDER_NONE) || '0';
    return `${varName} = ${val};\n`;
  };

  arduinoGen.forBlock['math_change'] = (block) => {
    const varName = arduinoGen.sanitizeName(block.getField('VAR')?.getText() ?? 'x');
    const delta = arduinoGen.valueToCode(block, 'DELTA', ORDER_NONE) || '0';
    return `${varName} += ${delta};\n`;
  };

  // --- Functions ---
  const defineFunction = (block: Blockly.Block): null => {
    const returns = block.type === 'procedures_defreturn';
    const name = arduinoGen.sanitizeName(block.getFieldValue('NAME'));
    const params = block
      .getVarModels()
      .map((v) => `float ${arduinoGen.sanitizeName(v.getName())}`)
      .join(', ');
    const body = arduinoGen.statementToCode(block, 'STACK');
    const result = returns
      ? `${arduinoGen.INDENT}return ${arduinoGen.valueToCode(block, 'RETURN', ORDER_NONE) || '0'};\n`
      : '';
    arduinoGen.addGlobal(
      `func_${name}`,
      `${returns ? 'float' : 'void'} ${name}(${params}) {\n${body}${result}}`,
    );
    return null;
  };
  arduinoGen.forBlock['procedures_defnoreturn'] = defineFunction;
  arduinoGen.forBlock['procedures_defreturn'] = defineFunction;

  const callFunction = (block: Blockly.Block): string => {
    const args: string[] = [];
    for (let i = 0; block.getInput(`ARG${i}`); i += 1) {
      args.push(arduinoGen.valueToCode(block, `ARG${i}`, ORDER_NONE) || '0');
    }
    return `${arduinoGen.sanitizeName(block.getFieldValue('NAME'))}(${args.join(', ')})`;
  };
  arduinoGen.forBlock['procedures_callnoreturn'] = (block) => `${callFunction(block)};\n`;
  arduinoGen.forBlock['procedures_callreturn'] = (block) => [callFunction(block), ORDER_ATOMIC];

  arduinoGen.forBlock['procedures_ifreturn'] = (block) => {
    const cond = arduinoGen.valueToCode(block, 'CONDITION', ORDER_NONE) || 'false';
    const value = block.getInput('VALUE')
      ? ` ${arduinoGen.valueToCode(block, 'VALUE', ORDER_NONE) || '0'}`
      : '';
    return `if (${cond}) {\n${arduinoGen.INDENT}return${value};\n}\n`;
  };
}

export function generateArduinoCppCode(
  workspace: Blockly.Workspace,
  board: BoardConfig,
  lang: Language = 'vi',
): string {
  registerArduinoBlocks();
  const body = arduinoGen.workspaceToCode(workspace).trim();
  const header =
    lang === 'en'
      ? `// Board: ${board.name} (Arduino C++)\n// Generated by software.smlab\n`
      : `// Bo mạch: ${board.name} (Arduino C++)\n// Tạo bởi software.smlab\n`;
  return `${header}\n${body}\n`;
}
