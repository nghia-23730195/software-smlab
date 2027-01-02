import { pirProgram } from './pirProgram';
import { addToVar, block, compare, getVar, num, setVar, sleepMs, sleepS, str, when, type BlockJson } from './program';
import { analog, alarm, detect, monitor } from './recipes';
import type { Lesson } from './types';

const number = (value: number) => block('math_number', { NUM: value });

export const ENV_LESSONS: Lesson[] = [
  {
    id: 'dht',
    title: ['Nhiệt độ, độ ẩm DHT11', 'DHT11 temperature and humidity'],
    goal: ['Đọc nhiệt độ và độ ẩm không khí trong phòng.', 'Read the temperature and humidity of the room.'],
    how: [
      'DHT11 đo cả hai đại lượng rồi gửi về qua một dây dữ liệu. Cảm biến khá chậm, nên chờ khoảng 2 giây giữa hai lần đọc. Nếu bạn có DHT22 (vỏ trắng) thì đổi lựa chọn trên khối.',
      'The DHT11 measures both and sends them over one data wire. It is slow, so wait about 2 seconds between readings. If you have a DHT22 (white case), change the option on the block.',
    ],
    challenge: ['Hà hơi vào cảm biến và xem độ ẩm tăng bao nhiêu.', 'Breathe on the sensor and see how much the humidity rises.'],
    sim: 'temperature',
    build: (k) => {
      const PIN = k.pin();
      const read = (METRIC: string) => block('esp32_dht_read', { METRIC, SENSOR: 'DHT11', PIN });
      return monitor(k, 2000, [
        { label: ['Nhiệt độ', 'Temperature'], read: read('TEMP'), unit: 'C' },
        { label: ['Độ ẩm', 'Humidity'], read: read('HUM'), unit: '%' },
      ]);
    },
  },
  {
    id: 'ds18b20',
    title: ['Nhiệt độ DS18B20', 'DS18B20 temperature'],
    goal: ['Đo nhiệt độ chính xác, kể cả trong nước với loại đầu dò inox.', 'Measure temperature precisely, even in water with the steel probe version.'],
    how: [
      'DS18B20 dùng giao tiếp 1-Wire: một dây dữ liệu là đủ. Dây này cần điện trở kéo lên 4,7k; các module bán sẵn thường đã hàn kèm.',
      'The DS18B20 uses 1-Wire: one data line is enough. That line needs a 4.7k pull-up resistor, which ready-made modules usually include.',
    ],
    challenge: ['So sánh nhiệt độ của ly nước đá và ly nước ấm.', 'Compare a glass of ice water with a glass of warm water.'],
    sim: 'temperature',
    build: (k) =>
      alarm(k, 1000, { label: ['Nhiệt độ', 'Temperature'], read: block('esp32_ds18b20_read', { PIN: k.pin() }), unit: 'C' }, 'GT', 35),
  },
  {
    id: 'ntc',
    title: ['Nhiệt độ NTC 10K', 'NTC 10K thermistor'],
    goal: ['Đo nhiệt độ bằng điện trở nhiệt giá rẻ.', 'Measure temperature with a low-cost thermistor.'],
    how: [
      'Điện trở của NTC giảm khi nóng lên. Mạch đọc điện áp ở chân analog rồi tính ngược ra nhiệt độ.',
      'The resistance of an NTC falls as it warms up. The board reads the voltage on an analog pin and works the temperature back out.',
    ],
    challenge: ['Dùng hai ngón tay giữ đầu cảm biến để LED bật sáng.', 'Hold the tip between two fingers until the LED turns on.'],
    sim: 'temperature',
    build: (k) => analog(k, 'esp32_ntc_read', ['Nhiệt độ', 'Temperature'], 'C', 'GT', 32),
  },
  {
    id: 'mq2',
    title: ['Khói và khí gas MQ-2', 'MQ-2 smoke and gas'],
    goal: ['Phát hiện khói và khí gas rò rỉ, bật đèn cảnh báo.', 'Detect smoke and leaking gas, and light a warning LED.'],
    how: [
      'Bên trong MQ-2 có dây nung nên cảm biến sẽ ấm lên. Cần chờ vài phút sau khi cấp điện để số đo ổn định. Giá trị là mức tương đối, không phải ppm.',
      'The MQ-2 has a heater inside, so it gets warm. Wait a few minutes after power-up for stable values. The reading is a relative level, not ppm.',
    ],
    challenge: ['Ghi lại mức nền trong phòng thoáng rồi đặt ngưỡng cao hơn mức đó một chút.', 'Note the level in fresh air, then set the limit slightly above it.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_mq2_gas_read', ['Khí gas', 'Gas'], '%', 'GT', 40),
  },
  {
    id: 'mq3',
    title: ['Nồng độ cồn MQ-3', 'MQ-3 alcohol'],
    goal: ['Nhận biết hơi cồn trong không khí.', 'Notice alcohol vapour in the air.'],
    how: [
      'MQ-3 nhạy với hơi cồn. Thử với bông tẩm cồn sát khuẩn đặt gần cảm biến, không đổ trực tiếp lên module.',
      'The MQ-3 reacts to alcohol vapour. Test it with a cotton pad dipped in sanitiser held nearby, never poured on the module.',
    ],
    challenge: ['Thêm còi kêu khi vượt ngưỡng.', 'Add a buzzer that sounds above the limit.'],
    warning: ['Chỉ để học. Không dùng kết quả này để quyết định có được lái xe hay không.', 'For learning only. Never use it to decide whether someone may drive.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_mq3_alcohol_read', ['Nồng độ cồn', 'Alcohol'], '%', 'GT', 40),
  },
  {
    id: 'steam',
    title: ['Hơi nước, giọt mưa', 'Steam and droplets'],
    goal: ['Nhận biết hơi nước hoặc giọt nước đọng trên mặt cảm biến.', 'Notice steam or droplets on the sensor surface.'],
    how: [
      'Nước làm nối các đường mạch hở trên mặt cảm biến, càng nhiều nước thì tín hiệu càng lớn.',
      'Water bridges the open tracks on the sensor. The more water, the stronger the signal.',
    ],
    challenge: ['Dùng servo làm cần gạt nước tự chạy khi có giọt nước.', 'Use a servo as a wiper that starts by itself when it gets wet.'],
    sim: 'soil',
    build: (k) => analog(k, 'esp32_steam_read', ['Hơi nước', 'Moisture'], '%', 'GT', 40, { ms: 500 }),
  },
  {
    id: 'flame',
    title: ['Phát hiện lửa', 'Flame detection'],
    goal: ['Bật cảnh báo khi có ngọn lửa trước cảm biến.', 'Raise an alert when there is a flame in front of the sensor.'],
    how: [
      'Ngọn lửa phát ra tia hồng ngoại mà mắt thường không thấy. Vặn biến trở nhỏ trên module để chỉnh độ nhạy.',
      'A flame gives off infrared light that eyes cannot see. Turn the small trimmer on the module to set the sensitivity.',
    ],
    challenge: ['Cho còi kêu 3 tiếng mỗi khi thấy lửa.', 'Beep 3 times whenever a flame is seen.'],
    warning: ['Thử với bật lửa hoặc nến phải có người lớn bên cạnh, giữ cách cảm biến ít nhất 20 cm.', 'Only test with a lighter or candle with an adult present, at least 20 cm from the sensor.'],
    sim: 'flame',
    build: (k) => detect(k, 'esp32_flame_detected', ['Có lửa!', 'Fire!']),
  },
  {
    id: 'flame-level',
    title: ['Cường độ lửa (analog)', 'Flame strength (analog)'],
    goal: ['Biết ngọn lửa gần hay xa thay vì chỉ có hoặc không.', 'Tell whether a flame is near or far, not just present or absent.'],
    how: [
      'Chân AO của cùng module cho tín hiệu liên tục: lửa càng gần thì phần trăm càng cao. Ánh nắng cũng có hồng ngoại nên có thể gây nhiễu.',
      'The AO pin of the same module gives a continuous signal: the closer the flame, the higher the percentage. Sunlight also contains infrared and may disturb it.',
    ],
    challenge: ['Chia thành 3 mức an toàn, chú ý, nguy hiểm và in ra chữ tương ứng.', 'Split the range into safe, caution and danger, and print the matching word.'],
    warning: ['Luôn có người lớn bên cạnh khi thử với lửa.', 'Always have an adult present when testing with fire.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_flame_analog_read', ['Mức lửa', 'Flame level'], '%', 'GT', 50, { ms: 500 }),
  },
  {
    id: 'ldr-digital',
    title: ['Cảm biến ánh sáng D/DO', 'Digital light threshold (D/DO)'],
    goal: ['Đọc ngưỡng sáng/tối 0 hoặc 1 từ chân D/DO và bật LED khi trời tối.', 'Read the D/DO light threshold (0 or 1) and light the LED in the dark.'],
    how: [
      'Nối D/DO vào chân GPIO trên sơ đồ. Khi trời tối hơn ngưỡng, D/DO lên mức 1 (LED trên bo sáng); khi chiếu sáng vượt ngưỡng, D/DO xuống mức 0. Xoay biến trở xanh trên module để chỉnh điểm chuyển mức.',
      'Connect D/DO to the GPIO shown in the diagram. Below the light threshold D/DO outputs 1 (turning the board LED on); in bright light D/DO outputs 0. Turn the onboard trimmer to set the switching point.',
    ],
    challenge: ['Xoay biến trở trên module để đèn chỉ bật khi bạn lấy tay che cảm biến.', 'Adjust the trimmer so the LED only turns on when your hand shades the sensor.'],
    sim: 'light',
    build: (k) => alarm(k, 500, { label: ['D/DO', 'D/DO'], read: block('esp32_ldr_digital_read', { PIN: k.pin() }), unit: '' }, 'GT', 0),
  },
  {
    id: 'ldr',
    title: ['Cảm biến ánh sáng A/AO (quang trở)', 'Analog light sensor A/AO (LDR)'],
    goal: ['Đo độ sáng mượt từ 0–100% và bật LED khi trời tối.', 'Measure smooth 0–100% brightness and light the LED in the dark.'],
    how: [
      'Khối tự lọc nhiễu ADC và nhấp nháy đèn phòng 100Hz để hiển thị 0% khi che tối và 100% khi chiếu sáng mạnh (mặc định tối 92%, sáng 8% cho module 4 chân A/D). Nếu dùng module 3 chân S có áp tăng khi sáng, đổi tùy chọn trên khối sang "3 chân S".',
      'The block filters ADC noise and 100Hz room-lamp flicker to read 0% in darkness and 100% in bright light (default 92% dark, 8% bright for 4-pin A/D modules). Switch to "3-pin S" on the block if your module voltage rises with light.',
    ],
    challenge: ['Mở bài "Đèn thông minh" để điều khiển đèn rời theo ánh sáng.', 'Open the "Smart lamp" lesson to control a separate lamp with light.'],
    sim: 'light',
    build: (k) => analog(k, 'esp32_ldr_read', ['Ánh sáng', 'Light'], '%', 'LT', 30, { ms: 500 }),
  },
];

