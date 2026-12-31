import { block, compare, getVar, setVar, sleepMs, when } from './program';
import { analog, detect, monitor } from './recipes';
import type { Lesson } from './types';

export const AGRI_LESSONS: Lesson[] = [
  {
    id: 'soil',
    title: ['Độ ẩm đất', 'Soil moisture'],
    goal: ['Biết khi nào cây cần tưới nước.', 'Know when a plant needs water.'],
    how: ['Loại điện dung bền hơn loại điện trở vì không bị ăn mòn trong đất. Chỉ cắm phần đầu dò xuống đất, không để ướt phần mạch.', 'The capacitive type lasts longer than the resistive one because it does not corrode. Only the probe goes into the soil; keep the electronics dry.'],
    challenge: ['Mở bài "Vườn thông minh" để tự động bơm nước.', 'Open the "Smart garden" lesson to water the plant automatically.'],
    sim: 'soil',
    build: (k) => analog(k, 'esp32_soil_moisture_read', ['Độ ẩm đất', 'Soil moisture'], '%', 'LT', 30, { fields: { TYPE: 'CAPACITIVE' } }),
  },
  {
    id: 'water-level',
    title: ['Mực nước', 'Water level'],
    goal: ['Đo nước trong bể còn nhiều hay ít.', 'See how much water is left in a tank.'],
    how: ['Phần cảm biến ngập càng sâu thì tín hiệu càng lớn. Không nhúng quá vạch giới hạn in trên module.', 'The deeper the sensor is under water, the stronger the signal. Do not dip it beyond the line printed on the module.'],
    challenge: ['Hiện mực nước lên màn hình OLED bằng một thanh dài ngắn khác nhau.', 'Show the level on an OLED screen as a bar that grows and shrinks.'],
    sim: 'soil',
    build: (k) => analog(k, 'esp32_water_level_read', ['Mực nước', 'Water level'], '%', 'LT', 25),
  },
  {
    id: 'float-switch',
    title: ['Phao báo mực nước', 'Float switch'],
    goal: ['Báo khi bể đã đầy nước.', 'Signal when a tank is full.'],
    how: ['Phao nổi lên mang theo nam châm, làm đóng công tắc bên trong thân. Hai dây của phao không phân biệt cực.', 'The float rises with a magnet and closes a switch inside the stem. The two wires have no polarity.'],
    challenge: ['Dùng rơ-le tắt máy bơm khi phao báo đầy.', 'Use a relay to stop the pump when the tank is full.'],
    sim: 'button',
    build: (k) => detect(k, 'esp32_water_float_switch', ['Bể đã đầy', 'Tank is full']),
  },
  {
    id: 'ph',
    title: ['Độ pH của nước', 'Water pH'],
    goal: ['Biết nước có tính axit hay kiềm.', 'Tell whether water is acidic or alkaline.'],
    how: ['pH 7 là trung tính, nhỏ hơn là axit, lớn hơn là kiềm. Đầu dò cần được hiệu chuẩn bằng dung dịch chuẩn trước khi tin vào con số, và phải bảo quản trong dung dịch giữ ẩm.', 'pH 7 is neutral, lower is acidic, higher is alkaline. Calibrate the probe with a buffer solution before trusting the number, and store it in its keeping solution.'],
    challenge: ['So sánh nước máy, nước chanh và nước xà phòng loãng.', 'Compare tap water, lemon juice and soapy water.'],
    build: (k) => analog(k, 'esp32_ph_read', ['Độ pH', 'pH'], '', 'LT', 6),
  },
  {
    id: 'tds',
    title: ['Chất rắn hòa tan TDS / EC', 'Dissolved solids (TDS / EC)'],
    goal: ['Đo lượng khoáng hòa tan để pha dinh dưỡng thủy canh.', 'Measure dissolved minerals, for mixing hydroponic nutrients.'],
    how: ['Nước càng nhiều khoáng thì dẫn điện càng tốt. TDS tính bằng ppm. Nhiệt độ nước cũng ảnh hưởng kết quả.', 'The more minerals in the water, the better it conducts. TDS is given in ppm. Water temperature also affects the result.'],
    challenge: ['Đo nước lọc, nước máy rồi thêm một chút muối và đo lại.', 'Measure filtered water and tap water, then add a little salt and measure again.'],
    build: (k) => analog(k, 'esp32_tds_read', ['TDS', 'TDS'], 'ppm', 'GT', 800, { fields: { UNIT: 'TDS' } }),
  },
  {
    id: 'turbidity',
    title: ['Độ đục của nước', 'Water turbidity'],
    goal: ['Nhận biết nước trong hay đục.', 'Tell clear water from cloudy water.'],
    how: ['Cảm biến chiếu ánh sáng qua nước. Hạt lơ lửng làm ánh sáng tán xạ nên bên nhận thu được ít hơn. Phần đầu trên của cảm biến không chống nước.', 'Light shines through the water, and floating particles scatter it so less arrives. The top of the sensor is not waterproof.'],
    challenge: ['Nhỏ vài giọt sữa vào ly nước và xem con số thay đổi.', 'Put a few drops of milk in the water and watch the number change.'],
    sim: 'soil',
    build: (k) => analog(k, 'esp32_turbidity_read', ['Độ đục', 'Turbidity'], '%', 'GT', 50),
  },
  {
    id: 'water-flow',
    title: ['Lưu lượng nước YF-S201', 'YF-S201 water flow'],
    goal: ['Đo tốc độ nước chảy trong ống theo lít mỗi phút.', 'Measure how fast water flows in a pipe, in litres per minute.'],
    how: ['Nước làm quay cánh quạt có nam châm, mỗi vòng tạo ra các xung. Đếm xung sẽ biết lưu lượng. Lắp đúng chiều mũi tên trên thân.', 'Water spins a small wheel with a magnet, and each turn makes pulses. Counting pulses gives the flow. Follow the arrow on the body.'],
    challenge: ['Cộng dồn để biết đã dùng bao nhiêu lít nước.', 'Add the readings up to know how many litres were used.'],
    build: (k) =>
      monitor(k, 1000, [
        { label: ['Lưu lượng', 'Flow'], read: block('esp32_water_flow_read', { PIN: k.pin() }), unit: 'L/min' },
      ]),
  },
];

