import * as Blockly from 'blockly';
import { afterEach, beforeAll, describe, expect, it, vi } from 'vitest';
import { registerEsp32Blocks } from '../blockly/blocks';
import { generateBoardCode, registerMicroPythonGenerators } from '../blockly/generators';
import { markLooseBlocks } from '../blockly/looseBlocks';
import { getStemToolbox } from '../blockly/toolbox';
import { BOARD_LIST, setActiveBoard, type BoardConfig } from '../boards';
import {
  appendToState,
  buildLesson,
  groupTitle,
  LESSON_GROUPS,
  LESSONS,
  lessonsFor,
  matchesFilter,
  samplesFor,
  searchLessons,
  toWorkspaceState,
  usedPins,
  type Lesson,
} from '../docs';
import { SAMPLE_PROJECTS } from '../projects/samples';
import { extractWiringConnections } from '../wiring/extractConnections';
import { BlocklyCircuitSimulator, type SimulatedSensorEnvironment } from '../wokwi/blockSimulator';
import { buildAutoLayoutParts, partSize } from '../wokwi/partMapper';

type State = Record<string, unknown>;

const lessonById = (id: string) => {
  const lesson = LESSONS.find((l) => l.id === id);
  if (!lesson) throw new Error(`No lesson ${id}`);
  return lesson;
};

/** Load for real and return the state as Blockly understood it. */
function load(state: State, board: BoardConfig) {
  setActiveBoard(board.id);
  const ws = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(state, ws);
    const loose = markLooseBlocks(ws).length;
    const empty = ws
      .getAllBlocks(false)
      .flatMap((b) => b.inputList.filter((i) => i.type === Blockly.inputs.inputTypes.VALUE && !i.connection?.targetBlock()));
    return {
      loose,
      emptyInputs: empty.length,
      code: generateBoardCode(ws, board, 'vi'),
      state: Blockly.serialization.workspaces.save(ws) as State,
    };
  } finally {
    ws.dispose();
  }
}

/** Board pins used by more than one part; the I2C bus is meant to be shared. */
function pinClashes(state: State, board: BoardConfig): string[] {
  const signals = extractWiringConnections(state, board).flatMap((m) => m.wires.filter((w) => w.role === 'signal'));
  const pins = signals.map((w) => w.mcuPin.replace(/ \((RX|TX)\)$/, ''));
  const i2c = extractWiringConnections(state, board)
    .flatMap((m) => m.wires.filter((w) => w.role.startsWith('i2c')))
    .map((w) => w.mcuPin);
  return pins.filter((p, i) => pins.indexOf(p) !== i || i2c.includes(p));
}

const collect = (node: unknown, found: { type: string; fields?: Record<string, unknown> }[] = []) => {
  if (node && typeof node === 'object') {
    if ('type' in node && typeof node.type === 'string') found.push(node as (typeof found)[number]);
    Object.values(node).forEach((v) => collect(v, found));
  }
  return found;
};

beforeAll(() => {
  registerEsp32Blocks();
  registerMicroPythonGenerators();
});
afterEach(() => vi.useRealTimers());