export const MOTION_LESSONS: Lesson[] = [
  {
    id: 'pir',
    title: ['Chuyển động PIR', 'PIR motion'],
    goal: ['Phát hiện có người đi ngang qua.', 'Detect a person walking past.'],
    how: [
      'PIR cảm nhận sự thay đổi thân nhiệt trong tầm nhìn. Sau khi cấp điện cần khoảng 30 đến 60 giây để cảm biến ổn định và phải nối chung GND. Chân đọc đã bật điện trở kéo xuống chống nhiễu; biến pirPrevious lưu trạng thái trước để tránh in lặp.',
      'A PIR sensor notices changing body heat in its view. Allow 30 to 60 seconds after power-up and share GND. The input uses pull-down noise filtering; pirPrevious stores the previous state to avoid repeated messages.',
    ],
    challenge: ['Đứng yên một lúc rồi cử động. Vì sao đèn tắt khi bạn đứng yên?', 'Stand still, then move. Why does the light go off when you do not move?'],
    sim: 'motion',
    build: k => pirProgram(k.pin(),
      [k.led(true), k.print('Có chuyển động!', 'Motion detected!')],
      [k.led(false), k.print('Không phát hiện chuyển động.', 'No motion detected.')],
      k.t('Đọc PIR một lần mỗi vòng. LED và Serial cập nhật lúc bắt đầu và khi trạng thái thay đổi.',
          'Read PIR once per loop. Update the LED and Serial initially and whenever motion changes.')),

  },
  {
    id: 'ultrasonic',
    title: ['Khoảng cách siêu âm HC-SR04', 'HC-SR04 ultrasonic distance'],
    goal: ['Đo khoảng cách tới vật cản theo cm.', 'Measure the distance to an obstacle in cm.'],
    how: [
      'Chân Trig phát ra tiếng siêu âm, chân Echo cho biết bao lâu thì tiếng vọng quay lại. Biết tốc độ âm thanh là tính được khoảng cách. Đo tốt từ khoảng 2 tới 400 cm.',
      'Trig sends an ultrasonic click, Echo tells how long the echo takes. Knowing the speed of sound gives the distance. It works from about 2 to 400 cm.',
    ],
    challenge: ['Đo chiều cao của bạn bằng cách gắn cảm biến trên cao.', 'Mount the sensor up high and measure how tall you are.'],
    sim: 'distance',
    build: (k) =>
      alarm(
        k,
        500,
        { label: ['Khoảng cách', 'Distance'], read: block('esp32_ultrasonic_read', { TRIG: k.pin(), ECHO: k.pin() }), unit: 'cm' },
        'LT',
        20,
      ),
  },
  {
    id: 'obstacle',
    title: ['Vật cản hồng ngoại', 'Infrared obstacle sensor'],
    goal: ['Nhận biết vật ở ngay phía trước, dùng cho xe tránh vật cản.', 'Notice an object right in front, as used on obstacle-avoiding robots.'],
    how: [
      'Module phát tia hồng ngoại và chờ tia dội lại. Vật màu đen hấp thụ tia nên khó phát hiện hơn vật sáng màu.',
      'The module sends infrared light and waits for the reflection. Black objects absorb it, so they are harder to see than light ones.',
    ],
    challenge: ['Đếm số lần có vật đi qua bằng một biến.', 'Count how many objects pass, using a variable.'],
    sim: 'flame',
    build: (k) => detect(k, 'esp32_obstacle_avoidance', ['Có vật cản', 'Obstacle ahead']),
  },
  {
    id: 'line',
    title: ['Dò đường (dò line)', 'Line tracking'],
    goal: ['Nhận biết vạch đen trên nền trắng cho xe chạy theo vạch.', 'Tell a black line from a white floor, for a line-following robot.'],
    how: [
      'Nền trắng phản xạ hồng ngoại, vạch đen thì không. Đặt cảm biến cách mặt sàn khoảng 1 cm.',
      'White floors reflect infrared, black lines do not. Keep the sensor about 1 cm above the floor.',
    ],
    challenge: ['Dùng hai cảm biến trái, phải để biết xe đang lệch về bên nào.', 'Use a left and a right sensor to know which way the robot drifts.'],
    sim: 'flame',
    build: (k) => detect(k, 'esp32_line_tracking', ['Trên vạch đen', 'On the black line'], { TARGET: 'BLACK' }),
  },
  {
    id: 'photo-interrupter',
    title: ['Quang chữ U', 'Photo interrupter'],
    goal: ['Phát hiện vật đi qua khe hẹp, dùng để đếm vòng quay.', 'Detect something passing through a narrow slot, used to count rotations.'],
    how: [
      'Một bên khe phát tia sáng, bên kia nhận. Vật chắn giữa khe sẽ cắt tia và làm tín hiệu đổi.',
      'One side of the slot emits light, the other receives it. Anything in between breaks the beam and changes the signal.',
    ],
    challenge: ['Cắt một đĩa giấy có khe và đếm số khe đi qua mỗi giây.', 'Cut slots in a paper disc and count how many pass each second.'],
    sim: 'motion',
    build: (k) => detect(k, 'esp32_photo_interrupter', ['Có vật trong khe', 'Slot is blocked']),
  },
  {
    id: 'adxl345',
    title: ['Gia tốc ADXL345', 'ADXL345 accelerometer'],
    goal: ['Đo độ nghiêng và rung lắc theo 3 trục X, Y, Z.', 'Measure tilt and shaking along the X, Y and Z axes.'],
    how: [
      'Khi nằm yên, cảm biến vẫn đo được trọng lực: trục hướng lên trên cho khoảng 1 g. Nghiêng mạch thì 1 g đó chia sang các trục khác.',
      'Even at rest it feels gravity: the axis pointing up reads about 1 g. Tilt the board and that 1 g is shared with the other axes.',
    ],
    challenge: ['Lật mạch theo từng hướng và tìm xem trục nào cho 1 g.', 'Turn the board each way and find which axis reads 1 g.'],
    build: (k) => {
      const read = (AXIS: string) => block('esp32_adxl345_read', { AXIS });
      return monitor(k, 500, [
        { label: ['Trục X', 'X axis'], read: read('X'), unit: 'g' },
        { label: ['Trục Y', 'Y axis'], read: read('Y'), unit: 'g' },
        { label: ['Trục Z', 'Z axis'], read: read('Z'), unit: 'g' },
      ]);
    },
  },
  {
    id: 'tilt',
    title: ['Cảm biến nghiêng', 'Tilt sensor'],
    goal: ['Biết vật đang đứng thẳng hay bị nghiêng, đổ.', 'Know whether an object is upright or tipped over.'],
    how: [
      'Bên trong có một viên bi nhỏ. Khi nghiêng, bi lăn và làm đóng hoặc hở mạch.',
      'There is a small ball inside. When tilted, the ball rolls and opens or closes the contact.',
    ],
    challenge: ['Làm hộp quà kêu bíp khi có người nhấc lên.', 'Make a gift box that beeps when someone lifts it.'],
    sim: 'motion',
    build: (k) => detect(k, 'esp32_tilt_sensor', ['Đang bị nghiêng', 'Tilted']),
  },
  {
    id: 'collision',
    title: ['Công tắc va chạm', 'Collision switch'],
    goal: ['Nhận biết xe đụng vào tường.', 'Notice when a robot bumps into a wall.'],
    how: ['Đây là công tắc nhỏ có cần gạt dài: va chạm làm cần bị ép và đóng mạch.', 'It is a small switch with a long lever: a bump presses the lever and closes the contact.'],
    challenge: ['Cho quạt hoặc động cơ dừng 2 giây mỗi khi va chạm.', 'Stop a motor for 2 seconds after each bump.'],
    sim: 'button',
    build: (k) => detect(k, 'esp32_collision_sensor', ['Va chạm!', 'Bump!']),
  },
  {
    id: 'fsr',
    title: ['Lực nhấn FSR', 'Force sensor (FSR)'],
    goal: ['Đo xem ngón tay nhấn mạnh hay nhẹ.', 'Measure how hard a finger presses.'],
    how: [
      'Màng mỏng này dẫn điện tốt hơn khi bị ép. Nó đo tương đối mạnh hay nhẹ, không thay được cân.',
      'This thin film conducts better when squeezed. It tells strong from light presses but does not replace a scale.',
    ],
    challenge: ['Dùng lực nhấn để điều chỉnh độ sáng của LED.', 'Use the force to set the brightness of an LED.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_fsr_read', ['Lực nhấn', 'Force'], '%', 'GT', 50, { ms: 300 }),
  },
];

