import {
  addToVar,
  block,
  compare,
  either,
  getVar,
  num,
  setVar,
  sleepMs,
  sleepS,
  when,
} from './program';
import { monitor } from './recipes';
import type { Lesson } from './types';

const number = (value: number) => block('math_number', { NUM: value });

export const START_LESSONS: Lesson[] = [
  {
    id: 'blink',
    title: ['Nhấp nháy LED trên mạch', 'Blink the on-board LED'],
    goal: [
      'Chương trình đầu tiên: cho đèn LED có sẵn trên mạch chớp tắt đều đặn. Không cần cắm thêm gì.',
      'Your first program: blink the LED that is already on the board. Nothing to plug in.',
    ],
    how: [
      'Khối "Khi khởi động" chạy một lần khi cấp điện. Khối "Lặp mãi mãi" chạy lại từ đầu mỗi khi làm xong lệnh cuối. Khối chờ giữ nguyên trạng thái để mắt kịp nhìn thấy.',
      'The "On start" block runs once at power-up. "Forever" starts over after its last command. The wait blocks hold each state long enough for your eyes to see it.',
    ],
    challenge: [
      'Đổi 500 thành 100 rồi 1000 và quan sát. Thử làm tín hiệu SOS: 3 chớp ngắn, 3 chớp dài, 3 chớp ngắn.',
      'Change 500 to 100, then 1000, and watch. Then try an SOS signal: 3 short, 3 long, 3 short flashes.',
    ],
    build: (k) => ({
      loop: [k.led(true), sleepMs(500), k.led(false), sleepMs(500)],
      explain: k.t(
        'Bật LED, chờ nửa giây, tắt LED, chờ nửa giây rồi lặp lại.',
        'Turn the LED on, wait half a second, turn it off, wait half a second, repeat.',
      ),
    }),
  },
  {
    id: 'counter',
    title: ['Đếm số trên Serial Monitor', 'Count on the Serial Monitor'],
    goal: [
      'Dùng một biến để đếm và xem kết quả trong khung Serial Monitor ở cuối màn hình.',
      'Use a variable to count, and read the result in the Serial Monitor at the bottom of the screen.',
    ],
    how: [
      'Biến giống như một chiếc hộp có dán tên, cất được một giá trị. Khối "thay đổi" cộng thêm vào giá trị đang có trong hộp. Serial Monitor là nơi mạch gửi chữ về cho bạn đọc.',
      'A variable is a labelled box that holds a value. The "change" block adds to what is already in the box. The Serial Monitor shows the text your board sends back.',
    ],
    challenge: [
      'Cho biến đếm ngược từ 10 về 0, tới 0 thì in "Phóng!".',
      'Make it count down from 10 to 0 and print "Lift-off!" at zero.',
    ],
    build: (k) => ({
      variables: [{ id: 'doc_count', name: k.t('dem', 'count') }],
      setup: [setVar('doc_count', number(0))],
      loop: [addToVar('doc_count', number(1)), k.print('Số đếm', 'Count', getVar('doc_count')), sleepS(1)],
      explain: k.t(
        'Khi khởi động, biến đếm được đặt về 0. Mỗi giây biến tăng thêm 1 và giá trị mới được in ra.',
        'At start the counter is set to 0. Each second it grows by 1 and the new value is printed.',
      ),
    }),
  },
  {
    id: 'digital-output',
    title: ['Xuất tín hiệu ra một chân', 'Drive an output pin'],
    goal: [
      'Bật tắt một đèn LED rời cắm vào chân của mạch, thay vì LED có sẵn.',
      'Switch a separate LED connected to a pin, instead of the built-in one.',
    ],
    how: [
      'Mức CAO nghĩa là chân có điện, mức THẤP nghĩa là bằng GND. LED chỉ sáng khi cắm đúng chiều: chân dài nối về phía chân tín hiệu, chân ngắn nối GND.',
      'HIGH means the pin has voltage, LOW means it equals GND. An LED only lights the right way round: long leg towards the signal pin, short leg to GND.',
    ],
    challenge: [
      'Cắm thêm một LED ở chân khác và cho hai đèn sáng luân phiên.',
      'Add a second LED on another pin and make the two take turns.',
    ],
    build: (k) => {
      const PIN = k.pin();
      return {
        loop: [
          block('esp32_digital_write', { PIN, LEVEL: '1' }),
          sleepMs(500),
          block('esp32_digital_write', { PIN, LEVEL: '0' }),
          sleepMs(500),
        ],
        explain: k.t(
          'Chân tín hiệu lên mức CAO nửa giây rồi xuống mức THẤP nửa giây, nên LED chớp tắt.',
          'The pin goes HIGH for half a second, then LOW for half a second, so the LED blinks.',
        ),
      };
    },
  },
  {
    id: 'pwm-fade',
    title: ['LED sáng dần bằng PWM', 'Fade an LED with PWM'],
    goal: [
      'Cho LED sáng dần lên mười nấc thay vì chỉ bật hoặc tắt.',
      'Make an LED grow brighter in ten steps instead of only on or off.',
    ],
    how: [
      'PWM bật tắt chân rất nhanh, hàng trăm lần mỗi giây. Thời gian bật càng dài so với thời gian tắt thì mắt thấy đèn càng sáng.',
      'PWM switches the pin hundreds of times a second. The longer it stays on compared to off, the brighter the LED looks.',
    ],
    challenge: [
      'Thêm một khối lặp nữa để đèn tối dần lại, tạo hiệu ứng "thở".',
      'Add a second repeat block that dims the LED again, for a "breathing" effect.',
    ],
    build: (k) => {
      const PIN = k.pwm();
      return {
        variables: [{ id: 'doc_level', name: k.t('doSang', 'level') }],
        loop: [
          setVar('doc_level', number(0)),
          block('controls_repeat_ext', undefined, {
            TIMES: num(10),
            DO: {
              block: {
                ...addToVar('doc_level', number(10)),
                next: {
                  block: {
                    ...block('esp32_pwm_write', { PIN }, { DUTY: { block: getVar('doc_level') } }),
                    next: { block: sleepMs(100) },
                  },
                },
              },
            },
          }),
        ],
        explain: k.t(
          'Biến độ sáng bắt đầu từ 0. Khối lặp chạy 10 lần, mỗi lần tăng 10% và chờ 0,1 giây, rồi quay lại từ đầu.',
          'The level starts at 0. The repeat block runs 10 times, adding 10% and waiting 0.1 s each time, then it starts over.',
        ),
      };
    },
  },
  {
    id: 'analog-input',
    title: ['Đọc tín hiệu Analog (ADC)', 'Read an analog signal (ADC)'],
    goal: [
      'Đọc điện áp thay đổi liên tục từ biến trở và xem nó chiếm bao nhiêu phần trăm.',
      'Read a continuously changing voltage from a potentiometer as a percentage.',
    ],
    how: [
      'Chân số chỉ phân biệt có hoặc không. Chân ADC đo được điện áp nằm giữa 0V và điện áp tối đa rồi đổi thành con số. Không phải chân nào cũng có ADC.',
      'A digital pin only knows yes or no. An ADC pin measures a voltage between 0 V and the maximum and turns it into a number. Not every pin has an ADC.',
    ],
    challenge: [
      'Đổi khối đọc sang dạng số thô rồi so sánh với phần trăm.',
      'Switch the block to raw values and compare them with the percentage.',
    ],
    sim: 'knob',
    build: (k) =>
      monitor(k, 300, [
        {
          label: ['Mức analog', 'Analog level'],
          read: block('esp32_adc_read', { PIN: k.adc(), MODE: 'PERCENT' }),
          unit: '%',
        },
      ]),
  },
];

