import {
  BookOpen,
  Cable,
  Code2,
  Cpu,
  Download,
  FolderOpen,
  Columns2,
  Blocks,
  Play,
  Plug,
  Save,
  Square,
  Terminal,
  Unplug,
  Upload,
  Wifi,
  Zap,
} from 'lucide-react';
import { BOARD_GROUPS, BOARD_LIST, type BoardConfig, type BoardId } from '../boards';
import { getTranslations, type Language } from '../i18n';
import type { ConnectionMode, ConnectionStatus } from '../serial/webSerialClient';

export type WorkspaceViewMode = 'blocks' | 'split' | 'wokwi';

interface HeaderBarProps {
  language: Language;
  onLanguageChange: (lang: Language) => void;
  viewMode: WorkspaceViewMode;
  onViewModeChange: (mode: WorkspaceViewMode) => void;
  projectName: string;
  onProjectNameChange: (name: string) => void;
  board: BoardConfig;
  onBoardChange: (boardId: BoardId) => void;
  connectionStatus: ConnectionStatus;
  connectionMode: ConnectionMode;
  connectionDetail?: string;
  webSerialSupported: boolean;
  showCodePanel: boolean;
  showWiringPanel: boolean;
  showSerialMonitor: boolean;
  onToggleCodePanel: () => void;
  onToggleWiringPanel: () => void;
  onToggleSerialMonitor: () => void;
  onConnectToggle: () => void;
  onOpenWirelessOta: () => void;
  onRunRam: () => void;
  onUploadMainPy: () => void;
  onDownloadIno: () => void;
  onStop: () => void;
  onOpenSamples: () => void;
  onOpenFirmware: () => void;
  onSaveProject: () => void;
  onLoadProjectClick: () => void;
}

function SmlabMark() {
  return (
    <svg width="20" height="20" viewBox="0 0 20 20" fill="none" aria-hidden="true" className="shrink-0">
      <rect x="4" y="4" width="12" height="12" rx="2.5" stroke="#0F766E" strokeWidth="1.6" />
      <rect x="7.5" y="7.5" width="5" height="5" rx="1" fill="#0F766E" />
      <path
        d="M7 1.5V4M13 1.5V4M7 16V18.5M13 16V18.5M1.5 7H4M1.5 13H4M16 7H18.5M16 13H18.5"
        stroke="#0F766E"
        strokeWidth="1.4"
        strokeLinecap="round"
      />
    </svg>
  );
}

