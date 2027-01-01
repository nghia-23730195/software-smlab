import { availablePin } from './samplePins';
import { displayPins, SPI_DISPLAYS } from '../boards/spiDisplays';
import type { SampleProject } from './samples';
import {
  blk,
  cmp,
  ifThenElse,
  num,
  printLabeled,
  printText,
  programLoop,
  txt,
  waitMs,
  waitSec,
} from './sampleHelpers';

export const ADVANCED_MODULE_SAMPLES: SampleProject[] = [
  {
    id: 'oled-096-i2c-text', category: 'displays', moduleBadge: 'SSD1306', level: 'basic',
    title: { vi: 'OLED 0.96″ I2C SSD1306 — hiện chữ', en: '0.96″ I2C SSD1306 OLED — print text' },
    description: { vi: 'Hiện chữ trên OLED 128×64 ở địa chỉ 0x3C.', en: 'Show text on a 128×64 OLED at address 0x3C.' },
    wiringNote: { vi: 'Nối SDA, SCL theo sơ đồ của bo đang chọn.', en: 'Wire SDA and SCL as shown for the selected board.' },
    buildWorkspaceState: () => programLoop([
      blk('esp32_oled_init', { SIZE: '128x64', ADDR: '0x3C' }),
      blk('esp32_oled_text', undefined, { TEXT: txt('SMLab'), X: num(0), Y: num(0) }),
    ], [waitSec(1)]),
  },
  ...Object.entries(SPI_DISPLAYS).map(([model, title]): SampleProject => ({
    id: `spi-display-${model.toLowerCase()}`,
    category: 'displays', moduleBadge: model, level: 'basic',
    title: { vi: title + ' — hiện chữ', en: title + ' — print text' },
    description: {
      vi: 'Hiện chữ SMLab qua SPI. Đối chiếu mã chip với tài liệu của màn hình.',
      en: 'Print SMLab over SPI. Match the controller to your display documentation.',
    },
    wiringNote: {
      vi: 'Nối CLK, DIN, CS, DC, RST như trên khối. Chọn chế độ SPI cho SSD1309. Kiểm tra BL/LED trên màn TFT.',
      en: 'Wire CLK, DIN, CS, DC and RST as shown on the block. Select SPI mode for SSD1309. Check BL/LED on TFT modules.',
    },
    buildWorkspaceState: board => programLoop(
      [blk('esp32_spi_display_text', { MODEL: model, ...displayPins(board) }, { TEXT: txt('SMLab') })],
      [waitSec(1)],
    ),
  })),
  // =========================================================================
  // 1. Nông nghiệp & Thủy canh (6 module families)
  // =========================================================================
  {
    id: 'adv-resistive-soil-probe',
    category: 'adv_agri',
    moduleBadge: 'AO / DO',
    level: 'basic',
    title: {
      vi: 'Độ ẩm đất điện trở (đầu dò hai nhánh)',
      en: 'Resistive soil moisture (two-prong probe)',
    },
    description: {
      vi: 'Xem số đo ADC và độ ẩm ước tính trên Serial Monitor mỗi giây. So sánh số đo trong đất khô và đất ẩm.',
      en: 'Read the raw ADC value and estimated moisture every second in the Serial Monitor. Compare dry and damp soil.',
    },
    wiringNote: {
      vi: 'Nối đầu dò với mạch xanh. VCC → 3V3, GND → GND, AO → chân ADC ghi trên khối (GPIO32 với ESP32 DevKit V1). Để trống DO.',
      en: 'Connect the probe to its interface module. Connect VCC to 3V3, GND to GND and AO to the ADC pin shown on the block (GPIO32 on ESP32 DevKit V1). Leave DO open.',
    },
    buildWorkspaceState: (board) => {
      const pin = board.adcPins[0].value;
      return programLoop(
        [printText('Soil probe ready')],
        [
          printLabeled('ADC: ', blk('esp32_adc_read', { PIN: pin })),
          printLabeled('Soil (%): ', blk('esp32_soil_moisture_read', { PIN: pin, TYPE: 'RESISTIVE' })),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-soil-irrigation',
    category: 'adv_agri',
    moduleBadge: 'Soil Moisture (Cap/Res)',
    level: 'intermediate',
    title: {
      vi: 'Soil Moisture: Tưới cây tự động bằng cảm biến Độ ẩm đất điện dung',
      en: 'Soil Moisture: Auto Irrigation with Capacitive Probe & Relay',
    },
    description: {
      vi: 'Đọc độ ẩm đất chống ăn mòn (0–100%): tự đóng Relay bật máy bơm khi đất khô < 35% và ngắt bơm khi đủ ẩm.',
      en: 'Read capacitive soil moisture (%) and automatically turn ON the water pump Relay when soil drops below 35%.',
    },
    wiringNote: {
      vi: 'Độ ẩm đất AO → chân ADC (3.3V); Relay bơm nước → chân GPIO đầu ra (5V).',
      en: 'Capacitive Soil AO → ADC pin (3.3V); Pump Relay IN → GPIO output (5V).',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const relay = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Auto Smart Irrigation Started')],
        [
          printLabeled('Soil Moisture (%): ', blk('esp32_soil_moisture_read', { PIN: adc, TYPE: 'CAPACITIVE' })),
          ifThenElse(
            cmp(blk('esp32_soil_moisture_read', { PIN: adc, TYPE: 'CAPACITIVE' }), 'LT', 35),
            [blk('esp32_relay_module', { PIN: relay, STATE: '1' }), printText('Dat kho -> BAT MAY BOM')],
            [blk('esp32_relay_module', { PIN: relay, STATE: '0' })],
          ),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-water-level-float',
    category: 'adv_agri',
    moduleBadge: 'Water Level & Float',
    level: 'basic',
    title: {
      vi: 'Water Level & Float Switch: Giám sát mực nước & phao từ chống tràn',
      en: 'Water Level & Float Switch: Tank Overflow Protection',
    },
    description: {
      vi: 'Kết hợp thanh đo mực nước Analog (%) và phao từ Float Switch để ngắt Relay bơm ngay khi bồn đầy.',
      en: 'Monitor analog water depth (%) and cut off the pump Relay when the magnetic float switch triggers.',
    },
    wiringNote: {
      vi: 'Thanh mực nước → chân ADC; Phao từ 2 dây nối giữa chân Digital In và GND.',
      en: 'Water depth sensor → ADC pin; 2-wire Float Switch between Digital In and GND.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const flt = b.digitalInputPins[1]?.value ?? '5';
      const relay = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('Water Tank Monitor Active')],
        [
          printLabeled('Water Level (%): ', blk('esp32_water_level_read', { PIN: adc })),
          ifThenElse(
            blk('esp32_water_float_switch', { PIN: flt }),
            [blk('esp32_relay_module', { PIN: relay, STATE: '0' }), printText('BON DAY! Ngat bom!')],
          ),
          waitMs(500),
        ],
      );
    },
  },
  {
    id: 'adv-ph-sensor',
    category: 'adv_agri',
    moduleBadge: 'PH Sensor (0–14)',
    level: 'intermediate',
    title: {
      vi: 'PH Sensor: Giám sát độ pH dung dịch thủy canh & hồ cá',
      en: 'PH Sensor: Hydroponic & Aquarium pH Monitor',
    },
    description: {
      vi: 'Đo độ axit/kiềm pH (0–14) từ điện cực PH-4502C và cảnh báo khi nước quá chua (pH < 5.5).',
      en: 'Read solution pH (0.0–14.0) via PH-4502C probe and alert when water becomes overly acidic (pH < 5.5).',
    },
    wiringNote: {
      vi: 'Module PH-4502C: VCC → 5V, GND → GND, PO → chân ADC.',
      en: 'PH-4502C board: VCC → 5V, GND → GND, PO → ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('Hydroponic pH Meter Ready')],
        [
          printLabeled('Water pH: ', blk('esp32_ph_read', { PIN: adc })),
          ifThenElse(cmp(blk('esp32_ph_read', { PIN: adc }), 'LT', 5.5), [printText('Canh bao: Nuoc axit thap!')]),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-tds-ec',
    category: 'adv_agri',
    moduleBadge: 'TDS / EC Sensor',
    level: 'intermediate',
    title: {
      vi: 'TDS / EC Sensor: Đo nồng độ dinh dưỡng thủy canh ppm & µS/cm',
      en: 'TDS / EC Sensor: Nutrient Concentration & Conductivity',
    },
    description: {
      vi: 'Đọc đồng thời tổng chất rắn hòa tan TDS (ppm) và độ dẫn điện dinh dưỡng EC (µS/cm) của bể thủy canh.',
      en: 'Measure both Total Dissolved Solids (ppm) and Electrical Conductivity EC (µS/cm) of nutrient water.',
    },
    wiringNote: {
      vi: 'TDS Meter: VCC → 3.3V/5V, GND → GND, A (Analog) → chân ADC.',
      en: 'TDS Meter: VCC → 3.3V/5V, GND → GND, A → selected ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('TDS & EC Nutrient Monitor')],
        [
          printLabeled('TDS (ppm): ', blk('esp32_tds_read', { UNIT: 'TDS', PIN: adc })),
          printLabeled('EC (uS/cm): ', blk('esp32_tds_read', { UNIT: 'EC', PIN: adc })),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-turbidity',
    category: 'adv_agri',
    moduleBadge: 'Turbidity Sensor',
    level: 'basic',
    title: {
      vi: 'Turbidity Sensor: Kiểm tra độ đục của nước lọc / ao nuôi',
      en: 'Turbidity Sensor: Water Clarity & Cloudiness Monitor',
    },
    description: {
      vi: 'Đo phần trăm độ đục quang học trong nước (0% = nước trong, 100% = rất đục) để cảnh báo thay lọc.',
      en: 'Measure optical water cloudiness (0% = crystal clear, 100% = muddy) and warn above 50%.',
    },
    wiringNote: {
      vi: 'Gạt công tắc trên mạch Turbidity sang chế độ A (Analog); AO → chân ADC.',
      en: 'Switch Turbidity adapter to A (Analog) mode; connect AO → ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('Water Turbidity Monitor')],
        [
          printLabeled('Turbidity (%): ', blk('esp32_turbidity_read', { PIN: adc })),
          ifThenElse(cmp(blk('esp32_turbidity_read', { PIN: adc }), 'GT', 50), [printText('Nuoc duc - Can loc nuoc!')]),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-water-flow',
    category: 'adv_agri',
    moduleBadge: 'YF-S201 Water Flow',
    level: 'intermediate',
    title: {
      vi: 'Water Flow (YF-S201): Đồng hồ đo lưu lượng nước trong ống',
      en: 'Water Flow (YF-S201): Pipe Liquid Flow Rate Meter (L/min)',
    },
    description: {
      vi: 'Đếm tần số xung cánh quạt Hall của cảm biến YF-S201 để tính lưu lượng dòng chảy theo Lít/phút.',
      en: 'Sample Hall-effect rotor pulses from a YF-S201 inline flow sensor to compute Liters/minute.',
    },
    wiringNote: {
      vi: 'Dây Đỏ → 5V, Dây Đen → GND, Dây Vàng (Xung) → chân Digital In.',
      en: 'Red → 5V, Black → GND, Yellow (Pulse) → Digital Input pin.',
    },
    buildWorkspaceState: (b) => {
      const p = b.digitalInputPins[1]?.value ?? '5';
      return programLoop(
        [printText('YF-S201 Flow Meter Started')],
        [printLabeled('Flow Rate (L/min): ', blk('esp32_water_flow_read', { PIN: p })), waitMs(500)],
      );
    },
  },

  // =========================================================================
  // 2. Thời tiết, Khí & Bụi nâng cao
  // =========================================================================
  {
    id: 'adv-bme280-bmp',
    category: 'adv_weather',
    moduleBadge: 'BMP180 / BMP280 / BME280',
    level: 'intermediate',
    title: {
      vi: 'BME280 / BMP280 / BMP180: Trạm khí tượng Áp suất, Độ cao & Nhiệt ẩm',
      en: 'BME280 / BMP280 / BMP180: Barometric Weather & Altitude Station',
    },
    description: {
      vi: 'Đọc đầy đủ Nhiệt độ (°C), Độ ẩm (%), Áp suất khí quyển (hPa) và Độ cao so với mực nước biển (m) qua I2C.',
      en: 'Read Temperature (°C), Humidity (%), Barometric Pressure (hPa), and Altitude (m) over I2C.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, SDA & SCL → chân I2C mặc định (địa chỉ 0x76 hoặc 0x77).',
      en: 'VCC → 3.3V, GND → GND, SDA & SCL → default I2C pins (0x76 or 0x77).',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('BME280 Weather Station Ready')],
        [
          printLabeled('Temp (C): ', blk('esp32_bme280_read', { METRIC: 'TEMP', ADDR: '0x76' })),
          printLabeled('Hum (%): ', blk('esp32_bme280_read', { METRIC: 'HUM', ADDR: '0x76' })),
          printLabeled('Press (hPa): ', blk('esp32_bme280_read', { METRIC: 'PRESSURE', ADDR: '0x76' })),
          printLabeled('Altitude (m): ', blk('esp32_bme280_read', { METRIC: 'ALTITUDE', ADDR: '0x76' })),
          waitSec(2),
        ],
      ),
  },
  {
    id: 'adv-aht20-sht31',
    category: 'adv_weather',
    moduleBadge: 'AHT20 / SHT31',
    level: 'intermediate',
    title: {
      vi: 'AHT20 & SHT31: Cảm biến nhiệt ẩm công nghiệp chính xác cao I2C',
      en: 'AHT20 & SHT31: Precision I2C Temperature & Humidity',
    },
    description: {
      vi: 'Đọc nhiệt độ và độ ẩm độ phân giải cao từ cảm biến số AHT10/AHT20 (0x38).',
      en: 'Read high-resolution temperature and humidity from an AHT10/AHT20 (0x38) digital I2C sensor.',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, SDA & SCL → chân I2C.',
      en: 'VCC → 3.3V, GND → GND, SDA & SCL → board I2C pins.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('AHT20 Precision Sensor Ready')],
        [
          printLabeled('AHT20 Temp (C): ', blk('esp32_aht20_read', { METRIC: 'TEMP' })),
          printLabeled('AHT20 Hum (%): ', blk('esp32_aht20_read', { METRIC: 'HUM' })),
          waitSec(1),
        ],
      ),
  },
  {
    id: 'adv-mq4-mq7-mq135',
    category: 'adv_weather',
    moduleBadge: 'MQ-4 / MQ-7 / MQ-135',
    level: 'intermediate',
    title: {
      vi: 'MQ-4 / MQ-7 / MQ-135: Trạm giám sát Khí Metan CH4, Khí độc CO & Không khí',
      en: 'MQ-4 / MQ-7 / MQ-135: Methane, Carbon Monoxide & Air Quality',
    },
    description: {
      vi: 'Đo nồng độ khí Metan (MQ-4), khí độc CO (MQ-7) và chất lượng không khí NH3/CO2 (MQ-135).',
      en: 'Monitor Methane CH4 (MQ-4), Carbon Monoxide CO (MQ-7), and general Air Pollution (MQ-135).',
    },
    wiringNote: {
      vi: 'Cấp nguồn 5V cho bộ sấy các cảm biến MQ; nối AO từng cảm biến vào các chân ADC.',
      en: 'Power MQ heaters from 5V; connect each AO output to an ADC input pin.',
    },
    buildWorkspaceState: (b) => {
      const a0 = b.adcPins[0]?.value ?? '32';
      const a1 = b.adcPins[1]?.value ?? a0;
      const a2 = b.adcPins[2]?.value ?? a0;
      return programLoop(
        [printText('Multi-Gas Safety Monitor (CH4 / CO / Air)')],
        [
          printLabeled('MQ-4 CH4 (%): ', blk('esp32_mq4_methane_read', { PIN: a0 })),
          printLabeled('MQ-7 CO (%): ', blk('esp32_mq7_co_read', { PIN: a1 })),
          printLabeled('MQ-135 Air (%): ', blk('esp32_mq135_air_read', { PIN: a2 })),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-ccs811',
    category: 'adv_weather',
    moduleBadge: 'CCS811 eCO2 / TVOC',
    level: 'intermediate',
    title: {
      vi: 'CCS811: Đo nồng độ khí CO2 tương đương (ppm) & hợp chất bay hơi TVOC',
      en: 'CCS811: Indoor eCO2 (ppm) & TVOC (ppb) Air Monitor',
    },
    description: {
      vi: 'Giám sát độ thông thoáng phòng kín qua chỉ số eCO2 (ppm) và khí hữu cơ TVOC (ppb) trên bus I2C (0x5A).',
      en: 'Track indoor ventilation quality via eCO2 (ppm) and Total VOC (ppb) over I2C (0x5A).',
    },
    wiringNote: {
      vi: 'VCC → 3.3V, GND → GND, WAKE → nối xuống GND, SDA & SCL → chân I2C.',
      en: 'VCC → 3.3V, GND → GND, WAKE → tie to GND, SDA & SCL → I2C pins.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('CCS811 Indoor Air Monitor')],
        [
          printLabeled('eCO2 (ppm): ', blk('esp32_ccs811_read', { METRIC: 'CO2', ADDR: '0x5A' })),
          printLabeled('TVOC (ppb): ', blk('esp32_ccs811_read', { METRIC: 'TVOC', ADDR: '0x5A' })),
          waitSec(1),
        ],
      ),
  },
  {
    id: 'adv-pms5003-dust',
    category: 'adv_weather',
    moduleBadge: 'PMS5003 & GP2Y1010 PM2.5',
    level: 'iot',
    title: {
      vi: 'PMS5003 Laser Dust: Trạm đo bụi mịn PM1.0, PM2.5 & PM10 (µg/m³)',
      en: 'PMS5003 Laser Dust: PM1.0, PM2.5 & PM10 Air Quality Index',
    },
    description: {
      vi: 'Đọc mật độ bụi mịn PM1.0, PM2.5 và PM10 từ cảm biến Laser PMS5003 (UART) và cảnh báo khi PM2.5 > 35 µg/m³.',
      en: 'Read PM1.0, PM2.5, and PM10 (µg/m³) from a PMS5003 UART laser dust sensor and warn when PM2.5 > 35.',
    },
    wiringNote: {
      vi: 'PMS5003 VCC → 5V, GND → GND, TX cảm biến → chân RX vi điều khiển (logic 3.3V an toàn).',
      en: 'PMS5003 VCC → 5V, GND → GND, PMS TX → MCU RX pin (3.3V logic).',
    },
    buildWorkspaceState: (b) => {
      const rx = b.digitalInputPins[2]?.value ?? '16';
      const tx = b.digitalOutputPins[2]?.value ?? '17';
      return programLoop(
        [printText('PMS5003 PM2.5/PM10 Station')],
        [
          printLabeled('PM2.5 (ug/m3): ', blk('esp32_pms5003_read', { METRIC: 'PM25', RX: rx, TX: tx })),
          printLabeled('PM10  (ug/m3): ', blk('esp32_pms5003_read', { METRIC: 'PM10', RX: rx, TX: tx })),
          ifThenElse(
            cmp(blk('esp32_pms5003_read', { METRIC: 'PM25', RX: rx, TX: tx }), 'GT', 35),
            [blk('esp32_builtin_led', { STATE: 'ON' }), printText('Canh bao Bui min PM2.5 cao!')],
            [blk('esp32_builtin_led', { STATE: 'OFF' })],
          ),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-uv-bh1750',
    category: 'adv_weather',
    moduleBadge: 'UV ML8511 & BH1750 Lux',
    level: 'intermediate',
    title: {
      vi: 'UV (ML8511/GUVA-S12SD) & BH1750: Đo tia cực tím UV & độ rọi Lux',
      en: 'UV Sensor & BH1750: Sunlight UV Index & Digital Illuminance (Lux)',
    },
    description: {
      vi: 'Đo đồng thời độ sáng kỹ thuật số chính xác (Lux) qua BH1750 và chỉ số tia tử ngoại UV (0–15).',
      en: 'Measure precise illuminance in Lux via I2C BH1750 alongside analog UV Index (0–15).',
    },
    wiringNote: {
      vi: 'BH1750 nối I2C (SDA, SCL); Cảm biến UV ML8511/GUVA-S12SD nối chân ADC.',
      en: 'BH1750 → I2C SDA/SCL; UV Sensor OUT → ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('Sunlight Lux & UV Monitor')],
        [
          printLabeled('Light (Lux): ', blk('esp32_bh1750_read', { ADDR: '0x23' })),
          printLabeled('UV Index: ', blk('esp32_uv_read', { PIN: adc })),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-raindrop-clothesline',
    category: 'adv_weather',
    moduleBadge: 'Raindrop Sensor',
    level: 'intermediate',
    title: {
      vi: 'Raindrop Sensor: Giàn phơi đồ tự động thu vào khi trời mưa',
      en: 'Raindrop Sensor: Smart Auto-Retracting Clothesline',
    },
    description: {
      vi: 'Phát hiện hạt mưa trên tấm Raindrop để tự động xoay Servo thu giàn phơi về 0° và đẩy ra 180° khi tạnh mưa.',
      en: 'Retract a Servo clothesline to 0° when the Raindrop sensor detects rain, and extend to 180° when dry.',
    },
    wiringNote: {
      vi: 'Raindrop DO → chân Digital In, AO → chân ADC; Servo 9G → chân PWM (5V).',
      en: 'Raindrop DO → Digital In, AO → ADC pin; Servo → PWM pin (5V).',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const rainDo = b.digitalInputPins[1]?.value ?? '5';
      const srv = b.pwmPins[1]?.value ?? '4';
      return programLoop(
        [printText('Smart Raindrop Clothesline Ready')],
        [
          printLabeled('Rain Wetness (%): ', blk('esp32_raindrop_analog', { PIN: adc })),
          ifThenElse(
            blk('esp32_raindrop_digital', { PIN: rainDo }),
            [blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(0) }), printText('Troi MUA -> Thu gian phoi!')],
            [blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(180) })],
          ),
          waitMs(600),
        ],
      );
    },
  },

  // =========================================================================
  // 3. Y tế & Sinh trắc học (Medical & Biometrics)
  // =========================================================================
  {
    id: 'adv-pulse-max30102',
    category: 'adv_med',
    moduleBadge: 'XD-58C / MAX30100 / MAX30102',
    level: 'intermediate',
    title: {
      vi: 'XD-58C & MAX30102: Đo nhịp tim quang học (BPM) & xung SpO2',
      en: 'XD-58C & MAX30102: Heart Rate (BPM) & PPG Oximeter Monitor',
    },
    description: {
      vi: 'Đọc nhịp tim ước tính (BPM) từ đầu ngón tay trên XD-58C cùng kênh xung hồng ngoại IR từ MAX30102.',
      en: 'Read fingertip Heart Rate (BPM) from XD-58C and optical IR pulse waveform from MAX30102 (I2C 0x57).',
    },
    wiringNote: {
      vi: 'XD-58C S → chân ADC (3.3V); MAX30100/MAX30102 → chân I2C SDA & SCL.',
      en: 'XD-58C Signal → ADC pin (3.3V); MAX30100/30102 → I2C SDA & SCL.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('Heart Rate & PPG Bio-Monitor')],
        [
          printLabeled('Heart Rate (BPM): ', blk('esp32_pulse_xd58c_read', { MODE: 'BPM', PIN: adc })),
          printLabeled('MAX30102 IR PPG: ', blk('esp32_max30102_read', { CH: 'IR' })),
          waitMs(300),
        ],
      );
    },
  },
  {
    id: 'adv-fingerprint-door',
    category: 'adv_med',
    moduleBadge: 'AS608 / R307 Fingerprint',
    level: 'iot',
    title: {
      vi: 'AS608 / R307: Khóa cửa vân tay quang học mở chốt Servo',
      en: 'AS608 / R307: Optical Fingerprint Smart Door Lock',
    },
    description: {
      vi: 'Quét vân tay trên đầu đọc quang học AS608/R307: nếu khớp vân tay hợp lệ, in mã ID và mở chốt Servo 90° trong 3 giây.',
      en: 'Match finger on AS608/R307 UART reader: unlock Servo latch to 90° for 3s when enrolled finger matches.',
    },
    wiringNote: {
      vi: 'AS608 cấp 3.3V, đấu chéo TX cảm biến → RX mạch, RX cảm biến → TX mạch (UART 57600).',
      en: 'AS608 VCC → 3.3V, cross-wire sensor TX → MCU RX, sensor RX → MCU TX.',
    },
    buildWorkspaceState: (b) => {
      const rx = b.digitalInputPins[2]?.value ?? '16';
      const tx = availablePin(b.digitalOutputPins, 2, [rx]);
      const srv = availablePin(b.pwmPins, 1, [rx, tx]);
      return programLoop(
        [blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(0) }), printText('Fingerprint Smart Lock Ready')],
        [
          ifThenElse(blk('esp32_fingerprint_detected', { RX: rx, TX: tx }), [
            printLabeled('Welcome Finger ID #', blk('esp32_fingerprint_check', { RX: rx, TX: tx })),
            blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(90) }),
            waitSec(3),
            blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(0) }),
          ]),
          waitMs(250),
        ],
      );
    },
  },
  {
    id: 'adv-emg-bionic-hand',
    category: 'adv_med',
    moduleBadge: 'EMG Muscle Sensor',
    level: 'intermediate',
    title: {
      vi: 'EMG Muscle Sensor: Tay Robot sinh học gập theo lực gồng cơ bắp',
      en: 'EMG Muscle Sensor: Bionic Prosthetic Hand Servo Control',
    },
    description: {
      vi: 'Đo điện cơ bắp tay sEMG (0–100%): khi gồng cơ vượt ngưỡng 45%, bàn tay Servo tự gập lại 150°.',
      en: 'Read skeletal muscle EMG activity (0–100%) and close a bionic Servo gripper to 150° when flexing > 45%.',
    },
    wiringNote: {
      vi: 'Dán điện cực EMG lên cơ cẳng tay; ngõ ra SIG nối chân ADC, Servo nối chân PWM.',
      en: 'Place EMG pads on forearm muscle; connect EMG SIG → ADC pin, Servo → PWM pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      const srv = b.pwmPins[1]?.value ?? '4';
      return programLoop(
        [printText('Bionic EMG Hand Controller')],
        [
          printLabeled('EMG Muscle (%): ', blk('esp32_emg_muscle_read', { PIN: adc })),
          ifThenElse(
            cmp(blk('esp32_emg_muscle_read', { PIN: adc }), 'GT', 45),
            [blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(150) })],
            [blk('esp32_servo_angle', { PIN: srv }, { ANGLE: num(15) })],
          ),
          waitMs(100),
        ],
      );
    },
  },
  {
    id: 'adv-mlx90614-fever',
    category: 'adv_med',
    moduleBadge: 'MLX90614 IR Temp',
    level: 'intermediate',
    title: {
      vi: 'MLX90614: Nhiệt kế hồng ngoại đo thân nhiệt không tiếp xúc',
      en: 'MLX90614: Non-Contact Infrared Forehead Thermometer',
    },
    description: {
      vi: 'Đo thân nhiệt từ xa không tiếp xúc (I2C 0x5A) và hú còi cảnh báo sốt nếu nhiệt độ vượt 37.5°C.',
      en: 'Measure non-contact forehead/object temperature (°C) over I2C (0x5A) and beep fever alert above 37.5°C.',
    },
    wiringNote: {
      vi: 'MLX90614: VCC → 3.3V, GND → GND, SDA & SCL → chân I2C.',
      en: 'MLX90614: VCC → 3.3V, GND → GND, SDA & SCL → board I2C pins.',
    },
    buildWorkspaceState: (b) => {
      const buz = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('MLX90614 IR Thermometer Ready')],
        [
          printLabeled('Body/Object (C): ', blk('esp32_mlx90614_read', { TARGET: 'OBJ' })),
          printLabeled('Ambient (C): ', blk('esp32_mlx90614_read', { TARGET: 'AMB' })),
          ifThenElse(cmp(blk('esp32_mlx90614_read', { TARGET: 'OBJ' }), 'GT', 37.5), [
            blk('esp32_active_buzzer_beep', { PIN: buz }, { MS: num(300) }),
            printText('CANH BAO NHIET DO CAO > 37.5C!'),
          ]),
          waitMs(800),
        ],
      );
    },
  },

  // =========================================================================
  // 4. Robot, Định vị & Đo lường chính xác
  // =========================================================================
  {
    id: 'adv-mpu6050-9250',
    category: 'adv_robot',
    moduleBadge: 'MPU6050 / MPU9250 IMU',
    level: 'intermediate',
    title: {
      vi: 'MPU6050 / MPU9250: Đo góc cân bằng Pitch, Roll & từ kế 9 trục',
      en: 'MPU6050 / MPU9250: 9-Axis Pitch, Roll & IMU Telemetry',
    },
    description: {
      vi: 'Tính góc nghiêng Pitch (°), Roll (°) và vận tốc góc con quay hồi chuyển cho robot tự cân bằng / drone.',
      en: 'Stream Pitch (°), Roll (°), and gyroscope angular velocity for self-balancing robots and drones.',
    },
    wiringNote: {
      vi: 'MPU6050 / MPU9250: VCC → 3.3V, GND → GND, SDA & SCL → chân I2C (0x68).',
      en: 'MPU6050 / MPU9250: VCC → 3.3V, GND → GND, SDA & SCL → I2C pins (0x68).',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('9-Axis IMU Attitude Telemetry')],
        [
          printLabeled('Pitch (deg): ', blk('esp32_mpu9250_read', { METRIC: 'PITCH' })),
          printLabeled('Roll  (deg): ', blk('esp32_mpu9250_read', { METRIC: 'ROLL' })),
          printLabeled('Gyro Z (d/s): ', blk('esp32_mpu6050_read', { METRIC: 'GZ' })),
          waitMs(250),
        ],
      ),
  },
  {
    id: 'adv-compass-hmc-qmc',
    category: 'adv_robot',
    moduleBadge: 'HMC5883L / QMC5883L',
    level: 'intermediate',
    title: {
      vi: 'HMC5883L / QMC5883L: La bàn số xác định góc hướng Bắc (0–360°)',
      en: 'HMC5883L / QMC5883L: 3-Axis Digital Compass Heading',
    },
    description: {
      vi: 'Đọc góc phương vị la bàn (0–360°) từ từ kế 3 trục để điều hướng xe tự hành AGV / thuyền robot.',
      en: 'Read 0–360° magnetic heading from a 3-axis digital compass for autonomous robot navigation.',
    },
    wiringNote: {
      vi: 'QMC5883L dùng địa chỉ 0x0D; HMC5883L dùng địa chỉ 0x1E trên bus I2C.',
      en: 'QMC5883L uses I2C 0x0D; Honeywell HMC5883L uses I2C 0x1E.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('Digital Compass Heading Ready')],
        [
          printLabeled('QMC5883 Heading (deg): ', blk('esp32_qmc5883_read', { METRIC: 'HEADING' })),
          printLabeled('HMC5883 Heading (deg): ', blk('esp32_hmc5883l_read', { METRIC: 'HEADING' })),
          waitMs(400),
        ],
      ),
  },
  {
    id: 'adv-gps-neo6m',
    category: 'adv_robot',
    moduleBadge: 'GPS NEO-6M / NEO-7M',
    level: 'iot',
    title: {
      vi: 'GPS (NEO-6M / NEO-7M): Định vị tọa độ vệ tinh Vĩ độ, Kinh độ & Tốc độ',
      en: 'GPS (NEO-6M / NEO-7M): Live Latitude, Longitude & Speed Tracker',
    },
    description: {
      vi: 'Giải mã chuỗi NMEA từ module vệ tinh GPS để lấy Vĩ độ, Kinh độ và vận tốc di chuyển (km/h).',
      en: 'Parse UART NMEA sentences from a NEO-6M / NEO-7M GPS receiver for Latitude, Longitude, and km/h speed.',
    },
    wiringNote: {
      vi: 'Đấu chéo UART 9600: chân TX của GPS nối vào chân RX của vi điều khiển. Đặt ăng-ten hướng ra trời thoáng.',
      en: 'Cross-wire UART 9600: GPS TX → MCU RX, GPS RX → MCU TX. Place ceramic antenna under open sky.',
    },
    buildWorkspaceState: (b) => {
      const rx = b.digitalInputPins[2]?.value ?? '16';
      const tx = b.digitalOutputPins[2]?.value ?? '17';
      return programLoop(
        [printText('GPS Satellite Tracker Acquiring...')],
        [
          printLabeled('Lat: ', blk('esp32_gps_read', { METRIC: 'LAT', RX: rx, TX: tx })),
          printLabeled('Lon: ', blk('esp32_gps_read', { METRIC: 'LON', RX: rx, TX: tx })),
          printLabeled('Speed (km/h): ', blk('esp32_gps_read', { METRIC: 'SPEED', RX: rx, TX: tx })),
          waitSec(2),
        ],
      );
    },
  },
  {
    id: 'adv-vl53l0x-laser',
    category: 'adv_robot',
    moduleBadge: 'VL53L0X Laser ToF',
    level: 'intermediate',
    title: {
      vi: 'VL53L0X Time-of-Flight: Thước đo khoảng cách tia Laser chính xác mm',
      en: 'VL53L0X Time-of-Flight: Millimeter Laser Distance Ruler',
    },
    description: {
      vi: 'Đo khoảng cách chính xác tới từng milimet bằng thời gian bay của xung Laser vô hình (I2C 0x29).',
      en: 'Measure millimeter-accurate distance using a VL53L0X Time-of-Flight laser ranging sensor (I2C 0x29).',
    },
    wiringNote: {
      vi: 'VL53L0X: VCC → 3.3V/5V, GND → GND, SDA & SCL → chân I2C.',
      en: 'VL53L0X: VCC → 3.3V/5V, GND → GND, SDA & SCL → I2C pins.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('VL53L0X Laser Ruler Ready')],
        [printLabeled('Laser Distance (mm): ', blk('esp32_vl53l0x_read')), waitMs(250)],
      ),
  },
  {
    id: 'adv-hx711-loadcell',
    category: 'adv_robot',
    moduleBadge: 'Load Cell + HX711',
    level: 'intermediate',
    title: {
      vi: 'Load Cell + HX711: Cân điện tử kỹ thuật số độ phân giải 24-bit',
      en: 'Load Cell + HX711: 24-Bit Digital Weighing Scale',
    },
    description: {
      vi: 'Đọc giá trị cầu điện trở Load Cell qua chip khuếch đại cân 24-bit HX711 để đo khối lượng vật nặng.',
      en: 'Read 24-bit strain-gauge bridge data from an HX711 Load Cell amplifier for precision weighing.',
    },
    wiringNote: {
      vi: 'Loadcell nối E+/E-/A-/A+ vào HX711; HX711 VCC → 3.3V, DT → Digital In, SCK → Digital Out.',
      en: 'Wire Load Cell bridge to HX711; connect HX711 DT → Digital In, SCK → Digital Out.',
    },
    buildWorkspaceState: (b) => {
      const dt = b.digitalInputPins[1]?.value ?? '5';
      const sck = b.digitalOutputPins[1]?.value ?? '4';
      return programLoop(
        [printText('HX711 24-Bit Scale Ready')],
        [printLabeled('HX711 Raw Weight: ', blk('esp32_hx711_read', { DT: dt, SCK: sck })), waitMs(400)],
      );
    },
  },
  {
    id: 'adv-color-tcs',
    category: 'adv_robot',
    moduleBadge: 'TCS3200 / TCS34725 Color',
    level: 'intermediate',
    title: {
      vi: 'TCS34725 & TCS3200: Nhận diện & phân loại màu sắc sản phẩm RGB',
      en: 'TCS34725 & TCS3200: RGB Object Color Classifier',
    },
    description: {
      vi: 'Đọc 3 thành phần màu Đỏ (R), Xanh lá (G), Xanh dương (B) (0–255) của vật thể đặt trước ống kính cảm biến màu.',
      en: 'Extract normalized Red, Green, and Blue (0–255) color channels of objects for conveyor sorting.',
    },
    wiringNote: {
      vi: 'TCS34725 dùng I2C (0x29). Nếu dùng TCS3200, chọn khối TCS3200 nối chân S2, S3 và OUT.',
      en: 'TCS34725 connects via I2C (0x29); TCS3200 connects via S2, S3, and OUT frequency pins.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [printText('RGB Color Classifier Ready')],
        [
          printLabeled('Red (0-255): ', blk('esp32_tcs34725_read', { CHANNEL: 'R' })),
          printLabeled('Green (0-255): ', blk('esp32_tcs34725_read', { CHANNEL: 'G' })),
          printLabeled('Blue (0-255): ', blk('esp32_tcs34725_read', { CHANNEL: 'B' })),
          waitMs(500),
        ],
      ),
  },

  // =========================================================================
  // 5. Công nghiệp, Điện năng & Wi-Fi Hotspot
  // =========================================================================
  {
    id: 'adv-acs712-ina219',
    category: 'adv_ind',
    moduleBadge: 'ACS712 & INA219 Power',
    level: 'intermediate',
    title: {
      vi: 'ACS712 & INA219: Đồng hồ đo Dòng điện AC/DC, Áp & Công suất tiêu thụ',
      en: 'ACS712 & INA219: AC/DC Current & Wattage Power Meter',
    },
    description: {
      vi: 'Đo dòng tải xoay chiều AC RMS qua ACS712 cùng điện áp Bus (V), dòng DC (mA) và công suất (mW) qua INA219.',
      en: 'Monitor AC RMS current on ACS712 alongside DC Bus Voltage (V), Current (mA), and Power (mW) on INA219.',
    },
    wiringNote: {
      vi: 'INA219 nối I2C (0x40) mắc nối tiếp VIN+/VIN- với tải DC; ACS712 OUT nối chân ADC.',
      en: 'INA219 → I2C (0x40); ACS712 OUT → ADC pin.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('Power & Current Analyzer Ready')],
        [
          printLabeled('AC Current (A RMS): ', blk('esp32_acs712_ac_read', { SENS: '185', PIN: adc })),
          printLabeled('DC Bus (V): ', blk('esp32_ina219_read', { METRIC: 'VOLT' })),
          printLabeled('DC Power (mW): ', blk('esp32_ina219_read', { METRIC: 'POW' })),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-zmpt101b-ac',
    category: 'adv_ind',
    moduleBadge: 'ZMPT101B AC 220V',
    level: 'iot',
    title: {
      vi: 'ZMPT101B: Giám sát sụt áp điện lưới xoay chiều AC 220V RMS',
      en: 'ZMPT101B: AC 220V Mains RMS Voltage & Brownout Monitor',
    },
    description: {
      vi: 'Đo điện áp hiệu dụng lưới điện xoay chiều (V AC RMS) qua biến áp cách ly ZMPT101B và cảnh báo khi sụt áp < 195V.',
      en: 'Measure isolated AC mains RMS voltage (0–250V) via ZMPT101B and warn on brownout (< 195V AC).',
    },
    wiringNote: {
      vi: 'AN TOÀN ĐIỆN: Ngắt cầu dao điện 220V trước khi đấu cọc sơ cấp L/N của ZMPT101B! Ngõ ra OUT nối ADC.',
      en: 'SAFETY: Turn OFF AC mains breaker before wiring ZMPT101B primary L/N terminals! OUT → ADC.',
    },
    buildWorkspaceState: (b) => {
      const adc = b.adcPins[0]?.value ?? '32';
      return programLoop(
        [printText('ZMPT101B AC Mains Monitor')],
        [
          printLabeled('AC Mains (V RMS): ', blk('esp32_zmpt101b_read', { PIN: adc })),
          ifThenElse(cmp(blk('esp32_zmpt101b_read', { PIN: adc }), 'LT', 195), [
            printText('Canh bao: Dien luoi sut ap thap!'),
          ]),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-lj12a3-ljc18a3',
    category: 'adv_ind',
    moduleBadge: 'LJ12A3 & LJC18A3 Prox',
    level: 'intermediate',
    title: {
      vi: 'LJ12A3 & LJC18A3: Phân loại phôi Kim loại & Phi kim trên băng chuyền',
      en: 'LJ12A3 & LJC18A3: Industrial Metal vs Non-Metal Conveyor Sorter',
    },
    description: {
      vi: 'Kết hợp tiệm cận từ LJ12A3 (chỉ bắt kim loại) và tiệm cận điện dung LJC18A3 (bắt cả nhựa/gỗ/chất lỏng).',
      en: 'Combine inductive LJ12A3 (metal only) and capacitive LJC18A3 (plastic/wood/liquid/metal) proximity sensors.',
    },
    wiringNote: {
      vi: 'Cấp 6–24V DC cho cảm biến công nghiệp; dây Đen ngõ ra NPN BẮT BUỘC qua opto PC817 / hạ áp về 3.3V!',
      en: 'Supply 6–24V DC to industrial sensors; step down Black NPN signal via PC817 optocoupler to 3.3V!',
    },
    buildWorkspaceState: (b) => {
      const pMetal = b.digitalInputPins[1]?.value ?? '5';
      const pCap = b.digitalInputPins[2]?.value ?? '18';
      return programLoop(
        [printText('Industrial Conveyor Proximity Sorter')],
        [
          ifThenElse(blk('esp32_lj12a3_inductive', { PIN: pMetal, TYPE: 'NPN' }), [
            printText('LJ12A3: Phat hien phoi KIM LOAI!'),
          ]),
          ifThenElse(blk('esp32_ljc18a3_capacitive', { PIN: pCap, TYPE: 'NPN' }), [
            printText('LJC18A3: Co vat the / muc chat long!'),
          ]),
          waitMs(200),
        ],
      );
    },
  },
  {
    id: 'adv-rcwl-sw420',
    category: 'adv_ind',
    moduleBadge: 'RCWL-0516 & SW-420',
    level: 'intermediate',
    title: {
      vi: 'RCWL-0516 & SW-420: Hệ thống an ninh Radar vi ba & Chống đập phá',
      en: 'RCWL-0516 & SW-420: Microwave Radar & Anti-Tamper Vibration Alarm',
    },
    description: {
      vi: 'Giám sát kép bằng sóng vi ba xuyên vật cản RCWL-0516 và cảm biến chấn động SW-420 / SW-18010P.',
      en: 'Dual-zone security alarm combining Doppler microwave radar (RCWL-0516) and shock sensor (SW-420).',
    },
    wiringNote: {
      vi: 'RCWL-0516 VIN → 5V, OUT → Digital In 1; SW-420 DO → Digital In 2.',
      en: 'RCWL-0516 VIN → 5V, OUT → Digital In 1; SW-420 DO → Digital In 2.',
    },
    buildWorkspaceState: (b) => {
      const pRadar = b.digitalInputPins[1]?.value ?? '5';
      const pVib = b.digitalInputPins[2]?.value ?? '18';
      const buz = availablePin(b.digitalOutputPins, 1, [pRadar, pVib]);
      return programLoop(
        [printText('Dual Radar + Vibration Security Armed')],
        [
          ifThenElse(blk('esp32_radar_motion', { PIN: pRadar }), [printText('Radar vi ba: Phat hien xam nhap!')]),
          ifThenElse(blk('esp32_vibration_sensor', { PIN: pVib }), [
            blk('esp32_active_buzzer_beep', { PIN: buz }, { MS: num(300) }),
            printText('SW-420: Canh bao rung chan manh!'),
          ]),
          waitMs(150),
        ],
      );
    },
  },
  {
    id: 'adv-max6675-kiln',
    category: 'adv_ind',
    moduleBadge: 'MAX6675 K-Type (1024°C)',
    level: 'intermediate',
    title: {
      vi: 'MAX6675 Thermocouple: Giám sát nhiệt độ lò nung công nghiệp (0–1024°C)',
      en: 'MAX6675 Thermocouple: High-Temp Industrial Kiln Monitor (0–1024°C)',
    },
    description: {
      vi: 'Đọc nhiệt độ cao từ đầu dò cặp nhiệt điện K-Type qua chip MAX6675 và ngắt Relay gia nhiệt khi đạt 250°C.',
      en: 'Measure high temperature with a K-type thermocouple & MAX6675 and cut heater Relay above 250°C.',
    },
    wiringNote: {
      vi: 'MAX6675: VCC → 3.3V, GND → GND, SCK & CS → Digital Out, SO → Digital In.',
      en: 'MAX6675: VCC → 3.3V, GND → GND, SCK & CS → Digital Out, SO → Digital In.',
    },
    buildWorkspaceState: (b) => {
      const sck = b.digitalOutputPins[0]?.value ?? '2';
      const cs = b.digitalOutputPins[1]?.value ?? '4';
      const so = availablePin(b.digitalInputPins, 1, [sck, cs]);
      const relay = b.digitalOutputPins[2]?.value ?? '18';
      return programLoop(
        [printText('MAX6675 Kiln Thermostat Ready')],
        [
          printLabeled('Kiln Temp (C): ', blk('esp32_max6675_read', { SCK: sck, CS: cs, SO: so })),
          ifThenElse(
            cmp(blk('esp32_max6675_read', { SCK: sck, CS: cs, SO: so }), 'LT', 250),
            [blk('esp32_relay_module', { PIN: relay, STATE: '1' })],
            [blk('esp32_relay_module', { PIN: relay, STATE: '0' })],
          ),
          waitSec(1),
        ],
      );
    },
  },
  {
    id: 'adv-wifi-hotspot-ap',
    category: 'iot_core',
    moduleBadge: 'ESP32 Wi-Fi Hotspot AP',
    level: 'iot',
    title: {
      vi: 'ESP32 Wi-Fi Hotspot: Tự phát mạng Wi-Fi độc lập không cần Router',
      en: 'ESP32 Wi-Fi Hotspot: Standalone Access Point (192.168.4.1)',
    },
    description: {
      vi: 'Cấu hình ESP32 tự phát sóng Wi-Fi riêng (192.168.4.1) để máy tính/điện thoại kết nối trực tiếp ở bất kỳ đâu.',
      en: 'Broadcast a standalone Wi-Fi Access Point from ESP32 at 192.168.4.1 with zero external router dependency.',
    },
    wiringNote: {
      vi: 'Không cần phần cứng ngoài — dùng ăng-ten Wi-Fi tích hợp sẵn trên ESP32 / ESP8266.',
      en: 'No external wiring required — uses ESP32 / ESP8266 integrated 2.4GHz Wi-Fi radio.',
    },
    buildWorkspaceState: () =>
      programLoop(
        [
          blk('esp32_wifi_start_ap', undefined, {
            SSID: txt('SMLAB-ROBOT'),
            PASS: txt('12345678'),
          }),
          printText('ESP32 Hotspot Ready at 192.168.4.1'),
        ],
        [
          blk('esp32_builtin_led', { STATE: 'ON' }),
          waitSec(1),
          blk('esp32_builtin_led', { STATE: 'OFF' }),
          waitSec(1),
        ],
      ),
  },
];
