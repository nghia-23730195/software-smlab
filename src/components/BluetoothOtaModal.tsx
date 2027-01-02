import {
  AlertCircle,
  Bluetooth,
  CheckCircle2,
  Loader2,
  Plug,
  Sparkles,
  Unplug,
  X,
} from 'lucide-react';
import { useState } from 'react';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import { isWebBluetoothSupported } from '../serial/webBluetoothClient';

interface BluetoothOtaModalProps {
  language: Language;
  board: BoardConfig;
  isBleConnected: boolean;
  connectedDeviceName: string;
  isUsbConnected: boolean;
  onConnectBle: (options: { namePrefix?: string; acceptAllDevices?: boolean }) => Promise<void>;
  onDisconnectBle: () => Promise<void>;
  onConnectUsb: () => Promise<void>;
  onProvisionUsbBle: (deviceName: string) => Promise<string>;
  onClose: () => void;
}

const BLE_NAME_KEY = 'software-smlab:ble-name';

export function BluetoothOtaModal({
  language,
  board,
  isBleConnected,
  connectedDeviceName,
  isUsbConnected,
  onConnectBle,
  onDisconnectBle,
  onConnectUsb,
  onProvisionUsbBle,
  onClose,
}: BluetoothOtaModalProps) {
  const isEn = language === 'en';
  const bleSupported = isWebBluetoothSupported();

  const [tab, setTab] = useState<'connect' | 'setup'>('connect');
  const [deviceName, setDeviceName] = useState<string>(() => {
    try {
      return localStorage.getItem(BLE_NAME_KEY) || 'SMLAB-ESP32';
    } catch {
      return 'SMLAB-ESP32';
    }
  });
  const [acceptAll, setAcceptAll] = useState<boolean>(false);
  const [busy, setBusy] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [info, setInfo] = useState<string | null>(null);

  const handleConnectClick = async () => {
    setError(null);
    setInfo(null);

    if (isBleConnected) {
      setBusy(true);
      try {
        await onDisconnectBle();
        setInfo(isEn ? 'Bluetooth disconnected.' : 'Đã ngắt kết nối Bluetooth.');
      } finally {
        setBusy(false);
      }
      return;
    }

    setBusy(true);
    try {
      await onConnectBle({
        namePrefix: deviceName.trim() || undefined,
        acceptAllDevices: acceptAll,
      });
      setInfo(
        isEn
          ? 'Connected over Bluetooth BLE! Close this window and click "Run RAM" or "Upload" directly.'
          : 'Đã kết nối Bluetooth thành công! Hãy đóng cửa sổ này và bấm "Chạy thử" hoặc "Nạp mạch" ngay trên thanh công cụ.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      // User cancelled browser Bluetooth chooser
      if (msg.toLowerCase().includes('cancelled') || msg.toLowerCase().includes('canceled')) {
        return;
      }
      setError(msg);
    } finally {
      setBusy(false);
    }
  };

  const handleProvisionSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    setInfo(null);
    setBusy(true);
    try {
      if (!isUsbConnected) {
        await onConnectUsb();
      }
      const savedName = await onProvisionUsbBle(deviceName);
      setDeviceName(savedName);
      try {
        localStorage.setItem(BLE_NAME_KEY, savedName);
      } catch {
        // ignore
      }
      setInfo(
        isEn
          ? `Bluetooth "${savedName}" is now saved to boot.py and broadcasting! Unplug USB anytime, switch to tab 1, and pair over Bluetooth.`
          : `Mạch ESP32 đã kích hoạt & phát sóng Bluetooth tên "${savedName}" (tự chạy mỗi khi cấp nguồn pin/USB)! Bạn có thể rút cáp USB, sang Tab 1 và nhấn Ghép nối Bluetooth ngay.`,
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('no port selected')) {
        setError(msg);
      }
    } finally {
      setBusy(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/45 p-4"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget && !busy) onClose();
      }}
    >
      <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-lg border border-[#D8DCD6] bg-white shadow-xl">
        {/* Header */}
        <div className="flex items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 py-3.5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#BFDBFE] bg-[#EFF6FF] text-[#1D4ED8]">
              <Bluetooth className="h-4 w-4" />
            </div>
            <div>
              <h3 className="text-sm font-semibold text-[#141615]">
                {isEn
                  ? 'Bluetooth BLE Code Upload & Serial Monitor'
                  : 'Nạp Code & Xem Serial Không Dây Qua Bluetooth'}
              </h3>
              <p className="font-mono text-[11px] text-[#5C615E]">
                {board.name} · BLE NUS (Web Bluetooth)
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            disabled={busy}
            className="rounded p-1 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615] disabled:opacity-40"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        {/* Tabs */}
        <div className="grid grid-cols-2 border-b border-[#E2E5E0] bg-[#FAFBF9] px-5 pt-2 text-xs font-medium">
          <button
            type="button"
            onClick={() => {
              setTab('connect');
              setError(null);
            }}
            className={`border-b-2 pb-2 text-center transition ${
              tab === 'connect'
                ? 'border-[#0F766E] font-semibold text-[#141615]'
                : 'border-transparent text-[#5C615E] hover:text-[#141615]'
            }`}
          >
            {isEn ? '1. Pair & Upload (BLE)' : '1. Kết nối Bluetooth'}
          </button>
          <button
            type="button"
            onClick={() => {
              setTab('setup');
              setError(null);
            }}
            className={`border-b-2 pb-2 text-center transition ${
              tab === 'setup'
                ? 'border-[#0F766E] font-semibold text-[#141615]'
                : 'border-transparent text-[#5C615E] hover:text-[#141615]'
            }`}
          >
            {isEn ? '2. Enable BLE on ESP32 (1x)' : '2. Bật Bluetooth cho mạch (1 lần)'}
          </button>
        </div>

        {/* Body */}
        <div className="space-y-4 overflow-y-auto p-5 text-xs">
          {!bleSupported && (
            <div className="flex items-start gap-2 rounded-md border border-[#F59E0B] bg-[#FFFBEB] p-3 text-[#92400E]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#D97706]" />
              <span>
                {isEn
                  ? 'Web Bluetooth is not supported in this browser. Please open this website in Google Chrome or Microsoft Edge on Windows, macOS, Android, or Chromebook.'
                  : 'Trình duyệt hiện tại chưa hỗ trợ Web Bluetooth. Vui lòng mở website bằng Google Chrome hoặc Microsoft Edge và bật Bluetooth trên máy tính / điện thoại Android.'}
              </span>
            </div>
          )}

          {tab === 'connect' ? (
            <div className="space-y-3.5">
              <div className="rounded-md border border-[#BFDBFE] bg-[#F8FAFC] p-3.5 leading-relaxed text-[#334155]">
                <p className="flex items-center gap-1.5 font-semibold text-[#1E3A8A]">
                  <Sparkles className="h-3.5 w-3.5 text-[#2563EB]" />
                  <span>
                    {isEn
                      ? 'Zero Router, Zero IP, Keeps Your Laptop Wi-Fi Online!'
                      : 'Nạp trực tiếp không cần IP / Router — Giữ nguyên Wi-Fi Internet!'}
                  </span>
                </p>
                <p className="mt-1 text-[11.5px] text-[#475569]">
                  {isEn
                    ? 'Once enabled on your ESP32 (Tab 2, once via USB), power your robot/circuit from any 5V battery or powerbank and upload Blockly code straight over Bluetooth.'
                    : 'Chỉ cần bật Bluetooth cho ESP32 ở Tab 2 (1 lần đầu qua cáp USB). Từ đó bạn có thể cấp nguồn pin cho xe robot / mô hình, ghép nối Bluetooth và bấm "Nạp mạch" không dây ngay trên website.'}
                </p>
              </div>

              <label className="flex items-center gap-2 text-[#4A4F4C]">
                <input
                  type="checkbox"
                  checked={acceptAll}
                  disabled={busy || isBleConnected}
                  onChange={(e) => setAcceptAll(e.target.checked)}
                  className="rounded border-[#C9CEC6] accent-[#0F766E]"
                />
                <span>
                  {isEn
                    ? 'Show all nearby Bluetooth devices (if you renamed your ESP32)'
                    : 'Hiển thị tất cả thiết bị Bluetooth xung quanh (nếu mạch đặt tên khác)'}
                </span>
              </label>

              <div className="flex flex-wrap items-center justify-between gap-2 pt-1">
                <button
                  type="button"
                  onClick={() => setTab('setup')}
                  className="text-xs font-medium text-[#0F766E] underline"
                >
                  {isEn ? 'First time? Enable BLE via USB →' : 'Mạch mới chưa bật Bluetooth? Bấm vào đây →'}
                </button>

                <button
                  type="button"
                  disabled={busy || !bleSupported}
                  onClick={() => void handleConnectClick()}
                  className={`flex items-center gap-1.5 rounded-md px-4 py-2 text-xs font-semibold text-white transition disabled:opacity-45 ${
                    isBleConnected
                      ? 'bg-[#B91C1C] hover:bg-[#991B1B]'
                      : 'bg-[#0F766E] hover:bg-[#115E59]'
                  }`}
                >
                  {busy ? (
                    <Loader2 className="h-3.5 w-3.5 animate-spin" />
                  ) : isBleConnected ? (
                    <Unplug className="h-3.5 w-3.5" />
                  ) : (
                    <Bluetooth className="h-3.5 w-3.5" />
                  )}
                  <span>
                    {isBleConnected
                      ? isEn
                        ? `Disconnect (${connectedDeviceName})`
                        : `Ngắt Bluetooth (${connectedDeviceName})`
                      : isEn
                        ? 'Pair & Connect Bluetooth'
                        : 'Ghép nối Bluetooth ngay'}
                  </span>
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleProvisionSubmit} className="space-y-3.5">
              <div className="rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-3 leading-relaxed text-[#4A4F4C]">
                {isEn
                  ? 'Plug your ESP32 into USB once and click the button below. The website installs a lightweight BLE NUS REPL daemon (_ble_repl.py) into boot.py without erasing existing Wi-Fi settings.'
                  : 'Cắm cáp USB vào ESP32 1 lần đầu rồi nhấn nút bên dưới. Website sẽ cài dịch vụ nạp Bluetooth (_ble_repl.py) tự khởi động trong boot.py mà vẫn giữ nguyên cấu hình Wi-Fi OTA (nếu có).'}
              </div>

              <div className="space-y-1">
                <label className="block font-medium text-[#141615]">
                  {isEn
                    ? 'ESP32 Bluetooth Broadcast Name (max 22 ASCII chars)'
                    : 'Tên Bluetooth phát ra của mạch ESP32 (tối đa 22 ký tự không dấu)'}
                </label>
                <input
                  type="text"
                  required
                  maxLength={22}
                  value={deviceName}
                  disabled={busy}
                  onChange={(e) => setDeviceName(e.target.value)}
                  placeholder="SMLAB-ESP32"
                  className="w-full rounded-md border border-[#D8DCD6] bg-white px-2.5 py-1.5 font-mono text-xs text-[#141615] focus:border-[#0F766E] focus:outline-none"
                />
              </div>

              <div className="flex items-center justify-end pt-1">
                <button
                  type="submit"
                  disabled={busy}
                  className="flex items-center gap-1.5 rounded-md bg-[#0F766E] px-4 py-2 text-xs font-semibold text-white transition hover:bg-[#115E59] disabled:opacity-45"
                >
                  {busy ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Plug className="h-3.5 w-3.5" />}
                  <span>
                    {isUsbConnected
                      ? isEn
                        ? 'Activate Bluetooth on ESP32 Now'
                        : 'Kích hoạt Bluetooth vào ESP32 ngay'
                      : isEn
                        ? 'Connect USB & Activate Bluetooth'
                        : 'Kết nối USB & Kích hoạt Bluetooth'}
                  </span>
                </button>
              </div>
            </form>
          )}

          {error && (
            <div className="flex items-start gap-2 rounded-md border border-[#FECACA] bg-[#FEF2F2] p-3 text-xs text-[#991B1B]">
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-[#DC2626]" />
              <span className="leading-relaxed">{error}</span>
            </div>
          )}

          {info && (
            <div className="flex items-start gap-2 rounded-md border border-[#B7DFC5] bg-[#F1FAF4] p-3 text-xs text-[#156A36]">
              <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-[#15803D]" />
              <span className="leading-relaxed">{info}</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