export const MAGNET_LESSONS: Lesson[] = [
  {
    id: 'hall',
    title: ['Từ trường Hall', 'Hall magnetic sensor'],
    goal: ['Phát hiện nam châm đến gần mà không cần chạm.', 'Detect a magnet nearby without touching it.'],
    how: ['Từ trường làm lệch dòng điện trong chip, cảm biến đổi điều đó thành tín hiệu có hoặc không.', 'A magnetic field bends the current in the chip, and the sensor turns that into a yes or no signal.'],
    challenge: ['Gắn nam châm lên bánh xe và đếm số vòng quay.', 'Fix a magnet to a wheel and count its turns.'],
    sim: 'flame',
    build: (k) => detect(k, 'esp32_hall_sensor', ['Có nam châm', 'Magnet detected']),
  },
  {
    id: 'reed',
    title: ['Công tắc từ (cửa)', 'Reed switch (door)'],
    goal: ['Biết cửa đang đóng hay mở.', 'Know whether a door is open or closed.'],
    how: ['Hai lá thép mỏng trong ống thủy tinh hút dính vào nhau khi có nam châm. Gắn nam châm trên cánh cửa, công tắc trên khung.', 'Two thin steel strips in a glass tube snap together near a magnet. Put the magnet on the door and the switch on the frame.'],
    challenge: ['Kêu còi nếu cửa mở quá 10 giây.', 'Sound a buzzer if the door stays open for more than 10 seconds.'],
    sim: 'flame',
    build: (k) => detect(k, 'esp32_reed_switch', ['Cửa đang đóng', 'Door closed']),
  },
  {
    id: 'sound',
    title: ['Mức âm thanh', 'Sound level'],
    goal: ['Vỗ tay để bật đèn.', 'Clap to switch on a light.'],
    how: ['Micro đổi âm thanh thành điện áp lên xuống. Tiếng vỗ tay rất ngắn nên chương trình phải đọc thật nhanh.', 'The microphone turns sound into a changing voltage. A clap is very short, so the program must read quickly.'],
    challenge: ['Dùng một biến để vỗ tay lần đầu bật, lần sau tắt.', 'Use a variable so the first clap turns it on and the next turns it off.'],
    sim: 'analog',
    build: (k) => analog(k, 'esp32_sound_read', ['Âm thanh', 'Sound'], '%', 'GT', 60, { ms: 100 }),
  },
  {
    id: 'rfid',
    title: ['Thẻ từ RFID', 'RFID cards'],
    goal: ['Đọc mã riêng của từng thẻ từ.', 'Read the unique code of each RFID card.'],
    how: ['Mỗi thẻ 13,56 MHz có một mã gọi là UID. Bài này dùng loại module RFID giao tiếp I2C (địa chỉ 0x28); nếu bạn có RC522 dây SPI thì đổi lựa chọn trên khối.', 'Every 13.56 MHz card has a code called the UID. This lesson uses an I2C RFID module (address 0x28); for an RC522 with SPI wiring, change the option on the block.'],
    challenge: ['Ghi lại mã của hai thẻ rồi chào tên khác nhau cho mỗi thẻ.', 'Note the codes of two cards and greet each one by a different name.'],
    sim: 'button',
    build: (k) => ({
      loop: [
        when(block('esp32_rfid_card_present', { BUS: 'I2C' }), [
          k.print('Mã thẻ', 'Card', block('esp32_rfid_read_uid', { BUS: 'I2C' })),
        ]),
        sleepMs(500),
      ],
      explain: k.t(
        'Nửa giây một lần, mạch hỏi có thẻ hay không. Có thẻ thì đọc mã và in ra Serial Monitor.',
        'Twice a second the board checks for a card. If there is one, it reads the code and prints it.',
      ),
    }),
  },
  {
    id: 'ir-remote',
    title: ['Điều khiển từ xa hồng ngoại', 'Infrared remote'],
    goal: ['Đọc mã từng phím trên remote.', 'Read the code of each key on a remote control.'],
    how: ['Remote chớp đèn hồng ngoại theo một chuỗi mã chuẩn NEC. Mắt thu đổi chuỗi đó thành con số. Mỗi phím có một số riêng.', 'The remote flashes infrared light in the NEC code. The receiver turns it into a number, different for every key.'],
    challenge: ['Ghi lại mã phím 1 và 2, rồi dùng chúng để bật và tắt LED.', 'Note the codes of keys 1 and 2, then use them to switch the LED on and off.'],
    sim: 'flame',
    build: (k) => ({
      variables: [{ id: 'doc_key', name: k.t('maPhim', 'keyCode') }],
      loop: [
        setVar('doc_key', block('esp32_ir_recv_code', { PIN: k.pin() })),
        when(compare(getVar('doc_key'), 'GT', 0), [k.print('Mã phím', 'Key code', getVar('doc_key'))]),
        sleepMs(50),
      ],
      explain: k.t(
        'Mã đọc được cất vào biến. Khi không có phím nào, giá trị là -1 nên chương trình chỉ in khi mã lớn hơn 0.',
        'The code is stored in a variable. With no key pressed the value is -1, so the program only prints codes above 0.',
      ),
    }),
  },
  {
    id: 'rtc',
    title: ['Đồng hồ DS1307', 'DS1307 clock'],
    goal: ['Giữ giờ chính xác kể cả khi mất điện.', 'Keep the time even when the power is off.'],
    how: ['Module có pin cúc áo riêng nên đồng hồ vẫn chạy khi rút nguồn. Chỉ cần cài giờ một lần.', 'The module has its own coin cell, so the clock keeps running when unplugged. You only set the time once.'],
    challenge: ['Hẹn giờ: bật LED vào đúng một phút bạn chọn.', 'Make an alarm: light the LED at a minute you choose.'],
    build: (k) => {
      const now = new Date();
      const read = (FIELD: string) => block('esp32_ds1307_read', { FIELD });
      return {
        setup: [
          block('esp32_ds1307_set', undefined, {
            YEAR: num(now.getFullYear()),
            MONTH: num(now.getMonth() + 1),
            DAY: num(now.getDate()),
            HOUR: num(now.getHours()),
            MIN: num(now.getMinutes()),
            SEC: num(0),
          }),
        ],
        loop: [k.print('Giờ', 'Hour', read('HOUR')), k.print('Phút', 'Minute', read('MIN')), sleepS(5)],
        explain: k.t(
          'Khối cài giờ chạy lúc khởi động, đã điền sẵn giờ hiện tại. Nạp một lần cho đồng hồ đúng giờ, sau đó bỏ khối này ra rồi nạp lại, nếu không mỗi lần bật nguồn giờ sẽ bị đặt lại.',
          'The set block runs at start and is filled with the current time. Upload once to set the clock, then remove that block and upload again; otherwise the time is reset at every power-up.',
        ),
      };
    },
  },
];

