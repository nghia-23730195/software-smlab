import * as Blockly from 'blockly';
import { describe, expect, it, vi } from 'vitest';
import { ESPLoader } from 'esptool-js';
import { registerEsp32Blocks } from '../blockly/blocks';
import { generateBoardCode, generateMicroPythonCode } from '../blockly/generators';
import { getStemToolbox } from '../blockly/toolbox';
import { BOARD_LIST, getBoardById, setActiveBoard } from '../boards';
import { getTranslations, setActiveLanguage } from '../i18n';
import { SAMPLE_CATEGORIES, SAMPLE_PROJECTS } from '../projects/samples';
import { parseProjectJson, serializeProject } from '../projects/serializer';
import {
  buildBluetoothBootBlock,
  buildBluetoothReplPy,
  buildWirelessBootPy,
  MicroPythonRepl,
  NoMicroPythonError,
} from '../serial/micropythonRepl';
import { GuidedBootLoader, WindowsSafeTransport } from '../serial/firmwareFlasher';
import {
  NUS_RX_CHAR_UUID,
  NUS_SERVICE_UUID,
  NUS_TX_CHAR_UUID,
  WebBluetoothClient,
  type BleDevice,
} from '../serial/webBluetoothClient';
import { WebReplClient } from '../serial/webReplClient';
import {
  formatSerialOpenError,
  isPortOpenError,
  WebSerialClient,
  type DataListener,
  type ReplTransport,
} from '../serial/webSerialClient';
import { extractWiringConnections } from '../wiring/extractConnections';
import { BlocklyCircuitSimulator } from '../wokwi/blockSimulator';
import {
  getWokwiBoardTag,
  mapModuleToWokwiTag,
  resolveMcuElementPin,
  resolveModuleElementPin,
} from '../wokwi/partMapper';

describe('Board Registry', () => {
  it('exposes all 15 microcontroller boards across Espressif, Arduino, RP2, and STM32', () => {
    expect(BOARD_LIST.map((b) => b.id)).toEqual([
      'esp32-devkit',
      'nodemcu-32s',
      'lolin32-lite',
      'esp32-s3',
      'esp32-c3',
      'esp32-s2',
      'esp32-c6',
      'esp8266',
      'arduino-uno',
      'arduino-nano',
      'arduino-mega',
      'arduino-uno-r4',
      'rp2040-pico',
      'rp2350-pico2',
      'stm32-blackpill',
    ]);

    for (const board of BOARD_LIST) {
      expect(board.digitalOutputPins.length).toBeGreaterThan(5);
      expect(board.digitalInputPins.length).toBeGreaterThan(5);
      expect(board.pwmPins.length).toBeGreaterThan(5);
      expect(board.adcPins.length).toBeGreaterThanOrEqual(1);
    }

    expect(getBoardById('esp32-devkit').flashOffset).toBe(0x1000);
    expect(getBoardById('esp32-s3').flashOffset).toBe(0x0);
    expect(getBoardById('arduino-uno').codeTarget).toBe('arduino-cpp');
    expect(getBoardById('rp2040-pico').flashMethod).toBe('uf2');
    expect(getBoardById('stm32-blackpill').flashMethod).toBe('dfu');
  });

  it('generates compile-ready Arduino C++ (.ino) with setup() and loop() for Arduino Uno', () => {
    registerEsp32Blocks();
    const uno = setActiveBoard('arduino-uno');
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(SAMPLE_PROJECTS[0].buildWorkspaceState(uno), ws);
    const ino = generateBoardCode(ws, uno, 'en');
    ws.dispose();

    expect(ino).toContain('void setup()');
    expect(ino).toContain('void loop()');
    expect(ino).toContain('pinMode(LED_BUILTIN, OUTPUT);');
    expect(ino).toContain('digitalWrite(LED_BUILTIN, HIGH);');
    expect(ino).toContain('Serial.begin(115200);');
    expect(ino).toContain('delay((unsigned long)(500));');
  });

  it('generates MCU-specific MicroPython for ESP8266, RP2040 Pico, and STM32 Black Pill', () => {
    registerEsp32Blocks();

    // ESP8266: ADC(0) with 1023 max
    const esp8266 = setActiveBoard('esp8266');
    const ws8266 = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(SAMPLE_PROJECTS[3].buildWorkspaceState(esp8266), ws8266);
    const code8266 = generateMicroPythonCode(ws8266, esp8266, 'en');
    ws8266.dispose();
    expect(code8266).toContain('_adc_0 = ADC(0)');
    expect(code8266).toContain('/ 1023');

    // Raspberry Pi Pico (RP2040): Pin("LED", Pin.OUT) & read_u16()
    const pico = setActiveBoard('rp2040-pico');
    const wsPico = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(SAMPLE_PROJECTS[0].buildWorkspaceState(pico), wsPico);
    const codePico = generateMicroPythonCode(wsPico, pico, 'en');
    wsPico.dispose();
    expect(codePico).toContain('_led_builtin = Pin("LED", Pin.OUT)');

    // STM32F411 Black Pill: Pin("C13", Pin.OUT) active-low
    const stm32 = setActiveBoard('stm32-blackpill');
    const wsStm = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(SAMPLE_PROJECTS[0].buildWorkspaceState(stm32), wsStm);
    const codeStm = generateMicroPythonCode(wsStm, stm32, 'en');
    wsStm.dispose();
    expect(codeStm).toContain('_led_builtin = Pin("C13", Pin.OUT)');
    expect(codeStm).toContain('_led_builtin.value(0)');
  });
});

