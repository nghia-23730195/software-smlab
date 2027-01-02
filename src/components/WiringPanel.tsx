import { LightPinLabels } from './LightPinLabels';
import { Download, Maximize2, Minimize2, X } from 'lucide-react';
import { useMemo, useRef, useState } from 'react';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import { extractWiringConnections, type ConnectedModule } from '../wiring/extractConnections';
import {
  buildAutoLayoutParts,
  getWokwiBoardTag,
  resolveMcuElementPin,
  resolveModuleElementPin,
} from '../wokwi/partMapper';
import { routeJumper, type Body } from '../wokwi/routeJumper';
import { getCustomBreakoutGeometry, getWokwiGeometry } from '../wokwi/wokwiGeometry';
import { CustomBreakoutSvgContent } from './CustomBreakoutSvg';
import { partPreview } from './partPreview';

interface WiringPanelProps {
  language: Language;
  board: BoardConfig;
  projectName: string;
  workspaceState: Record<string, unknown>;
  onCloseMobile?: () => void;
}

interface SchematicSvgProps {
  board: BoardConfig;
  modules: ConnectedModule[];
  directEcho?: readonly string[];
  hoveredId: string | null;
  onHover: (id: string | null) => void;
  svgRef?: React.RefObject<SVGSVGElement | null>;
}

const LABEL_H = 20;

function truncateLabel(text: string, maxChars: number): string {
  return text.length > maxChars ? `${text.slice(0, maxChars - 1)}…` : text;
}

