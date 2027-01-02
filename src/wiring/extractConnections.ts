import { displayPins, SPI_DISPLAYS, SPI_SIGNALS, type SpiDisplayModel } from '../boards/spiDisplays';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';

export type WireRole = 'power' | 'ground' | 'i2c_sda' | 'i2c_scl' | 'signal';

export interface PinWire {
  modulePin: string;
  mcuPin: string;
  role: WireRole;
  color: string;
}

export interface ConnectedModule {
  id: string;
  blockType: string;
  illustration?: 'soil-resistive' | 'soil-capacitive' | 'relay' | 'ultrasonic' | 'servo';
  title: string;
  supply: string;
  note: string;
  wires: PinWire[];
}

interface RawBlockNode {
  type?: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: RawBlockNode; shadow?: RawBlockNode }>;
  next?: { block?: RawBlockNode };
}

const SIGNAL_COLORS = ['#0F766E', '#2563EB', '#D97706', '#7C3AED', '#0284C7', '#BE185D', '#059669'];
const COLOR_VCC = '#DC2626';
const COLOR_GND = '#334155';
const COLOR_SDA = '#0284C7';
const COLOR_SCL = '#7C3AED';

function collectBlocks(workspaceState: Record<string, unknown>): RawBlockNode[] {
  const result: RawBlockNode[] = [];

  const visit = (node?: RawBlockNode) => {
    if (!node || typeof node !== 'object') return;
    if (node.type) {
      result.push(node);
    }
    if (node.inputs) {
      for (const inp of Object.values(node.inputs)) {
        if (inp?.block) visit(inp.block);
        else if (inp?.shadow) visit(inp.shadow);
      }
    }
    if (node.next?.block) {
      visit(node.next.block);
    }
  };

  const blocksRoot = (workspaceState as { blocks?: { blocks?: RawBlockNode[] } }).blocks;
  if (Array.isArray(blocksRoot?.blocks)) {
    for (const top of blocksRoot.blocks) {
      visit(top);
    }
  }
  return result;
}

export function formatMcuPin(pin: string, board: BoardConfig): string {
  if (pin === '3.3V' || pin === '5V' || pin === 'VCC' || pin === 'GND') return pin;
  if (board.group === 'arduino') {
    return /^A\d+$/i.test(pin) ? pin.toUpperCase() : `D${pin}`;
  }
  if (board.group === 'rp2') {
    return pin === 'LED' ? 'LED (Onboard)' : `GP${pin}`;
  }
  if (board.group === 'stm32') {
    return /^([ABC]\d+)$/i.test(pin) ? `P${pin.toUpperCase()}` : pin;
  }
  return /^\d+$/.test(pin) ? `GPIO ${pin}` : pin;
}

/** A0 is the only analog input of the ESP8266, although its value in the generated code is 0. */
export function formatAdcPin(pin: string, board: BoardConfig): string {
  return board.adcStyle === 'esp8266' ? 'A0' : formatMcuPin(pin, board);
}