describe('MicroPython Code Generator', () => {
  registerEsp32Blocks();

  it('generates board-aware Blink LED code including active-low logic on ESP32-C3', () => {
    const blinkSample = SAMPLE_PROJECTS[0];

    // ESP32 DevKit (GPIO 2, active-high)
    const devkit = setActiveBoard('esp32-devkit');
    const ws1 = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(blinkSample.buildWorkspaceState(devkit), ws1);
    const codeDevkit = generateMicroPythonCode(ws1, devkit);
    ws1.dispose();

    expect(codeDevkit).toContain('from machine import Pin');
    expect(codeDevkit).toContain('import time');
    expect(codeDevkit).toContain('_led_builtin = Pin(2, Pin.OUT)');
    expect(codeDevkit).toContain('_led_builtin.value(1)');
    expect(codeDevkit).toContain('time.sleep_ms(int(500))');

    // ESP32-C3 Super Mini (GPIO 8, active-low)
    const c3 = setActiveBoard('esp32-c3');
    const ws2 = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(blinkSample.buildWorkspaceState(c3), ws2);
    const codeC3 = generateMicroPythonCode(ws2, c3);
    ws2.dispose();

    expect(codeC3).toContain('_led_builtin = Pin(8, Pin.OUT)');
    expect(codeC3).toContain('_led_builtin.value(0)');
  });

  it('generates clean MicroPython and Arduino C++ for all 60+ per-module STEM sample projects across all categories', () => {
    expect(SAMPLE_PROJECTS.length).toBeGreaterThanOrEqual(60);

    // Every non-"all" category in SAMPLE_CATEGORIES has dedicated module examples
    for (const cat of SAMPLE_CATEGORIES) {
      if (cat.id === 'all') continue;
      const matching = SAMPLE_PROJECTS.filter((s) => (s.category ?? 'iot_core') === cat.id);
      expect(matching.length, `category ${cat.id}`).toBeGreaterThanOrEqual(2);
    }

    const devkit = setActiveBoard('esp32-devkit');
    const uno = getBoardById('arduino-uno');
    for (const sample of SAMPLE_PROJECTS) {
      const ws = new Blockly.Workspace();
      const state = sample.buildWorkspaceState(devkit);
      Blockly.serialization.workspaces.load(state, ws);
      const pyCode = generateMicroPythonCode(ws, devkit);
      setActiveBoard('arduino-uno');
      const cppCode = generateBoardCode(ws, uno, 'en');
      setActiveBoard('esp32-devkit');
      ws.dispose();

      expect(pyCode, sample.id).toContain(devkit.name);
      expect(pyCode.length, sample.id).toBeGreaterThan(80);
      expect(cppCode, sample.id).toContain('void setup()');
      expect(cppCode, sample.id).toContain('void loop()');
    }
  });
});

describe('Project Serializer', () => {
  it('round-trips a valid project JSON', () => {
    const sampleState = SAMPLE_PROJECTS[0].buildWorkspaceState(getBoardById('esp32-s3'));
    const project = serializeProject('Bai_tap_1', 'esp32-s3', sampleState);
    const parsed = parseProjectJson(JSON.stringify(project));

    expect(parsed.name).toBe('Bai_tap_1');
    expect(parsed.boardId).toBe('esp32-s3');
    expect(parsed.version).toBe(1);
    expect(parsed.workspaceState).toEqual(sampleState);
  });

  it('throws on invalid JSON or missing workspaceState', () => {
    expect(() => parseProjectJson('not-json')).toThrow();
    expect(() => parseProjectJson(JSON.stringify({ version: 2 }))).toThrow();
  });
});

describe('Bilingual i18n (VI / EN)', () => {
  it('switches toolbox categories and generator headers between Vietnamese and English', () => {
    const viToolbox = getStemToolbox('vi') as { contents: Array<{ name?: string }> };
    const enToolbox = getStemToolbox('en') as { contents: Array<{ name?: string }> };

    expect(viToolbox.contents[0]?.name).toBe('Khởi động');
    expect(enToolbox.contents[0]?.name).toBe('Lifecycle');
    expect(viToolbox.contents.some((c) => c.name === 'Màn hình OLED / TFT')).toBe(true);
    expect(viToolbox.contents.some((c) => c.name === 'Màn hình LCD')).toBe(true);
    expect(enToolbox.contents.some((c) => c.name === 'OLED / TFT Displays')).toBe(true);
    expect(enToolbox.contents.some((c) => c.name === 'LCD Display')).toBe(true);
    expect(getTranslations('en').header.connectUsb).toBe('Connect USB');
    expect(getTranslations('vi').header.connectUsb).toBe('Kết nối USB');

    setActiveLanguage('en');
    const devkit = setActiveBoard('esp32-devkit');
    const ws = new Blockly.Workspace();
    const enCode = generateMicroPythonCode(ws, devkit, 'en');
    ws.dispose();
    expect(enCode).toContain('# Board: ESP32 DevKit V1 (WROOM-32)');
    setActiveLanguage('vi');
  });
});