describe('lessons', () => {
  it('offers all block types used in library programs in the toolbox', () => {
    const palette = getStemToolbox('vi').contents.flatMap(category =>
      category.kind === 'category' ? category.contents?.map(block => block.type) ?? [] : []);
    // Blockly supplies these through the dynamic Variables category.
    const available = new Set([...palette, 'variables_get', 'variables_set', 'math_change']);
    const board = BOARD_LIST[0];
    const programs = [
      ...SAMPLE_PROJECTS.map(sample => sample.buildWorkspaceState(board)),
      ...LESSONS.map(lesson => toWorkspaceState(buildLesson(lesson, board, 'vi'))),
    ];
    const missing = new Set(programs.flatMap(program => collect(program).map(block => block.type))
      .filter(type => !available.has(type)));
    expect([...missing]).toEqual([]);
  });

  it('are complete in both languages and have unique ids', () => {
    expect(new Set(LESSONS.map((l) => l.id)).size).toBe(LESSONS.length);
    for (const lesson of LESSONS) {
      const body = lesson.sample ? [lesson.sample.wiring] : [lesson.how, lesson.challenge];
      for (const text of [lesson.title, lesson.goal, ...body, lesson.warning ?? ['x', 'x']]) {
        expect(text?.every((s) => s.trim().length > 0), lesson.id).toBe(true);
      }
    }
    for (const group of LESSON_GROUPS) {
      expect(groupTitle(group, 'vi')).not.toBe(group.id);
      expect(groupTitle(group, 'en')).not.toBe(group.id);
    }
  });

  it.each(BOARD_LIST.map((b) => [b.shortName, b] as const))('all run on %s', (_name, board) => {
    for (const lesson of LESSONS) {
      const program = buildLesson(lesson, board, 'vi');
      const wanted = toWorkspaceState(program);
      const loaded = load(wanted, board);
      // The ESP8266 has a single analog pin, too few for these samples
      const tooFewPins = board.id === 'esp8266' && ['mod-joystick', 'adv-mq4-mq7-mq135'].includes(lesson.id);
      expect(program.outOfPins, `${lesson.id}: pins`).toBe(tooFewPins);
      expect(loaded.loose, `${lesson.id}: loose blocks`).toBe(0);
      expect(loaded.emptyInputs, `${lesson.id}: empty inputs`).toBe(0);
      expect(loaded.code, lesson.id).not.toMatch(/undefined|NaN/);
      if (!tooFewPins) expect(pinClashes(loaded.state, board), `${lesson.id}: shared pins`).toEqual([]);
      // Blockly silently replaces a dropdown value it does not know
      const real = collect(loaded.state.blocks);
      collect(wanted.blocks).forEach((b, i) => {
        for (const [name, value] of Object.entries(b.fields ?? {})) {
          if (typeof value !== 'object') expect(real[i].fields?.[name], `${lesson.id}: ${b.type}.${name}`).toBe(value);
        }
      });
    }
  });

  it('put at least one part on the sandbox, except those that only use the board', () => {
    const board = BOARD_LIST[0];
    const withoutParts = LESSONS.filter((l) => {
      const state = toWorkspaceState(buildLesson(l, board, 'vi'));
      return buildAutoLayoutParts(extractWiringConnections(state, board)).length === 0;
    });
    expect(withoutParts.map((l) => l.id)).toEqual([
      'blink',
      'blink-led',
      'counter',
      'wifi-connect',
      'adv-wifi-hotspot-ap',
    ]);
  });

  it('place their parts without overlaps', () => {
    const overlapping = LESSONS.filter((l) => {
      const state = toWorkspaceState(buildLesson(l, BOARD_LIST[0], 'vi'));
      const rects = buildAutoLayoutParts(extractWiringConnections(state, BOARD_LIST[0])).map((p) => ({
        ...p,
        ...partSize(p.tag),
      }));
      return rects.some((a, i) =>
        rects
          .slice(i + 1)
          .some((b) => a.x < b.x + b.width && b.x < a.x + a.width && a.y < b.y + b.height && b.y < a.y + a.height),
      );
    }).map((l) => l.id);
    expect(overlapping).toEqual([]);
  });

  it('cover every hardware part of the palette', () => {
    const taught = new Set(
      LESSONS.filter((l) => !l.sample).flatMap((l) => collect(toWorkspaceState(buildLesson(l, BOARD_LIST[0], 'vi'))).map((b) => b.type)),
    );
    const parts = getStemToolbox('vi').contents.flatMap((c) =>
      c.kind === 'category' && /^(kit|adv)_|oled|lcd/.test(c.toolboxitemid) ? (c.contents ?? []).map((b) => b.type) : [],
    );
    // These are other blocks for parts that already have a lesson
    expect(parts.filter((type) => !taught.has(type))).toEqual([
      'esp32_ir_recv_active',
      'esp32_active_buzzer',
      'esp32_oled_invert',
      'esp32_lcd1602_backlight',
      'esp32_lcd1602_clear',
      'esp32_lcd2004_print',
      'esp32_lcd2004_backlight',
      'esp32_lcd2004_clear',
      'esp32_lcd_init',
      'esp32_lcd_print',
      'esp32_lcd_clear',
      'esp32_lcd_backlight',
      'esp32_fingerprint_detected',
    ]);
  });

  it('can be found without typing accents', () => {
    expect(searchLessons('sieu am', 'vi')[0].id).toBe('ultrasonic');
    expect(searchLessons('vuon thong minh', 'vi')[0].id).toBe('smart-garden');
    expect(searchLessons('smart bin', 'en')[0].id).toBe('smart-bin');
    expect(searchLessons('khong co bai nay', 'vi')).toEqual([]);
  });
});