export const INPUT_LESSONS: Lesson[] = [
  {
    id: 'button',
    title: ['Nút nhấn', 'Push button'],
    goal: ['Nhấn giữ nút thì LED sáng, thả ra thì tắt.', 'Hold the button to light the LED, release it to turn it off.'],
    how: ['Nút nối chân tín hiệu với GND. Điện trở kéo lên có sẵn trong chip giữ chân ở mức CAO khi không nhấn. Khối lệnh đã đảo giúp bạn: nhấn là "đúng".', 'The button connects the pin to GND. A pull-up resistor inside the chip keeps the pin HIGH when released. The block already flips this for you: pressed means "true".'],
    challenge: ['Làm công tắc đèn: nhấn một lần để bật, nhấn lần nữa để tắt.', 'Make a light switch: press once for on, press again for off.'],
    sim: 'button',
    build: (k) => detect(k, 'esp32_button_pressed', ['Nút đang được nhấn', 'Button pressed']),
  },
  {
    id: 'ad-button',
    title: ['5 nút nhấn một dây', '5 buttons on one wire'],
    goal: ['Đọc 5 nút nhấn mà chỉ tốn một chân của mạch.', 'Read 5 buttons with only one pin.'],
    how: ['Mỗi nút nối qua một điện trở khác nhau nên tạo ra một điện áp riêng. Chân analog đo điện áp để biết nút nào được nhấn. Số 0 nghĩa là không nhấn.', 'Each button goes through a different resistor and gives its own voltage. The analog pin measures it to know which button is pressed. 0 means none.'],
    challenge: ['Gán mỗi nút một nốt nhạc để làm đàn 5 phím.', 'Give each button a note to make a 5-key piano.'],
    sim: 'button',
    build: (k) => {
      const PIN = k.adc();
      return {
        loop: [
          k.print('Phím', 'Key', block('esp32_ad_button_5ch', { PIN })),
          when(block('esp32_ad_button_is_pressed', { PIN, KEY: '1' }), [k.led(true)], [k.led(false)]),
          sleepMs(200),
        ],
        explain: k.t(
          'Chương trình in số thứ tự phím đang nhấn (0 đến 5). Riêng phím SW1 làm LED trên mạch sáng.',
          'The program prints the number of the pressed key (0 to 5). Key SW1 also lights the on-board LED.',
        ),
      };
    },
  },
  {
    id: 'touch',
    title: ['Nút chạm điện dung', 'Capacitive touch'],
    goal: ['Chạm nhẹ ngón tay để bật đèn.', 'Light the LED with a gentle touch.'],
    how: ['Cơ thể người tích điện nhẹ, ngón tay lại gần làm thay đổi điện dung. Cảm biến vẫn hoạt động qua lớp giấy hoặc nhựa mỏng.', 'Your body holds a little charge, so a finger changes the capacitance. It works even through paper or thin plastic.'],
    challenge: ['Dán cảm biến dưới tờ giấy vẽ hình nút bấm của riêng bạn.', 'Hide the sensor under a sheet of paper with your own button drawn on it.'],
    sim: 'button',
    build: (k) => detect(k, 'esp32_touch_sensor', ['Đang chạm', 'Touched']),
  },
  {
    id: 'potentiometer',
    title: ['Biến trở xoay', 'Potentiometer'],
    goal: ['Vặn núm để thay đổi một con số từ 0 tới 100%.', 'Turn a knob to change a number from 0 to 100%.'],
    how: ['Biến trở chia điện áp theo vị trí núm vặn. Chân analog đọc điện áp đó.', 'A potentiometer divides the voltage according to the knob position. The analog pin reads that voltage.'],
    challenge: ['Dùng biến trở chỉnh độ sáng LED hoặc góc servo.', 'Use the knob to set LED brightness or a servo angle.'],
    sim: 'knob',
    build: (k) => analog(k, 'esp32_potentiometer_read', ['Núm xoay', 'Knob'], '%', 'GT', 50, { ms: 300, fields: { MODE: 'PERCENT' } }),
  },
  {
    id: 'encoder',
    title: ['Núm xoay Encoder', 'Rotary encoder'],
    goal: ['Xoay núm để tăng giảm số, nhấn núm để đặt về 0.', 'Turn the knob to count up and down, press it to reset to 0.'],
    how: ['Khác biến trở, encoder xoay được mãi và báo từng nấc. Nhìn chân CLK và DT chân nào đổi trước thì biết chiều xoay.', 'Unlike a potentiometer, an encoder turns forever and reports each click. Which of CLK or DT changes first tells the direction.'],
    challenge: ['Giới hạn số đếm trong khoảng 0 tới 100.', 'Keep the count between 0 and 100.'],
    sim: 'button',
    build: (k) => {
      const read = block('esp32_encoder_read', { CLK: k.pin(), DT: k.pin() });
      const press = block('esp32_encoder_sw_pressed', { PIN: k.pin() });
      return {
        variables: [
          { id: 'doc_step', name: k.t('buocXoay', 'knobStep') },
          { id: 'doc_position', name: k.t('viTri', 'position') },
        ],
        setup: [setVar('doc_position', number(0))],
        loop: [
          setVar('doc_step', read),
          when(compare(getVar('doc_step'), 'NEQ', 0), [
            addToVar('doc_position', getVar('doc_step')),
            k.print('Vị trí', 'Position', getVar('doc_position')),
          ]),
          when(press, [setVar('doc_position', number(0))]),
          sleepMs(2),
        ],
        explain: k.t(
          'Mỗi nấc xoay cho +1 hoặc -1, chương trình cộng vào biến vị trí rồi in ra. Nhấn núm thì vị trí về 0. Thời gian chờ rất ngắn để không bỏ sót nấc nào.',
          'Each click gives +1 or -1, which is added to the position and printed. Pressing the knob resets it. The wait is very short so that no click is missed.',
        ),
      };
    },
  },
  {
    id: 'joystick',
    title: ['Cần điều khiển Joystick', 'Joystick'],
    goal: ['Đọc hướng gạt và nút nhấn của cần điều khiển.', 'Read the direction and the button of a joystick.'],
    how: ['Joystick gồm hai biến trở (trục X, Y) và một nút nhấn. Khi thả tay, giá trị nằm quanh 0.', 'A joystick is two potentiometers (X and Y) and a button. When released, the values stay around 0.'],
    challenge: ['Dùng trục X để điều khiển servo xoay trái phải.', 'Use the X axis to turn a servo left and right.'],
    sim: 'knob',
    build: (k) => {
      const axis = (AXIS: string) => block('esp32_joystick_axis_read', { AXIS, PIN: k.adc() });
      const x = axis('X');
      // The ESP8266 has a single analog input
      const y = k.board.adcPins.length > 1 ? axis('Y') : undefined;
      return {
        loop: [
          k.print('Trục X', 'X axis', x),
          ...(y ? [k.print('Trục Y', 'Y axis', y)] : []),
          when(block('esp32_joystick_sw_pressed', { PIN: k.pin() }), [k.print('Nhấn cần', 'Pressed')]),
          sleepMs(300),
        ],
        explain: y
          ? k.t('Chương trình in giá trị hai trục, và in thêm một dòng khi cần được nhấn xuống.', 'The program prints both axes, plus one more line while the stick is pressed.')
          : k.t(
              'Board này chỉ có một chân analog nên bài chỉ đọc trục X, và in thêm một dòng khi cần được nhấn xuống.',
              'This board has a single analog pin, so only the X axis is read, plus one more line while the stick is pressed.',
            ),
      };
    },
  },
];