describe('Market Sensor Suite Generators', () => {
  registerEsp32Blocks();

  it('reads the light module DO as a digital input and connects its DO terminal', () => {
    const board = setActiveBoard('esp32-devkit');
    const state = { blocks: { languageVersion: 0, blocks: [{ type: 'esp32_serial_print',
      inputs: { TEXT: { block: { type: 'esp32_ldr_digital_read', fields: { PIN: '27' } } } },
    }] } };
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(state, ws);
    expect(generateMicroPythonCode(ws, board, 'vi')).toContain('Pin(27, Pin.IN)');
    ws.dispose();
    const [sensor] = extractWiringConnections(state, board, 'vi');
    expect(sensor.wires).toContainEqual(expect.objectContaining({ modulePin: 'DO', mcuPin: 'GPIO 27' }));
    expect(mapModuleToWokwiTag(sensor).tag).toBe('wokwi-photoresistor-sensor');
  });

  it('generates zero-dependency MicroPython for I2C, 1-Wire, ADC, and Digital sensors', () => {
    const devkit = setActiveBoard('esp32-devkit');
    const ws = new Blockly.Workspace();
    const sensorTypes = [
      'esp32_dht_read',
      'esp32_ultrasonic_read',
      'esp32_ds18b20_read',
      'esp32_bmp280_read',
      'esp32_soil_moisture_read',
      'esp32_water_level_read',
      'esp32_ldr_read',
      'esp32_bh1750_read',
      'esp32_pir_motion',
      'esp32_ir_obstacle',
      'esp32_touch_sensor',
      'esp32_vibration_sensor',
      'esp32_gas_sensor_read',
      'esp32_flame_detected',
      'esp32_sound_read',
      'esp32_mpu6050_read',
      'esp32_magnetic_detected',
      'esp32_joystick_read',
      // 28 additional market sensors (total 46 distinct sensor blocks)
      'esp32_aht20_read',
      'esp32_sht3x_read',
      'esp32_lm35_read',
      'esp32_ntc_read',
      'esp32_max6675_read',
      'esp32_tds_read',
      'esp32_ph_read',
      'esp32_turbidity_read',
      'esp32_water_flow_read',
      'esp32_uv_read',
      'esp32_tcs34725_read',
      'esp32_apds9960_prox',
      'esp32_vl53l0x_read',
      'esp32_sharp_ir_read',
      'esp32_radar_motion',
      'esp32_hx711_read',
      'esp32_fsr_read',
      'esp32_encoder_read',
      'esp32_ccs811_read',
      'esp32_dust_pm25_read',
      'esp32_adxl345_read',
      'esp32_qmc5883_read',
      'esp32_gps_read',
      'esp32_ina219_read',
      'esp32_acs712_read',
      'esp32_voltage_read',
      'esp32_max30102_read',
      'esp32_ir_recv_active',
    ];

    // Wrap each sensor inside a serial_print statement so workspaceToCode emits all definitions & calls
    const blocks = sensorTypes.map((type, idx) => ({
      type: 'esp32_serial_print',
      x: 20,
      y: idx * 40,
      inputs: {
        TEXT: { block: { type } },
      },
    }));

    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks } }, ws);
    const code = generateMicroPythonCode(ws, devkit, 'vi');

    const uno = setActiveBoard('arduino-uno');
    const cppCode = generateBoardCode(ws, uno, 'en');
    ws.dispose();
    setActiveBoard('esp32-devkit');

    expect(code).toContain('import onewire');
    expect(code).toContain('import ds18x20');
    expect(code).toContain('from machine import SoftI2C');
    expect(code).toContain('_read_bmp280(');
    expect(code).toContain('_read_bh1750(');
    expect(code).toContain('_read_mpu6050(');
    expect(code).toContain('_read_aht20(');
    expect(code).toContain('_read_hx711(');
    expect(code).toContain('_read_gps(');
    expect(code).toContain('_read_ina219(');
    expect(code).toContain('_read_max30102(');

    expect(cppCode).toContain('readAHT20(');
    expect(cppCode).toContain('readHX711(');
    expect(cppCode).toContain('readINA219(');
    expect(cppCode).toContain('readMAX30102(');
  });

  it('registers all 42 STEM Kit sensors & actuators across 6 categories with MicroPython, Arduino C++, Wiring & Wokwi support', () => {
    const viTb = getStemToolbox('vi') as {
      contents: Array<{ kind?: string; name?: string; contents?: Array<{ type?: string }> }>;
    };
    const enTb = getStemToolbox('en') as {
      contents: Array<{ kind?: string; name?: string; contents?: Array<{ type?: string }> }>;
    };

    // Verify all 6 requested categories appear right after Lifecycle in both VI and EN
    expect(viTb.contents.slice(1, 7).map((c) => c.name)).toEqual([
      '1. Môi trường & Khí',
      '2. Chuyển động, K.Cách & Lực',
      '3. Từ trường, Âm thanh & ID',
      '4. Giao tiếp & Nhập liệu',
      '5. Hiển thị, Đèn & Âm thanh',
      '6. Chấp hành & Đóng ngắt',
    ]);
    expect(enTb.contents.slice(1, 7).map((c) => c.name)).toEqual([
      '1. Environment & Gas',
      '2. Motion, Distance & Force',
      '3. Magnetic, Sound & ID',
      '4. Input & Communication',
      '5. Display, Light & Audio',
      '6. Actuators & Switching',
    ]);

    // Verify every single block in the toolbox is defined in Blockly.Blocks
    for (const cat of viTb.contents) {
      for (const item of cat.contents ?? []) {
        if (item.type) {
          expect(Blockly.Blocks[item.type]).toBeDefined();
        }
      }
    }

    const kitValueBlocks = [
      'esp32_mq2_gas_read',
      'esp32_mq3_alcohol_read',
      'esp32_steam_read',
      'esp32_flame_analog_read',
      'esp32_obstacle_avoidance',
      'esp32_line_tracking',
      'esp32_photo_interrupter',
      'esp32_tilt_sensor',
      'esp32_collision_sensor',
      'esp32_hall_sensor',
      'esp32_reed_switch',
      'esp32_rfid_card_present',
      'esp32_rfid_read_uid',
      'esp32_ir_recv_code',
      'esp32_ds1307_read',
      'esp32_ad_button_5ch',
      'esp32_ad_button_is_pressed',
      'esp32_potentiometer_read',
      'esp32_encoder_sw_pressed',
      'esp32_joystick_axis_read',
      'esp32_joystick_sw_pressed',
    ];

    const kitStatementBlocks = [
      'esp32_ds1307_set',
      'esp32_led_module',
      'esp32_led_brightness',
      'esp32_rgb_led_module',
      'esp32_sk6812_set_pixel',
      'esp32_sk6812_fill',
      'esp32_traffic_lights',
      'esp32_laser_module',
      'esp32_ht16k33_icon',
      'esp32_ht16k33_clear',
      'esp32_tm1650_number',
      'esp32_tm1650_clear',
      'esp32_lcd128x32_text',
      'esp32_lcd128x32_clear',
      'esp32_active_buzzer',
      'esp32_active_buzzer_beep',
      'esp32_amp8002b_tone',
      'esp32_amp8002b_stop',
      'esp32_relay_module',
      'esp32_motor130_speed',
      'esp32_motor130_stop',
    ];

    const blocksJson = [
      ...kitValueBlocks.map((type, i) => ({
        type: 'esp32_serial_print',
        x: 20,
        y: i * 36,
        inputs: { TEXT: { block: { type } } },
      })),
      ...kitStatementBlocks.map((type, i) => ({
        type,
        x: 420,
        y: i * 36,
      })),
    ];

    const state = { blocks: { languageVersion: 0, blocks: blocksJson } };
    const devkit = setActiveBoard('esp32-devkit');
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(state, ws);

    const py = generateMicroPythonCode(ws, devkit, 'vi');
    const uno = setActiveBoard('arduino-uno');
    const cpp = generateBoardCode(ws, uno, 'en');
    ws.dispose();
    setActiveBoard('esp32-devkit');

    expect(py).toContain('_rfid_read_uid_i2c()');
    expect(py).toContain('_read_ir_nec(');
    expect(py).toContain('_ds1307_set(');
    expect(py).toContain('_ds1307_read(');
    expect(py).toContain('_read_ad_btn_5ch(');
    expect(py).toContain('_sk6812_set(');
    expect(py).toContain('_ht16k33_show(');
    expect(py).toContain('_tm1650_show(');
    expect(py).toContain('_get_lcd128().print_line(');
    expect(py).toContain('_play_8002b(');
    expect(py).toContain('_set_motor130(');

    expect(cpp).toContain('readRfidUidI2C()');
    expect(cpp).toContain('readIrNecCode()');
    expect(cpp).toContain('setDS1307(');
    expect(cpp).toContain('readAdButton5Ch(');
    expect(cpp).toContain('#include <Adafruit_NeoPixel.h>');
    expect(cpp).toContain('ht16k33Show(');
    expect(cpp).toContain('tm1650Show(');
    expect(cpp).toContain('lcd128.print(');
    expect(cpp).toContain('tone(');

    const extracted = extractWiringConnections(state, devkit, 'vi');
    expect(extracted.length).toBeGreaterThanOrEqual(25);
    for (const mod of extracted) {
      expect(mod.wires.length).toBeGreaterThanOrEqual(2);
      expect(mapModuleToWokwiTag(mod).tag.length).toBeGreaterThan(2);
    }
  });

  it('registers all 5 specialized pro sensor categories (Agri, Weather/PM2.5, Medical, Robotics, Industrial AC/DC)', () => {
    const viTb = getStemToolbox('vi') as {
      contents: Array<{ kind?: string; name?: string; contents?: Array<{ type?: string }> }>;
    };
    const enTb = getStemToolbox('en') as {
      contents: Array<{ kind?: string; name?: string; contents?: Array<{ type?: string }> }>;
    };

    const viNames = viTb.contents.map((c) => c.name).filter(Boolean);
    const enNames = enTb.contents.map((c) => c.name).filter(Boolean);

    expect(viNames).toEqual(
      expect.arrayContaining([
        'Nông nghiệp & Thủy canh',
        'Thời tiết, Khí & Bụi nâng cao',
        'Y tế & Sinh trắc học',
        'Robot, Định vị & Đo lường',
        'Công nghiệp & Điện năng',
      ]),
    );
    expect(enNames).toEqual(
      expect.arrayContaining([
        'Agri & Hydroponics',
        'Weather, Air & Dust Pro',
        'Medical & Biometrics',
        'Robotics, Nav & Precision',
        'Industrial & AC/DC Power',
      ]),
    );

    const proSensors = [
      'esp32_water_float_switch',
      'esp32_bmp180_read',
      'esp32_bme280_read',
      'esp32_mq4_methane_read',
      'esp32_mq7_co_read',
      'esp32_mq135_air_read',
      'esp32_pms5003_read',
      'esp32_raindrop_analog',
      'esp32_raindrop_digital',
      'esp32_pulse_xd58c_read',
      'esp32_max30100_read',
      'esp32_fingerprint_check',
      'esp32_fingerprint_detected',
      'esp32_emg_muscle_read',
      'esp32_mlx90614_read',
      'esp32_mpu9250_read',
      'esp32_hmc5883l_read',
      'esp32_tcs3200_read',
      'esp32_acs712_ac_read',
      'esp32_zmpt101b_read',
      'esp32_lj12a3_inductive',
      'esp32_ljc18a3_capacitive',
    ];

    const blocksJson = proSensors.map((type, i) => ({
      type: 'esp32_serial_print',
      x: 20,
      y: i * 36,
      inputs: { TEXT: { block: { type } } },
    }));

    const state = { blocks: { languageVersion: 0, blocks: blocksJson } };
    const devkit = setActiveBoard('esp32-devkit');
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(state, ws);

    const py = generateMicroPythonCode(ws, devkit, 'vi');
    const uno = setActiveBoard('arduino-uno');
    const cpp = generateBoardCode(ws, uno, 'en');
    ws.dispose();
    setActiveBoard('esp32-devkit');

    expect(py).toContain('_read_bmp180(');
    expect(py).toContain('_read_bme280(');
    expect(py).toContain('_read_pms5003(');
    expect(py).toContain('_read_xd58c_bpm(');
    expect(py).toContain('_read_max30100(');
    expect(py).toContain('_read_fingerprint_id()');
    expect(py).toContain('_read_mlx90614(');
    expect(py).toContain('_read_mpu9250(');
    expect(py).toContain('_read_hmc5883l(');
    expect(py).toContain('_read_tcs3200(');
    expect(py).toContain('_read_zmpt_');
    expect(py).toContain('_read_acs_ac_');

    expect(cpp).toContain('bme280.readTemperature()');
    expect(cpp).toContain('bmp180.readPressure()');
    expect(cpp).toContain('readPMS5003(');
    expect(cpp).toContain('readPulseXD58C(');
    expect(cpp).toContain('readMAX30100(');
    expect(cpp).toContain('readFingerprintID()');
    expect(cpp).toContain('readMLX90614(');
    expect(cpp).toContain('readMPU9250(');
    expect(cpp).toContain('readHMC5883L(');
    expect(cpp).toContain('readTCS3200(');
    expect(cpp).toContain('readZMPT101B(');
    expect(cpp).toContain('readACS712_AC(');

    const extracted = extractWiringConnections(state, devkit, 'vi');
    expect(extracted.length).toBeGreaterThanOrEqual(20);
    for (const mod of extracted) {
      expect(mod.wires.length).toBeGreaterThanOrEqual(2);
      expect(mapModuleToWokwiTag(mod).tag.length).toBeGreaterThan(2);
    }
  });
});