describe('sample projects in the library', () => {
  const board = BOARD_LIST[0];
  const samples = LESSONS.filter((l) => l.sample);

  it('are all listed, right after the lesson about their part', () => {
    expect(samples.map((l) => l.id).sort()).toEqual(SAMPLE_PROJECTS.map((s) => s.id).sort());
    const unlinked = samples.filter((l) => lessonsFor(l).length === 0).map((l) => l.id);
    expect(unlinked).toEqual(['wifi-connect', 'adv-wifi-hotspot-ap']);
    for (const sample of samples) {
      const lessons = lessonsFor(sample);
      expect(lessons.map((l) => l.id).sort(), sample.id).toEqual([...(sample.sample?.topics ?? [])].sort());
      for (const lesson of lessons) expect(samplesFor(lesson)).toContain(sample);
      if (lessons.length === 0) continue;
      const before = LESSONS.slice(0, LESSONS.indexOf(sample)).filter((l) => !l.sample);
      expect(before.at(-1)?.id, sample.id).toBe(sample.sample?.topics[0]);
    }
  });

  it('keep every block of the original project', () => {
    for (const project of SAMPLE_PROJECTS) {
      const original = collect(project.buildWorkspaceState(board)).map((b) => b.type);
      const built = collect(toWorkspaceState(buildLesson(lessonById(project.id), board, 'vi'))).map((b) => b.type);
      // A project without an endless loop stays without one
      expect(built, project.id).toEqual(original);
    }
  });

  it('can be found by part name and filtered', () => {
    expect(searchLessons('hc-sr04', 'vi').some((l) => l.id === 'ultrasonic-hcsr04')).toBe(true);
    expect(searchLessons('dht11', 'vi')[0].sample).toBeUndefined();
    expect(LESSONS.filter((l) => matchesFilter(l, 'sample'))).toEqual(samples);
    expect(LESSONS.filter((l) => matchesFilter(l, 'lesson')).length + samples.length).toBe(LESSONS.length);
  });

  it('can be added to a project without sharing pins', () => {
    for (const id of ['mod-potentiometer-servo', 'mod-rfid', 'adv-fingerprint-door']) {
      const start = toWorkspaceState(buildLesson(lessonById('smart-bin'), board, 'vi'));
      const state = appendToState(start, buildLesson(lessonById(id), board, 'vi', usedPins(start, board)));
      const loaded = load(state, board);
      expect(loaded.loose, id).toBe(0);
      expect(pinClashes(loaded.state, board), id).toEqual([]);
    }
  });
});