const blinkLoop = (on: BlockJson, off: BlockJson, ms: number) => [on, sleepMs(ms), off, sleepMs(ms)];

export const OUTPUT_LESSONS: Lesson[] = [
  {
    id: 'led',
    title: ['Module LED đơn', 'LED module'],
    goal: ['Bật sáng hẳn, sáng mờ rồi tắt một đèn LED.', 'Make an LED fully bright, then dim, then off.'],
    how: ['Module LED đã có sẵn điện trở bảo vệ. Khối "độ sáng" dùng PWM nên phải cắm vào chân có PWM.', 'The module already includes a protective resistor. The brightness block uses PWM, so it needs a PWM pin.'],
    challenge: ['Dùng biến trở để chỉnh độ sáng.', 'Use a potentiometer to set the brightness.'],
    build: (k) => {
      const PIN = k.pwm();
      const level = (percent: number) => block('esp32_led_brightness', { PIN }, { BRIGHTNESS: num(percent) });
      return {
        loop: [level(100), sleepMs(800), level(20), sleepMs(800), level(0), sleepMs(800)],
        explain: k.t('Đèn sáng 100%, rồi 20%, rồi tắt, mỗi mức giữ 0,8 giây.', 'The LED shows 100%, then 20%, then off, holding each for 0.8 s.'),
      };
    },
  },
  {
    id: 'rgb',
    title: ['LED RGB đổi màu', 'RGB LED'],
    goal: ['Pha màu từ ba màu đỏ, xanh lá, xanh dương.', 'Mix colours from red, green and blue.'],
    how: ['Trong một bóng có 3 đèn nhỏ. Mỗi màu nhận giá trị 0 tới 255, trộn lại sẽ ra màu khác. Ví dụ đỏ với xanh lá thành vàng.', 'One bulb holds 3 tiny LEDs. Each colour takes a value from 0 to 255, and mixing them gives new colours. Red and green make yellow.'],
    challenge: ['Tìm công thức pha ra màu tím và màu cam.', 'Find the recipe for purple and for orange.'],
    build: (k) => {
      const pins = { R_PIN: k.pwm(), G_PIN: k.pwm(), B_PIN: k.pwm() };
      const color = (r: number, g: number, b: number) => block('esp32_rgb_led_module', pins, { R: num(r), G: num(g), B: num(b) });
      return {
        loop: [color(255, 0, 0), sleepS(1), color(0, 255, 0), sleepS(1), color(0, 0, 255), sleepS(1)],
        explain: k.t('Đèn lần lượt sáng đỏ, xanh lá, xanh dương, mỗi màu 1 giây.', 'The LED shows red, green and blue in turn, 1 s each.'),
      };
    },
  },
  {
    id: 'neopixel',
    title: ['Dải LED NeoPixel (SK6812)', 'NeoPixel strip (SK6812)'],
    goal: ['Điều khiển màu từng bóng trong dải LED chỉ bằng một dây.', 'Set the colour of every LED in a strip with one wire.'],
    how: ['Mỗi bóng có chip riêng, nhận màu của mình rồi chuyển phần còn lại cho bóng kế tiếp. Bóng đầu tiên mang số 0.', 'Each LED has its own chip that keeps its colour and passes the rest on. The first LED is number 0.'],
    challenge: ['Dùng biến và vòng lặp để một chấm sáng chạy dọc dải đèn.', 'Use a variable and a loop to make a dot of light run along the strip.'],
    build: (k) => {
      const PIN = k.pin();
      const rgb = (r: number, g: number, b: number) => ({ R: num(r), G: num(g), B: num(b) });
      const fill = (r: number, g: number, b: number) => block('esp32_sk6812_fill', { PIN }, { COUNT: num(12), ...rgb(r, g, b) });
      const pixel = (index: number, r: number, g: number, b: number) =>
        block('esp32_sk6812_set_pixel', { PIN }, { COUNT: num(12), INDEX: num(index), ...rgb(r, g, b) });
      return {
        loop: [fill(0, 40, 80), sleepMs(500), pixel(0, 255, 0, 0), sleepMs(500), pixel(6, 255, 160, 0), sleepS(1)],
        explain: k.t(
          'Tô cả 12 bóng màu xanh, sau đó đổi bóng số 0 thành đỏ và bóng số 6 thành vàng cam.',
          'Fill all 12 LEDs with blue, then turn LED 0 red and LED 6 amber.',
        ),
      };
    },
  },
  {
    id: 'traffic-light',
    title: ['Đèn giao thông', 'Traffic light'],
    goal: ['Làm đèn giao thông chạy đúng thứ tự xanh, vàng, đỏ.', 'Build a traffic light that runs green, yellow, red.'],
    how: ['Module có 3 LED riêng, mỗi LED một chân. Khối lệnh bật một màu và tự tắt hai màu còn lại.', 'The module has 3 LEDs on 3 pins. The block turns one colour on and the other two off.'],
    challenge: ['Thêm nút xin sang đường cho người đi bộ.', 'Add a button that lets pedestrians ask to cross.'],
    build: (k) => {
      const pins = { R_PIN: k.pin(), Y_PIN: k.pin(), G_PIN: k.pin() };
      const show = (STATE: string) => block('esp32_traffic_lights', { ...pins, STATE });
      return {
        loop: [show('GREEN'), sleepS(5), show('YELLOW'), sleepS(2), show('RED'), sleepS(5)],
        explain: k.t('Đèn xanh 5 giây, vàng 2 giây, đỏ 5 giây rồi lặp lại.', 'Green for 5 s, yellow for 2 s, red for 5 s, then repeat.'),
      };
    },
  },
  {
    id: 'laser',
    title: ['Tia laser', 'Laser module'],
    goal: ['Bật tắt tia laser đỏ theo nhịp.', 'Switch a red laser on and off.'],
    how: ['Module laser điều khiển giống LED: mức CAO là phát tia.', 'The laser is driven like an LED: HIGH turns the beam on.'],
    challenge: ['Chiếu laser vào quang trở để làm hàng rào báo động.', 'Aim the laser at a light sensor to build a trip-wire alarm.'],
    warning: ['Không chiếu laser vào mắt người, thú cưng hoặc gương.', 'Never point the laser at eyes, pets or mirrors.'],
    build: (k) => {
      const PIN = k.pin();
      return {
        loop: blinkLoop(block('esp32_laser_module', { PIN, STATE: '1' }), block('esp32_laser_module', { PIN, STATE: '0' }), 500),
        explain: k.t('Tia laser bật nửa giây, tắt nửa giây.', 'The laser is on for half a second, then off for half a second.'),
      };
    },
  },
  {
    id: 'dot-matrix',
    title: ['Ma trận LED 8x8', '8x8 LED matrix'],
    goal: ['Hiện các hình nhỏ như trái tim, mặt cười.', 'Show small pictures such as a heart or a smile.'],
    how: ['Chip HT16K33 lo việc quét 64 bóng LED, mạch chỉ cần gửi hình qua hai dây I2C.', 'The HT16K33 chip refreshes the 64 LEDs, so the board only sends the picture over two I2C wires.'],
    challenge: ['Cho mặt cười hiện khi nhấn nút, mặt buồn khi thả ra.', 'Show a smile while a button is pressed and a sad face when released.'],
    build: (k) => {
      const icon = (ICON: string) => block('esp32_ht16k33_icon', { ICON });
      return {
        loop: [icon('HEART'), sleepS(1), icon('SMILE'), sleepS(1), block('esp32_ht16k33_clear'), sleepMs(500)],
        explain: k.t('Hiện trái tim 1 giây, mặt cười 1 giây, rồi tắt màn hình nửa giây.', 'Show a heart for 1 s, a smile for 1 s, then blank the display for half a second.'),
      };
    },
  },
  {
    id: 'seven-segment',
    title: ['LED 7 đoạn 4 số', '4-digit 7-segment display'],
    goal: ['Hiện số đếm lên màn hình LED 7 đoạn.', 'Show a running count on a 7-segment display.'],
    how: ['Mỗi chữ số ghép từ 7 vạch sáng. Chip TM1650 nhận số cần hiện qua I2C.', 'Each digit is made of 7 bars. The TM1650 chip receives the number over I2C.'],
    challenge: ['Làm đồng hồ đếm ngược từ 60 về 0.', 'Make a countdown from 60 to 0.'],
    build: (k) => ({
      variables: [{ id: 'doc_count', name: k.t('dem', 'count') }],
      setup: [block('esp32_tm1650_clear'), setVar('doc_count', number(0))],
      loop: [
        addToVar('doc_count', number(1)),
        block('esp32_tm1650_number', undefined, { NUM: { block: getVar('doc_count') } }),
        sleepS(1),
      ],
      explain: k.t('Mỗi giây biến đếm tăng thêm 1 và số mới hiện lên màn hình.', 'Each second the counter grows by 1 and the new number is shown.'),
    }),
  },
  {
    id: 'lcd-dot',
    title: ['LCD đồ họa 128x32', '128x32 graphic LCD'],
    goal: ['In chữ lên màn hình LCD nhỏ 4 dòng.', 'Print text on a small 4-line LCD.'],
    how: ['Màn hình cao 32 điểm ảnh, chia thành 4 dòng chữ đánh số 0 tới 3.', 'The screen is 32 pixels high, split into 4 text lines numbered 0 to 3.'],
    challenge: ['In tên bạn ở dòng 0 và lớp của bạn ở dòng 1.', 'Print your name on line 0 and your class on line 1.'],
    build: (k) => {
      const line = (LINE: string, text: string) =>
        block('esp32_lcd128x32_text', { LINE }, { TEXT: { shadow: { type: 'text', fields: { TEXT: text } } }, X: num(0) });
      return {
        setup: [block('esp32_lcd128x32_clear')],
        loop: [line('0', k.t('Xin chao!', 'Hello!')), line('2', 'software.smlab'), sleepS(2)],
        explain: k.t('Xóa màn hình một lần lúc khởi động, sau đó in hai dòng chữ.', 'Clear the screen once at start, then print two lines of text.'),
      };
    },
  },
  {
    id: 'buzzer',
    title: ['Còi chíp', 'Buzzer'],
    goal: ['Cho còi kêu bíp bíp theo nhịp.', 'Make a buzzer beep in a rhythm.'],
    how: ['Còi chủ động tự phát ra âm thanh khi có điện, chỉ cần bật và tắt. Nó không đổi được cao độ; muốn chơi nhạc hãy xem bài "Loa 8002B".', 'An active buzzer makes its own sound when powered, so you only switch it on and off. It cannot change pitch; for music see the "8002B speaker" lesson.'],
    challenge: ['Tạo nhịp báo thức: 4 tiếng ngắn rồi nghỉ 1 giây.', 'Make an alarm-clock rhythm: 4 short beeps, then 1 second of silence.'],
    build: (k) => {
      const PIN = k.pin();
      return {
        loop: [block('esp32_active_buzzer_beep', { PIN }, { MS: num(100) }), sleepMs(100), block('esp32_active_buzzer_beep', { PIN }, { MS: num(100) }), sleepS(1)],
        explain: k.t('Hai tiếng bíp ngắn 0,1 giây, sau đó nghỉ 1 giây.', 'Two short 0.1 s beeps, then 1 s of silence.'),
      };
    },
  },
  {
    id: 'speaker',
    title: ['Loa 8002B phát nốt nhạc', '8002B speaker'],
    goal: ['Phát các nốt Đô, Rê, Mi qua loa khuếch đại.', 'Play the notes C, D, E through an amplified speaker.'],
    how: ['Mỗi nốt nhạc là một tần số: Đô 523 Hz, Rê 587 Hz, Mi 659 Hz. Tần số càng lớn, âm càng cao.', 'Each note is a frequency: C is 523 Hz, D is 587 Hz, E is 659 Hz. Higher frequency means higher pitch.'],
    challenge: ['Thêm Fa 698, Sol 784, La 880 và chơi một bài hát quen thuộc.', 'Add F 698, G 784, A 880 and play a song you know.'],
    build: (k) => {
      const PIN = k.pwm();
      const note = (hz: number) => block('esp32_amp8002b_tone', { PIN }, { FREQ: num(hz), MS: num(300) });
      return {
        loop: [note(523), note(587), note(659), block('esp32_amp8002b_stop', { PIN }), sleepS(1)],
        explain: k.t('Ba nốt Đô, Rê, Mi, mỗi nốt 0,3 giây, rồi nghỉ 1 giây.', 'Three notes, C, D and E, 0.3 s each, then 1 s of silence.'),
      };
    },
  },
];

