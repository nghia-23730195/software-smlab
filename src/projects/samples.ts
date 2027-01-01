import { availablePin } from './samplePins';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import { ADVANCED_MODULE_SAMPLES } from './samplesAdvanced';
import { KIT42_MODULE_SAMPLES } from './samplesKit42';

export type SampleCategoryId =
  | 'all'
  | 'iot_core'
  | 'kit_env'
  | 'kit_motion'
  | 'kit_mag'
  | 'kit_input'
  | 'kit_output'
  | 'kit_actuator'
  | 'displays'
  | 'adv_agri'
  | 'adv_weather'
  | 'adv_med'
  | 'adv_robot'
  | 'adv_ind';

export interface SampleCategoryDef {
  id: SampleCategoryId;
  label: Record<Language, string>;
}

export const SAMPLE_CATEGORIES: SampleCategoryDef[] = [
  { id: 'all', label: { vi: 'Tất cả module', en: 'All Modules' } },
  { id: 'kit_env', label: { vi: '1. Môi trường & Khí', en: '1. Environment & Gas' } },
  { id: 'kit_motion', label: { vi: '2. Chuyển động, K.Cách & Lực', en: '2. Motion, Distance & Force' } },
  { id: 'kit_mag', label: { vi: '3. Từ trường, Âm thanh & ID', en: '3. Magnetic, Sound & ID' } },
  { id: 'kit_input', label: { vi: '4. Giao tiếp & Nhập liệu', en: '4. Input & Controls' } },
  { id: 'kit_output', label: { vi: '5. Hiển thị, Đèn & Âm thanh', en: '5. Display, Light & Audio' } },
  { id: 'kit_actuator', label: { vi: '6. Chấp hành & Đóng ngắt', en: '6. Actuators & Switching' } },
  { id: 'displays', label: { vi: 'OLED, TFT SPI & LCD I2C', en: 'OLED, TFT SPI & LCD I2C' } },
  { id: 'adv_agri', label: { vi: 'Nông nghiệp & Thủy canh', en: 'Agri & Hydroponics' } },
  { id: 'adv_weather', label: { vi: 'Thời tiết, Khí & Bụi nâng cao', en: 'Weather, Air & Dust Pro' } },
  { id: 'adv_med', label: { vi: 'Y tế & Sinh trắc học', en: 'Medical & Biometrics' } },
  { id: 'adv_robot', label: { vi: 'Robot, Định vị & Đo lường', en: 'Robotics, Nav & Precision' } },
  { id: 'adv_ind', label: { vi: 'Công nghiệp & Điện năng', en: 'Industrial & AC/DC Power' } },
  { id: 'iot_core', label: { vi: 'Cơ bản & Wi-Fi / Hotspot', en: 'Core GPIO & Wi-Fi IoT' } },
];

export interface SampleProject {
  id: string;
  category?: Exclude<SampleCategoryId, 'all'>;
  moduleBadge?: string;
  title: Record<Language, string>;
  level: 'basic' | 'intermediate' | 'iot';
  description: Record<Language, string>;
  wiringNote: Record<Language, string>;
  buildWorkspaceState: (board: BoardConfig) => Record<string, unknown>;
}