describe('adding a lesson to the current project', () => {
  const board = BOARD_LIST[0];
  const add = (state: State, lesson: Lesson) =>
    load(appendToState(state, buildLesson(lesson, board, 'vi', usedPins(state, board))), board);

  it('keeps the old blocks, uses free pins and leaves a single endless loop', () => {
    let state: State = {};
    for (const id of ['led', 'dht', 'servo', 'oled', 'ultrasonic', 'counter', 'seven-segment', 'smart-lamp']) {
      const before = collect(state).map((b) => b.type);
      const result = add(state, lessonById(id));
      state = result.state;
      const after = collect(state).map((b) => b.type);
      for (const type of new Set(before)) {
        expect(after.filter((t) => t === type).length, `${id}: ${type}`).toBeGreaterThanOrEqual(
          before.filter((t) => t === type).length,
        );
      }
      expect(result.loose).toBe(0);
      expect(pinClashes(state, board), id).toEqual([]);
      expect(after.filter((t) => t === 'esp32_forever')).toHaveLength(1);
      expect(after.filter((t) => t === 'esp32_on_start')).toHaveLength(1);
    }
  });

  it('works on every bundled sample, also when it has no loop', () => {
    for (const sample of SAMPLE_PROJECTS) {
      const start = load(sample.buildWorkspaceState(board), board).state;
      const result = add(start, lessonById('oled'));
      expect(result.loose, sample.id).toBe(0);
      const types = collect(result.state).map((b) => b.type);
      expect(types.filter((t) => t === 'esp32_forever'), sample.id).toHaveLength(1);
      expect(types.filter((t) => t === 'esp32_oled_init'), sample.id).toHaveLength(1);
    }
  });

  it('joins variables that have the same name', () => {
    const mine: State = {
      variables: [{ name: 'dem', id: 'mine' }],
      blocks: { languageVersion: 0, blocks: [{ type: 'esp32_forever', x: 0, y: 0 }] },
    };
    const { state } = add(mine, lessonById('counter'));
    expect(state.variables).toEqual([{ name: 'dem', id: 'mine' }]);
    expect(JSON.stringify(state)).not.toContain('doc_count');
  });

  it('does not change the state it was given', () => {
    const start = load(SAMPLE_PROJECTS[0].buildWorkspaceState(board), board).state;
    const copy = structuredClone(start);
    add(start, lessonById('counter'));
    expect(start).toEqual(copy);
  });
});

describe('the sandbox control named in a lesson', () => {
  const low: SimulatedSensorEnvironment = {
    temperature: 10,
    humidity: 40,
    distanceCm: 100,
    lightPercent: 80,
    soilPercent: 5,
    gasPercent: 5,
    motionDetected: false,
    flameDetected: false,
    buttonPressed: false,
    potentiometerRaw: 0,
  };
  const change = {
    temperature: { temperature: 60 },
    distance: { distanceCm: 5 },
    light: { lightPercent: 10 },
    soil: { soilPercent: 90 },
    analog: { gasPercent: 95 },
    motion: { motionDetected: true },
    flame: { flameDetected: true },
    button: { buttonPressed: true },
    knob: { potentiometerRaw: 1023 },
  };

  async function run(lesson: Lesson, env: SimulatedSensorEnvironment): Promise<string> {
    const log: string[] = [];
    const record =
      (name: string) =>
      (...args: unknown[]) =>
        void log.push(name + JSON.stringify(args));
    const sim = new BlocklyCircuitSimulator();
    const done = sim.start(toWorkspaceState(buildLesson(lesson, BOARD_LIST[0], 'vi')), {
      onBuiltinLed: record('led'),
      onPinOutput: record('pin'),
      onServoAngle: record('servo'),
      onOledUpdate: record('oled'),
      onLcdUpdate: record('lcd'),
      onSerialPrint: record('serial'),
      getEnv: () => env,
    });
    await vi.advanceTimersByTimeAsync(4000);
    sim.stop();
    await done;
    return log.join('\n');
  }

  it('changes what the program does', async () => {
    vi.useFakeTimers();
    for (const lesson of LESSONS) {
      if (!lesson.sim) continue;
      const quiet = await run(lesson, low);
      const active = await run(lesson, { ...low, ...change[lesson.sim] });
      expect(active, lesson.id).not.toBe(quiet);
      expect(active, lesson.id).not.toMatch(/Sim Error|NaN|undefined/);
    }
  });
});