export function SchematicSvg({
  board,
  modules,
  hoveredId,
  onHover,
  svgRef,
  directEcho = [],
}: SchematicSvgProps) {
  const scene = useMemo(() => {
    const mcuTag = getWokwiBoardTag(board);
    const mcuGeom = getWokwiGeometry(mcuTag);
    const mcuPos = { x: 28, y: 24 };
    const minSlotX = Math.max(205, mcuPos.x + mcuGeom.width + 64);

    const autoParts = buildAutoLayoutParts(modules, undefined, minSlotX);
    const builtinModules = modules.filter((m) => m.id === 'builtin_led');

    const bodies = new Map<string, Body>();
    bodies.set('__mcu__', {
      x: mcuPos.x,
      y: mcuPos.y + LABEL_H,
      width: mcuGeom.width,
      height: mcuGeom.height,
    });

    const renderedParts = autoParts.map((part) => {
      const breakoutGeom = part.isCustomBreakout
        ? getCustomBreakoutGeometry(part.breakoutPins ?? [])
        : null;
      const wokwiGeom = breakoutGeom ? null : getWokwiGeometry(part.tag);
      const width = breakoutGeom ? breakoutGeom.width : (wokwiGeom?.width ?? 140);
      const height = breakoutGeom
        ? breakoutGeom.height
        : (wokwiGeom?.height ?? 96) + (wokwiGeom?.imageYOffset ?? 0);
      const pins = breakoutGeom ? breakoutGeom.pinInfo : (wokwiGeom?.pins ?? []);
      const imageYOffset = wokwiGeom?.imageYOffset ?? 0;

      bodies.set(part.id, {
        x: part.x,
        y: part.y + LABEL_H,
        width,
        height,
      });

      return {
        part,
        mod: part.sourceModule!,
        width,
        height,
        imageYOffset,
        pins,
      };
    });

    const obstacles = [...bodies.values()].map((b) => ({
      ...b,
      y: b.y - LABEL_H,
      height: b.height + LABEL_H,
    }));

    interface RoutedWire {
      id: string;
      modId: string;
      color: string;
      modulePin: string;
      mcuPin: string;
      x1: number;
      y1: number;
      x2: number;
      y2: number;
      path: string;
      hasEchoDivider: boolean;
    }

    const routedWires: RoutedWire[] = [];
    let lane = 0;

    for (const item of renderedParts) {
      let sigIdx = 0;
      item.mod.wires.forEach((w, idx) => {
        const mcuPin = resolveMcuElementPin(mcuGeom.pins, w.mcuPin, w.role);
        const modPin = resolveModuleElementPin(item.pins, w, w.role === 'signal' ? sigIdx++ : 0);
        if (!mcuPin || !modPin) return;

        const start = { x: mcuPos.x + mcuPin.x, y: mcuPos.y + LABEL_H + mcuPin.y };
        const end = { x: item.part.x + modPin.x, y: item.part.y + LABEL_H + modPin.y };
        const path = routeJumper(
          start,
          end,
          bodies.get('__mcu__')!,
          bodies.get(item.part.id)!,
          obstacles,
          lane++,
          LABEL_H,
        );
        const hasEchoDivider =
          item.mod.blockType === 'esp32_ultrasonic_read' &&
          w.modulePin === 'ECHO' &&
          !directEcho.includes(item.mod.id) &&
          board.group !== 'arduino';

        routedWires.push({
          id: `${item.part.id}-w-${idx}`,
          modId: item.mod.id,
          color: w.color,
          modulePin: w.modulePin,
          mcuPin: w.mcuPin,
          x1: start.x,
          y1: start.y,
          x2: end.x,
          y2: end.y,
          path,
          hasEchoDivider,
        });
      });
    }

    const maxBodyRight = Math.max(
      mcuPos.x + mcuGeom.width + 36,
      ...renderedParts.map((p) => p.part.x + p.width + 36),
      460,
    );
    const maxCircuitBottom = Math.max(
      mcuPos.y + LABEL_H + mcuGeom.height + 28,
      ...renderedParts.map((p) => p.part.y + LABEL_H + p.height + 34),
      220,
    );

    // Compact schematic net legend rows at the bottom of the SVG so exported .svg files
    // and static readers see both the exact Wokwi components AND every pin label clearly.
    const legendTop = maxCircuitBottom + 10;
    const legendRowH = 38;
    const totalW = Math.round(maxBodyRight);
    const totalH = Math.round(
      modules.length > 0 ? legendTop + modules.length * legendRowH + 14 : maxCircuitBottom + 12,
    );

    return {
      mcuTag,
      mcuGeom,
      mcuPos,
      renderedParts,
      builtinModules,
      routedWires,
      legendTop,
      legendRowH,
      totalW,
      totalH,
    };
  }, [board, modules, directEcho]);

  const mcuPreview = partPreview(scene.mcuTag);

  return (
    <svg
      ref={svgRef}
      viewBox={`0 0 ${scene.totalW} ${scene.totalH}`}
      className="h-auto w-full select-none"
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect x="0" y="0" width={scene.totalW} height={scene.totalH} fill="#1E2024" rx="8" />

      {/* Synchronized Wokwi Workbench dot grid */}
      <defs>
        <pattern id="smlab-wiring-grid" width="18" height="18" patternUnits="userSpaceOnUse">
          <circle cx="2" cy="2" r="0.9" fill="#32363E" />
        </pattern>
      </defs>
      <rect x="0" y="0" width={scene.totalW} height={scene.totalH} fill="url(#smlab-wiring-grid)" rx="8" />

      {/* Orthogonal Jumper Wires routed directly between true Wokwi component pins */}
      {scene.routedWires.map((w) => {
        const isDimmed = hoveredId !== null && hoveredId !== w.modId;
        const isHighlighted = hoveredId === w.modId;
        return (
          <g key={w.id} opacity={isDimmed ? 0.2 : 1}>
            <path
              d={w.path}
              fill="none"
              stroke="#141619"
              strokeWidth={isHighlighted ? 5.2 : 4.2}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            <path
              d={w.path}
              fill="none"
              stroke={w.color}
              strokeWidth={isHighlighted ? 3.2 : 2.3}
              strokeLinecap="round"
              strokeLinejoin="round"
            />
            {w.hasEchoDivider && (
              <g transform={`translate(${w.x2 - 22} ${w.y2 + 8})`}>
                <rect
                  x="0"
                  y="0"
                  width="64"
                  height="15"
                  rx="3"
                  fill="#111315"
                  stroke={w.color}
                  strokeWidth="1"
                />
                <text
                  x="32"
                  y="10.5"
                  textAnchor="middle"
                  fill="#F8FAFC"
                  fontSize="7.5"
                  fontFamily="JetBrains Mono, monospace"
                >
                  2×10kΩ → 3.3V
                </text>
              </g>
            )}
          </g>
        );
      })}

      {/* Microcontroller Board (exact same Wokwi board illustration & scale as WokwiWorkbench) */}
      <g>
        <rect
          x={scene.mcuPos.x}
          y={scene.mcuPos.y}
          width={Math.max(scene.mcuGeom.width, 112)}
          height={16}
          rx="4"
          fill="#2B3038"
          stroke="#3F4652"
          strokeWidth="0.8"
        />
        <text
          x={scene.mcuPos.x + 6}
          y={scene.mcuPos.y + 11.2}
          fill="#F1F5F9"
          fontSize="9"
          fontWeight="600"
          fontFamily="JetBrains Mono, monospace"
        >
          {truncateLabel(board.shortName, 22)}
        </text>
        {mcuPreview && (
          <image
            href={mcuPreview}
            x={scene.mcuPos.x}
            y={scene.mcuPos.y + LABEL_H}
            width={scene.mcuGeom.width}
            height={scene.mcuGeom.height}
          />
        )}
      </g>

      {/* Connected Modules (exact same Wokwi component stills / CustomBreakoutSvg as WokwiWorkbench) */}
      {scene.renderedParts.map(({ part, mod, width, height, imageYOffset, pins }) => {
        const isHighlighted = hoveredId === mod.id;
        const isDimmed = hoveredId !== null && hoveredId !== mod.id;
        const preview = part.isCustomBreakout ? undefined : partPreview(part.tag);
        const pillW = Math.max(width, Math.min(168, mod.title.length * 5.6 + 14));

        return (
          <g
            key={`part-${part.id}`}
            opacity={isDimmed ? 0.38 : 1}
            onMouseEnter={() => onHover(mod.id)}
            onMouseLeave={() => onHover(null)}
            className="cursor-pointer"
          >
            <title>{mod.title}</title>
            {isHighlighted && (
              <rect
                x={part.x - 5}
                y={part.y - 3}
                width={Math.max(width, pillW) + 10}
                height={LABEL_H + height + 8}
                rx="7"
                fill="none"
                stroke="#14B8A6"
                strokeWidth="1.6"
                strokeDasharray="4 3"
              />
            )}
            <rect
              x={part.x}
              y={part.y}
              width={pillW}
              height={16}
              rx="4"
              fill={isHighlighted ? '#0F766E' : '#2B3038'}
              stroke={isHighlighted ? '#2DD4BF' : '#3F4652'}
              strokeWidth="0.8"
            />
            <text
              x={part.x + 6}
              y={part.y + 11.2}
              fill="#F8FAFC"
              fontSize="8.8"
              fontWeight="600"
              fontFamily="IBM Plex Sans, sans-serif"
            >
              {truncateLabel(mod.title, 26)}
            </text>

            {preview ? (
              <image
                href={preview}
                x={part.x}
                y={part.y + LABEL_H + imageYOffset}
                width={width}
                height={height - imageYOffset}
              />
            ) : (
              <g transform={`translate(${part.x}, ${part.y + LABEL_H})`}>
                <CustomBreakoutSvgContent
                  title={mod.title}
                  sourceModule={mod}
                  pins={part.breakoutPins ?? mod.wires.map((w) => w.modulePin)}
                />
              </g>
            )}
            {part.tag === 'wokwi-photoresistor-sensor' && (
              <g transform={`translate(${part.x}, ${part.y + LABEL_H})`}><LightPinLabels pins={pins} /></g>
            )}
          </g>
        );
      })}

      {/* Built-in Onboard LED note if present */}
      {scene.builtinModules.map((mod) => (
        <g key={mod.id}>
          <title>{mod.title}</title>
        </g>
      ))}

      {/* Pin Terminal Pads drawn on top of component pins so connection points are unmistakable */}
      {scene.routedWires.map((w) => {
        const isDimmed = hoveredId !== null && hoveredId !== w.modId;
        return (
          <g key={`term-${w.id}`} opacity={isDimmed ? 0.25 : 1}>
            <circle cx={w.x1} cy={w.y1} r="3.1" fill={w.color} stroke="#FFFFFF" strokeWidth="1.1" />
            <circle cx={w.x2} cy={w.y2} r="3.1" fill={w.color} stroke="#FFFFFF" strokeWidth="1.1" />
          </g>
        );
      })}

      {/* Exportable Pinout Callout Strip (synchronizes pin names inside the SVG & exported .svg) */}
      {modules.length > 0 && (
        <g transform={`translate(14, ${scene.legendTop})`}>
          <line
            x1="0"
            y1="-4"
            x2={scene.totalW - 28}
            y2="-4"
            stroke="#2E333B"
            strokeWidth="1"
          />
          {modules.map((mod, rowIdx) => {
            const y = rowIdx * scene.legendRowH + 4;
            const isHighlighted = hoveredId === mod.id;
            const wireSummary = mod.wires
              .map((w) => {
                const pinLabel =
                  mod.blockType === 'esp32_servo_angle' && w.role === 'power'
                    ? 'VCC (+)'
                    : mod.blockType === 'esp32_servo_angle' && w.role === 'ground'
                      ? 'GND (-)'
                      : w.modulePin;
                return `${pinLabel} → ${w.mcuPin}`;
              })
              .join('   ·   ');

            return (
              <g
                key={`legend-${mod.id}`}
                transform={`translate(0, ${y})`}
                onMouseEnter={() => onHover(mod.id)}
                onMouseLeave={() => onHover(null)}
                className="cursor-pointer"
              >
                <rect
                  x="0"
                  y="0"
                  width={scene.totalW - 28}
                  height={32}
                  rx="5"
                  fill={isHighlighted ? '#153331' : '#25282E'}
                  stroke={isHighlighted ? '#14B8A6' : '#343942'}
                  strokeWidth="1"
                />
                <text
                  x="10"
                  y="13"
                  fill="#F8FAFC"
                  fontSize="9.2"
                  fontWeight="600"
                  fontFamily="IBM Plex Sans, sans-serif"
                >
                  {mod.title}
                </text>
                <text
                  x="10"
                  y="25.5"
                  fill="#CBD5E1"
                  fontSize="8.8"
                  fontFamily="JetBrains Mono, monospace"
                >
                  {wireSummary}
                </text>
              </g>
            );
          })}
        </g>
      )}
    </svg>
  );
}

