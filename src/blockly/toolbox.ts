import { getTranslations, type Language } from '../i18n';

export interface ToolboxBlock {
  kind: 'block';
  type: string;
  fields?: Record<string, unknown>;
  inputs?: Record<string, unknown>;
  extraState?: Record<string, unknown>;
}

export interface ToolboxCategoryDef {
  kind: 'category';
  /** Stable id, independent of language: picks the icon and the palette filter group. */
  toolboxitemid: string;
  name: string;
  categorystyle: string;
  contents?: ToolboxBlock[];
  custom?: string;
}

export interface StemToolbox {
  kind: 'categoryToolbox';
  contents: (ToolboxCategoryDef | { kind: 'sep' })[];
}

export type PaletteFilter = 'all' | 'core' | 'parts';

const CORE_CATEGORIES = new Set([
  'lifecycle',
  'gpio',
  'timing',
  'serial',
  'logic',
  'loops',
  'math',
  'text',
  'variables',
  'functions',
]);

/** Narrow the palette to programming basics or to hardware parts, keeping the category order. */
export function filterToolbox(toolbox: StemToolbox, filter: PaletteFilter): StemToolbox {
  if (filter === 'all') return toolbox;
  const contents = toolbox.contents.filter(
    (item) => item.kind === 'category' && CORE_CATEGORIES.has(item.toolboxitemid) === (filter === 'core'),
  );
  return { ...toolbox, contents };
}

