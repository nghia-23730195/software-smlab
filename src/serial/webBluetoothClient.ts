import type {
  ConnectionStatus,
  DataListener,
  ReplTransport,
  StatusListener,
} from './webSerialClient';

// Standard Nordic UART Service (NUS) 128-bit UUIDs used for BLE Serial / MicroPython REPL
export const NUS_SERVICE_UUID = '6e400001-b5a3-f393-e0a9-e50e24dcca9e';
export const NUS_RX_CHAR_UUID = '6e400002-b5a3-f393-e0a9-e50e24dcca9e'; // Central -> ESP32 (Write)
export const NUS_TX_CHAR_UUID = '6e400003-b5a3-f393-e0a9-e50e24dcca9e'; // ESP32 -> Central (Notify)

// Safe 20-byte default BLE ATT payload that works across all Windows/macOS/Android BLE stacks without MTU failures
const BLE_PACKET_SIZE = 20;
const BLE_PACKET_PACE_MS = 12;

interface BleCharacteristicProperties {
  readonly write?: boolean;
  readonly writeWithoutResponse?: boolean;
  readonly notify?: boolean;
}

interface BleCharacteristic extends EventTarget {
  readonly properties?: BleCharacteristicProperties;
  readonly value?: DataView | null;
  startNotifications(): Promise<BleCharacteristic>;
  stopNotifications(): Promise<BleCharacteristic>;
  writeValueWithoutResponse?(value: BufferSource): Promise<void>;
  writeValueWithResponse?(value: BufferSource): Promise<void>;
  writeValue(value: BufferSource): Promise<void>;
}

interface BlePrimaryService {
  getCharacteristic(uuid: string): Promise<BleCharacteristic>;
}

interface BleGattServer {
  readonly connected: boolean;
  connect(): Promise<BleGattServer>;
  disconnect(): void;
  getPrimaryService(uuid: string): Promise<BlePrimaryService>;
}

export interface BleDevice extends EventTarget {
  readonly id: string;
  readonly name?: string;
  readonly gatt?: BleGattServer;
}

interface WebBluetoothNavigator {
  requestDevice(options: {
    filters?: Array<{ services?: string[]; namePrefix?: string; name?: string }>;
    optionalServices?: string[];
    acceptAllDevices?: boolean;
  }): Promise<BleDevice>;
}

function getBluetoothApi(): WebBluetoothNavigator | null {
  if (typeof navigator === 'undefined') return null;
  const nav = navigator as unknown as { bluetooth?: WebBluetoothNavigator };
  return nav.bluetooth ?? null;
}

export function isWebBluetoothSupported(): boolean {
  return getBluetoothApi() !== null;
}

function sleep(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms));
}

export interface WebBluetoothConnectOptions {
  namePrefix?: string;
  acceptAllDevices?: boolean;
}

export class WebBluetoothClient implements ReplTransport {
  readonly mode = 'ble' as const;
  private device: BleDevice | null = null;
  private server: BleGattServer | null = null;
  private rxChar: BleCharacteristic | null = null;
  private txChar: BleCharacteristic | null = null;
  private status: ConnectionStatus = 'disconnected';
  private deviceLabel = '';
  private dataListeners = new Set<DataListener>();
  private statusListeners = new Set<StatusListener>();
  private decoder = new TextDecoder();
  private encoder = new TextEncoder();
  private writeQueue: Promise<void> = Promise.resolve();
  private boundOnNotify: ((event: Event) => void) | null = null;
  private boundOnDisconnect: (() => void) | null = null;

  getStatus(): ConnectionStatus {
    return this.status;
  }

  getDeviceLabel(): string {
    return this.deviceLabel;
  }