export const PROJECT_LESSONS: Lesson[] = [
  {
    id: 'smart-lamp',
    title: ['Đèn thông minh', 'Smart lamp'],
    goal: [
      'Đèn tự bật khi trời tối và tự tắt khi trời sáng, như đèn đường.',
      'A lamp that turns on in the dark and off in daylight, like a street light.',
    ],
    how: [
      'Quang trở cho biết độ sáng theo phần trăm. Chương trình so sánh con số đó với một ngưỡng để quyết định bật hay tắt đèn.',
      'The light sensor reports brightness as a percentage. The program compares it with a limit to decide whether the lamp is on.',
    ],
    challenge: [
      'Đo độ sáng phòng bạn lúc ban ngày và ban đêm, rồi chọn ngưỡng phù hợp hơn 30.',
      'Measure your room by day and by night, then pick a better limit than 30.',
    ],
    sim: 'light',
    build: (k) => {
      const light = block('esp32_ldr_read', { PIN: k.adc() });
      const PIN = k.pin();
      return {
        loop: [
          k.print('Ánh sáng', 'Light', light, '%'),
          when(
            compare(light, 'LT', 30),
            [block('esp32_led_module', { PIN, STATE: '1' })],
            [block('esp32_led_module', { PIN, STATE: '0' })],
          ),
          sleepMs(500),
        ],
        explain: k.t(
          'Nửa giây một lần, mạch đọc ánh sáng. Nhỏ hơn 30% (trời tối) thì bật đèn, ngược lại thì tắt.',
          'Twice a second the board reads the light. Below 30% (dark) the lamp turns on, otherwise off.',
        ),
      };
    },
  },
  {
    id: 'climate-station',
    title: ['Máy đo nhiệt độ, độ ẩm', 'Temperature and humidity station'],
    goal: [
      'Hiện nhiệt độ và độ ẩm trong phòng lên màn hình OLED.',
      'Show the room temperature and humidity on an OLED screen.',
    ],
    how: [
      'DHT11 gửi số đo qua một dây dữ liệu. Màn hình OLED nhận chữ qua hai dây I2C (SDA, SCL). Phải xóa màn hình trước khi in số mới, nếu không chữ sẽ chồng lên nhau.',
      'The DHT11 sends readings over one data wire. The OLED receives text over two I2C wires (SDA, SCL). Clear the screen before printing new values, or the text overlaps.',
    ],
    challenge: [
      'Vẽ thêm khung chữ nhật quanh màn hình, hoặc in "Nong qua!" khi trên 32 độ.',
      'Draw a frame around the screen, or print "Too hot!" above 32 degrees.',
    ],
    sim: 'temperature',
    build: (k) => {
      const PIN = k.pin();
      const dht = (METRIC: string) => block('esp32_dht_read', { METRIC, SENSOR: 'DHT11', PIN });
      const line = (label: string, metric: string, unit: string, y: number) =>
        block('esp32_oled_text', undefined, {
          TEXT: { block: k.join(label, dht(metric), unit) },
          X: num(0),
          Y: num(y),
        });
      return {
        setup: [block('esp32_oled_init', { SIZE: '128x64', ADDR: '0x3C' })],
        loop: [
          block('esp32_oled_clear'),
          line(k.t('Nhiet do', 'Temp'), 'TEMP', 'C', 12),
          line(k.t('Do am', 'Humidity'), 'HUM', '%', 32),
          sleepS(2),
        ],
        explain: k.t(
          'Màn hình được khởi tạo một lần. Sau đó cứ 2 giây chương trình xóa màn hình, in nhiệt độ ở dòng trên và độ ẩm ở dòng dưới.',
          'The screen is set up once. Then every 2 s the program clears it, prints the temperature on top and the humidity below.',
        ),
      };
    },
  },
  {
    id: 'smart-garden',
    title: ['Vườn thông minh', 'Smart garden'],
    goal: [
      'Tự bật máy bơm tưới cây khi đất khô và tắt khi đất đủ ẩm.',
      'Run a pump when the soil is dry and stop it when the soil is moist enough.',
    ],
    how: [
      'Cảm biến cắm vào đất đo độ ẩm. Rơ-le là công tắc điện do mạch điều khiển, dùng để đóng ngắt máy bơm vì chân của mạch không đủ sức chạy bơm trực tiếp.',
      'A probe in the soil measures moisture. The relay is a switch controlled by the board: it powers the pump, because a pin is too weak to run a pump directly.',
    ],
    challenge: [
      'Dùng hai ngưỡng: dưới 30% thì bơm, trên 60% mới tắt, để bơm không bật tắt liên tục.',
      'Use two limits: start below 30%, stop above 60%, so the pump does not switch on and off all the time.',
    ],
    warning: [
      'Dùng máy bơm nhỏ 5V hoặc 12V có nguồn riêng. Không đấu điện 220V vào rơ-le khi chưa có người lớn hỗ trợ.',
      'Use a small 5 V or 12 V pump with its own supply. Never wire mains voltage to the relay without an adult.',
    ],
    sim: 'soil',
    build: (k) => {
      const soil = block('esp32_soil_moisture_read', { PIN: k.adc(), TYPE: 'CAPACITIVE' });
      const PIN = k.pin();
      return {
        loop: [
          k.print('Độ ẩm đất', 'Soil moisture', soil, '%'),
          when(
            compare(soil, 'LT', 30),
            [block('esp32_relay_module', { PIN, STATE: '1' })],
            [block('esp32_relay_module', { PIN, STATE: '0' })],
          ),
          sleepS(1),
        ],
        explain: k.t(
          'Mỗi giây mạch đo độ ẩm đất. Dưới 30% thì rơ-le đóng cho bơm chạy, từ 30% trở lên thì rơ-le ngắt.',
          'Each second the board measures the soil. Below 30% the relay closes and the pump runs; from 30% up it opens.',
        ),
      };
    },
  },
  {
    id: 'smart-bin',
    title: ['Thùng rác thông minh', 'Smart bin'],
    goal: [
      'Nắp thùng rác tự mở khi có tay đưa lại gần, rồi tự đóng.',
      'A bin whose lid opens when a hand comes close, then closes by itself.',
    ],
    how: [
      'Cảm biến siêu âm đo khoảng cách tới tay bạn. Động cơ servo quay tới đúng góc được yêu cầu nên rất hợp để nâng nắp.',
      'The ultrasonic sensor measures the distance to your hand. A servo turns to an exact angle, which makes it ideal for lifting a lid.',
    ],
    challenge: [
      'Thêm còi kêu một tiếng ngắn mỗi khi nắp mở.',
      'Add a buzzer that beeps once whenever the lid opens.',
    ],
    sim: 'distance',
    build: (k) => {
      const PIN = k.pwm();
      const distance = block('esp32_ultrasonic_read', { TRIG: k.pin(), ECHO: k.pin() });
      const lid = (angle: number) => block('esp32_servo_angle', { PIN }, { ANGLE: num(angle) });
      return {
        loop: [when(compare(distance, 'LT', 20), [lid(90), sleepS(3)], [lid(0)]), sleepMs(200)],
        explain: k.t(
          'Khi có vật cách cảm biến dưới 20 cm, servo quay 90 độ để mở nắp và giữ 3 giây. Không có gì ở gần thì servo về 0 độ.',
          'When something is closer than 20 cm, the servo turns to 90 degrees to open the lid and waits 3 s. Otherwise it stays at 0.',
        ),
      };
    },
  },
  {
    id: 'parking-sensor',
    title: ['Cảm biến lùi xe', 'Parking sensor'],
    goal: [
      'Còi kêu càng dồn dập khi xe càng tới gần vật cản.',
      'A buzzer that beeps faster as the car gets closer to an obstacle.',
    ],
    how: [
      'Hai mức khoảng cách ứng với hai nhịp còi. Khối "nếu" thứ hai chỉ được xét khi điều kiện thứ nhất không đúng.',
      'Two distance levels give two beep rhythms. The second "if" is only checked when the first one is false.',
    ],
    challenge: [
      'Thêm mức thứ ba: dưới 5 cm thì còi kêu liên tục.',
      'Add a third level: below 5 cm the buzzer sounds continuously.',
    ],
    sim: 'distance',
    build: (k) => {
      const distance = block('esp32_ultrasonic_read', { TRIG: k.pin(), ECHO: k.pin() });
      const PIN = k.pin();
      const beep = (ms: number) => block('esp32_active_buzzer_beep', { PIN }, { MS: num(ms) });
      return {
        loop: [
          when(
            compare(distance, 'LT', 10),
            [beep(80), sleepMs(80)],
            [when(compare(distance, 'LT', 30), [beep(80), sleepMs(400)])],
          ),
          sleepMs(50),
        ],
        explain: k.t(
          'Dưới 10 cm: bíp nhanh. Từ 10 tới 30 cm: bíp chậm. Xa hơn 30 cm: im lặng.',
          'Below 10 cm: fast beeps. From 10 to 30 cm: slow beeps. Further away: silence.',
        ),
      };
    },
  },
  {
    id: 'burglar-alarm',
    title: ['Báo động chống trộm', 'Burglar alarm'],
    goal: [
      'Còi hú và gửi cảnh báo khi phát hiện có người đi vào vùng canh gác.',
      'Sound a buzzer and send a warning when someone walks into the guarded area.',
    ],
    how: [
      'Cảm biến PIR nhận ra hơi ấm cơ thể đang di chuyển. Khối lặp lại giúp còi kêu nhiều tiếng mà không cần chép khối nhiều lần.',
      'The PIR sensor notices body heat that moves. The repeat block sounds several beeps without copying the same blocks.',
    ],
    challenge: [
      'Thêm nút nhấn để bật tắt chế độ canh gác bằng một biến.',
      'Add a button that arms and disarms the alarm using a variable.',
    ],
    sim: 'motion',
    build: (k) => {
      const motion = block('esp32_pir_motion', { PIN: k.pin(), TRIGGER: 'EDGE' });
      const PIN = k.pin();
      return {
        loop: [
          when(motion, [
            k.print('CẢNH BÁO: có người!', 'ALERT: someone is here!'),
            block('controls_repeat_ext', undefined, {
              TIMES: num(3),
              DO: {
                block: {
                  ...block('esp32_active_buzzer_beep', { PIN }, { MS: num(150) }),
                  next: { block: sleepMs(100) },
                },
              },
            }),
          ]),
          sleepMs(25),
        ],
        explain: k.t(
          'Khi PIR báo có người, chương trình in cảnh báo rồi cho còi kêu 3 tiếng ngắn.',
          'When the PIR reports motion, the program prints a warning and beeps 3 times.',
        ),
      };
    },
  },
  {
    id: 'knob-servo',
    title: ['Vặn núm điều khiển servo', 'Turn a knob to move a servo'],
    goal: [
      'Cánh tay servo xoay theo đúng độ vặn của biến trở, như điều khiển cần cẩu.',
      'A servo arm that follows a potentiometer, like steering a crane.',
    ],
    how: [
      'Biến trở cho giá trị 0 tới 100, còn servo cần góc 0 tới 180. Nhân với 1,8 để đổi từ thang này sang thang kia.',
      'The knob gives 0 to 100, but the servo needs 0 to 180 degrees. Multiply by 1.8 to convert one scale to the other.',
    ],
    challenge: [
      'Đảo chiều: vặn phải thì servo quay trái (gợi ý: 180 trừ đi góc).',
      'Reverse it: turning right moves the servo left (hint: 180 minus the angle).',
    ],
    sim: 'knob',
    build: (k) => ({
      loop: [
        block('esp32_servo_angle', { PIN: k.pwm() }, {
          ANGLE: {
            block: block('math_arithmetic', { OP: 'MULTIPLY' }, {
              A: { block: block('esp32_potentiometer_read', { PIN: k.adc(), MODE: 'PERCENT' }) },
              B: num(1.8),
            }),
          },
        }),
        sleepMs(50),
      ],
      explain: k.t(
        'Khoảng 20 lần mỗi giây, mạch đọc biến trở, nhân với 1,8 để ra góc rồi gửi cho servo.',
        'About 20 times a second the board reads the knob, multiplies by 1.8 to get an angle and sends it to the servo.',
      ),
    }),
  },
  {
    id: 'gas-alarm',
    title: ['Báo rò rỉ khí gas và cháy', 'Gas and fire alarm'],
    goal: [
      'Bật quạt thông gió và còi khi phát hiện khí gas hoặc có lửa.',
      'Start a fan and a buzzer when gas or fire is detected.',
    ],
    how: [
      'Khối "hoặc" cho kết quả đúng khi ít nhất một trong hai điều kiện đúng, nên chỉ cần gas hoặc lửa là hệ thống báo động.',
      'The "or" block is true when at least one condition is true, so either gas or fire triggers the alarm.',
    ],
    challenge: [
      'Tách riêng hai trường hợp: có gas thì chạy quạt, có lửa thì tắt quạt và chỉ kêu còi.',
      'Handle the cases separately: run the fan for gas, but for fire stop the fan and only sound the buzzer.',
    ],
    warning: [
      'Đây là mô hình học tập, không thay thế thiết bị báo cháy hay báo gas đạt chuẩn trong nhà.',
      'This is a learning model. It does not replace a certified smoke or gas alarm at home.',
    ],
    sim: 'flame',
    build: (k) => {
      const danger = either(
        compare(block('esp32_mq2_gas_read', { PIN: k.adc() }), 'GT', 40),
        block('esp32_flame_detected', { PIN: k.pin() }),
      );
      const fan = { INA: k.pwm(), INB: k.pwm() };
      const PIN = k.pin();
      return {
        loop: [
          when(
            danger,
            [
              block('esp32_motor130_speed', { ...fan, DIR: 'FWD' }, { SPEED: num(100) }),
              block('esp32_active_buzzer_beep', { PIN }, { MS: num(200) }),
            ],
            [block('esp32_motor130_stop', fan)],
          ),
          sleepMs(200),
        ],
        explain: k.t(
          'Nếu nồng độ gas trên 40% hoặc thấy lửa, quạt chạy hết tốc độ và còi kêu. Hết nguy hiểm thì quạt dừng.',
          'If gas is above 40% or a flame is seen, the fan runs at full speed and the buzzer beeps. When it is safe, the fan stops.',
        ),
      };
    },
  },
  {
    id: 'rfid-door',
    title: ['Cửa mở bằng thẻ từ', 'RFID door lock'],
    goal: [
      'Quẹt thẻ để mở cửa 3 giây rồi tự khóa lại.',
      'Tap a card to open the door for 3 seconds, then lock it again.',
    ],
    how: [
      'Đầu đọc RFID cấp năng lượng cho thẻ qua sóng vô tuyến rồi đọc mã của thẻ. Servo đóng vai chốt cửa.',
      'The RFID reader powers the card by radio and reads its code. The servo acts as the door bolt.',
    ],
    challenge: [
      'Đọc mã thẻ của bạn rồi chỉ mở cửa khi đúng mã đó.',
      'Read the code of your own card, then open the door only for that code.',
    ],
    sim: 'button',
    build: (k) => {
      const PIN = k.pwm();
      const bolt = (angle: number) => block('esp32_servo_angle', { PIN }, { ANGLE: num(angle) });
      return {
        setup: [bolt(0)],
        loop: [
          when(block('esp32_rfid_card_present', { BUS: 'I2C' }), [
            k.print('Mời vào', 'Welcome'),
            bolt(90),
            sleepS(3),
            bolt(0),
          ]),
          sleepMs(200),
        ],
        explain: k.t(
          'Lúc khởi động cửa khóa ở 0 độ. Khi có thẻ, servo quay 90 độ, chờ 3 giây rồi quay về khóa lại.',
          'The door starts locked at 0 degrees. When a card is present, the servo turns to 90, waits 3 s and locks again.',
        ),
      };
    },
  },
];