export function getStemToolbox(lang: Language): StemToolbox {
  const tr = getTranslations(lang);
  const tb = tr.toolbox;

  return {
    kind: 'categoryToolbox',
    contents: [
      {
        kind: 'category',
        toolboxitemid: 'lifecycle',
        name: tb.lifecycle,
        categorystyle: 'lifecycle_category',
        contents: [
          { kind: 'block', type: 'esp32_on_start' },
          { kind: 'block', type: 'esp32_forever' },
        ],
      },
      // =====================================================================
      // 1. Cảm biến Môi trường & Khí (8 modules)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'kit_env',
        name: tb.kit1EnvGas,
        categorystyle: 'kit_env_category',
        contents: [
          { kind: 'block', type: 'esp32_dht_read' },
          { kind: 'block', type: 'esp32_ds18b20_read' },
          { kind: 'block', type: 'esp32_ntc_read' },
          { kind: 'block', type: 'esp32_mq2_gas_read' },
          { kind: 'block', type: 'esp32_mq3_alcohol_read' },
          { kind: 'block', type: 'esp32_steam_read' },
          { kind: 'block', type: 'esp32_flame_detected' },
          { kind: 'block', type: 'esp32_flame_analog_read' },
          { kind: 'block', type: 'esp32_ldr_read' },
          { kind: 'block', type: 'esp32_ldr_digital_read' },
        ],
      },
      // =====================================================================
      // 2. Cảm biến Chuyển động, Khoảng cách & Lực (9 modules)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'kit_motion',
        name: tb.kit2MotionDistForce,
        categorystyle: 'kit_motion_category',
        contents: [
          { kind: 'block', type: 'esp32_pir_motion' },
          { kind: 'block', type: 'esp32_ultrasonic_read' },
          { kind: 'block', type: 'esp32_obstacle_avoidance' },
          { kind: 'block', type: 'esp32_line_tracking' },
          { kind: 'block', type: 'esp32_photo_interrupter' },
          { kind: 'block', type: 'esp32_adxl345_read' },
          { kind: 'block', type: 'esp32_tilt_sensor' },
          { kind: 'block', type: 'esp32_collision_sensor' },
          { kind: 'block', type: 'esp32_fsr_read' },
        ],
      },
      // =====================================================================
      // 3. Cảm biến Từ trường, Âm thanh & Nhận dạng (6 modules)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'kit_mag',
        name: tb.kit3MagSoundId,
        categorystyle: 'kit_mag_category',
        contents: [
          { kind: 'block', type: 'esp32_hall_sensor' },
          { kind: 'block', type: 'esp32_reed_switch' },
          { kind: 'block', type: 'esp32_sound_read' },
          { kind: 'block', type: 'esp32_rfid_card_present' },
          { kind: 'block', type: 'esp32_rfid_read_uid' },
          { kind: 'block', type: 'esp32_ir_recv_active' },
          { kind: 'block', type: 'esp32_ir_recv_code' },
          {
            kind: 'block',
            type: 'esp32_ds1307_set',
            inputs: {
              YEAR: { shadow: { type: 'math_number', fields: { NUM: 2026 } } },
              MONTH: { shadow: { type: 'math_number', fields: { NUM: 12 } } },
              DAY: { shadow: { type: 'math_number', fields: { NUM: 29 } } },
              HOUR: { shadow: { type: 'math_number', fields: { NUM: 16 } } },
              MIN: { shadow: { type: 'math_number', fields: { NUM: 30 } } },
              SEC: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_ds1307_read' },
        ],
      },
      // =====================================================================
      // 4. Module Giao tiếp & Nhập liệu (Input) (6 modules)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'kit_input',
        name: tb.kit4InputComm,
        categorystyle: 'kit_input_category',
        contents: [
          { kind: 'block', type: 'esp32_button_pressed' },
          { kind: 'block', type: 'esp32_ad_button_5ch' },
          { kind: 'block', type: 'esp32_ad_button_is_pressed' },
          { kind: 'block', type: 'esp32_touch_sensor' },
          { kind: 'block', type: 'esp32_potentiometer_read' },
          { kind: 'block', type: 'esp32_encoder_read' },
          { kind: 'block', type: 'esp32_encoder_sw_pressed' },
          { kind: 'block', type: 'esp32_joystick_axis_read' },
          { kind: 'block', type: 'esp32_joystick_sw_pressed' },
        ],
      },
      // =====================================================================
      // 5. Module Hiển thị, Ánh sáng & Âm thanh (Output) (10 modules)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'kit_output',
        name: tb.kit5OutputDisplayAudio,
        categorystyle: 'kit_output_category',
        contents: [
          { kind: 'block', type: 'esp32_led_module' },
          {
            kind: 'block',
            type: 'esp32_led_brightness',
            inputs: {
              BRIGHTNESS: { shadow: { type: 'math_number', fields: { NUM: 80 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_rgb_led_module',
            inputs: {
              R: { shadow: { type: 'math_number', fields: { NUM: 255 } } },
              G: { shadow: { type: 'math_number', fields: { NUM: 64 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_sk6812_set_pixel',
            inputs: {
              COUNT: { shadow: { type: 'math_number', fields: { NUM: 4 } } },
              INDEX: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              R: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              G: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 150 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_sk6812_fill',
            inputs: {
              COUNT: { shadow: { type: 'math_number', fields: { NUM: 4 } } },
              R: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              G: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 150 } } },
            },
          },
          { kind: 'block', type: 'esp32_traffic_lights' },
          { kind: 'block', type: 'esp32_laser_module' },
          { kind: 'block', type: 'esp32_ht16k33_icon' },
          { kind: 'block', type: 'esp32_ht16k33_clear' },
          {
            kind: 'block',
            type: 'esp32_tm1650_number',
            inputs: {
              NUM: { shadow: { type: 'math_number', fields: { NUM: 1234 } } },
            },
          },
          { kind: 'block', type: 'esp32_tm1650_clear' },
          {
            kind: 'block',
            type: 'esp32_lcd1602_lines',
            inputs: {
              LINE1: { shadow: { type: 'text', fields: { TEXT: 'LCD 1602 I2C' } } },
              LINE2: { shadow: { type: 'text', fields: { TEXT: 'software.smlab' } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_lcd2004_lines',
            inputs: {
              LINE1: { shadow: { type: 'text', fields: { TEXT: '=== LCD 2004 I2C ===' } } },
              LINE2: { shadow: { type: 'text', fields: { TEXT: 'Nhiet do: 26.5 C' } } },
              LINE3: { shadow: { type: 'text', fields: { TEXT: 'Do am:    65.0 %' } } },
              LINE4: { shadow: { type: 'text', fields: { TEXT: 'software.smlab' } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_lcd128x32_text',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'SMLAB 128x32' } } },
              X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_lcd128x32_clear' },
          { kind: 'block', type: 'esp32_active_buzzer' },
          {
            kind: 'block',
            type: 'esp32_active_buzzer_beep',
            inputs: {
              MS: { shadow: { type: 'math_number', fields: { NUM: 200 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_amp8002b_tone',
            inputs: {
              FREQ: { shadow: { type: 'math_number', fields: { NUM: 523 } } },
              MS: { shadow: { type: 'math_number', fields: { NUM: 300 } } },
            },
          },
          { kind: 'block', type: 'esp32_amp8002b_stop' },
        ],
      },
      // =====================================================================
      // 6. Module Chấp hành & Đóng ngắt (3 modules)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'kit_actuator',
        name: tb.kit6Actuators,
        categorystyle: 'kit_actuator_category',
        contents: [
          { kind: 'block', type: 'esp32_relay_module' },
          {
            kind: 'block',
            type: 'esp32_servo_angle',
            inputs: {
              ANGLE: { shadow: { type: 'math_number', fields: { NUM: 90 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_motor130_speed',
            inputs: {
              SPEED: { shadow: { type: 'math_number', fields: { NUM: 80 } } },
            },
          },
          { kind: 'block', type: 'esp32_motor130_stop' },
        ],
      },
      { kind: 'sep' },
      // =====================================================================
      // Dedicated OLED & LCD 1602 / 2004 I2C Displays (placed prominently above specialized sensors)
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'oled',
        name: tb.oled,
        categorystyle: 'oled_category',
        contents: [
          { kind: 'block', type: 'esp32_oled_init' },
          { kind: 'block', type: 'esp32_spi_display_text', inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: 'SMLab' } } } } },
          {
            kind: 'block',
            type: 'esp32_oled_text',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'software.smlab' } } },
              X: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              Y: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_oled_shape',
            inputs: {
              X1: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              Y1: { shadow: { type: 'math_number', fields: { NUM: 16 } } },
              X2: { shadow: { type: 'math_number', fields: { NUM: 120 } } },
              Y2: { shadow: { type: 'math_number', fields: { NUM: 20 } } },
            },
          },
          { kind: 'block', type: 'esp32_oled_clear' },
          { kind: 'block', type: 'esp32_oled_invert' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'lcd',
        name: tb.lcd,
        categorystyle: 'lcd_category',
        contents: [
          { kind: 'block', type: 'esp32_lcd1602_init' },
          {
            kind: 'block',
            type: 'esp32_lcd1602_lines',
            inputs: {
              LINE1: { shadow: { type: 'text', fields: { TEXT: 'Xin chao SMLAB!' } } },
              LINE2: { shadow: { type: 'text', fields: { TEXT: 'LCD 1602 I2C' } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_lcd1602_print',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'ESP32' } } },
              COL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_lcd1602_backlight' },
          { kind: 'block', type: 'esp32_lcd1602_clear' },
          { kind: 'block', type: 'esp32_lcd2004_init' },
          {
            kind: 'block',
            type: 'esp32_lcd2004_lines',
            inputs: {
              LINE1: { shadow: { type: 'text', fields: { TEXT: '=== SMLAB SYSTEM ===' } } },
              LINE2: { shadow: { type: 'text', fields: { TEXT: 'Nhiet do: 26.5 C' } } },
              LINE3: { shadow: { type: 'text', fields: { TEXT: 'Do am:    65.0 %' } } },
              LINE4: { shadow: { type: 'text', fields: { TEXT: 'Trang thai: OK' } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_lcd2004_print',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: '20x4 I2C' } } },
              COL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_lcd2004_backlight' },
          { kind: 'block', type: 'esp32_lcd2004_clear' },
          { kind: 'block', type: 'esp32_lcd_scroll' },
          { kind: 'block', type: 'esp32_lcd_cursor' },
          { kind: 'block', type: 'esp32_lcd_init' },
          {
            kind: 'block',
            type: 'esp32_lcd_print',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: 'Xin chao!' } } },
              ROW: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              COL: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'esp32_lcd_clear' },
          { kind: 'block', type: 'esp32_lcd_backlight' },
        ],
      },
      { kind: 'sep' },
      // =====================================================================
      // 5 Specialized Pro Sensor Categories
      // =====================================================================
      {
        kind: 'category',
        toolboxitemid: 'adv_agri',
        name: tb.adv1AgriHydro,
        categorystyle: 'adv_agri_category',
        contents: [
          { kind: 'block', type: 'esp32_soil_moisture_read' },
          { kind: 'block', type: 'esp32_water_level_read' },
          { kind: 'block', type: 'esp32_water_float_switch' },
          { kind: 'block', type: 'esp32_ph_read' },
          { kind: 'block', type: 'esp32_tds_read' },
          { kind: 'block', type: 'esp32_turbidity_read' },
          { kind: 'block', type: 'esp32_water_flow_read' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'adv_weather',
        name: tb.adv2WeatherAir,
        categorystyle: 'adv_weather_category',
        contents: [
          { kind: 'block', type: 'esp32_bmp180_read' },
          { kind: 'block', type: 'esp32_bmp280_read' },
          { kind: 'block', type: 'esp32_bme280_read' },
          { kind: 'block', type: 'esp32_aht20_read' },
          { kind: 'block', type: 'esp32_sht3x_read' },
          { kind: 'block', type: 'esp32_mq4_methane_read' },
          { kind: 'block', type: 'esp32_mq7_co_read' },
          { kind: 'block', type: 'esp32_mq135_air_read' },
          { kind: 'block', type: 'esp32_gas_sensor_read' },
          { kind: 'block', type: 'esp32_ccs811_read' },
          { kind: 'block', type: 'esp32_dust_pm25_read' },
          { kind: 'block', type: 'esp32_pms5003_read' },
          { kind: 'block', type: 'esp32_uv_read' },
          { kind: 'block', type: 'esp32_bh1750_read' },
          { kind: 'block', type: 'esp32_raindrop_analog' },
          { kind: 'block', type: 'esp32_raindrop_digital' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'adv_med',
        name: tb.adv3MedBio,
        categorystyle: 'adv_med_category',
        contents: [
          { kind: 'block', type: 'esp32_pulse_xd58c_read' },
          { kind: 'block', type: 'esp32_max30100_read' },
          { kind: 'block', type: 'esp32_max30102_read' },
          { kind: 'block', type: 'esp32_fingerprint_detected' },
          { kind: 'block', type: 'esp32_fingerprint_check' },
          { kind: 'block', type: 'esp32_emg_muscle_read' },
          { kind: 'block', type: 'esp32_mlx90614_read' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'adv_robot',
        name: tb.adv4RobotNav,
        categorystyle: 'adv_robot_category',
        contents: [
          { kind: 'block', type: 'esp32_mpu6050_read' },
          { kind: 'block', type: 'esp32_mpu9250_read' },
          { kind: 'block', type: 'esp32_hmc5883l_read' },
          { kind: 'block', type: 'esp32_qmc5883_read' },
          { kind: 'block', type: 'esp32_gps_read' },
          { kind: 'block', type: 'esp32_vl53l0x_read' },
          { kind: 'block', type: 'esp32_sharp_ir_read' },
          { kind: 'block', type: 'esp32_hx711_read' },
          { kind: 'block', type: 'esp32_tcs3200_read' },
          { kind: 'block', type: 'esp32_tcs34725_read' },
          { kind: 'block', type: 'esp32_apds9960_prox' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'adv_ind',
        name: tb.adv5IndPower,
        categorystyle: 'adv_ind_category',
        contents: [
          { kind: 'block', type: 'esp32_acs712_read' },
          { kind: 'block', type: 'esp32_acs712_ac_read' },
          { kind: 'block', type: 'esp32_ina219_read' },
          { kind: 'block', type: 'esp32_zmpt101b_read' },
          { kind: 'block', type: 'esp32_voltage_read' },
          { kind: 'block', type: 'esp32_lj12a3_inductive' },
          { kind: 'block', type: 'esp32_ljc18a3_capacitive' },
          { kind: 'block', type: 'esp32_radar_motion' },
          { kind: 'block', type: 'esp32_pir_motion' },
          { kind: 'block', type: 'esp32_vibration_sensor' },
          { kind: 'block', type: 'esp32_lm35_read' },
          { kind: 'block', type: 'esp32_max6675_read' },
        ],
      },
      { kind: 'sep' },
      {
        kind: 'category',
        toolboxitemid: 'gpio',
        name: tb.gpio,
        categorystyle: 'gpio_category',
        contents: [
          { kind: 'block', type: 'esp32_builtin_led' },
          { kind: 'block', type: 'esp32_digital_write' },
          { kind: 'block', type: 'esp32_digital_read' },
          {
            kind: 'block',
            type: 'esp32_pwm_write',
            inputs: {
              DUTY: { shadow: { type: 'math_number', fields: { NUM: 50 } } },
            },
          },
          { kind: 'block', type: 'esp32_adc_read' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'timing',
        name: tb.timing,
        categorystyle: 'timing_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_sleep_s',
            inputs: {
              SEC: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_sleep_ms',
            inputs: {
              MS: { shadow: { type: 'math_number', fields: { NUM: 500 } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'serial',
        name: tb.serial,
        categorystyle: 'serial_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_serial_print',
            inputs: {
              TEXT: { shadow: { type: 'text', fields: { TEXT: tb.defaultPrintText } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'wifi',
        name: tb.wifi,
        categorystyle: 'wifi_category',
        contents: [
          {
            kind: 'block',
            type: 'esp32_wifi_start_ap',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: 'SMLAB-ESP32' } } },
              PASS: { shadow: { type: 'text', fields: { TEXT: '12345678' } } },
            },
          },
          {
            kind: 'block',
            type: 'esp32_wifi_connect',
            inputs: {
              SSID: { shadow: { type: 'text', fields: { TEXT: tb.defaultWifiSsid } } },
              PASS: { shadow: { type: 'text', fields: { TEXT: tb.defaultWifiPass } } },
            },
          },
          { kind: 'block', type: 'esp32_wifi_is_connected' },
          { kind: 'block', type: 'esp32_wifi_ip' },
        ],
      },
      { kind: 'sep' },
      {
        kind: 'category',
        toolboxitemid: 'logic',
        name: tb.logic,
        categorystyle: 'logic_category',
        contents: [
          { kind: 'block', type: 'controls_if' },
          { kind: 'block', type: 'controls_if', extraState: { hasElse: true } },
          {
            kind: 'block',
            type: 'logic_compare',
            inputs: {
              A: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 0 } } },
            },
          },
          { kind: 'block', type: 'logic_operation' },
          { kind: 'block', type: 'logic_negate' },
          { kind: 'block', type: 'logic_boolean' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'loops',
        name: tb.loops,
        categorystyle: 'loops_category',
        contents: [
          {
            kind: 'block',
            type: 'controls_repeat_ext',
            inputs: {
              TIMES: { shadow: { type: 'math_number', fields: { NUM: 5 } } },
            },
          },
          { kind: 'block', type: 'controls_whileUntil' },
          {
            kind: 'block',
            type: 'controls_for',
            inputs: {
              FROM: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
              TO: { shadow: { type: 'math_number', fields: { NUM: 10 } } },
              BY: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            },
          },
          { kind: 'block', type: 'controls_flow_statements' },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'math',
        name: tb.math,
        categorystyle: 'math_category',
        contents: [
          { kind: 'block', type: 'math_number', fields: { NUM: 0 } },
          {
            kind: 'block',
            type: 'math_arithmetic',
            inputs: {
              A: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
              B: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
            },
          },
          { kind: 'block', type: 'math_round', inputs: { NUM: { shadow: { type: 'math_number', fields: { NUM: 3.7 } } } } },
          {
            kind: 'block',
            type: 'math_random_int',
            inputs: {
              FROM: { shadow: { type: 'math_number', fields: { NUM: 1 } } },
              TO: { shadow: { type: 'math_number', fields: { NUM: 100 } } },
            },
          },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'text',
        name: tb.text,
        categorystyle: 'text_category',
        contents: [
          { kind: 'block', type: 'text' },
          {
            kind: 'block',
            type: 'text_join',
            inputs: {
              ADD0: { shadow: { type: 'text', fields: { TEXT: 'smlab ' } } },
              ADD1: { shadow: { type: 'text', fields: { TEXT: '2026' } } },
            },
          },
          { kind: 'block', type: 'text_length', inputs: { VALUE: { shadow: { type: 'text', fields: { TEXT: 'smlab' } } } } },
        ],
      },
      {
        kind: 'category',
        toolboxitemid: 'variables',
        name: tb.variables,
        categorystyle: 'variables_category',
        custom: 'VARIABLE',
      },
      {
        kind: 'category',
        toolboxitemid: 'functions',
        name: tb.functions,
        categorystyle: 'functions_category',
        custom: 'PROCEDURE',
      },
    ],
  };
}