export function HeaderBar({
  language,
  onLanguageChange,
  viewMode,
  onViewModeChange,
  projectName,
  onProjectNameChange,
  board,
  onBoardChange,
  connectionStatus,
  connectionMode,
  connectionDetail,
  webSerialSupported,
  showCodePanel,
  showWiringPanel,
  showSerialMonitor,
  onToggleCodePanel,
  onToggleWiringPanel,
  onToggleSerialMonitor,
  onConnectToggle,
  onOpenWirelessOta,
  onRunRam,
  onUploadMainPy,
  onDownloadIno,
  onStop,
  onOpenSamples,
  onOpenFirmware,
  onSaveProject,
  onLoadProjectClick,
}: HeaderBarProps) {
  const t = getTranslations(language).header;
  const isConnected = connectionStatus === 'connected' || connectionStatus === 'busy';
  const isUsbActive = isConnected && connectionMode === 'usb';
  const isWifiActive = isConnected && connectionMode === 'wifi';
  const isBusy = connectionStatus === 'busy' || connectionStatus === 'connecting';
  const supportsMicroPythonOta = board.codeTarget === 'micropython' && board.supportsWifi;

  return (
    <header className="flex min-h-12 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-[#E2E5E0] bg-white px-3 py-1.5 xl:h-12 xl:flex-nowrap xl:py-0">
      {/* Left: Identity + File Controls */}
      <div className="order-1 flex shrink-0 items-center gap-1.5">
        <div className="flex shrink-0 items-center gap-1.5 pr-0.5">
          <SmlabMark />
          <span className="hidden font-mono text-[13px] font-semibold tracking-tight text-[#141615] sm:inline">
            software.smlab
          </span>
        </div>

        <span className="h-4 w-px shrink-0 bg-[#E2E5E0]" aria-hidden="true" />

        <input
          type="text"
          value={projectName}
          onChange={(e) => onProjectNameChange(e.target.value)}
          aria-label={t.projectNameAria}
          className="w-24 rounded border border-transparent bg-transparent px-1.5 py-1 text-[13px] font-medium text-[#141615] transition hover:border-[#E2E5E0] hover:bg-[#FAFBF9] focus:border-[#0F766E] focus:bg-white focus:outline-none sm:w-32 2xl:w-40"
          placeholder={t.projectNamePlaceholder}
        />

        <span className="h-4 w-px shrink-0 bg-[#E2E5E0]" aria-hidden="true" />

        <div className="flex shrink-0 items-center gap-0.5">
          <button
            type="button"
            onClick={onOpenSamples}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded border border-[#D8DCD6] bg-[#FAFBF9] px-2 text-xs font-medium whitespace-nowrap text-[#141615] transition hover:border-[#0F766E] hover:bg-[#E6F4F1] hover:text-[#0F766E]"
            title={t.samplesTitle}
          >
            <BookOpen className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
            <span className="hidden sm:inline">{t.samples}</span>
          </button>
          <button
            type="button"
            onClick={onSaveProject}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded px-2 text-xs font-medium whitespace-nowrap text-[#4A4F4C] transition hover:bg-[#F1F3EF] hover:text-[#141615]"
            title={t.saveTitle}
          >
            <Save className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden 2xl:inline">{t.save}</span>
          </button>
          <button
            type="button"
            onClick={onLoadProjectClick}
            className="flex h-7 shrink-0 items-center gap-1.5 rounded px-2 text-xs font-medium whitespace-nowrap text-[#4A4F4C] transition hover:bg-[#F1F3EF] hover:text-[#141615]"
            title={t.openTitle}
          >
            <FolderOpen className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden 2xl:inline">{t.open}</span>
          </button>
        </div>
      </div>

      {/* Center (Row 2 on <1280px, Center on >=1280px): Target Hardware & Execution */}
      <div className="no-scrollbar order-3 flex w-full items-center gap-1.5 overflow-x-auto border-t border-[#EEF0EC] pt-1.5 xl:order-2 xl:w-auto xl:overflow-visible xl:border-t-0 xl:pt-0">
        <select
          value={board.id}
          onChange={(e) => onBoardChange(e.target.value as BoardId)}
          aria-label={t.boardSelectAria}
          className="h-8 max-w-[156px] shrink-0 rounded-md border border-[#D8DCD6] bg-[#FAFBF9] px-2 text-xs font-medium text-[#141615] transition hover:border-[#BFC5BC] focus:border-[#0F766E] focus:bg-white focus:outline-none"
        >
          {BOARD_GROUPS.map((grp) => (
            <optgroup key={grp.id} label={grp.label[language]}>
              {BOARD_LIST.filter((b) => b.group === grp.id).map((b) => (
                <option key={b.id} value={b.id}>
                  {b.shortName}
                </option>
              ))}
            </optgroup>
          ))}
        </select>

        <button
          type="button"
          onClick={onConnectToggle}
          disabled={!webSerialSupported || connectionStatus === 'connecting'}
          title={isUsbActive ? connectionDetail : t.connectUsbTitle}
          className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap transition ${
            isUsbActive
              ? 'border-[#B7DFC5] bg-[#F1FAF4] text-[#156A36] hover:bg-[#E4F5EA]'
              : 'border-[#D8DCD6] bg-white text-[#141615] hover:bg-[#F5F6F4] disabled:cursor-not-allowed disabled:opacity-45'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 shrink-0 rounded-full ${isUsbActive ? 'bg-[#15803D]' : 'bg-[#9CA39E]'}`}
            aria-hidden="true"
          />
          {isUsbActive ? <Unplug className="h-3.5 w-3.5 shrink-0" /> : <Plug className="h-3.5 w-3.5 shrink-0" />}
          <span>{isUsbActive ? t.disconnectUsb : t.connectUsb}</span>
        </button>

        {supportsMicroPythonOta && (
          <button
            type="button"
            onClick={onOpenWirelessOta}
            title={
              language === 'en'
                ? 'Wireless Wi-Fi OTA upload & monitor (WebREPL)'
                : 'Nạp code & xem log không dây qua Wi-Fi (WebREPL OTA)'
            }
            className={`flex h-8 shrink-0 items-center gap-1.5 rounded-md border px-2.5 text-xs font-medium whitespace-nowrap transition ${
              isWifiActive
                ? 'border-[#B7DFC5] bg-[#F1FAF4] text-[#156A36] hover:bg-[#E4F5EA]'
                : 'border-[#D8DCD6] bg-white text-[#141615] hover:bg-[#F5F6F4]'
            }`}
          >
            <span
              className={`h-1.5 w-1.5 shrink-0 rounded-full ${isWifiActive ? 'bg-[#15803D]' : 'bg-[#9CA39E]'}`}
              aria-hidden="true"
            />
            <Wifi className="h-3.5 w-3.5 shrink-0" />
            <span>{isWifiActive ? connectionDetail || 'Wi-Fi OTA' : 'Wi-Fi OTA'}</span>
          </button>
        )}

        <span className="h-4 w-px shrink-0 bg-[#E2E5E0]" aria-hidden="true" />

        {board.codeTarget === 'arduino-cpp' ? (
          <button
            type="button"
            onClick={onDownloadIno}
            title={
              language === 'en'
                ? 'Download Arduino C++ sketch (.ino) to compile & upload in Arduino IDE'
                : 'Tải file sketch.ino để biên dịch và nạp bằng Arduino IDE / PlatformIO'
            }
            className="flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[#0F766E] px-3 text-xs font-semibold whitespace-nowrap text-white transition hover:bg-[#115E59]"
          >
            <Download className="h-3.5 w-3.5 shrink-0" />
            <span>{language === 'en' ? 'Download .ino' : 'Tải .ino'}</span>
          </button>
        ) : (
          <div className="flex shrink-0 items-center gap-1">
            <button
              type="button"
              onClick={onRunRam}
              disabled={(!webSerialSupported && !isWifiActive) || isBusy}
              title={t.runRamTitle}
              className="flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#D8DCD6] bg-white px-2.5 text-xs font-medium whitespace-nowrap text-[#141615] transition hover:bg-[#F5F6F4] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Play className="h-3 w-3 shrink-0 fill-current" />
              <span>{t.runRam}</span>
            </button>

            <button
              type="button"
              onClick={onUploadMainPy}
              disabled={(!webSerialSupported && !isWifiActive) || isBusy}
              title={t.uploadBoardTitle}
              className="flex h-8 shrink-0 items-center gap-1.5 rounded-md bg-[#0F766E] px-3 text-xs font-semibold whitespace-nowrap text-white transition hover:bg-[#115E59] disabled:cursor-not-allowed disabled:opacity-40"
            >
              <Upload className="h-3.5 w-3.5 shrink-0" />
              <span>{t.uploadBoard}</span>
            </button>

            <button
              type="button"
              onClick={onStop}
              disabled={!isConnected}
              title={t.stopTitle}
              className="flex h-8 shrink-0 items-center gap-1 rounded-md border border-[#E2E5E0] bg-white px-2 text-xs font-medium whitespace-nowrap text-[#B91C1C] transition hover:border-[#FECACA] hover:bg-[#FEF2F2] disabled:cursor-not-allowed disabled:opacity-35"
            >
              <Square className="h-3 w-3 shrink-0 fill-current" />
              <span className="hidden 2xl:inline">{t.stop}</span>
            </button>
          </div>
        )}

        <button
          type="button"
          onClick={onOpenFirmware}
          title={t.firmwareTitle}
          className="flex h-8 shrink-0 items-center gap-1 rounded-md px-2 text-xs font-medium whitespace-nowrap text-[#4A4F4C] transition hover:bg-[#F1F3EF] hover:text-[#141615]"
        >
          <Zap className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden sm:inline xl:hidden 2xl:inline">{t.firmware}</span>
        </button>
      </div>

      {/* Right: View Mode (Blocks / Split / Wokwi), Language & Panels */}
      <div className="order-2 ml-auto flex shrink-0 items-center gap-1 xl:order-3 xl:ml-0">
        <div
          className="flex h-7 shrink-0 items-center rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-0.5 text-[11px] font-medium"
          title={
            language === 'en'
              ? 'Switch workspace view: Blocks / Split / Wokwi Circuit'
              : 'Chuyển chế độ hiển thị: Khối lệnh / Song song / Bàn mạch Wokwi'
          }
        >
          <button
            type="button"
            onClick={() => onViewModeChange('blocks')}
            className={`flex items-center gap-1 rounded px-1.5 py-0.5 whitespace-nowrap transition ${
              viewMode === 'blocks'
                ? 'bg-white font-semibold text-[#141615] ring-1 ring-[#D8DCD6]'
                : 'text-[#6B726E] hover:text-[#141615]'
            }`}
          >
            <Blocks className="h-3 w-3 shrink-0" />
            <span className="hidden md:inline xl:hidden 2xl:inline">
              {language === 'en' ? 'Blocks' : 'Khối'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('split')}
            className={`flex items-center gap-1 rounded px-1.5 py-0.5 whitespace-nowrap transition ${
              viewMode === 'split'
                ? 'bg-white font-semibold text-[#0F766E] ring-1 ring-[#D8DCD6]'
                : 'text-[#6B726E] hover:text-[#141615]'
            }`}
          >
            <Columns2 className="h-3 w-3 shrink-0" />
            <span className="hidden md:inline xl:hidden 2xl:inline">
              {language === 'en' ? 'Split' : 'Đôi'}
            </span>
          </button>
          <button
            type="button"
            onClick={() => onViewModeChange('wokwi')}
            className={`flex items-center gap-1 rounded px-1.5 py-0.5 whitespace-nowrap transition ${
              viewMode === 'wokwi'
                ? 'bg-[#1E2024] font-semibold text-white'
                : 'text-[#6B726E] hover:text-[#141615]'
            }`}
          >
            <Cpu className="h-3 w-3 shrink-0" />
            <span>Wokwi</span>
          </button>
        </div>

        <span className="mx-0.5 h-4 w-px shrink-0 bg-[#E2E5E0]" aria-hidden="true" />

        <div
          className="flex h-7 shrink-0 items-center rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-0.5 text-[11px] font-semibold"
          title={t.langToggleTitle}
        >
          <button
            type="button"
            onClick={() => onLanguageChange('vi')}
            className={`rounded px-1.5 py-0.5 transition ${
              language === 'vi' ? 'bg-white text-[#141615] ring-1 ring-[#D8DCD6]' : 'text-[#6B726E] hover:text-[#141615]'
            }`}
          >
            VI
          </button>
          <button
            type="button"
            onClick={() => onLanguageChange('en')}
            className={`rounded px-1.5 py-0.5 transition ${
              language === 'en' ? 'bg-white text-[#141615] ring-1 ring-[#D8DCD6]' : 'text-[#6B726E] hover:text-[#141615]'
            }`}
          >
            EN
          </button>
        </div>

        <span className="mx-0.5 h-4 w-px shrink-0 bg-[#E2E5E0]" aria-hidden="true" />

        <button
          type="button"
          onClick={onToggleWiringPanel}
          className={`flex h-7 shrink-0 items-center gap-1 rounded px-2 text-xs font-medium whitespace-nowrap transition ${
            showWiringPanel
              ? 'bg-[#E6F4F1] font-semibold text-[#0F766E] ring-1 ring-[#99DCD2]'
              : 'text-[#6B726E] hover:bg-[#F5F6F4] hover:text-[#141615]'
          }`}
          title={language === 'en' ? 'Show / Hide Circuit Wiring Diagram' : 'Ẩn / Hiện Sơ đồ đấu nối mạch'}
        >
          <Cable className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden 2xl:inline">{language === 'en' ? 'Wiring' : 'Sơ đồ'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleCodePanel}
          className={`flex h-7 shrink-0 items-center gap-1 rounded px-2 text-xs font-medium whitespace-nowrap transition ${
            showCodePanel
              ? 'bg-[#E6F4F1] font-semibold text-[#0F766E] ring-1 ring-[#99DCD2]'
              : 'text-[#6B726E] hover:bg-[#F5F6F4] hover:text-[#141615]'
          }`}
          title={t.pythonToggleTitle}
        >
          <Code2 className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden 2xl:inline">{board.codeTarget === 'arduino-cpp' ? 'C++' : 'Python'}</span>
        </button>

        <button
          type="button"
          onClick={onToggleSerialMonitor}
          className={`flex h-7 shrink-0 items-center gap-1 rounded px-2 text-xs font-medium whitespace-nowrap transition ${
            showSerialMonitor
              ? 'bg-[#E6F4F1] font-semibold text-[#0F766E] ring-1 ring-[#99DCD2]'
              : 'text-[#6B726E] hover:bg-[#F5F6F4] hover:text-[#141615]'
          }`}
          title={t.serialToggleTitle}
        >
          <Terminal className="h-3.5 w-3.5 shrink-0" />
          <span className="hidden 2xl:inline">Serial</span>
        </button>
      </div>
    </header>
  );
}
