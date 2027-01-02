import { LightPinLabels } from './LightPinLabels';
import { CustomBreakoutSvgContent } from './CustomBreakoutSvg';
import type { ConnectedModule } from '../wiring/extractConnections';
import { routeJumper, type Body } from '../wokwi/routeJumper';
import { getCustomBreakoutGeometry, getWokwiGeometry } from '../wokwi/wokwiGeometry';
import '@wokwi/elements';
import type { ElementPin } from '@wokwi/elements';
import {
  Maximize,
  Play,
  Plus,
  RotateCcw,
  Sliders,
  Square,
  Trash2,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import { extractWiringConnections, formatMcuPin } from '../wiring/extractConnections';
import {
  BlocklyCircuitSimulator,
  type OledDrawOp,
  type SimulatedSensorEnvironment,
} from '../wokwi/blockSimulator';
import {
  buildAutoLayoutParts,
  partSize,
  getWokwiBoardTag,
  resolveMcuElementPin,
  resolveModuleElementPin,
  WOKWI_PART_CATALOG,
  type CatalogPartDef,
  type WokwiPartInstance,
  type WokwiWireConnection,
} from '../wokwi/partMapper';

interface WokwiWorkbenchProps {
  language: Language;
  board: BoardConfig;
  workspaceState: Record<string, unknown>;
  /** Changes whenever another program is opened: stops the simulation and shows the whole circuit. */
  programKey: number;
  onSerialOutput: (text: string) => void;
  onBlockStart?: (blockId: string | null) => void;
}

const WIRE_PALETTE = [
  { name: 'Green', hex: '#22C55E' },
  { name: 'Red', hex: '#EF4444' },
  { name: 'Black', hex: '#52525B' },
  { name: 'Blue', hex: '#3B82F6' },
  { name: 'Gold', hex: '#F59E0B' },
  { name: 'Purple', hex: '#A855F7' },
  { name: 'Cyan', hex: '#06B6D4' },
];

interface WokwiDomElement extends HTMLElement {
  pinInfo?: ElementPin[];
  updateComplete?: Promise<boolean>;
  led1?: boolean;
  led13?: boolean;
  ledPower?: boolean;
  ledDO?: boolean;
  value?: boolean | number;
  brightness?: number;
  angle?: number;
  pressed?: boolean;
  text?: string;
  backlight?: boolean;
  pins?: string;
  imageData?: ImageData;
  redraw?: () => void;
  hasSignal?: boolean;
  ledRed?: number;
  ledGreen?: number;
  ledBlue?: number;
  pixels?: number;
  setPixel?: (pixel: number, color: { r: number; g: number; b: number }) => void;
  reset?: () => void;
}

interface ElementHostProps {
  partId: string;
  tag: string;
  attrs?: Record<string, string>;
  isCustomBreakout?: boolean;
  sourceModule?: ConnectedModule;
  breakoutTitle?: string;
  breakoutPins?: string[];
  activePins?: string[];
  onElementReady: (partId: string, el: WokwiDomElement | null, pins: ElementPin[]) => void;
  onButtonStateChange?: (pressed: boolean) => void;
  onPotChange?: (val: number) => void;
}

function CustomBreakoutPcb({
  partId,
  title,
  sourceModule,
  pins,
  activePins,
  onReady,
}: {
  partId: string;
  title: string;
  sourceModule?: ConnectedModule;
  pins: string[];
  /** Pins that the running program currently drives. */
  activePins?: string[];
  onReady: (partId: string, el: null, pinInfo: ElementPin[]) => void;
}) {
  const { width, height, pinInfo } = useMemo(() => getCustomBreakoutGeometry(pins), [pins]);

  useEffect(() => {
    onReady(partId, null, pinInfo);
  }, [partId, pinInfo, onReady]);

  return (
    <svg width={width} height={height} viewBox={`0 0 ${width} ${height}`} className="block select-none">
      <CustomBreakoutSvgContent
        title={title}
        sourceModule={sourceModule}
        pins={pins}
        activePins={activePins}
      />
    </svg>
  );
}

function WokwiElementHost({
  partId,
  tag,
  attrs,
  isCustomBreakout,
  sourceModule,
  breakoutTitle,
  breakoutPins,
  activePins,
  onElementReady,
  onButtonStateChange,
  onPotChange,
}: ElementHostProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (isCustomBreakout) return;
    const container = hostRef.current;
    if (!container) return;

    container.innerHTML = '';
    const el = document.createElement(tag) as WokwiDomElement;
    if (attrs) {
      for (const [k, v] of Object.entries(attrs)) {
        el.setAttribute(k, v);
        if (k === 'pins') el.pins = v;
      }
    }
    container.appendChild(el);

    let cancelled = false;

    const syncPins = async () => {
      try {
        await customElements.whenDefined(tag);
        if (el.updateComplete) await el.updateComplete;
      } catch {
        // ignore
      }
      if (!cancelled) {
        onElementReady(partId, el, el.pinInfo ?? []);
      }
    };
    void syncPins();

    const handleBtnDown = () => onButtonStateChange?.(true);
    const handleBtnUp = () => onButtonStateChange?.(false);
    const handlePotInput = () => {
      if (typeof el.value === 'number') {
        onPotChange?.(el.value);
      }
    };

    if (tag.includes('pushbutton')) {
      el.addEventListener('button-press', handleBtnDown);
      el.addEventListener('button-release', handleBtnUp);
      el.addEventListener('pointerdown', handleBtnDown);
      el.addEventListener('pointerup', handleBtnUp);
      el.addEventListener('pointerleave', handleBtnUp);
    }
    if (tag.includes('potentiometer')) {
      el.addEventListener('input', handlePotInput);
    }

    return () => {
      cancelled = true;
      if (tag.includes('pushbutton')) {
        el.removeEventListener('button-press', handleBtnDown);
        el.removeEventListener('button-release', handleBtnUp);
        el.removeEventListener('pointerdown', handleBtnDown);
        el.removeEventListener('pointerup', handleBtnUp);
        el.removeEventListener('pointerleave', handleBtnUp);
      }
      if (tag.includes('potentiometer')) {
        el.removeEventListener('input', handlePotInput);
      }
      onElementReady(partId, null, []);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [partId, tag, isCustomBreakout, JSON.stringify(attrs ?? {})]);

  if (isCustomBreakout) {
    return (
      <CustomBreakoutPcb
        partId={partId}
        sourceModule={sourceModule}
        title={breakoutTitle ?? 'Sensor'}
        pins={breakoutPins ?? ['VCC', 'GND', 'SIG']}
        activePins={activePins}
        onReady={onElementReady}
      />
    );
  }

  return <div ref={hostRef} className="inline-block select-none" />;
}

export function WokwiWorkbench({
  language,
  board,
  workspaceState,
  programKey,
  onSerialOutput,
  onBlockStart,
}: WokwiWorkbenchProps) {
  const isEn = language === 'en';
  const mcuTag = useMemo(() => getWokwiBoardTag(board), [board]);

  const [mcuPos, setMcuPos] = useState<{ x: number; y: number }>({ x: 32, y: 40 });
  const [autoParts, setAutoParts] = useState<WokwiPartInstance[]>([]);
  const [extraParts, setExtraParts] = useState<WokwiPartInstance[]>([]);
  const [manualWires, setManualWires] = useState<WokwiWireConnection[]>([]);

  const [zoom, setZoom] = useState<number>(1);
  const [pan, setPan] = useState<{ x: number; y: number }>({ x: 0, y: 0 });
  const [pinRegistry, setPinRegistry] = useState<Record<string, ElementPin[]>>({});

  const [activeWireColor, setActiveWireColor] = useState<string>('#22C55E');
  const [pendingPin, setPendingPin] = useState<{ partId: string; pinName: string; x: number; y: number } | null>(
    null,
  );
  const [mouseCanvasPos, setMouseCanvasPos] = useState<{ x: number; y: number } | null>(null);
  const [hoveredPinLabel, setHoveredPinLabel] = useState<string | null>(null);

  const [showAddMenu, setShowAddMenu] = useState<boolean>(false);
  const [showSensorDrawer, setShowSensorDrawer] = useState<boolean>(false);

  const [simRunning, setSimRunning] = useState<boolean>(false);
  const [simElapsed, setSimElapsed] = useState<number>(0);
  /** Module pins with a signal while simulating, by part id. */
  const [activePins, setActivePins] = useState<Record<string, string[]>>({});

  const [sensorEnv, setSensorEnv] = useState<SimulatedSensorEnvironment>({
    temperature: 27.5,
    humidity: 64,
    distanceCm: 35,
    lightPercent: 72,
    soilPercent: 55,
    gasPercent: 18,
    motionDetected: false,
    flameDetected: false,
    buttonPressed: false,
    potentiometerRaw: 512,
  });

  const sensorEnvRef = useRef(sensorEnv);
  sensorEnvRef.current = sensorEnv;

  const domRefs = useRef<Map<string, WokwiDomElement>>(new Map());
  const partPositionsRef = useRef<Map<string, { x: number; y: number }>>(new Map());
  const simulatorRef = useRef<BlocklyCircuitSimulator | null>(null);
  const canvasRef = useRef<HTMLDivElement | null>(null);
  const autoPartsRef = useRef<WokwiPartInstance[]>([]);
  autoPartsRef.current = autoParts;

  const dragStateRef = useRef<{
    kind: 'part' | 'pan';
    partId?: string;
    startClientX: number;
    startClientY: number;
    origX: number;
    origY: number;
  } | null>(null);

  // Sync blocks -> auto Wokwi parts while preserving user-dragged coordinates
  const extractedModules = useMemo(
    () => extractWiringConnections(workspaceState, board, language),
    [workspaceState, board, language],
  );

  const minSlotX = useMemo(() => Math.max(205, 32 + getWokwiGeometry(mcuTag).width + 64), [mcuTag]);

  useEffect(() => {
    setAutoParts(buildAutoLayoutParts(extractedModules, partPositionsRef.current, minSlotX));
  }, [extractedModules, minSlotX]);

  // Simulation elapsed timer
  useEffect(() => {
    if (!simRunning) return;
    const t0 = performance.now();
    const id = setInterval(() => {
      setSimElapsed((performance.now() - t0) / 1000);
    }, 100);
    return () => clearInterval(id);
  }, [simRunning]);

  // Stop simulation on unmount
  useEffect(() => {
    const sim = new BlocklyCircuitSimulator();
    simulatorRef.current = sim;
    return () => {
      sim.stop();
    };
  }, []);

  const [bodySizes, setBodySizes] = useState<Record<string, { width: number; height: number }>>({});
  const handleElementReady = useCallback(
    (partId: string, el: WokwiDomElement | null, pins: ElementPin[]) => {
      if (el) {
        domRefs.current.set(partId, el);
        const svgs = el.shadowRoot?.querySelectorAll('svg');
        const svg = svgs && svgs.length > 0 ? svgs[svgs.length - 1] : null;
        const width = svg?.width.baseVal.value || el.offsetWidth;
        const height = svg?.height.baseVal.value || el.offsetHeight;
        setBodySizes(prev => ({ ...prev, [partId]: { width, height } }));
      } else {
        domRefs.current.delete(partId);
      }
      setPinRegistry((prev) => ({ ...prev, [partId]: pins }));
    },
    [],
  );

  const allParts = useMemo(() => [...autoParts, ...extraParts], [autoParts, extraParts]);

  // Drive onboard PWR and DO threshold LEDs on <wokwi-photoresistor-sensor>
  useEffect(() => {
    domRefs.current.forEach((el) => {
      if (el.tagName.toLowerCase() === 'wokwi-photoresistor-sensor') {
        el.ledPower = simRunning;
        el.ledDO = simRunning && sensorEnv.lightPercent >= 50;
      }
    });
  }, [simRunning, sensorEnv.lightPercent, allParts]);

  const getPartPos = useCallback(
    (partId: string): { x: number; y: number } => {
      if (partId === '__mcu__') return mcuPos;
      const found = allParts.find((p) => p.id === partId);
      return found ? { x: found.x, y: found.y } : { x: 0, y: 0 };
    },
    [mcuPos, allParts],
  );

  // Compute auto-wires from Blockly connections using real @wokwi/elements pinInfo!
  const autoWires = useMemo(() => {
    const mcuPins = pinRegistry['__mcu__'] ?? [];
    if (mcuPins.length === 0) return [];

    const wires: Array<WokwiWireConnection & { x1: number; y1: number; x2: number; y2: number }> = [];

    for (const part of autoParts) {
      const mod = part.sourceModule;
      const partPins = pinRegistry[part.id] ?? [];
      if (!mod || partPins.length === 0) continue;

      let sigIdx = 0;
      mod.wires.forEach((w, idx) => {
        const mcuPin = resolveMcuElementPin(mcuPins, w.mcuPin, w.role);
        const modPin = resolveModuleElementPin(partPins, w, w.role === 'signal' ? sigIdx++ : 0);
        if (!mcuPin || !modPin) return;

        wires.push({
          id: `auto-${part.id}-${idx}`,
          fromPartId: '__mcu__',
          fromPin: mcuPin.name,
          toPartId: part.id,
          toPin: modPin.name,
          color: w.color,
          isAuto: true,
          x1: mcuPos.x + mcuPin.x,
          y1: mcuPos.y + mcuPin.y,
          x2: part.x + modPin.x,
          y2: part.y + modPin.y,
        });
      });
    }
    return wires;
  }, [autoParts, pinRegistry, mcuPos]);

  const resolvedManualWires = useMemo(() => {
    return manualWires
      .map((w) => {
        const p1List = pinRegistry[w.fromPartId] ?? [];
        const p2List = pinRegistry[w.toPartId] ?? [];
        const p1 = p1List.find((p) => p.name === w.fromPin);
        const p2 = p2List.find((p) => p.name === w.toPin);
        if (!p1 || !p2) return null;
        const pos1 = getPartPos(w.fromPartId);
        const pos2 = getPartPos(w.toPartId);
        return {
          ...w,
          x1: pos1.x + p1.x,
          y1: pos1.y + p1.y,
          x2: pos2.x + p2.x,
          y2: pos2.y + p2.y,
        };
      })
      .filter((x): x is NonNullable<typeof x> => x !== null);
  }, [manualWires, pinRegistry, getPartPos]);

  // Dragging parts & panning canvas
  const handlePartPointerDown = (e: React.PointerEvent, partId: string) => {
    // Allow interactive controls on pushbuttons and potentiometers without dragging the body when simulating
    const targetTag = (e.target as HTMLElement)?.tagName?.toLowerCase() ?? '';
    if (simRunning && (targetTag.includes('pushbutton') || targetTag.includes('potentiometer'))) {
      return;
    }
    e.stopPropagation();
    const pos = getPartPos(partId);
    dragStateRef.current = {
      kind: 'part',
      partId,
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pos.x,
      origY: pos.y,
    };
  };

  const handleCanvasPointerDown = (e: React.PointerEvent) => {
    if (pendingPin) {
      setPendingPin(null);
      return;
    }
    dragStateRef.current = {
      kind: 'pan',
      startClientX: e.clientX,
      startClientY: e.clientY,
      origX: pan.x,
      origY: pan.y,
    };
  };

  const handleCanvasPointerMove = (e: React.PointerEvent) => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect) {
      setMouseCanvasPos({
        x: (e.clientX - rect.left - pan.x) / zoom,
        y: (e.clientY - rect.top - pan.y) / zoom,
      });
    }

    const drag = dragStateRef.current;
    if (!drag) return;

    const dx = e.clientX - drag.startClientX;
    const dy = e.clientY - drag.startClientY;

    if (drag.kind === 'pan') {
      setPan({ x: drag.origX + dx, y: drag.origY + dy });
      return;
    }

    const nx = Math.round(drag.origX + dx / zoom);
    const ny = Math.round(drag.origY + dy / zoom);
    if (drag.partId === '__mcu__') {
      setMcuPos({ x: nx, y: ny });
    } else if (drag.partId) {
      partPositionsRef.current.set(drag.partId, { x: nx, y: ny });
      setAutoParts((prev) => prev.map((p) => (p.id === drag.partId ? { ...p, x: nx, y: ny } : p)));
      setExtraParts((prev) => prev.map((p) => (p.id === drag.partId ? { ...p, x: nx, y: ny } : p)));
    }
  };

  const handleCanvasPointerUp = () => {
    dragStateRef.current = null;
  };

  const handlePinClick = (e: React.MouseEvent, partId: string, pin: ElementPin) => {
    e.stopPropagation();
    const pos = getPartPos(partId);
    const absX = pos.x + pin.x;
    const absY = pos.y + pin.y + 19;

    if (!pendingPin) {
      setPendingPin({ partId, pinName: pin.name, x: absX, y: absY });
      return;
    }

    if (pendingPin.partId === partId && pendingPin.pinName === pin.name) {
      setPendingPin(null);
      return;
    }

    setManualWires((prev) => [
      ...prev,
      {
        id: `mw-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        fromPartId: pendingPin.partId,
        fromPin: pendingPin.pinName,
        toPartId: partId,
        toPin: pin.name,
        color: activeWireColor,
      },
    ]);
    setPendingPin(null);
  };

  const handleAddCatalogPart = (def: CatalogPartDef) => {
    const idx = extraParts.length;
    const newPart: WokwiPartInstance = {
      id: `user-${def.typeId}-${Date.now()}`,
      tag: def.tag,
      label: def.label[language],
      x: 250 + (idx % 4) * 110,
      y: 120 + Math.floor(idx / 4) * 110,
      attrs: def.attrs,
    };
    setExtraParts((prev) => [...prev, newPart]);
    setShowAddMenu(false);
  };

  const fitToContainer = useCallback(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (!rect || rect.width <= 0) return;
    const maxPartX = allParts.reduce((m, p) => Math.max(m, p.x + partSize(p.tag).width + 5), mcuPos.x + 180);
    const maxPartY = allParts.reduce((m, p) => Math.max(m, p.y + partSize(p.tag).height + 12), mcuPos.y + 235);
    const fitX = (rect.width - 24) / Math.max(300, maxPartX);
    const fitY = (rect.height - 24) / Math.max(240, maxPartY);
    const nextZoom = Math.max(0.55, Math.min(1.05, Number(Math.min(fitX, fitY).toFixed(2))));
    setZoom(nextZoom);
    setPan({ x: 8, y: 6 });
  }, [allParts, mcuPos]);

  // Auto-fit once on initial mount if pane is narrow (e.g. 3-column split mode)
  useEffect(() => {
    const rect = canvasRef.current?.getBoundingClientRect();
    if (rect && rect.width < 520) {
      fitToContainer();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const handleResetLayout = () => {
    partPositionsRef.current.clear();
    setMcuPos({ x: 32, y: 40 });
    setAutoParts(buildAutoLayoutParts(extractedModules, undefined, minSlotX));
    setTimeout(() => fitToContainer(), 20);
  };

  // Paint simulated 128x64 OLED buffer onto <wokwi-ssd1306>
  const paintOledDisplay = useCallback((ops: OledDrawOp[], inverted: boolean) => {
    const offscreen = document.createElement('canvas');
    offscreen.width = 128;
    offscreen.height = 64;
    const ctx = offscreen.getContext('2d');
    if (!ctx) return;

    ctx.fillStyle = inverted ? '#38BDF8' : '#000000';
    ctx.fillRect(0, 0, 128, 64);

    const fg = inverted ? '#000000' : '#38BDF8';
    ctx.fillStyle = fg;
    ctx.strokeStyle = fg;
    ctx.lineWidth = 1;
    ctx.font = '10px "JetBrains Mono", monospace';
    ctx.textBaseline = 'top';

    for (const op of ops) {
      if (op.kind === 'text') {
        ctx.fillText(op.text, op.x, op.y);
      } else if (op.kind === 'line') {
        ctx.beginPath();
        ctx.moveTo(op.x1, op.y1);
        ctx.lineTo(op.x2, op.y2);
        ctx.stroke();
      } else if (op.kind === 'rect') {
        if (op.fill) ctx.fillRect(op.x, op.y, op.w, op.h);
        else ctx.strokeRect(op.x, op.y, op.w, op.h);
      }
    }

    const img = ctx.getImageData(0, 0, 128, 64);
    domRefs.current.forEach((el) => {
      if (el.tagName.toLowerCase() === 'wokwi-ssd1306') {
        el.imageData = img;
        el.redraw?.();
      }
    });
  }, []);

  // Show a pin's signal on every part wired to it
  const drivePin = (pin: string, dutyPercent: number) => {
    const on = dutyPercent > 0;
    const pinLabel = formatMcuPin(pin, board);
    for (const part of autoPartsRef.current) {
      const signals = part.sourceModule?.wires.filter((w) => w.role === 'signal') ?? [];
      const index = signals.findIndex((w) => w.mcuPin === pinLabel);
      if (index < 0) continue;
      const el = domRefs.current.get(part.id);
      if (part.tag === 'wokwi-led' && el) {
        el.value = on;
        el.brightness = Math.max(0.15, dutyPercent / 100);
      } else if (part.tag === 'wokwi-rgb-led' && el) {
        el[(['ledRed', 'ledGreen', 'ledBlue'] as const)[index]] = dutyPercent / 100;
      } else if (part.tag === 'wokwi-buzzer' && el) {
        el.hasSignal = on;
      }
      const name = signals[index].modulePin;
      setActivePins((prev) => {
        const pins = prev[part.id] ?? [];
        if (pins.includes(name) === on) return prev;
        return { ...prev, [part.id]: on ? [...pins, name] : pins.filter((p) => p !== name) };
      });
    }
  };

  const stopSimulation = () => {
    simulatorRef.current?.stop();
    setSimRunning(false);
    setActivePins({});
    domRefs.current.forEach((el, id) => {
      const tag = el.tagName.toLowerCase();
      if (id === '__mcu__') {
        el.ledPower = false;
        el.led1 = false;
        el.led13 = false;
      } else if (tag === 'wokwi-led') el.value = false;
      else if (tag === 'wokwi-buzzer') el.hasSignal = false;
      else if (tag === 'wokwi-photoresistor-sensor') {
        el.ledPower = false;
        el.ledDO = false;
      } else if (tag === 'wokwi-led-ring') el.reset?.();
      else if (tag === 'wokwi-rgb-led') {
        el.ledRed = 0;
        el.ledGreen = 0;
        el.ledBlue = 0;
      }
    });
  };

  // Another program was opened: the running one no longer matches what is on screen
  const shownProgramRef = useRef(programKey);
  const fitPendingRef = useRef(false);
  useEffect(() => {
    if (shownProgramRef.current !== programKey) {
      shownProgramRef.current = programKey;
      fitPendingRef.current = true;
      stopSimulation();
    }
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [programKey]);
  useEffect(() => {
    if (!fitPendingRef.current) return;
    fitPendingRef.current = false;
    fitToContainer();
  }, [autoParts, fitToContainer]);

  // Toggle Live Browser Simulation
  const handleToggleSimulation = () => {
    const sim = simulatorRef.current;
    if (!sim) return;

    if (simRunning) {
      stopSimulation();
      return;
    }

    setSimElapsed(0);
    setSimRunning(true);
    const mcuEl = domRefs.current.get('__mcu__');
    if (mcuEl) {
      mcuEl.ledPower = true;
    }
    onSerialOutput(
      isEn
        ? `\r\n--- [Wokwi Simulator] Started on ${board.shortName} ---\r\n`
        : `\r\n--- [Mô phỏng Wokwi] Bắt đầu chạy trên ${board.shortName} ---\r\n`,
    );

    void sim
      .start(workspaceState, {
        getEnv: () => sensorEnvRef.current,
        onSerialPrint: (line) => onSerialOutput(line),
        onBlockStart,
        onBuiltinLed: (on) => {
          const m = domRefs.current.get('__mcu__');
          if (m) {
            m.led1 = on;
            m.led13 = on;
          }
        },
        onPinOutput: (pin, dutyPercent) => {
          if (pin === board.ledPin) {
            const m = domRefs.current.get('__mcu__');
            if (m) {
              m.led1 = dutyPercent > 0;
              m.led13 = dutyPercent > 0;
            }
          }
          drivePin(pin, dutyPercent);
        },
        onPixels: (pin, index, color) => {
          const ring = domRefs.current.get(`sk6812_${pin}`);
          if (index !== null) ring?.setPixel?.(index, color);
          else for (let i = 0; i < (ring?.pixels ?? 0); i += 1) ring?.setPixel?.(i, color);
        },
        onServoAngle: (pin, angle) => {
          const servoEl = domRefs.current.get(`servo_${pin}`);
          if (servoEl) {
            servoEl.angle = angle;
          } else {
            domRefs.current.forEach((el) => {
              if (el.tagName.toLowerCase() === 'wokwi-servo') el.angle = angle;
            });
          }
        },
        onOledUpdate: paintOledDisplay,
        onLcdUpdate: (lines, backlight, target = 'any') => {
          domRefs.current.forEach((el) => {
            const tag = el.tagName.toLowerCase();
            const match1602 = tag === 'wokwi-lcd1602' && (target === 'any' || target === '1602');
            const match2004 = tag === 'wokwi-lcd2004' && (target === 'any' || target === '2004');
            if (match1602 || match2004) {
              el.backlight = backlight;
              // Every line is padded to the full width; a line break would take up a character cell
              el.text = lines.join('');
            }
          });
        },
      })
      .finally(() => {
        setSimRunning(false);
      });
  };

  const renderPinHotspots = (partId: string, partLabel: string, pos: { x: number; y: number }) => {
    const pins = pinRegistry[partId] ?? [];
    return pins.map((pin) => {
      const isSelected = pendingPin?.partId === partId && pendingPin?.pinName === pin.name;
      return (
        <button
          key={`${partId}-pin-${pin.name}`}
          type="button"
          onMouseEnter={() => setHoveredPinLabel(`${partLabel}: ${pin.name}`)}
          onMouseLeave={() => setHoveredPinLabel(null)}
          onClick={(e) => handlePinClick(e, partId, pin)}
          style={{
            left: `${pos.x + pin.x - 5}px`,
            top: `${pos.y + pin.y - 5}px`,
          }}
          className={`absolute z-20 h-2.5 w-2.5 rounded-full transition ${
            isSelected
              ? 'scale-125 bg-[#22C55E] ring-2 ring-white'
              : 'bg-transparent hover:scale-125 hover:bg-[#22C55E]/80 hover:ring-2 hover:ring-white'
          }`}
          aria-label={`${partLabel} pin ${pin.name}`}
        />
      );
    });
  };

  const paths = useMemo(() => {
    const bodies = new Map<string, Body>();
    for (const part of [{ id: '__mcu__', ...mcuPos, tag: mcuTag }, ...allParts]) {
      const pins = pinRegistry[part.id] ?? [];
      const size = bodySizes[part.id];
      const breakout = 'isCustomBreakout' in part && part.isCustomBreakout;
      const breakoutGeom = breakout ? getCustomBreakoutGeometry(pins.map((p) => p.name)) : null;
      bodies.set(part.id, {
        x: part.x, y: part.y + 19,
        width: breakoutGeom ? breakoutGeom.width : size?.width || Math.max(16, ...pins.map(p => p.x + 5)),
        height: breakoutGeom ? breakoutGeom.height : size?.height || Math.max(16, ...pins.map(p => p.y + 5)),
      });
    }
    const obstacles = [...bodies.values()].map(body => ({
      ...body, y: body.y - 19, height: body.height + 19,
    }));
    return new Map([...autoWires, ...resolvedManualWires].filter(w => bodies.has(w.fromPartId) && bodies.has(w.toPartId)).map((wire, lane) => [
      wire.id, routeJumper({ x: wire.x1, y: wire.y1 + 19 }, { x: wire.x2, y: wire.y2 + 19 },
        bodies.get(wire.fromPartId)!, bodies.get(wire.toPartId)!, obstacles, lane, 19),
    ]));
  }, [mcuPos, mcuTag, allParts, pinRegistry, autoWires, resolvedManualWires, bodySizes]);

  return (
    <section className="relative flex h-full w-full flex-col overflow-hidden bg-[#1E2024] text-white select-none">
      {/* Top Wokwi Workbench Toolbar */}
      <div className="z-30 flex min-h-10 shrink-0 flex-wrap items-center justify-between gap-x-2 gap-y-1.5 border-b border-[#2E3238] bg-[#25282E] px-2.5 py-1.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <button
            type="button"
            onClick={handleToggleSimulation}
            className={`flex h-7 shrink-0 items-center gap-1.5 rounded-md px-2.5 text-xs font-semibold whitespace-nowrap text-white transition ${
              simRunning ? 'bg-[#DC2626] hover:bg-[#B91C1C]' : 'bg-[#16A34A] hover:bg-[#15803D]'
            }`}
          >
            {simRunning ? (
              <Square className="h-3 w-3 fill-current" />
            ) : (
              <Play className="h-3 w-3 fill-current" />
            )}
            <span>
              {simRunning
                ? isEn
                  ? 'Stop Sim'
                  : 'Dừng mô phỏng'
                : isEn
                  ? 'Simulate'
                  : 'Mô phỏng mạch'}
            </span>
          </button>

          {simRunning && (
            <span className="rounded bg-[#181A1E] px-2 py-0.5 font-mono text-[11px] text-[#4ADE80]">
              {simElapsed.toFixed(1)}s
            </span>
          )}

          <div className="relative shrink-0">
            <button
              type="button"
              onClick={() => setShowAddMenu((v) => !v)}
              className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#3B4048] bg-[#2E323A] px-2 text-xs font-medium whitespace-nowrap text-[#E5E7EB] transition hover:bg-[#383D47]"
              title={isEn ? 'Add electronic component' : 'Thêm linh kiện điện tử'}
            >
              <Plus className="h-3.5 w-3.5 shrink-0 text-[#38BDF8]" />
              <span>{isEn ? 'Add Part' : 'Linh kiện'}</span>
            </button>

            {showAddMenu && (
              <div className="absolute top-9 left-0 z-50 max-h-72 w-56 overflow-y-auto rounded-md border border-[#3B4048] bg-[#25282E] py-1 shadow-xl">
                {WOKWI_PART_CATALOG.map((item) => (
                  <button
                    key={item.typeId}
                    type="button"
                    onClick={() => handleAddCatalogPart(item)}
                    className="flex w-full items-center justify-between px-3 py-1.5 text-left text-xs text-[#E5E7EB] hover:bg-[#32363F]"
                  >
                    <span>{item.label[language]}</span>
                    <span className="font-mono text-[10px] text-[#9CA3AF]">+</span>
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSensorDrawer((v) => !v)}
            className={`flex h-7 shrink-0 items-center gap-1 rounded-md border px-2 text-xs font-medium whitespace-nowrap transition ${
              showSensorDrawer
                ? 'border-[#0F766E] bg-[#0F766E]/30 text-[#5EEAD4]'
                : 'border-[#3B4048] bg-[#2E323A] text-[#E5E7EB] hover:bg-[#383D47]'
            }`}
            title={isEn ? 'Adjust simulated sensor values' : 'Chỉnh giá trị giả lập cảm biến'}
          >
            <Sliders className="h-3.5 w-3.5 shrink-0" />
            <span className="hidden sm:inline">{isEn ? 'Sensors' : 'Giá trị CB'}</span>
          </button>
        </div>

        {/* Right: Wire Color Picker + Zoom & Reset */}
        <div className="flex shrink-0 items-center gap-1.5">
          <div className="hidden items-center gap-1 xl:flex" title={isEn ? 'Wire color' : 'Màu dây nối'}>
            {WIRE_PALETTE.map((c) => (
              <button
                key={c.hex}
                type="button"
                onClick={() => setActiveWireColor(c.hex)}
                style={{ backgroundColor: c.hex }}
                className={`h-3.5 w-3.5 rounded-full transition ${
                  activeWireColor === c.hex ? 'scale-115 ring-2 ring-white' : 'opacity-75 hover:opacity-100'
                }`}
                aria-label={c.name}
              />
            ))}
          </div>

          {manualWires.length > 0 && (
            <button
              type="button"
              onClick={() => setManualWires([])}
              title={isEn ? 'Clear custom wires' : 'Xóa dây nối thêm'}
              className="rounded p-1 text-[#9CA3AF] hover:bg-[#32363F] hover:text-white"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </button>
          )}

          <div className="flex items-center rounded border border-[#3B4048] bg-[#1E2024]">
            <button
              type="button"
              onClick={() => setZoom((z) => Math.max(0.5, Number((z - 0.1).toFixed(2))))}
              className="p-1 text-[#D1D5DB] hover:bg-[#32363F]"
              title="Zoom Out"
            >
              <ZoomOut className="h-3.5 w-3.5" />
            </button>
            <span className="px-1.5 font-mono text-[10px] text-[#9CA3AF]">{Math.round(zoom * 100)}%</span>
            <button
              type="button"
              onClick={() => setZoom((z) => Math.min(1.6, Number((z + 0.1).toFixed(2))))}
              className="p-1 text-[#D1D5DB] hover:bg-[#32363F]"
              title="Zoom In"
            >
              <ZoomIn className="h-3.5 w-3.5" />
            </button>
          </div>

          <button
            type="button"
            onClick={fitToContainer}
            title={isEn ? 'Fit circuit to pane width' : 'Thu phóng vừa khung nhìn'}
            className="rounded p-1 text-[#D1D5DB] hover:bg-[#32363F]"
          >
            <Maximize className="h-3.5 w-3.5" />
          </button>

          <button
            type="button"
            onClick={handleResetLayout}
            title={isEn ? 'Reset layout & auto-wire from blocks' : 'Sắp xếp lại mạch theo khối lệnh'}
            className="rounded p-1 text-[#D1D5DB] hover:bg-[#32363F]"
          >
            <RotateCcw className="h-3.5 w-3.5" />
          </button>
        </div>
      </div>

      {/* Simulated Sensor Sliders Drawer */}
      {showSensorDrawer && (
        <div className="z-20 grid grid-cols-2 gap-x-4 gap-y-2 border-b border-[#2E3238] bg-[#22252B] px-4 py-2.5 text-[11px] sm:grid-cols-3">
          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Temp' : 'Nhiệt độ'}</span>
              <strong className="font-mono text-[#5EEAD4]">{sensorEnv.temperature}°C</strong>
            </span>
            <input
              type="range"
              min="-10"
              max="85"
              step="0.5"
              value={sensorEnv.temperature}
              onChange={(e) => setSensorEnv((s) => ({ ...s, temperature: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Humidity' : 'Độ ẩm'}</span>
              <strong className="font-mono text-[#5EEAD4]">{sensorEnv.humidity}%</strong>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={sensorEnv.humidity}
              onChange={(e) => setSensorEnv((s) => ({ ...s, humidity: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Distance' : 'Khoảng cách'}</span>
              <strong className="font-mono text-[#5EEAD4]">{sensorEnv.distanceCm} cm</strong>
            </span>
            <input
              type="range"
              min="2"
              max="300"
              value={sensorEnv.distanceCm}
              onChange={(e) => setSensorEnv((s) => ({ ...s, distanceCm: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Light' : 'Ánh sáng'}</span>
              <strong className="font-mono text-[#5EEAD4]">{sensorEnv.lightPercent}%</strong>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={sensorEnv.lightPercent}
              onChange={(e) => setSensorEnv((s) => ({ ...s, lightPercent: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Soil / Water' : 'Đất / Nước'}</span>
              <strong className="font-mono text-[#5EEAD4]">{sensorEnv.soilPercent}%</strong>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={sensorEnv.soilPercent}
              onChange={(e) => setSensorEnv((s) => ({ ...s, soilPercent: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Gas / Sound / Force' : 'Khí / Âm thanh / Lực'}</span>
              <strong className="font-mono text-[#5EEAD4]">{sensorEnv.gasPercent}%</strong>
            </span>
            <input
              type="range"
              min="0"
              max="100"
              value={sensorEnv.gasPercent}
              onChange={(e) => setSensorEnv((s) => ({ ...s, gasPercent: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <label className="flex flex-col gap-0.5">
            <span className="flex justify-between text-[#D1D5DB]">
              <span>{isEn ? 'Knob / Joystick' : 'Núm xoay / Joystick'}</span>
              <strong className="font-mono text-[#5EEAD4]">
                {Math.round((sensorEnv.potentiometerRaw * 100) / 1023)}%
              </strong>
            </span>
            <input
              type="range"
              min="0"
              max="1023"
              value={sensorEnv.potentiometerRaw}
              onChange={(e) => setSensorEnv((s) => ({ ...s, potentiometerRaw: Number(e.target.value) }))}
              className="accent-[#14B8A6]"
            />
          </label>

          <div className="flex flex-wrap items-center gap-x-3 gap-y-1 pt-2">
            <label className="flex cursor-pointer items-center gap-1.5 text-[#D1D5DB]">
              <input
                type="checkbox"
                checked={sensorEnv.motionDetected}
                onChange={(e) => setSensorEnv((s) => ({ ...s, motionDetected: e.target.checked }))}
                className="accent-[#14B8A6]"
              />
              <span>{isEn ? 'Motion' : 'Chuyển động'}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[#D1D5DB]">
              <input
                type="checkbox"
                checked={sensorEnv.flameDetected}
                onChange={(e) => setSensorEnv((s) => ({ ...s, flameDetected: e.target.checked }))}
                className="accent-[#14B8A6]"
              />
              <span>{isEn ? 'Flame/IR' : 'Lửa/IR'}</span>
            </label>
            <label className="flex cursor-pointer items-center gap-1.5 text-[#D1D5DB]">
              <input
                type="checkbox"
                checked={sensorEnv.buttonPressed}
                onChange={(e) => setSensorEnv((s) => ({ ...s, buttonPressed: e.target.checked }))}
                className="accent-[#14B8A6]"
              />
              <span>{isEn ? 'Button/Touch' : 'Nút/Chạm'}</span>
            </label>
          </div>
        </div>
      )}

      {/* Interactive Wokwi Canvas */}
      <div
        ref={canvasRef}
        onPointerDown={handleCanvasPointerDown}
        onPointerMove={handleCanvasPointerMove}
        onPointerUp={handleCanvasPointerUp}
        style={{
          backgroundImage:
            'radial-gradient(circle, rgba(255,255,255,0.12) 1px, transparent 1px)',
          backgroundSize: `${20 * zoom}px ${20 * zoom}px`,
          backgroundPosition: `${pan.x}px ${pan.y}px`,
        }}
        className="relative min-h-0 flex-1 cursor-grab overflow-hidden active:cursor-grabbing"
      >
        {/* Floating Pin Tooltip Badge */}
        {(hoveredPinLabel || pendingPin) && (
          <div className="pointer-events-none absolute top-2.5 left-3 z-30 rounded border border-[#3B4048] bg-[#141618]/95 px-2.5 py-1 font-mono text-[11px] text-[#E5E7EB]">
            {pendingPin
              ? isEn
                ? `Wiring from ${pendingPin.pinName} — click target pin (or canvas to cancel)`
                : `Đang nối dây từ chân ${pendingPin.pinName} — nhấn vào chân đích (hoặc nhấn nền để hủy)`
              : hoveredPinLabel}
          </div>
        )}

        {/* Zoom & Pan Transform Plane */}
        <div
          style={{
            transform: `translate(${pan.x}px, ${pan.y}px) scale(${zoom})`,
            transformOrigin: '0 0',
          }}
          className="absolute inset-0"
        >
          {/* Microcontroller Board */}
          <div
            onPointerDown={(e) => handlePartPointerDown(e, '__mcu__')}
            style={{ left: `${mcuPos.x}px`, top: `${mcuPos.y}px` }}
            className="absolute z-10 cursor-move"
          >
            <div className="mb-[3px] h-4 leading-4 font-mono text-[10px] font-medium text-[#9CA3AF]">
              {board.shortName}
            </div>
            <WokwiElementHost
              partId="__mcu__"
              tag={mcuTag}
              onElementReady={handleElementReady}
            />
          </div>
          {renderPinHotspots('__mcu__', board.shortName, { x: mcuPos.x, y: mcuPos.y + 19 })}

          {/* Peripheral Components */}
          {allParts.map((part) => (
            <div key={part.id}>
              <div
                onPointerDown={(e) => handlePartPointerDown(e, part.id)}
                style={{ left: `${part.x}px`, top: `${part.y}px` }}
                className="group absolute z-10 cursor-move"
              >
                <div className="mb-[3px] flex h-4 items-center justify-between gap-2 leading-4 font-mono text-[10px] text-[#CBD5E1]">
                  <span className="truncate max-w-[150px]">
                    {(part.tag === 'wokwi-ks2e-m-dc5' || part.sourceModule?.blockType === 'esp32_relay_module') && activePins[part.id]?.length > 0 && (
                      <span className="mr-1 text-[#4ADE80]">●</span>
                    )}
                    {part.label}
                  </span>
                  {part.id.startsWith('user-') && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        setExtraParts((prev) => prev.filter((p) => p.id !== part.id));
                        setManualWires((prev) =>
                          prev.filter((w) => w.fromPartId !== part.id && w.toPartId !== part.id),
                        );
                      }}
                      className="hidden rounded bg-[#DC2626]/80 px-1 text-[9px] text-white group-hover:inline"
                    >
                      ×
                    </button>
                  )}
                </div>
                <WokwiElementHost
                  partId={part.id}
                  tag={part.tag}
                  attrs={part.attrs}
                  isCustomBreakout={part.isCustomBreakout}
                  sourceModule={part.sourceModule}
                  breakoutTitle={part.label}
                  breakoutPins={part.breakoutPins}
                  activePins={activePins[part.id]}
                  onElementReady={handleElementReady}
                  onButtonStateChange={(pressed) =>
                    setSensorEnv((s) => ({ ...s, buttonPressed: pressed }))
                  }
                  onPotChange={(val) =>
                    setSensorEnv((s) => ({ ...s, potentiometerRaw: val }))
                  }
                />
                {part.tag === 'wokwi-photoresistor-sensor' && (
                  <div
                    onPointerDown={(e) => e.stopPropagation()}
                    className="mt-1 flex items-center gap-1.5 rounded border border-[#3B4048] bg-[#181B20]/95 px-2 py-0.5 text-[10px] text-[#E2E8F0] shadow-sm"
                    title={
                      isEn
                        ? 'Drag to adjust simulated ambient brightness (0% dark → 100% bright)'
                        : 'Kéo để chỉnh độ sáng chiếu vào cảm biến (0% tối → 100% sáng)'
                    }
                  >
                    <span aria-hidden="true">☀</span>
                    <input
                      type="range"
                      min="0"
                      max="100"
                      value={sensorEnv.lightPercent}
                      onChange={(e) =>
                        setSensorEnv((s) => ({ ...s, lightPercent: Number(e.target.value) }))
                      }
                      aria-label={isEn ? 'Simulated light brightness' : 'Độ sáng mô phỏng'}
                      className="h-1.5 w-24 cursor-pointer accent-[#14B8A6]"
                    />
                    <span className="w-8 text-right font-mono font-semibold text-[#5EEAD4]">
                      {sensorEnv.lightPercent}%
                    </span>
                  </div>
                )}
              </div>
              {part.tag === 'wokwi-photoresistor-sensor' && (
                <svg aria-hidden="true" width="1" height="1" className="pointer-events-none absolute z-20 overflow-visible"
                  style={{ left: part.x, top: part.y + 19 }}>
                  <LightPinLabels pins={pinRegistry[part.id] ?? []} />
                </svg>
              )}
              {renderPinHotspots(part.id, part.label, { x: part.x, y: part.y + 19 })}
            </div>
          ))}

          {/* SVG Jumper Wires Layer (offset +19px in Y for the 19px part title label above each element) */}
          <svg
            width="2400"
            height="1800"
            className="pointer-events-none absolute top-0 left-0 z-15 overflow-visible"
          >
            {autoWires.map((w) => (
              <g key={w.id}>
              <path d={paths.get(w.id)} fill="none" stroke="#1E2024" strokeWidth="5" strokeLinejoin="round" />
              <path
                className="pointer-events-stroke hover:stroke-[4px]"
                d={paths.get(w.id)}
                fill="none"
                stroke={w.color === '#334155' ? '#a4afbf' : w.color}
                strokeWidth="2.4"
                strokeLinecap="round"
                strokeLinejoin="round"
              >
                <title>{board.shortName} · {w.fromPin} → {allParts.find(part => part.id === w.toPartId)?.label} · {w.toPin}</title>
              </path>
              </g>
            ))}

            {resolvedManualWires.map((w) => (
              <path
                key={w.id}
                d={paths.get(w.id)}
                fill="none"
                stroke={w.color === '#334155' ? '#a4afbf' : w.color}
                strokeWidth="2.6"
                strokeLinecap="round"
                className="pointer-events-auto cursor-pointer hover:opacity-70"
                onClick={(e) => {
                  e.stopPropagation();
                  setManualWires((prev) => prev.filter((item) => item.id !== w.id));
                }}
              >
                <title>{isEn ? 'Click to delete wire' : 'Nhấn để xóa dây nối này'}</title>
              </path>
            ))}

            {/* Rubber-band wire while connecting pins */}
            {pendingPin && mouseCanvasPos && (
              <line
                x1={pendingPin.x}
                y1={pendingPin.y}
                x2={mouseCanvasPos.x}
                y2={mouseCanvasPos.y}
                stroke={activeWireColor}
                strokeWidth="2.2"
                strokeDasharray="5 4"
              />
            )}
          </svg>
        </div>
      </div>
    </section>
  );
}
