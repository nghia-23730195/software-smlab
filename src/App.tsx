import { AlertTriangle, X } from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { getBoardById, setActiveBoard, type BoardId } from './boards';
import { BlocklyWorkspace, type BlocklyWorkspaceHandle } from './components/BlocklyWorkspace';
import { BluetoothOtaModal } from './components/BluetoothOtaModal';
import { CodePanel } from './components/CodePanel';
import { FirmwareModal } from './components/FirmwareModal';
import { HeaderBar, type WorkspaceViewMode } from './components/HeaderBar';
import { LibraryModal } from './components/LibraryModal';
import { PaneResizer } from './components/PaneResizer';
import { SerialMonitor } from './components/SerialMonitor';
import { StatusBar } from './components/StatusBar';
import { WiringPanel } from './components/WiringPanel';
import { WirelessOtaModal } from './components/WirelessOtaModal';
import { WokwiWorkbench } from './components/WokwiWorkbench';
import { appendToState, buildLesson, pick, toWorkspaceState, usedPins, type Lesson } from './docs';
import { getActiveLanguage, getTranslations, setActiveLanguage, type Language } from './i18n';
import { SAMPLE_PROJECTS } from './projects/samples';
import {
  downloadProjectFile,
  loadAutosave,
  parseProjectJson,
  saveAutosave,
  serializeProject,
} from './projects/serializer';
import {
  MicroPythonRepl,
  NoMicroPythonError,
  type WirelessBootConfig,
} from './serial/micropythonRepl';
import { WebBluetoothClient, type WebBluetoothConnectOptions } from './serial/webBluetoothClient';
import { WebReplClient } from './serial/webReplClient';
import {
  isWebSerialSupported,
  WebSerialClient,
  type ConnectionMode,
  type ConnectionStatus,
} from './serial/webSerialClient';

interface ToastState {
  type: 'info' | 'success' | 'error';
  message: string;
}

interface SavedPaneSizes {
  splitPercent: number;
  rightPanelWidth: number;
  serialHeight: number;
}

const PANE_LAYOUT_KEY = 'software-smlab:pane-layout:v1';
const DEFAULT_SPLIT_PERCENT = 54;
const DEFAULT_RIGHT_WIDTH = 340;
const DEFAULT_SERIAL_HEIGHT = 144;

function loadSavedPaneSizes(): SavedPaneSizes {
  try {
    const raw = localStorage.getItem(PANE_LAYOUT_KEY);
    if (!raw) {
      return {
        splitPercent: DEFAULT_SPLIT_PERCENT,
        rightPanelWidth: DEFAULT_RIGHT_WIDTH,
        serialHeight: DEFAULT_SERIAL_HEIGHT,
      };
    }
    const p = JSON.parse(raw) as Partial<SavedPaneSizes>;
    return {
      splitPercent:
        typeof p.splitPercent === 'number' ? Math.min(76, Math.max(24, p.splitPercent)) : DEFAULT_SPLIT_PERCENT,
      rightPanelWidth:
        typeof p.rightPanelWidth === 'number'
          ? Math.min(640, Math.max(240, p.rightPanelWidth))
          : DEFAULT_RIGHT_WIDTH,
      serialHeight:
        typeof p.serialHeight === 'number'
          ? Math.min(460, Math.max(92, p.serialHeight))
          : DEFAULT_SERIAL_HEIGHT,
    };
  } catch {
    return {
      splitPercent: DEFAULT_SPLIT_PERCENT,
      rightPanelWidth: DEFAULT_RIGHT_WIDTH,
      serialHeight: DEFAULT_SERIAL_HEIGHT,
    };
  }
}