export const WEATHER_LESSONS: Lesson[] = [
  {
    id: 'bmp180',
    title: ['Khí áp BMP180', 'BMP180 pressure'],
    goal: ['Đo áp suất không khí và ước lượng độ cao.', 'Measure air pressure and estimate altitude.'],
    how: ['Càng lên cao áp suất càng giảm. Độ cao được tính từ áp suất nên sẽ thay đổi theo thời tiết.', 'Pressure drops as you go up. Altitude is calculated from pressure, so it also changes with the weather.'],
    challenge: ['Mang mạch lên lầu và xem độ cao thay đổi bao nhiêu.', 'Carry the board upstairs and see how the altitude changes.'],
    build: (k) => {
      const read = (METRIC: string) => block('esp32_bmp180_read', { METRIC });
      return monitor(k, 2000, [
        { label: ['Áp suất', 'Pressure'], read: read('PRESSURE'), unit: 'hPa' },
        { label: ['Độ cao', 'Altitude'], read: read('ALTITUDE'), unit: 'm' },
      ]);
    },
  },
  {
    id: 'bmp280',
    title: ['Khí áp BMP280', 'BMP280 pressure'],
    goal: ['Đo nhiệt độ và áp suất, chính xác hơn BMP180.', 'Measure temperature and pressure, more precisely than the BMP180.'],
    how: ['Địa chỉ I2C là 0x76 hoặc 0x77 tùy module. Nếu không đọc được, hãy đổi địa chỉ trên khối lệnh.', 'The I2C address is 0x76 or 0x77 depending on the module. If it cannot be read, change the address on the block.'],
    challenge: ['Áp suất giảm nhanh thường báo sắp mưa. Hãy ghi lại số đo trong vài giờ.', 'Quickly falling pressure often means rain. Record the readings for a few hours.'],
    sim: 'temperature',
    build: (k) => {
      const read = (METRIC: string) => block('esp32_bmp280_read', { METRIC, ADDR: '0x76' });
      return monitor(k, 2000, [
        { label: ['Nhiệt độ', 'Temperature'], read: read('TEMP'), unit: 'C' },
        { label: ['Áp suất', 'Pressure'], read: read('PRESSURE'), unit: 'hPa' },
      ]);
    },
  },
  {
    id: 'bme280',
    title: ['Trạm thời tiết BME280', 'BME280 weather sensor'],
    goal: ['Đo nhiệt độ, độ ẩm và áp suất bằng một cảm biến.', 'Measure temperature, humidity and pressure with one sensor.'],
    how: ['BME280 giống BMP280 nhưng có thêm độ ẩm. Hai loại nhìn gần giống nhau, nếu độ ẩm luôn bằng 0 thì có thể bạn đang cầm BMP280.', 'The BME280 is a BMP280 with humidity added. They look alike: if humidity is always 0, you may be holding a BMP280.'],
    challenge: ['Hiện cả ba số lên màn hình OLED.', 'Show all three values on an OLED screen.'],
    sim: 'temperature',
    build: (k) => {
      const read = (METRIC: string) => block('esp32_bme280_read', { METRIC, ADDR: '0x76' });
      return monitor(k, 2000, [
        { label: ['Nhiệt độ', 'Temperature'], read: read('TEMP'), unit: 'C' },
        { label: ['Độ ẩm', 'Humidity'], read: read('HUM'), unit: '%' },
        { label: ['Áp suất', 'Pressure'], read: read('PRESSURE'), unit: 'hPa' },
      ]);
    },
  },
  {
    id: 'aht20',
    title: ['Nhiệt ẩm AHT10 / AHT20', 'AHT10 / AHT20 climate sensor'],
    goal: ['Đo nhiệt độ, độ ẩm chính xác hơn DHT11.', 'Measure temperature and humidity more accurately than a DHT11.'],
    how: ['AHT20 giao tiếp qua I2C nên dùng chung hai dây SDA, SCL với màn hình và các cảm biến I2C khác.', 'The AHT20 uses I2C, so it shares the SDA and SCL wires with displays and other I2C sensors.'],
    challenge: ['Cắm thêm màn hình OLED trên cùng hai dây và hiện số đo.', 'Add an OLED on the same two wires and show the readings.'],
    sim: 'temperature',
    build: (k) => {
      const read = (METRIC: string) => block('esp32_aht20_read', { METRIC });
      return monitor(k, 2000, [
        { label: ['Nhiệt độ', 'Temperature'], read: read('TEMP'), unit: 'C' },
        { label: ['Độ ẩm', 'Humidity'], read: read('HUM'), unit: '%' },
      ]);
    },
  },
  {
    id: 'sht3x',
    title: ['Nhiệt ẩm SHT30 / SHT31', 'SHT30 / SHT31 climate sensor'],
    goal: ['Đo nhiệt ẩm với độ chính xác cao cho kho, nhà kính.', 'Measure climate precisely, for storage rooms or greenhouses.'],
    how: ['Địa chỉ I2C mặc định là 0x44, nối chân ADDR lên nguồn sẽ thành 0x45. Nhờ vậy có thể dùng hai cảm biến cùng lúc.', 'The default I2C address is 0x44; tying ADDR to power makes it 0x45, so two sensors can work together.'],
    challenge: ['Dùng hai cảm biến để so sánh trong phòng và ngoài trời.', 'Use two sensors to compare indoors and outdoors.'],
    sim: 'temperature',
    build: (k) => {
      const read = (METRIC: string) => block('esp32_sht3x_read', { METRIC, ADDR: '0x44' });
      return monitor(k, 2000, [
        { label: ['Nhiệt độ', 'Temperature'], read: read('TEMP'), unit: 'C' },
        { label: ['Độ ẩm', 'Humidity'], read: read('HUM'), unit: '%' },
      ]);
    },
  },
  {
    id: 'mq4',
    title: ['Khí metan MQ-4', 'MQ-4 methane'],
    goal: ['Phát hiện khí metan, thành phần chính của khí thiên nhiên và biogas.', 'Detect methane, the main part of natural gas and biogas.'],
    how: ['Như các cảm biến MQ khác, MQ-4 cần nguồn 5V và vài phút làm nóng. Giá trị là mức tương đối.', 'Like other MQ sensors it needs 5 V and a few minutes to warm up. The value is a relative level.'],
    challenge: ['Thêm quạt hút tự chạy khi vượt ngưỡng.', 'Add an exhaust fan that starts above the limit.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_mq4_methane_read', ['Khí metan', 'Methane'], '%', 'GT', 40),
  },
  {
    id: 'mq7',
    title: ['Khí độc CO MQ-7', 'MQ-7 carbon monoxide'],
    goal: ['Theo dõi khí CO sinh ra khi đốt than, củi trong phòng kín.', 'Watch for carbon monoxide from burning coal or wood indoors.'],
    how: ['CO không màu, không mùi nên người không tự nhận ra được. Cảm biến cần làm nóng trước khi đo.', 'Carbon monoxide has no colour or smell, so people cannot notice it. The sensor must warm up before measuring.'],
    challenge: ['Thêm còi và đèn đỏ khi vượt ngưỡng.', 'Add a buzzer and a red light above the limit.'],
    warning: ['Không tự tạo khí CO để thử. Mô hình này không thay thế máy báo CO đạt chuẩn.', 'Never produce carbon monoxide to test it. This model does not replace a certified CO alarm.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_mq7_co_read', ['Khí CO', 'CO'], '%', 'GT', 30),
  },
  {
    id: 'mq135',
    title: ['Chất lượng không khí MQ-135', 'MQ-135 air quality'],
    goal: ['Đánh giá không khí trong phòng sạch hay ngột ngạt.', 'Judge whether the air in a room is fresh or stuffy.'],
    how: ['MQ-135 nhạy với nhiều khí: amoniac, benzen, khói, CO2. Nó cho biết không khí thay đổi chứ không cho biết chính xác là khí nào.', 'The MQ-135 reacts to many gases: ammonia, benzene, smoke, CO2. It shows that the air changed, not exactly which gas it is.'],
    challenge: ['So sánh khi đóng kín cửa và khi mở cửa sổ.', 'Compare with the windows closed and open.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_mq135_air_read', ['Khí ô nhiễm', 'Pollution'], '%', 'GT', 50),
  },
  {
    id: 'mq-family',
    title: ['Các cảm biến khí MQ khác', 'Other MQ gas sensors'],
    goal: ['Dùng một khối chung cho MQ-5, MQ-6, MQ-8, MQ-9 và các loại MQ khác.', 'Use one block for the MQ-5, MQ-6, MQ-8, MQ-9 and the rest of the family.'],
    how: ['Các cảm biến MQ nối dây giống hệt nhau, chỉ khác loại khí. Chọn đúng tên trên khối: MQ-5 khí thiên nhiên, MQ-6 LPG, MQ-8 hydro, MQ-9 CO và khí cháy.', 'All MQ sensors are wired the same way and differ only in the gas. Pick the right name on the block: MQ-5 natural gas, MQ-6 LPG, MQ-8 hydrogen, MQ-9 CO and flammable gas.'],
    challenge: ['Đọc hai loại MQ cùng lúc và so sánh phản ứng của chúng.', 'Read two MQ types at once and compare how they react.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_gas_sensor_read', ['Nồng độ khí', 'Gas level'], '%', 'GT', 40, { fields: { MODEL: 'MQ5' } }),
  },
  {
    id: 'ccs811',
    title: ['CO2 và TVOC CCS811', 'CCS811 eCO2 and TVOC'],
    goal: ['Biết khi nào cần mở cửa cho phòng thoáng khí.', 'Know when a room needs fresh air.'],
    how: ['eCO2 là CO2 ước tính từ các chất bay hơi, khoảng 400 ppm là không khí ngoài trời. Lần đầu dùng nên để cảm biến chạy vài giờ cho ổn định.', 'eCO2 is estimated from volatile compounds; about 400 ppm is outdoor air. Let a new sensor run for a few hours to settle.'],
    challenge: ['In "Mở cửa sổ" khi eCO2 vượt 1000 ppm.', 'Print "Open a window" when eCO2 is above 1000 ppm.'],
    build: (k) => {
      const read = (METRIC: string) => block('esp32_ccs811_read', { METRIC, ADDR: '0x5A' });
      return monitor(k, 2000, [
        { label: ['eCO2', 'eCO2'], read: read('CO2'), unit: 'ppm' },
        { label: ['TVOC', 'TVOC'], read: read('TVOC'), unit: 'ppb' },
      ]);
    },
  },
  {
    id: 'dust-sharp',
    title: ['Bụi mịn Sharp GP2Y1010', 'Sharp GP2Y1010 dust'],
    goal: ['Đo lượng bụi trong không khí.', 'Measure the dust in the air.'],
    how: ['Đèn bên trong chớp rất nhanh, bụi bay qua phản xạ ánh sáng về mắt thu. Cần tụ 220 uF và điện trở 150 ohm như sơ đồ của nhà sản xuất.', 'An internal LED flashes briefly and dust reflects the light to a detector. It needs the 220 uF capacitor and 150 ohm resistor from the datasheet.'],
    challenge: ['Phủi bảng phấn gần cảm biến và xem số đo tăng.', 'Clap a chalk eraser nearby and watch the value rise.'],
    build: (k) =>
      monitor(k, 1000, [
        { label: ['Bụi mịn', 'Dust'], read: block('esp32_dust_pm25_read', { LED_PIN: k.pin(), ADC_PIN: k.adc() }), unit: 'ug/m3' },
      ]),
  },
  {
    id: 'pms5003',
    title: ['Bụi mịn laser PMS5003', 'PMS5003 laser dust'],
    goal: ['Đo PM2.5 và PM10 như các trạm quan trắc nhỏ.', 'Measure PM2.5 and PM10 like a small air station.'],
    how: ['Quạt nhỏ hút không khí qua tia laser để đếm hạt bụi. Cảm biến gửi số liệu qua cổng serial. Dưới 15 ug/m3 là không khí tốt.', 'A tiny fan pulls air past a laser that counts particles. Data comes over a serial port. Below 15 ug/m3 is good air.'],
    challenge: ['Đổi màu LED RGB theo mức PM2.5: xanh, vàng, đỏ.', 'Change an RGB LED with the PM2.5 level: green, yellow, red.'],
    sim: 'analog',
    uart: true,
    build: (k) => {
      const pins = k.uart();
      const read = (METRIC: string) => block('esp32_pms5003_read', { METRIC, ...pins });
      return monitor(k, 2000, [
        { label: ['PM2.5', 'PM2.5'], read: read('PM25'), unit: 'ug/m3' },
        { label: ['PM10', 'PM10'], read: read('PM10'), unit: 'ug/m3' },
      ]);
    },
  },
  {
    id: 'uv',
    title: ['Tia cực tím UV', 'UV light'],
    goal: ['Biết nắng có gắt hay không để che chắn.', 'Know when the sun is strong enough to need protection.'],
    how: ['Cảm biến chỉ nhạy với tia UV, không phải ánh sáng thường. Kính cửa sổ chặn bớt UV nên hãy đo ngoài trời.', 'The sensor only reacts to UV, not to normal light. Window glass blocks some UV, so measure outdoors.'],
    challenge: ['Đo dưới nắng, dưới bóng cây và sau lớp kính râm.', 'Measure in the sun, in the shade and behind sunglasses.'],
    build: (k) => analog(k, 'esp32_uv_read', ['Chỉ số UV', 'UV index'], '', 'GT', 6),
  },
  {
    id: 'bh1750',
    title: ['Cường độ sáng BH1750', 'BH1750 light meter'],
    goal: ['Đo ánh sáng theo đơn vị Lux.', 'Measure light in lux.'],
    how: ['Khác quang trở, BH1750 cho con số có đơn vị chuẩn. Bàn học nên có khoảng 300 tới 500 lux.', 'Unlike a photoresistor, the BH1750 gives values in a real unit. A desk should have about 300 to 500 lux.'],
    challenge: ['Kiểm tra góc học tập của bạn có đủ sáng không.', 'Check whether your desk has enough light.'],
    sim: 'light',
    build: (k) =>
      monitor(k, 1000, [{ label: ['Ánh sáng', 'Light'], read: block('esp32_bh1750_read', { ADDR: '0x23' }), unit: 'lux' }]),
  },
  {
    id: 'rain-level',
    title: ['Lượng mưa trên tấm cảm biến', 'Raindrop level'],
    goal: ['Biết mưa to hay nhỏ.', 'Tell light rain from heavy rain.'],
    how: ['Tấm cảm biến đặt nghiêng cho nước chảy đi. Càng nhiều giọt nước thì phần trăm càng cao.', 'Mount the plate at an angle so water runs off. The more drops, the higher the percentage.'],
    challenge: ['Chia thành: tạnh, mưa nhỏ, mưa to.', 'Split the range into dry, light rain and heavy rain.'],
    sim: 'soil',
    build: (k) => analog(k, 'esp32_raindrop_analog', ['Lượng mưa', 'Rain'], '%', 'GT', 40),
  },
  {
    id: 'rain-alarm',
    title: ['Báo trời mưa', 'Rain alarm'],
    goal: ['Nhắc cất quần áo khi trời bắt đầu mưa.', 'Remind you to bring in the washing when it starts to rain.'],
    how: ['Chân DO chỉ báo có hoặc không. Vặn biến trở trên module để chọn mức nước kích hoạt.', 'The DO pin only says yes or no. Turn the trimmer to choose how much water triggers it.'],
    challenge: ['Dùng servo kéo mái che khi trời mưa.', 'Use a servo to close a roof when it rains.'],
    sim: 'flame',
    build: (k) => detect(k, 'esp32_raindrop_digital', ['Trời mưa, cất đồ!', 'It is raining!']),
  },
];

