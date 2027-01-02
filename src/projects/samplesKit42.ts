import { pirProgram } from '../docs/pirProgram';
import { block, str, toWorkspaceState } from '../docs/program';
import { availablePin } from './samplePins';
import type { SampleProject } from './samples';
import {
  blk,
  cmp,
  ifThenElse,
  labelVal,
  num,
  printLabeled,
  printText,
  programLoop,
  txt,
  waitMs,
  waitSec,
} from './sampleHelpers';

export const KIT42_MODULE_SAMPLES: SampleProject[] = [
  // =========================================================================
  // 1. Cảm biến Môi trường & Khí (8 modules)
  // =========================================================================
  {
    id: 'mod-dht11',
    category: 'kit_env',
    moduleBadge: 'DHT11 / XHT11',
    level: 'basic',
    title: {
      vi: 'DHT11 / XHT11: Đo nhiệt độ & độ ẩm không khí',
      en: 'DHT11 / XHT11: Air Temperature & Humidity Monitor',
    },
    description: {
      vi: 'Đọc nhiệt độ (°C) và độ ẩm (%) mỗi 2 giây, tự bật LED cảnh báo trên mạch nếu nhiệt độ vượt 32°C.',
      en: 'Read temperature (°C) and humidity (%) every 2s and turn ON the built-in LED if temperature exceeds 32°C.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, DATA → chân GPIO đầu ra trên khối lệnh.',
      en: 'VCC → 3.3V/5V, GND → GND, DATA → selected GPIO pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalOutputPins[1]?.value ?? b.digitalOutputPins[0]?.value ?? '4';
      return programLoop(
        [printText('DHT11 Weather Monitor Ready')],
        [
          printLabeled('Temp (C): ', blk('esp32_dht_read', { METRIC: 'TEMP', SENSOR: 'DHT11', PIN: p })),
          printLabeled('Humidity (%): ', blk('esp32_dht_read', { METRIC: 'HUM', SENSOR: 'DHT11', PIN: p })),
          ifThenElse(
            cmp(blk('esp32_dht_read', { METRIC: 'TEMP', SENSOR: 'DHT11', PIN: p }), 'GT', 32),
            [blk('esp32_builtin_led', { STATE: 'ON' })],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitSec(2),
        ],
      );
    },
  },
  {
    id: 'mod-ds18b20',
    category: 'kit_env',
    moduleBadge: '18B20 / DS18B20',
    level: 'basic',
    title: {
      vi: '18B20 (DS18B20): Đo nhiệt độ kỹ thuật số chính xác cao',
      en: '18B20 (DS18B20): Waterproof Digital Temperature Probe',
    },
    description: {
      vi: 'Đo nhiệt độ chất lỏng/môi trường qua giao thức 1-Wire và cảnh báo khi nhiệt độ > 35°C.',
      en: 'Read high-accuracy 1-Wire digital temperature (°C) and alert when exceeding 35°C.',
    },
    wiringNote: {
      vi: 'Nối trở kéo lên 4.7kΩ giữa chân DQ và VCC (module làm sẵn đã có trở trên mạch).',
      en: 'Requires 4.7kΩ pull-up between DQ and VCC (pre-mounted on breakout modules).',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('DS18B20 1-Wire Ready')],
        [
          printLabeled('DS18B20 (C): ', blk('esp32_ds18b20_read', { PIN: p })),
          ifThenElse(
            cmp(blk('esp32_ds18b20_read', { PIN: p }), 'GT', 35),
            [blk('esp32_builtin_led', { STATE: 'ON' })],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'mod-ntc-mf52at',
    category: 'kit_env',
    moduleBadge: 'NTC-MF52AT',
    level: 'basic',
    title: {
      vi: 'NTC-MF52AT: Đo nhiệt độ qua nhiệt điện trở Analog',
      en: 'NTC-MF52AT: Analog Thermistor Temperature',
    },
    description: {
      vi: 'Tính toán nhiệt độ (°C) tức thời từ cảm biến nhiệt điện trở NTC-MF52AT 10K (Beta 3950).',
      en: 'Compute real-time Celsius temperature from an NTC-MF52AT 10K analog thermistor.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, AO/S → chân ADC đã chọn.',
      en: 'VCC → 3.3V, GND → GND, AO/S → selected ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('NTC-MF52AT Thermistor Ready')],
        [printLabeled('NTC Temp (C): ', blk('esp32_ntc_read', { PIN: adc })), waitMs(500)],
      );
    },
  },
  {
    id: 'mod-mq2-gas',
    category: 'kit_env',
    moduleBadge: 'MQ-2 Gas',
    level: 'intermediate',
    title: {
      vi: 'MQ-2 Gas Sensor: Cảnh báo rò rỉ khói & khí Gas',
      en: 'MQ-2 Gas Sensor: Smoke & LPG Leak Alarm',
    },
    description: {
      vi: 'Đọc nồng độ khói/khí gas dễ cháy (%), hú còi Active Buzzer và bật LED khi vượt ngưỡng 45%.',
      en: 'Monitor smoke & LPG gas (%) and trigger an Active Buzzer alarm if concentration exceeds 45%.',
    },
    wiringNote: {
      vi: 'MQ-2 cấp nguồn 5V, AO → chân ADC; Còi Active Buzzer nối chân GPIO đầu ra.',
      en: 'MQ-2 VCC → 5V, AO → ADC pin; Active Buzzer S → GPIO output pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const buz = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('MQ-2 Gas Alarm Armed')],
        [
          printLabeled('MQ-2 Gas (%): ', blk('esp32_mq2_gas_read', { PIN: adc })),
          ifThenElse(
            cmp(blk('esp32_mq2_gas_read', { PIN: adc }), 'GT', 45),
            [blk('esp32_active_buzzer', { PIN: buz, STATE: '1' }), printText('CANH BAO RO RI KHI GAS!')],
            [blk('esp32_active_buzzer', { PIN: buz, STATE: '0' })],
          ),
          waitMs(400),
        ],
      );
    },
  },
  {
    id: 'mod-mq3-alcohol',
    category: 'kit_env',
    moduleBadge: 'MQ-3 Alcohol',
    level: 'intermediate',
    title: {
      vi: 'MQ-3 Alcohol: Máy kiểm tra nồng độ cồn trong hơi thở',
      en: 'MQ-3 Alcohol: Breathalyzer Concentration Tester',
    },
    description: {
      vi: 'Đo nồng độ hơi cồn Ethanol (%) và phát tiếng bíp cảnh báo khi phát hiện hơi cồn > 35%.',
      en: 'Measure breath alcohol vapor (%) and sound a warning beep when concentration exceeds 35%.',
    },
    wiringNote: {
      vi: 'Cấp nguồn 5V cho MQ-3 làm nóng 20 giây trước khi thổi nhẹ vào đầu cảm biến.',
      en: 'Power MQ-3 with 5V and allow 20s warm-up before testing breath vapor.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const buz = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('MQ-3 Alcohol Tester Ready')],
        [
          printLabeled('Alcohol (%): ', blk('esp32_mq3_alcohol_read', { PIN: adc })),
          ifThenElse(
            cmp(blk('esp32_mq3_alcohol_read', { PIN: adc }), 'GT', 35),
            [blk('esp32_active_buzzer_beep', { PIN: buz }, { MS: num(250) })],
          ),
          waitMs(500),
        ],
      );
    },
  },
  {
    id: 'mod-steam',
    category: 'kit_env',
    moduleBadge: 'Steam Sensor',
    level: 'basic',
    title: {
      vi: 'Steam Sensor: Phát hiện hơi nước & giọt mưa ngưng tụ',
      en: 'Steam Sensor: Moisture & Droplet Detector',
    },
    description: {
      vi: 'Đo độ ẩm hơi nước bám trên bề mặt mạ vàng (0–100%) và bật LED khi vượt 30%.',
      en: 'Read surface steam/droplet level (0–100%) and turn ON onboard LED above 30%.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, chân S → chân ADC.',
      en: 'VCC → 3.3V, GND → GND, S → selected ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('Steam Sensor Active')],
        [
          printLabeled('Steam (%): ', blk('esp32_steam_read', { PIN: adc })),
          ifThenElse(
            cmp(blk('esp32_steam_read', { PIN: adc }), 'GT', 30),
            [blk('esp32_builtin_led', { STATE: 'ON' })],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitMs(400),
        ],
      );
    },
  },
  {
    id: 'mod-flame',
    category: 'kit_env',
    moduleBadge: 'Flame Sensor',
    level: 'basic',
    title: {
      vi: 'Flame Sensor: Hệ thống báo cháy hồng ngoại tự động',
      en: 'Flame Sensor: Infrared Fire Detection Alarm',
    },
    description: {
      vi: 'Phát hiện tia hồng ngoại từ ngọn lửa để kích hoạt ngay còi báo cháy Active Buzzer.',
      en: 'Detect infrared radiation from open flame and immediately sound the fire alarm buzzer.',
    },
    wiringNote: {
      vi: 'Flame DO → chân Digital In; Còi Active Buzzer → chân Digital Out.',
      en: 'Flame DO → Digital Input pin; Active Buzzer → Digital Output pin.',
    },
    buildWorkspaceState: (b) => {
      const din = b.digitalInputPins[1]?.value ?? '5';
      const buz = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Fire Alarm System Armed')],
        [
          ifThenElse(
            blk('esp32_flame_detected', { PIN: din }),
            [blk('esp32_active_buzzer', { PIN: buz, STATE: '1' }), printText('PHAT HIEN LUA CHAY!')],
            [blk('esp32_active_buzzer', { PIN: buz, STATE: '0' })],
          ),
          waitMs(150),
        ],
      );
    },
  },
  {
    id: 'mod-photoresistor',
    category: 'kit_env',
    moduleBadge: 'Photoresistor',
    level: 'basic',
    title: {
      vi: 'Photoresistor: Đèn đường tự bật khi trời tối',
      en: 'Photoresistor: Automatic Night Streetlight',
    },
    description: {
      vi: 'Đo cường độ ánh sáng môi trường (0–100%): tự động bật Module LED khi độ sáng giảm dưới 35%.',
      en: 'Measure ambient light (0–100%) and automatically switch ON the LED Module when light drops below 35%.',
    },
    wiringNote: {
      vi: 'Quang trở chân AO/S → chân ADC; Module LED đơn → chân GPIO đầu ra.',
      en: 'Photoresistor AO/S → ADC pin; LED Module → GPIO output pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const led = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Auto Night Light Ready')],
        [
          printLabeled('Light (%): ', blk('esp32_ldr_read', { PIN: adc })),
          ifThenElse(
            cmp(blk('esp32_ldr_read', { PIN: adc }), 'LT', 35),
            [blk('esp32_led_module', { PIN: led, STATE: '1' })],
            [blk('esp32_led_module', { PIN: led, STATE: '0' })],
          ),
          waitMs(300),
        ],
      );
    },
  },

  // =========================================================================
  // 2. Cảm biến Chuyển động, Khoảng cách & Lực (9 modules)
  // =========================================================================
  {
    id: 'mod-pir-motion',
    category: 'kit_motion',
    moduleBadge: 'PIR Motion',
    level: 'basic',
    title: {
      vi: 'PIR Motion: Đèn hành lang tự sáng khi có người',
      en: 'PIR Motion: Smart Hallway Presence Light',
    },
    description: {
      vi: 'Phát hiện thân nhiệt chuyển động bằng cảm biến hồng ngoại thụ động PIR để bật đèn LED.',
      en: 'Detect human movement with a passive infrared PIR sensor and light up the LED Module.',
    },
    wiringNote: {
      vi: 'PIR VCC → 5V, GND → GND, OUT → chân Digital In.',
      en: 'PIR VCC → 5V, GND → GND, OUT → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const pir = b.digitalInputPins[1]?.value ?? '5';
      const led = b.digitalOutputPins[1]?.value ?? '4';
      return toWorkspaceState(pirProgram(pir,
        [block('esp32_led_module', { PIN: led, STATE: '1' }), block('esp32_serial_print', undefined, { TEXT: str('Co chuyen dong!') })],
        [block('esp32_led_module', { PIN: led, STATE: '0' }), block('esp32_serial_print', undefined, { TEXT: str('Khong phat hien chuyen dong.') })],
        '',
      ));
    },
  },
  {
    id: 'mod-obstacle-ir',
    category: 'kit_motion',
    moduleBadge: 'Obstacle IR',
    level: 'basic',
    title: {
      vi: 'Obstacle Avoidance: Cảm biến hồng ngoại tránh vật cản',
      en: 'Obstacle Avoidance: IR Proximity Bumper Alert',
    },
    description: {
      vi: 'Phát hiện chướng ngại vật phía trước (2–30cm) để bật đèn cảnh báo và in thông báo dừng xe.',
      en: 'Detect front obstacles (2–30cm) via reflected IR light and trigger a stop alert.',
    },
    wiringNote: {
      vi: 'Chỉnh biến trở trên module IR để đặt cự ly phát hiện mong muốn.',
      en: 'Adjust onboard trimmer pot on the IR obstacle module to tune range.',
    },
    buildWorkspaceState: (b) => {
      const ir = availablePin(b.digitalInputPins, 1, [b.ledPin]);
      return programLoop(
        [printText('Obstacle Avoidance Ready')],
        [
          ifThenElse(
            blk('esp32_obstacle_avoidance', { PIN: ir }),
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Vat can phia truoc! Dung lai!')],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitMs(150),
        ],
      );
    },
  },
  {
    id: 'mod-line-tracking',
    category: 'kit_motion',
    moduleBadge: 'Line Tracking',
    level: 'basic',
    title: {
      vi: 'Line Tracking: Cảm biến dò vạch đen cho xe Robot',
      en: 'Line Tracking: Black/White Line Follower Sensor',
    },
    description: {
      vi: 'Phân biệt mắt đọc hồng ngoại TCRT5000 đang nằm trên Vạch Đen hay Nền Trắng.',
      en: 'Identify whether the TCRT5000 optical sensor is over a Black Line or White Surface.',
    },
    wiringNote: {
      vi: 'Gắn mắt cảm biến hướng xuống sàn cách mặt đường 8–12mm.',
      en: 'Mount sensor 8–12mm above the track surface.',
    },
    buildWorkspaceState: (b) => {
      const p = availablePin(b.digitalInputPins, 1, [b.ledPin]);
      return programLoop(
        [printText('Line Tracker Started')],
        [
          ifThenElse(
            blk('esp32_line_tracking', { PIN: p, TARGET: 'BLACK' }),
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Dang tren VACH DEN')],
            [blk('esp32_builtin_led', { STATE: 'OFF' }), printText('Nen trang')],
          ),
          waitMs(200),
        ],
      );
    },
  },
  {
    id: 'mod-photo-interrupter',
    category: 'kit_motion',
    moduleBadge: 'Photo Interrupter',
    level: 'basic',
    title: {
      vi: 'Photo Interrupter: Phát hiện vật đi qua khe quang chữ U',
      en: 'Photo Interrupter: U-Slot Optical Beam Counter',
    },
    description: {
      vi: 'Kiểm tra khi có thẻ hoặc cánh đĩa mã hóa chắn ngang chùm tia hồng ngoại trong khe chữ U.',
      en: 'Detect when a card or encoder wheel blocks the optical beam inside the U-slot.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, S/OUT → chân Digital In.',
      en: 'VCC → 3.3V/5V, GND → GND, S/OUT → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const p = availablePin(b.digitalInputPins, 1, [b.ledPin]);
      return programLoop(
        [printText('U-Slot Photo Interrupter Ready')],
        [
          ifThenElse(
            blk('esp32_photo_interrupter', { PIN: p }),
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Co vat chan khe quang!')],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitMs(120),
        ],
      );
    },
  },
  {
    id: 'mod-adxl345',
    category: 'kit_motion',
    moduleBadge: 'DXL345 / ADXL345',
    level: 'intermediate',
    title: {
      vi: 'DXL345 (ADXL345): Đo gia tốc trọng trường & độ nghiêng 3 trục',
      en: 'DXL345 (ADXL345): 3-Axis Tilt & Acceleration (I2C)',
    },
    description: {
      vi: 'Đọc gia tốc X, Y, Z (đơn vị g) qua bus I2C 0x53 để xác định hướng nghiêng và rung chấn.',
      en: 'Stream 3-axis acceleration X, Y, Z (in g) over I2C (0x53) to measure tilt and shock.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, SDA & SCL → chân I2C mặc định của bo mạch.',
      en: 'VCC → 3.3V, GND → GND, SDA & SCL → board default I2C pins.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('ADXL345 3-Axis Accelerometer')],
        [
          printLabeled('Accel X (g): ', blk('esp32_adxl345_read', { AXIS: 'X' })),
          printLabeled('Accel Y (g): ', blk('esp32_adxl345_read', { AXIS: 'Y' })),
          printLabeled('Accel Z (g): ', blk('esp32_adxl345_read', { AXIS: 'Z' })),
          waitMs(400),
        ],
      ),
  },
  {
    id: 'mod-tilt',
    category: 'kit_motion',
    moduleBadge: 'Tilt Sensor',
    level: 'basic',
    title: {
      vi: 'Tilt Sensor: Cảnh báo nghiêng / đổ ngã thiết bị',
      en: 'Tilt Sensor: Device Tip-Over Alarm',
    },
    description: {
      vi: 'Phát hiện khi mô hình bị nghiêng đổ vượt góc cho phép và kích hoạt còi cảnh báo.',
      en: 'Detect device tip-over via ball tilt switch and sound a short buzzer alert.',
    },
    wiringNote: {
      vi: 'Tilt S/DO → chân Digital In; Active Buzzer → chân Digital Out.',
      en: 'Tilt S/DO → Digital In; Active Buzzer → Digital Out.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalInputPins[1]?.value ?? '5';
      const buz = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Tilt Monitor Ready')],
        [
          ifThenElse(
            blk('esp32_tilt_sensor', { PIN: p }),
            [blk('esp32_active_buzzer_beep', { PIN: buz }, { MS: num(150) }), printText('Canh bao bi nghieng!')],
          ),
          waitMs(200),
        ],
      );
    },
  },
  {
    id: 'mod-collision',
    category: 'kit_motion',
    moduleBadge: 'Collision Switch',
    level: 'basic',
    title: {
      vi: 'Collision Sensor: Công tắc hành trình giới hạn cơ khí',
      en: 'Collision Sensor: Mechanical Limit Bumper Switch',
    },
    description: {
      vi: 'Phát hiện va chạm vật lý trên cần gạt microswitch để đảo trạng thái đèn LED và báo dừng hành trình.',
      en: 'Detect physical contact on the limit microswitch lever to stop travel and light the LED.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, S/OUT → chân Digital In (kích mức THẤP khi chạm).',
      en: 'VCC → 3.3V/5V, GND → GND, S/OUT → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const p = availablePin(b.digitalInputPins, 1, [b.ledPin]);
      return programLoop(
        [printText('Limit Switch Ready')],
        [
          ifThenElse(
            blk('esp32_collision_sensor', { PIN: p }),
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Cham cong tac hanh trinh!')],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitMs(100),
        ],
      );
    },
  },
  {
    id: 'mod-thin-film-fsr',
    category: 'kit_motion',
    moduleBadge: 'Thin-film Pressure',
    level: 'intermediate',
    title: {
      vi: 'Thin-film Pressure: Bóp cảm biến lực điều chỉnh độ sáng LED',
      en: 'Thin-film Pressure: Force-Sensitive LED Dimmer',
    },
    description: {
      vi: 'Đọc lực ấn trên màng mỏng (0–100%) và điều khiển trực tiếp độ sáng PWM của đèn LED theo lực bóp.',
      en: 'Map applied squeeze force (0–100%) on the thin-film pressure pad directly to LED PWM brightness.',
    },
    wiringNote: {
      vi: 'Thin-film Pressure AO → chân ADC; Module LED → chân PWM.',
      en: 'Pressure Sensor AO → ADC pin; LED Module → PWM pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const pwm = b.pwmPins[1]?.value ?? b.pwmPins[0]?.value ?? '4';
      return programLoop(
        [printText('Force-Controlled LED Dimmer')],
        [
          printLabeled('Force (%): ', blk('esp32_fsr_read', { PIN: adc })),
          blk('esp32_led_brightness', { PIN: pwm }, { BRIGHTNESS: { block: blk('esp32_fsr_read', { PIN: adc }) } }),
          waitMs(100),
        ],
      );
    },
  },

  // =========================================================================
  // 3. Cảm biến Từ trường, Âm thanh & Nhận dạng (6 modules)
  // =========================================================================
  {
    id: 'mod-hall',
    category: 'kit_mag',
    moduleBadge: 'Hall Sensor',
    level: 'basic',
    title: {
      vi: 'Hall Sensor: Phát hiện cực từ trường nam châm',
      en: 'Hall Sensor: Magnetic Field Detector',
    },
    description: {
      vi: 'Phát hiện nam châm tiến lại gần đầu chip Hall để bật sáng đèn LED báo hiệu.',
      en: 'Detect a nearby magnet using the Hall-effect sensor and illuminate the onboard LED.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, S/DO → chân Digital In.',
      en: 'VCC → 3.3V/5V, GND → GND, S/DO → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const p = availablePin(b.digitalInputPins, 1, [b.ledPin]);
      return programLoop(
        [printText('Hall Magnetic Sensor Ready')],
        [
          ifThenElse(
            blk('esp32_hall_sensor', { PIN: p }),
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Phat hien tu truong nam cham!')],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitMs(150),
        ],
      );
    },
  },
  {
    id: 'mod-reed-switch',
    category: 'kit_mag',
    moduleBadge: 'Reed Switch',
    level: 'basic',
    title: {
      vi: 'Reed Switch: Cảm biến cửa từ báo đóng / mở cửa',
      en: 'Reed Switch: Magnetic Door Contact Alarm',
    },
    description: {
      vi: 'Kiểm tra trạng thái công tắc từ Reed Switch: báo cửa đóng khi nam châm ở gần và báo mở cửa khi tách ra.',
      en: 'Monitor magnetic reed contact to report whether a door/window is closed or opened.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, S/DO → chân Digital In.',
      en: 'VCC → 3.3V, GND → GND, S/DO → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const p = availablePin(b.digitalInputPins, 1, [b.ledPin]);
      return programLoop(
        [printText('Door Magnetic Monitor Ready')],
        [
          ifThenElse(
            blk('esp32_reed_switch', { PIN: p }),
            [blk('esp32_builtin_led', { STATE: 'OFF' }), printText('Cua DONG (Co nam cham)')],
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Cua MO!')],
          ),
          waitMs(400),
        ],
      );
    },
  },
  {
    id: 'mod-sound',
    category: 'kit_mag',
    moduleBadge: 'Sound Sensor',
    level: 'basic',
    title: {
      vi: 'Sound Sensor: Công tắc đèn kích hoạt bằng tiếng vỗ tay',
      en: 'Sound Sensor: Clap-Activated Sound Light',
    },
    description: {
      vi: 'Thu cường độ âm thanh microphone (0–100%): bật sáng đèn LED trong 2 giây khi tiếng vỗ tay vượt 55%.',
      en: 'Sample microphone loudness (0–100%) and light up the LED for 2 seconds when a clap exceeds 55%.',
    },
    wiringNote: {
      vi: 'Sound Sensor AO/S → chân ADC; Module LED → chân Digital Out.',
      en: 'Sound Sensor AO/S → ADC pin; LED Module → GPIO output pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const led = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Clap Switch Listening...')],
        [
          ifThenElse(
            cmp(blk('esp32_sound_read', { PIN: adc }), 'GT', 55),
            [
              printText('Phat hien tieng vo tay!'),
              blk('esp32_led_module', { PIN: led, STATE: '1' }),
              waitSec(2),
              blk('esp32_led_module', { PIN: led, STATE: '0' }),
            ],
          ),
          waitMs(50),
        ],
      );
    },
  },
  {
    id: 'mod-rfid',
    category: 'kit_mag',
    moduleBadge: 'RFID 13.56MHz',
    level: 'intermediate',
    title: {
      vi: 'RFID Module: Quẹt thẻ từ 13.56MHz đọc mã UID & bíp xác nhận',
      en: 'RFID Module: 13.56MHz Card UID Reader & Buzzer Beep',
    },
    description: {
      vi: 'Phát hiện thẻ từ đặt lên ăng-ten RFID (I2C 0x28 hoặc SPI RC522), in mã UID HEX và phát tiếng bíp.',
      en: 'Detect a 13.56MHz MIFARE card on the RFID reader, print its HEX UID, and beep confirmation.',
    },
    wiringNote: {
      vi: 'Bản I2C (0x28): nối VCC 3.3V, GND, SDA, SCL. Bản SPI RC522: chỉ cấp 3.3V + SCK/MOSI/MISO/CS.',
      en: 'I2C version (0x28): 3.3V, GND, SDA, SCL. SPI RC522: 3.3V ONLY + SCK/MOSI/MISO/CS.',
    },
    buildWorkspaceState: (b) => {
      const cs = b.digitalOutputPins[2]?.value ?? '5';
      const buz = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('RFID 13.56MHz Access Control Ready')],
        [
          ifThenElse(
            blk('esp32_rfid_card_present', { BUS: 'I2C', CS: cs }),
            [
              printLabeled('Card UID: ', blk('esp32_rfid_read_uid', { BUS: 'I2C', CS: cs })),
              blk('esp32_active_buzzer_beep', { PIN: buz }, { MS: num(120) }),
              waitMs(600),
            ],
          ),
          waitMs(150),
        ],
      );
    },
  },
  {
    id: 'mod-ir-receiver',
    category: 'kit_mag',
    moduleBadge: 'IR Receiver',
    level: 'intermediate',
    title: {
      vi: 'IR Receiver: Giải mã phím bấm Remote hồng ngoại NEC',
      en: 'IR Receiver: Decode 38kHz NEC Remote Button Codes',
    },
    description: {
      vi: 'Đọc mã lệnh phím bấm (0–255) từ điều khiển hồng ngoại 38kHz và hiển thị mã HEX/số lên Serial Monitor.',
      en: 'Decode button command codes (0–255) from any 38kHz NEC IR remote control.',
    },
    wiringNote: {
      vi: 'IR Receiver VCC → 3.3V/5V, GND → GND, S/OUT → chân Digital In.',
      en: 'IR Receiver VCC → 3.3V/5V, GND → GND, S/OUT → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalInputPins[1]?.value ?? '5';
      return programLoop(
        [printText('Point IR Remote and press any key...')],
        [
          ifThenElse(
            blk('esp32_ir_recv_active', { PIN: p }),
            [printLabeled('IR Key Code: ', blk('esp32_ir_recv_code', { PIN: p }))],
          ),
          waitMs(80),
        ],
      );
    },
  },
  {
    id: 'mod-ds1307-rtc',
    category: 'kit_mag',
    moduleBadge: 'DS1307 Clock RTC',
    level: 'intermediate',
    title: {
      vi: 'DS1307 Clock: Đồng hồ thời gian thực hiển thị LCD 1602',
      en: 'DS1307 Clock: Real-Time Clock on LCD 1602 I2C',
    },
    description: {
      vi: 'Cài đặt thời gian ban đầu cho chip DS1307 (I2C 0x68) rồi đọc Giờ, Phút, Giây cập nhật mỗi giây lên LCD 1602.',
      en: 'Set initial date/time on DS1307 RTC (0x68) and display live Hour, Minute, Second on LCD 1602 I2C.',
    },
    wiringNote: {
      vi: 'Cả DS1307 (0x68) và LCD 1602 (0x27) nối song song vào chung 2 dây I2C SDA & SCL.',
      en: 'Wire both DS1307 (0x68) and LCD 1602 (0x27) in parallel on the shared SDA & SCL bus.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [
          blk('esp32_ds1307_set', undefined, {
            YEAR: num(2026),
            MONTH: num(12),
            DAY: num(31),
            HOUR: num(14),
            MIN: num(30),
            SEC: num(0),
          }),
        ],
        [
          blk(
            'esp32_lcd1602_lines',
            { ADDR: '0x27' },
            {
              LINE1: labelVal('Gio (H): ', blk('esp32_ds1307_read', { FIELD: 'HOUR' })),
              LINE2: labelVal('Giay(S): ', blk('esp32_ds1307_read', { FIELD: 'SEC' })),
            },
          ),
          printLabeled('RTC Second: ', blk('esp32_ds1307_read', { FIELD: 'SEC' })),
          waitSec(1),
        ],
      ),
  },

  // =========================================================================
  // 4. Module Giao tiếp & Nhập liệu (Input) (6 modules)
  // =========================================================================
  {
    id: 'mod-ad-button-5ch',
    category: 'kit_input',
    moduleBadge: '5-CH AD Button',
    level: 'basic',
    title: {
      vi: '5-Channel AD Button: Đọc 5 phím nhấn qua 1 chân Analog',
      en: '5-Channel AD Button: 5-Key Analog Keypad Reader',
    },
    description: {
      vi: 'Nhận diện chính xác phím SW1..SW5 đang nhấn chỉ với 1 dây ADC duy nhất và phát nốt nhạc tương ứng.',
      en: 'Identify which of the 5 buttons (SW1..SW5) is pressed using a single ADC pin.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, OUT/S → chân ADC.',
      en: 'VCC → 3.3V, GND → GND, OUT/S → selected ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('5-Channel AD Keypad Ready (Press SW1..SW5)')],
        [
          ifThenElse(cmp(blk('esp32_ad_button_5ch', { PIN: adc }), 'GT', 0), [
            printLabeled('Pressed Key SW#', blk('esp32_ad_button_5ch', { PIN: adc })),
          ]),
          waitMs(150),
        ],
      );
    },
  },
  {
    id: 'mod-capacitive-touch',
    category: 'kit_input',
    moduleBadge: 'Capacitive Touch',
    level: 'basic',
    title: {
      vi: 'Capacitive Sensor: Công tắc đèn cảm ứng chạm tay',
      en: 'Capacitive Sensor: Touch-Sensitive Lamp Switch',
    },
    description: {
      vi: 'Chạm nhẹ ngón tay lên mặt cảm ứng điện dung TTP223 để bật sáng đèn LED và phát tiếng bíp.',
      en: 'Touch the TTP223 capacitive pad to light the LED module with tactile buzzer feedback.',
    },
    wiringNote: {
      vi: 'Touch VCC → 3.3V, GND → GND, S/IO → chân Digital In.',
      en: 'Touch VCC → 3.3V, GND → GND, S/IO → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const tPin = b.digitalInputPins[1]?.value ?? '5';
      const led = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Capacitive Touch Pad Ready')],
        [
          ifThenElse(
            blk('esp32_touch_sensor', { PIN: tPin }),
            [blk('esp32_led_module', { PIN: led, STATE: '1' }), printText('Touch ON!')],
            [blk('esp32_led_module', { PIN: led, STATE: '0' })],
          ),
          waitMs(100),
        ],
      );
    },
  },
  {
    id: 'mod-potentiometer-servo',
    category: 'kit_input',
    moduleBadge: 'Rotary Potentiometer',
    level: 'basic',
    title: {
      vi: 'Rotary Potentiometer: Vặn biến trở điều khiển góc Servo',
      en: 'Rotary Potentiometer: Knob-Controlled Servo Arm',
    },
    description: {
      vi: 'Đọc vị trí vặn biến trở (0–100%) và quy đổi sang góc quay 0°–180° cho động cơ Servo 9G theo thời gian thực.',
      en: 'Read rotary knob percentage (0–100%) and map proportionally to 0°–180° Servo angle.',
    },
    wiringNote: {
      vi: 'Potentiometer S → chân ADC (3.3V); Servo PWM → chân PWM (5V).',
      en: 'Potentiometer S → ADC pin (3.3V); Servo PWM → PWM pin (5V).',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const srv = b.pwmPins[1]?.value ?? b.pwmPins[0]?.value ?? '4';
      const scaledAngle = blk(
        'math_arithmetic',
        { OP: 'MULTIPLY' },
        {
          A: { block: blk('esp32_potentiometer_read', { PIN: adc, MODE: 'PERCENT' }) },
          B: num(1.8),
        },
      );
      return programLoop(
        [printText('Knob -> Servo Live Control')],
        [
          blk('esp32_servo_angle', { PIN: srv }, { ANGLE: { block: scaledAngle } }),
          printLabeled('Pot (%): ', blk('esp32_potentiometer_read', { PIN: adc, MODE: 'PERCENT' })),
          waitMs(80),
        ],
      );
    },
  },
  {
    id: 'mod-rotary-encoder',
    category: 'kit_input',
    moduleBadge: 'Rotary Encoder',
    level: 'intermediate',
    title: {
      vi: 'Rotary Encoder: Đọc chiều xoay vô cực CLK/DT & nút nhấn SW',
      en: 'Rotary Encoder: Quadrature Step & Push Switch Reader',
    },
    description: {
      vi: 'Theo dõi từng nấc vặn trái/phải (-1, 0, +1) và kiểm tra thao tác ấn trục núm xoay (chân SW).',
      en: 'Detect clockwise/counter-clockwise detents (-1, 0, +1) and shaft push-button presses (SW).',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, CLK / DT / SW → 3 chân Digital In.',
      en: 'VCC → 3.3V, GND → GND, CLK / DT / SW → 3 Digital Input pins.',
    },
    buildWorkspaceState: (b) => {
      const clk = b.digitalInputPins[1]?.value ?? '5';
      const dt = b.digitalInputPins[2]?.value ?? '18';
      const sw = b.digitalInputPins[3]?.value ?? '19';
      return programLoop(
        [printText('Rotary Encoder Ready')],
        [
          ifThenElse(cmp(blk('esp32_encoder_read', { CLK: clk, DT: dt }), 'NEQ', 0), [
            printLabeled('Encoder Step: ', blk('esp32_encoder_read', { CLK: clk, DT: dt })),
          ]),
          ifThenElse(blk('esp32_encoder_sw_pressed', { PIN: sw }), [printText('Encoder Button SW Pressed!'), waitMs(250)]),
          waitMs(20),
        ],
      );
    },
  },
  {
    id: 'mod-joystick',
    category: 'kit_input',
    moduleBadge: 'Joystick Module',
    level: 'basic',
    title: {
      vi: 'Joystick Module: Cần điều khiển 2 trục X-Y & nút bắn SW',
      en: 'Joystick Module: 2-Axis X/Y Stick & Center Trigger SW',
    },
    description: {
      vi: 'Đọc độ nghiêng cần gạt theo 2 trục X (-100..+100), Y (-100..+100) và nút nhấn trung tâm SW.',
      en: 'Read 2-axis X/Y stick deflection (-100..+100) and center push-button trigger SW.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, VRx & VRy → 2 chân ADC, SW → chân Digital In.',
      en: 'VCC → 3.3V, GND → GND, VRx & VRy → 2 ADC pins, SW → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const ax = b.adcPins[0]?.value ?? '32';
      const ay = b.adcPins[1]?.value ?? ax;
      const sw = b.digitalInputPins[1]?.value ?? '5';
      return programLoop(
        [printText('2-Axis Joystick Ready')],
        [
          printLabeled('Joy X: ', blk('esp32_joystick_axis_read', { AXIS: 'X', PIN: ax })),
          printLabeled('Joy Y: ', blk('esp32_joystick_axis_read', { AXIS: 'Y', PIN: ay })),
          ifThenElse(blk('esp32_joystick_sw_pressed', { PIN: sw }), [printText('Joystick SW FIRE!')]),
          waitMs(250),
        ],
      );
    },
  },

  // =========================================================================
  // 5. Module Hiển thị, Ánh sáng & Âm thanh (Output) (10 modules + LCD 1602/2004)
  // =========================================================================
  {
    id: 'mod-led-module',
    category: 'kit_output',
    moduleBadge: 'LED Module',
    level: 'basic',
    title: {
      vi: 'LED Module: Điều khiển Bật/Tắt & hiệu ứng mờ dần PWM',
      en: 'LED Module: Digital Toggle & Smooth PWM Brightness',
    },
    description: {
      vi: 'Thay đổi độ sáng đèn LED qua các mức 20% → 60% → 100% → Tắt bằng xung PWM.',
      en: 'Step LED Module brightness smoothly across 20% → 60% → 100% → OFF using PWM.',
    },
    wiringNote: {
      vi: 'Module LED: GND → GND, VCC → 3.3V/5V, S/IN → chân PWM.',
      en: 'LED Module: GND → GND, VCC → 3.3V/5V, S/IN → PWM pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.pwmPins[1]?.value ?? b.pwmPins[0]?.value ?? '4';
      return programLoop(
        [printText('LED PWM Brightness Demo')],
        [
          blk('esp32_led_brightness', { PIN: p }, { BRIGHTNESS: num(20) }),
          waitMs(400),
          blk('esp32_led_brightness', { PIN: p }, { BRIGHTNESS: num(60) }),
          waitMs(400),
          blk('esp32_led_brightness', { PIN: p }, { BRIGHTNESS: num(100) }),
          waitMs(500),
          blk('esp32_led_module', { PIN: p, STATE: '0' }),
          waitMs(400),
        ],
      );
    },
  },
  {
    id: 'mod-rgb-cathode',
    category: 'kit_output',
    moduleBadge: 'Common Cathode RGB',
    level: 'basic',
    title: {
      vi: 'Common Cathode RGB: Pha màu Đỏ - Lục - Lam - Tím - Vàng',
      en: 'Common Cathode RGB: Multi-Color PWM Mixing',
    },
    description: {
      vi: 'Trộn 3 kênh PWM (0–255) trên đèn LED RGB âm chung để chuyển đổi tuần tự 4 sắc màu rực rỡ.',
      en: 'Mix 0–255 R, G, B PWM channels on a Common Cathode RGB LED across Red, Green, Blue, and Purple.',
    },
    wiringNote: {
      vi: 'Chân GND (-) nối GND; 3 chân R, G, B nối 3 chân PWM trên bo mạch.',
      en: 'GND (-) to GND; R, G, B pins to 3 PWM pins on your board.',
    },
    buildWorkspaceState: (b) => {
      const r = b.pwmPins[0]?.value ?? '2';
      const g = b.pwmPins[1]?.value ?? '4';
      const bl = b.pwmPins[2]?.value ?? '5';
      return programLoop(
        [printText('RGB Color Mixer Started')],
        [
          blk('esp32_rgb_led_module', { R_PIN: r, G_PIN: g, B_PIN: bl }, { R: num(255), G: num(0), B: num(0) }),
          waitMs(600),
          blk('esp32_rgb_led_module', { R_PIN: r, G_PIN: g, B_PIN: bl }, { R: num(0), G: num(255), B: num(0) }),
          waitMs(600),
          blk('esp32_rgb_led_module', { R_PIN: r, G_PIN: g, B_PIN: bl }, { R: num(0), G: num(0), B: num(255) }),
          waitMs(600),
          blk('esp32_rgb_led_module', { R_PIN: r, G_PIN: g, B_PIN: bl }, { R: num(255), G: num(0), B: num(200) }),
          waitMs(600),
        ],
      );
    },
  },
  {
    id: 'mod-sk6812-neopixel',
    category: 'kit_output',
    moduleBadge: '6812 RGB / NeoPixel',
    level: 'intermediate',
    title: {
      vi: '6812 RGB (SK6812 / NeoPixel): Hiệu ứng đuổi màu từng bóng LED',
      en: '6812 RGB (SK6812 / NeoPixel): Addressable Pixel Chase',
    },
    description: {
      vi: 'Điều khiển độc lập từng bóng #0..#3 trên module 4 bóng LED địa chỉ SK6812 / WS2812B chỉ qua 1 dây.',
      en: 'Individually light pixels #0..#3 with distinct RGB colors on an SK6812 / NeoPixel strip.',
    },
    wiringNote: {
      vi: 'VCC → 5V, GND → GND, DIN/S → chân GPIO đầu ra.',
      en: 'VCC → 5V, GND → GND, DIN/S → GPIO output pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('SK6812 NeoPixel Started')],
        [
          blk('esp32_sk6812_set_pixel', { PIN: p }, { COUNT: num(4), INDEX: num(0), R: num(255), G: num(40), B: num(40) }),
          waitMs(250),
          blk('esp32_sk6812_set_pixel', { PIN: p }, { COUNT: num(4), INDEX: num(1), R: num(40), G: num(255), B: num(100) }),
          waitMs(250),
          blk('esp32_sk6812_set_pixel', { PIN: p }, { COUNT: num(4), INDEX: num(2), R: num(40), G: num(140), B: num(255) }),
          waitMs(250),
          blk('esp32_sk6812_set_pixel', { PIN: p }, { COUNT: num(4), INDEX: num(3), R: num(255), G: num(200), B: num(0) }),
          waitMs(500),
          blk('esp32_sk6812_fill', { PIN: p }, { COUNT: num(4), R: num(0), G: num(0), B: num(0) }),
          waitMs(300),
        ],
      );
    },
  },
  {
    id: 'mod-traffic-lights',
    category: 'kit_output',
    moduleBadge: 'Traffic Lights',
    level: 'basic',
    title: {
      vi: 'Traffic Lights: Mô phỏng cột đèn giao thông Xanh - Vàng - Đỏ',
      en: 'Traffic Lights: Automatic Intersection Signal Cycle',
    },
    description: {
      vi: 'Tự động chuyển chu kỳ Đèn Xanh (3s) → Đèn Vàng (1s) → Đèn Đỏ (3s) đúng chuẩn giao thông.',
      en: 'Cycle Green (3s) → Yellow (1s) → Red (3s) on a 3-LED Traffic Lights module.',
    },
    wiringNote: {
      vi: 'GND nối GND; 3 chân R, Y, G nối vào 3 chân GPIO đầu ra.',
      en: 'GND → GND; R, Y, G pins → 3 GPIO output pins.',
    },
    buildWorkspaceState: (b) => {
      const r = b.digitalOutputPins[0]?.value ?? '2';
      const y = b.digitalOutputPins[1]?.value ?? '4';
      const g = b.digitalOutputPins[2]?.value ?? '5';
      return programLoop(
        [printText('Traffic Lights Cycle Running')],
        [
          blk('esp32_traffic_lights', { R_PIN: r, Y_PIN: y, G_PIN: g, STATE: 'GREEN' }),
          waitSec(3),
          blk('esp32_traffic_lights', { R_PIN: r, Y_PIN: y, G_PIN: g, STATE: 'YELLOW' }),
          waitSec(1),
          blk('esp32_traffic_lights', { R_PIN: r, Y_PIN: y, G_PIN: g, STATE: 'RED' }),
          waitSec(3),
        ],
      );
    },
  },
  {
    id: 'mod-laser',
    category: 'kit_output',
    moduleBadge: 'Laser Module',
    level: 'basic',
    title: {
      vi: 'Laser Module: Phát xung tia Laser đỏ truyền tín hiệu quang',
      en: 'Laser Module: Optical Red Laser Pulse Beacon',
    },
    description: {
      vi: 'Bật/tắt đầu phát tia Laser đỏ 650nm theo nhịp xung quang học (kết hợp tốt với Quang trở làm hàng rào chống trộm).',
      en: 'Pulse a 650nm red laser emitter (pair with a Photoresistor to build a laser tripwire alarm).',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, S → chân GPIO đầu ra. Không chiếu vào mắt!',
      en: 'VCC → 3.3V/5V, GND → GND, S → GPIO output pin. Avoid eye exposure!',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Laser Emitter Active')],
        [
          blk('esp32_laser_module', { PIN: p, STATE: '1' }),
          waitMs(300),
          blk('esp32_laser_module', { PIN: p, STATE: '0' }),
          waitMs(300),
        ],
      );
    },
  },
  {
    id: 'mod-ht16k33-matrix',
    category: 'kit_output',
    moduleBadge: 'HT16K33 8×8 Matrix',
    level: 'basic',
    title: {
      vi: 'HT16K33 8×8 Dot Matrix: Hoạt ảnh Trái tim & Mặt cười I2C',
      en: 'HT16K33 8×8 Dot Matrix: Heartbeat & Smile Animation',
    },
    description: {
      vi: 'Hiển thị luân phiên biểu tượng Trái tim, Mặt cười và Dấu tích trên ma trận LED 8×8 qua I2C (0x70).',
      en: 'Animate Heart, Smile, and Checkmark icons on an HT16K33 8×8 LED Dot Matrix over I2C (0x70).',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, SDA & SCL → chân I2C của bo mạch.',
      en: 'VCC → 3.3V/5V, GND → GND, SDA & SCL → board default I2C pins.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('HT16K33 8x8 Matrix Started')],
        [
          blk('esp32_ht16k33_icon', { ICON: 'HEART' }),
          waitSec(1),
          blk('esp32_ht16k33_icon', { ICON: 'SMILE' }),
          waitSec(1),
          blk('esp32_ht16k33_icon', { ICON: 'CHECK' }),
          waitSec(1),
        ],
      ),
  },
  {
    id: 'mod-tm1650-tube',
    category: 'kit_output',
    moduleBadge: 'TM1650 4-Digit Tube',
    level: 'basic',
    title: {
      vi: 'TM1650 4-Digit Tube: Hiển thị khoảng cách lên LED 7 đoạn 4 số',
      en: 'TM1650 4-Digit Tube: Ultrasonic Distance on 7-Segment LED',
    },
    description: {
      vi: 'Đo khoảng cách siêu âm SR01/HC-SR04 (cm) và hiển thị con số trực tiếp lên màn hình LED 7 đoạn 4 số TM1650.',
      en: 'Measure SR01/HC-SR04 ultrasonic distance (cm) and show it live on the TM1650 4-digit 7-segment display.',
    },
    wiringNote: {
      vi: 'TM1650 nối I2C (SDA, SCL); Siêu âm nối chân Trig & Echo.',
      en: 'TM1650 → I2C SDA/SCL; Ultrasonic → Trig & Echo pins.',
    },
    buildWorkspaceState: (b) => {
      const trig = b.digitalOutputPins[1]?.value ?? '4';
      const echo = availablePin(b.digitalInputPins, 2, [trig]);
      return programLoop(
        [blk('esp32_tm1650_clear'), printText('TM1650 Range Meter Ready')],
        [
          blk('esp32_tm1650_number', undefined, {
            NUM: { block: blk('esp32_ultrasonic_read', { TRIG: trig, ECHO: echo }) },
          }),
          waitMs(300),
        ],
      );
    },
  },
  {
    id: 'mod-lcd128x32',
    category: 'kit_output',
    moduleBadge: 'LCD_128X32_DOT',
    level: 'intermediate',
    title: {
      vi: 'LCD_128X32_DOT: Màn hình đồ họa 128×32 hiển thị 4 dòng cảm biến',
      en: 'LCD_128X32_DOT: 4-Line Graphic Dot-Matrix LCD Readout',
    },
    description: {
      vi: 'In tiêu đề và giá trị quang trở theo thời gian thực lên màn hình tinh thể lỏng đồ họa 128×32 (I2C).',
      en: 'Render title and live Photoresistor brightness on an I2C 128×32 graphic dot-matrix LCD.',
    },
    wiringNote: {
      vi: 'LCD_128X32_DOT nối 3.3V, GND, SDA, SCL; Quang trở nối chân ADC.',
      en: 'LCD_128X32_DOT → 3.3V, GND, SDA, SCL; Photoresistor → ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [
          blk('esp32_lcd128x32_clear'),
          blk('esp32_lcd128x32_text', { LINE: '0' }, { TEXT: txt('SOFTWARE.SMLAB'), X: num(0) }),
        ],
        [
          blk(
            'esp32_lcd128x32_text',
            { LINE: '2' },
            { TEXT: labelVal('Light %: ', blk('esp32_ldr_read', { PIN: adc })), X: num(0) },
          ),
          waitMs(400),
        ],
      );
    },
  },
  {
    id: 'mod-active-buzzer',
    category: 'kit_output',
    moduleBadge: 'Active Buzzer',
    level: 'basic',
    title: {
      vi: 'Active Buzzer: Phát nhịp còi bíp cảnh báo SOS',
      en: 'Active Buzzer: Timed Alert Beep Pattern',
    },
    description: {
      vi: 'Phát 2 tiếng bíp ngắn (120ms) và 1 tiếng bíp dài (400ms) trên còi chíp chủ động Active Buzzer.',
      en: 'Play two short beeps (120ms) followed by a long alert beep (400ms) on an Active Buzzer.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V/5V, GND → GND, S/IO → chân GPIO đầu ra.',
      en: 'VCC → 3.3V/5V, GND → GND, S/IO → GPIO output pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Active Buzzer SOS Pattern')],
        [
          blk('esp32_active_buzzer_beep', { PIN: p }, { MS: num(120) }),
          waitMs(150),
          blk('esp32_active_buzzer_beep', { PIN: p }, { MS: num(120) }),
          waitMs(150),
          blk('esp32_active_buzzer_beep', { PIN: p }, { MS: num(400) }),
          waitSec(2),
        ],
      );
    },
  },
  {
    id: 'mod-amp-8002b',
    category: 'kit_output',
    moduleBadge: '8002b Audio Amp',
    level: 'intermediate',
    title: {
      vi: '8002b Audio Amplifier: Phát giai điệu Đồ - Rê - Mi - Sol qua loa',
      en: '8002b Audio Amplifier: Play Do - Re - Mi - Sol Melody',
    },
    description: {
      vi: 'Phát chuỗi nốt nhạc C5 (523Hz), D5 (587Hz), E5 (659Hz), G5 (784Hz) trên mạch khuếch đại loa 8002B.',
      en: 'Play musical notes C5 (523Hz), D5 (587Hz), E5 (659Hz), G5 (784Hz) on an 8002b speaker amplifier.',
    },
    wiringNote: {
      vi: 'Cấp nguồn 5V, GND → GND, chân IN/S → chân PWM.',
      en: 'VCC → 5V, GND → GND, IN/S → PWM pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.pwmPins[1]?.value ?? b.pwmPins[0]?.value ?? '4';
      return programLoop(
        [printText('8002B Speaker Melody')],
        [
          blk('esp32_amp8002b_tone', { PIN: p }, { FREQ: num(523), MS: num(250) }),
          blk('esp32_amp8002b_tone', { PIN: p }, { FREQ: num(587), MS: num(250) }),
          blk('esp32_amp8002b_tone', { PIN: p }, { FREQ: num(659), MS: num(250) }),
          blk('esp32_amp8002b_tone', { PIN: p }, { FREQ: num(784), MS: num(450) }),
          blk('esp32_amp8002b_stop', { PIN: p }),
          waitSec(2),
        ],
      );
    },
  },

  // =========================================================================
  // 6. Module Chấp hành & Đóng ngắt (3 modules)
  // =========================================================================
  {
    id: 'mod-relay',
    category: 'kit_actuator',
    moduleBadge: 'Relay Module',
    level: 'basic',
    title: {
      vi: 'Relay Module: Đóng/ngắt tự động thiết bị điện công suất lớn',
      en: 'Relay Module: Automated High-Power Load Switch',
    },
    description: {
      vi: 'Đóng tiếp điểm Rơ-le trong 3 giây (bật bơm/đèn) rồi ngắt 3 giây theo chu kỳ kiểm tra tải.',
      en: 'Close the Relay contacts for 3 seconds and open for 3 seconds to switch an external pump/lamp.',
    },
    wiringNote: {
      vi: 'Relay VCC → 5V, GND → GND, IN/S → chân GPIO đầu ra. Tải đấu nối tiếp qua cổng COM và NO.',
      en: 'Relay VCC → 5V, GND → GND, IN/S → GPIO output. Wire load in series with COM & NO.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Relay Switching Test')],
        [
          blk('esp32_relay_module', { PIN: p, STATE: '1' }),
          printText('Relay ON (Dong mach)'),
          waitSec(3),
          blk('esp32_relay_module', { PIN: p, STATE: '0' }),
          printText('Relay OFF (Ngat mach)'),
          waitSec(3),
        ],
      );
    },
  },
  {
    id: 'mod-motor-130',
    category: 'kit_actuator',
    moduleBadge: '130 DC Fan Motor',
    level: 'intermediate',
    title: {
      vi: '130 Motor: Quạt làm mát thông minh tự bật theo nhiệt độ DHT11',
      en: '130 Motor: Smart Cooling Fan Controlled by Temperature',
    },
    description: {
      vi: 'Quay cánh quạt 130 Motor tốc độ 85% khi nhiệt độ DHT11 > 30°C và tự động dừng quạt khi trời mát.',
      en: 'Spin the 130 DC Fan Motor at 85% forward speed when DHT11 temperature > 30°C, otherwise stop.',
    },
    wiringNote: {
      vi: '130 Motor: VCC → 5V, GND → GND, INA & INB → 2 chân PWM.',
      en: '130 Motor: VCC → 5V, GND → GND, INA & INB → 2 PWM pins.',
    },
    buildWorkspaceState: (b) => {
      const dhtPin = b.digitalOutputPins[0]?.value ?? '2';
      const ina = b.pwmPins[1]?.value ?? '4';
      const inb = b.pwmPins[2]?.value ?? '5';
      return programLoop(
        [printText('Smart Cooling Fan Ready')],
        [
          ifThenElse(
            cmp(blk('esp32_dht_read', { METRIC: 'TEMP', SENSOR: 'DHT11', PIN: dhtPin }), 'GT', 30),
            [blk('esp32_motor130_speed', { INA: ina, INB: inb, DIR: 'FWD' }, { SPEED: num(85) })],
            [blk('esp32_motor130_stop', { INA: ina, INB: inb })],
          ),
          waitSec(1),
        ],
      );
    },
  },

  // =========================================================================
  // Dedicated Displays: LCD 1602 I2C & LCD 2004 I2C
  // =========================================================================
  {
    id: 'mod-lcd1602-i2c',
    category: 'displays',
    moduleBadge: 'LCD 1602 I2C (16×2)',
    level: 'basic',
    title: {
      vi: 'LCD 1602 I2C: Hiển thị Nhiệt độ & Độ ẩm DHT11 lên 2 dòng',
      en: 'LCD 1602 I2C: 2-Line Live Temperature & Humidity Station',
    },
    description: {
      vi: 'Hiển thị trực tiếp Dòng 1 = Nhiệt độ (°C) và Dòng 2 = Độ ẩm (%) trên màn hình LCD 1602 I2C (0x27).',
      en: 'Show live Temperature on Line 1 and Humidity on Line 2 of an LCD 1602 I2C (0x27) display.',
    },
    wiringNote: {
      vi: 'LCD 1602 I2C: VCC → 5V, GND → GND, SDA & SCL → chân I2C mặc định.',
      en: 'LCD 1602 I2C: VCC → 5V, GND → GND, SDA & SCL → board default I2C pins.',
    },
    buildWorkspaceState: (b) => {
      const dhtPin = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [blk('esp32_lcd1602_init', { ADDR: '0x27' })],
        [
          blk(
            'esp32_lcd1602_lines',
            { ADDR: '0x27' },
            {
              LINE1: labelVal('Nhiet do: ', blk('esp32_dht_read', { METRIC: 'TEMP', SENSOR: 'DHT11', PIN: dhtPin })),
              LINE2: labelVal('Do am % : ', blk('esp32_dht_read', { METRIC: 'HUM', SENSOR: 'DHT11', PIN: dhtPin })),
            },
          ),
          waitSec(2),
        ],
      );
    },
  },
  {
    id: 'mod-lcd2004-i2c',
    category: 'displays',
    moduleBadge: 'LCD 2004 I2C (20×4)',
    level: 'intermediate',
    title: {
      vi: 'LCD 2004 I2C: Bảng giám sát trung tâm 4 dòng thông số',
      en: 'LCD 2004 I2C: 4-Line Multi-Sensor Control Dashboard',
    },
    description: {
      vi: 'Hiển thị đồng thời 4 dòng thông tin (Tiêu đề, Nhiệt độ, Ánh sáng, Khoảng cách siêu âm) trên LCD 2004 I2C.',
      en: 'Display a 4-row dashboard (Header, Temperature, Light %, Ultrasonic cm) on a 20×4 I2C LCD.',
    },
    wiringNote: {
      vi: 'LCD 2004 I2C: VCC → 5V, GND → GND, SDA & SCL → chân I2C mặc định.',
      en: 'LCD 2004 I2C: VCC → 5V, GND → GND, SDA & SCL → board default I2C pins.',
    },
    buildWorkspaceState: (b) => {
      const dhtPin = b.digitalOutputPins[0]?.value ?? '2';
      const adc = b.adcPins[0]?.value ?? '32';
      const trig = b.digitalOutputPins[1]?.value ?? '4';
      const echo = availablePin(b.digitalInputPins, 2, [trig]);
      return programLoop(
        [blk('esp32_lcd2004_init', { ADDR: '0x27' })],
        [
          blk(
            'esp32_lcd2004_lines',
            { ADDR: '0x27' },
            {
              LINE1: txt('=== SMLAB 20x4 ==='),
              LINE2: labelVal('Temp (C): ', blk('esp32_dht_read', { METRIC: 'TEMP', SENSOR: 'DHT11', PIN: dhtPin })),
              LINE3: labelVal('Light % : ', blk('esp32_ldr_read', { PIN: adc })),
              LINE4: labelVal('Dist cm : ', blk('esp32_ultrasonic_read', { TRIG: trig, ECHO: echo })),
            },
          ),
          waitSec(1),
        ],
      );
    },
  },
];