export function App() {
  const initialProject = useMemo(() => loadAutosave(), []);
  const initialBoard = useMemo(() => {
    const b = getBoardById(initialProject?.boardId ?? 'esp32-devkit');
    setActiveBoard(b.id);
    return b;
  }, [initialProject]);

  const initialWorkspaceState = useMemo(() => {
    if (initialProject?.workspaceState) return initialProject.workspaceState;
    return SAMPLE_PROJECTS[0].buildWorkspaceState(initialBoard);
  }, [initialProject, initialBoard]);

  const [language, setLanguage] = useState<Language>(() => getActiveLanguage());
  const [viewport, setViewport] = useState<{ width: number; height: number }>(() => ({
    width: typeof window !== 'undefined' ? window.innerWidth : 1280,
    height: typeof window !== 'undefined' ? window.innerHeight : 800,
  }));
  const [viewMode, setViewMode] = useState<WorkspaceViewMode>(() =>
    typeof window !== 'undefined' && window.innerWidth < 760 ? 'blocks' : 'split',
  );
  const [boardId, setBoardId] = useState<BoardId>(initialBoard.id);
  const [projectName, setProjectName] = useState<string>(initialProject?.name ?? 'Blink_LED');
  const [pythonCode, setPythonCode] = useState<string>('');
  const [currentWorkspaceState, setCurrentWorkspaceState] =
    useState<Record<string, unknown>>(initialWorkspaceState);
  const [rightPanelTab, setRightPanelTab] = useState<'code' | 'wiring' | null>(() =>
    typeof window !== 'undefined' && window.innerWidth < 1100 ? null : 'code',
  );
  const [showLibraryModal, setShowLibraryModal] = useState<boolean>(false);
  const [lessonId, setLessonId] = useState<string | null>(null);
  /** Counts opened programs, so the sandbox knows when the circuit was replaced. */
  const [programKey, setProgramKey] = useState<number>(0);
  const [showSerialMonitor, setShowSerialMonitor] = useState<boolean>(true);
  const [paneSizes, setPaneSizes] = useState<SavedPaneSizes>(() => loadSavedPaneSizes());
  const centerSplitAreaRef = useRef<HTMLDivElement | null>(null);
  const [showFirmwareModal, setShowFirmwareModal] = useState<boolean>(false);
  const [showWirelessModal, setShowWirelessModal] = useState<boolean>(false);
  const [showBluetoothModal, setShowBluetoothModal] = useState<boolean>(false);

  const [connectionMode, setConnectionMode] = useState<ConnectionMode>('usb');
  const [connectionStatus, setConnectionStatus] = useState<ConnectionStatus>('disconnected');
  const [connectionDetail, setConnectionDetail] = useState<string | undefined>(undefined);
  const [detectedOtaIp, setDetectedOtaIp] = useState<string | null>(null);
  const [serialLogs, setSerialLogs] = useState<string>('');
  const [toast, setToast] = useState<ToastState | null>(null);

  const workspaceRef = useRef<BlocklyWorkspaceHandle | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const serialClientRef = useRef<WebSerialClient | null>(null);
  const wifiClientRef = useRef<WebReplClient | null>(null);
  const bleClientRef = useRef<WebBluetoothClient | null>(null);
  const replRef = useRef<MicroPythonRepl | null>(null);

  const board = useMemo(() => getBoardById(boardId), [boardId]);
  const webSerialSupported = useMemo(() => isWebSerialSupported(), []);
  const t = useMemo(() => getTranslations(language), [language]);

  useEffect(() => {
    document.title = t.pageTitle;
    document.documentElement.lang = language;
  }, [language, t.pageTitle]);

  useEffect(() => {
    const handleResize = () => {
      setViewport({ width: window.innerWidth, height: window.innerHeight });
    };
    window.addEventListener('resize', handleResize);
    return () => window.removeEventListener('resize', handleResize);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(PANE_LAYOUT_KEY, JSON.stringify(paneSizes));
    } catch {
      // ignore storage quota errors
    }
  }, [paneSizes]);

  // Proportionally clamp pane dimensions to current viewport so panels never crush the main canvas
  const isStackedSplit = viewport.width < 640;
  const maxRightPanelWidth = Math.max(
    240,
    Math.min(640, Math.floor(viewport.width * (viewMode === 'split' ? 0.36 : 0.46))),
  );
  const effectiveRightWidth = Math.min(maxRightPanelWidth, Math.max(240, paneSizes.rightPanelWidth));
  const maxSerialHeight = Math.max(96, Math.min(460, Math.floor(viewport.height * 0.42)));
  const effectiveSerialHeight = Math.min(maxSerialHeight, Math.max(92, paneSizes.serialHeight));
  const effectiveSplitPercent = Math.min(76, Math.max(24, paneSizes.splitPercent));

  const showToast = useCallback((type: ToastState['type'], message: string) => {
    setToast({ type, message });
  }, []);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3500);
    return () => clearTimeout(timer);
  }, [toast]);

  // Pause USB hotplug auto-connect while FirmwareModal is open so bootloader resets never steal the COM port
  useEffect(() => {
    serialClientRef.current?.setAutoConnectEnabled(!showFirmwareModal);
  }, [showFirmwareModal]);

  // Initialize USB WebSerialClient, Wi-Fi WebReplClient, BLE WebBluetoothClient & MicroPythonRepl
  useEffect(() => {
    const usbClient = new WebSerialClient();
    const wifiClient = new WebReplClient();
    const bleClient = new WebBluetoothClient();
    const repl = new MicroPythonRepl(usbClient);
    serialClientRef.current = usbClient;
    wifiClientRef.current = wifiClient;
    bleClientRef.current = bleClient;
    replRef.current = repl;

    const appendSerialChunk = (chunk: string) => {
      const ipMatch = chunk.match(/\[OTA_IP\]\s*(\d{1,3}(?:\.\d{1,3}){3})/);
      if (ipMatch?.[1]) {
        setDetectedOtaIp(ipMatch[1]);
      }
      setSerialLogs((prev) => {
        const next = prev + chunk;
        return next.length > 30000 ? next.slice(-30000) : next;
      });
    };

    const offUsbData = usbClient.onData(appendSerialChunk);
    const offWifiData = wifiClient.onData(appendSerialChunk);
    const offBleData = bleClient.onData(appendSerialChunk);

    const offUsbStatus = usbClient.onStatusChange((status, detail) => {
      if (repl.getTransport().mode === 'usb') {
        setConnectionMode('usb');
        setConnectionStatus(status);
        setConnectionDetail(detail);
      }
    });

    const offWifiStatus = wifiClient.onStatusChange((status, detail) => {
      if (repl.getTransport().mode === 'wifi') {
        setConnectionMode('wifi');
        setConnectionStatus(status);
        setConnectionDetail(detail);
      }
    });

    const offBleStatus = bleClient.onStatusChange((status, detail) => {
      if (repl.getTransport().mode === 'ble') {
        setConnectionMode('ble');
        setConnectionStatus(status);
        setConnectionDetail(detail);
      }
    });

    // Proactively connect to previously authorized USB port if plugged in!
    void usbClient.tryAutoConnect(115200);

    return () => {
      offUsbData();
      offWifiData();
      offBleData();
      offUsbStatus();
      offWifiStatus();
      offBleStatus();
      void usbClient.disconnect(0);
      void wifiClient.disconnect();
      void bleClient.disconnect();
    };
  }, []);

  const handleLanguageChange = (nextLang: Language) => {
    setActiveLanguage(nextLang);
    setLanguage(nextLang);
    showToast('info', nextLang === 'en' ? 'Switched language to English' : 'Đã chuyển ngôn ngữ sang Tiếng Việt');
  };

  const handleBoardChange = (nextBoardId: BoardId) => {
    setActiveBoard(nextBoardId);
    setBoardId(nextBoardId);
    const nextBoard = getBoardById(nextBoardId);
    showToast('info', t.toasts.boardSwitched(nextBoard.name));
  };

  const handleCodeChange = useCallback(
    (code: string, workspaceState: Record<string, unknown>) => {
      setPythonCode(code);
      setCurrentWorkspaceState(workspaceState);
      saveAutosave(serializeProject(projectName, boardId, workspaceState));
    },
    [projectName, boardId],
  );

  const handleBlockStart = useCallback((blockId: string | null) => {
    workspaceRef.current?.highlightBlock(blockId);
  }, []);

  const handleConnectToggle = async () => {
    const usbClient = serialClientRef.current;
    const wifiClient = wifiClientRef.current;
    const repl = replRef.current;
    if (!usbClient || !repl) return;
    try {
      if (usbClient.isConnected()) {
        usbClient.setAutoConnectEnabled(false);
        await usbClient.disconnect();
        showToast('info', t.toasts.disconnected);
      } else {
        if (wifiClient?.isConnected()) {
          await wifiClient.disconnect();
        }
        if (bleClientRef.current?.isConnected()) {
          await bleClientRef.current.disconnect();
        }
        repl.setTransport(usbClient);
        setConnectionMode('usb');
        await usbClient.connect(115200);
        setShowSerialMonitor(true);
        showToast('success', t.toasts.connected);
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      if (!msg.toLowerCase().includes('no port selected')) {
        showToast('error', t.toasts.connectFailed(msg));
      }
    }
  };

  const handleConnectWifiOta = async (host: string, port: number, password: string) => {
    const usbClient = serialClientRef.current;
    const wifiClient = wifiClientRef.current;
    const repl = replRef.current;
    if (!wifiClient || !repl) return;

    if (usbClient?.isConnected()) {
      await usbClient.disconnect();
    }
    if (bleClientRef.current?.isConnected()) {
      await bleClientRef.current.disconnect();
    }
    repl.setTransport(wifiClient);
    setConnectionMode('wifi');
    await wifiClient.connect({ host, port, password });
    setShowSerialMonitor(true);
    showToast(
      'success',
      language === 'en' ? `Connected wirelessly to ${host}!` : `Đã kết nối Wi-Fi OTA tới ${host}!`,
    );
  };

  const handleDisconnectWifiOta = async () => {
    const wifiClient = wifiClientRef.current;
    if (!wifiClient) return;
    await wifiClient.disconnect();
    showToast('info', language === 'en' ? 'Wi-Fi OTA disconnected.' : 'Đã ngắt kết nối Wi-Fi OTA.');
  };

  const handleProvisionUsbOta = async (config: WirelessBootConfig, otaPass: string) => {
    const usbClient = serialClientRef.current;
    const repl = replRef.current;
    if (!usbClient || !repl) return;
    repl.setTransport(usbClient);
    setConnectionMode('usb');
    setShowSerialMonitor(true);
    await repl.provisionWirelessOta(config, otaPass);
  };

  const handleConnectBleOta = async (options: WebBluetoothConnectOptions) => {
    const usbClient = serialClientRef.current;
    const wifiClient = wifiClientRef.current;
    const bleClient = bleClientRef.current;
    const repl = replRef.current;
    if (!bleClient || !repl) return;

    if (usbClient?.isConnected()) {
      usbClient.setAutoConnectEnabled(false);
      await usbClient.disconnect();
    }
    if (wifiClient?.isConnected()) {
      await wifiClient.disconnect();
    }
    repl.setTransport(bleClient);
    setConnectionMode('ble');
    await bleClient.connect(options);
    setShowSerialMonitor(true);
    showToast(
      'success',
      language === 'en'
        ? `Connected via Bluetooth to ${bleClient.getDeviceLabel()}!`
        : `Đã kết nối Bluetooth tới ${bleClient.getDeviceLabel()}!`,
    );
  };

  const handleDisconnectBleOta = async () => {
    const bleClient = bleClientRef.current;
    if (!bleClient) return;
    await bleClient.disconnect();
    showToast('info', language === 'en' ? 'Bluetooth disconnected.' : 'Đã ngắt kết nối Bluetooth.');
  };

  const handleProvisionUsbBle = async (deviceName: string): Promise<string> => {
    const usbClient = serialClientRef.current;
    const repl = replRef.current;
    if (!usbClient || !repl) throw new Error('Serial client unavailable');
    repl.setTransport(usbClient);
    setConnectionMode('usb');
    setShowSerialMonitor(true);
    return repl.provisionBluetoothOta(deviceName);
  };

  const ensureDirectConnection = async (): Promise<boolean> => {
    const repl = replRef.current;
    const usbClient = serialClientRef.current;
    if (!repl || !usbClient) return false;
    if (repl.getTransport().isConnected()) return true;

    repl.setTransport(usbClient);
    setConnectionMode('usb');
    await usbClient.ensureConnected(115200);
    return true;
  };

  const handleRunRam = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      setShowSerialMonitor(true);
      await ensureDirectConnection();
      await repl.runInRam(pythonCode);
      showToast('success', t.toasts.runSuccess);
    } catch (err) {
      if (err instanceof NoMicroPythonError && board.flashMethod === 'esptool') {
        setShowFirmwareModal(true);
      }
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('no port selected')) return;
      showToast('error', msg);
    }
  };

  const handleUploadMainPy = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      setShowSerialMonitor(true);
      await ensureDirectConnection();
      await repl.uploadMainPy(pythonCode);
      showToast('success', t.toasts.uploadSuccess);
    } catch (err) {
      if (err instanceof NoMicroPythonError && board.flashMethod === 'esptool') {
        setShowFirmwareModal(true);
      }
      const msg = err instanceof Error ? err.message : String(err);
      if (msg.toLowerCase().includes('no port selected')) return;
      showToast('error', msg);
    }
  };

  const handleStop = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      await repl.stopProgram();
      showToast('info', t.toasts.stopped);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleSoftReset = async () => {
    const repl = replRef.current;
    if (!repl) return;
    try {
      await repl.softReset();
      showToast('info', t.toasts.softReset);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleSendSerialLine = async (line: string) => {
    const transport = replRef.current?.getTransport();
    if (!transport) return;
    try {
      await transport.writeText(`${line}\r\n`);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : String(err));
    }
  };

  const handleDownloadIno = () => {
    const blob = new Blob([pythonCode], { type: 'text/x-c++src;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'sketch'}.ino`;
    a.click();
    URL.revokeObjectURL(url);
    showToast(
      'success',
      language === 'en' ? 'Downloaded Arduino sketch (.ino)!' : 'Đã tải xuống file Arduino (.ino)!',
    );
  };

  const handleSaveProject = () => {
    const state = workspaceRef.current?.getWorkspaceState() ?? {};
    const project = serializeProject(projectName, boardId, state);
    downloadProjectFile(project);
    showToast('success', t.toasts.saved(project.name));
  };

  const handleLoadProjectFile = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;

    try {
      const text = await file.text();
      const project = parseProjectJson(text);
      setActiveBoard(project.boardId);
      setBoardId(project.boardId);
      setProjectName(project.name);
      setTimeout(() => {
        try {
          workspaceRef.current?.loadWorkspaceState(project.workspaceState);
          setProgramKey((n) => n + 1);
          showToast('success', t.toasts.opened(project.name));
        } catch {
          showToast('error', t.editor.loadError);
        }
      }, 20);
    } catch (err) {
      showToast('error', err instanceof Error ? err.message : t.toasts.openError);
    }
  };

  const putLessonOnSandbox = (lesson: Lesson, mode: 'replace' | 'append') => {
    const editor = workspaceRef.current;
    if (!editor) return;
    const title = pick(lesson.title, language);
    const current = editor.getWorkspaceState();
    const program = buildLesson(lesson, board, language, mode === 'append' ? usedPins(current, board) : []);
    try {
      editor.loadWorkspaceState(mode === 'append' ? appendToState(current, program) : toWorkspaceState(program));
    } catch {
      showToast('error', t.editor.loadError);
      return;
    }
    if (mode === 'replace') setProjectName(title);
    setProgramKey((n) => n + 1);
    // The parts must be visible: open the sandbox, and on phones uncover it
    if (viewMode === 'blocks') setViewMode('split');
    if (viewport.width < 768) setRightPanelTab(null);
    editor.focus();
    if (program.outOfPins) showToast('info', t.docs.outOfPins(board.shortName));
    else showToast('success', mode === 'append' ? t.docs.appended(title) : t.docs.loaded(title));
  };

  const lineCount = useMemo(() => (pythonCode ? pythonCode.split('\n').length : 0), [pythonCode]);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-[#F5F6F4]">
      <HeaderBar
        language={language}
        onLanguageChange={handleLanguageChange}
        viewMode={viewMode}
        onViewModeChange={setViewMode}
        projectName={projectName}
        onProjectNameChange={setProjectName}
        board={board}
        onBoardChange={handleBoardChange}
        connectionStatus={connectionStatus}
        connectionMode={connectionMode}
        connectionDetail={connectionDetail}
        webSerialSupported={webSerialSupported}
        showCodePanel={rightPanelTab === 'code'}
        showWiringPanel={rightPanelTab === 'wiring'}
        showDocsPanel={showLibraryModal}
        showSerialMonitor={showSerialMonitor}
        onToggleCodePanel={() => setRightPanelTab((cur) => (cur === 'code' ? null : 'code'))}
        onToggleDocsPanel={() => setShowLibraryModal((v) => !v)}
        onToggleWiringPanel={() => setRightPanelTab((cur) => (cur === 'wiring' ? null : 'wiring'))}
        onToggleSerialMonitor={() => setShowSerialMonitor((v) => !v)}
        onConnectToggle={handleConnectToggle}
        onOpenWirelessOta={() => setShowWirelessModal(true)}
        onOpenBluetoothOta={() => setShowBluetoothModal(true)}
        onRunRam={handleRunRam}
        onUploadMainPy={handleUploadMainPy}
        onDownloadIno={handleDownloadIno}
        onStop={handleStop}
        onOpenFirmware={() => {
          setShowFirmwareModal(true);
        }}
        onSaveProject={handleSaveProject}
        onLoadProjectClick={() => fileInputRef.current?.click()}
      />

      {!webSerialSupported && (
        <div className="flex items-center gap-2 border-b border-amber-200 bg-amber-50 px-4 py-2 text-xs text-amber-900">
          <AlertTriangle className="h-4 w-4 shrink-0 text-amber-600" />
          <span>
            {t.banner.noWebSerialPrefix} <strong>Web Serial API</strong>
            {t.banner.noWebSerialMiddle} <code>main.py</code>
            {t.banner.noWebSerialSuffix}
          </span>
        </div>
      )}

      {/* Main Workspace Area */}
      <main className="flex min-h-0 flex-1 flex-col">
        <div className="relative flex min-h-0 flex-1">
          {/* Center Workspace Area (Blockly and/or Wokwi) */}
          <div
            ref={centerSplitAreaRef}
            className="flex min-h-0 min-w-0 flex-1 flex-col sm:flex-row"
          >
            {/* Blockly Workspace (kept mounted when hidden so Blockly state & undo history stay intact) */}
            <div
              style={
                viewMode === 'split'
                  ? isStackedSplit
                    ? { height: `${effectiveSplitPercent}%` }
                    : { width: `${effectiveSplitPercent}%` }
                  : undefined
              }
              className={`min-h-0 min-w-0 ${
                viewMode === 'wokwi'
                  ? 'hidden'
                  : viewMode === 'split'
                    ? 'shrink-0'
                    : 'flex-1'
              }`}
            >
              <BlocklyWorkspace
                ref={workspaceRef}
                board={board}
                language={language}
                layoutKey={`${viewMode}-${rightPanelTab ?? 'none'}-${showSerialMonitor}-${isStackedSplit}`}
                initialState={initialWorkspaceState}
                onCodeChange={handleCodeChange}
                onNotify={showToast}
              />
            </div>

            {/* Resizable Splitter between Blockly & Wokwi (horizontal on >=640px, vertical on <640px) */}
            {viewMode === 'split' && (
              <PaneResizer
                direction={isStackedSplit ? 'vertical' : 'horizontal'}
                title={
                  language === 'en'
                    ? 'Drag to resize Blocks / Wokwi (double-click to reset)'
                    : 'Kéo để chỉnh tỷ lệ Khối lệnh / Bàn mạch Wokwi (nháy đúp để đặt lại)'
                }
                onDelta={(delta) => {
                  const rect = centerSplitAreaRef.current?.getBoundingClientRect();
                  const total = isStackedSplit ? (rect?.height ?? 600) : (rect?.width ?? 900);
                  if (total <= 0) return;
                  setPaneSizes((prev) => ({
                    ...prev,
                    splitPercent: Math.min(76, Math.max(24, prev.splitPercent + (delta / total) * 100)),
                  }));
                }}
                onReset={() =>
                  setPaneSizes((prev) => ({ ...prev, splitPercent: DEFAULT_SPLIT_PERCENT }))
                }
              />
            )}

            {/* Interactive Wokwi Circuit Workbench */}
            {viewMode !== 'blocks' && (
              <div className="min-h-0 min-w-0 flex-1">
                <WokwiWorkbench
                  language={language}
                  board={board}
                  workspaceState={currentWorkspaceState}
                  programKey={programKey}
                  onBlockStart={handleBlockStart}
                  onSerialOutput={(chunk) => {
                    setShowSerialMonitor(true);
                    setSerialLogs((prev) => {
                      const next = prev + chunk;
                      return next.length > 30000 ? next.slice(-30000) : next;
                    });
                  }}
                />
              </div>
            )}
          </div>

          {/* Resizable Splitter between Main Canvas & Right Panel (visible on >=768px side-by-side layout) */}
          {rightPanelTab !== null && (
            <PaneResizer
              direction="horizontal"
              className="hidden md:flex"
              title={
                language === 'en'
                  ? 'Drag to resize the side panel (double-click to reset)'
                  : 'Kéo để chỉnh độ rộng khung bên phải (nháy đúp để đặt lại)'
              }
              onDelta={(dx) => {
                setPaneSizes((prev) => {
                  const base = Math.min(maxRightPanelWidth, prev.rightPanelWidth);
                  return {
                    ...prev,
                    rightPanelWidth: Math.min(maxRightPanelWidth, Math.max(240, base - dx)),
                  };
                });
              }}
              onReset={() =>
                setPaneSizes((prev) => ({ ...prev, rightPanelWidth: DEFAULT_RIGHT_WIDTH }))
              }
            />
          )}

          {rightPanelTab !== null && (
            <div
              style={{ '--right-panel-w': `${effectiveRightWidth}px` } as React.CSSProperties}
              className="absolute inset-y-0 right-0 z-30 flex w-[min(90vw,380px)] shrink-0 flex-col border-l border-[#E2E5E0] bg-white shadow-xl md:static md:z-auto md:w-[var(--right-panel-w)] md:border-l-0 md:shadow-none"
            >
              {/* Panel Switcher + Close Button above Right Panel */}
              <div className="flex h-8 shrink-0 items-stretch border-b border-l border-[#E2E5E0] bg-[#F5F6F4] text-xs font-medium">
                <button
                  type="button"
                  onClick={() => setRightPanelTab('code')}
                  className={`flex-1 border-r border-[#E2E5E0] px-2 whitespace-nowrap transition ${
                    rightPanelTab === 'code'
                      ? 'bg-white font-semibold text-[#141615]'
                      : 'text-[#5C615E] hover:bg-[#FAFBF9] hover:text-[#141615]'
                  }`}
                >
                  {board.codeTarget === 'arduino-cpp' ? 'Code C++ (.ino)' : 'Code Python (.py)'}
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab('wiring')}
                  className={`flex-1 border-r border-[#E2E5E0] px-2 whitespace-nowrap transition ${
                    rightPanelTab === 'wiring'
                      ? 'bg-white font-semibold text-[#0F766E]'
                      : 'text-[#5C615E] hover:bg-[#FAFBF9] hover:text-[#141615]'
                  }`}
                >
                  {language === 'en' ? 'Wiring Diagram' : 'Sơ đồ nối dây'}
                </button>
                <button
                  type="button"
                  onClick={() => setRightPanelTab(null)}
                  title={language === 'en' ? 'Hide side panel' : 'Ẩn khung bên phải'}
                  className="flex items-center justify-center px-2 text-[#5C615E] transition hover:bg-[#EAECE8] hover:text-[#141615]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>

              <div className="min-h-0 flex-1">
                {rightPanelTab === 'code' ? (
                  <CodePanel language={language} code={pythonCode} board={board} />
                ) : (
                  <WiringPanel
                    language={language}
                    board={board}
                    projectName={projectName}
                    workspaceState={currentWorkspaceState}
                    onCloseMobile={() => setRightPanelTab(null)}
                  />
                )}
              </div>
            </div>
          )}
        </div>

        {showSerialMonitor && (
          <>
            <PaneResizer
              direction="vertical"
              dark
              title={
                language === 'en'
                  ? 'Drag to resize Serial Monitor height (double-click to reset)'
                  : 'Kéo để chỉnh chiều cao Serial Monitor (nháy đúp để đặt lại)'
              }
              onDelta={(dy) => {
                setPaneSizes((prev) => {
                  const base = Math.min(maxSerialHeight, prev.serialHeight);
                  return {
                    ...prev,
                    serialHeight: Math.min(maxSerialHeight, Math.max(92, base - dy)),
                  };
                });
              }}
              onReset={() =>
                setPaneSizes((prev) => ({ ...prev, serialHeight: DEFAULT_SERIAL_HEIGHT }))
              }
            />
            <SerialMonitor
              language={language}
              height={effectiveSerialHeight}
              isMaximized={effectiveSerialHeight >= Math.min(280, maxSerialHeight)}
              onToggleMaximize={() =>
                setPaneSizes((prev) => ({
                  ...prev,
                  serialHeight:
                    effectiveSerialHeight >= Math.min(280, maxSerialHeight)
                      ? DEFAULT_SERIAL_HEIGHT
                      : Math.min(310, maxSerialHeight),
                }))
              }
              logs={serialLogs}
              status={connectionStatus}
              statusDetail={connectionDetail}
              onSendLine={handleSendSerialLine}
              onSoftReset={handleSoftReset}
              onClear={() => setSerialLogs('')}
              onClose={() => setShowSerialMonitor(false)}
            />
          </>
        )}
      </main>

      <StatusBar
        language={language}
        board={board}
        connectionStatus={connectionStatus}
        connectionDetail={connectionDetail}
        lineCount={lineCount}
      />

      {/* Hidden File Input for Project Loading */}
      <input
        ref={fileInputRef}
        type="file"
        accept=".json,.esp32blockly.json"
        className="hidden"
        onChange={handleLoadProjectFile}
      />

      {/* Modals */}
      {showLibraryModal && (
        <LibraryModal
          language={language}
          board={board}
          initialLessonId={lessonId}
          onSelectLessonId={setLessonId}
          onInsertBlock={(block) => {
            try {
              workspaceRef.current?.insertBlock(block);
              if (viewMode === 'wokwi') setViewMode('split');
              showToast(
                'success',
                language === 'vi'
                  ? 'Đã thêm khối vào vùng lập trình.'
                  : 'Block added to the workspace.',
              );
            } catch {
              showToast('error', t.editor.loadError);
            }
          }}
          onLoad={(lesson) => putLessonOnSandbox(lesson, 'replace')}
          onAppend={(lesson) => putLessonOnSandbox(lesson, 'append')}
          onClose={() => setShowLibraryModal(false)}
        />
      )}

      {showFirmwareModal && (
        <FirmwareModal
          language={language}
          board={board}
          existingPort={serialClientRef.current?.getLastPort()}
          onDisconnectSerial={async () => {
            await serialClientRef.current?.disconnect();
          }}
          onPortSelected={(port) => {
            serialClientRef.current?.setLastPort(port);
          }}
          onQuickUploadProgram={async () => {
            const repl = replRef.current;
            if (!repl) return;
            setShowSerialMonitor(true);
            await ensureDirectConnection();
            await repl.uploadMainPy(pythonCode);
            setShowFirmwareModal(false);
            showToast('success', t.toasts.uploadSuccess);
          }}
          onReconnectAndUpload={async (flashedPort) => {
            setShowFirmwareModal(false);
            const usbClient = serialClientRef.current;
            const repl = replRef.current;
            if (!usbClient || !repl) return;
            try {
              if (flashedPort) {
                usbClient.setLastPort(flashedPort);
              }
              usbClient.setAutoConnectEnabled(true);
              repl.setTransport(usbClient);
              setConnectionMode('usb');
              await usbClient.connect(115200, true);
              setShowSerialMonitor(true);
              await repl.uploadMainPy(pythonCode);
              showToast('success', t.toasts.uploadSuccess);
            } catch (err) {
              showToast('error', err instanceof Error ? err.message : String(err));
            }
          }}
          onClose={() => {
            setShowFirmwareModal(false);
          }}
        />
      )}

      {showWirelessModal && (
        <WirelessOtaModal
          language={language}
          board={board}
          isWifiConnected={
            connectionMode === 'wifi' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          connectedHost={wifiClientRef.current?.getHostLabel() || ''}
          isUsbConnected={
            connectionMode === 'usb' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          detectedOtaIp={detectedOtaIp}
          onConnectWifi={handleConnectWifiOta}
          onDisconnectWifi={handleDisconnectWifiOta}
          onConnectUsb={async () => {
            const usbClient = serialClientRef.current;
            const repl = replRef.current;
            if (!usbClient || !repl) return;
            repl.setTransport(usbClient);
            setConnectionMode('usb');
            await usbClient.connect(115200);
            setShowSerialMonitor(true);
          }}
          onProvisionUsbOta={handleProvisionUsbOta}
          onClose={() => setShowWirelessModal(false)}
        />
      )}

      {showBluetoothModal && (
        <BluetoothOtaModal
          language={language}
          board={board}
          isBleConnected={
            connectionMode === 'ble' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          connectedDeviceName={bleClientRef.current?.getDeviceLabel() || 'ESP32'}
          isUsbConnected={
            connectionMode === 'usb' && (connectionStatus === 'connected' || connectionStatus === 'busy')
          }
          onConnectBle={handleConnectBleOta}
          onDisconnectBle={handleDisconnectBleOta}
          onConnectUsb={async () => {
            const usbClient = serialClientRef.current;
            const repl = replRef.current;
            if (!usbClient || !repl) return;
            repl.setTransport(usbClient);
            setConnectionMode('usb');
            await usbClient.ensureConnected(115200);
            setShowSerialMonitor(true);
          }}
          onProvisionUsbBle={handleProvisionUsbBle}
          onClose={() => setShowBluetoothModal(false)}
        />
      )}

      {/* Toast Notification */}
      {toast && (
        <div
          role="status"
          className={`fixed right-4 bottom-10 z-50 rounded-md border px-3.5 py-2 text-xs font-medium shadow-sm ${
            toast.type === 'success'
              ? 'border-[#B7DFC5] bg-[#F1FAF4] text-[#156A36]'
              : toast.type === 'error'
                ? 'border-[#FECACA] bg-[#FEF2F2] text-[#991B1B]'
                : 'border-[#2F3330] bg-[#141615] text-white'
          }`}
        >
          {toast.message}
        </div>
      )}
    </div>
  );
}

export default App;