describe('Wireless Wi-Fi OTA (WebREPL)', () => {
  it('builds safe boot.py provisioning script for both Router STA and Independent Direct AP Hotspot', () => {
    const staScript = buildWirelessBootPy('Lab_"2.4G"', 'pass1234');
    expect(staScript).toContain('import network, time, webrepl');
    expect(staScript).toContain('_wlan.connect("Lab_\\"2.4G\\"", "pass1234")');
    expect(staScript).toContain('webrepl.start()');
    expect(staScript).toContain('print("[OTA_IP]", _wlan.ifconfig()[0])');

    const apScript = buildWirelessBootPy({
      mode: 'ap',
      apSsid: 'SMLAB-ROBOT-01',
      apPassword: 'robotpassword',
    });
    expect(apScript).toContain('network.AP_IF');
    expect(apScript).toContain('SMLAB-ROBOT-01');
    expect(apScript).toContain('print("[OTA_IP]", _ap.ifconfig()[0])');
    expect(apScript).toContain('webrepl.start()');
  });

  it('rejects missing IP or short WebREPL password', async () => {
    const client = new WebReplClient();
    await expect(client.connect({ host: '', password: '1234' })).rejects.toThrow();
    await expect(client.connect({ host: '192.168.1.50', password: '12' })).rejects.toThrow();
  });
});