const MEDICAL_WARNING: Lesson['warning'] = [
  'Chỉ để học và tham khảo, không dùng để chẩn đoán hay theo dõi bệnh.',
  'For learning only. Do not use it to diagnose or monitor any illness.',
];

export const MEDICAL_LESSONS: Lesson[] = [
  {
    id: 'pulse',
    title: ['Nhịp tim XD-58C', 'XD-58C pulse sensor'],
    goal: ['Ước tính nhịp tim từ đầu ngón tay.', 'Estimate your heart rate from a fingertip.'],
    how: ['Mỗi nhịp đập làm lượng máu trong ngón tay thay đổi, ánh sáng phản xạ cũng đổi theo. Đặt ngón tay nhẹ, không ép mạnh và giữ yên.', 'Each heartbeat changes the blood in your finger, and the reflected light with it. Rest the finger lightly and keep still.'],
    challenge: ['Đo lúc ngồi nghỉ và sau khi chạy tại chỗ 1 phút.', 'Measure at rest, then after running on the spot for 1 minute.'],
    warning: MEDICAL_WARNING,
    build: (k) =>
      monitor(k, 1000, [
        { label: ['Nhịp tim', 'Heart rate'], read: block('esp32_pulse_xd58c_read', { MODE: 'BPM', PIN: k.adc() }), unit: 'BPM' },
      ]),
  },
  {
    id: 'max30100',
    title: ['Nhịp tim, SpO2 MAX30100', 'MAX30100 pulse oximeter'],
    goal: ['Xem tín hiệu ánh sáng đỏ và hồng ngoại đi qua ngón tay.', 'See the red and infrared light signals through your finger.'],
    how: ['Máu giàu oxy và nghèo oxy hấp thụ ánh sáng đỏ, hồng ngoại khác nhau. Khối này cho giá trị thô của hai kênh, chưa phải phần trăm SpO2.', 'Blood rich or poor in oxygen absorbs red and infrared light differently. This block gives the raw value of both channels, not the SpO2 percentage.'],
    challenge: ['Đặt và nhấc ngón tay, xem giá trị hồng ngoại nhảy bao nhiêu.', 'Put your finger on and off, and see how far the infrared value jumps.'],
    warning: MEDICAL_WARNING,
    build: (k) => {
      const read = (CH: string) => block('esp32_max30100_read', { CH });
      return monitor(k, 200, [
        { label: ['Hồng ngoại', 'Infrared'], read: read('IR') },
        { label: ['Đỏ', 'Red'], read: read('RED') },
      ]);
    },
  },
  {
    id: 'max30102',
    title: ['Nhịp tim, SpO2 MAX30102', 'MAX30102 pulse oximeter'],
    goal: ['Đọc tín hiệu nhịp mạch bằng cảm biến thế hệ mới hơn MAX30100.', 'Read a pulse signal with the newer version of the MAX30100.'],
    how: ['Nguyên lý giống MAX30100 nhưng ít nhiễu hơn. Khối này cho giá trị thô của hai kênh sáng.', 'It works like the MAX30100 with less noise. This block gives the raw value of both light channels.'],
    challenge: ['Chép số liệu ra bảng tính và vẽ đồ thị để thấy từng nhịp đập.', 'Copy the values to a spreadsheet and plot them to see each heartbeat.'],
    warning: MEDICAL_WARNING,
    build: (k) => {
      const read = (CH: string) => block('esp32_max30102_read', { CH });
      return monitor(k, 200, [
        { label: ['Hồng ngoại', 'Infrared'], read: read('IR') },
        { label: ['Đỏ', 'Red'], read: read('RED') },
      ]);
    },
  },
  {
    id: 'fingerprint',
    title: ['Vân tay AS608 / R307', 'AS608 / R307 fingerprint'],
    goal: ['Nhận diện vân tay đã đăng ký.', 'Recognise a registered fingerprint.'],
    how: ['Vân tay được lưu ngay trong module và mỗi mẫu có một số ID. Cần đăng ký vân tay trước bằng phần mềm của module. Chân TX của cảm biến nối vào RX của mạch và ngược lại.', 'Fingerprints are stored inside the module, each with an ID. Enrol your finger first with the module software. The sensor TX goes to the board RX and the other way round.'],
    challenge: ['Kết hợp servo để mở khóa cửa khi đúng vân tay.', 'Add a servo that unlocks a door for the right finger.'],
    sim: 'button',
    uart: true,
    build: (k) => {
      const pins = k.uart();
      return {
        variables: [{ id: 'doc_finger', name: k.t('maVanTay', 'fingerId') }],
        loop: [
          setVar('doc_finger', block('esp32_fingerprint_check', pins)),
          when(compare(getVar('doc_finger'), 'GT', -1), [k.print('Đúng vân tay số', 'Finger ID', getVar('doc_finger'))]),
          sleepMs(500),
        ],
        explain: k.t(
          'Kết quả quét được cất vào biến. Giá trị -1 nghĩa là không khớp, còn lại là số ID của vân tay.',
          'The result is stored in a variable. -1 means no match, anything else is the ID of the finger.',
        ),
      };
    },
  },
  {
    id: 'emg',
    title: ['Điện cơ EMG', 'EMG muscle sensor'],
    goal: ['Gồng cơ tay để bật đèn.', 'Flex your arm to light an LED.'],
    how: ['Khi cơ co lại sẽ phát ra điện áp rất nhỏ trên da. Miếng dán thu tín hiệu và module khuếch đại lên.', 'A contracting muscle creates a tiny voltage on the skin. Pads pick it up and the module amplifies it.'],
    challenge: ['Điều khiển servo đóng mở như bàn tay robot.', 'Drive a servo to open and close like a robot hand.'],
    warning: ['Chỉ dùng khi mạch chạy bằng pin, không cắm điện lưới trong lúc dán điện cực lên người.', 'Only use it on battery power. Never connect the mains while electrodes are on your skin.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_emg_muscle_read', ['Lực cơ', 'Muscle'], '%', 'GT', 50, { ms: 100 }),
  },
  {
    id: 'mlx90614',
    title: ['Nhiệt kế hồng ngoại MLX90614', 'MLX90614 infrared thermometer'],
    goal: ['Đo nhiệt độ vật thể mà không cần chạm vào.', 'Measure the temperature of an object without touching it.'],
    how: ['Mọi vật đều phát ra tia hồng ngoại, càng nóng càng nhiều. Đưa cảm biến cách vật 2 tới 5 cm.', 'Everything gives off infrared, and hotter things give off more. Hold the sensor 2 to 5 cm away.'],
    challenge: ['So sánh nhiệt độ ly trà nóng và ly nước đá.', 'Compare a cup of hot tea with a glass of ice.'],
    warning: MEDICAL_WARNING,
    build: (k) => {
      const read = (TARGET: string) => block('esp32_mlx90614_read', { TARGET });
      return monitor(k, 1000, [
        { label: ['Vật thể', 'Object'], read: read('OBJ'), unit: 'C' },
        { label: ['Môi trường', 'Ambient'], read: read('AMB'), unit: 'C' },
      ]);
    },
  },
];