  isConnected(): boolean {
    return (
      (this.status === 'connected' || this.status === 'busy') &&
      this.server !== null &&
      this.server.connected &&
      this.rxChar !== null
    );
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

  async connect(options: WebBluetoothConnectOptions = {}): Promise<void> {
    const bluetooth = getBluetoothApi();
    if (!bluetooth) {
      throw new Error(
        'Trình duyệt không hỗ trợ Web Bluetooth API. Vui lòng mở bằng Google Chrome hoặc Microsoft Edge và bật Bluetooth trên máy tính.',
      );
    }

    if (this.device) {
      await this.disconnect();
    }

    this.setStatus('connecting', 'Đang tìm ESP32 Bluetooth...');

    try {
      const customPrefix = options.namePrefix?.trim();
      const requestOpts = options.acceptAllDevices
        ? {
            acceptAllDevices: true,
            optionalServices: [NUS_SERVICE_UUID],
          }
        : {
            filters: [
              { services: [NUS_SERVICE_UUID] },
              ...(customPrefix ? [{ namePrefix: customPrefix }] : []),
              { namePrefix: 'SMLAB' },
              { namePrefix: 'ESP32' },
              { namePrefix: 'mpy' },
            ],
            optionalServices: [NUS_SERVICE_UUID],
          };

      const device = await bluetooth.requestDevice(requestOpts);
      await this.connectToDevice(device);
    } catch (err) {
      this.setStatus('disconnected');
      throw err;
    }
  }

  async connectToDevice(device: BleDevice): Promise<void> {
    if (!device.gatt) {
      throw new Error('Thiết bị Bluetooth được chọn không hỗ trợ kết nối BLE GATT.');
    }

    this.device = device;
    const label = device.name?.trim() || 'ESP32-BLE';
    this.setStatus('connecting', `BLE ${label}...`);

    this.boundOnDisconnect = () => {
      const wasActive = this.status !== 'disconnected';
      this.rxChar = null;
      this.txChar = null;
      this.server = null;
      if (wasActive) {
        this.emitData('\r\n[Đã ngắt kết nối Bluetooth BLE]\r\n');
        this.setStatus('disconnected');
      }
    };
    device.addEventListener('gattserverdisconnected', this.boundOnDisconnect);

    let server: BleGattServer | null = null;
    for (let attempt = 0; attempt < 2; attempt += 1) {
      try {
        server = await device.gatt.connect();
        break;
      } catch (err) {
        if (attempt === 1) throw err;
        await sleep(300);
      }
    }
    if (!server) {
      throw new Error('Không thể mở phiên GATT tới ESP32 qua Bluetooth.');
    }
    this.server = server;

    let service: BlePrimaryService;
    try {
      service = await server.getPrimaryService(NUS_SERVICE_UUID);
    } catch {
      await this.disconnect();
      throw new Error(
        'Mạch ESP32 này chưa kích hoạt dịch vụ nạp Bluetooth (NUS REPL). Hãy cắm cáp USB 1 lần đầu và bấm "Kích hoạt Bluetooth cho ESP32" ở tab bên cạnh.',
      );
    }

    const rxChar = await service.getCharacteristic(NUS_RX_CHAR_UUID);
    const txChar = await service.getCharacteristic(NUS_TX_CHAR_UUID);

    this.boundOnNotify = (event: Event) => {
      const target = (event.target as BleCharacteristic | null) ?? txChar;
      const dv = target.value;
      if (!dv || dv.byteLength === 0) return;
      const bytes = new Uint8Array(dv.buffer, dv.byteOffset, dv.byteLength);
      const text = this.decoder.decode(bytes, { stream: true });
      if (text) {
        this.emitData(text);
      }
    };

    txChar.addEventListener('characteristicvaluechanged', this.boundOnNotify);
    await txChar.startNotifications();

    this.rxChar = rxChar;
    this.txChar = txChar;
    this.deviceLabel = label;
    this.writeQueue = Promise.resolve();

    this.setStatus('connected', `BLE (${label})`);
    this.emitData(`\r\n[Bluetooth BLE Connected: ${label}]\r\n`);

    await sleep(120);
    await this.writeBytes(new Uint8Array([0x0d, 0x03])).catch(() => {});
  }

  async writeBytes(data: Uint8Array): Promise<void> {
    if (!this.isConnected() || !this.rxChar) {
      throw new Error('Chưa kết nối Bluetooth BLE với ESP32.');
    }

    const run = this.writeQueue.then(async () => {
      for (let offset = 0; offset < data.byteLength; offset += BLE_PACKET_SIZE) {
        const activeRx = this.rxChar;
        if (!activeRx || !this.server?.connected) {
          throw new Error('Mất kết nối Bluetooth BLE trong khi truyền dữ liệu.');
        }
        const slice = data.slice(offset, offset + BLE_PACKET_SIZE);
        if (activeRx.properties?.writeWithoutResponse && activeRx.writeValueWithoutResponse) {
          await activeRx.writeValueWithoutResponse(slice);
        } else if (activeRx.writeValueWithResponse) {
          await activeRx.writeValueWithResponse(slice);
        } else {
          await activeRx.writeValue(slice);
        }
        if (offset + BLE_PACKET_SIZE < data.byteLength) {
          await sleep(BLE_PACKET_PACE_MS);
        }
      }
    });

    // Keep queue alive even if one write rejects
    this.writeQueue = run.catch(() => {});
    return run;
  }

  async writeText(text: string): Promise<void> {
    await this.writeBytes(this.encoder.encode(text));
  }

  async disconnect(): Promise<void> {
    const tx = this.txChar;
    const dev = this.device;
    const srv = this.server;

    this.rxChar = null;
    this.txChar = null;
    this.server = null;
    this.device = null;
    this.deviceLabel = '';

    if (tx && this.boundOnNotify) {
      tx.removeEventListener('characteristicvaluechanged', this.boundOnNotify);
      try {
        await tx.stopNotifications().catch(() => {});
      } catch {
        // ignore
      }
    }
    this.boundOnNotify = null;

    if (dev && this.boundOnDisconnect) {
      dev.removeEventListener('gattserverdisconnected', this.boundOnDisconnect);
    }
    this.boundOnDisconnect = null;

    if (srv?.connected) {
      try {
        srv.disconnect();
      } catch {
        // ignore
      }
    }

    this.setStatus('disconnected');
  }
}
