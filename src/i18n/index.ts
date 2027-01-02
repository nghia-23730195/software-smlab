import type { LessonFilter, SampleInfo, SimControl } from '../docs/types';

export type Language = 'vi' | 'en';

const LANG_STORAGE_KEY = 'esp32-blockly-studio:lang';

function readInitialLanguage(): Language {
  try {
    const saved = localStorage.getItem(LANG_STORAGE_KEY);
    if (saved === 'en' || saved === 'vi') return saved;
  } catch {
    // ignore storage errors
  }
  return 'vi';
}

let activeLanguage: Language = readInitialLanguage();

export function getActiveLanguage(): Language {
  return activeLanguage;
}

export function setActiveLanguage(lang: Language): void {
  activeLanguage = lang;
  try {
    localStorage.setItem(LANG_STORAGE_KEY, lang);
  } catch {
    // ignore storage errors
  }
}

export interface Translations {
  pageTitle: string;
  header: {
    projectNameAria: string;
    projectNamePlaceholder: string;
    save: string;
    saveTitle: string;
    open: string;
    openTitle: string;
    boardSelectAria: string;
    connectUsb: string;
    disconnectUsb: string;
    connectUsbTitle: string;
    runRam: string;
    runRamTitle: string;
    uploadBoard: string;
    uploadBoardTitle: string;
    stop: string;
    stopTitle: string;
    firmware: string;
    firmwareTitle: string;
    pythonToggleTitle: string;
    serialToggleTitle: string;
    langToggleTitle: string;
  };
  banner: {
    noWebSerialPrefix: string;
    noWebSerialMiddle: string;
    noWebSerialSuffix: string;
  };
  codePanel: {
    title: string;
    copy: string;
    copied: string;
    downloadTitle: string;
  };
  serialMonitor: {
    title: string;
    connected: string;
    disconnected: string;
    resetTitle: string;
    clear: string;
    clearTitle: string;
    closeTitle: string;
    emptyHint: string;
    inputPlaceholderConnected: string;
    inputPlaceholderDisconnected: string;
    send: string;
  };
  firmwareModal: {
    title: string;
    boardLabel: string;
    flashOffsetLabel: string;
    guideTitle: string;
    guideStep1Prefix: string;
    guideStep1At: string;
    guideStep2Prefix: string;
    guideStep2Strong: string;
    guideStep3Prefix: string;
    guideStep3Suffix: string;
    offlineReadyTitle: string;
    offlineReadyDesc: string;
    flashOneClick: string;
    pickFileLabel: string;
    pickFilePlaceholder: string;
    eraseAllLabel: string;
    progressLabel: string;
    doneMessage: string;
    close: string;
    flashing: string;
    startFlash: string;
    errNoWebSerial: string;
    errNoLocalFile: string;
    errNoSelectedFile: string;
    logDisconnectingSerial: string;
    logLoadingLocal: string;
  };
  toasts: {
    boardSwitched: (boardName: string) => string;
    disconnected: string;
    connected: string;
    connectFailed: (msg: string) => string;
    runSuccess: string;
    uploadSuccess: string;
    stopped: string;
    softReset: string;
    saved: (name: string) => string;
    opened: (name: string) => string;
    openError: string;
  };
  editor: {
    search: string;
    searchAria: string;
    clearSearch: string;
    noResults: (q: string) => string;
    filterAria: string;
    filterAll: string;
    filterCore: string;
    filterParts: string;
    undo: string;
    redo: string;
    tidy: string;
    fit: string;
    clearAll: string;
    cleared: string;
    looseBlocks: (n: number) => string;
    showLoose: string;
    codeError: string;
    loadError: string;
    ok: string;
    cancel: string;
  };
  docs: {
    tab: string;
    toggleTitle: string;
    search: string;
    searchAria: string;
    clearSearch: string;
    filterAria: string;
    filters: Record<LessonFilter, string>;
    sample: string;
    levels: Record<SampleInfo['level'], string>;
    relatedSamples: string;
    relatedLessons: string;
    intro: string;
    noResults: (q: string) => string;
    back: string;
    load: string;
    loadShort: string;
    loadTitle: string;
    append: string;
    appendTitle: string;
    parts: string;
    wiring: string;
    noWiring: string;
    how: string;
    program: string;
    simulate: string;
    simulateSteps: string;
    simControl: Record<SimControl, string>;
    challenge: string;
    noUart: (board: string) => string;
    outOfPins: (board: string) => string;
    loaded: (title: string) => string;
    appended: (title: string) => string;
  };
  toolbox: {
    lifecycle: string;
    kit1EnvGas: string;
    kit2MotionDistForce: string;
    kit3MagSoundId: string;
    kit4InputComm: string;
    kit5OutputDisplayAudio: string;
    kit6Actuators: string;
    adv1AgriHydro: string;
    adv2WeatherAir: string;
    adv3MedBio: string;
    adv4RobotNav: string;
    adv5IndPower: string;
    sensorsExtended: string;
    gpio: string;
    pwmServo: string;
    adc: string;
    sensorsEnv: string;
    sensorsWater: string;
    sensorsLight: string;
    sensorsDist: string;
    sensorsMotion: string;
    sensorsGasImu: string;
    sensorsImuGps: string;
    sensorsPowerBio: string;
    oled: string;
    lcd: string;
    timing: string;
    serial: string;
    wifi: string;
    logic: string;
    loops: string;
    math: string;
    text: string;
    variables: string;
    functions: string;
    defaultPrintText: string;
    defaultWifiSsid: string;
    defaultWifiPass: string;
  };
  blocks: {
    onStart: string;
    onStartTip: string;
    forever: string;
    foreverTip: string;
    builtinLed: string;
    ledOn: string;
    ledOff: string;
    builtinLedTip: string;
    digitalWritePin: string;
    digitalWriteLevel: string;
    levelHigh: string;
    levelLow: string;
    digitalWriteTip: string;
    digitalReadPin: string;
    digitalReadTip: string;
    buttonPin: string;
    buttonPressed: string;
    buttonTip: string;
    pwmPin: string;
    pwmDuty: string;
    pwmTip: string;
    servoPin: string;
    servoAngle: string;
    servoTip: string;
    adcPin: string;
    adcMode: string;
    adcRaw: string;
    adcPercent: string;
    adcTip: string;
    dhtRead: string;
    dhtTemp: string;
    dhtHum: string;
    dhtFrom: string;
    dhtPin: string;
    dhtTip: string;
    ultrasonicLabel: string;
    ultrasonicTip: string;
    sleepPrefix: string;
    sleepSecUnit: string;
    sleepSecTip: string;
    sleepMsUnit: string;
    sleepMsTip: string;
    serialPrint: string;
    serialPrintTip: string;
    wifiConnectSsid: string;
    wifiConnectPass: string;
    wifiConnectTip: string;
    wifiIsConnected: string;
    wifiIsConnectedTip: string;
    wifiIp: string;
    wifiIpTip: string;
    inputOnlyPinSuffix: string;
    // Extended market sensors
    sensorGroupEnv: string;
    sensorGroupLight: string;
    sensorGroupMotion: string;
    sensorGroupGasSound: string;
    sensorGroupImuOther: string;
    ds18b20Label: string;
    ds18b20Tip: string;
    bmp280Read: string;
    bmp280Temp: string;
    bmp280Pressure: string;
    bmp280Altitude: string;
    bmp280Label: string;
    bmp280Tip: string;
    soilLabel: string;
    soilTip: string;
    waterLabel: string;
    waterTip: string;
    ldrDigitalLabel: string;
    ldrDigitalTip: string;
    ldrMode4Pin: string;
    ldrMode3Pin: string;
    ldrDark: string;
    ldrBright: string;
    ldrLabel: string;
    ldrTip: string;
    bh1750Label: string;
    bh1750Tip: string;
    pirLabel: string;
    pirSuffix: string;
    pirEdgeSuffix: string;
    pirTip: string;
    irLabel: string;
    irObstacle: string;
    irLine: string;
    irTip: string;
    touchLabel: string;
    touchSuffix: string;
    touchTip: string;
    vibrationLabel: string;
    vibrationSuffix: string;
    vibrationTip: string;
    gasLabel: string;
    gasPin: string;
    gasTip: string;
    flameLabel: string;
    flameSuffix: string;
    flameTip: string;
    soundLabel: string;
    soundTip: string;
    mpu6050Read: string;
    mpu6050Ax: string;
    mpu6050Ay: string;
    mpu6050Az: string;
    mpu6050Gx: string;
    mpu6050Gy: string;
    mpu6050Gz: string;
    mpu6050Temp: string;
    mpu6050Label: string;
    mpu6050Tip: string;
    magneticLabel: string;
    magneticSuffix: string;
    magneticTip: string;
    joystickLabel: string;
    joystickTip: string;
    // Displays: OLED & LCD
    displayGroupOled: string;
    displayGroupLcd: string;
    oledInitLabel: string;
    oledAddrLabel: string;
    oledInitTip: string;
    oledTextLabel: string;
    oledTextTip: string;
    oledShapeDraw: string;
    oledShapeLine: string;
    oledShapeRect: string;
    oledShapeFillRect: string;
    oledShapeTip: string;
    oledClearLabel: string;
    oledClearTip: string;
    oledInvertLabel: string;
    oledNormal: string;
    oledInverted: string;
    oledInvertTip: string;
    lcdInitLabel: string;
    lcdAddrLabel: string;
    lcdInitTip: string;
    lcdPrintLabel: string;
    lcdRowLabel: string;
    lcdColLabel: string;
    lcdPrintTip: string;
    lcdClearLabel: string;
    lcdClearTip: string;
    lcdBacklightLabel: string;
    lcdBacklightTip: string;
  };
  generator: {
    boardComment: (boardName: string) => string;
    createdByComment: string;
    emptyWorkspaceComment: string;
  };
}