export const ROBOT_LESSONS: Lesson[] = [
  {
    id: 'mpu6050',
    title: ['Gia tốc, con quay MPU6050', 'MPU6050 motion sensor'],
    goal: ['Đo độ nghiêng và tốc độ xoay cho xe cân bằng, drone.', 'Measure tilt and rotation, for balancing robots and drones.'],
    how: ['Gia tốc cho biết hướng trọng lực, con quay cho biết đang xoay nhanh cỡ nào. Dùng cả hai mới biết chính xác tư thế.', 'The accelerometer finds the direction of gravity, the gyroscope tells how fast it turns. Together they give the exact position.'],
    challenge: ['Bật LED khi nghiêng quá 0,5 g theo trục X.', 'Light an LED when the X axis passes 0.5 g.'],
    build: (k) => {
      const read = (METRIC: string) => block('esp32_mpu6050_read', { METRIC });
      return monitor(k, 300, [
        { label: ['Gia tốc X', 'Accel X'], read: read('AX'), unit: 'g' },
        { label: ['Gia tốc Y', 'Accel Y'], read: read('AY'), unit: 'g' },
        { label: ['Xoay X', 'Gyro X'], read: read('GX') },
      ]);
    },
  },
  {
    id: 'mpu9250',
    title: ['Cảm biến 9 trục MPU9250', 'MPU9250 9-axis sensor'],
    goal: ['Đọc thẳng góc nghiêng trước sau và trái phải.', 'Read the forward and sideways tilt angles directly.'],
    how: ['Khối lệnh đã tính sẵn góc Pitch (ngẩng, cúi) và Roll (nghiêng trái, phải) từ gia tốc.', 'The block already works out Pitch (nose up or down) and Roll (left or right) from the acceleration.'],
    challenge: ['Cho servo quay ngược chiều nghiêng để giữ mặt phẳng cân bằng.', 'Turn a servo against the tilt to keep a platform level.'],
    build: (k) => {
      const read = (METRIC: string) => block('esp32_mpu9250_read', { METRIC });
      return monitor(k, 300, [
        { label: ['Pitch', 'Pitch'], read: read('PITCH') },
        { label: ['Roll', 'Roll'], read: read('ROLL') },
      ]);
    },
  },
  {
    id: 'hmc5883l',
    title: ['La bàn HMC5883L', 'HMC5883L compass'],
    goal: ['Biết xe đang quay về hướng nào.', 'Know which way a robot is facing.'],
    how: ['Góc 0 là hướng Bắc, 90 là Đông, 180 là Nam, 270 là Tây. Tránh đặt gần động cơ, loa và nam châm.', '0 is north, 90 east, 180 south, 270 west. Keep it away from motors, speakers and magnets.'],
    challenge: ['In chữ Bắc, Đông, Nam, Tây thay cho con số.', 'Print North, East, South or West instead of a number.'],
    build: (k) =>
      monitor(k, 500, [{ label: ['Hướng', 'Heading'], read: block('esp32_hmc5883l_read', { METRIC: 'HEADING' }) }]),
  },
  {
    id: 'qmc5883',
    title: ['La bàn QMC5883L', 'QMC5883L compass'],
    goal: ['Dùng loại la bàn GY-271 phổ biến trên thị trường.', 'Use the compass found on most GY-271 modules.'],
    how: ['Nhiều module GY-271 ghi là HMC5883L nhưng bên trong là QMC5883L với địa chỉ 0x0D. Nếu bài HMC5883L không chạy, hãy thử bài này.', 'Many GY-271 modules are labelled HMC5883L but contain a QMC5883L at address 0x0D. If the HMC5883L lesson fails, try this one.'],
    challenge: ['Xoay mạch một vòng và ghi giá trị nhỏ nhất, lớn nhất.', 'Turn the board all the way round and note the lowest and highest values.'],
    build: (k) =>
      monitor(k, 500, [{ label: ['Hướng', 'Heading'], read: block('esp32_qmc5883_read', { METRIC: 'HEADING' }) }]),
  },
  {
    id: 'gps',
    title: ['Định vị GPS NEO-6M', 'NEO-6M GPS'],
    goal: ['Lấy vĩ độ, kinh độ của nơi đang đứng.', 'Get the latitude and longitude of where you are.'],
    how: ['Phải đặt anten ngoài trời hoặc sát cửa sổ. Lần đầu có thể mất vài phút để bắt đủ vệ tinh, trong lúc đó giá trị là 0. TX của GPS nối vào RX của mạch.', 'Place the antenna outdoors or at a window. The first fix can take several minutes, and until then the values are 0. The GPS TX goes to the board RX.'],
    challenge: ['Dán hai con số vào Google Maps xem có đúng chỗ bạn không.', 'Paste both numbers into Google Maps and check the place.'],
    uart: true,
    build: (k) => {
      const pins = k.uart();
      const read = (METRIC: string) => block('esp32_gps_read', { METRIC, ...pins });
      return monitor(k, 1000, [
        { label: ['Vĩ độ', 'Latitude'], read: read('LAT') },
        { label: ['Kinh độ', 'Longitude'], read: read('LON') },
      ]);
    },
  },
  {
    id: 'vl53l0x',
    title: ['Khoảng cách laser VL53L0X', 'VL53L0X laser distance'],
    goal: ['Đo khoảng cách ngắn chính xác theo mm.', 'Measure short distances precisely in mm.'],
    how: ['Cảm biến đo thời gian ánh sáng đi và về. Đo tốt trong khoảng 3 tới 120 cm và chùm tia hẹp hơn siêu âm.', 'It times how long light takes to return. It works from about 3 to 120 cm, with a narrower beam than ultrasound.'],
    challenge: ['So sánh kết quả với cảm biến siêu âm HC-SR04.', 'Compare the result with the HC-SR04 ultrasonic sensor.'],
    sim: 'distance',
    build: (k) => monitor(k, 300, [{ label: ['Khoảng cách', 'Distance'], read: block('esp32_vl53l0x_read'), unit: 'mm' }]),
  },
  {
    id: 'sharp-ir',
    title: ['Khoảng cách hồng ngoại Sharp', 'Sharp infrared distance'],
    goal: ['Đo khoảng cách 10 tới 80 cm bằng một chân analog.', 'Measure 10 to 80 cm with one analog pin.'],
    how: ['Cảm biến nhìn góc phản xạ của tia hồng ngoại. Vật ở gần hơn 10 cm sẽ cho kết quả sai.', 'It looks at the angle of the reflected infrared beam. Objects closer than 10 cm give wrong results.'],
    challenge: ['Gắn trước xe robot để giảm tốc khi gần tường.', 'Mount it on a robot and slow down near walls.'],
    sim: 'distance',
    build: (k) => analog(k, 'esp32_sharp_ir_read', ['Khoảng cách', 'Distance'], 'cm', 'LT', 20, { ms: 300 }),
  },
  {
    id: 'hx711',
    title: ['Cân điện tử HX711', 'HX711 load cell'],
    goal: ['Đọc tín hiệu lực từ loadcell để làm cân.', 'Read the force signal of a load cell to build a scale.'],
    how: ['Loadcell biến dạng rất nhỏ khi có vật nặng, HX711 khuếch đại và đổi thành số. Đây là số thô, cần trừ đi giá trị khi trống rồi chia cho hệ số để ra gam.', 'A load cell bends slightly under weight, and the HX711 amplifies and converts it. This is a raw number: subtract the empty value and divide by a factor to get grams.'],
    challenge: ['Đặt một chai nước 500 g để tính hệ số cho cân của bạn.', 'Use a 500 g water bottle to find the factor for your scale.'],
    build: (k) =>
      monitor(k, 500, [{ label: ['Giá trị thô', 'Raw value'], read: block('esp32_hx711_read', { DT: k.pin(), SCK: k.pin() }) }]),
  },
  {
    id: 'tcs3200',
    title: ['Cảm biến màu TCS3200', 'TCS3200 colour sensor'],
    goal: ['Nhận biết vật có màu đỏ, xanh lá hay xanh dương.', 'Tell whether an object is red, green or blue.'],
    how: ['Cảm biến chiếu đèn trắng và đo lần lượt từng kênh màu qua các bộ lọc. Kênh nào lớn nhất là màu chính. Đặt vật cách 1 tới 2 cm.', 'It shines white light and measures each colour through a filter. The largest channel is the main colour. Hold the object 1 to 2 cm away.'],
    challenge: ['Làm máy phân loại kẹo theo màu với servo.', 'Build a candy sorter with a servo.'],
    sim: 'light',
    build: (k) => {
      const pins = { S2: k.pin(), S3: k.pin(), OUT: k.pin() };
      const read = (CHANNEL: string) => block('esp32_tcs3200_read', { CHANNEL, ...pins });
      return monitor(k, 500, [
        { label: ['Đỏ', 'Red'], read: read('R') },
        { label: ['Xanh lá', 'Green'], read: read('G') },
        { label: ['Xanh dương', 'Blue'], read: read('B') },
      ]);
    },
  },
  {
    id: 'tcs34725',
    title: ['Cảm biến màu TCS34725', 'TCS34725 colour sensor'],
    goal: ['Đọc màu chính xác hơn qua I2C.', 'Read colours more accurately over I2C.'],
    how: ['Cảm biến có lớp lọc hồng ngoại nên màu gần với mắt người hơn TCS3200, lại chỉ cần hai dây I2C.', 'An infrared filter makes its colours closer to what eyes see than the TCS3200, and it only needs two I2C wires.'],
    challenge: ['Cho LED RGB sáng đúng màu của vật bạn đặt trước cảm biến.', 'Light an RGB LED in the colour of the object in front of the sensor.'],
    build: (k) => {
      const read = (CHANNEL: string) => block('esp32_tcs34725_read', { CHANNEL });
      return monitor(k, 500, [
        { label: ['Đỏ', 'Red'], read: read('R') },
        { label: ['Xanh lá', 'Green'], read: read('G') },
        { label: ['Xanh dương', 'Blue'], read: read('B') },
      ]);
    },
  },
  {
    id: 'apds9960',
    title: ['Tiệm cận APDS-9960', 'APDS-9960 proximity'],
    goal: ['Nhận biết bàn tay đưa lại gần mà không cần chạm.', 'Notice a hand coming close without touching.'],
    how: ['Giá trị từ 0 (không có gì) tới 255 (rất gần). Module này chỉ dùng nguồn 3,3V.', 'The value runs from 0 (nothing) to 255 (very close). This module only accepts 3.3 V.'],
    challenge: ['Làm công tắc đèn không chạm.', 'Build a touch-free light switch.'],
    build: (k) => monitor(k, 200, [{ label: ['Tiệm cận', 'Proximity'], read: block('esp32_apds9960_prox') }]),
  },
];

