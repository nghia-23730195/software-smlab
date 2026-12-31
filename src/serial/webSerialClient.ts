export type ConnectionStatus = 'disconnected' | 'connecting' | 'connected' | 'busy';
export type ConnectionMode = 'usb' | 'wifi';

export type DataListener = (chunk: string) => void;
export type StatusListener = (status: ConnectionStatus, detail?: string) => void;

const ESPRESSIF_USB_VID = 0x303a; // Native USB-Serial/JTAG & USB-OTG on ESP32-S2/S3/C3/C6
const KNOWN_MCU_VIDS = new Set([0x303a, 0x10c4, 0x1a86, 0x0403, 0x2341, 0x2e8a]);

export interface ReplTransport {
  readonly mode: ConnectionMode;
  getStatus(): ConnectionStatus;
  isConnected(): boolean;
  setStatus(status: ConnectionStatus, detail?: string): void;
  onData(listener: DataListener): () => void;
  writeBytes(data: Uint8Array): Promise<void>;
  writeText(text: string): Promise<void>;
  pulseHardwareReset?(): Promise<void>;
  disconnect(): Promise<void>;
}

export function isWebSerialSupported(): boolean {
  return typeof navigator !== 'undefined' && 'serial' in navigator;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export function isPortOpenError(err: unknown): boolean {
  const name = err instanceof Error ? err.name.toLowerCase() : '';
  const msg = (err instanceof Error ? err.message : String(err)).toLowerCase();
  return (
    msg.includes('failed to open serial port') ||
    msg.includes('already open') ||
    msg.includes('open') && msg.includes('serialport') ||
    name === 'networkerror' && msg.includes('serial') ||
    name === 'invalidstateerror' && msg.includes('serial')
  );
}

export function formatSerialOpenError(err: unknown, lang: 'vi' | 'en' = 'vi'): string {
  const raw = err instanceof Error ? err.message : String(err);
  if (!isPortOpenError(err)) {
    return raw;
  }
  if (lang === 'en') {
    return (
      'Unable to open the USB COM port on Windows because it is currently locked by another app or driver. ' +
      'Please: (1) Close any open Serial Monitor in VS Code / PlatformIO / Arduino IDE / Thonny or other browser tabs, ' +
      '(2) Unplug and replug the ESP32 USB cable, then click "Reselect USB Port & Flash".'
    );
  }
  return (
    'Không thể mở cổng COM trên Windows do cổng đang bị ứng dụng khác chiếm giữ! ' +
    'Cách xử lý ngay: (1) Đóng Serial Monitor đang mở trong VS Code / PlatformIO / Arduino IDE / Thonny hoặc tab trình duyệt khác; ' +
    '(2) Rút cáp USB ESP32 ra cắm lại, rồi nhấn nút "Chọn lại cổng USB & Nạp".'
  );
}

/**
 * Waits for WebSerial streams to unlock, closes the underlying OS handle,
 * and pauses briefly so Windows VCP drivers (CP210x silabser.sys / CH340 ch341ser.sys)
 * finish releasing the Win32 COM port handle before reopening.
 */
export async function forceCloseSerialPort(
  port: SerialPort | null | undefined,
  settleMs = 380,
): Promise<void> {
  if (!port) return;

  const unlockDeadline = Date.now() + 1200;
  while ((port.readable?.locked || port.writable?.locked) && Date.now() < unlockDeadline) {
    await sleep(20);
  }

  for (let attempt = 0; attempt < 3; attempt += 1) {
    if (port.readable === null && port.writable === null) {
      break;
    }
    try {
      await port.close();
      break;
    } catch {
      await sleep(120);
    }
  }

  if (settleMs > 0) {
    await sleep(settleMs);
  }
}

export class WebSerialClient implements ReplTransport {
  readonly mode = 'usb' as const;
  private port: SerialPort | null = null;
  private lastSelectedPort: SerialPort | null = null;
  private reader: ReadableStreamDefaultReader<Uint8Array> | null = null;
  private writer: WritableStreamDefaultWriter<Uint8Array> | null = null;
  private readLoopPromise: Promise<void> | null = null;
  private disconnectPromise: Promise<void> | null = null;
  private keepReading = false;
  private status: ConnectionStatus = 'disconnected';
  private dataListeners = new Set<DataListener>();
  private statusListeners = new Set<StatusListener>();
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private hotplugBound = false;
  private autoConnectEnabled = true;

  constructor() {
    this.bindHotplugEvents();
  }

  private bindHotplugEvents(): void {
    if (this.hotplugBound || !isWebSerialSupported()) return;
    this.hotplugBound = true;

    navigator.serial.addEventListener('connect', (event) => {
      if (!this.autoConnectEnabled || this.isConnected() || this.status === 'connecting') return;
      const port = (event.target as SerialPort | null) ?? null;
      if (port) {
        void this.openAuthorizedPort(port, 115200).catch(() => {});
      }
    });

    navigator.serial.addEventListener('disconnect', (event) => {
      const lostPort = (event.target as SerialPort | null) ?? null;
      if (lostPort && this.port === lostPort) {
        this.emitData('\r\n[Đã rút cáp USB — chờ cắm lại để tự kết nối]\r\n');
        void this.disconnect(0);
      }
    });
  }

  setAutoConnectEnabled(enabled: boolean): void {
    this.autoConnectEnabled = enabled;
  }

  private pickPreferredPort(ports: SerialPort[]): SerialPort | null {
    if (ports.length === 0) return null;
    return (
      ports.find((p) => {
        const vid = p.getInfo().usbVendorId;
        return vid !== undefined && KNOWN_MCU_VIDS.has(vid);
      }) ?? ports[0]
    );
  }

  /**
   * Proactively connects to a previously authorized USB microcontroller port
   * without requiring a manual file-picker dialog.
   */
  async tryAutoConnect(baudRate = 115200): Promise<boolean> {
    if (!this.autoConnectEnabled || !isWebSerialSupported() || this.isConnected() || this.status === 'connecting') {
      return false;
    }
    try {
      const ports = await navigator.serial.getPorts();
      const preferred = this.pickPreferredPort(ports);
      if (!preferred) return false;
      await this.openAuthorizedPort(preferred, baudRate);
      return true;
    } catch {
      return false;
    }
  }

  getStatus(): ConnectionStatus {
    return this.status;
  }

  getLastPort(): SerialPort | null {
    return this.lastSelectedPort;
  }

  setLastPort(port: SerialPort | null): void {
    this.lastSelectedPort = port;
  }

  isConnected(): boolean {
    return this.status === 'connected' || this.status === 'busy';
  }

  onData(listener: DataListener): () => void {
    this.dataListeners.add(listener);
    return () => {
      this.dataListeners.delete(listener);
    };
  }

  onStatusChange(listener: StatusListener): () => void {
    this.statusListeners.add(listener);
    return () => {
      this.statusListeners.delete(listener);
    };
  }

  setStatus(status: ConnectionStatus, detail?: string): void {
    this.status = status;
    this.statusListeners.forEach((fn) => fn(status, detail));
  }

  private emitData(text: string): void {
    this.dataListeners.forEach((fn) => fn(text));
  }

  private isNativeUsbPort(port: SerialPort): boolean {
    return port.getInfo().usbVendorId === ESPRESSIF_USB_VID;
  }

  async releaseResetLines(port: SerialPort): Promise<void> {
    const isNative = this.isNativeUsbPort(port);
    // Native USB-JTAG/CDC needs DTR=true to stream serial output;
    // UART bridges (CP2102/CH340) need DTR=false, RTS=false so EN=HIGH & IO0=HIGH.
    await port
      .setSignals({
        dataTerminalReady: isNative,
        requestToSend: false,
      })
      .catch(() => {});
  }

  async pulseHardwareReset(): Promise<void> {
    if (!this.port) return;
    const isNative = this.isNativeUsbPort(this.port);
    if (isNative) return;
    // Pulse EN=LOW via RTS=true while keeping IO0=HIGH (DTR=false)
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: true }).catch(() => {});
    await sleep(100);
    await this.port.setSignals({ dataTerminalReady: false, requestToSend: false }).catch(() => {});
    await sleep(420);
  }

  async openAuthorizedPort(port: SerialPort, baudRate = 115200): Promise<void> {
    if (this.disconnectPromise) {
      await this.disconnectPromise;
    }
    if (this.port) {
      await this.disconnect();
    }
    if (port.readable !== null || port.writable !== null) {
      await forceCloseSerialPort(port, 350);
    }

    this.setStatus('connecting', 'Đang mở cổng USB...');
    try {
      const retryDelays = [400, 850];
      for (let attempt = 0; ; attempt += 1) {
        try {
          await port.open({ baudRate, bufferSize: 65536 });
          break;
        } catch (openErr) {
          if (attempt < retryDelays.length && isPortOpenError(openErr)) {
            await forceCloseSerialPort(port, retryDelays[attempt]);
            continue;
          }
          if (isPortOpenError(openErr)) {
            throw new Error(formatSerialOpenError(openErr));
          }
          throw openErr;
        }
      }

      this.port = port;
      this.lastSelectedPort = port;

      await this.releaseResetLines(port);
      this.keepReading = true;

      if (port.writable) {
        this.writer = port.writable.getWriter();
      }
      if (port.readable) {
        this.reader = port.readable.getReader();
        const loop = this.readLoop().finally(() => {
          if (this.readLoopPromise === loop) {
            this.readLoopPromise = null;
          }
        });
        this.readLoopPromise = loop;
      }

      const info = port.getInfo();
      const label =
        info.usbVendorId !== undefined
          ? `USB (${info.usbVendorId.toString(16).toUpperCase()}:${(info.usbProductId ?? 0).toString(16).toUpperCase()})`
          : 'Cổng Serial đã kết nối';
      this.setStatus('connected', label);

      await sleep(120);
      await this.writeBytes(new Uint8Array([0x0d, 0x03])).catch(() => {});
    } catch (err) {
      this.port = null;
      this.setStatus('disconnected');
      throw err;
    }
  }

  async connect(baudRate = 115200, reuseLastPort = false): Promise<void> {
    if (!isWebSerialSupported()) {
      throw new Error('Trình duyệt không hỗ trợ Web Serial API. Vui lòng dùng Google Chrome hoặc Microsoft Edge.');
    }

    this.autoConnectEnabled = true;
    const port =
      reuseLastPort && this.lastSelectedPort
        ? this.lastSelectedPort
        : await navigator.serial.requestPort();
    await this.openAuthorizedPort(port, baudRate);
  }

  /**
   * Ensures an active USB WebSerial connection in a single click so the user
   * can press "Upload" or "Run RAM" directly on the website without manually
   * clicking "Connect USB" first.
   */
  async ensureConnected(baudRate = 115200): Promise<void> {
    if (this.isConnected()) return;
    if (!isWebSerialSupported()) {
      throw new Error('Trình duyệt không hỗ trợ Web Serial API. Vui lòng dùng Google Chrome hoặc Microsoft Edge.');
    }

    this.autoConnectEnabled = true;

    if (this.lastSelectedPort) {
      try {
        await this.openAuthorizedPort(this.lastSelectedPort, baudRate);
        return;
      } catch {
        this.lastSelectedPort = null;
      }
    }

    const authorizedPorts = await navigator.serial.getPorts().catch(() => [] as SerialPort[]);
    const preferred = this.pickPreferredPort(authorizedPorts);
    if (preferred) {
      try {
        await this.openAuthorizedPort(preferred, baudRate);
        return;
      } catch {
        // Fall through to interactive port picker if cached port cannot open
      }
    }

    const pickedPort = await navigator.serial.requestPort();
    await this.openAuthorizedPort(pickedPort, baudRate);
  }

  private async readLoop(): Promise<void> {
    const activeReader = this.reader;
    if (!activeReader) return;
    try {
      while (this.keepReading) {
        const { value, done } = await activeReader.read();
        if (done) break;
        if (value) {
          const text = this.decoder.decode(value, { stream: true });
          if (text) this.emitData(text);
        }
      }
    } catch (err) {
      if (this.keepReading) {
        const msg = err instanceof Error ? err.message : String(err);
        this.emitData(`\r\n[Mất kết nối USB: ${msg}]\r\n`);
        void this.disconnect(0);
      }
    } finally {
      try {
        activeReader.releaseLock();
      } catch {
        // lock already released
      }
      if (this.reader === activeReader) {
        this.reader = null;
      }
    }
  }

  async writeBytes(data: Uint8Array): Promise<void> {
    if (!this.writer) {
      throw new Error('Chưa kết nối với mạch qua cổng USB.');
    }
    await this.writer.write(data);
  }

  async writeText(text: string): Promise<void> {
    await this.writeBytes(this.encoder.encode(text));
  }

  async disconnect(settleMs = 380): Promise<void> {
    if (this.disconnectPromise) {
      return this.disconnectPromise;
    }

    const run = (async () => {
      this.keepReading = false;
      const activeReader = this.reader;
      const activeLoop = this.readLoopPromise;
      const activeWriter = this.writer;
      const portToClose = this.port;

      this.writer = null;
      if (activeWriter) {
        try {
          activeWriter.releaseLock();
        } catch {
          // ignore
        }
      }

      if (activeReader) {
        try {
          await activeReader.cancel().catch(() => {});
        } catch {
          // ignore
        }
      }

      if (activeLoop) {
        await Promise.race([activeLoop, sleep(1200)]);
      }

      if (this.reader) {
        try {
          this.reader.releaseLock();
        } catch {
          // ignore
        }
        this.reader = null;
      }

      this.port = null;
      if (portToClose) {
        await forceCloseSerialPort(portToClose, settleMs);
      }

      this.setStatus('disconnected');
    })().finally(() => {
      this.disconnectPromise = null;
    });

    this.disconnectPromise = run;
    return run;
  }
}