export function ModuleDiagram({
  language,
  ...props
}: SchematicSvgProps & { language: Language }) {
  const [direct, setDirect] = useState<string[]>([]);
  const ultrasonic = props.modules.filter(
    (m) => m.illustration === 'ultrasonic' && props.board.group !== 'arduino',
  );
  return (
    <>
      {ultrasonic.map((m) => (
        <label key={m.id} className="mb-2 flex items-center gap-2 text-xs">
          <input
            type="checkbox"
            checked={direct.includes(m.id)}
            onChange={(event) => {
              const checked = event.currentTarget.checked;
              setDirect((previous) =>
                checked ? [...previous, m.id] : previous.filter((id) => id !== m.id),
              );
            }}
          />
          {language === 'vi'
            ? 'Module cấp 5 V có ECHO đã hạ xuống 3,3 V'
            : '5 V module with onboard 3.3 V ECHO output'}
          {' · '}
          {m.wires.find((w) => w.modulePin === 'ECHO')?.mcuPin}
        </label>
      ))}
      <SchematicSvg {...props} directEcho={direct} />
    </>
  );
}

export function WiringPanel({
  language,
  board,
  projectName,
  workspaceState,
  onCloseMobile,
}: WiringPanelProps) {
  const isEn = language === 'en';
  const [hoveredId, setHoveredId] = useState<string | null>(null);
  const [expanded, setExpanded] = useState<boolean>(false);
  const svgRef = useRef<SVGSVGElement | null>(null);

  const modules = useMemo(
    () => extractWiringConnections(workspaceState, board, language),
    [workspaceState, board, language],
  );

  const handleDownloadSvg = () => {
    const svgEl = svgRef.current;
    if (!svgEl) return;
    const raw = new XMLSerializer().serializeToString(svgEl);
    const blob = new Blob([raw], { type: 'image/svg+xml;charset=utf-8' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `${projectName.replace(/[^a-zA-Z0-9_-]+/g, '_') || 'circuit'}-wiring.svg`;
    a.click();
    URL.revokeObjectURL(url);
  };

  const renderContent = (isModal: boolean) => (
    <div className="flex h-full w-full flex-col bg-white">
      {/* Header */}
      <div className="flex h-10 shrink-0 items-center justify-between border-b border-[#E2E5E0] bg-[#FAFBF9] px-3">
        <div className="flex items-center gap-2">
          <span className="text-xs font-semibold text-[#141615]">
            {isEn ? 'Circuit Wiring Diagram' : 'Sơ đồ đấu nối mạch'}
          </span>
          <span className="rounded border border-[#E2E5E0] bg-white px-1.5 py-0.5 font-mono text-[10px] text-[#5C615E]">
            {modules.length} {isEn ? 'modules' : 'linh kiện'}
          </span>
        </div>

        <div className="flex items-center gap-1">
          {modules.length > 0 && (
            <button
              type="button"
              onClick={handleDownloadSvg}
              title={isEn ? 'Download SVG Wiring Diagram' : 'Tải sơ đồ mạch (.svg)'}
              className="flex items-center gap-1 rounded px-2 py-1 font-mono text-xs font-medium text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
            >
              <Download className="h-3.5 w-3.5" />
              <span>.svg</span>
            </button>
          )}
          <button
            type="button"
            onClick={() => setExpanded(!isModal)}
            title={
              isModal
                ? isEn
                  ? 'Exit fullscreen'
                  : 'Thu nhỏ'
                : isEn
                  ? 'Expand diagram'
                  : 'Phóng to sơ đồ'
            }
            className="rounded p-1 text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
          >
            {isModal ? <Minimize2 className="h-3.5 w-3.5" /> : <Maximize2 className="h-3.5 w-3.5" />}
          </button>
          {onCloseMobile && !isModal && (
            <button
              type="button"
              onClick={onCloseMobile}
              className="rounded p-1 text-[#4A4F4C] hover:bg-[#EEF0EC] lg:hidden"
            >
              <X className="h-3.5 w-3.5" />
            </button>
          )}
        </div>
      </div>

      {modules.length === 0 ? (
        <div className="flex flex-1 flex-col items-center justify-center p-6 text-center">
          <p className="text-xs font-medium text-[#141615]">
            {isEn
              ? 'No hardware blocks in workspace yet'
              : 'Chưa có khối phần cứng nào trên vùng làm việc'}
          </p>
          <p className="mt-1 max-w-xs text-xs leading-relaxed text-[#5C615E]">
            {isEn
              ? 'Drag any LED, Sensor, Servo, OLED, or LCD block onto the canvas — the wiring schematic and pin table will generate automatically.'
              : 'Hãy kéo bất kỳ khối LED, Cảm biến, Servo, OLED hoặc LCD nào vào vùng lập trình — sơ đồ nối dây và bảng chân cắm sẽ tự động vẽ theo thời gian thực.'}
          </p>
        </div>
      ) : (
        <div
          className={`min-h-0 flex-1 overflow-y-auto ${
            isModal ? 'grid gap-0 lg:grid-cols-5' : 'space-y-0'
          }`}
        >
          {/* SVG Diagram (100% synchronized with Wokwi Simulator visuals & pinout) */}
          <div
            className={`border-b border-[#E2E5E0] bg-[#FAFBF9] p-2.5 ${
              isModal ? 'lg:col-span-3 lg:border-r lg:border-b-0' : ''
            }`}
          >
            <ModuleDiagram
              language={language}
              board={board}
              modules={modules}
              hoveredId={hoveredId}
              onHover={setHoveredId}
              svgRef={isModal ? undefined : svgRef}
            />

            {/* Legend */}
            <div className="mt-2 flex flex-wrap items-center gap-3 px-1 font-mono text-[10px] text-[#5C615E]">
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#DC2626]" /> VCC (3.3V / 5V)
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#334155]" /> GND
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#0284C7]" /> SDA
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#7C3AED]" /> SCL
              </span>
              <span className="flex items-center gap-1">
                <span className="h-2 w-2 rounded-full bg-[#0F766E]" />{' '}
                {isEn ? 'Signal' : 'Tín hiệu'}
              </span>
            </div>
          </div>

          {/* Pin-by-Pin Checklist Table */}
          <div className={`divide-y divide-[#ECEEE9] ${isModal ? 'lg:col-span-2 lg:overflow-y-auto' : ''}`}>
            <div className="bg-[#FAFBF9] px-3 py-2 text-[11px] font-semibold tracking-wider text-[#5C615E] uppercase">
              {isEn ? 'Pin-by-Pin Wiring Checklist' : 'Bảng kiểm tra đấu dây chi tiết'}
            </div>

            {modules.map((mod) => (
              <div
                key={`table-${mod.id}`}
                onMouseEnter={() => setHoveredId(mod.id)}
                onMouseLeave={() => setHoveredId(null)}
                className={`px-3 py-2.5 text-xs transition ${
                  hoveredId === mod.id ? 'bg-[#F1FAF4]/60' : 'bg-white hover:bg-[#FAFBF9]'
                }`}
              >
                <div className="flex items-center justify-between gap-2">
                  <span className="font-semibold text-[#141615]">{mod.title}</span>
                  <span className="font-mono text-[10px] text-[#5C615E]">{mod.supply}</span>
                </div>

                <div className="mt-1.5 grid grid-cols-2 gap-1">
                  {mod.wires.map((w, idx) => (
                    <div
                      key={idx}
                      className="flex items-center justify-between rounded border border-[#ECEEE9] bg-[#FAFBF9] px-2 py-1 font-mono text-[11px]"
                    >
                      <span className="flex items-center gap-1.5 text-[#2F3331]">
                        <span
                          className="h-2 w-2 shrink-0 rounded-full"
                          style={{ backgroundColor: w.color }}
                        />
                        {w.modulePin}
                      </span>
                      <span className="font-semibold text-[#141615]">{w.mcuPin}</span>
                    </div>
                  ))}
                </div>

                <p className="mt-1.5 text-[11px] leading-relaxed text-[#5C615E]">{mod.note}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );

  return (
    <>
      <aside className="flex h-full w-full flex-col border-l border-[#E2E5E0] bg-white">
        {renderContent(false)}
      </aside>

      {expanded && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/50 p-4">
          <div className="flex h-[88vh] w-full max-w-5xl overflow-hidden rounded-lg border border-[#D8DCD6] bg-white">
            {renderContent(true)}
          </div>
        </div>
      )}
    </>
  );
}
