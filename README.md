# software.smlab — Visual Microcontroller IDE & Simulator

Nền tảng Web lập trình kéo-thả trực quan (Blockly), mô phỏng mạch điện tử trực tiếp trên trình duyệt (`@wokwi/elements`) và nạp code qua USB / Wi-Fi OTA độc lập cho giáo dục STEM & IoT.

- **Production Demo:** https://software-smlab.vercel.app

## Tính năng chính

- **Trình kéo-thả kiểu Scratch:**
  - Tìm khối không cần gõ dấu (`nhiet do` ra "Nhiệt độ"), lọc nhanh danh mục **Lập trình / Linh kiện**.
  - Khối đang chạy phát sáng khi mô phỏng; khối chưa gắn vào chương trình được làm mờ và báo "sẽ không chạy".
  - Hoàn tác / làm lại, xếp gọn, thu phóng vừa khung; mở bài mẫu hay xóa hết đều hoàn tác được.
  - Hàm và "thay đổi biến" chạy trên cả MicroPython, Arduino C++ và trình mô phỏng.
- **Tài liệu bài học ngay trong ứng dụng:**
  - 112 bài theo từng linh kiện và các dự án hoàn chỉnh (đèn thông minh, vườn thông minh, thùng rác thông minh…), song ngữ, tìm không cần gõ dấu.
  - Nhấn **Lắp** là linh kiện, dây nối và khối lệnh hiện ngay trên sandbox; **Thêm vào bài** giữ nguyên bài đang làm và tự chọn chân còn trống.
  - Bảng nối dây và chương trình mẫu tự đổi theo bo mạch đang chọn.
- **13 dòng vi điều khiển:**
  - **Espressif (MicroPython):** `ESP32 DevKit V1`, `ESP32-S3`, `ESP32-C3`, `ESP32-S2`, `ESP32-C6`, `ESP8266`
  - **Arduino (C++ `.ino`):** `Arduino Uno R3`, `Arduino Nano`, `Arduino Mega 2560`, `Arduino Uno R4 WiFi`
  - **Raspberry Pi (MicroPython):** `Raspberry Pi Pico / Pico W (RP2040)`, `Pico 2 / 2 W (RP2350)`
  - **STM32 (MicroPython):** `STM32F411 Black Pill`
- **85+ khối cảm biến, màn hình & cơ cấu chấp hành:** Bao trọn bộ **42-in-1 STEM Kit** (6 nhóm), **5 nhóm cảm biến chuyên sâu** (Nông nghiệp & Thủy canh, Khí tượng & Bụi mịn PM2.5, Y tế & Sinh trắc, Robot/IMU 9 trục/GPS/ToF, Công nghiệp & Điện năng AC/DC) cùng màn hình **OLED SSD1306, LCD 1602 I2C, LCD 2004 I2C** — tự sinh driver MicroPython thuần không phụ thuộc thư viện ngoài và code Arduino C++ chuẩn.
- **72 bài mẫu STEM theo từng module:** Tích hợp khung tìm kiếm nhanh không dấu theo tên linh kiện (`DHT11`, `RFID`, `MPU9250`, `pH`, `LCD 2004`...) và tự động đổi chân GPIO theo bo mạch đang chọn.
- **Bàn mạch & Mô phỏng kiểu Wokwi (`@wokwi/elements`):** Hiển thị linh kiện thật, đi dây vuông góc tự động theo chân GPIO, cho phép kéo-thả linh kiện, nối thêm dây và bấm **Mô phỏng mạch** ngay trên trình duyệt.
- **Sơ đồ đấu nối mạch tự động:** Vẽ sơ đồ SVG + bảng kiểm tra chân cắm theo thời gian thực và xuất file `.svg`.
- **Nạp USB chủ động & Nạp Không Dây 1-1 (`192.168.4.1`):**
  - Tự động nhận cáp USB (`Web Serial API` + nhả chân Reset `DTR/RTS` + Nạp Firmware MicroPython 1 chạm tích hợp sẵn `esptool-js`).
  - Hỗ trợ chế độ ESP32 tự phát sóng Wi-Fi riêng (`192.168.4.1` WebREPL OTA) không phụ thuộc Router ngoài.
  - Hỗ trợ cài đặt thành ứng dụng chạy hoàn toàn Offline (**PWA**).