export function extractWiringConnections(
  workspaceState: Record<string, unknown>,
  board: BoardConfig,
  lang: Language = 'vi',
): ConnectedModule[] {
  const isEn = lang === 'en';
  const L = (vi: string, en: string) => (isEn ? en : vi);
  const vLogic = board.group === 'arduino' && board.id !== 'arduino-uno-r4' ? '5V' : '3.3V';

  const blocks = collectBlocks(workspaceState);
  const map = new Map<string, ConnectedModule>();
  let colorIdx = 0;
  const nextColor = () => {
    const c = SIGNAL_COLORS[colorIdx % SIGNAL_COLORS.length];
    colorIdx += 1;
    return c;
  };

  const defaultOut = board.digitalOutputPins[0]?.value ?? board.ledPin;
  const defaultIn = board.digitalInputPins[0]?.value ?? '0';
  const defaultPwm = board.pwmPins[0]?.value ?? defaultOut;
  const defaultAdc = board.adcPins[0]?.value ?? '0';
  const sdaPin = formatMcuPin(board.defaultI2c.sda, board);
  const sclPin = formatMcuPin(board.defaultI2c.scl, board);

  const addI2cModule = (key: string, blockType: string, title: string, addr: string, note: string) => {
    if (map.has(key)) return;
    map.set(key, {
      id: key,
      blockType,
      title: `${title} (${addr})`,
      supply: vLogic,
      note,
      wires: [
        { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
        { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
        { modulePin: 'SDA', mcuPin: sdaPin, role: 'i2c_sda', color: COLOR_SDA },
        { modulePin: 'SCL', mcuPin: sclPin, role: 'i2c_scl', color: COLOR_SCL },
      ],
    });
  };

  const add3WireSensor = (
    key: string,
    blockType: string,
    title: string,
    sigName: string,
    rawPin: string,
    supply: string,
    note: string,
    illustration?: ConnectedModule['illustration'],
  ) => {
    if (map.has(key)) return;
    map.set(key, {
      id: key,
      blockType,
      illustration,
      title,
      supply,
      note,
      wires: [
        { modulePin: 'VCC', mcuPin: supply, role: 'power', color: COLOR_VCC },
        { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
        { modulePin: sigName, mcuPin: formatMcuPin(rawPin, board), role: 'signal', color: nextColor() },
      ],
    });
  };

  for (const b of blocks) {
    const type = b.type ?? '';
    const f = (name: string, fallback: string) => String(b.fields?.[name] ?? fallback);
    const analogPin = (name: string) => (board.adcStyle === 'esp8266' ? 'A0' : f(name, defaultAdc));

    switch (type) {
      case 'esp32_builtin_led': {
        const key = 'builtin_led';
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: L('LED tích hợp trên mạch', 'Onboard Built-in LED'),
            supply: 'Onboard',
            note: L(
              `Đã nối sẵn nội bộ tại chân ${formatMcuPin(board.ledPin, board)}${board.ledActiveLow ? ' (kích mức THẤP)' : ''}. Không cần cắm dây ngoài.`,
              `Internally wired to ${formatMcuPin(board.ledPin, board)}${board.ledActiveLow ? ' (active-low)' : ''}. No external wire needed.`,
            ),
            wires: [
              {
                modulePin: 'LED',
                mcuPin: formatMcuPin(board.ledPin, board),
                role: 'signal',
                color: nextColor(),
              },
            ],
          });
        }
        break;
      }

      case 'esp32_digital_write':
      case 'esp32_pwm_write': {
        const pin = f('PIN', type === 'esp32_pwm_write' ? defaultPwm : defaultOut);
        const key = `gpio_out_${pin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title:
              type === 'esp32_pwm_write'
                ? L(`Ngõ ra PWM / LED (${pin})`, `PWM Output / LED (${pin})`)
                : L(`Ngõ ra Digital / Relay (${pin})`, `Digital Output / Relay (${pin})`),
            supply: vLogic,
            note: L(
              'Nếu đấu LED đơn, nhớ mắc nối tiếp điện trở hạn dòng 220Ω – 330Ω về GND.',
              'For a bare LED, add a 220Ω – 330Ω current-limiting resistor in series to GND.',
            ),
            wires: [
              { modulePin: 'IN / +', mcuPin: formatMcuPin(pin, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND / -', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_digital_read': {
        const pin = f('PIN', defaultIn);
        add3WireSensor(
          `dig_in_${pin}`,
          type,
          L(`Ngõ vào Digital (${pin})`, `Digital Input (${pin})`),
          'OUT',
          pin,
          vLogic,
          L('Đảm bảo mức tín hiệu ngõ vào không vượt quá điện áp logic của mạch.', 'Ensure input signal voltage matches MCU logic level.'),
        );
        break;
      }

      case 'esp32_button_pressed': {
        const pin = f('PIN', defaultIn);
        const key = `btn_${pin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: L(`Nút nhấn (${pin})`, `Push Button (${pin})`),
            supply: 'PULL_UP',
            note: L(
              'Đã bật điện trở kéo lên nội bộ (PULL_UP): chỉ cần nối 2 chân nút nhấn giữa chân GPIO và GND.',
              'Internal PULL_UP enabled: wire the button directly between the GPIO pin and GND.',
            ),
            wires: [
              { modulePin: 'PIN 1', mcuPin: formatMcuPin(pin, board), role: 'signal', color: nextColor() },
              { modulePin: 'PIN 2', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_servo_angle': {
        const pin = f('PIN', defaultPwm);
        add3WireSensor(
          `servo_${pin}`,
          type,
          L(`Động cơ Servo SG90/MG996`, `Servo Motor SG90/MG996`),
          'PWM (Cam/Vàng)',
          pin,
          '5V',
          L(
            'Dây Đỏ nối 5V, Nâu/Đen nối GND, Cam/Vàng nối chân PWM. Nếu dùng nhiều Servo nên cấp nguồn 5V ngoài (chung GND).',
            'Red to 5V, Brown/Black to GND, Orange/Yellow to PWM. Use external 5V (shared GND) for multiple servos.',
          ),
          'servo',
        );
        break;
      }

      case 'esp32_adc_read': {
        const pin = analogPin('PIN');
        add3WireSensor(
          `adc_${pin}`,
          type,
          L(`Biến trở / Ngõ vào Analog`, `Potentiometer / Analog In`),
          'OUT',
          pin,
          vLogic,
          L(`Điện áp chân Analog tối đa ${vLogic}.`, `Max analog input voltage is ${vLogic}.`),
        );
        break;
      }

      case 'esp32_joystick_read': {
        const pin = analogPin('PIN');
        add3WireSensor(
          `joy_${pin}`,
          type,
          L(`Trục Joystick (${pin})`, `Joystick Axis (${pin})`),
          'VRx / VRy',
          pin,
          vLogic,
          L('Cấp nguồn VCC theo mức ADC của vi điều khiển để tâm cần gạt nằm ở mức giữa.', 'Power Joystick VCC at MCU logic voltage so center position reads mid-scale.'),
        );
        break;
      }

      // --- OLED & LCD I2C ---
      case 'esp32_spi_display_text': {
        const model = f('MODEL', 'ST7789') as SpiDisplayModel;
        const defaults = displayPins(board);
        const id = ['spi', model, ...SPI_SIGNALS.map(name => f(name, defaults[name]))].join('_');
        map.set(id, {
          id, blockType: type, title: SPI_DISPLAYS[model], supply: '3.3V',
          note: L('CLK = SCK/SCL; DIN = MOSI/SDA. Chọn chế độ SPI trên module. Kiểm tra chân đèn nền BL/LED theo tài liệu module.', 'CLK = SCK/SCL; DIN = MOSI/SDA. Set the module to SPI mode. Check the module guide for BL/LED wiring.'),
          wires: [
            { modulePin: 'VCC', mcuPin: '3.3V', role: 'power', color: COLOR_VCC },
            { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ...SPI_SIGNALS.map(name => ({ modulePin: name, mcuPin: formatMcuPin(f(name, defaults[name]), board), role: 'signal' as const, color: nextColor() })),
          ],
        });
        break;
      }
      case 'esp32_oled_init':
      case 'esp32_oled_text':
      case 'esp32_oled_shape':
      case 'esp32_oled_clear':
      case 'esp32_oled_invert': {
        const addr = b.fields?.['ADDR'] ? String(b.fields['ADDR']) : '0x3C';
        addI2cModule(
          'oled_ssd1306',
          type,
          'OLED SSD1306',
          addr,
          L('Màn hình OLED I2C 4 chân (VCC, GND, SCL, SDA) dùng chung bus I2C.', '4-pin I2C OLED shares the SDA/SCL bus.'),
        );
        break;
      }

      case 'esp32_lcd1602_init':
      case 'esp32_lcd1602_lines':
      case 'esp32_lcd1602_print':
      case 'esp32_lcd1602_clear':
      case 'esp32_lcd1602_backlight': {
        const addr = b.fields?.['ADDR'] ? String(b.fields['ADDR']) : '0x27';
        addI2cModule(
          'lcd1602_i2c',
          type,
          'LCD 1602 I2C',
          addr,
          L(
            'Màn hình LCD 1602 (16×2) I2C dùng nguồn 5V để chữ hiển thị rõ nét; vặn biến trở xanh sau mạch PCF8574 nếu chưa thấy chữ.',
            'LCD 1602 (16×2) I2C backpack typically uses 5V VCC for contrast; adjust blue trimmer pot if blank.',
          ),
        );
        break;
      }

      case 'esp32_lcd2004_init':
      case 'esp32_lcd2004_lines':
      case 'esp32_lcd2004_print':
      case 'esp32_lcd2004_clear':
      case 'esp32_lcd2004_backlight': {
        const addr = b.fields?.['ADDR'] ? String(b.fields['ADDR']) : '0x27';
        addI2cModule(
          'lcd2004_i2c',
          type,
          'LCD 2004 I2C',
          addr,
          L(
            'Màn hình LCD 2004 (20×4) I2C cần nguồn 5V ổn định; vặn biến trở xanh trên module I2C sau lưng để chỉnh độ tương phản.',
            'LCD 2004 (20×4) I2C requires stable 5V VCC; adjust the blue contrast pot on the PCF8574 backpack.',
          ),
        );
        break;
      }

      case 'esp32_lcd_scroll':
      case 'esp32_lcd_cursor': {
        const is2004 = b.fields?.['MODEL'] === '2004';
        addI2cModule(
          is2004 ? 'lcd2004_i2c' : 'lcd1602_i2c',
          type,
          is2004 ? 'LCD 2004 I2C' : 'LCD 1602 I2C',
          '0x27',
          L('Màn hình ký tự LCD giao tiếp I2C 4 dây (VCC, GND, SDA, SCL).', '4-wire I2C character LCD (VCC, GND, SDA, SCL).'),
        );
        break;
      }

      case 'esp32_lcd_init':
      case 'esp32_lcd_print':
      case 'esp32_lcd_clear':
      case 'esp32_lcd_backlight': {
        const addr = b.fields?.['ADDR'] ? String(b.fields['ADDR']) : '0x27';
        const lcdTitle = b.fields?.['SIZE'] === '20x4' ? 'LCD 2004 I2C' : 'LCD 1602 I2C';
        addI2cModule(
          'lcd_i2c',
          type,
          lcdTitle,
          addr,
          L(
            'LCD I2C thường cần nguồn 5V để chữ hiển thị rõ nét; nhớ chỉnh biến trở xanh sau mạch nếu chưa thấy chữ.',
            'I2C LCD usually needs 5V VCC for crisp contrast; adjust the blue potentiometer on the backpack if blank.',
          ),
        );
        break;
      }

      // --- I2C Market Sensors ---
      case 'esp32_bmp280_read':
        addI2cModule('bmp280', type, 'BMP280 / BME280', f('ADDR', '0x76'), L('Cảm biến áp suất & nhiệt độ I2C (3.3V).', 'I2C pressure & temperature sensor (3.3V).'));
        break;
      case 'esp32_bh1750_read':
        addI2cModule('bh1750', type, 'BH1750 Lux', f('ADDR', '0x23'), L('Cảm biến cường độ ánh sáng I2C.', 'I2C ambient light sensor.'));
        break;
      case 'esp32_mpu6050_read':
        addI2cModule('mpu6050', type, 'MPU6050 6-Axis IMU', '0x68', L('Gia tốc & Con quay hồi chuyển 6 trục I2C.', '6-axis accelerometer & gyroscope I2C.'));
        break;
      case 'esp32_aht20_read':
        addI2cModule('aht20', type, 'AHT10 / AHT20', '0x38', L('Cảm biến nhiệt ẩm độ chính xác cao I2C.', 'High-accuracy I2C temp & humidity sensor.'));
        break;
      case 'esp32_sht3x_read':
        addI2cModule('sht3x', type, 'SHT30 / SHT31', f('ADDR', '0x44'), L('Cảm biến nhiệt ẩm Sensirion I2C.', 'Sensirion I2C temp & humidity sensor.'));
        break;
      case 'esp32_tcs34725_read':
        addI2cModule('tcs34725', type, 'TCS34725 RGB Color', '0x29', L('Cảm biến nhận diện màu sắc I2C.', 'I2C RGB color sensor.'));
        break;
      case 'esp32_apds9960_prox':
        addI2cModule('apds9960', type, 'APDS-9960 Proximity', '0x39', L('Cảm biến tiệm cận & cử chỉ I2C (chỉ dùng 3.3V!).', 'I2C proximity/gesture sensor (3.3V ONLY!).'));
        break;
      case 'esp32_vl53l0x_read':
        addI2cModule('vl53l0x', type, 'VL53L0X Laser ToF', '0x29', L('Đo khoảng cách bằng tia Laser I2C.', 'Time-of-Flight I2C laser distance sensor.'));
        break;
      case 'esp32_ccs811_read':
        addI2cModule('ccs811', type, 'CCS811 eCO2/TVOC', f('ADDR', '0x5A'), L('Nhớ nối chân WAKE của module CCS811 xuống GND.', 'Connect the WAKE pin on CCS811 to GND.'));
        break;
      case 'esp32_adxl345_read':
        addI2cModule('adxl345', type, 'ADXL345 Accel', '0x53', L('Cảm biến gia tốc 3 trục I2C.', '3-axis I2C accelerometer.'));
        break;
      case 'esp32_qmc5883_read':
        addI2cModule('qmc5883', type, 'QMC5883L Compass', '0x0D', L('La bàn từ trường 3 trục GY-271 I2C.', '3-axis digital compass GY-271 I2C.'));
        break;
      case 'esp32_ina219_read':
        addI2cModule('ina219', type, 'INA219 DC Power', '0x40', L('Mắc nối tiếp VIN+ và VIN- với tải cần đo dòng điện.', 'Wire VIN+ and VIN- in series with the load being measured.'));
        break;
      case 'esp32_max30102_read':
        addI2cModule('max30102', type, 'MAX30102 Heart/SpO2', '0x57', L('Cảm biến nhịp tim & oxy máu quang học I2C.', 'Optical PPG heart-rate & oximeter I2C sensor.'));
        break;

      // --- Multi-wire Specific Sensors ---
      case 'esp32_ultrasonic_read': {
        const trig = f('TRIG', defaultOut);
        const echo = f('ECHO', defaultIn);
        const key = `hcsr04_${trig}_${echo}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            illustration: 'ultrasonic',
            title: 'HC-SR04 Ultrasonic',
            supply: '5V',
            note: L(
              'Nếu module đã hạ ECHO xuống 3.3V, nối trực tiếp vào GPIO. Với ECHO 5V và GPIO 3.3V: ECHO → 10 kΩ → GPIO; từ cùng chân GPIO nối thêm 10 kΩ xuống GND.',
              'Connect an onboard level-shifted 3.3V ECHO directly. For a 5V ECHO and 3.3V input, wire ECHO through 10 kΩ to the GPIO and a second 10 kΩ from that GPIO to GND.',
            ),
            wires: [
              { modulePin: 'VCC', mcuPin: '5V', role: 'power', color: COLOR_VCC },
              { modulePin: 'TRIG', mcuPin: formatMcuPin(trig, board), role: 'signal', color: nextColor() },
              { modulePin: 'ECHO', mcuPin: formatMcuPin(echo, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_hx711_read': {
        const dt = f('DT', defaultIn);
        const sck = f('SCK', defaultOut);
        const key = `hx711_${dt}_${sck}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'HX711 Loadcell Amp',
            supply: vLogic,
            note: L('4 dây Loadcell (Đỏ E+, Đen E-, Trắng A-, Xanh A+) nối vào đầu cân của mạch HX711.', 'Connect Loadcell 4 wires (E+, E-, A-, A+) to the bridge side of HX711.'),
            wires: [
              { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'DT (DOUT)', mcuPin: formatMcuPin(dt, board), role: 'signal', color: nextColor() },
              { modulePin: 'SCK', mcuPin: formatMcuPin(sck, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_encoder_read': {
        const clk = f('CLK', defaultIn);
        const dt = f('DT', defaultIn);
        const key = `enc_${clk}_${dt}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'KY-040 Rotary Encoder',
            supply: vLogic,
            note: L('Xoay núm để tăng/giảm bước đếm qua 2 pha xung vuông góc CLK & DT.', 'Quadrature rotary encoder signals on CLK and DT.'),
            wires: [
              { modulePin: '+ (VCC)', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'CLK', mcuPin: formatMcuPin(clk, board), role: 'signal', color: nextColor() },
              { modulePin: 'DT', mcuPin: formatMcuPin(dt, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_max6675_read': {
        const sck = f('SCK', defaultOut);
        const cs = f('CS', defaultOut);
        const so = f('SO', defaultIn);
        const key = `max6675_${sck}_${cs}_${so}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'MAX6675 Thermocouple',
            supply: vLogic,
            note: L('Đấu đúng cực + và - của đầu dò nhiệt K-Type vào cọc vít trên MAX6675.', 'Observe + and - polarity on the K-type thermocouple screw terminals.'),
            wires: [
              { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'SCK', mcuPin: formatMcuPin(sck, board), role: 'signal', color: nextColor() },
              { modulePin: 'CS', mcuPin: formatMcuPin(cs, board), role: 'signal', color: nextColor() },
              { modulePin: 'SO', mcuPin: formatMcuPin(so, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_dust_pm25_read': {
        const ledPin = f('LED_PIN', defaultOut);
        const adcPin = analogPin('ADC_PIN');
        const key = `pm25_${ledPin}_${adcPin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'Sharp GP2Y1010 PM2.5',
            supply: '5V',
            note: L('Mắc tụ 220µF và điện trở 150Ω cho chân V-LED theo sơ đồ chuẩn của Sharp GP2Y1010.', 'Include the standard 150Ω resistor & 220µF capacitor on V-LED per Sharp datasheet.'),
            wires: [
              { modulePin: 'VCC', mcuPin: '5V', role: 'power', color: COLOR_VCC },
              { modulePin: 'ILED', mcuPin: formatMcuPin(ledPin, board), role: 'signal', color: nextColor() },
              { modulePin: 'VO (ADC)', mcuPin: formatMcuPin(adcPin, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      case 'esp32_gps_read': {
        const rx = f('RX', defaultIn);
        const tx = f('TX', defaultOut);
        const key = `gps_${rx}_${tx}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'NEO-6M / M8N GPS',
            supply: vLogic,
            note: L(
              'Lưu ý đấu chéo UART: chân TX của GPS nối vào chân RX của vi điều khiển (và ngược lại). Đặt ăng-ten gần cửa sổ.',
              'Cross-wire UART: GPS TX connects to MCU RX, and GPS RX connects to MCU TX. Place antenna near open sky.',
            ),
            wires: [
              { modulePin: 'VCC', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'TX (GPS)', mcuPin: `${formatMcuPin(rx, board)} (RX)`, role: 'signal', color: nextColor() },
              { modulePin: 'RX (GPS)', mcuPin: `${formatMcuPin(tx, board)} (TX)`, role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      // --- 3-Wire 1-Pin Digital & Analog Sensors ---
      case 'esp32_dht_read':
        add3WireSensor(`dht_${f('PIN', defaultOut)}`, type, f('SENSOR', 'DHT11'), 'DATA', f('PIN', defaultOut), vLogic, L('Nếu dùng DHT rời (4 chân), thêm trở kéo lên 4.7kΩ–10kΩ giữa DATA và VCC.', 'Bare 4-pin DHT sensors require a 4.7kΩ–10kΩ pull-up resistor between DATA and VCC.'));
        break;
      case 'esp32_ds18b20_read':
        add3WireSensor(`ds18_${f('PIN', defaultOut)}`, type, 'DS18B20 1-Wire', 'DQ (Vàng)', f('PIN', defaultOut), vLogic, L('Cần điện trở kéo lên 4.7kΩ giữa chân DQ (dây vàng) và VCC (dây đỏ).', 'Requires a 4.7kΩ pull-up resistor between DQ (yellow) and VCC (red).'));
        break;
      case 'esp32_soil_moisture_read': {
        const capacitive = f('TYPE', 'RESISTIVE') === 'CAPACITIVE';
        const title = capacitive ? L('Độ ẩm đất điện dung', 'Capacitive soil probe') : L('Độ ẩm đất điện trở', 'Resistive soil probe');
        add3WireSensor(`soil_${analogPin('PIN')}`, type, title, 'AO', analogPin('PIN'), vLogic,
          L('Nối chân AO vào chân ADC.', 'Connect AO to the ADC pin.'), capacitive ? 'soil-capacitive' : 'soil-resistive');
        break;
      }
      case 'esp32_water_level_read':
        add3WireSensor(`water_${analogPin('PIN')}`, type, L('Cảm biến Mực nước / Mưa', 'Water / Rain Sensor'), 'AO / S', analogPin('PIN'), vLogic, L('Tránh để nước dính vào phần linh kiện điện tử phía trên bảng mạch.', 'Keep the top electronic header dry above water.'));
        break;
      case 'esp32_ldr_digital_read': {
        const doPin = f('PIN', defaultIn);
        const existingLdr = Array.from(map.values()).find(
          (m) =>
            (m.blockType === 'esp32_ldr_read' || m.blockType === 'esp32_ldr_digital_read') &&
            !m.wires.some((w) => w.modulePin === 'DO'),
        );
        if (existingLdr) {
          existingLdr.title = L('Module ánh sáng LDR (A/AO + D/DO)', 'LDR Light Module (A/AO + D/DO)');
          existingLdr.wires.push({
            modulePin: 'DO',
            mcuPin: formatMcuPin(doPin, board),
            role: 'signal',
            color: nextColor(),
          });
        } else {
          add3WireSensor(
            `ldr_do_${doPin}`,
            type,
            L('Module ánh sáng LDR', 'LDR light module'),
            'DO',
            doPin,
            vLogic,
            L(
              'D/DO → GPIO (mức 1 khi tối, 0 khi sáng). Xoay biến trở xanh trên module để chỉnh ngưỡng bật/tắt.',
              'D/DO → GPIO (1 in dark, 0 in bright light). Turn the onboard trimmer pot to set threshold.',
            ),
          );
        }
        break;
      }
      case 'esp32_ldr_read': {
        const aoPin = analogPin('PIN');
        const existingLdr = Array.from(map.values()).find(
          (m) =>
            (m.blockType === 'esp32_ldr_read' || m.blockType === 'esp32_ldr_digital_read') &&
            !m.wires.some((w) => w.modulePin === 'AO'),
        );
        if (existingLdr) {
          existingLdr.title = L('Module ánh sáng LDR (A/AO + D/DO)', 'LDR Light Module (A/AO + D/DO)');
          existingLdr.wires.push({
            modulePin: 'AO',
            mcuPin: formatMcuPin(aoPin, board),
            role: 'signal',
            color: nextColor(),
          });
        } else {
          add3WireSensor(
            `ldr_${aoPin}`,
            type,
            L('Quang trở LDR', 'LDR Light Sensor'),
            'AO',
            aoPin,
            vLogic,
            L(
              'Nối chân A/AO vào chân ADC1 (ưu tiên GPIO 32–39 trên ESP32) để đo độ sáng mượt 0–100%.',
              'Connect A/AO to an ADC1 pin (GPIO 32–39 recommended on ESP32) for smooth 0–100% brightness.',
            ),
          );
        }
        break;
      }
      case 'esp32_pir_motion':
        add3WireSensor(`pir_${f('PIN', defaultIn)}`, type, 'PIR Motion (HC-SR501)', 'OUT', f('PIN', defaultIn), '5V', L('HC-SR501 cấp nguồn 5V, ngõ ra logic OUT vẫn là mức 3.3V an toàn cho ESP32.', 'HC-SR501 takes 5V VCC while outputting safe 3.3V logic on OUT.'));
        break;
      case 'esp32_ir_obstacle':
        add3WireSensor(`ir_${f('PIN', defaultIn)}`, type, L('Hồng ngoại IR / Dò line', 'IR Obstacle / Line'), 'OUT (DO)', f('PIN', defaultIn), vLogic, L('Chỉnh biến trở trên module để đặt ngưỡng khoảng cách phát hiện.', 'Adjust the onboard potentiometer to calibrate detection threshold.'));
        break;
      case 'esp32_touch_sensor':
        add3WireSensor(`touch_${f('PIN', defaultIn)}`, type, 'TTP223 Touch Pad', 'I/O (SIG)', f('PIN', defaultIn), vLogic, L('Chạm nhẹ ngón tay vào mặt cảm ứng để xuất mức CAO.', 'Touch the capacitive pad to output HIGH.'));
        break;
      case 'esp32_vibration_sensor':
        add3WireSensor(`vib_${f('PIN', defaultIn)}`, type, 'SW-420 Vibration / Tilt', 'DO', f('PIN', defaultIn), vLogic, L('Nối chân DO (Digital Out) của module rung SW-420.', 'Connect the DO (Digital Out) pin of SW-420.'));
        break;
      case 'esp32_gas_sensor_read':
        add3WireSensor(`gas_${analogPin('PIN')}`, type, `${f('MODEL', 'MQ-2')} Gas Sensor`, 'AO', analogPin('PIN'), '5V', L('Đầu đốt cảm biến MQ dùng nguồn 5V; trên mạch 3.3V nên dùng cầu phân áp cho chân AO nếu nồng độ kịch trần.', 'MQ heater uses 5V; use a voltage divider on AO for 3.3V MCUs if output exceeds 3.3V.'));
        break;
      case 'esp32_flame_detected':
        add3WireSensor(`flame_${f('PIN', defaultIn)}`, type, 'KY-026 Flame Sensor', 'DO', f('PIN', defaultIn), vLogic, L('Ngõ ra DO xuống mức THẤP (0) khi phát hiện tia hồng ngoại của lửa.', 'DO pulls LOW when flame IR radiation is detected.'));
        break;
      case 'esp32_sound_read':
        add3WireSensor(`sound_${analogPin('PIN')}`, type, 'Mic / Sound Sensor', 'AO / OUT', analogPin('PIN'), vLogic, L('Nối ngõ ra Analog của module micro vào chân ADC.', 'Connect microphone analog output to ADC pin.'));
        break;
      case 'esp32_magnetic_detected':
        add3WireSensor(`mag_${f('PIN', defaultIn)}`, type, 'Hall / Reed Magnetic', 'DO / S', f('PIN', defaultIn), vLogic, L('Nếu dùng công tắc từ cửa 2 dây (Reed Switch), nối 1 dây vào chân GPIO và 1 dây vào GND.', 'For a 2-wire magnetic door reed switch, connect between GPIO and GND.'));
        break;
      case 'esp32_lm35_read':
        add3WireSensor(`lm35_${analogPin('PIN')}`, type, f('MODEL', 'LM35'), 'VOUT', analogPin('PIN'), vLogic, L('Nhìn mặt phẳng chữ của LM35/TMP36: chân trái VCC, chân giữa VOUT, chân phải GND.', 'Facing flat label side: Left = VCC, Middle = VOUT, Right = GND.'));
        break;
      case 'esp32_ntc_read':
        add3WireSensor(`ntc_${analogPin('PIN')}`, type, 'NTC 10K Thermistor', 'AO', analogPin('PIN'), vLogic, L('Module NTC 10K có sẵn trở phân áp 10K trên mạch.', '10K NTC module with onboard 10K divider resistor.'));
        break;
      case 'esp32_tds_read':
        add3WireSensor(`tds_${analogPin('PIN')}`, type, 'TDS Water Meter', 'A (Analog)', analogPin('PIN'), vLogic, L('Module TDS tương thích nguồn 3.3V–5V, ngõ ra tối đa 2.3V an toàn cho mọi chip.', 'TDS board works on 3.3V–5V with max 2.3V analog output.'));
        break;
      case 'esp32_ph_read':
        add3WireSensor(`ph_${analogPin('PIN')}`, type, 'pH Sensor (PH-4502C)', 'PO', analogPin('PIN'), '5V', L('Nối chân PO (pH Output) vào chân ADC; hiệu chuẩn điểm pH 7.0 ở 2.5V.', 'Connect PO (pH Out) to ADC; neutral pH 7.0 is calibrated around 2.5V.'));
        break;
      case 'esp32_turbidity_read':
        add3WireSensor(`turb_${analogPin('PIN')}`, type, 'Water Turbidity', 'AO', analogPin('PIN'), '5V', L('Đặt cảm biến ở chế độ Analog (gạt công tắc sang A nếu có).', 'Set module switch to A (Analog) mode if present.'));
        break;
      case 'esp32_water_flow_read':
        add3WireSensor(`flow_${f('PIN', defaultIn)}`, type, 'YF-S201 Water Flow', 'PULSE (Vàng)', f('PIN', defaultIn), '5V', L('Dây Đỏ 5V, Đen GND, Vàng xuất xung Hall theo tốc độ nước chảy.', 'Red = 5V, Black = GND, Yellow = Hall pulse output.'));
        break;
      case 'esp32_uv_read':
        add3WireSensor(`uv_${analogPin('PIN')}`, type, 'GUVA-S12SD UV Sensor', 'SIG', analogPin('PIN'), vLogic, L('Hướng mặt cảm biến trực tiếp ra ánh nắng để đo chỉ số UV.', 'Point sensor window toward sunlight to measure UV index.'));
        break;
      case 'esp32_sharp_ir_read':
        add3WireSensor(`sharp_${analogPin('PIN')}`, type, 'Sharp GP2Y0A21 IR', 'VO', analogPin('PIN'), '5V', L('Cấp nguồn 5V; điện áp trả về tối đa ~3.1V an toàn cho chân ADC.', 'Power with 5V; max output voltage is ~3.1V.'));
        break;
      case 'esp32_radar_motion':
        add3WireSensor(`radar_${f('PIN', defaultIn)}`, type, 'RCWL-0516 Radar', 'OUT', f('PIN', defaultIn), '5V', L('Chân VIN cấp 4–28V (dùng 5V); chân OUT xuất mức logic 3.3V khi có chuyển động.', 'Supply 5V to VIN; OUT pin outputs 3.3V logic on motion.'));
        break;
      case 'esp32_fsr_read':
        add3WireSensor(`fsr_${analogPin('PIN')}`, type, 'FSR402 Force Sensor', 'AO', analogPin('PIN'), vLogic, L('Nếu dùng lá FSR rời 2 chân, mắc cầu phân áp với điện trở 10kΩ xuống GND.', 'For a bare 2-pin FSR pad, use a 10kΩ pull-down resistor to GND.'));
        break;
      case 'esp32_acs712_read':
        add3WireSensor(`acs_${analogPin('PIN')}`, type, `ACS712 Current (${f('SENS', '185')}mV/A)`, 'OUT', analogPin('PIN'), '5V', L('Mắc tải cần đo nối tiếp qua 2 cọc vít lớn của ACS712.', 'Connect the load in series through the two screw terminals on ACS712.'));
        break;
      case 'esp32_voltage_read':
        add3WireSensor(`volt_${analogPin('PIN')}`, type, 'DC Voltage 0-25V', 'S (Signal)', analogPin('PIN'), 'Passive', L('Chân - nối chung GND, chân S nối ADC; nguồn DC cần đo cấp vào cọc vít VCC & GND.', 'Connect - to MCU GND and S to ADC; apply measured DC voltage to screw terminals.'));
        break;
      case 'esp32_ir_recv_active':
      case 'esp32_ir_recv_code':
        add3WireSensor(`irrecv_${f('PIN', defaultIn)}`, type, 'IR Receiver (38kHz NEC)', 'OUT / S', f('PIN', defaultIn), vLogic, L('Hướng điều khiển hồng ngoại về phía mắt thu đen 38kHz.', 'Point any 38kHz IR remote toward the receiver dome.'));
        break;

      // --- 42-in-1 STEM Sensor & Actuator Kit Additions ---
      case 'esp32_mq2_gas_read':
        add3WireSensor(`mq2_${analogPin('PIN')}`, type, 'MQ-2 Analog Gas Sensor', 'AO / S', analogPin('PIN'), '5V', L('Cảm biến phát hiện khói & khí gas LPG/Propane; cấp 5V cho bộ sấy.', 'Smoke & combustible gas sensor; supply 5V to VCC heater.'));
        break;
      case 'esp32_mq3_alcohol_read':
        add3WireSensor(`mq3_${analogPin('PIN')}`, type, 'MQ-3 Alcohol Sensor', 'AO / S', analogPin('PIN'), '5V', L('Cảm biến nồng độ cồn Ethanol; cần làm nóng 20–30 giây sau khi cấp nguồn.', 'Alcohol vapor sensor; allow 20–30s warm-up after power-on.'));
        break;
      case 'esp32_steam_read':
        add3WireSensor(`steam_${analogPin('PIN')}`, type, 'Steam / Droplet Sensor', 'S (Analog)', analogPin('PIN'), vLogic, L('Bề mặt mạ vàng phát hiện hơi nước ngưng tụ hoặc giọt mưa.', 'Analog moisture trace pad detects steam condensation or rain droplets.'));
        break;
      case 'esp32_flame_analog_read':
        add3WireSensor(`flame_a_${analogPin('PIN')}`, type, 'Flame Sensor (Analog)', 'AO / S', analogPin('PIN'), vLogic, L('Đọc cường độ tia hồng ngoại ngọn lửa liên tục qua chân Analog.', 'Continuous analog flame infrared intensity reading.'));
        break;
      case 'esp32_obstacle_avoidance':
        add3WireSensor(`obst_${f('PIN', defaultIn)}`, type, 'Obstacle Avoidance IR', 'OUT / S', f('PIN', defaultIn), vLogic, L('Chỉnh biến trở trên module để hiệu chuẩn khoảng cách phát hiện vật cản (2–30cm).', 'Adjust onboard trimmer pot to calibrate obstacle range (2–30cm).'));
        break;
      case 'esp32_line_tracking':
        add3WireSensor(`line_${f('PIN', defaultIn)}`, type, 'Line Tracking Sensor', 'OUT / S', f('PIN', defaultIn), vLogic, L('Đặt mắt thu phát hồng ngoại cách mặt đường 8–12mm để nhận diện vạch đen/trắng chính xác.', 'Mount 8–12mm above floor for reliable black-line vs white-surface contrast.'));
        break;
      case 'esp32_photo_interrupter':
        add3WireSensor(`photoint_${f('PIN', defaultIn)}`, type, 'Photo Interrupter (U-Slot)', 'S / OUT', f('PIN', defaultIn), vLogic, L('Khe quang chữ U xuất xung khi có đĩa mã hóa hoặc vật chắn đi qua khe.', 'U-slot optical beam sensor triggers when an object enters the slot.'));
        break;
      case 'esp32_tilt_sensor':
        add3WireSensor(`tilt_${f('PIN', defaultIn)}`, type, 'Tilt Sensor Module', 'S / DO', f('PIN', defaultIn), vLogic, L('Công tắc bi nghiêng đóng/ngắt khi module nghiêng vượt góc ngưỡng.', 'Ball-switch tilt module changes state when tilted past threshold angle.'));
        break;
      case 'esp32_collision_sensor':
        add3WireSensor(`coll_${f('PIN', defaultIn)}`, type, 'Collision Switch Sensor', 'S / OUT', f('PIN', defaultIn), vLogic, L('Công tắc hành trình cơ học xuất mức THẤP khi cần gạt va chạm bị nhấn.', 'Limit microswitch pulls LOW upon mechanical bumper impact.'));
        break;
      case 'esp32_hall_sensor':
        add3WireSensor(`hall_${f('PIN', defaultIn)}`, type, 'Hall Magnetic Sensor', 'S / DO', f('PIN', defaultIn), vLogic, L('Đưa cực nam châm lại gần mặt chip Hall để kích hoạt.', 'Bring a magnet pole close to the Hall IC face to trigger.'));
        break;
      case 'esp32_reed_switch':
        add3WireSensor(`reed_${f('PIN', defaultIn)}`, type, 'Reed Switch Sensor', 'S / DO', f('PIN', defaultIn), vLogic, L('Ống thủy tinh từ tính đóng mạch khi có nam châm lại gần.', 'Glass magnetic reed tube closes contacts in a magnetic field.'));
        break;
      case 'esp32_rfid_card_present':
      case 'esp32_rfid_read_uid': {
        const bus = f('BUS', 'I2C');
        if (bus === 'I2C') {
          addI2cModule('rfid_i2c', type, 'RFID 13.56MHz Module', '0x28', L('Module RFID I2C (MFRC522 / WS1850S) chỉ dùng nguồn 3.3V.', '13.56MHz I2C RFID reader (3.3V logic/power).'));
        } else {
          const cs = f('CS', defaultOut);
          const key = `rfid_spi_${cs}`;
          if (!map.has(key)) {
            const sck = board.group === 'arduino' ? 'D13' : board.group === 'rp2' ? 'GP18' : 'GPIO 18';
            const mosi = board.group === 'arduino' ? 'D11' : board.group === 'rp2' ? 'GP19' : 'GPIO 23';
            const miso = board.group === 'arduino' ? 'D12' : board.group === 'rp2' ? 'GP16' : 'GPIO 19';
            map.set(key, {
              id: key,
              blockType: type,
              title: 'RFID RC522 (13.56MHz SPI)',
              supply: '3.3V',
              note: L('CẢNH BÁO: Module RC522 chỉ cấp nguồn 3.3V (cắm 5V sẽ cháy chip!).', 'IMPORTANT: Power RC522 with 3.3V ONLY!'),
              wires: [
                { modulePin: '3.3V', mcuPin: '3.3V', role: 'power', color: COLOR_VCC },
                { modulePin: 'SDA (CS)', mcuPin: formatMcuPin(cs, board), role: 'signal', color: nextColor() },
                { modulePin: 'SCK', mcuPin: sck, role: 'signal', color: nextColor() },
                { modulePin: 'MOSI', mcuPin: mosi, role: 'signal', color: nextColor() },
                { modulePin: 'MISO', mcuPin: miso, role: 'signal', color: nextColor() },
                { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
              ],
            });
          }
        }
        break;
      }
      case 'esp32_ds1307_set':
      case 'esp32_ds1307_read':
        addI2cModule('ds1307_rtc', type, 'DS1307 Clock Sensor (RTC)', '0x68', L('Lắp pin cúc áo CR1220/CR2032 để đồng hồ giữ giờ ngay cả khi rút nguồn.', 'Insert backup coin cell battery so RTC keeps time while powered off.'));
        break;
      case 'esp32_ad_button_5ch':
      case 'esp32_ad_button_is_pressed':
        add3WireSensor(`adbtn_${analogPin('PIN')}`, type, '5-Channel AD Button', 'OUT / S', analogPin('PIN'), vLogic, L('Đọc cả 5 nút nhấn SW1..SW5 thông qua thang chia áp điện trở trên 1 chân ADC.', 'Reads 5 buttons SW1..SW5 via resistor voltage divider over 1 ADC wire.'));
        break;
      case 'esp32_potentiometer_read':
        add3WireSensor(`pot_${analogPin('PIN')}`, type, 'Rotary Potentiometer', 'S / OUT', analogPin('PIN'), vLogic, L('Xoay núm biến trở để thay đổi điện áp liên tục từ 0V đến VCC.', 'Turn rotary knob to sweep analog voltage from 0V to VCC.'));
        break;
      case 'esp32_encoder_sw_pressed':
        add3WireSensor(`enc_sw_${f('PIN', defaultIn)}`, type, 'Rotary Encoder (SW Button)', 'SW', f('PIN', defaultIn), vLogic, L('Chân SW của Rotary Encoder xuất mức THẤP khi nhấn trục núm xoay xuống.', 'Encoder shaft push-button SW pulls LOW when pressed.'));
        break;
      case 'esp32_joystick_axis_read': {
        const pin = analogPin('PIN');
        const axis = f('AXIS', 'X');
        add3WireSensor(`joy_${axis}_${pin}`, type, `Joystick Module (${axis === 'X' ? 'VRx' : 'VRy'})`, axis === 'X' ? 'VRx' : 'VRy', pin, vLogic, L('Cấp nguồn VCC theo mức điện áp ADC của bo mạch.', 'Power Joystick VCC at MCU ADC reference voltage.'));
        break;
      }
      case 'esp32_joystick_sw_pressed':
        add3WireSensor(`joy_sw_${f('PIN', defaultIn)}`, type, 'Joystick Module (SW)', 'SW', f('PIN', defaultIn), vLogic, L('Chân nút nhấn trung tâm SW của cần gạt Joystick.', 'Center push-button SW pin on the 2-axis Joystick module.'));
        break;
      case 'esp32_led_module':
      case 'esp32_led_brightness': {
        const pin = f('PIN', type === 'esp32_led_brightness' ? defaultPwm : defaultOut);
        add3WireSensor(`ledmod_${pin}`, type, 'LED Module', 'S / IN', pin, vLogic, L('Module LED đơn đã tích hợp sẵn điện trở hạn dòng trên mạch.', 'LED module includes an onboard current-limiting resistor.'));
        break;
      }
      case 'esp32_rgb_led_module': {
        const r = f('R_PIN', defaultPwm);
        const g = f('G_PIN', defaultPwm);
        const bl = f('B_PIN', defaultPwm);
        const key = `rgb_${r}_${g}_${bl}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'Common Cathode RGB Module',
            supply: 'GND (Cathode)',
            note: L('Chân âm chung (GND / -) nối GND; 3 chân R, G, B nối vào 3 chân PWM.', 'Connect common cathode (-) to GND and R, G, B pins to PWM outputs.'),
            wires: [
              { modulePin: 'R', mcuPin: formatMcuPin(r, board), role: 'signal', color: '#DC2626' },
              { modulePin: 'G', mcuPin: formatMcuPin(g, board), role: 'signal', color: '#16A34A' },
              { modulePin: 'B', mcuPin: formatMcuPin(bl, board), role: 'signal', color: '#2563EB' },
              { modulePin: 'GND (-)', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }
      case 'esp32_sk6812_set_pixel':
      case 'esp32_sk6812_fill':
        add3WireSensor(`sk6812_${f('PIN', defaultOut)}`, type, '6812 RGB (SK6812 / NeoPixel)', 'DIN / S', f('PIN', defaultOut), '5V', L('Nối chân tín hiệu vào DIN (IN), không cắm nhầm đầu DOUT.', 'Connect MCU signal wire to DIN (Data In), not DOUT.'));
        break;
      case 'esp32_traffic_lights': {
        const r = f('R_PIN', defaultOut);
        const y = f('Y_PIN', defaultOut);
        const g = f('G_PIN', defaultOut);
        const key = `traffic_${r}_${y}_${g}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'Traffic Lights Module',
            supply: 'GND',
            note: L('Module Đèn giao thông gồm 3 LED Đỏ (R), Vàng (Y), Xanh (G) chung cực âm GND.', '3-LED Traffic Lights module shares common GND across R, Y, and G inputs.'),
            wires: [
              { modulePin: 'R (Red)', mcuPin: formatMcuPin(r, board), role: 'signal', color: '#DC2626' },
              { modulePin: 'Y (Yellow)', mcuPin: formatMcuPin(y, board), role: 'signal', color: '#D97706' },
              { modulePin: 'G (Green)', mcuPin: formatMcuPin(g, board), role: 'signal', color: '#16A34A' },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }
      case 'esp32_laser_module':
        add3WireSensor(`laser_${f('PIN', defaultOut)}`, type, 'Laser Module (650nm)', 'S', f('PIN', defaultOut), vLogic, L('Không chiếu trực tiếp tia Laser vào mắt người.', 'Never point laser beam directly into eyes.'));
        break;
      case 'esp32_ht16k33_icon':
      case 'esp32_ht16k33_clear':
        addI2cModule('ht16k33_matrix', type, 'HT16K33 8x8 Dot Matrix', '0x70', L('Ma trận LED 8x8 tích hợp chip lái HT16K33 giao tiếp I2C 4 dây.', '8x8 LED Matrix driven over 4-wire I2C at 0x70.'));
        break;
      case 'esp32_tm1650_number':
      case 'esp32_tm1650_clear':
        addI2cModule('tm1650_tube', type, 'TM1650 4-Digit Tube', 'I2C', L('Màn hình LED 7 đoạn 4 số TM1650 dùng chung chân SDA & SCL.', '4-digit 7-segment display driven over SDA & SCL pins.'));
        break;
      case 'esp32_lcd128x32_text':
      case 'esp32_lcd128x32_clear':
        addI2cModule('lcd128x32_dot', type, 'LCD_128X32_DOT Module', '0x3F', L('Màn hình tinh thể lỏng đồ họa 128x32 điểm ảnh giao tiếp I2C (ST7567S).', '128x32 graphic dot-matrix LCD module over I2C (ST7567S 0x3F).'));
        break;
      case 'esp32_active_buzzer':
      case 'esp32_active_buzzer_beep':
        add3WireSensor(`abuz_${f('PIN', defaultOut)}`, type, 'Active Buzzer Module', 'S / I/O', f('PIN', defaultOut), vLogic, L('Còi chíp chủ động tự tạo dao động âm thanh khi chân S ở mức CAO.', 'Active buzzer sounds immediately when S pin is driven HIGH.'));
        break;
      case 'esp32_amp8002b_tone':
      case 'esp32_amp8002b_stop':
        add3WireSensor(`amp8002b_${f('PIN', defaultPwm)}`, type, '8002b Audio Amplifier', 'IN / S', f('PIN', defaultPwm), '5V', L('Cấp 5V cho mạch khuếch đại loa 8002B để âm thanh to và không sụt áp.', 'Supply 5V to 8002b audio power amplifier for crisp speaker output.'));
        break;
      case 'esp32_relay_module':
        add3WireSensor(`relay_${f('PIN', defaultOut)}`, type, L('Rơ-le 1 kênh 5V', '5V single-channel relay'), 'IN / S', f('PIN', defaultOut), '5V', L('Tiếp điểm tải công suất lớn đấu nối tiếp qua cổng COM và NO (Thường mở).', 'Wire switched AC/DC load in series through COM and NO screw terminals.'), 'relay');
        break;
      case 'esp32_motor130_speed':
      case 'esp32_motor130_stop': {
        const ina = f('INA', defaultPwm);
        const inb = f('INB', defaultPwm);
        const key = `motor130_${ina}_${inb}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: '130 Motor Fan Module',
            supply: '5V',
            note: L('Module Động cơ quạt 130 tích hợp cầu H (INA/INB); cấp nguồn 5V ổn định.', '130 DC fan motor module with onboard H-bridge (INA/INB); power from 5V.'),
            wires: [
              { modulePin: 'VCC (+)', mcuPin: '5V', role: 'power', color: COLOR_VCC },
              { modulePin: 'INA', mcuPin: formatMcuPin(ina, board), role: 'signal', color: nextColor() },
              { modulePin: 'INB', mcuPin: formatMcuPin(inb, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND (-)', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }

      // --- 5 Specialized Pro Sensor Domains (Agri, Weather/Dust, Medical, Robotics, Industrial) ---
      case 'esp32_water_float_switch': {
        const pin = f('PIN', defaultIn);
        const key = `floatsw_${pin}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: L('Phao từ báo mức nước', 'Water Float Switch'),
            supply: 'PULL_UP',
            note: L('Phao từ 2 dây hoạt động như công tắc từ: 1 dây nối chân GPIO (PULL_UP), 1 dây nối GND.', '2-wire magnetic float switch: wire one lead to GPIO (PULL_UP) and the other to GND.'),
            wires: [
              { modulePin: 'WIRE 1', mcuPin: formatMcuPin(pin, board), role: 'signal', color: nextColor() },
              { modulePin: 'WIRE 2', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }
      case 'esp32_bmp180_read':
        addI2cModule('bmp180', type, 'BMP180 Barometer', '0x77', L('Cảm biến áp suất khí quyển & độ cao I2C (3.3V).', 'I2C barometric pressure & altitude sensor (3.3V).'));
        break;
      case 'esp32_bme280_read':
        addI2cModule('bme280', type, 'BME280 Temp/Hum/Press', f('ADDR', '0x76'), L('Cảm biến khí tượng 3-trong-1 nhiệt độ, độ ẩm & áp suất I2C.', '3-in-1 I2C temperature, humidity & barometric pressure sensor.'));
        break;
      case 'esp32_mq4_methane_read':
        add3WireSensor(`mq4_${analogPin('PIN')}`, type, 'MQ-4 Methane (CH4)', 'AO', analogPin('PIN'), '5V', L('Cảm biến khí Metan CH4 & khí đốt tự nhiên CNG; cấp 5V cho bộ đốt.', 'Methane CH4 & natural gas sensor; supply 5V to heater.'));
        break;
      case 'esp32_mq7_co_read':
        add3WireSensor(`mq7_${analogPin('PIN')}`, type, 'MQ-7 Carbon Monoxide (CO)', 'AO', analogPin('PIN'), '5V', L('Cảm biến khí độc CO từ khói than/động cơ; cấp 5V.', 'Carbon Monoxide CO sensor; supply 5V to VCC.'));
        break;
      case 'esp32_mq135_air_read':
        add3WireSensor(`mq135_${analogPin('PIN')}`, type, 'MQ-135 Air Quality', 'AO', analogPin('PIN'), '5V', L('Phát hiện NH3, Benzen, khói thuốc và chất lượng không khí.', 'Detects NH3, Benzene, smoke, and CO2 air pollution.'));
        break;
      case 'esp32_pms5003_read': {
        const rx = f('RX', defaultIn);
        const tx = f('TX', defaultOut);
        const key = `pms5003_${rx}_${tx}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'PMS5003 Laser PM2.5/PM10',
            supply: '5V (3.3V Logic)',
            note: L('Quạt hút laser PMS5003 dùng nguồn 5V nhưng chân TX/RX chuẩn 3.3V nối trực tiếp ESP32. Đấu chéo TX cảm biến -> RX mạch.', 'PMS5003 fan uses 5V VCC while UART pins use 3.3V logic. Connect PMS TX -> MCU RX.'),
            wires: [
              { modulePin: 'VCC (5V)', mcuPin: '5V', role: 'power', color: COLOR_VCC },
              { modulePin: 'TXD (Pin 5)', mcuPin: `${formatMcuPin(rx, board)} (RX)`, role: 'signal', color: nextColor() },
              { modulePin: 'RXD (Pin 4)', mcuPin: `${formatMcuPin(tx, board)} (TX)`, role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }
      case 'esp32_raindrop_analog':
        add3WireSensor(`rain_a_${analogPin('PIN')}`, type, 'Raindrop Sensor (Analog)', 'AO', analogPin('PIN'), vLogic, L('Đặt tấm mạch mạ niken nghiêng 15–30° ngoài trời để giọt mưa thoát nhanh, hộp LM393 để nơi khô ráo.', 'Tilt the rain board 15–30° outdoors and keep the LM393 control board dry.'));
        break;
      case 'esp32_raindrop_digital':
        add3WireSensor(`rain_d_${f('PIN', defaultIn)}`, type, 'Raindrop Sensor (DO)', 'DO', f('PIN', defaultIn), vLogic, L('Chỉnh biến trở trên mạch LM393 để đặt ngưỡng báo mưa.', 'Adjust LM393 potentiometer to set rain trigger threshold.'));
        break;
      case 'esp32_pulse_xd58c_read':
        add3WireSensor(`xd58c_${analogPin('PIN')}`, type, 'XD-58C Pulse Heart Sensor', 'S (Signal)', analogPin('PIN'), vLogic, L('Đặt nhẹ đầu ngón tay lên mặt logo trái tim LED xanh (không ấn quá mạnh làm nghẽn mạch máu).', 'Rest fingertip gently over the green LED heart logo without pressing too hard.'));
        break;
      case 'esp32_max30100_read':
        addI2cModule('max30100', type, 'MAX30100 Heart/SpO2', '0x57', L('Lưu ý trên mạch GY-MAX30100 màu xanh lá: kiểm tra trở kéo I2C lên 3.3V thay vì 1.8V.', 'Ensure GY-MAX30100 I2C pull-ups reference 3.3V.'));
        break;
      case 'esp32_fingerprint_check':
      case 'esp32_fingerprint_detected': {
        const rx = f('RX', defaultIn);
        const tx = f('TX', defaultOut);
        const key = `as608_${rx}_${tx}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'AS608 / R307 Fingerprint',
            supply: '3.3V',
            note: L('Đấu chéo UART 57600: chân TX (TD) của cảm biến vân tay nối vào RX của mạch, chân RX (RD) nối vào TX của mạch.', 'Cross-wire UART (57600 baud): sensor TX -> MCU RX, sensor RX -> MCU TX.'),
            wires: [
              { modulePin: 'VCC (3.3V)', mcuPin: '3.3V', role: 'power', color: COLOR_VCC },
              { modulePin: 'TX / TD', mcuPin: `${formatMcuPin(rx, board)} (RX)`, role: 'signal', color: nextColor() },
              { modulePin: 'RX / RD', mcuPin: `${formatMcuPin(tx, board)} (TX)`, role: 'signal', color: nextColor() },
              { modulePin: 'GND', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }
      case 'esp32_emg_muscle_read':
        add3WireSensor(`emg_${analogPin('PIN')}`, type, 'EMG Muscle Sensor', 'SIG / OUT', analogPin('PIN'), vLogic, L('Dán 2 điện cực lên bụng cơ bắp tay và 1 điện cực tham chiếu ở khuỷu xương.', 'Place 2 electrodes along the target muscle belly and 1 reference electrode on bony elbow.'));
        break;
      case 'esp32_mlx90614_read':
        addI2cModule('mlx90614', type, 'MLX90614 IR Thermometer', '0x5A', L('Đo thân nhiệt từ khoảng cách 2–5cm trước trán để đạt độ chính xác cao nhất.', 'Hold 2–5cm from forehead/target surface for accurate non-contact IR temperature.'));
        break;
      case 'esp32_mpu9250_read':
        addI2cModule('mpu9250', type, 'MPU9250 9-Axis IMU', '0x68', L('Tích hợp gia tốc, con quay hồi chuyển (0x68) và từ kế AK8963 (0x0C) trên cùng bus I2C.', 'Combines 6-axis Accel/Gyro (0x68) + 3-axis AK8963 Magnetometer (0x0C) on I2C.'));
        break;
      case 'esp32_hmc5883l_read':
        addI2cModule('hmc5883l', type, 'HMC5883L Digital Compass', '0x1E', L('Đặt la bàn GY-273 nằm ngang và tránh xa động cơ, loa, nam châm hoặc khung sắt.', 'Keep GY-273 level and away from motors, speakers, or steel frames.'));
        break;
      case 'esp32_tcs3200_read': {
        const s2 = f('S2', defaultOut);
        const s3 = f('S3', defaultOut);
        const out = f('OUT', defaultIn);
        const key = `tcs3200_${s2}_${s3}_${out}`;
        if (!map.has(key)) {
          map.set(key, {
            id: key,
            blockType: type,
            title: 'TCS3200 RGB Color Sensor',
            supply: vLogic,
            note: L('Nối thêm chân S0 lên VCC, S1 xuống GND (chế độ chia tần 20%) và OE xuống GND.', 'Tie S0 to VCC, S1 to GND (20% frequency scaling), and OE to GND.'),
            wires: [
              { modulePin: 'VCC (+S0)', mcuPin: vLogic, role: 'power', color: COLOR_VCC },
              { modulePin: 'S2', mcuPin: formatMcuPin(s2, board), role: 'signal', color: nextColor() },
              { modulePin: 'S3', mcuPin: formatMcuPin(s3, board), role: 'signal', color: nextColor() },
              { modulePin: 'OUT', mcuPin: formatMcuPin(out, board), role: 'signal', color: nextColor() },
              { modulePin: 'GND (+S1,OE)', mcuPin: 'GND', role: 'ground', color: COLOR_GND },
            ],
          });
        }
        break;
      }
      case 'esp32_acs712_ac_read':
        add3WireSensor(`acs_ac_${analogPin('PIN')}`, type, `ACS712 AC Current (${f('SENS', '185')}mV/A)`, 'OUT', analogPin('PIN'), '5V', L('Đấu tải xoay chiều nối tiếp qua 1 dây pha (L) tại cọc vít lớn của ACS712. Cẩn thận cách điện cao áp!', 'Wire ONE AC live conductor in series through ACS712 screw terminals. Observe high-voltage safety!'));
        break;
      case 'esp32_zmpt101b_read':
        add3WireSensor(`zmpt_${analogPin('PIN')}`, type, 'ZMPT101B AC 220V Sensor', 'OUT', analogPin('PIN'), vLogic, L('CẢNH BÁO AN TOÀN: Ngắt aptomat điện lưới 220V trước khi đấu dây vào cọc L/N phía sơ cấp biến áp ZMPT101B!', 'HIGH-VOLTAGE SAFETY: Disconnect AC mains power before wiring L/N into ZMPT101B primary terminals!'));
        break;
      case 'esp32_lj12a3_inductive':
        add3WireSensor(`lj12a3_${f('PIN', defaultIn)}`, type, 'LJ12A3 Inductive Metal', 'Đen (Signal)', f('PIN', defaultIn), '6–36V DC', L('Nâu = +6..36V DC, Xanh dương = GND chung, Đen = Ngõ ra (BẮT BUỘC qua opto PC817 hoặc đi-ốt/cầu phân áp về 3.3V trước khi vào GPIO!).', 'Brown = +6..36V, Blue = shared GND, Black = Signal (MUST step down via optocoupler/divider/diode to 3.3V!).'));
        break;
      case 'esp32_ljc18a3_capacitive':
        add3WireSensor(`ljc18a3_${f('PIN', defaultIn)}`, type, 'LJC18A3 Capacitive Prox', 'Đen (Signal)', f('PIN', defaultIn), '6–36V DC', L('Nâu = +6..36V DC, Xanh dương = GND chung, Đen = Ngõ ra (BẮT BUỘC qua opto PC817 hoặc cầu phân áp về 3.3V trước khi vào GPIO!).', 'Brown = +6..36V, Blue = shared GND, Black = Signal (MUST step down via optocoupler/divider to 3.3V!).'));
        break;
      default:
        break;
    }
  }

  // A raw ADC read of the soil probe uses the same physical AO wire.
  for (const module of map.values()) {
    if (module.blockType === 'esp32_soil_moisture_read') {
      const output = module.wires.find(wire => wire.role === 'signal');
      for (const [id, other] of map) {
        if (other.blockType === 'esp32_adc_read' && other.wires.some(wire =>
          wire.role === 'signal' && wire.mcuPin === output?.mcuPin)) map.delete(id);
      }
    }
  }
  return Array.from(map.values());
}
