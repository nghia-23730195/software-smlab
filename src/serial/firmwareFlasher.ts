import { ESPLoader, Transport } from 'esptool-js';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import {
  forceCloseSerialPort,
  formatSerialOpenError,
  isPortOpenError,
  isWebSerialSupported,
} from './webSerialClient';

type TransportSerialOptions = Parameters<Transport['connect']>[1];

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

/**
 * Windows CP210x (silabser.sys) and CH340 (ch341ser.sys) VCP drivers need ~350-600ms
 * after SerialPort.close() before SerialPort.open() succeeds again — both when handing
 * off from Serial Monitor and when esptool-js reopens the port for high-speed baudrate.
 */
export class WindowsSafeTransport extends Transport {
  private onRetryLog?: (line: string) => void;
  private lang: Language;

  constructor(device: SerialPort, lang: Language = 'vi', onRetryLog?: (line: string) => void) {
    super(device, false);
    this.lang = lang;
    this.onRetryLog = onRetryLog;
  }

  override async connect(baud = 115200, serialOptions: TransportSerialOptions = {}): Promise<void> {
    if (this.device.readable !== null || this.device.writable !== null) {
      await forceCloseSerialPort(this.device, 380);
    }

    const retryDelays = [450, 900, 1400];
    for (let attempt = 0; ; attempt += 1) {
      try {
        await super.connect(baud, serialOptions);
        return;
      } catch (err) {
        if (attempt < retryDelays.length && isPortOpenError(err)) {
          const waitMs = retryDelays[attempt];
          this.onRetryLog?.(
            this.lang === 'en'
              ? `Waiting for Windows COM port release (retry ${attempt + 1}/${retryDelays.length})...`
              : `Đang chờ Windows giải phóng cổng COM (thử lại ${attempt + 1}/${retryDelays.length})...`,
          );
          await forceCloseSerialPort(this.device, waitMs);
          continue;
        }
        throw err;
      }
    }
  }

  override async disconnect(): Promise<void> {
    await super.disconnect().catch(() => {});
    await forceCloseSerialPort(this.device, 380);
  }
}

export interface FlashFirmwareOptions {
  board: BoardConfig;
  firmwareBytes: Uint8Array;
  existingPort?: SerialPort | null;
  forceRequestPort?: boolean;
  eraseAll?: boolean;
  baudrate?: number;
  language?: Language;
  onLog: (line: string) => void;
  onProgress: (percent: number) => void;
}

export async function flashMicroPythonFirmware(options: FlashFirmwareOptions): Promise<SerialPort> {
  const language = options.language ?? 'vi';
  if (!isWebSerialSupported()) {
    throw new Error(
      language === 'en'
        ? 'Web Serial API is not supported. Please open this site in Google Chrome or Microsoft Edge.'
        : 'Trình duyệt không hỗ trợ Web Serial API. Vui lòng dùng Chrome hoặc Edge.',
    );
  }

  const {
    board,
    firmwareBytes,
    existingPort,
    forceRequestPort = false,
    eraseAll = true,
    baudrate = 460800,
    onLog,
    onProgress,
  } = options;

  let port = forceRequestPort ? null : (existingPort ?? null);
  if (!port) {
    onLog(
      language === 'en'
        ? `Requesting USB COM port for ${board.name}...`
        : `Đang mở hộp thoại chọn cổng USB cho ${board.name}...`,
    );
    port = await navigator.serial.requestPort();
  } else {
    onLog(
      language === 'en'
        ? `Using connected USB port for ${board.name}...`
        : `Sử dụng cổng USB đã chọn cho ${board.name}...`,
    );
  }

  if (port.readable !== null || port.writable !== null) {
    onLog(
      language === 'en'
        ? 'Releasing active Serial stream lock...'
        : 'Đang đóng luồng Serial cũ và chờ driver Windows giải phóng cổng COM...',
    );
    await forceCloseSerialPort(port, 420);
  } else {
    // Brief settle pause in case Serial Monitor closed just milliseconds ago
    await sleep(250);
  }

  const transport = new WindowsSafeTransport(port, language, onLog);

  const terminal = {
    clean() {
      // handled by modal state
    },
    writeLine(data: string) {
      onLog(data);
    },
    write(data: string) {
      const cleaned = data.trim();
      if (cleaned) onLog(cleaned);
    },
  };

  try {
    const loader = new ESPLoader({
      transport,
      baudrate,
      romBaudrate: 115200,
      terminal,
    });

    onLog(
      language === 'en'
        ? 'Entering ROM Bootloader (if waiting >5s, hold the BOOT button on your ESP32)...'
        : 'Đang vào chế độ nạp ROM Bootloader (nếu chờ quá 5 giây, hãy nhấn giữ nút BOOT trên mạch)...',
    );
    const chip = await loader.main();
    onLog(language === 'en' ? `Connected to chip: ${chip}` : `Đã kết nối chip: ${chip}`);

    onLog(
      language === 'en'
        ? `Flashing MicroPython (${(firmwareBytes.byteLength / 1024).toFixed(1)} KB) at 0x${board.flashOffset.toString(16)}...`
        : `Đang nạp MicroPython (${(firmwareBytes.byteLength / 1024).toFixed(1)} KB) tại địa chỉ 0x${board.flashOffset.toString(16)}...`,
    );

    await loader.writeFlash({
      fileArray: [
        {
          data: firmwareBytes,
          address: board.flashOffset,
        },
      ],
      flashMode: 'keep',
      flashFreq: 'keep',
      flashSize: 'keep',
      eraseAll,
      compress: true,
      reportProgress: (_fileIndex: number, written: number, total: number) => {
        if (total > 0) {
          onProgress(Math.min(100, Math.round((written / total) * 100)));
        }
      },
    });

    onProgress(100);
    onLog(
      language === 'en'
        ? 'Firmware flashed! Resetting board...'
        : 'Nạp Firmware MicroPython hoàn tất! Đang khởi động lại mạch...',
    );
    await loader.after('hard_reset');
    return port;
  } catch (err) {
    if (isPortOpenError(err)) {
      throw new Error(formatSerialOpenError(err, language));
    }
    throw err;
  } finally {
    await transport.disconnect().catch(() => {});
  }
}
