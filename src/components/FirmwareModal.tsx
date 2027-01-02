import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FileUp,
  Loader2,
  RefreshCw,
  Upload,
  Usb,
  X,
  Zap,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import type { BoardConfig } from '../boards';
import { getTranslations, type Language } from '../i18n';
import { flashMicroPythonFirmware } from '../serial/firmwareFlasher';
import { isWebSerialSupported } from '../serial/webSerialClient';

interface FirmwareModalProps {
  language: Language;
  board: BoardConfig;
  existingPort?: SerialPort | null;
  onDisconnectSerial: () => Promise<void>;
  onPortSelected?: (port: SerialPort) => void;
  onQuickUploadProgram?: () => Promise<void>;
  onReconnectAndUpload?: (flashedPort?: SerialPort) => Promise<void>;
  onClose: () => void;
}

export function FirmwareModal({
  language,
  board,
  existingPort,
  onDisconnectSerial,
  onPortSelected,
  onQuickUploadProgram,
  onReconnectAndUpload,
  onClose,
}: FirmwareModalProps) {
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [hasLocalBundle, setHasLocalBundle] = useState(false);
  const [eraseAll, setEraseAll] = useState(true);
  const [autoUploadCode, setAutoUploadCode] = useState(true);
  const [baudrate, setBaudrate] = useState<460800 | 115200>(460800);
  const [flashing, setFlashing] = useState(false);
  const [quickUploading, setQuickUploading] = useState(false);
  const [progress, setProgress] = useState(0);
  const [logs, setLogs] = useState<string[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  const [confirmBoot, setConfirmBoot] = useState<{ ready: () => void; cancel: () => void } | null>(null);
  const lastPort = useRef<SerialPort | null>(null);
  const bootSyncFailed = /failed to connect with the device/i.test(error ?? '');
  const t = getTranslations(language).firmwareModal;

  useEffect(() => {
    if (board.flashMethod !== 'esptool' || !board.localFirmwarePath) {
      setHasLocalBundle(false);
      return;
    }
    let active = true;
    fetch(board.localFirmwarePath, { method: 'HEAD' })
      .then((res) => {
        if (!active) return;
        const contentType = res.headers.get('content-type') ?? '';
        setHasLocalBundle(res.ok && !contentType.includes('text/html'));
      })
      .catch(() => {
        if (active) setHasLocalBundle(false);
      });
    return () => {
      active = false;
    };
  }, [board.flashMethod, board.localFirmwarePath]);

  const appendLog = (line: string) => {
    setLogs((prev) => [...prev, line]);
  };

  const handleQuickUpload = async () => {
    if (!onQuickUploadProgram) return;
    setError(null);
    setQuickUploading(true);
    try {
      await onQuickUploadProgram();
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('no port selected')) {
        setError(msg);
      }
    } finally {
      setQuickUploading(false);
    }
  };

  const handleFlash = async (useLocalBundle: boolean, forceRequestPort = false, flashBaudrate = baudrate, manualBoot = false) => {
    setError(null);
    setDone(false);
    setProgress(0);
    setLogs([]);

    if (!isWebSerialSupported()) {
      setError(t.errNoWebSerial);
      return;
    }

    try {
      setFlashing(true);

      const preferredPort = manualBoot ? lastPort.current : existingPort;
      const port = (!forceRequestPort && preferredPort) || await navigator.serial.requestPort();
      lastPort.current = port;

      // Always release any Serial Monitor lock unconditionally so Windows frees COMx
      appendLog(t.logDisconnectingSerial);
      await onDisconnectSerial();

      let firmwareBytes: Uint8Array;
      if (useLocalBundle) {
        appendLog(`${t.logLoadingLocal} (${board.localFirmwarePath})...`);
        const res = await fetch(board.localFirmwarePath);
        if (!res.ok) {
          throw new Error(t.errNoLocalFile);
        }
        firmwareBytes = new Uint8Array(await res.arrayBuffer());
      } else {
        if (!selectedFile) {
          throw new Error(t.errNoSelectedFile);
        }
        firmwareBytes = new Uint8Array(await selectedFile.arrayBuffer());
      }

      const flashedPort = await flashMicroPythonFirmware({
        board,
        firmwareBytes,
        existingPort: port,
        eraseAll,
        manualBoot,
        waitForManualBoot: () => new Promise<void>((resolve, reject) => {
          appendLog(language === 'en' ? 'Manual BOOT: waiting for BOOT + EN on the open port.' : 'BOOT thủ công: đang giữ cổng mở, chờ thao tác BOOT + EN.');
          setConfirmBoot({
            ready: () => { appendLog('BOOT: manual → SYNC'); setConfirmBoot(null); resolve(); },
            cancel: () => { setConfirmBoot(null); reject(new DOMException('Cancelled', 'AbortError')); },
          });
        }),
        baudrate: flashBaudrate,
        language,
        onLog: appendLog,
        onProgress: setProgress,
      });

      onPortSelected?.(flashedPort);
      setDone(true);

      if (autoUploadCode && onReconnectAndUpload) {
        appendLog(
          language === 'en'
            ? 'Waiting 1.5s for MicroPython boot, then uploading your blocks automatically...'
            : 'Đang chờ mạch khởi động MicroPython (1.5s) để tự động nạp luôn chương trình của bạn...',
        );
        await new Promise((resolve) => setTimeout(resolve, 1500));
        await onReconnectAndUpload(flashedPort);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!(err instanceof DOMException && err.name === 'AbortError') && !msg.toLowerCase().includes('no port selected')) {
        setError(msg);
        appendLog(`Error: ${msg}`);
      }
    } finally {
      setFlashing(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/45 p-4">
      <div className="flex max-h-[90vh] w-full max-w-xl flex-col overflow-hidden rounded-lg border border-[#D8DCD6] bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#141615]">{t.title}</h3>
            <p className="mt-0.5 font-mono text-[11px] text-[#5C615E]">
              {board.name}
              {board.flashMethod === 'esptool' ? ` · offset 0x${board.flashOffset.toString(16)}` : ''}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={flashing}
            className="rounded p-1 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="space-y-3.5 overflow-y-auto p-5 text-sm">
          {board.flashMethod !== 'esptool' ? (
            <div className="space-y-2.5 rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-4 text-xs text-[#2F3331]">
              {board.flashMethod === 'uf2' ? (
                <>
                  <p className="font-semibold text-[#141615]">
                    {language === 'en'
                      ? `Flashing MicroPython (.uf2) on ${board.name}:`
                      : `Nạp MicroPython (.uf2) cho ${board.name}:`}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4 text-[#4A4F4C]">
                    <li>
                      {language === 'en' ? 'Download the official .uf2 file from ' : 'Tải file .uf2 chính thức tại '}
                      <a
                        href={board.officialFirmwareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                      >
                        micropython.org <ExternalLink className="h-3 w-3" />
                      </a>
                      .
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Hold BOOTSEL while plugging in USB, then release.'
                        : 'Nhấn giữ nút BOOTSEL trên bo mạch trong lúc cắm cáp USB, sau đó thả ra.'}
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Copy the .uf2 file into the mounted RPI-RP2 / RP2350 drive. Once rebooted, click "Upload" right on this website!'
                        : 'Chép file .uf2 vào ổ đĩa RPI-RP2 / RP2350. Sau khi mạch tự khởi động lại, bạn nhấn "Nạp mạch" trực tiếp trên website!'}
                    </li>
                  </ol>
                </>
              ) : board.flashMethod === 'arduino-ide' ? (
                <>
                  <p className="font-semibold text-[#141615]">
                    {language === 'en'
                      ? `Uploading Arduino C++ (.ino) to ${board.name}:`
                      : `Nạp code Arduino C++ (.ino) cho ${board.name}:`}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4 text-[#4A4F4C]">
                    <li>
                      {language === 'en'
                        ? 'Click "Download .ino" on the toolbar to save your generated sketch.ino file.'
                        : 'Nhấn nút "Tải .ino" trên thanh công cụ để tải file sketch.ino đã sinh tự động.'}
                    </li>
                    <li>
                      {language === 'en' ? 'Open sketch.ino in ' : 'Mở file sketch.ino bằng '}
                      <a
                        href={board.officialFirmwareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                      >
                        Arduino IDE <ExternalLink className="h-3 w-3" />
                      </a>
                      {language === 'en'
                        ? ` (or PlatformIO), select ${board.shortName}, and click Upload.`
                        : ` (hoặc PlatformIO), chọn bo mạch ${board.shortName} rồi nhấn Upload.`}
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Tip: ESP32 boards support 100% direct 1-click USB & Wi-Fi flashing straight from the browser without any external IDE.'
                        : 'Mẹo: Các dòng mạch ESP32 hỗ trợ nạp trực tiếp 100% ngay trên trình duyệt web mà không cần cài thêm phần mềm nào.'}
                    </li>
                  </ol>
                </>
              ) : (
                <>
                  <p className="font-semibold text-[#141615]">
                    {language === 'en'
                      ? `Flashing MicroPython on ${board.name} (DFU Mode):`
                      : `Nạp MicroPython cho ${board.name} (Chế độ DFU):`}
                  </p>
                  <ol className="list-decimal space-y-1.5 pl-4 text-[#4A4F4C]">
                    <li>
                      {language === 'en' ? 'Download the official firmware from ' : 'Tải firmware chính thức tại '}
                      <a
                        href={board.officialFirmwareUrl}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                      >
                        micropython.org <ExternalLink className="h-3 w-3" />
                      </a>
                      .
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Hold BOOT0, press and release NRST to enter USB DFU mode.'
                        : 'Nhấn giữ nút BOOT0, bấm rồi thả nút NRST để vào chế độ nạp USB DFU.'}
                    </li>
                    <li>
                      {language === 'en'
                        ? 'Flash with STM32CubeProgrammer or dfu-util, then click "Upload" directly here.'
                        : 'Nạp bằng STM32CubeProgrammer hoặc dfu-util, sau đó nhấn "Nạp mạch" trực tiếp tại đây.'}
                    </li>
                  </ol>
                </>
              )}
            </div>
          ) : (
            <>
              {onQuickUploadProgram && board.codeTarget === 'micropython' && (
                <div className="flex flex-wrap items-center justify-between gap-2.5 rounded-md border border-[#D8DCD6] bg-[#FAFBF9] p-3.5">
                  <div className="max-w-sm text-xs text-[#2F3331]">
                    <p className="font-semibold text-[#141615]">
                      {language === 'en'
                        ? 'Board already has MicroPython? Quick Upload (~1s)'
                        : 'Mạch đã có sẵn MicroPython? Nạp nhanh chương trình (~1 giây)'}
                    </p>
                    <p className="mt-0.5 text-[#5C615E]">
                      {language === 'en'
                        ? 'Writes main.py directly without erasing flash or reinstalling firmware.'
                        : 'Ghi trực tiếp main.py mới mà không cần cài lại Firmware hay xóa bộ nhớ.'}
                    </p>
                  </div>
                  <button
                    type="button"
                    disabled={flashing || quickUploading}
                    onClick={() => void handleQuickUpload()}
                    className="flex items-center gap-1.5 rounded-md border border-[#0F766E] bg-white px-3 py-2 text-xs font-semibold text-[#0F766E] shadow-2xs transition hover:bg-[#E6F4F1] disabled:opacity-50"
                  >
                    {quickUploading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Upload className="h-3.5 w-3.5" />}
                    <span>{language === 'en' ? 'Upload main.py' : 'Nạp nhanh main.py'}</span>
                  </button>
                </div>
              )}

              {hasLocalBundle && (
                <div className="space-y-2.5 rounded-md border border-[#99DCD2] bg-[#F1FAF8] p-3.5">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <div className="text-xs text-[#0F524C]">
                      <p className="font-semibold text-[#0F766E]">
                        {language === 'en'
                          ? `Direct Browser Flash Ready (${board.shortName})`
                          : `Nạp trực tiếp từ Website cho ${board.shortName} (Không cần tải file)`}
                      </p>
                      <p className="mt-0.5 text-[#3B6963]">
                        {language === 'en'
                          ? 'Firmware is pre-integrated on the website. Plug in USB and flash in 1 click.'
                          : 'Firmware MicroPython đã tích hợp sẵn trên web. Cắm cáp USB và nhấn nạp ngay.'}
                      </p>
                    </div>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <button
                        type="button"
                        disabled={flashing}
                        onClick={() => void handleFlash(true, false)}
                        className="flex items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 py-2 text-xs font-semibold text-white shadow-xs transition hover:bg-[#115E59] disabled:opacity-50"
                      >
                        {flashing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
                        <span>{t.flashOneClick}</span>
                      </button>
                      <button
                        type="button"
                        disabled={flashing}
                        onClick={() => void handleFlash(true, true)}
                        title={
                          language === 'en'
                            ? 'Pick USB COM port manually and flash'
                            : 'Mở bảng chọn lại cổng COM USB rồi nạp'
                        }
                        className="flex items-center gap-1 rounded-md border border-[#99DCD2] bg-white px-2.5 py-2 text-xs font-medium text-[#0F766E] transition hover:bg-[#E6F4F1] disabled:opacity-50"
                      >
                        <Usb className="h-3.5 w-3.5" />
                        <span>{language === 'en' ? 'Pick USB Port' : 'Chọn cổng USB'}</span>
                      </button>
                    </div>
                  </div>
                </div>
              )}

              <div className="space-y-2 rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-3 text-xs text-[#4A4F4C]">
                {onReconnectAndUpload && (
                  <label className="flex items-center gap-2 font-medium text-[#141615]">
                    <input
                      type="checkbox"
                      checked={autoUploadCode}
                      disabled={flashing}
                      onChange={(e) => setAutoUploadCode(e.target.checked)}
                      className="rounded border-[#C9CEC6] accent-[#0F766E]"
                    />
                    <span>
                      {language === 'en'
                        ? 'Automatically connect & upload my Blockly program right after flashing'
                        : 'Tự động kết nối & nạp luôn chương trình khối lệnh sau khi cài xong Firmware'}
                    </span>
                  </label>
                )}

                <label className="flex items-center gap-2">
                  <input
                    type="checkbox"
                    checked={eraseAll}
                    disabled={flashing}
                    onChange={(e) => setEraseAll(e.target.checked)}
                    className="rounded border-[#C9CEC6] accent-[#0F766E]"
                  />
                  <span>{t.eraseAllLabel}</span>
                </label>

                <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                  <span>
                    {language === 'en' ? 'USB Flash Speed:' : 'Tốc độ nạp USB:'}
                  </span>
                  <select
                    value={baudrate}
                    disabled={flashing}
                    onChange={(e) => setBaudrate(Number(e.target.value) as 460800 | 115200)}
                    className="rounded border border-[#D8DCD6] bg-white px-2 py-1 font-mono text-[11px] text-[#141615] focus:border-[#0F766E] focus:outline-none"
                  >
                    <option value={460800}>
                      {language === 'en' ? '460800 baud (Fast ~15s)' : '460800 baud (Nhanh ~15s)'}
                    </option>
                    <option value={115200}>
                      {language === 'en'
                        ? '115200 baud (Safe mode for CP2102 / CH340)'
                        : '115200 baud (Ổn định cao cho CP2102 / CH340)'}
                    </option>
                  </select>
                </div>
              </div>

              <details className="rounded-md border border-[#E2E5E0] bg-white px-3.5 py-2.5 text-xs text-[#4A4F4C]">
                <summary className="cursor-pointer font-medium text-[#2F3331] select-none">
                  {hasLocalBundle
                    ? language === 'en'
                      ? 'Advanced: Or select a custom .bin firmware file from your PC'
                      : 'Tùy chọn nâng cao: Chọn file .bin tùy chỉnh từ máy tính'
                    : t.pickFileLabel}
                </summary>
                <div className="mt-2.5 space-y-2">
                  <p className="text-[11px] text-[#5C615E]">
                    {t.guideStep1Prefix} {board.shortName} {t.guideStep1At}{' '}
                    <a
                      href={board.officialFirmwareUrl}
                      target="_blank"
                      rel="noreferrer"
                      className="inline-flex items-center gap-0.5 font-semibold text-[#0F766E] underline"
                    >
                      micropython.org <ExternalLink className="h-3 w-3" />
                    </a>
                    . {t.guideStep3Prefix} <strong>BOOT</strong> {t.guideStep3Suffix}
                  </p>
                  <label className="flex cursor-pointer items-center justify-between rounded-md border border-dashed border-[#C9CEC6] bg-[#FAFBF9] px-3 py-2.5 text-xs text-[#4A4F4C] transition hover:border-[#0F766E] hover:bg-white">
                    <span className="flex items-center gap-2 truncate">
                      <FileUp className="h-4 w-4 shrink-0 text-[#0F766E]" />
                      <span className="truncate font-mono">
                        {selectedFile
                          ? `${selectedFile.name} (${(selectedFile.size / 1024).toFixed(0)} KB)`
                          : t.pickFilePlaceholder}
                      </span>
                    </span>
                    <input
                      type="file"
                      accept=".bin"
                      disabled={flashing}
                      className="hidden"
                      onChange={(e) => setSelectedFile(e.target.files?.[0] ?? null)}
                    />
                  </label>
                </div>
              </details>

              {(flashing || progress > 0) && (
                <div className="space-y-1.5">
                  <div className="flex items-center justify-between font-mono text-xs text-[#141615]">
                    <span>{t.progressLabel}</span>
                    <span>{progress}%</span>
                  </div>
                  <div className="h-2 w-full overflow-hidden rounded-full bg-[#E8EBE6]">
                    <div
                      className="h-full rounded-full bg-[#0F766E] transition-all duration-200"
                      style={{ width: `${progress}%` }}
                    />
                  </div>
                </div>
              )}

              {confirmBoot && <div className="space-y-2 rounded border p-3 text-sm">
                <p>{language === 'en' ? 'USB is open. Hold BOOT, press and release EN (RESET), then release BOOT.' : 'Cổng USB đang mở. Giữ BOOT, nhấn rồi thả EN (RESET), sau đó thả BOOT.'}</p>
                <button type="button" className="rounded bg-teal-700 px-3 py-1.5 text-white" onClick={confirmBoot.ready}>{language === 'en' ? 'Connect to bootloader' : 'Kết nối bootloader'}</button>
                <button type="button" className="ml-2 px-2" onClick={confirmBoot.cancel}>{language === 'en' ? 'Cancel' : 'Hủy'}</button>
              </div>}
              {error && (
                <div className="space-y-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
                  <div className="flex items-start gap-2">
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
                    <span className="leading-relaxed">{bootSyncFailed
                      ? (language === 'en' ? 'USB opened but the bootloader did not reply. Use manual boot mode below.' : 'Đã mở được cổng USB nhưng bootloader chưa trả lời. Chọn chế độ BOOT thủ công bên dưới.')
                      : error}</span>
                  </div>
                  <div className="flex flex-wrap items-center gap-2 pl-6">
                    <button
                      type="button"
                      disabled={flashing || (!selectedFile && !hasLocalBundle)}
                      onClick={() => {
                        setBaudrate(115200);
                        void handleFlash(!selectedFile && hasLocalBundle, !bootSyncFailed, 115200, bootSyncFailed);
                      }}
                      className="inline-flex items-center gap-1.5 rounded bg-[#DC2626] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#B91C1C] disabled:opacity-50"
                    >
                      <RefreshCw className="h-3.5 w-3.5" />
                      <span>
                        {bootSyncFailed ? (language === 'en' ? 'Manual BOOT mode' : 'Vào BOOT thủ công') : language === 'en'
                          ? 'Reselect USB Port & Flash (Safe 115200)'
                          : 'Chọn lại cổng USB & Nạp (Chế độ ổn định 115200)'}
                      </span>
                    </button>
                  </div>
                </div>
              )}

              {done && (
                <div className="flex flex-wrap items-center justify-between gap-2 rounded-md border border-[#B7DFC5] bg-[#F1FAF4] p-3 text-xs text-[#156A36]">
                  <div className="flex items-start gap-2">
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
                    <span>{t.doneMessage}</span>
                  </div>
                  {onReconnectAndUpload && (
                    <button
                      type="button"
                      onClick={() => void onReconnectAndUpload()}
                      className="rounded-md bg-[#15803D] px-3 py-1.5 text-xs font-semibold text-white hover:bg-[#166534]"
                    >
                      {language === 'en' ? 'Connect & Upload Code Now' : 'Kết nối & Nạp code ngay'}
                    </button>
                  )}
                </div>
              )}

              {logs.length > 0 && (
                <div className="max-h-36 overflow-y-auto rounded-md bg-[#111312] p-2.5 font-mono text-[11px] leading-relaxed text-[#D8DDD9]">
                  {logs.map((line, idx) => (
                    <div key={idx}>{line}</div>
                  ))}
                </div>
              )}
            </>
          )}
        </div>

        <div className="flex items-center justify-end gap-2 border-t border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3">
          <button
            type="button"
            onClick={onClose}
            disabled={flashing}
            className="rounded-md border border-[#D8DCD6] bg-white px-3 py-1.5 text-xs font-medium text-[#141615] hover:bg-[#F5F6F4] disabled:opacity-40"
          >
            {t.close}
          </button>
          {board.flashMethod === 'esptool' && (
            <button
              type="button"
              disabled={flashing || (!selectedFile && !hasLocalBundle)}
              onClick={() => void handleFlash(!selectedFile && hasLocalBundle, false)}
              className="flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-1.5 text-xs font-semibold text-white hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-45"
            >
              {flashing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Zap className="h-3.5 w-3.5" />}
              <span>
                {flashing
                  ? t.flashing
                  : !selectedFile && hasLocalBundle
                    ? t.flashOneClick
                    : t.startFlash}
              </span>
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