export const ACTUATOR_LESSONS: Lesson[] = [
  {
    id: 'relay',
    title: ['Rơ-le', 'Relay'],
    goal: ['Đóng ngắt một thiết bị dùng nguồn điện riêng.', 'Switch a device that has its own power supply.'],
    how: ['Cuộn dây trong rơ-le hút công tắc khi có điện, bạn sẽ nghe tiếng "tách". Thiết bị cần điều khiển nối vào cọc COM và NO.', 'A coil inside the relay pulls a switch, which you hear as a click. Connect the device to the COM and NO terminals.'],
    challenge: ['Kết hợp với cảm biến độ ẩm đất để bật máy bơm, xem bài "Vườn thông minh".', 'Combine it with a soil sensor to run a pump, see the "Smart garden" lesson.'],
    warning: ['Chỉ dùng với pin hoặc nguồn 5V, 12V. Không tự đấu điện 220V.', 'Only use batteries or a 5 V / 12 V supply. Do not wire mains voltage yourself.'],
    build: (k) => {
      const PIN = k.pin();
      return {
        loop: blinkLoop(block('esp32_relay_module', { PIN, STATE: '1' }), block('esp32_relay_module', { PIN, STATE: '0' }), 2000),
        explain: k.t('Rơ-le đóng 2 giây rồi ngắt 2 giây, lặp lại.', 'The relay closes for 2 s, opens for 2 s, and repeats.'),
      };
    },
  },
  {
    id: 'servo',
    title: ['Động cơ servo', 'Servo motor'],
    goal: ['Quay tay servo tới các góc 0, 90 và 180 độ.', 'Turn a servo arm to 0, 90 and 180 degrees.'],
    how: ['Servo tự giữ đúng góc được yêu cầu. Servo cần nhiều dòng điện khi quay, nếu mạch bị khởi động lại thì hãy cấp nguồn 5V riêng và nối chung GND.', 'A servo holds the angle you ask for. It draws a lot of current while moving: if the board restarts, give it a separate 5 V supply and share GND.'],
    challenge: ['Dùng biến và vòng lặp để servo quay từ từ từng 5 độ.', 'Use a variable and a loop to move slowly in steps of 5 degrees.'],
    build: (k) => {
      const PIN = k.pwm();
      const turn = (angle: number) => block('esp32_servo_angle', { PIN }, { ANGLE: num(angle) });
      return {
        loop: [turn(0), sleepS(1), turn(90), sleepS(1), turn(180), sleepS(1)],
        explain: k.t('Servo dừng ở mỗi góc 1 giây rồi quay về đầu.', 'The servo stops for 1 s at each angle, then starts over.'),
      };
    },
  },
  {
    id: 'fan-motor',
    title: ['Động cơ quạt 130', '130 fan motor'],
    goal: ['Cho quạt quay thuận, quay ngược và dừng.', 'Spin a fan forwards, backwards and stop it.'],
    how: ['Hai chân INA và INB quyết định chiều quay. Độ rộng xung PWM quyết định tốc độ. Nên cho động cơ dừng một chút trước khi đảo chiều.', 'INA and INB decide the direction, and the PWM width decides the speed. Let the motor stop briefly before reversing.'],
    challenge: ['Làm quạt tự chạy khi nhiệt độ trên 30 độ.', 'Make the fan start by itself above 30 degrees.'],
    build: (k) => {
      const pins = { INA: k.pwm(), INB: k.pwm() };
      const run = (DIR: string, speed: number) => block('esp32_motor130_speed', { ...pins, DIR }, { SPEED: num(speed) });
      const stop = block('esp32_motor130_stop', pins);
      return {
        loop: [run('FWD', 80), sleepS(3), stop, sleepS(1), run('REV', 80), sleepS(3), stop, sleepS(1)],
        explain: k.t('Quay thuận 3 giây, dừng 1 giây, quay ngược 3 giây, dừng 1 giây.', 'Forwards for 3 s, stop for 1 s, backwards for 3 s, stop for 1 s.'),
      };
    },
  },
];