export const TRANSLATIONS: Record<Language, Translations> = {
  vi: {
    pageTitle: 'software.smlab — Lập Trình Kéo-Thả Vi Điều Khiển',
    header: {
      projectNameAria: 'Tên dự án',
      projectNamePlaceholder: 'Tên dự án...',
      save: 'Lưu',
      saveTitle: 'Lưu dự án ra file JSON',
      open: 'Mở',
      openTitle: 'Mở file dự án (.json)',
      boardSelectAria: 'Chọn bo mạch ESP32',
      connectUsb: 'Kết nối USB',
      disconnectUsb: 'Ngắt USB',
      connectUsbTitle: 'Kết nối ESP32 qua cáp USB (Web Serial)',
      runRam: 'Chạy thử',
      runRamTitle: 'Chạy thử trực tiếp trên RAM ESP32 (không ghi đè main.py)',
      uploadBoard: 'Nạp mạch',
      uploadBoardTitle: 'Nạp và lưu thành main.py vào bộ nhớ ESP32 (tự chạy khi cấp nguồn)',
      stop: 'Dừng',
      stopTitle: 'Dừng chương trình đang chạy (Ctrl-C)',
      firmware: 'Firmware',
      firmwareTitle: 'Nạp Firmware MicroPython 1 chạm cho ESP32 bằng esptool-js',
      pythonToggleTitle: 'Ẩn / Hiện khung xem code MicroPython',
      serialToggleTitle: 'Ẩn / Hiện Serial Monitor',
      langToggleTitle: 'Chuyển đổi ngôn ngữ Tiếng Việt / English',
    },
    banner: {
      noWebSerialPrefix: 'Trình duyệt hiện tại không hỗ trợ',
      noWebSerialMiddle: '. Bạn vẫn có thể kéo-thả khối và tải file',
      noWebSerialSuffix: ', nhưng để nạp trực tiếp qua USB hãy mở bằng Google Chrome hoặc Microsoft Edge.',
    },
    codePanel: {
      title: 'Code MicroPython (main.py)',
      copy: 'Sao chép',
      copied: 'Đã chép',
      downloadTitle: 'Tải xuống file main.py',
    },
    serialMonitor: {
      title: 'Serial Monitor (115200 baud)',
      connected: 'Đã kết nối',
      disconnected: 'Chưa kết nối',
      resetTitle: 'Khởi động lại mềm ESP32 (Ctrl-D)',
      clear: 'Xóa',
      clearTitle: 'Xóa màn hình log',
      closeTitle: 'Đóng Serial Monitor',
      emptyHint:
        'Nhấn "Kết nối USB" để xem dữ liệu từ ESP32. Nếu máy Windows chưa nhận cổng COM, hãy cài driver CP210x hoặc CH340 tương ứng với mạch.',
      inputPlaceholderConnected: 'Gửi lệnh Python tới ESP32 REPL (Enter để gửi)...',
      inputPlaceholderDisconnected: 'Kết nối USB để gửi lệnh...',
      send: 'Gửi',
    },
    firmwareModal: {
      title: 'Nạp Firmware MicroPython 1 chạm',
      boardLabel: 'Bo mạch:',
      flashOffsetLabel: 'Địa chỉ flash:',
      guideTitle: 'Chỉ cần nạp Firmware MicroPython 1 lần duy nhất cho mạch mới:',
      guideStep1Prefix: 'Tải file .bin chính thức cho',
      guideStep1At: 'tại',
      guideStep2Prefix: 'Chọn file .bin bên dưới rồi nhấn',
      guideStep2Strong: 'Bắt đầu nạp Firmware',
      guideStep3Prefix: 'Nếu mạch không tự vào chế độ nạp, hãy nhấn giữ nút',
      guideStep3Suffix: 'trong 2 giây.',
      offlineReadyTitle: 'Đã có sẵn Firmware Offline cho',
      offlineReadyDesc: 'Nạp ngay chỉ với 1 cú click mà không cần tải file.',
      flashOneClick: 'Nạp 1 chạm',
      pickFileLabel: 'Chọn file Firmware MicroPython (.bin) từ máy:',
      pickFilePlaceholder: 'Nhấn để chọn file .bin (ví dụ: ESP32_GENERIC-2025xxxx.bin)',
      eraseAllLabel: 'Xóa sạch bộ nhớ Flash trước khi nạp (khuyên dùng cho mạch mới)',
      progressLabel: 'Tiến trình nạp Firmware',
      doneMessage:
        'Nạp MicroPython thành công! Hãy đóng cửa sổ này và nhấn "Kết nối USB" để bắt đầu.',
      close: 'Đóng',
      flashing: 'Đang nạp...',
      startFlash: 'Bắt đầu nạp Firmware',
      errNoWebSerial:
        'Trình duyệt không hỗ trợ Web Serial API. Vui lòng dùng Google Chrome hoặc Microsoft Edge.',
      errNoLocalFile: 'Không tìm thấy file firmware tích hợp sẵn.',
      errNoSelectedFile: 'Vui lòng chọn file firmware MicroPython (.bin) trước.',
      logDisconnectingSerial: 'Đang tạm ngắt kết nối Serial Monitor để giải phóng cổng COM...',
      logLoadingLocal: 'Đang tải firmware có sẵn',
    },
    toasts: {
      boardSwitched: (name) => `Đã chuyển sang bo mạch ${name}`,
      disconnected: 'Đã ngắt kết nối USB.',
      connected: 'Đã kết nối ESP32 thành công!',
      connectFailed: (msg) => `Không thể kết nối USB: ${msg}`,
      runSuccess: 'Đã chạy thử chương trình trên ESP32!',
      uploadSuccess: 'Đã nạp main.py vào bộ nhớ ESP32 thành công!',
      stopped: 'Đã gửi tín hiệu dừng chương trình (Ctrl-C).',
      softReset: 'Đã khởi động lại mềm ESP32.',
      saved: (name) => `Đã lưu file dự án "${name}".`,
      opened: (name) => `Đã mở dự án "${name}".`,
      openError: 'Không thể đọc file dự án.',
    },
    editor: {
      search: 'Tìm khối: nhiệt độ, servo…',
      searchAria: 'Tìm khối lệnh',
      clearSearch: 'Xóa tìm kiếm',
      noResults: (q) => `Không có khối nào khớp “${q}”`,
      filterAria: 'Lọc danh mục khối',
      filterAll: 'Tất cả',
      filterCore: 'Lập trình',
      filterParts: 'Linh kiện',
      undo: 'Hoàn tác (Ctrl+Z)',
      redo: 'Làm lại (Ctrl+Shift+Z)',
      tidy: 'Xếp gọn các khối',
      fit: 'Thu phóng vừa khung nhìn',
      clearAll: 'Xóa hết khối lệnh',
      cleared: 'Đã xóa hết khối. Nhấn Ctrl+Z để lấy lại.',
      looseBlocks: (n) => `${n} cụm khối chưa gắn vào chương trình nên sẽ không chạy`,
      showLoose: 'Xem',
      codeError: 'Không tạo được code từ khối lệnh',
      loadError: 'Không mở được dự án vì có khối lệnh không hợp lệ. Bài đang làm vẫn được giữ nguyên.',
      ok: 'Đồng ý',
      cancel: 'Hủy',
    },
    docs: {
      tab: 'Thư viện',
      toggleTitle: 'Ẩn / Hiện thư viện bài học và bài mẫu',
      search: 'Tìm bài: siêu âm, servo, RFID…',
      searchAria: 'Tìm bài học và bài mẫu',
      filterAria: 'Loại bài',
      filters: { all: 'Tất cả', lesson: 'Bài học', sample: 'Bài mẫu' },
      sample: 'Bài mẫu',
      levels: { basic: 'Cơ bản', intermediate: 'Trung cấp', iot: 'IoT' },
      relatedSamples: 'Bài mẫu với linh kiện này',
      relatedLessons: 'Bài học liên quan',
      clearSearch: 'Xóa tìm kiếm',
      intro: 'Nhấn "Lắp" để linh kiện, dây nối và khối lệnh hiện ngay trên sandbox. Nhấn tên bài để đọc hướng dẫn.',
      noResults: (q) => `Không có bài nào khớp “${q}”`,
      back: 'Quay lại thư viện',
      load: 'Đưa lên sandbox',
      loadShort: 'Lắp',
      loadTitle: 'Đưa linh kiện, dây nối và khối lệnh lên sandbox',
      append: 'Thêm vào bài',
      appendTitle: 'Giữ nguyên bài đang làm và thêm linh kiện này vào',
      parts: 'Chuẩn bị',
      wiring: 'Nối dây',
      noWiring: 'Không cần nối dây, bài này chỉ dùng những gì có sẵn trên mạch.',
      how: 'Cách hoạt động',
      program: 'Chương trình mẫu',
      simulate: 'Chạy thử',
      simulateSteps: 'Đưa bài lên sandbox rồi nhấn "Mô phỏng mạch".',
      simControl: {
        temperature: 'Mở "Giá trị CB" và kéo thanh Nhiệt độ.',
        distance: 'Mở "Giá trị CB" và kéo thanh Khoảng cách.',
        light: 'Mở "Giá trị CB" và kéo thanh Ánh sáng.',
        soil: 'Mở "Giá trị CB" và kéo thanh Đất / Nước.',
        analog: 'Mở "Giá trị CB" và kéo thanh Khí / Âm thanh / Lực.',
        motion: 'Mở "Giá trị CB" và đánh dấu ô Chuyển động.',
        flame: 'Mở "Giá trị CB" và đánh dấu ô Lửa/IR.',
        button: 'Mở "Giá trị CB" và đánh dấu ô Nút/Chạm.',
        knob: 'Mở "Giá trị CB" và kéo thanh Núm xoay / Joystick.',
      },
      challenge: 'Thử thách',
      noUart: (board) =>
        `${board} không có cổng serial phụ cho module này. Bạn vẫn xem và mô phỏng được, nhưng để chạy thật hãy chọn ESP32.`,
      outOfPins: (board) => `${board} không đủ chân trống nên có chân bị dùng chung. Hãy đổi chân trên khối lệnh.`,
      loaded: (title) => `Đã đưa "${title}" lên sandbox. Hoàn tác (Ctrl+Z) để lấy lại bài cũ.`,
      appended: (title) => `Đã thêm "${title}" vào bài đang làm.`,
    },
    toolbox: {
      lifecycle: 'Khởi động',
      kit1EnvGas: '1. Môi trường & Khí',
      kit2MotionDistForce: '2. Chuyển động, K.Cách & Lực',
      kit3MagSoundId: '3. Từ trường, Âm thanh & ID',
      kit4InputComm: '4. Giao tiếp & Nhập liệu',
      kit5OutputDisplayAudio: '5. Hiển thị, Đèn & Âm thanh',
      kit6Actuators: '6. Chấp hành & Đóng ngắt',
      adv1AgriHydro: 'Nông nghiệp & Thủy canh',
      adv2WeatherAir: 'Thời tiết, Khí & Bụi nâng cao',
      adv3MedBio: 'Y tế & Sinh trắc học',
      adv4RobotNav: 'Robot, Định vị & Đo lường',
      adv5IndPower: 'Công nghiệp & Điện năng',
      sensorsExtended: 'CB Mở rộng (Công nghiệp/IoT)',
      gpio: 'Chân GPIO, PWM & ADC',
      pwmServo: 'PWM & Servo',
      adc: 'Tín hiệu Analog (ADC)',
      sensorsEnv: 'CB Nhiệt độ & Thời tiết',
      sensorsWater: 'CB Đất, Nước & Thủy canh',
      sensorsLight: 'CB Ánh sáng, Màu & UV',
      sensorsDist: 'CB Khoảng cách & Dò đường',
      sensorsMotion: 'CB Chuyển động, Chạm & Lực',
      sensorsGasImu: 'CB Khí Gas, Bụi mịn & Lửa',
      sensorsImuGps: 'CB Gia tốc IMU, La bàn & GPS',
      sensorsPowerBio: 'CB Điện năng, Nhịp tim & IR',
      oled: 'Màn hình OLED / TFT',
      lcd: 'Màn hình LCD',
      timing: 'Thời gian',
      serial: 'Serial Monitor',
      wifi: 'Wi-Fi / IoT',
      logic: 'Logic',
      loops: 'Vòng lặp',
      math: 'Toán học',
      text: 'Văn bản',
      variables: 'Biến số',
      functions: 'Hàm',
      defaultPrintText: 'Xin chao ESP32!',
      defaultWifiSsid: 'Ten_WiFi',
      defaultWifiPass: 'Mat_Khau',
    },
    blocks: {
      onStart: 'Khi ESP32 khởi động',
      onStartTip: 'Các lệnh bên trong chạy 1 lần khi mạch khởi động.',
      forever: 'Lặp mãi mãi',
      foreverTip: 'Lặp lại liên tục các lệnh bên trong (while True).',
      builtinLed: 'LED trên mạch',
      ledOn: 'Bật (Sáng)',
      ledOff: 'Tắt',
      builtinLedTip: 'Bật hoặc tắt đèn LED tích hợp sẵn trên bo mạch ESP32 hiện tại.',
      digitalWritePin: 'Xuất chân',
      digitalWriteLevel: 'mức',
      levelHigh: 'CAO (1 / Bật)',
      levelLow: 'THẤP (0 / Tắt)',
      digitalWriteTip: 'Đặt mức điện áp CAO (3.3V) hoặc THẤP (0V) cho chân GPIO.',
      digitalReadPin: 'Đọc tín hiệu số chân',
      digitalReadTip: 'Đọc giá trị số (0 hoặc 1) từ chân GPIO.',
      buttonPin: 'Module Nút nhấn (Button) chân',
      buttonPressed: 'đang được nhấn?',
      buttonTip: 'Trả về Đúng khi Module Nút nhấn đơn (PULL_UP) đang được bấm.',
      pwmPin: 'PWM chân',
      pwmDuty: 'công suất (%)',
      pwmTip: 'Điều chỉnh độ sáng LED hoặc tốc độ động cơ bằng PWM (0 đến 100%).',
      servoPin: 'Động cơ Servo (9G) chân PWM',
      servoAngle: 'quay góc (°)',
      servoTip: 'Điều khiển góc Động cơ Servo 9G (SG90/MG996) chính xác từ 0° đến 180°.',
      adcPin: 'Đọc cảm biến Analog chân',
      adcMode: 'dạng',
      adcRaw: '0 - 4095 (12-bit)',
      adcPercent: '0 - 100 (%)',
      adcTip: 'Đọc giá trị điện áp tương tự (biến trở, quang trở, cảm biến độ ẩm đất...).',
      dhtRead: 'Đọc',
      dhtTemp: 'Nhiệt độ (°C)',
      dhtHum: 'Độ ẩm (%)',
      dhtFrom: 'từ',
      dhtPin: 'chân',
      dhtTip: 'Đọc nhiệt độ hoặc độ ẩm từ cảm biến DHT11 / DHT22.',
      ultrasonicLabel: 'Siêu âm SR01 / HC-SR04 (cm) Trig',
      ultrasonicTip: 'Đo khoảng cách vật thể bằng cảm biến siêu âm SR01 / HC-SR04 (đơn vị cm).',
      sleepPrefix: 'Chờ',
      sleepSecUnit: 'giây',
      sleepSecTip: 'Tạm dừng chương trình trong số giây chỉ định.',
      sleepMsUnit: 'mili-giây (ms)',
      sleepMsTip: 'Tạm dừng chương trình trong số mili-giây (1000 ms = 1 giây).',
      serialPrint: 'In ra Serial Monitor',
      serialPrintTip: 'Gửi văn bản hoặc giá trị cảm biến lên cửa sổ Serial Monitor.',
      wifiConnectSsid: 'Kết nối Wi-Fi tên',
      wifiConnectPass: 'mật khẩu',
      wifiConnectTip: 'Kết nối ESP32 vào mạng Wi-Fi 2.4GHz.',
      wifiIsConnected: 'Wi-Fi đã kết nối?',
      wifiIsConnectedTip: 'Trả về Đúng nếu ESP32 đã kết nối thành công với Wi-Fi.',
      wifiIp: 'Địa chỉ IP Wi-Fi',
      wifiIpTip: 'Trả về địa chỉ IP hiện tại của ESP32.',
      inputOnlyPinSuffix: 'Chỉ đọc',
      sensorGroupEnv: '— Môi trường & Thời tiết —',
      sensorGroupLight: '— Ánh sáng —',
      sensorGroupMotion: '— Khoảng cách, Chuyển động & Chạm —',
      sensorGroupGasSound: '— Khí gas, Lửa & Âm thanh —',
      sensorGroupImuOther: '— Gia tốc 6 trục (IMU) & Khác —',
      ds18b20Label: 'Nhiệt độ 18B20 / DS18B20 (°C) chân',
      ds18b20Tip: 'Đọc nhiệt độ kỹ thuật số độ chính xác cao từ cảm biến 18B20 / DS18B20 (chuẩn 1-Wire).',
      bmp280Read: 'Đọc',
      bmp280Temp: 'Nhiệt độ (°C)',
      bmp280Pressure: 'Áp suất (hPa)',
      bmp280Altitude: 'Độ cao (m)',
      bmp280Label: 'từ BMP280 (I2C)',
      bmp280Tip: 'Đọc nhiệt độ, áp suất khí quyển hoặc độ cao từ cảm biến BMP280/BME280 qua I2C.',
      soilLabel: 'Độ ẩm đất (%) chân ADC',
      soilTip: 'Đọc phần trăm độ ẩm đất (0% = khô, 100% = ướt) từ cảm biến độ ẩm đất.',
      waterLabel: 'Mực nước / Cảm biến mưa (%) chân ADC',
      waterTip: 'Đọc mức nước hoặc độ ướt cảm biến mưa (0–100%).',
      ldrDigitalLabel: 'Ánh sáng D/DO (0 hoặc 1) chân',
      ldrDigitalTip: 'Đọc mức logic tại D/DO (lọc chống nhấp nháy đèn phòng 100Hz): thường bằng 1 khi tối và 0 khi sáng. Xoay biến trở trên module để chỉnh ngưỡng.',
      ldrMode4Pin: '4 chân A/D',
      ldrMode3Pin: '3 chân S',
      ldrDark: 'tối (%)',
      ldrBright: 'sáng (%)',
      ldrLabel: 'Độ sáng A/AO (%) chân',
      ldrTip: 'Đo độ sáng mượt 0–100% (tối = 0%, sáng mạnh = 100%, tự lọc nhiễu ADC & ánh đèn 100Hz). Chọn "4 chân A/D" nếu áp AO giảm khi sáng, hoặc "3 chân S" nếu áp tăng khi sáng.',
      bh1750Label: 'Ánh sáng BH1750 (Lux) I2C',
      bh1750Tip: 'Đo cường độ ánh sáng chính xác theo đơn vị Lux từ cảm biến BH1750 qua I2C.',
      pirLabel: 'Cảm biến chuyển động PIR chân',
      pirSuffix: 'có người?',
      pirEdgeSuffix: 'vừa phát hiện mới (1 lần)?',
      pirTip: 'Đọc cảm biến chuyển động PIR (HC-SR501/AM312, có điện trở kéo xuống chống nhiễu): chọn "có người?" để giữ trạng thái hoặc "vừa phát hiện mới (1 lần)?" để chỉ báo khi chuyển từ 0 → 1.',
      irLabel: 'Cảm biến hồng ngoại chân',
      irObstacle: 'có vật cản?',
      irLine: 'gặp vạch đen?',
      irTip: 'Phát hiện vật cản hoặc vạch đen bằng module hồng ngoại IR (TCRT5000 / FC-51).',
      touchLabel: 'Cảm biến Chạm điện dung (Capacitive) chân',
      touchSuffix: 'đang chạm?',
      touchTip: 'Trả về Đúng khi ngón tay chạm vào nút nhấn cảm ứng điện dung Capacitive Sensor (TTP223).',
      vibrationLabel: 'Cảm biến rung SW-420 / SW-18010P chân',
      vibrationSuffix: 'có rung động?',
      vibrationTip: 'Trả về Đúng khi cảm biến rung động chuyên dụng SW-420 / SW-18010P phát hiện chấn động.',
      gasLabel: 'Nồng độ khí',
      gasPin: '(%) chân ADC',
      gasTip: 'Đọc mức nồng độ khí gas/khói/không khí (0–100%) từ dòng cảm biến MQ-2, MQ-5, MQ-135.',
      flameLabel: 'Cảm biến lửa chân',
      flameSuffix: 'phát hiện cháy?',
      flameTip: 'Trả về Đúng khi module cảm biến lửa (KY-026) phát hiện ngọn lửa (mức THẤP).',
      soundLabel: 'Mức âm thanh / Mic (%) chân ADC',
      soundTip: 'Đọc biên độ âm thanh (0–100%) từ module micro KY-037 / KY-038 / MAX9814.',
      mpu6050Read: 'Đọc MPU6050',
      mpu6050Ax: 'Gia tốc X (g)',
      mpu6050Ay: 'Gia tốc Y (g)',
      mpu6050Az: 'Gia tốc Z (g)',
      mpu6050Gx: 'Con quay X (°/s)',
      mpu6050Gy: 'Con quay Y (°/s)',
      mpu6050Gz: 'Con quay Z (°/s)',
      mpu6050Temp: 'Nhiệt độ chip (°C)',
      mpu6050Label: 'I2C',
      mpu6050Tip: 'Đọc dữ liệu gia tốc 3 trục, con quay hồi chuyển 3 trục hoặc nhiệt độ từ cảm biến MPU6050 (I2C 0x68).',
      magneticLabel: 'Cảm biến từ trường / Cửa từ chân',
      magneticSuffix: 'có nam châm?',
      magneticTip: 'Trả về Đúng khi cảm biến Hall hoặc công tắc từ Reed Switch phát hiện nam châm.',
      joystickLabel: 'Trục Joystick (-100 đến 100) chân ADC',
      joystickTip: 'Đọc vị trí trục X hoặc Y của module Joystick (-100 đến +100, giữa là 0).',
      displayGroupOled: '— Màn hình OLED SSD1306 (I2C) —',
      displayGroupLcd: '— Màn hình LCD 1602 / 2004 (I2C) —',
      oledInitLabel: 'Khởi tạo OLED SSD1306 cỡ',
      oledAddrLabel: 'địa chỉ I2C',
      oledInitTip: 'Khởi tạo màn hình OLED SSD1306 giao tiếp I2C (128x64 hoặc 128x32).',
      oledTextLabel: 'OLED in chữ',
      oledTextTip: 'Hiển thị chuỗi văn bản hoặc số lên màn hình OLED tại tọa độ pixel (X, Y).',
      oledShapeDraw: 'OLED vẽ',
      oledShapeLine: 'Đường thẳng (tới X2, Y2)',
      oledShapeRect: 'Khung chữ nhật (rộng W, cao H)',
      oledShapeFillRect: 'Hình chữ nhật đặc (rộng W, cao H)',
      oledShapeTip: 'Vẽ đường thẳng hoặc hình chữ nhật lên màn hình OLED SSD1306.',
      oledClearLabel: 'Xóa sạch màn hình OLED',
      oledClearTip: 'Xóa toàn bộ nội dung đang hiển thị trên màn hình OLED.',
      oledInvertLabel: 'Chế độ màu OLED',
      oledNormal: 'Chữ trắng nền đen',
      oledInverted: 'Đảo màu (Chữ đen nền trắng)',
      oledInvertTip: 'Chuyển đổi chế độ hiển thị bình thường hoặc đảo màu trên màn hình OLED.',
      lcdInitLabel: 'Khởi tạo LCD I2C cỡ',
      lcdAddrLabel: 'địa chỉ',
      lcdInitTip: 'Khởi tạo màn hình LCD 16x2 hoặc 20x4 giao tiếp I2C (module PCF8574, thường là 0x27 hoặc 0x3F).',
      lcdPrintLabel: 'LCD in chữ',
      lcdRowLabel: 'hàng',
      lcdColLabel: 'cột',
      lcdPrintTip: 'In văn bản hoặc giá trị cảm biến tại hàng (bắt đầu từ 0) và cột (bắt đầu từ 0) trên LCD.',
      lcdClearLabel: 'Xóa sạch màn hình LCD',
      lcdClearTip: 'Xóa toàn bộ ký tự trên màn hình LCD.',
      lcdBacklightLabel: 'Đèn nền màn hình LCD',
      lcdBacklightTip: 'Bật hoặc tắt đèn nền của màn hình LCD I2C.',
    },
    generator: {
      boardComment: (boardName) => `# Bo mạch: ${boardName} (MicroPython)`,
      createdByComment: '# Tạo bởi software.smlab',
      emptyWorkspaceComment: '# Kéo thả các khối lệnh bên trái để bắt đầu lập trình!',
    },
  },
  en: {
    pageTitle: 'software.smlab — Visual Microcontroller IDE',
    header: {
      projectNameAria: 'Project name',
      projectNamePlaceholder: 'Project name...',
      save: 'Save',
      saveTitle: 'Save project as JSON file',
      open: 'Open',
      openTitle: 'Open project file (.json)',
      boardSelectAria: 'Select ESP32 board',
      connectUsb: 'Connect USB',
      disconnectUsb: 'Disconnect',
      connectUsbTitle: 'Connect to ESP32 via USB (Web Serial)',
      runRam: 'Run RAM',
      runRamTitle: 'Run directly in ESP32 RAM (does not overwrite main.py)',
      uploadBoard: 'Upload',
      uploadBoardTitle: 'Save as main.py to ESP32 flash (runs automatically on boot)',
      stop: 'Stop',
      stopTitle: 'Stop running program (Ctrl-C)',
      firmware: 'Firmware',
      firmwareTitle: '1-click MicroPython firmware flasher via esptool-js',
      pythonToggleTitle: 'Show / Hide MicroPython code panel',
      serialToggleTitle: 'Show / Hide Serial Monitor',
      langToggleTitle: 'Switch language Tiếng Việt / English',
    },
    banner: {
      noWebSerialPrefix: 'Your current browser does not support',
      noWebSerialMiddle: '. You can still build blocks and download',
      noWebSerialSuffix: ', but to flash directly over USB please use Google Chrome or Microsoft Edge.',
    },
    codePanel: {
      title: 'MicroPython Code (main.py)',
      copy: 'Copy',
      copied: 'Copied',
      downloadTitle: 'Download main.py file',
    },
    serialMonitor: {
      title: 'Serial Monitor (115200 baud)',
      connected: 'Connected',
      disconnected: 'Disconnected',
      resetTitle: 'Soft reset ESP32 (Ctrl-D)',
      clear: 'Clear',
      clearTitle: 'Clear console output',
      closeTitle: 'Close Serial Monitor',
      emptyHint:
        'Click "Connect USB" to view output from your ESP32. On Windows, if no COM port appears, install the CP210x or CH340 USB driver.',
      inputPlaceholderConnected: 'Send Python command to ESP32 REPL (press Enter)...',
      inputPlaceholderDisconnected: 'Connect USB to send commands...',
      send: 'Send',
    },
    firmwareModal: {
      title: '1-Click MicroPython Firmware Flasher',
      boardLabel: 'Board:',
      flashOffsetLabel: 'Flash offset:',
      guideTitle: 'Flash MicroPython firmware once on a brand-new ESP32 board:',
      guideStep1Prefix: 'Download the official .bin firmware for',
      guideStep1At: 'from',
      guideStep2Prefix: 'Select the .bin file below and click',
      guideStep2Strong: 'Start Flashing',
      guideStep3Prefix: 'If the board does not enter bootloader mode automatically, hold the',
      guideStep3Suffix: 'button for 2 seconds.',
      offlineReadyTitle: 'Offline Firmware Bundle ready for',
      offlineReadyDesc: 'Flash immediately in 1 click without downloading any file.',
      flashOneClick: '1-Click Flash',
      pickFileLabel: 'Choose MicroPython Firmware (.bin) from your computer:',
      pickFilePlaceholder: 'Click to select a .bin file (e.g. ESP32_GENERIC-2025xxxx.bin)',
      eraseAllLabel: 'Erase entire Flash before writing (recommended for new boards)',
      progressLabel: 'Flashing Progress',
      doneMessage:
        'MicroPython flashed successfully! Close this dialog and click "Connect USB" to start coding.',
      close: 'Close',
      flashing: 'Flashing...',
      startFlash: 'Start Flashing',
      errNoWebSerial:
        'Web Serial API is not supported in this browser. Please use Google Chrome or Microsoft Edge.',
      errNoLocalFile: 'Pre-bundled offline firmware file not found.',
      errNoSelectedFile: 'Please select a MicroPython firmware (.bin) file first.',
      logDisconnectingSerial: 'Temporarily disconnecting Serial Monitor to release the COM port...',
      logLoadingLocal: 'Loading bundled firmware',
    },
    toasts: {
      boardSwitched: (name) => `Switched board to ${name}`,
      disconnected: 'USB disconnected.',
      connected: 'Connected to ESP32 successfully!',
      connectFailed: (msg) => `Unable to connect USB: ${msg}`,
      runSuccess: 'Program running in ESP32 RAM!',
      uploadSuccess: 'Uploaded main.py to ESP32 flash successfully!',
      stopped: 'Sent stop signal (Ctrl-C).',
      softReset: 'Soft reset sent to ESP32.',
      saved: (name) => `Saved project "${name}".`,
      opened: (name) => `Opened project "${name}".`,
      openError: 'Unable to read project file.',
    },
    editor: {
      search: 'Find a block: servo, temp…',
      searchAria: 'Search blocks',
      clearSearch: 'Clear search',
      noResults: (q) => `No blocks match “${q}”`,
      filterAria: 'Filter block categories',
      filterAll: 'All',
      filterCore: 'Coding',
      filterParts: 'Parts',
      undo: 'Undo (Ctrl+Z)',
      redo: 'Redo (Ctrl+Shift+Z)',
      tidy: 'Tidy up blocks',
      fit: 'Zoom to fit',
      clearAll: 'Delete all blocks',
      cleared: 'All blocks deleted. Press Ctrl+Z to bring them back.',
      looseBlocks: (n) => `${n} loose ${n === 1 ? 'stack is' : 'stacks are'} not attached, so ${n === 1 ? 'it' : 'they'} will not run`,
      showLoose: 'Show',
      codeError: 'Could not generate code from the blocks',
      loadError: 'This project contains invalid blocks and could not be opened. Your current work is unchanged.',
      ok: 'OK',
      cancel: 'Cancel',
    },
    docs: {
      tab: 'Library',
      toggleTitle: 'Show / Hide the library of lessons and samples',
      search: 'Search: distance, servo, RFID…',
      searchAria: 'Search lessons and samples',
      filterAria: 'Kind of project',
      filters: { all: 'All', lesson: 'Lessons', sample: 'Samples' },
      sample: 'Sample',
      levels: { basic: 'Basic', intermediate: 'Intermediate', iot: 'IoT' },
      relatedSamples: 'Samples with this part',
      relatedLessons: 'Related lessons',
      clearSearch: 'Clear search',
      intro: 'Press "Build" to put the parts, wires and blocks on the sandbox. Press a title to read more.',
      noResults: (q) => `Nothing matches “${q}”`,
      back: 'Back to the library',
      load: 'Put on sandbox',
      loadShort: 'Build',
      loadTitle: 'Put the parts, wires and blocks on the sandbox',
      append: 'Add to project',
      appendTitle: 'Keep your current project and add this part to it',
      parts: 'What you need',
      wiring: 'Wiring',
      noWiring: 'No wiring needed: this lesson only uses what is on the board.',
      how: 'How it works',
      program: 'Sample program',
      simulate: 'Try it',
      simulateSteps: 'Put the lesson on the sandbox, then press "Simulate".',
      simControl: {
        temperature: 'Open "Sensors" and drag Temp.',
        distance: 'Open "Sensors" and drag Distance.',
        light: 'Open "Sensors" and drag Light.',
        soil: 'Open "Sensors" and drag Soil / Water.',
        analog: 'Open "Sensors" and drag Gas / Sound / Force.',
        motion: 'Open "Sensors" and tick Motion.',
        flame: 'Open "Sensors" and tick Flame/IR.',
        button: 'Open "Sensors" and tick Button/Touch.',
        knob: 'Open "Sensors" and drag Knob / Joystick.',
      },
      challenge: 'Challenge',
      noUart: (board) =>
        `${board} has no spare serial port for this module. You can still view and simulate it, but use an ESP32 for real hardware.`,
      outOfPins: (board) => `${board} has too few free pins, so some are shared. Change the pins on the blocks.`,
      loaded: (title) => `"${title}" is on the sandbox. Undo (Ctrl+Z) to get your old project back.`,
      appended: (title) => `Added "${title}" to your project.`,
    },
    toolbox: {
      lifecycle: 'Lifecycle',
      kit1EnvGas: '1. Environment & Gas',
      kit2MotionDistForce: '2. Motion, Distance & Force',
      kit3MagSoundId: '3. Magnetic, Sound & ID',
      kit4InputComm: '4. Input & Communication',
      kit5OutputDisplayAudio: '5. Display, Light & Audio',
      kit6Actuators: '6. Actuators & Switching',
      adv1AgriHydro: 'Agri & Hydroponics',
      adv2WeatherAir: 'Weather, Air & Dust Pro',
      adv3MedBio: 'Medical & Biometrics',
      adv4RobotNav: 'Robotics, Nav & Precision',
      adv5IndPower: 'Industrial & AC/DC Power',
      sensorsExtended: 'Extended IoT Sensors',
      gpio: 'GPIO, PWM & ADC',
      pwmServo: 'PWM & Servo',
      adc: 'Analog (ADC)',
      sensorsEnv: 'Temp & Weather Sensors',
      sensorsWater: 'Soil, Water & Hydroponics',
      sensorsLight: 'Light, Color & UV Sensors',
      sensorsDist: 'Distance & Line Sensors',
      sensorsMotion: 'Motion, Touch & Force',
      sensorsGasImu: 'Gas, PM2.5 Dust & Flame',
      sensorsImuGps: 'IMU, Compass & GPS',
      sensorsPowerBio: 'Power, Heart-Rate & IR',
      oled: 'OLED / TFT Displays',
      lcd: 'LCD Display',
      timing: 'Timing',
      serial: 'Serial Monitor',
      wifi: 'Wi-Fi / IoT',
      logic: 'Logic',
      loops: 'Loops',
      math: 'Math',
      text: 'Text',
      variables: 'Variables',
      functions: 'Functions',
      defaultPrintText: 'Hello ESP32!',
      defaultWifiSsid: 'My_WiFi',
      defaultWifiPass: 'Password123',
    },
    blocks: {
      onStart: 'On ESP32 start',
      onStartTip: 'Runs once when the ESP32 boots up.',
      forever: 'Forever',
      foreverTip: 'Repeats the inner blocks continuously (while True).',
      builtinLed: 'Built-in LED',
      ledOn: 'ON',
      ledOff: 'OFF',
      builtinLedTip: 'Turn the built-in LED on the selected ESP32 board ON or OFF.',
      digitalWritePin: 'Digital write pin',
      digitalWriteLevel: 'to',
      levelHigh: 'HIGH (1 / ON)',
      levelLow: 'LOW (0 / OFF)',
      digitalWriteTip: 'Set a GPIO pin to HIGH (3.3V) or LOW (0V).',
      digitalReadPin: 'Digital read pin',
      digitalReadTip: 'Read digital state (0 or 1) from a GPIO pin.',
      buttonPin: 'Button Module pin',
      buttonPressed: 'is pressed?',
      buttonTip: 'Returns true when a single Button Module (internal PULL_UP) is pressed.',
      pwmPin: 'PWM pin',
      pwmDuty: 'duty (%)',
      pwmTip: 'Control LED brightness or motor speed using PWM (0 to 100%).',
      servoPin: 'Servo (9G) PWM pin',
      servoAngle: 'set angle (°)',
      servoTip: 'Rotate a 9G SG90/MG996 Servo motor accurately between 0° and 180°.',
      adcPin: 'Read Analog pin',
      adcMode: 'as',
      adcRaw: '0 - 4095 (12-bit)',
      adcPercent: '0 - 100 (%)',
      adcTip: 'Read analog voltage (potentiometer, light sensor, soil moisture...).',
      dhtRead: 'Read',
      dhtTemp: 'Temperature (°C)',
      dhtHum: 'Humidity (%)',
      dhtFrom: 'from',
      dhtPin: 'pin',
      dhtTip: 'Read temperature or humidity from a DHT11 / DHT22 sensor.',
      ultrasonicLabel: 'SR01 / HC-SR04 Ultrasonic (cm) Trig',
      ultrasonicTip: 'Measure object distance in centimeters using an SR01 / HC-SR04 ultrasonic sensor.',
      sleepPrefix: 'Wait',
      sleepSecUnit: 'seconds',
      sleepSecTip: 'Pause execution for the given number of seconds.',
      sleepMsUnit: 'milliseconds (ms)',
      sleepMsTip: 'Pause execution for the given number of milliseconds (1000 ms = 1 s).',
      serialPrint: 'Print to Serial Monitor',
      serialPrintTip: 'Print text or sensor readings to the Serial Monitor.',
      wifiConnectSsid: 'Connect Wi-Fi SSID',
      wifiConnectPass: 'password',
      wifiConnectTip: 'Connect ESP32 to a 2.4GHz Wi-Fi network.',
      wifiIsConnected: 'Wi-Fi is connected?',
      wifiIsConnectedTip: 'Returns true if ESP32 is connected to Wi-Fi.',
      wifiIp: 'Wi-Fi IP address',
      wifiIpTip: 'Returns the current IP address of the ESP32.',
      inputOnlyPinSuffix: 'Input only',
      sensorGroupEnv: '— Environment & Weather —',
      sensorGroupLight: '— Light —',
      sensorGroupMotion: '— Distance, Motion & Touch —',
      sensorGroupGasSound: '— Gas, Flame & Sound —',
      sensorGroupImuOther: '— 6-Axis IMU & Others —',
      ds18b20Label: '18B20 / DS18B20 Temp (°C) pin',
      ds18b20Tip: 'Read high-accuracy digital temperature from an 18B20 / DS18B20 1-Wire sensor.',
      bmp280Read: 'Read',
      bmp280Temp: 'Temperature (°C)',
      bmp280Pressure: 'Pressure (hPa)',
      bmp280Altitude: 'Altitude (m)',
      bmp280Label: 'from BMP280 (I2C)',
      bmp280Tip: 'Read temperature, barometric pressure, or estimated altitude from a BMP280/BME280 I2C sensor.',
      soilLabel: 'Soil Moisture (%) ADC pin',
      soilTip: 'Read soil moisture percentage (0% = dry, 100% = wet) from a soil moisture sensor.',
      waterLabel: 'Water / Rain Level (%) ADC pin',
      waterTip: 'Read water level or rain wetness percentage (0–100%).',
      ldrDigitalLabel: 'Light D/DO (0 or 1) pin',
      ldrDigitalTip: 'Read filtered D/DO logic level (100Hz lamp-flicker debounced): typically 1 in dark and 0 in bright light. Adjust onboard trimmer to set threshold.',
      ldrMode4Pin: '4-pin A/D',
      ldrMode3Pin: '3-pin S',
      ldrDark: 'dark (%)',
      ldrBright: 'bright (%)',
      ldrLabel: 'Brightness A/AO (%) pin',
      ldrTip: 'Smooth 0–100% brightness (0% dark → 100% bright, with eFuse ADC & 100Hz lamp-flicker filtering). Choose "4-pin A/D" when AO voltage drops in light, or "3-pin S" when voltage rises.',
      bh1750Label: 'BH1750 Light (Lux) I2C',
      bh1750Tip: 'Measure ambient illuminance in Lux using a BH1750 I2C light sensor.',
      pirLabel: 'PIR Motion sensor pin',
      pirSuffix: 'motion detected?',
      pirEdgeSuffix: 'new motion (once)?',
      pirTip: 'Read a PIR motion sensor (HC-SR501 / AM312, with pull-down noise filtering): choose "motion detected?" while active or "new motion (once)?" to trigger only on 0 → 1.',
      irLabel: 'IR Sensor pin',
      irObstacle: 'obstacle detected?',
      irLine: 'black line detected?',
      irTip: 'Detect obstacles or a black line using an IR module (FC-51 / TCRT5000).',
      touchLabel: 'Capacitive Touch Sensor pin',
      touchSuffix: 'touched?',
      touchTip: 'Returns true when the Capacitive Touch Sensor pad (TTP223) is touched.',
      vibrationLabel: 'SW-420 / SW-18010P Vibration pin',
      vibrationSuffix: 'vibration detected?',
      vibrationTip: 'Returns true when an SW-420 / SW-18010P dedicated vibration sensor detects shock/vibration.',
      gasLabel: 'Gas sensor',
      gasPin: '(%) ADC pin',
      gasTip: 'Read gas/smoke/air-quality level (0–100%) from MQ-2, MQ-5, or MQ-135 sensors.',
      flameLabel: 'Flame sensor pin',
      flameSuffix: 'fire detected?',
      flameTip: 'Returns true when a flame sensor module (KY-026) detects fire (active LOW).',
      soundLabel: 'Sound / Mic level (%) ADC pin',
      soundTip: 'Read sound amplitude (0–100%) from a KY-037 / KY-038 / MAX9814 microphone module.',
      mpu6050Read: 'Read MPU6050',
      mpu6050Ax: 'Accel X (g)',
      mpu6050Ay: 'Accel Y (g)',
      mpu6050Az: 'Accel Z (g)',
      mpu6050Gx: 'Gyro X (°/s)',
      mpu6050Gy: 'Gyro Y (°/s)',
      mpu6050Gz: 'Gyro Z (°/s)',
      mpu6050Temp: 'Chip Temp (°C)',
      mpu6050Label: 'I2C',
      mpu6050Tip: 'Read 3-axis accelerometer, 3-axis gyroscope, or temperature from an MPU6050 IMU (I2C 0x68).',
      magneticLabel: 'Hall / Reed magnetic pin',
      magneticSuffix: 'magnet detected?',
      magneticTip: 'Returns true when a Hall effect or magnetic door reed sensor detects a magnet.',
      joystickLabel: 'Joystick axis (-100 to 100) ADC pin',
      joystickTip: 'Read X or Y axis position of an analog Joystick (-100 to +100, centered at 0).',
      displayGroupOled: '— OLED SSD1306 Display (I2C) —',
      displayGroupLcd: '— LCD 1602 / 2004 Display (I2C) —',
      oledInitLabel: 'Init OLED SSD1306 size',
      oledAddrLabel: 'I2C addr',
      oledInitTip: 'Initialize an I2C SSD1306 OLED display (128x64 or 128x32).',
      oledTextLabel: 'OLED print',
      oledTextTip: 'Display text or numbers on the OLED at pixel coordinates (X, Y).',
      oledShapeDraw: 'OLED draw',
      oledShapeLine: 'Line (to X2, Y2)',
      oledShapeRect: 'Rectangle outline (W, H)',
      oledShapeFillRect: 'Filled rectangle (W, H)',
      oledShapeTip: 'Draw a line or rectangle on the SSD1306 OLED screen.',
      oledClearLabel: 'Clear OLED display',
      oledClearTip: 'Clear all pixels on the OLED display.',
      oledInvertLabel: 'OLED color mode',
      oledNormal: 'Normal (White on Black)',
      oledInverted: 'Inverted (Black on White)',
      oledInvertTip: 'Set normal or inverted pixel colors on the OLED display.',
      lcdInitLabel: 'Init I2C LCD size',
      lcdAddrLabel: 'addr',
      lcdInitTip: 'Initialize a 16x2 or 20x4 I2C LCD (PCF8574 backpack, typically 0x27 or 0x3F).',
      lcdPrintLabel: 'LCD print',
      lcdRowLabel: 'row',
      lcdColLabel: 'col',
      lcdPrintTip: 'Print text or numbers at row (0-based) and column (0-based) on the LCD.',
      lcdClearLabel: 'Clear LCD display',
      lcdClearTip: 'Clear all characters on the LCD screen.',
      lcdBacklightLabel: 'LCD backlight',
      lcdBacklightTip: 'Turn the I2C LCD backlight ON or OFF.',
    },
    generator: {
      boardComment: (boardName) => `# Board: ${boardName} (MicroPython)`,
      createdByComment: '# Generated by software.smlab',
      emptyWorkspaceComment: '# Drag and drop blocks from the left to start coding!',
    },
  },
};

export function getTranslations(lang: Language = activeLanguage): Translations {
  return TRANSLATIONS[lang];
}
