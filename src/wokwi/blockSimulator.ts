export interface SimulatedSensorEnvironment {
  temperature: number;
  humidity: number;
  distanceCm: number;
  lightPercent: number;
  soilPercent: number;
  gasPercent: number;
  motionDetected: boolean;
  flameDetected: boolean;
  buttonPressed: boolean;
  potentiometerRaw: number; // 0..1023
}

export interface SimulationCallbacks {
  onBuiltinLed: (on: boolean) => void;
  onPinOutput: (pin: string, dutyPercent: number) => void;
  onServoAngle: (pin: string, angle: number) => void;
  onOledUpdate: (ops: OledDrawOp[], inverted: boolean) => void;
  onLcdUpdate: (lines: string[], backlight: boolean, target?: '1602' | '2004' | 'any') => void;
  onSerialPrint: (line: string) => void;
  /** Colour (0..1 per channel) of one addressable LED, or of the whole strip when index is null. */
  onPixels?: (pin: string, index: number | null, color: { r: number; g: number; b: number }) => void;
  /** Called right before a statement block runs, and with null once the program ends. */
  onBlockStart?: (blockId: string | null) => void;
  getEnv: () => SimulatedSensorEnvironment;
}

export type OledDrawOp =
  | { kind: 'text'; text: string; x: number; y: number }
  | { kind: 'line'; x1: number; y1: number; x2: number; y2: number }
  | { kind: 'rect'; x: number; y: number; w: number; h: number; fill: boolean };

interface BlockNode {
  id?: string;
  type?: string;
  extraState?: unknown;
  disabledReasons?: string[];
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockNode; shadow?: BlockNode }>;
  next?: { block?: BlockNode };
}

function getInputNode(block: BlockNode, name: string): BlockNode | undefined {
  const slot = block.inputs?.[name];
  return slot?.block ?? slot?.shadow;
}

function variableKey(field: unknown, fallback: string): string {
  if (typeof field === 'object' && field !== null && 'id' in field) {
    return String((field as { id: string }).id);
  }
  return String(field ?? fallback);
}

// Plausible values for sensors that have no control in the sandbox, per block and measured quantity
const FIXED_READINGS: Record<string, number | Record<string, number>> = {
  esp32_adxl345_read: { X: 0.02, Y: -0.01, Z: 1 },
  esp32_mpu6050_read: { AX: 0.02, AY: -0.01, AZ: 1 },
  esp32_mpu9250_read: { AZ: 1 },
  esp32_hmc5883l_read: { HEADING: 90 },
  esp32_qmc5883_read: { HEADING: 90 },
  esp32_ph_read: 7.1,
  esp32_tds_read: { TDS: 320, EC: 0.64 },
  esp32_water_flow_read: 2.4,
  esp32_ccs811_read: { CO2: 620, TVOC: 35 },
  esp32_dust_pm25_read: 12,
  esp32_uv_read: 3.2,
  esp32_max30100_read: { IR: 30500, RED: 28200 },
  esp32_max30102_read: { IR: 98400, RED: 87100 },
  esp32_gps_read: { LAT: 10.7769, LON: 106.7009 },
  esp32_hx711_read: 84200,
  esp32_tcs34725_read: { R: 180, G: 90, B: 60, C: 330 },
  esp32_apds9960_prox: 40,
  esp32_acs712_read: 0.42,
  esp32_ina219_read: { VOLT: 5.02, CURR: 120, POW: 602 },
  esp32_voltage_read: 7.4,
};

function fixedReading(node: BlockNode): number | undefined {
  const reading = FIXED_READINGS[node.type ?? ''];
  if (typeof reading !== 'object') return reading;
  const quantity = ['METRIC', 'AXIS', 'UNIT', 'CH', 'CHANNEL'].map((k) => node.fields?.[k]).find((v) => v != null);
  return reading[String(quantity)] ?? 0;
}

type Flow = 'break' | 'continue' | 'return' | void;
const MAX_CALL_DEPTH = 64;

function sleepAbortable(ms: number, signal: AbortSignal): Promise<void> {
  return new Promise((resolve, reject) => {
    if (signal.aborted) {
      reject(new DOMException('Aborted', 'AbortError'));
      return;
    }
    const timer = setTimeout(() => {
      signal.removeEventListener('abort', onAbort);
      resolve();
    }, Math.max(10, ms));
    const onAbort = () => {
      clearTimeout(timer);
      reject(new DOMException('Aborted', 'AbortError'));
    };
    signal.addEventListener('abort', onAbort, { once: true });
  });
}

export class BlocklyCircuitSimulator {
  private abortController: AbortController | null = null;
  private running = false;