describe('OLED SSD1306 & I2C LCD Generators', () => {
  registerEsp32Blocks();

  it('generates zero-dependency MicroPython SSD1306 framebuf and PCF8574 LCD drivers, plus Arduino C++ equivalents', () => {
    const displaySample = SAMPLE_PROJECTS.find((s) => s.id === 'oled-lcd-display')!;
    expect(displaySample).toBeDefined();

    // MicroPython on ESP32 DevKit
    const devkit = setActiveBoard('esp32-devkit');
    const wsPy = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(displaySample.buildWorkspaceState(devkit), wsPy);
    const pyCode = generateBoardCode(wsPy, devkit, 'vi');
    wsPy.dispose();

    expect(pyCode).toContain('import framebuf');
    expect(pyCode).toContain('class _SSD1306:');
    expect(pyCode).toContain('class _LcdI2c:');
    expect(pyCode).toContain('_get_oled().text(');
    expect(pyCode).toContain('_get_lcd().print_at(');

    // Arduino C++ on Arduino Uno
    const uno = setActiveBoard('arduino-uno');
    const wsCpp = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(displaySample.buildWorkspaceState(uno), wsCpp);
    const cppCode = generateBoardCode(wsCpp, uno, 'en');
    wsCpp.dispose();

    expect(cppCode).toContain('#include <Adafruit_SSD1306.h>');
    expect(cppCode).toContain('#include <LiquidCrystal_I2C.h>');
    expect(cppCode).toContain('oled.setCursor(');
    expect(cppCode).toContain('lcd.setCursor(');
  });

  it('supports dedicated LCD 1602 I2C (16x2) and LCD 2004 I2C (20x4) multi-line, scroll, cursor, wiring & Wokwi mapping', () => {
    const state = {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            inputs: {
              DO: {
                block: {
                  type: 'esp32_lcd1602_init',
                  fields: { ADDR: '0x27' },
                  next: {
                    block: {
                      type: 'esp32_lcd1602_lines',
                      fields: { ADDR: '0x27' },
                      inputs: {
                        LINE1: { shadow: { type: 'text', fields: { TEXT: 'Hello 1602' } } },
                        LINE2: { shadow: { type: 'text', fields: { TEXT: 'Line 2' } } },
                      },
                      next: {
                        block: {
                          type: 'esp32_lcd2004_init',
                          fields: { ADDR: '0x3F' },
                          next: {
                            block: {
                              type: 'esp32_lcd2004_lines',
                              fields: { ADDR: '0x3F' },
                              inputs: {
                                LINE1: { shadow: { type: 'text', fields: { TEXT: 'Row 1' } } },
                                LINE2: { shadow: { type: 'text', fields: { TEXT: 'Row 2' } } },
                                LINE3: { shadow: { type: 'text', fields: { TEXT: 'Row 3' } } },
                                LINE4: { shadow: { type: 'text', fields: { TEXT: 'Row 4' } } },
                              },
                              next: {
                                block: {
                                  type: 'esp32_lcd_scroll',
                                  fields: { MODEL: '2004', DIR: 'LEFT' },
                                  next: {
                                    block: {
                                      type: 'esp32_lcd_cursor',
                                      fields: { MODEL: '1602', MODE: 'BLINK' },
                                    },
                                  },
                                },
                              },
                            },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };

    const devkit = setActiveBoard('esp32-devkit');
    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(state, ws);
    const py = generateMicroPythonCode(ws, devkit, 'vi');
    const uno = setActiveBoard('arduino-uno');
    const cpp = generateBoardCode(ws, uno, 'en');
    ws.dispose();
    setActiveBoard('esp32-devkit');

    expect(py).toContain('_LcdI2c(_i2c, 0x27, 16, 2)');
    expect(py).toContain('_LcdI2c(_i2c, 0x3F, 20, 4)');
    expect(py).toContain('print_line_padded(3,');
    expect(py).toContain('.scroll(True)');
    expect(py).toContain('.cursor_mode("BLINK")');

    expect(cpp).toContain('LiquidCrystal_I2C lcd1602(0x27, 16, 2);');
    expect(cpp).toContain('LiquidCrystal_I2C lcd2004(0x3F, 20, 4);');
    expect(cpp).toContain('lcdPrintPadded(lcd2004, 20, 3,');
    expect(cpp).toContain('lcd2004.scrollDisplayLeft();');
    expect(cpp).toContain('lcd1602.blink();');

    const mods = extractWiringConnections(state, devkit, 'vi');
    expect(mods.map((m) => m.id)).toEqual(['lcd1602_i2c', 'lcd2004_i2c']);
    expect(mapModuleToWokwiTag(mods[0]).tag).toBe('wokwi-lcd1602');
    expect(mapModuleToWokwiTag(mods[1]).tag).toBe('wokwi-lcd2004');
  });
});

describe('Automatic Circuit Wiring Diagram Extractor', () => {
  it('extracts board-aware pin connections for I2C displays, ultrasonic HC-SR04, and UART GPS', () => {
    const devkit = getBoardById('esp32-devkit');
    const uno = getBoardById('arduino-uno');

    const state = {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            inputs: {
              DO: {
                block: {
                  type: 'esp32_oled_init',
                  fields: { SIZE: '128x64', ADDR: '0x3C' },
                  next: {
                    block: {
                      type: 'esp32_ultrasonic_read',
                      fields: { TRIG: '4', ECHO: '5' },
                      next: {
                        block: {
                          type: 'esp32_gps_read',
                          fields: { RX: '16', TX: '17', METRIC: 'LAT' },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };

    const espMods = extractWiringConnections(state, devkit, 'vi');
    expect(espMods.length).toBe(3);
    expect(espMods[0]?.wires.some((w) => w.modulePin === 'SDA' && w.mcuPin === 'GPIO 21')).toBe(true);
    expect(espMods[1]?.wires.some((w) => w.modulePin === 'TRIG' && w.mcuPin === 'GPIO 4')).toBe(true);
    expect(espMods[2]?.wires.some((w) => w.modulePin === 'TX (GPS)' && w.mcuPin === 'GPIO 16 (RX)')).toBe(
      true,
    );

    const unoMods = extractWiringConnections(state, uno, 'en');
    expect(unoMods[0]?.wires.some((w) => w.modulePin === 'SDA' && w.mcuPin === 'A4')).toBe(true);
    expect(unoMods[1]?.wires.some((w) => w.modulePin === 'TRIG' && w.mcuPin === 'D4')).toBe(true);
  });
});

describe('Wokwi Circuit Workbench Mapper & Simulator', () => {
  it('maps boards & modules to @wokwi/elements tags and resolves real pin coordinates', () => {
    expect(getWokwiBoardTag(getBoardById('esp32-devkit'))).toBe('wokwi-esp32-devkit-v1');
    expect(getWokwiBoardTag(getBoardById('arduino-uno'))).toBe('wokwi-arduino-uno');

    const devkit = getBoardById('esp32-devkit');
    const mods = extractWiringConnections(
      SAMPLE_PROJECTS.find((s) => s.id === 'oled-lcd-display')!.buildWorkspaceState(devkit),
      devkit,
      'en',
    );
    expect(mapModuleToWokwiTag(mods[0]).tag).toBe('wokwi-ssd1306');
    expect(mapModuleToWokwiTag(mods[1]).tag).toBe('wokwi-lcd1602');

    const mockEspPins = [
      { name: '3V3', x: 101, y: 158, signals: [] },
      { name: 'GND.1', x: 101, y: 149, signals: [] },
      { name: 'D21', x: 101, y: 63, signals: [] },
      { name: 'D22', x: 101, y: 34, signals: [] },
    ];
    expect(resolveMcuElementPin(mockEspPins, 'GPIO 21', 'i2c_sda')?.name).toBe('D21');
    expect(resolveMcuElementPin(mockEspPins, '3.3V', 'power')?.name).toBe('3V3');
    expect(resolveMcuElementPin(mockEspPins, 'GND', 'ground')?.name).toBe('GND.1');

    const mockOledPins = [
      { name: 'DATA', x: 36.5, y: 12.5, signals: [] },
      { name: 'CLK', x: 45.5, y: 12.5, signals: [] },
      { name: '3V3', x: 83.5, y: 12.5, signals: [] },
      { name: 'GND', x: 103.5, y: 12.5, signals: [] },
    ];
    expect(
      resolveModuleElementPin(mockOledPins, {
        modulePin: 'SDA',
        mcuPin: 'GPIO 21',
        role: 'i2c_sda',
        color: '#0284C7',
      })?.name,
    ).toBe('DATA');
  });

  it('executes Blockly simulation steps for LED and Serial output cleanly', async () => {
    const sim = new BlocklyCircuitSimulator();
    const leds: boolean[] = [];
    const logs: string[] = [];

    const state = {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            inputs: {
              DO: {
                block: {
                  type: 'esp32_builtin_led',
                  fields: { STATE: 'ON' },
                  next: {
                    block: {
                      type: 'esp32_serial_print',
                      inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'Hello Wokwi!' } } } },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };

    await sim.start(state, {
      onBuiltinLed: (on) => leds.push(on),
      onPinOutput: () => {},
      onServoAngle: () => {},
      onOledUpdate: () => {},
      onLcdUpdate: () => {},
      onSerialPrint: (line) => logs.push(line),
      getEnv: () => ({
        temperature: 25,
        humidity: 60,
        distanceCm: 20,
        lightPercent: 50,
        soilPercent: 50,
        gasPercent: 10,
        motionDetected: false,
        flameDetected: false,
        buttonPressed: false,
        potentiometerRaw: 512,
      }),
    });

    expect(leds).toEqual([true]);
    expect(logs).toEqual(['Hello Wokwi!\r\n']);
  });
});

describe('Verified MicroPython Raw REPL Handshake', () => {
  function createMockTransport(autoRespondMicroPython: boolean): ReplTransport & { written: string[] } {
    const listeners = new Set<DataListener>();
    const written: string[] = [];
    const emit = (s: string) => listeners.forEach((fn) => fn(s));

    return {
      mode: 'usb',
      written,
      getStatus: () => 'connected',
      isConnected: () => true,
      setStatus: () => {},
      onData: (fn) => {
        listeners.add(fn);
        return () => listeners.delete(fn);
      },
      writeBytes: async (bytes) => {
        const str = String.fromCharCode(...bytes);
        written.push(str);
        if (!autoRespondMicroPython) return;
        if (bytes.includes(0x01)) {
          setTimeout(() => emit('raw REPL; CTRL-B to exit\r\n>'), 10);
        } else if (bytes.includes(0x04)) {
          setTimeout(() => emit('OK\x04\x04>'), 10);
        }
      },
      writeText: async (text) => {
        written.push(text);
      },
      disconnect: async () => {},
    };
  }

  it('verifies Raw REPL handshake & EOT markers when uploading main.py', async () => {
    const transport = createMockTransport(true);
    const repl = new MicroPythonRepl(transport);
    await repl.uploadMainPy('print("ok")');
    expect(transport.written.some((w) => w.includes('open("main.py", "wb")'))).toBe(true);
  });

  it('throws NoMicroPythonError when connected ESP32 lacks MicroPython firmware', async () => {
    const silentTransport = createMockTransport(false);
    const repl = new MicroPythonRepl(silentTransport);
    await expect(repl.uploadMainPy('print("ok")')).rejects.toBeInstanceOf(NoMicroPythonError);
  }, 10000);
});

describe('Windows WebSerial COM Port Lock Teardown & Auto-Retry', () => {
  function createMockWindowsSerialPort(failFirstOpenCount = 0) {
    let isOpen = false;
    let openAttempts = 0;
    let closeCalls = 0;
    let readCancelResolve: (() => void) | null = null;
    let readableStream: ReadableStream<Uint8Array> | null = null;
    let writableStream: WritableStream<Uint8Array> | null = null;

    const port = {
      get readable() {
        return isOpen ? readableStream : null;
      },
      get writable() {
        return isOpen ? writableStream : null;
      },
      getInfo: () => ({ usbVendorId: 0x10c4, usbProductId: 0xea60 }),
      setSignals: async () => {},
      open: async () => {
        openAttempts += 1;
        if (isOpen) {
          throw new DOMException("Failed to execute 'open' on 'SerialPort': The port is already open.", 'InvalidStateError');
        }
        if (openAttempts <= failFirstOpenCount) {
          throw new DOMException("Failed to execute 'open' on 'SerialPort': Failed to open serial port.", 'NetworkError');
        }
        isOpen = true;
        readableStream = new ReadableStream<Uint8Array>({
          pull: () =>
            new Promise<void>((resolve) => {
              readCancelResolve = resolve;
            }),
          cancel: () => {
            readCancelResolve?.();
          },
        });
        writableStream = new WritableStream<Uint8Array>({
          write: () => {},
        });
      },
      close: async () => {
        closeCalls += 1;
        if (readableStream?.locked || writableStream?.locked) {
          throw new TypeError('Cannot close a locked stream');
        }
        isOpen = false;
        readableStream = null;
        writableStream = null;
      },
      getStats: () => ({ isOpen, openAttempts, closeCalls }),
    };

    return port as unknown as SerialPort & {
      getStats: () => { isOpen: boolean; openAttempts: number; closeCalls: number };
    };
  }

  it('releases active reader/writer locks completely before closing SerialPort in WebSerialClient', async () => {
    const client = new WebSerialClient();
    const mockPort = createMockWindowsSerialPort(1);

    // Recovers automatically when first open fails with transient Windows COM lock
    await client.openAuthorizedPort(mockPort, 115200);
    expect(client.isConnected()).toBe(true);
    expect(mockPort.getStats().openAttempts).toBe(2);
    expect(mockPort.getStats().isOpen).toBe(true);

    // Disconnect releases reader & writer locks cleanly so port.close() actually closes the port
    await client.disconnect(20);
    expect(client.isConnected()).toBe(false);
    expect(mockPort.getStats().isOpen).toBe(false);
    expect(mockPort.readable).toBeNull();
    expect(mockPort.writable).toBeNull();
  });

  it('tries manual sync on the same transport without another automatic reset', async () => {
    const port = createMockWindowsSerialPort(0);
    const loader = new GuidedBootLoader({ transport: new WindowsSafeTransport(port), baudrate: 115200 });
    const calls: string[] = [];
    const attempt = vi.spyOn(ESPLoader.prototype, '_connectAttempt').mockImplementation(async mode => {
      calls.push(String(mode));
      return mode === 'no_reset' ? 'success' : 'timeout';
    });
    try {
      loader.waitForBoot = async () => { calls.push('BOOT confirmed'); };
      await loader._connectAttempt('default_reset', null);
      expect(await loader._connectAttempt('default_reset', null)).toBe('success');
      expect(calls).toEqual(['default_reset', 'default_reset', 'BOOT confirmed', 'no_reset']);
    } finally {
      attempt.mockRestore();
    }
  });

  it('waits for manual BOOT only after opening USB and only on the first open', async () => {
    const port = createMockWindowsSerialPort(0);
    let prompts = 0;
    const transport = new WindowsSafeTransport(port, 'vi', undefined, async () => {
      expect(port.getStats().isOpen).toBe(true);
      prompts++;
    });
    await transport.connect(115200);
    await transport.disconnect();
    await transport.connect(115200);
    expect(prompts).toBe(1);
    await transport.disconnect();
  });

  it('retries WindowsSafeTransport.connect() when Windows CP2102 driver delays releasing COM handle', async () => {
    const mockPort = createMockWindowsSerialPort(2);
    const retryLogs: string[] = [];
    const transport = new WindowsSafeTransport(mockPort, 'vi', (msg) => retryLogs.push(msg));

    await transport.connect(115200);
    expect(mockPort.getStats().openAttempts).toBe(3);
    expect(mockPort.getStats().isOpen).toBe(true);
    expect(retryLogs.length).toBe(2);

    await transport.disconnect();
    expect(mockPort.getStats().isOpen).toBe(false);
  });

  it('detects and translates persistent Windows COM lock errors into clear troubleshooting steps', () => {
    const err = new Error("Failed to execute 'open' on 'SerialPort': Failed to open serial port.");
    expect(isPortOpenError(err)).toBe(true);
    expect(formatSerialOpenError(err, 'vi')).toContain('VS Code');
    expect(formatSerialOpenError(err, 'en')).toContain('Serial Monitor');
  });
});

describe('Web Bluetooth BLE NUS Code Upload for ESP32', () => {
  it('marks BLE-capable ESP32 boards accurately while excluding non-BLE chips (ESP32-S2 & ESP8266)', () => {
    expect(getBoardById('esp32-devkit').supportsBle).toBe(true);
    expect(getBoardById('nodemcu-32s').supportsBle).toBe(true);
    expect(getBoardById('lolin32-lite').supportsBle).toBe(true);
    expect(getBoardById('esp32-s3').supportsBle).toBe(true);
    expect(getBoardById('esp32-c3').supportsBle).toBe(true);
    expect(getBoardById('esp32-c6').supportsBle).toBe(true);
    expect(getBoardById('esp32-s2').supportsBle).toBeFalsy();
    expect(getBoardById('esp8266').supportsBle).toBeFalsy();
  });

  it('generates valid MicroPython BLE NUS os.dupterm driver & non-destructive boot.py markers', () => {
    const driver = buildBluetoothReplPy('SMLAB-ROBOT-01');
    expect(driver).toContain(NUS_SERVICE_UUID);
    expect(driver).toContain(NUS_RX_CHAR_UUID);
    expect(driver).toContain(NUS_TX_CHAR_UUID);
    expect(driver).toContain('os.dupterm(_ble_term)');
    expect(driver).toContain('gatts_set_buffer(self._rx_h, 256, True)');

    const bootBlock = buildBluetoothBootBlock('SMLAB-ROBOT-01');
    expect(bootBlock).toContain('# [SMLAB_BLE_START]');
    expect(bootBlock).toContain('_ble_repl.start("SMLAB-ROBOT-01")');
    expect(bootBlock).toContain('# [SMLAB_BLE_END]');
  });

  it('connects over BLE GATT, slices writes into 20-byte ATT packets, and uploads main.py wirelessly', async () => {
    const writtenPackets: Uint8Array[] = [];
    const txTarget = new EventTarget() as EventTarget & {
      value: DataView | null;
      startNotifications: () => Promise<unknown>;
      stopNotifications: () => Promise<unknown>;
    };
    txTarget.value = null;
    txTarget.startNotifications = async () => txTarget;
    txTarget.stopNotifications = async () => txTarget;

    const emitBleNotify = (str: string) => {
      const encoded = new TextEncoder().encode(str);
      txTarget.value = new DataView(encoded.buffer, encoded.byteOffset, encoded.byteLength);
      txTarget.dispatchEvent(new Event('characteristicvaluechanged'));
    };

    const rxChar = Object.assign(new EventTarget(), {
      properties: { writeWithoutResponse: true },
      startNotifications: async () => rxChar,
      stopNotifications: async () => rxChar,
      writeValueWithoutResponse: async (buf: BufferSource) => {
        const view =
          buf instanceof Uint8Array
            ? buf
            : new Uint8Array(buf instanceof ArrayBuffer ? buf : buf.buffer);
        writtenPackets.push(new Uint8Array(view));
        if (view.includes(0x01)) {
          setTimeout(() => emitBleNotify('raw REPL; CTRL-B to exit\r\n>'), 5);
        } else if (view.includes(0x04)) {
          setTimeout(() => emitBleNotify('OK\x04\x04>'), 5);
        }
      },
      writeValue: async () => {},
    });

    const mockDevice = Object.assign(new EventTarget(), {
      id: 'esp32-ble-01',
      name: 'SMLAB-ESP32',
      gatt: {
        connected: true,
        connect: async function () {
          return this;
        },
        disconnect: function () {
          this.connected = false;
        },
        getPrimaryService: async (uuid: string) => {
          expect(uuid).toBe(NUS_SERVICE_UUID);
          return {
            getCharacteristic: async (cUuid: string) => {
              if (cUuid === NUS_RX_CHAR_UUID) return rxChar;
              if (cUuid === NUS_TX_CHAR_UUID) return txTarget;
              throw new Error(`Unexpected characteristic ${cUuid}`);
            },
          };
        },
      },
    }) as unknown as BleDevice;

    const bleClient = new WebBluetoothClient();
    await bleClient.connectToDevice(mockDevice);
    expect(bleClient.isConnected()).toBe(true);
    expect(bleClient.getDeviceLabel()).toBe('SMLAB-ESP32');

    const repl = new MicroPythonRepl(bleClient);
    await repl.uploadMainPy('print("Hello BLE!")');

    // Every BLE packet stays within the universal 20-byte ATT MTU payload limit
    expect(writtenPackets.length).toBeGreaterThan(5);
    expect(writtenPackets.every((pkt) => pkt.byteLength <= 20)).toBe(true);

    const combinedSent = new TextDecoder().decode(
      new Uint8Array(writtenPackets.flatMap((p) => Array.from(p))),
    );
    expect(combinedSent).toContain('open("main.py", "wb")');

    await bleClient.disconnect();
    expect(bleClient.isConnected()).toBe(false);
  });
});

describe('Calibrated Light Sensor (A/AO) & Noise-Hardened PIR Motion Sensor', () => {
  registerEsp32Blocks();

  it('scales LDR A/AO brightness smoothly (eFuse read_uv + 16x 100Hz filter), swaps polarity presets, debounces D/DO, and merges AO+DO onto one 4-pin module', () => {
    const devkit = setActiveBoard('esp32-devkit');
    const uno = getBoardById('arduino-uno');

    const buildLdrState = (dark: number, bright: number) => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            x: 20,
            y: 20,
            inputs: {
              DO: {
                block: {
                  type: 'esp32_serial_print',
                  inputs: {
                    TEXT: {
                      block: {
                        type: 'esp32_ldr_read',
                        fields: { PIN: '34', DARK: dark, BRIGHT: bright },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    });

    const ws = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(buildLdrState(85, 15), ws);
    const pyCode = generateMicroPythonCode(ws, devkit, 'vi');
    setActiveBoard('arduino-uno');
    const cppCode = generateBoardCode(ws, uno, 'en');
    setActiveBoard('esp32-devkit');

    expect(pyCode).toContain('hasattr(adc, "read_uv")');
    expect(pyCode).toContain('_read_ldr("34", _adc_34, 4095, 85, 15)');
    expect(cppCode).toContain('float ldrPercent(int pin, float darkPct, float brightPct)');
    expect(cppCode).toContain('ldrPercent(34, 85, 15)');

    // Switching MODE from INVERTED (4-pin A/D) to DIRECT (3-pin S) automatically swaps DARK & BRIGHT
    const ldrBlock = ws.getAllBlocks(false).find((b) => b.type === 'esp32_ldr_read')!;
    ldrBlock.setFieldValue('DIRECT', 'MODE');
    expect(Number(ldrBlock.getFieldValue('DARK'))).toBe(15);
    expect(Number(ldrBlock.getFieldValue('BRIGHT'))).toBe(85);
    ws.dispose();

    // Division-by-zero guard when DARK === BRIGHT
    const wsEq = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(buildLdrState(50, 50), wsEq);
    const pyEq = generateMicroPythonCode(wsEq, devkit, 'vi');
    setActiveBoard('arduino-uno');
    const cppEq = generateBoardCode(wsEq, uno, 'en');
    setActiveBoard('esp32-devkit');
    wsEq.dispose();

    expect(pyEq).toContain('print(0)');
    expect(cppEq).toContain('Serial.println(0);');

    // Using both A/AO and D/DO in the same workspace merges both wires onto ONE 4-pin module
    const combinedState = {
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            x: 20,
            y: 20,
            inputs: {
              DO: {
                block: {
                  type: 'esp32_serial_print',
                  inputs: {
                    TEXT: {
                      block: { type: 'esp32_ldr_read', fields: { PIN: '34' } },
                    },
                  },
                  next: {
                    block: {
                      type: 'esp32_serial_print',
                      inputs: {
                        TEXT: {
                          block: { type: 'esp32_ldr_digital_read', fields: { PIN: '27' } },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    };
    const modules = extractWiringConnections(combinedState, devkit, 'vi');
    expect(modules).toHaveLength(1);
    expect(modules[0].wires).toContainEqual(expect.objectContaining({ modulePin: 'AO', mcuPin: 'GPIO 34' }));
    expect(modules[0].wires).toContainEqual(expect.objectContaining({ modulePin: 'DO', mcuPin: 'GPIO 27' }));
  });

  it('uses Pin.PULL_DOWN on capable GPIOs, falls back safely on input-only GPIO34/ESP8266, and fires EDGE mode once per 0 -> 1 motion', async () => {
    const buildPirLoop = (pin: string, trigger: 'ACTIVE' | 'EDGE') => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_forever',
            x: 20,
            y: 20,
            inputs: {
              DO: {
                block: {
                  type: 'controls_if',
                  inputs: {
                    IF0: {
                      block: {
                        type: 'esp32_pir_motion',
                        fields: { PIN: pin, TRIGGER: trigger },
                      },
                    },
                    DO0: {
                      block: {
                        type: 'esp32_serial_print',
                        inputs: {
                          TEXT: {
                            block: { type: 'text', fields: { TEXT: 'Co nguoi!' } },
                          },
                        },
                      },
                    },
                  },
                  next: {
                    block: {
                      type: 'esp32_sleep_ms',
                      inputs: {
                        MS: { block: { type: 'math_number', fields: { NUM: 100 } } },
                      },
                    },
                  },
                },
              },
            },
          },
        ],
      },
    });

    // NodeMCU-32S GPIO27 -> internal Pin.PULL_DOWN + transition filter + edge flag
    const nodemcu = setActiveBoard('nodemcu-32s');
    const ws27 = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(buildPirLoop('27', 'EDGE'), ws27);
    const py27 = generateMicroPythonCode(ws27, nodemcu, 'vi');
    ws27.dispose();
    expect(py27).toContain('_pin_pd_27 = Pin(27, Pin.IN, Pin.PULL_DOWN)');
    expect(py27).toContain('_read_pir("27", _pin_pd_27, True)');

    // Classic ESP32 input-only GPIO34 -> falls back cleanly to Pin.IN without PULL_DOWN
    const ws34 = new Blockly.Workspace();
    Blockly.serialization.workspaces.load(buildPirLoop('34', 'ACTIVE'), ws34);
    const py34 = generateMicroPythonCode(ws34, nodemcu, 'vi');
    ws34.dispose();
    expect(py34).toContain('_pin_in_34 = Pin(34, Pin.IN)');
    expect(py34).not.toContain('Pin(34, Pin.IN, Pin.PULL_DOWN)');

    // Simulator EDGE mode prints once per sustained motion pulse and re-arms after motion clears
    vi.useFakeTimers();
    try {
      const printed: string[] = [];
      let motionDetected = true;
      const sim = new BlocklyCircuitSimulator();
      const done = sim.start(buildPirLoop('27', 'EDGE'), {
        onBuiltinLed: () => {},
        onPinOutput: () => {},
        onServoAngle: () => {},
        onOledUpdate: () => {},
        onLcdUpdate: () => {},
        onSerialPrint: (line) => printed.push(line.trim()),
        getEnv: () => ({
          temperature: 25,
          humidity: 60,
          distanceCm: 50,
          lightPercent: 50,
          soilPercent: 50,
          gasPercent: 10,
          motionDetected,
          flameDetected: false,
          buttonPressed: false,
          potentiometerRaw: 512,
        }),
      });

      // Sustained motion for 450ms (~4 loop ticks) -> EDGE fires only once!
      await vi.advanceTimersByTimeAsync(450);
      expect(printed).toEqual(['Co nguoi!']);

      // Motion ends, then a second person walks by -> fires a second time!
      motionDetected = false;
      await vi.advanceTimersByTimeAsync(200);
      motionDetected = true;
      await vi.advanceTimersByTimeAsync(350);
      expect(printed).toEqual(['Co nguoi!', 'Co nguoi!']);

      sim.stop();
      await done;
    } finally {
      vi.useRealTimers();
    }
  });
});