- **Song ngữ:** Tiếng Việt (`VI`) & Tiếng Anh (`EN`).

---

## Cài đặt & Phát triển (Dành cho Team)

Yêu cầu: **Node.js >= 20** và trình duyệt **Google Chrome / Microsoft Edge** (hỗ trợ Web Serial API).

```bash
# 1. Cài đặt dependencies
npm install

# 2. Chạy môi trường phát triển (http://localhost:5173)
npm run dev

# 3. Chạy bộ kiểm thử tự động (Vitest)
npm test

# 4. Kiểm tra TypeScript & Build Production
npm run build
```

---

## Cấu trúc thư mục

```text
src/
├── boards/                 # Cấu hình chân GPIO/PWM/ADC/I2C & flash offset của 13 vi điều khiển
├── blockly/
│   ├── blocks/             # Định nghĩa khối lệnh Blockly (GPIO, 46 Cảm biến, OLED, LCD, Wi-Fi)
│   ├── generators/         # Bộ sinh code MicroPython (.py) & Arduino C++ (.ino)
│   ├── locale.ts           # Chuyển đổi ngôn ngữ Blockly VI / EN
│   ├── blockSearch.ts      # Tìm khối lệnh không dấu
│   ├── looseBlocks.ts      # Phát hiện & vô hiệu hóa khối rời
│   ├── palette.ts          # Icon danh mục, khay khối, khoảng cách hút khối
│   ├── theme.ts            # Bảng màu khối lệnh & danh mục
│   └── toolbox.ts          # Cây danh mục khối lệnh tách riêng theo nhóm
├── docs/                   # Bài học: nội dung, chương trình mẫu, tự chọn chân trống theo bo mạch
├── components/             # Giao diện React (HeaderBar, WokwiWorkbench, WiringPanel, CodePanel, SerialMonitor, Modals)
├── i18n/                   # Từ điển song ngữ Tiếng Việt & Tiếng Anh
├── projects/               # Lưu/mở file dự án (.json) & 7 bài mẫu STEM
├── serial/                 # Giao tiếp Web Serial, MicroPython Raw REPL, WebREPL Wi-Fi OTA & esptool-js
├── wiring/                 # Trích xuất sơ đồ nối dây tự động từ cây khối lệnh
├── wokwi/                  # Ánh xạ linh kiện @wokwi/elements & trình mô phỏng mạch trên trình duyệt
└── __tests__/              # Unit test Vitest cho generators, boards, wiring, simulator & REPL
```

## Hướng dẫn mở rộng cho thành viên mới

1. **Thêm bo mạch mới:** Tạo cấu hình `BoardConfig` trong `src/boards/` và đăng ký vào `BOARD_LIST` tại `src/boards/index.ts`.
2. **Thêm cảm biến / module mới:**
   - Khai báo khối trong `src/blockly/blocks/sensorsExtra.ts` (hoặc tạo file module riêng).
   - Thêm hàm sinh code MicroPython tại `src/blockly/generators/sensorsExtra.ts` và Arduino C++ tại `src/blockly/generators/arduinoSensorsExtra.ts`.
   - Đưa khối vào danh mục tương ứng tại `src/blockly/toolbox.ts` và khai báo sơ đồ chân tại `src/wiring/extractConnections.ts`.
   - Viết một bài cho linh kiện mới trong `src/docs/` (test sẽ báo nếu thiếu).
   - Chạy `npm test && npm run build` trước khi tạo Pull Request.