export const DISPLAY_LESSONS: Lesson[] = [
  {
    id: 'spi-display',
    title: ['Màn hình OLED / TFT SPI', 'SPI OLED / TFT display'],
    goal: ['Hiện một dòng chữ qua SPI.', 'Show one line of text over SPI.'],
    how: ['Chọn đúng chip trên module rồi nối năm chân tín hiệu theo khối.', 'Match the module controller and connect the five signal pins shown on the block.'],
    challenge: ['Thay lời chào bằng tên của bạn.', 'Replace the greeting with your name.'],
    build: k => ({
      setup: [block('esp32_spi_display_text', { MODEL: 'ST7789', CLK: k.pin(), DIN: k.pin(), CS: k.pin(), DC: k.pin(), RST: k.pin() }, { TEXT: str('SMLab') })],
      loop: [sleepS(1)],
      explain: k.t('RST khởi động lại màn hình, DC chọn lệnh hoặc dữ liệu.', 'RST resets the panel and DC selects command or data.'),
    }),
  },
  {
    id: 'oled',
    title: ['Màn hình OLED SSD1306', 'SSD1306 OLED screen'],
    goal: ['In chữ và vẽ khung trên màn hình OLED.', 'Print text and draw a frame on an OLED screen.'],
    how: ['Màn hình rộng 128 và cao 64 điểm ảnh. Gốc tọa độ X = 0, Y = 0 nằm ở góc trên bên trái, Y tăng dần xuống dưới. Địa chỉ I2C thường là 0x3C.', 'The screen is 128 pixels wide and 64 high. X = 0, Y = 0 is the top left corner, and Y grows downwards. The I2C address is usually 0x3C.'],
    challenge: ['Thêm khối đảo màu để màn hình chớp nền trắng mỗi giây.', 'Use the invert block to flash a white background every second.'],
    build: (k) => ({
      setup: [
        block('esp32_oled_init', { SIZE: '128x64', ADDR: '0x3C' }),
        block('esp32_oled_shape', { SHAPE: 'RECT' }, { X1: num(0), Y1: num(0), X2: num(127), Y2: num(40) }),
      ],
      loop: [
        block('esp32_oled_text', undefined, {
          TEXT: { shadow: { type: 'text', fields: { TEXT: k.t('Xin chao!', 'Hello!') } } },
          X: num(10),
          Y: num(14),
        }),
        sleepS(1),
      ],
      explain: k.t(
        'Màn hình được khởi tạo và vẽ khung một lần. Vòng lặp in lời chào bên trong khung.',
        'The screen is set up and the frame drawn once. The loop prints the greeting inside the frame.',
      ),
    }),
  },
  {
    id: 'lcd',
    title: ['Màn hình LCD 1602', 'LCD 1602 screen'],
    goal: ['Hiện chữ và số đếm trên màn hình 2 hàng, 16 cột.', 'Show text and a counter on a screen with 2 rows of 16 characters.'],
    how: ['Hàng và cột đều đếm từ 0. Nếu có đèn nền mà không thấy chữ, hãy vặn biến trở xanh phía sau màn hình. LCD này không hiện được chữ có dấu.', 'Rows and columns both count from 0. If the backlight is on but no text shows, turn the blue trimmer on the back. This LCD cannot show accented letters.'],
    challenge: ['Hiện nhiệt độ từ DHT11 ở hàng thứ hai.', 'Show the DHT11 temperature on the second row.'],
    build: (k) => ({
      variables: [{ id: 'doc_count', name: k.t('dem', 'count') }],
      setup: [block('esp32_lcd1602_init', { ADDR: '0x27' }), setVar('doc_count', number(0))],
      loop: [
        addToVar('doc_count', number(1)),
        block('esp32_lcd1602_lines', { ADDR: '0x27' }, {
          LINE1: str('software.smlab'),
          LINE2: { block: k.join(k.label('Đếm', 'Count'), getVar('doc_count')) },
        }),
        sleepS(1),
      ],
      explain: k.t(
        'Mỗi giây số đếm tăng 1, rồi khối LCD viết lại cả hai dòng: tên ở dòng 1, số đếm ở dòng 2.',
        'Every second the count goes up by 1, then the LCD block writes both lines: the name on line 1, the count on line 2.',
      ),
    }),
  },
  {
    id: 'lcd-scroll',
    title: ['Chữ chạy trên LCD 1602', 'Scrolling text on the LCD 1602'],
    goal: ['Cho dòng chữ chạy ngang như bảng quảng cáo.', 'Make a line of text move sideways like a shop sign.'],
    how: ['Chữ chỉ cần in một lần. Mỗi lần gặp khối cuộn, cả màn hình dịch sang một ô, nên lặp lại nhanh thì chữ sẽ chạy.', 'The text is printed only once. Each scroll block moves the whole screen by one character, so repeating it quickly makes the text run.'],
    challenge: ['Cho chữ chạy sang phải và nhanh gấp đôi.', 'Make the text run to the right, twice as fast.'],
    build: (k) => ({
      setup: [
        block('esp32_lcd1602_init', { ADDR: '0x27' }),
        block('esp32_lcd_cursor', { MODEL: '1602', MODE: 'HIDE' }),
        block('esp32_lcd1602_print', { ROW: '0' }, { TEXT: str(k.label('Xin chào!', 'Hello!')), COL: num(0) }),
      ],
      loop: [block('esp32_lcd_scroll', { MODEL: '1602', DIR: 'LEFT' }), sleepMs(400)],
      explain: k.t(
        'Lúc khởi động, màn hình ẩn con trỏ và in lời chào. Vòng lặp dịch chữ sang trái một ô mỗi 0,4 giây.',
        'At start the screen hides the cursor and prints the greeting. The loop moves the text one step left every 0.4 seconds.',
      ),
    }),
  },
  {
    id: 'lcd2004',
    title: ['Màn hình LCD 2004', 'LCD 2004 screen'],
    goal: ['Hiện nhiệt độ và độ ẩm trên màn hình 4 hàng, 20 cột.', 'Show temperature and humidity on a screen with 4 rows of 20 characters.'],
    how: ['Màn hình này dùng chung cách nối I2C với LCD 1602 nhưng rộng hơn, đủ chỗ cho nhiều thông số cùng lúc. Nếu có đèn nền mà không thấy chữ, hãy vặn biến trở xanh phía sau.', 'It uses the same I2C wiring as the LCD 1602 but is larger, so several values fit at once. If the backlight is on but no text shows, turn the blue trimmer on the back.'],
    challenge: ['Dùng khối "nếu" để dòng 4 báo "Nóng quá!" khi trên 35 độ.', 'Use an "if" block so that line 4 says "Too hot!" above 35 degrees.'],
    sim: 'temperature',
    build: (k) => {
      const PIN = k.pin();
      const read = (METRIC: string) => block('esp32_dht_read', { METRIC, SENSOR: 'DHT11', PIN });
      return {
        setup: [block('esp32_lcd2004_init', { ADDR: '0x27' })],
        loop: [
          block('esp32_lcd2004_lines', { ADDR: '0x27' }, {
            LINE1: str(k.label('Phòng học', 'Classroom')),
            LINE2: { block: k.join(k.label('Nhiệt độ', 'Temp'), read('TEMP'), 'C') },
            LINE3: { block: k.join(k.label('Độ ẩm', 'Humidity'), read('HUM'), '%') },
            LINE4: str('software.smlab'),
          }),
          sleepS(2),
        ],
        explain: k.t(
          'Cứ 2 giây, chương trình đọc cảm biến DHT11 rồi viết lại cả 4 dòng.',
          'Every 2 seconds the program reads the DHT11 and writes all 4 lines again.',
        ),
      };
    },
  },
];