const CORE_SAMPLE_PROJECTS: SampleProject[] = [
  {
    id: 'blink-led',
    category: 'iot_core',
    moduleBadge: 'Built-in LED',
    title: {
      vi: '1. Nhấp nháy LED trên mạch (Blink)',
      en: '1. Blink Built-in LED',
    },
    level: 'basic',
    description: {
      vi: 'Bật và tắt đèn LED tích hợp sẵn trên ESP32 mỗi 0.5 giây, đồng thời in trạng thái ra Serial Monitor.',
      en: 'Toggle the built-in LED on your ESP32 every 0.5 seconds while printing status to the Serial Monitor.',
    },
    wiringNote: {
      vi: 'Không cần nối dây ngoài — dùng LED tích hợp sẵn trên bo mạch.',
      en: 'No external wiring required — uses the onboard LED.',
    },
    buildWorkspaceState: () => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            x: 36,
            y: 36,
            inputs: {
              DO: {
                block: {
                  type: 'esp32_serial_print',
                  inputs: {
                    TEXT: { shadow: { type: 'text', fields: { TEXT: 'Blink LED start!' } } },
                  },
                  next: {
                    block: {
                      type: 'esp32_forever',
                      inputs: {
                        DO: {
                          block: {
                            type: 'esp32_builtin_led',
                            fields: { STATE: 'ON' },
                            next: {
                              block: {
                                type: 'esp32_serial_print',
                                inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'LED ON' } } } },
                                next: {
                                  block: {
                                    type: 'esp32_sleep_ms',
                                    inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
                                    next: {
                                      block: {
                                        type: 'esp32_builtin_led',
                                        fields: { STATE: 'OFF' },
                                        next: {
                                          block: {
                                            type: 'esp32_serial_print',
                                            inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'LED OFF' } } } },
                                            next: {
                                              block: {
                                                type: 'esp32_sleep_ms',
                                                inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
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
                  },
                },
              },
            },
          },
        ],
      },
    }),
  },
  {
    id: 'button-led',
    category: 'kit_input',
    moduleBadge: 'Button Module',
    title: {
      vi: '2. Nút nhấn điều khiển LED',
      en: '2. Push Button LED Control',
    },
    level: 'basic',
    description: {
      vi: 'Nhấn giữ nút BOOT (hoặc nút nhấn ngoài nối GND) để bật đèn LED tích hợp trên ESP32.',
      en: 'Hold the BOOT button (or an external button wired to GND) to turn on the onboard LED.',
    },
    wiringNote: {
      vi: 'Dùng nút BOOT có sẵn trên mạch hoặc nối nút nhấn giữa chân GPIO và GND.',
      en: 'Uses the onboard BOOT button or an external button wired between GPIO and GND.',
    },
    buildWorkspaceState: (board) => {
      const btnPin = board.digitalInputPins[0]?.value ?? '0';
      return {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'esp32_on_start',
              x: 36,
              y: 36,
              inputs: {
                DO: {
                  block: {
                    type: 'esp32_forever',
                    inputs: {
                      DO: {
                        block: {
                          type: 'controls_if',
                          extraState: { hasElse: true },
                          inputs: {
                            IF0: {
                              block: {
                                type: 'esp32_button_pressed',
                                fields: { PIN: btnPin },
                              },
                            },
                            DO0: {
                              block: {
                                type: 'esp32_builtin_led',
                                fields: { STATE: 'ON' },
                              },
                            },
                            ELSE: {
                              block: {
                                type: 'esp32_builtin_led',
                                fields: { STATE: 'OFF' },
                              },
                            },
                          },
                          next: {
                            block: {
                              type: 'esp32_sleep_ms',
                              inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 50 } } } },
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
    },
  },
  {
    id: 'servo-sweep',
    category: 'kit_actuator',
    moduleBadge: 'Servo (9G SG90)',
    title: {
      vi: '3. Điều khiển động cơ Servo SG90',
      en: '3. SG90 Servo Motor Sweep',
    },
    level: 'basic',
    description: {
      vi: 'Xoay cánh tay Servo lần lượt qua các góc 0° → 90° → 180° lặp lại liên tục.',
      en: 'Sweep a servo motor smoothly across 0° → 90° → 180° continuously.',
    },
    wiringNote: {
      vi: 'Nối dây tín hiệu Servo (cam/vàng) vào chân PWM đầu tiên của mạch, nguồn 5V & GND.',
      en: 'Connect the Servo signal wire (orange/yellow) to the selected PWM pin, plus 5V & GND.',
    },
    buildWorkspaceState: (board) => {
      const pwmPin = board.pwmPins[1]?.value ?? board.pwmPins[0]?.value ?? '4';
      return {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'esp32_on_start',
              x: 36,
              y: 36,
              inputs: {
                DO: {
                  block: {
                    type: 'esp32_forever',
                    inputs: {
                      DO: {
                        block: {
                          type: 'esp32_servo_angle',
                          fields: { PIN: pwmPin },
                          inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 0 } } } },
                          next: {
                            block: {
                              type: 'esp32_sleep_s',
                              inputs: { SEC: { shadow: { type: 'math_number', fields: { NUM: 1 } } } },
                              next: {
                                block: {
                                  type: 'esp32_servo_angle',
                                  fields: { PIN: pwmPin },
                                  inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } } },
                                  next: {
                                    block: {
                                      type: 'esp32_sleep_s',
                                      inputs: { SEC: { shadow: { type: 'math_number', fields: { NUM: 1 } } } },
                                      next: {
                                        block: {
                                          type: 'esp32_servo_angle',
                                          fields: { PIN: pwmPin },
                                          inputs: { ANGLE: { shadow: { type: 'math_number', fields: { NUM: 180 } } } },
                                          next: {
                                            block: {
                                              type: 'esp32_sleep_s',
                                              inputs: { SEC: { shadow: { type: 'math_number', fields: { NUM: 1 } } } },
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
                },
              },
            },
          ],
        },
      };
    },
  },
  {
    id: 'adc-sensor',
    category: 'kit_input',
    moduleBadge: 'Analog ADC / Pot',
    title: {
      vi: '4. Đọc biến trở / cảm biến Analog (ADC)',
      en: '4. Analog Sensor / Potentiometer (ADC)',
    },
    level: 'intermediate',
    description: {
      vi: 'Đọc giá trị phần trăm (0–100%) từ biến trở hoặc quang trở và hiển thị lên Serial Monitor.',
      en: 'Read percentage values (0–100%) from a potentiometer or light sensor and stream to Serial Monitor.',
    },
    wiringNote: {
      vi: 'Nối chân tín hiệu cảm biến Analog vào chân ADC1 của ESP32 (tối đa 3.3V).',
      en: 'Connect the analog sensor output to an ESP32 ADC1 pin (max 3.3V).',
    },
    buildWorkspaceState: (board) => {
      const adcPin = board.adcPins[0]?.value ?? '32';
      return {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'esp32_on_start',
              x: 36,
              y: 36,
              inputs: {
                DO: {
                  block: {
                    type: 'esp32_forever',
                    inputs: {
                      DO: {
                        block: {
                          type: 'esp32_serial_print',
                          inputs: {
                            TEXT: {
                              block: {
                                type: 'esp32_adc_read',
                                fields: { PIN: adcPin, MODE: 'PERCENT' },
                              },
                            },
                          },
                          next: {
                            block: {
                              type: 'esp32_sleep_ms',
                              inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 300 } } } },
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
    },
  },
  {
    id: 'ultrasonic-hcsr04',
    category: 'kit_motion',
    moduleBadge: 'SR01 / HC-SR04',
    title: {
      vi: '5. Đo khoảng cách siêu âm HC-SR04',
      en: '5. HC-SR04 Ultrasonic Distance',
    },
    level: 'intermediate',
    description: {
      vi: 'Đo khoảng cách vật cản (cm) bằng cảm biến HC-SR04 và in liên tục lên Serial Monitor.',
      en: 'Measure obstacle distance in centimeters with an HC-SR04 sensor and log to Serial Monitor.',
    },
    wiringNote: {
      vi: 'Nối chân Trig & Echo tương ứng theo 2 chân GPIO đã chọn trên khối lệnh.',
      en: 'Wire Trig and Echo pins to match the GPIO pins selected on the block.',
    },
    buildWorkspaceState: (board) => {
      const trig = board.digitalOutputPins[1]?.value ?? '4';
      const echo = availablePin(board.digitalInputPins, 2, [trig]);
      return {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'esp32_on_start',
              x: 36,
              y: 36,
              inputs: {
                DO: {
                  block: {
                    type: 'esp32_forever',
                    inputs: {
                      DO: {
                        block: {
                          type: 'esp32_serial_print',
                          inputs: {
                            TEXT: {
                              block: {
                                type: 'esp32_ultrasonic_read',
                                fields: { TRIG: trig, ECHO: echo },
                              },
                            },
                          },
                          next: {
                            block: {
                              type: 'esp32_sleep_ms',
                              inputs: { MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } } },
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
    },
  },
  {
    id: 'wifi-connect',
    category: 'iot_core',
    moduleBadge: 'Wi-Fi 2.4GHz STA',
    title: {
      vi: '6. Kết nối Wi-Fi & In địa chỉ IP',
      en: '6. Connect Wi-Fi & Print IP Address',
    },
    level: 'iot',
    description: {
      vi: 'Kết nối ESP32 vào mạng Wi-Fi 2.4GHz, kiểm tra trạng thái và hiển thị địa chỉ IP nhận được.',
      en: 'Connect ESP32 to a 2.4GHz Wi-Fi network, verify connection status, and print its assigned IP.',
    },
    wiringNote: {
      vi: 'Lưu ý: ESP32 chỉ hỗ trợ băng tần Wi-Fi 2.4GHz. Hãy đổi Tên Wi-Fi và Mật khẩu trước khi nạp.',
      en: 'Note: ESP32 only supports 2.4GHz Wi-Fi. Update your SSID and Password before uploading.',
    },
    buildWorkspaceState: () => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            x: 36,
            y: 36,
            inputs: {
              DO: {
                block: {
                  type: 'esp32_wifi_connect',
                  inputs: {
                    SSID: { shadow: { type: 'text', fields: { TEXT: 'WiFi_2.4G' } } },
                    PASS: { shadow: { type: 'text', fields: { TEXT: '12345678' } } },
                  },
                  next: {
                    block: {
                      type: 'controls_if',
                      inputs: {
                        IF0: { block: { type: 'esp32_wifi_is_connected' } },
                        DO0: {
                          block: {
                            type: 'esp32_serial_print',
                            inputs: {
                              TEXT: { block: { type: 'esp32_wifi_ip' } },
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
    }),
  },
  {
    id: 'oled-lcd-display',
    category: 'displays',
    moduleBadge: 'OLED SSD1306 + LCD I2C',
    title: {
      vi: '7. Hiển thị màn hình OLED & LCD I2C',
      en: '7. OLED SSD1306 & I2C LCD Display',
    },
    level: 'intermediate',
    description: {
      vi: 'Khởi tạo màn hình OLED 128x64 (0x3C) và LCD 16x2 (0x27) qua I2C, in tiêu đề và vẽ khung đồ họa.',
      en: 'Initialize an I2C 128x64 OLED (0x3C) and 16x2 LCD (0x27), print text, and draw a graphic frame.',
    },
    wiringNote: {
      vi: 'Nối chân SDA và SCL của màn hình OLED/LCD vào chân I2C mặc định của bo mạch (xem dưới thanh trạng thái).',
      en: 'Connect OLED/LCD SDA and SCL pins to the board default I2C pins (shown in the bottom status bar).',
    },
    buildWorkspaceState: () => ({
      blocks: {
        languageVersion: 0,
        blocks: [
          {
            type: 'esp32_on_start',
            x: 36,
            y: 36,
            inputs: {
              DO: {
                block: {
                  type: 'esp32_oled_init',
                  fields: { SIZE: '128x64', ADDR: '0x3C' },
                  next: {
                    block: {
                      type: 'esp32_oled_text',
                      inputs: {
                        TEXT: { shadow: { type: 'text', fields: { TEXT: 'software.smlab' } } },
                        X: { shadow: { type: 'math_number', fields: { NUM: 8 } } },
                        Y: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
                      },
                      next: {
                        block: {
                          type: 'esp32_oled_shape',
                          fields: { SHAPE: 'RECT' },
                          inputs: {
                            X1: { shadow: { type: 'math_number', fields: { NUM: 2 } } },
                            Y1: { shadow: { type: 'math_number', fields: { NUM: 2 } } },
                            X2: { shadow: { type: 'math_number', fields: { NUM: 124 } } },
                            Y2: { shadow: { type: 'math_number', fields: { NUM: 26 } } },
                          },
                          next: {
                            block: {
                              type: 'esp32_lcd_init',
                              fields: { SIZE: '16x2', ADDR: '0x27' },
                              next: {
                                block: {
                                  type: 'esp32_lcd_print',
                                  inputs: {
                                    TEXT: { shadow: { type: 'text', fields: { TEXT: 'software.smlab' } } },
                                    ROW: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
                                    COL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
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
    }),
  },
];

export const SAMPLE_PROJECTS: SampleProject[] = [
  ...CORE_SAMPLE_PROJECTS,
  ...KIT42_MODULE_SAMPLES,
  ...ADVANCED_MODULE_SAMPLES,
];