  isRunning(): boolean {
    return this.running;
  }

  stop(): void {
    if (this.abortController) {
      this.abortController.abort();
      this.abortController = null;
    }
    this.running = false;
  }

  async start(workspaceState: Record<string, unknown>, cb: SimulationCallbacks): Promise<void> {
    this.stop();
    const controller = new AbortController();
    this.abortController = controller;
    this.running = true;
    const { signal } = controller;

    const vars = new Map<string, number | string | boolean>();
    const pirPrevByPin = new Map<string, boolean>();
    let oledOps: OledDrawOp[] = [];
    let oledInverted = false;
    let lcdCols = 16;
    let lcdRows = 2;
    let lcdLines = [' '.repeat(16), ' '.repeat(16)];
    let lcdBacklight = true;
    let lcd1602Lines = [' '.repeat(16), ' '.repeat(16)];
    let lcd1602Backlight = true;
    let lcd2004Lines = [' '.repeat(20), ' '.repeat(20), ' '.repeat(20), ' '.repeat(20)];
    let lcd2004Backlight = true;
    let stepBudget = 0;
    let callDepth = 0;
    let returnValue: number | string | boolean = 0;

    const topBlocks = (
      (workspaceState as { blocks?: { blocks?: BlockNode[] } }).blocks?.blocks ?? []
    ).filter((b) => !b.disabledReasons?.length);
    const procedures = new Map<string, BlockNode>();
    for (const b of topBlocks) {
      if (b.type === 'procedures_defnoreturn' || b.type === 'procedures_defreturn') {
        procedures.set(String(b.fields?.['NAME'] ?? ''), b);
      }
    }

    const callProcedure = async (node: BlockNode): Promise<number | string | boolean> => {
      const call = (node.extraState ?? {}) as { name?: string };
      const def = procedures.get(String(call.name ?? node.fields?.['NAME'] ?? ''));
      if (!def) return 0;
      if (callDepth >= MAX_CALL_DEPTH) {
        throw new Error(`Function "${call.name}" calls itself too many times`);
      }
      const params = ((def.extraState ?? {}) as { params?: { id?: string; name: string }[] }).params ?? [];
      const args: (number | string | boolean)[] = [];
      for (let i = 0; i < params.length; i += 1) {
        args.push(await evalValue(getInputNode(node, `ARG${i}`)));
      }
      const saved = params.map((p) => vars.get(p.id ?? p.name));
      params.forEach((p, i) => vars.set(p.id ?? p.name, args[i]));
      callDepth += 1;
      try {
        const flow = await execChain(getInputNode(def, 'STACK'));
        if (flow === 'return') return returnValue;
        return def.type === 'procedures_defreturn' ? await evalValue(getInputNode(def, 'RETURN')) : 0;
      } finally {
        callDepth -= 1;
        params.forEach((p, i) => vars.set(p.id ?? p.name, saved[i] ?? 0));
      }
    };

    const evalValue = async (node?: BlockNode): Promise<number | string | boolean> => {
      if (!node || !node.type) return 0;
      const env = cb.getEnv();
      const f = (k: string, d = '') => String(node.fields?.[k] ?? d);

      switch (node.type) {
        case 'math_number':
          return Number(node.fields?.['NUM'] ?? 0);
        case 'text':
          return String(node.fields?.['TEXT'] ?? '');
        case 'logic_boolean':
          return f('BOOL', 'TRUE') === 'TRUE';
        case 'procedures_callreturn':
          return callProcedure(node);
        case 'variables_get': {
          const varField = node.fields?.['VAR'];
          const key = typeof varField === 'object' && varField !== null && 'id' in varField
            ? String((varField as { id: string }).id)
            : String(varField ?? 'x');
          return vars.get(key) ?? 0;
        }
        case 'math_arithmetic': {
          const a = Number(await evalValue(getInputNode(node, 'A')));
          const b = Number(await evalValue(getInputNode(node, 'B')));
          const op = f('OP', 'ADD');
          if (op === 'MINUS') return a - b;
          if (op === 'MULTIPLY') return a * b;
          if (op === 'DIVIDE') return b === 0 ? 0 : a / b;
          if (op === 'POWER') return a ** b;
          return a + b;
        }
        case 'math_round': {
          const n = Number(await evalValue(getInputNode(node, 'NUM')));
          const op = f('OP', 'ROUND');
          if (op === 'ROUNDUP') return Math.ceil(n);
          if (op === 'ROUNDDOWN') return Math.floor(n);
          return Math.round(n);
        }
        case 'math_random_int': {
          const low = Math.ceil(Number(await evalValue(getInputNode(node, 'FROM'))));
          const high = Math.floor(Number(await evalValue(getInputNode(node, 'TO'))));
          return Math.floor(Math.random() * (high - low + 1)) + low;
        }
        case 'text_join': {
          const parts: string[] = [];
          for (let i = 0; i < 8; i += 1) {
            const child = getInputNode(node, `ADD${i}`);
            if (child) parts.push(String(await evalValue(child)));
          }
          return parts.join('');
        }
        case 'text_length':
          return String(await evalValue(getInputNode(node, 'VALUE'))).length;
        case 'logic_compare': {
          const a = await evalValue(getInputNode(node, 'A'));
          const b = await evalValue(getInputNode(node, 'B'));
          const op = f('OP', 'EQ');
          if (op === 'EQ') return a === b;
          if (op === 'NEQ') return a !== b;
          if (op === 'LT') return Number(a) < Number(b);
          if (op === 'LTE') return Number(a) <= Number(b);
          if (op === 'GT') return Number(a) > Number(b);
          return Number(a) >= Number(b);
        }
        case 'logic_operation': {
          const a = Boolean(await evalValue(getInputNode(node, 'A')));
          const b = Boolean(await evalValue(getInputNode(node, 'B')));
          return f('OP', 'AND') === 'AND' ? a && b : a || b;
        }
        case 'logic_negate':
          return !await evalValue(getInputNode(node, 'BOOL'));

        // Hardware & Sensors
        case 'esp32_button_pressed':
        case 'esp32_touch_sensor':
        case 'esp32_collision_sensor':
        case 'esp32_encoder_sw_pressed':
        case 'esp32_joystick_sw_pressed':
          return env.buttonPressed;
        case 'esp32_ad_button_5ch':
          return env.buttonPressed ? 1 : 0;
        case 'esp32_ad_button_is_pressed':
          return env.buttonPressed && f('KEY', '1') === '1';
        case 'esp32_digital_read':
          return env.buttonPressed ? 1 : 0;
        case 'esp32_adc_read':
        case 'esp32_potentiometer_read': {
          const mode = f('MODE', 'RAW');
          if (mode === 'PERCENT') return Math.round((env.potentiometerRaw * 1000) / 1023) / 10;
          return Math.round((env.potentiometerRaw * 4095) / 1023);
        }
        case 'esp32_joystick_read':
        case 'esp32_joystick_axis_read':
          return Math.round(((env.potentiometerRaw - 512) * 100) / 512);
        case 'esp32_dht_read':
        case 'esp32_aht20_read':
        case 'esp32_sht3x_read':
          return f('METRIC', 'TEMP') === 'HUM' ? env.humidity : env.temperature;
        case 'esp32_ds18b20_read':
        case 'esp32_ntc_read':
        case 'esp32_lm35_read':
        case 'esp32_max6675_read':
          return env.temperature;
        case 'esp32_bmp280_read':
        case 'esp32_bmp180_read':
        case 'esp32_bme280_read': {
          const m = f('METRIC', 'TEMP');
          if (m === 'HUM') return env.humidity;
          if (m === 'PRESSURE') return 1013.2;
          if (m === 'ALTITUDE') return 45.0;
          return env.temperature;
        }
        case 'esp32_ultrasonic_read':
        case 'esp32_sharp_ir_read':
          return env.distanceCm;
        case 'esp32_vl53l0x_read':
          return env.distanceCm * 10;
        case 'esp32_ldr_digital_read':
          return env.lightPercent < 50 ? 1 : 0;
        case 'esp32_ldr_read': {
          const dark = Number(node.fields?.['DARK'] ?? 92);
          const bright = Number(node.fields?.['BRIGHT'] ?? 8);
          if (dark === bright) return 0;
          return env.lightPercent;
        }
        case 'esp32_bh1750_read':
          return Math.round(env.lightPercent * 10);
        case 'esp32_soil_moisture_read':
        case 'esp32_water_level_read':
        case 'esp32_steam_read':
        case 'esp32_raindrop_analog':
        case 'esp32_turbidity_read':
          return env.soilPercent;
        case 'esp32_gas_sensor_read':
        case 'esp32_mq2_gas_read':
        case 'esp32_mq3_alcohol_read':
        case 'esp32_mq4_methane_read':
        case 'esp32_mq7_co_read':
        case 'esp32_mq135_air_read':
        case 'esp32_pms5003_read':
        case 'esp32_emg_muscle_read':
        case 'esp32_flame_analog_read':
        case 'esp32_sound_read':
        case 'esp32_fsr_read':
          return env.gasPercent;
        case 'esp32_pulse_xd58c_read':
          return f('MODE', 'BPM') === 'BPM' ? 75 : env.gasPercent;
        case 'esp32_mlx90614_read':
          return f('TARGET', 'OBJ') === 'OBJ' ? 36.6 : env.temperature;
        case 'esp32_zmpt101b_read':
          return 220.5;
        case 'esp32_acs712_ac_read':
          return 1.25;
        case 'esp32_tcs3200_read':
          return Math.round((env.lightPercent * 255) / 100);
        case 'esp32_encoder_read':
          return env.buttonPressed ? 1 : 0;
        case 'esp32_fingerprint_check':
          return env.buttonPressed ? 1 : -1;
        case 'esp32_fingerprint_detected':
        case 'esp32_water_float_switch':
          return env.buttonPressed;
        case 'esp32_pir_motion': {
          const pin = f('PIN', 'default');
          const trigger = f('TRIGGER', 'ACTIVE');
          if (trigger !== 'EDGE') return env.motionDetected;
          const prev = pirPrevByPin.get(pin) ?? false;
          pirPrevByPin.set(pin, env.motionDetected);
          return env.motionDetected && !prev;
        }
        case 'esp32_radar_motion':
        case 'esp32_vibration_sensor':
        case 'esp32_tilt_sensor':
        case 'esp32_photo_interrupter':
        case 'esp32_lj12a3_inductive':
        case 'esp32_ljc18a3_capacitive':
          return env.motionDetected;
        case 'esp32_flame_detected':
        case 'esp32_raindrop_digital':
        case 'esp32_ir_obstacle':
        case 'esp32_obstacle_avoidance':
        case 'esp32_line_tracking':
        case 'esp32_magnetic_detected':
        case 'esp32_hall_sensor':
        case 'esp32_reed_switch':
        case 'esp32_ir_recv_active':
          return env.flameDetected;
        case 'esp32_ir_recv_code':
          return env.flameDetected ? 69 : -1;
        case 'esp32_rfid_card_present':
          return env.buttonPressed;
        case 'esp32_rfid_read_uid':
          return env.buttonPressed ? 'A1B2C3D4' : '';
        case 'esp32_ds1307_read': {
          const now = new Date();
          const fld = f('FIELD', 'HOUR');
          if (fld === 'SEC') return now.getSeconds();
          if (fld === 'MIN') return now.getMinutes();
          if (fld === 'HOUR') return now.getHours();
          if (fld === 'DAY') return now.getDate();
          if (fld === 'MONTH') return now.getMonth() + 1;
          return now.getFullYear();
        }
        case 'esp32_wifi_is_connected':
          return true;
        case 'esp32_wifi_ip':
          return '192.168.1.108';
        default:
          return fixedReading(node) ?? env.temperature;
      }
    };

    const execChain = async (startNode?: BlockNode): Promise<Flow> => {
      let cur = startNode;
      while (cur && cur.type) {
        if (signal.aborted) throw new DOMException('Aborted', 'AbortError');
        stepBudget += 1;
        // Yield every 40 synchronous steps so tight loops without sleep never freeze browser UI
        if (stepBudget % 40 === 0) {
          await sleepAbortable(25, signal);
        }

        const f = (k: string, d = '') => String(cur?.fields?.[k] ?? d);
        if (cur.disabledReasons?.length) {
          cur = cur.next?.block;
          continue;
        }
        if (cur.id) cb.onBlockStart?.(cur.id);

        switch (cur.type) {
          case 'esp32_on_start':
            await execChain(getInputNode(cur, 'DO'));
            break;

          case 'esp32_forever':
            while (!signal.aborted) {
              const flow = await execChain(getInputNode(cur, 'DO'));
              if (flow === 'return') return flow;
              if (flow === 'break') break;
              // Automatic minimal yield if user forgot a sleep block inside Forever
              await sleepAbortable(30, signal);
            }
            break;

          case 'esp32_builtin_led':
            cb.onBuiltinLed(f('STATE', 'ON') === 'ON');
            break;

          case 'esp32_digital_write': {
            const pin = f('PIN', '2');
            const high = f('LEVEL', '1') === '1';
            cb.onPinOutput(pin, high ? 100 : 0);
            break;
          }

          case 'esp32_led_module':
          case 'esp32_laser_module':
          case 'esp32_active_buzzer':
          case 'esp32_relay_module': {
            const pin = f('PIN', '2');
            const high = f('STATE', '1') === '1';
            cb.onPinOutput(pin, high ? 100 : 0);
            break;
          }

          case 'esp32_led_brightness': {
            const pin = f('PIN', '2');
            const br = Math.max(0, Math.min(100, Number(await evalValue(getInputNode(cur, 'BRIGHTNESS')))));
            cb.onPinOutput(pin, br);
            break;
          }

          case 'esp32_rgb_led_module': {
            const r = Math.max(0, Math.min(255, Number(await evalValue(getInputNode(cur, 'R')))));
            const g = Math.max(0, Math.min(255, Number(await evalValue(getInputNode(cur, 'G')))));
            const b = Math.max(0, Math.min(255, Number(await evalValue(getInputNode(cur, 'B')))));
            cb.onPinOutput(f('R_PIN', '2'), (r / 255) * 100);
            cb.onPinOutput(f('G_PIN', '4'), (g / 255) * 100);
            cb.onPinOutput(f('B_PIN', '5'), (b / 255) * 100);
            break;
          }

          case 'esp32_sk6812_set_pixel':
          case 'esp32_sk6812_fill': {
            const index = cur.type === 'esp32_sk6812_fill' ? null : Number(await evalValue(getInputNode(cur, 'INDEX')));
            const r = Math.max(0, Math.min(255, Number(await evalValue(getInputNode(cur, 'R')))));
            const g = Math.max(0, Math.min(255, Number(await evalValue(getInputNode(cur, 'G')))));
            const b = Math.max(0, Math.min(255, Number(await evalValue(getInputNode(cur, 'B')))));
            cb.onPinOutput(f('PIN', '2'), r + g + b > 0 ? 100 : 0);
            cb.onPixels?.(f('PIN', '2'), index, { r: r / 255, g: g / 255, b: b / 255 });
            break;
          }

          case 'esp32_traffic_lights': {
            const st = f('STATE', 'RED');
            cb.onPinOutput(f('R_PIN', '2'), st === 'RED' || st === 'ALL' ? 100 : 0);
            cb.onPinOutput(f('Y_PIN', '4'), st === 'YELLOW' || st === 'ALL' ? 100 : 0);
            cb.onPinOutput(f('G_PIN', '5'), st === 'GREEN' || st === 'ALL' ? 100 : 0);
            break;
          }

          case 'esp32_active_buzzer_beep': {
            const pin = f('PIN', '2');
            const ms = Math.max(20, Number(await evalValue(getInputNode(cur, 'MS'))));
            cb.onPinOutput(pin, 100);
            await sleepAbortable(ms, signal);
            cb.onPinOutput(pin, 0);
            break;
          }

          case 'esp32_amp8002b_tone': {
            const pin = f('PIN', '2');
            const freq = Math.round(Number(await evalValue(getInputNode(cur, 'FREQ'))));
            const ms = Math.max(20, Number(await evalValue(getInputNode(cur, 'MS'))));
            cb.onPinOutput(pin, freq > 0 ? 50 : 0);
            cb.onSerialPrint(`[Sim 8002B Audio] ♪ ${freq} Hz (${ms} ms)\r\n`);
            await sleepAbortable(ms, signal);
            cb.onPinOutput(pin, 0);
            break;
          }

          case 'esp32_amp8002b_stop':
            cb.onPinOutput(f('PIN', '2'), 0);
            break;

          case 'esp32_motor130_speed': {
            const sp = Math.max(0, Math.min(100, Number(await evalValue(getInputNode(cur, 'SPEED')))));
            const fwd = f('DIR', 'FWD') === 'FWD';
            cb.onPinOutput(f('INA', '2'), fwd ? sp : 0);
            cb.onPinOutput(f('INB', '4'), fwd ? 0 : sp);
            break;
          }

          case 'esp32_motor130_stop':
            cb.onPinOutput(f('INA', '2'), 0);
            cb.onPinOutput(f('INB', '4'), 0);
            break;

          case 'esp32_lcd128x32_clear':
          case 'esp32_ht16k33_clear':
          case 'esp32_tm1650_clear':
            oledOps = [];
            cb.onOledUpdate(oledOps, oledInverted);
            break;

          case 'esp32_lcd128x32_text': {
            const text = String(await evalValue(getInputNode(cur, 'TEXT')));
            const line = Math.max(0, Math.min(3, Number(f('LINE', '0'))));
            const x = Number(await evalValue(getInputNode(cur, 'X')));
            oledOps = [...oledOps, { kind: 'text', text, x, y: line * 8 }];
            cb.onOledUpdate(oledOps, oledInverted);
            break;
          }

          case 'esp32_tm1650_number': {
            const num = Math.round(Number(await evalValue(getInputNode(cur, 'NUM'))));
            cb.onSerialPrint(`[Sim TM1650 7-Seg] ${String(num).padStart(4, ' ')}\r\n`);
            break;
          }

          case 'esp32_ht16k33_icon':
            cb.onSerialPrint(`[Sim HT16K33 8x8] Icon: ${f('ICON', 'HEART')}\r\n`);
            break;

          case 'esp32_pwm_write': {
            const pin = f('PIN', '2');
            const duty = Math.max(0, Math.min(100, Number(await evalValue(getInputNode(cur, 'DUTY')))));
            cb.onPinOutput(pin, duty);
            break;
          }

          case 'esp32_servo_angle': {
            const pin = f('PIN', '4');
            const angle = Math.max(0, Math.min(180, Number(await evalValue(getInputNode(cur, 'ANGLE')))));
            cb.onServoAngle(pin, angle);
            break;
          }

          case 'esp32_sleep_s': {
            const sec = Number(await evalValue(getInputNode(cur, 'SEC')));
            await sleepAbortable(sec * 1000, signal);
            break;
          }

          case 'esp32_sleep_ms': {
            const ms = Number(await evalValue(getInputNode(cur, 'MS')));
            await sleepAbortable(ms, signal);
            break;
          }

          case 'esp32_serial_print': {
            const val = await evalValue(getInputNode(cur, 'TEXT'));
            cb.onSerialPrint(`${String(val)}\r\n`);
            break;
          }

          case 'esp32_wifi_connect': {
            const ssid = String(await evalValue(getInputNode(cur, 'SSID')));
            cb.onSerialPrint(`[Sim Wi-Fi] Connected to "${ssid}" -> IP 192.168.1.108\r\n`);
            await sleepAbortable(200, signal);
            break;
          }

          case 'esp32_spi_display_text': {
            const text = String(await evalValue(getInputNode(cur, 'TEXT')));
            cb.onSerialPrint(`[SPI ${f('MODEL', 'ST7789')}] ${text}\r\n`);
            break;
          }
          // OLED SSD1306
          case 'esp32_oled_init':
          case 'esp32_oled_clear':
            oledOps = [];
            cb.onOledUpdate(oledOps, oledInverted);
            break;

          case 'esp32_oled_invert':
            oledInverted = f('INV', '0') === '1';
            cb.onOledUpdate(oledOps, oledInverted);
            break;

          case 'esp32_oled_text': {
            const text = String(await evalValue(getInputNode(cur, 'TEXT')));
            const x = Number(await evalValue(getInputNode(cur, 'X')));
            const y = Number(await evalValue(getInputNode(cur, 'Y')));
            oledOps = [...oledOps, { kind: 'text', text, x, y }];
            cb.onOledUpdate(oledOps, oledInverted);
            break;
          }

          case 'esp32_oled_shape': {
            const shape = f('SHAPE', 'RECT');
            const x1 = Number(await evalValue(getInputNode(cur, 'X1')));
            const y1 = Number(await evalValue(getInputNode(cur, 'Y1')));
            const x2 = Number(await evalValue(getInputNode(cur, 'X2')));
            const y2 = Number(await evalValue(getInputNode(cur, 'Y2')));
            const op: OledDrawOp =
              shape === 'LINE'
                ? { kind: 'line', x1, y1, x2, y2 }
                : { kind: 'rect', x: x1, y: y1, w: x2, h: y2, fill: shape === 'FILL_RECT' };
            oledOps = [...oledOps, op];
            cb.onOledUpdate(oledOps, oledInverted);
            break;
          }

          // LCD 1602 / 2004
          case 'esp32_lcd_init': {
            const size = f('SIZE', '16x2');
            lcdCols = size === '20x4' ? 20 : 16;
            lcdRows = size === '20x4' ? 4 : 2;
            lcdLines = Array.from({ length: lcdRows }, () => ' '.repeat(lcdCols));
            cb.onLcdUpdate(lcdLines, lcdBacklight);
            break;
          }

          case 'esp32_lcd_clear':
            lcdLines = Array.from({ length: lcdRows }, () => ' '.repeat(lcdCols));
            cb.onLcdUpdate(lcdLines, lcdBacklight);
            break;

          case 'esp32_lcd_backlight':
            lcdBacklight = f('STATE', '1') === '1';
            cb.onLcdUpdate(lcdLines, lcdBacklight);
            break;

          case 'esp32_lcd_print': {
            const text = String(await evalValue(getInputNode(cur, 'TEXT')));
            const row = Math.max(0, Math.min(lcdRows - 1, Math.floor(Number(await evalValue(getInputNode(cur, 'ROW'))))));
            const col = Math.max(0, Math.min(lcdCols - 1, Math.floor(Number(await evalValue(getInputNode(cur, 'COL'))))));
            const existing = (lcdLines[row] ?? '').padEnd(lcdCols, ' ');
            const updated = (existing.slice(0, col) + text + existing.slice(col + text.length)).slice(0, lcdCols);
            lcdLines = lcdLines.map((l, idx) => (idx === row ? updated : l));
            cb.onLcdUpdate(lcdLines, lcdBacklight, 'any');
            break;
          }

          // Dedicated LCD 1602 I2C (16x2)
          case 'esp32_lcd1602_init':
          case 'esp32_lcd1602_clear':
            lcd1602Lines = [' '.repeat(16), ' '.repeat(16)];
            cb.onLcdUpdate(lcd1602Lines, lcd1602Backlight, '1602');
            break;

          case 'esp32_lcd1602_backlight':
            lcd1602Backlight = f('STATE', '1') === '1';
            cb.onLcdUpdate(lcd1602Lines, lcd1602Backlight, '1602');
            break;

          case 'esp32_lcd1602_lines': {
            const l1 = String(await evalValue(getInputNode(cur, 'LINE1'))).padEnd(16, ' ').slice(0, 16);
            const l2 = String(await evalValue(getInputNode(cur, 'LINE2'))).padEnd(16, ' ').slice(0, 16);
            lcd1602Lines = [l1, l2];
            cb.onLcdUpdate(lcd1602Lines, lcd1602Backlight, '1602');
            break;
          }

          case 'esp32_lcd1602_print': {
            const text = String(await evalValue(getInputNode(cur, 'TEXT')));
            const row = Math.max(0, Math.min(1, Number(f('ROW', '0'))));
            const col = Math.max(0, Math.min(15, Math.floor(Number(await evalValue(getInputNode(cur, 'COL'))))));
            const existing = (lcd1602Lines[row] ?? '').padEnd(16, ' ');
            const updated = (existing.slice(0, col) + text + existing.slice(col + text.length)).slice(0, 16);
            lcd1602Lines = lcd1602Lines.map((l, idx) => (idx === row ? updated : l));
            cb.onLcdUpdate(lcd1602Lines, lcd1602Backlight, '1602');
            break;
          }

          // Dedicated LCD 2004 I2C (20x4)
          case 'esp32_lcd2004_init':
          case 'esp32_lcd2004_clear':
            lcd2004Lines = [' '.repeat(20), ' '.repeat(20), ' '.repeat(20), ' '.repeat(20)];
            cb.onLcdUpdate(lcd2004Lines, lcd2004Backlight, '2004');
            break;

          case 'esp32_lcd2004_backlight':
            lcd2004Backlight = f('STATE', '1') === '1';
            cb.onLcdUpdate(lcd2004Lines, lcd2004Backlight, '2004');
            break;

          case 'esp32_lcd2004_lines': {
            const l1 = String(await evalValue(getInputNode(cur, 'LINE1'))).padEnd(20, ' ').slice(0, 20);
            const l2 = String(await evalValue(getInputNode(cur, 'LINE2'))).padEnd(20, ' ').slice(0, 20);
            const l3 = String(await evalValue(getInputNode(cur, 'LINE3'))).padEnd(20, ' ').slice(0, 20);
            const l4 = String(await evalValue(getInputNode(cur, 'LINE4'))).padEnd(20, ' ').slice(0, 20);
            lcd2004Lines = [l1, l2, l3, l4];
            cb.onLcdUpdate(lcd2004Lines, lcd2004Backlight, '2004');
            break;
          }

          case 'esp32_lcd2004_print': {
            const text = String(await evalValue(getInputNode(cur, 'TEXT')));
            const row = Math.max(0, Math.min(3, Number(f('ROW', '0'))));
            const col = Math.max(0, Math.min(19, Math.floor(Number(await evalValue(getInputNode(cur, 'COL'))))));
            const existing = (lcd2004Lines[row] ?? '').padEnd(20, ' ');
            const updated = (existing.slice(0, col) + text + existing.slice(col + text.length)).slice(0, 20);
            lcd2004Lines = lcd2004Lines.map((l, idx) => (idx === row ? updated : l));
            cb.onLcdUpdate(lcd2004Lines, lcd2004Backlight, '2004');
            break;
          }

          case 'esp32_lcd_scroll': {
            const is2004 = f('MODEL', '1602') === '2004';
            const left = f('DIR', 'LEFT') === 'LEFT';
            const rot = (s: string) => (left ? s.slice(1) + s[0] : s[s.length - 1] + s.slice(0, -1));
            if (is2004) {
              lcd2004Lines = lcd2004Lines.map((l) => rot(l.padEnd(20, ' ')));
              cb.onLcdUpdate(lcd2004Lines, lcd2004Backlight, '2004');
            } else {
              lcd1602Lines = lcd1602Lines.map((l) => rot(l.padEnd(16, ' ')));
              cb.onLcdUpdate(lcd1602Lines, lcd1602Backlight, '1602');
            }
            break;
          }

          // Control flow
          case 'controls_if': {
            let matched = false;
            for (let i = 0; i < 10; i += 1) {
              const condNode = getInputNode(cur, `IF${i}`);
              if (!condNode) break;
              if (await evalValue(condNode)) {
                matched = true;
                const res = await execChain(getInputNode(cur, `DO${i}`));
                if (res) return res;
                break;
              }
            }
            if (!matched && cur.inputs?.['ELSE']) {
              const res = await execChain(getInputNode(cur, 'ELSE'));
              if (res) return res;
            }
            break;
          }

          case 'controls_repeat_ext': {
            const times = Math.max(0, Math.floor(Number(await evalValue(getInputNode(cur, 'TIMES')))));
            for (let i = 0; i < times; i += 1) {
              const res = await execChain(getInputNode(cur, 'DO'));
              if (res === 'return') return res;
              if (res === 'break') break;
            }
            break;
          }

          case 'controls_whileUntil': {
            const until = f('MODE', 'WHILE') === 'UNTIL';
            while (!signal.aborted) {
              const cond = Boolean(await evalValue(getInputNode(cur, 'BOOL')));
              if (until ? cond : !cond) break;
              const res = await execChain(getInputNode(cur, 'DO'));
              if (res === 'return') return res;
              if (res === 'break') break;
              await sleepAbortable(20, signal);
            }
            break;
          }

          case 'controls_for': {
            const varField = cur.fields?.['VAR'];
            const key = typeof varField === 'object' && varField !== null && 'id' in varField
              ? String((varField as { id: string }).id)
              : String(varField ?? 'i');
            const from = Number(await evalValue(getInputNode(cur, 'FROM')));
            const to = Number(await evalValue(getInputNode(cur, 'TO')));
            const by = Math.abs(Number(await evalValue(getInputNode(cur, 'BY'))) || 1);
            const step = from <= to ? by : -by;
            for (let v = from; from <= to ? v <= to : v >= to; v += step) {
              vars.set(key, v);
              const res = await execChain(getInputNode(cur, 'DO'));
              if (res === 'return') return res;
              if (res === 'break') break;
            }
            break;
          }

          case 'controls_flow_statements':
            return f('FLOW', 'BREAK') === 'BREAK' ? 'break' : 'continue';

          case 'procedures_callnoreturn':
          case 'procedures_callreturn':
            await callProcedure(cur);
            break;

          case 'procedures_ifreturn':
            if (await evalValue(getInputNode(cur, 'CONDITION'))) {
              returnValue = await evalValue(getInputNode(cur, 'VALUE'));
              return 'return';
            }
            break;

          case 'math_change': {
            const key = variableKey(cur.fields?.['VAR'], 'x');
            vars.set(key, Number(vars.get(key) ?? 0) + Number(await evalValue(getInputNode(cur, 'DELTA'))));
            break;
          }

          case 'variables_set': {
            const varField = cur.fields?.['VAR'];
            const key = typeof varField === 'object' && varField !== null && 'id' in varField
              ? String((varField as { id: string }).id)
              : String(varField ?? 'x');
            vars.set(key, await evalValue(getInputNode(cur, 'VALUE')));
            break;
          }

          default:
            break;
        }

        cur = cur.next?.block;
      }
    };

    try {
      // Same order as the generated code: set-up blocks first, then a stand-alone "forever"
      for (const b of topBlocks) if (b.type === 'esp32_on_start') await execChain(b);
      for (const b of topBlocks) if (b.type === 'esp32_forever') await execChain(b);
      if (!topBlocks.some((b) => b.type === 'esp32_on_start' || b.type === 'esp32_forever')) {
        await execChain(topBlocks.find((b) => !b.type?.startsWith('procedures_def')));
      }
    } catch (err) {
      if (!(err instanceof DOMException && err.name === 'AbortError')) {
        cb.onSerialPrint(`[Sim Error] ${err instanceof Error ? err.message : String(err)}\r\n`);
      }
    } finally {
      cb.onBlockStart?.(null);
      if (this.abortController === controller) {
        this.running = false;
        this.abortController = null;
      }
    }
  }
}