const MAINS_WARNING: Lesson['warning'] = [
  'Điện 220V có thể gây chết người. Chỉ người lớn hiểu về điện mới được đấu dây, và phải ngắt cầu dao trước.',
  'Mains voltage can kill. Only an adult trained in electrical work may wire it, with the breaker switched off.',
];

export const INDUSTRY_LESSONS: Lesson[] = [
  {
    id: 'acs712',
    title: ['Dòng điện một chiều ACS712', 'ACS712 DC current'],
    goal: ['Đo dòng điện mà động cơ hoặc dải đèn đang tiêu thụ.', 'Measure the current that a motor or LED strip draws.'],
    how: ['Dòng điện chạy qua cọc vít tạo từ trường, cảm biến đo từ trường đó. Mắc nối tiếp với tải. Chọn đúng loại 5A, 20A hoặc 30A trên khối.', 'Current through the screw terminals makes a magnetic field that the chip measures. Wire it in series with the load. Pick the 5A, 20A or 30A version on the block.'],
    challenge: ['So sánh dòng điện khi động cơ chạy tự do và khi bị giữ nhẹ.', 'Compare a motor running freely with one that is held back slightly.'],
    build: (k) =>
      monitor(k, 500, [
        { label: ['Dòng điện', 'Current'], read: block('esp32_acs712_read', { SENS: '185', PIN: k.adc() }), unit: 'A' },
      ]),
  },
  {
    id: 'acs712-ac',
    title: ['Dòng điện xoay chiều ACS712', 'ACS712 AC current'],
    goal: ['Đo dòng điện hiệu dụng (RMS) của thiết bị xoay chiều.', 'Measure the RMS current of an AC appliance.'],
    how: ['Dòng xoay chiều đổi chiều 50 lần mỗi giây, nên chương trình lấy nhiều mẫu rồi tính giá trị hiệu dụng.', 'AC changes direction 50 times a second, so the program takes many samples and computes the RMS value.'],
    challenge: ['Nhân với điện áp để ước tính công suất tiêu thụ.', 'Multiply by the voltage to estimate the power.'],
    warning: MAINS_WARNING,
    build: (k) =>
      monitor(k, 1000, [
        { label: ['Dòng AC', 'AC current'], read: block('esp32_acs712_ac_read', { SENS: '185', PIN: k.adc() }), unit: 'A' },
      ]),
  },
  {
    id: 'ina219',
    title: ['Đo điện INA219', 'INA219 power meter'],
    goal: ['Đo cùng lúc điện áp, dòng điện và công suất của pin.', 'Measure voltage, current and power of a battery at once.'],
    how: ['INA219 đo điện áp rơi trên một điện trở rất nhỏ. Dòng của tải đi vào VIN+ và ra VIN-. Dùng cho điện một chiều tới 26V.', 'The INA219 measures the drop over a tiny resistor. Load current enters VIN+ and leaves VIN-. For DC up to 26 V.'],
    challenge: ['Theo dõi điện áp pin giảm dần khi chạy quạt.', 'Watch the battery voltage fall while a fan runs.'],
    build: (k) => {
      const read = (METRIC: string) => block('esp32_ina219_read', { METRIC });
      return monitor(k, 1000, [
        { label: ['Điện áp', 'Voltage'], read: read('VOLT'), unit: 'V' },
        { label: ['Dòng điện', 'Current'], read: read('CURR'), unit: 'mA' },
        { label: ['Công suất', 'Power'], read: read('POW'), unit: 'mW' },
      ]);
    },
  },
  {
    id: 'zmpt101b',
    title: ['Điện áp xoay chiều ZMPT101B', 'ZMPT101B AC voltage'],
    goal: ['Theo dõi điện áp lưới 220V qua biến áp cách ly.', 'Monitor mains voltage through an isolating transformer.'],
    how: ['Biến áp trên module cách ly mạch của bạn khỏi điện lưới. Cần chỉnh biến trở và so với đồng hồ đo để có kết quả đúng.', 'The transformer isolates your board from the mains. Adjust the trimmer against a real meter for correct values.'],
    challenge: ['Cảnh báo khi điện áp thấp dưới 200V.', 'Raise an alert below 200 V.'],
    warning: MAINS_WARNING,
    build: (k) =>
      monitor(k, 1000, [
        { label: ['Điện áp AC', 'AC voltage'], read: block('esp32_zmpt101b_read', { PIN: k.adc() }), unit: 'V' },
      ]),
  },
  {
    id: 'voltage',
    title: ['Đo điện áp DC 0-25V', 'DC voltage 0-25 V'],
    goal: ['Biết pin còn bao nhiêu vôn.', 'Find out how many volts a battery has left.'],
    how: ['Hai điện trở chia điện áp xuống 5 lần để chân analog đọc được an toàn. Vì vậy với mạch 3,3V chỉ nên đo tới khoảng 16V.', 'Two resistors divide the voltage by 5 so the analog pin can read it safely. On a 3.3 V board, stay below about 16 V.'],
    challenge: ['Đo pin mới và pin cũ rồi so sánh.', 'Compare a new battery with an old one.'],
    build: (k) => analog(k, 'esp32_voltage_read', ['Điện áp', 'Voltage'], 'V', 'LT', 7),
  },
  {
    id: 'inductive',
    title: ['Tiệm cận kim loại LJ12A3', 'LJ12A3 metal proximity'],
    goal: ['Phát hiện vật kim loại, dùng trên băng chuyền.', 'Detect metal objects, as on a conveyor belt.'],
    how: ['Đầu cảm biến tạo từ trường nhỏ, kim loại lại gần vài mm sẽ làm thay đổi. Loại NPN kéo tín hiệu xuống THẤP khi phát hiện.', 'The tip creates a small field that changes when metal comes within a few mm. The NPN type pulls the signal LOW on detection.'],
    challenge: ['Đếm số lon đi qua cảm biến.', 'Count the cans that pass the sensor.'],
    warning: ['Cảm biến chạy nguồn 6 tới 36V. Phải hạ tín hiệu qua opto hoặc cầu phân áp trước khi vào chân của mạch.', 'The sensor runs on 6 to 36 V. Step the signal down with an optocoupler or divider before it reaches a pin.'],
    sim: 'motion',
    build: (k) => detect(k, 'esp32_lj12a3_inductive', ['Có kim loại', 'Metal detected'], { TYPE: 'NPN' }),
  },
  {
    id: 'capacitive',
    title: ['Tiệm cận điện dung LJC18A3', 'LJC18A3 capacitive proximity'],
    goal: ['Phát hiện cả vật không phải kim loại như nhựa, gỗ, nước.', 'Detect non-metal objects too, such as plastic, wood or water.'],
    how: ['Cảm biến đo thay đổi điện dung nên nhận được hầu hết vật liệu. Vít nhỏ phía sau dùng để chỉnh độ nhạy.', 'It senses a change in capacitance, so it reacts to most materials. A small screw at the back sets the sensitivity.'],
    challenge: ['Phát hiện mực nước qua thành bình nhựa.', 'Detect the water level through the wall of a plastic bottle.'],
    warning: ['Cảm biến chạy nguồn 6 tới 36V. Phải hạ tín hiệu qua opto hoặc cầu phân áp trước khi vào chân của mạch.', 'The sensor runs on 6 to 36 V. Step the signal down with an optocoupler or divider before it reaches a pin.'],
    sim: 'motion',
    build: (k) => detect(k, 'esp32_ljc18a3_capacitive', ['Có vật', 'Object detected'], { TYPE: 'NPN' }),
  },
  {
    id: 'radar',
    title: ['Radar vi sóng RCWL-0516', 'RCWL-0516 microwave radar'],
    goal: ['Phát hiện chuyển động xuyên qua lớp nhựa, gỗ mỏng.', 'Detect motion even through plastic or thin wood.'],
    how: ['Radar phát sóng và nhận ra vật di chuyển, không phụ thuộc thân nhiệt như PIR. Nó có thể nhận cả người ở phòng bên cạnh.', 'The radar sends microwaves and notices moving things, without needing body heat like a PIR. It may even notice people next door.'],
    challenge: ['Giấu cảm biến trong hộp nhựa làm đèn hành lang tự động.', 'Hide it in a plastic box to make an automatic hallway light.'],
    sim: 'motion',
    build: (k) => detect(k, 'esp32_radar_motion', ['Có chuyển động', 'Motion detected']),
  },
  {
    id: 'vibration',
    title: ['Cảm biến rung SW-420', 'SW-420 vibration'],
    goal: ['Phát hiện rung lắc, gõ cửa hoặc va đập.', 'Detect shaking, knocking or impacts.'],
    how: ['Bên trong có lò xo nhỏ chạm nhau khi rung. Biến trở trên module chỉnh độ nhạy.', 'A tiny spring inside makes contact when shaken. The trimmer on the module sets the sensitivity.'],
    challenge: ['Làm chuông báo khi có người gõ bàn.', 'Ring a bell when someone knocks on the table.'],
    sim: 'motion',
    build: (k) => detect(k, 'esp32_vibration_sensor', ['Có rung động', 'Vibration']),
  },
  {
    id: 'lm35',
    title: ['Nhiệt độ LM35 / TMP36', 'LM35 / TMP36 temperature'],
    goal: ['Đo nhiệt độ bằng cảm biến analog đơn giản.', 'Measure temperature with a simple analog sensor.'],
    how: ['LM35 cho ra 10 mV cho mỗi độ C. Cắm ngược chiều cảm biến sẽ rất nóng, hãy kiểm tra trước khi cấp điện. LM35 cần tối thiểu 4V nên với mạch 3,3V hãy dùng TMP36.', 'The LM35 gives 10 mV per degree. Plugged in backwards it gets very hot, so check before powering up. It needs at least 4 V: on a 3.3 V board use a TMP36 instead.'],
    challenge: ['So sánh với DHT11 đặt ngay bên cạnh.', 'Compare it with a DHT11 placed right next to it.'],
    sim: 'temperature',
    build: (k) => analog(k, 'esp32_lm35_read', ['Nhiệt độ', 'Temperature'], 'C', 'GT', 35, { fields: { MODEL: 'LM35' } }),
  },
  {
    id: 'max6675',
    title: ['Nhiệt độ cao MAX6675', 'MAX6675 thermocouple'],
    goal: ['Đo nhiệt độ lò nướng, mỏ hàn tới hàng trăm độ.', 'Measure ovens and soldering irons up to several hundred degrees.'],
    how: ['Cặp nhiệt K gồm hai kim loại hàn dính, tạo điện áp theo nhiệt độ. MAX6675 đọc điện áp đó và gửi số qua 3 dây.', 'A type K thermocouple is two welded metals that create a voltage as they heat up. The MAX6675 reads it and sends the number over 3 wires.'],
    challenge: ['Báo còi khi lò đạt nhiệt độ bạn đặt trước.', 'Beep when an oven reaches the temperature you set.'],
    warning: ['Đầu dò có thể rất nóng, không chạm tay vào.', 'The probe can be very hot. Do not touch it.'],
    sim: 'temperature',
    build: (k) =>
      monitor(k, 1000, [
        { label: ['Nhiệt độ', 'Temperature'], read: block('esp32_max6675_read', { SCK: k.pin(), CS: k.pin(), SO: k.pin() }), unit: 'C' },
      ]),
  },
];
