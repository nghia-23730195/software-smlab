import * as Blockly from 'blockly';
import { beforeAll, describe, expect, it } from 'vitest';
import { registerEsp32Blocks } from '../blockly/blocks';
import { searchBlocks } from '../blockly/blockSearch';
import { CATEGORY_ICONS } from '../blockly/categoryIcons';
import { generateBoardCode } from '../blockly/generators';
import { markLooseBlocks } from '../blockly/looseBlocks';
import { filterToolbox, getStemToolbox, type ToolboxCategoryDef } from '../blockly/toolbox';
import { getBoardById, setActiveBoard, type BoardId } from '../boards';
import { SAMPLE_PROJECTS } from '../projects/samples';
import { BlocklyCircuitSimulator, type SimulationCallbacks } from '../wokwi/blockSimulator';

type State = Record<string, unknown>;

const num = (n: number) => ({ shadow: { type: 'math_number', fields: { NUM: n } } });
const print = (text: string) => ({
  type: 'esp32_serial_print',
  inputs: { TEXT: { shadow: { type: 'text', fields: { TEXT: text } } } },
});
const project = (blocks: unknown[], variables: unknown[] = []): State => ({
  blocks: { languageVersion: 0, blocks },
  variables,
});
const categories = (contents: { kind: string }[]) =>
  contents.filter((c): c is ToolboxCategoryDef => c.kind === 'category');

function withWorkspace<T>(state: State, fn: (ws: Blockly.Workspace) => T): T {
  const ws = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(state, ws);
    return fn(ws);
  } finally {
    ws.dispose();
  }
}

function generate(state: State, boardId: BoardId): string {
  const board = setActiveBoard(boardId);
  return withWorkspace(state, (ws) => {
    markLooseBlocks(ws);
    return generateBoardCode(ws, board, 'vi');
  });
}

async function simulate(state: State) {
  const lines: string[] = [];
  const ran: (string | null)[] = [];
  const noop = () => {};
  const callbacks: SimulationCallbacks = {
    onBuiltinLed: noop,
    onPinOutput: noop,
    onServoAngle: noop,
    onOledUpdate: noop,
    onLcdUpdate: noop,
    onSerialPrint: (line) => lines.push(line.trim()),
    onBlockStart: (id) => ran.push(id),
    getEnv: () => ({}) as ReturnType<SimulationCallbacks['getEnv']>,
  };
  await new BlocklyCircuitSimulator().start(state, callbacks);
  return { lines, ran };
}

// total = 0; add(4); add(5); print(double(total))
const functionProject = project(
  [
    {
      type: 'procedures_defnoreturn',
      extraState: { params: [{ name: 'số', id: 'n' }] },
      fields: { NAME: 'cộng thêm' },
      inputs: {
        STACK: {
          block: {
            type: 'math_change',
            fields: { VAR: { id: 'total' } },
            inputs: { DELTA: { block: { type: 'variables_get', fields: { VAR: { id: 'n' } } } } },
          },
        },
      },
    },
    {
      type: 'procedures_defreturn',
      extraState: { params: [{ name: 'số', id: 'n' }] },
      fields: { NAME: 'gấp đôi' },
      inputs: {
        RETURN: {
          block: {
            type: 'math_arithmetic',
            fields: { OP: 'MULTIPLY' },
            inputs: { A: { block: { type: 'variables_get', fields: { VAR: { id: 'n' } } } }, B: num(2) },
          },
        },
      },
    },
    {
      type: 'esp32_on_start',
      inputs: {
        DO: {
          block: {
            type: 'procedures_callnoreturn',
            extraState: { name: 'cộng thêm', params: ['số'] },
            inputs: { ARG0: num(4) },
            next: {
              block: {
                type: 'procedures_callnoreturn',
                extraState: { name: 'cộng thêm', params: ['số'] },
                inputs: { ARG0: num(5) },
                next: {
                  block: {
                    type: 'esp32_serial_print',
                    inputs: {
                      TEXT: {
                        block: {
                          type: 'procedures_callreturn',
                          extraState: { name: 'gấp đôi', params: ['số'] },
                          inputs: {
                            ARG0: { block: { type: 'variables_get', fields: { VAR: { id: 'total' } } } },
                          },
                        },
                      },
                    },
                  },
                },
              },
            },
          },
        },
      },
    },
  ],
  [
    { name: 'tổng', id: 'total' },
    { name: 'số', id: 'n' },
  ],
);

beforeAll(() => {
  registerEsp32Blocks();
  setActiveBoard('esp32-devkit');
});

describe('Block palette', () => {
  it('has an icon for every category', () => {
    for (const c of categories(getStemToolbox('vi').contents)) {
      expect(CATEGORY_ICONS[c.toolboxitemid], c.toolboxitemid).toBeTruthy();
    }
  });

  it('splits into coding and parts without losing or repeating a category', () => {
    const all = getStemToolbox('vi');
    const names = (filter: 'core' | 'parts') =>
      categories(filterToolbox(all, filter).contents).map((c) => c.name);
    expect(names('core')).toContain('Vòng lặp');
    expect(names('parts')).toContain('Màn hình OLED / TFT');
    expect([...names('core'), ...names('parts')].sort()).toEqual(
      categories(all.contents)
        .map((c) => c.name)
        .sort(),
    );
  });

  it('finds blocks without diacritics, label matches first', () => {
    expect(searchBlocks('do am dat', 'vi').map((b) => b.type)).toContain('esp32_soil_moisture_read');
    expect(searchBlocks('SERVO', 'vi')[0].type).toBe('esp32_servo_angle');
    expect(searchBlocks('servo', 'en')[0].type).toBe('esp32_servo_angle');
    expect(searchBlocks('khong-co-khoi-nay', 'vi')).toEqual([]);
    expect(searchBlocks('   ', 'vi')).toEqual([]);
  });

  it.each(['arduino-uno', 'esp32-devkit'] as const)('generates code for every block on %s', (id) => {
    const board = setActiveBoard(id);
    const types = categories(getStemToolbox('vi').contents).flatMap((c) => c.contents ?? []);
    for (const { type, inputs, extraState } of types) {
      withWorkspace(project([{ type, inputs, extraState }]), (ws) => {
        expect(() => generateBoardCode(ws, board, 'vi'), type).not.toThrow();
      });
    }
  });
});

describe('Loose blocks', () => {
  const state = project([
    { type: 'esp32_on_start', inputs: { DO: { block: print('attached') } } },
    { ...print('loose'), x: 400, y: 0 },
  ]);

  it.each(['arduino-uno', 'esp32-devkit'] as const)('are left out of the code on %s', (id) => {
    const code = generate(state, id);
    expect(code).toContain('attached');
    expect(code).not.toContain('loose');
  });

  it('run again once attached', () => {
    withWorkspace(state, (ws) => {
      const [loose] = markLooseBlocks(ws);
      expect(loose.isEnabled()).toBe(false);
      const attached = ws.getBlocksByType('esp32_serial_print').find((b) => b !== loose)!;
      attached.nextConnection!.connect(loose.previousConnection!);
      expect(markLooseBlocks(ws)).toEqual([]);
      expect(loose.isEnabled()).toBe(true);
    });
  });

  it('do not exist in any sample project', () => {
    for (const sample of SAMPLE_PROJECTS) {
      withWorkspace(sample.buildWorkspaceState(getBoardById('esp32-devkit')), (ws) => {
        expect(markLooseBlocks(ws), sample.id).toEqual([]);
      });
    }
  });
});

describe('Generated program', () => {
  it('runs set-up before a "forever" placed above it', () => {
    const code = generate(
      project([
        { type: 'esp32_forever', x: 0, y: 0, inputs: { DO: { block: print('looping') } } },
        { type: 'esp32_on_start', x: 0, y: 400, inputs: { DO: { block: print('setup') } } },
      ]),
      'esp32-devkit',
    );
    expect(code.indexOf('setup')).toBeGreaterThan(-1);
    expect(code.indexOf('setup')).toBeLessThan(code.indexOf('while True'));
  });

  it('supports functions and "change variable" in Arduino C++', () => {
    const code = generate(functionProject, 'arduino-uno');
    expect(code).toContain('void cong_them(float so) {\n  tong += so;\n}');
    expect(code).toContain('float gap_doi(float so) {\n  return (so * 2);\n}');
    expect(code).toContain('cong_them(4);');
    expect(code).toContain('gap_doi(tong)');
  });
});

describe('Vietnamese names in MicroPython', () => {
  it('become readable identifiers and stay distinct', () => {
    const code = generate(functionProject, 'esp32-devkit');
    expect(code).toContain('def cong_them(so):');
    expect(code).toContain('global tong');
    expect(code).not.toMatch(/_C3_|_E1_/);

    const set = (id: string, n: number, next?: unknown) => ({
      type: 'variables_set',
      fields: { VAR: { id } },
      inputs: { VALUE: num(n) },
      ...(next ? { next: { block: next } } : {}),
    });
    const clash = generate(
      project(
        [{ type: 'esp32_on_start', inputs: { DO: { block: set('a', 1, set('b', 2)) } } }],
        [
          { name: 'đỏ', id: 'a' },
          { name: 'đo', id: 'b' },
        ],
      ),
      'esp32-devkit',
    );
    const names = [...clash.matchAll(/^(\w+) = [12]$/gm)].map((m) => m[1]);
    expect(new Set(names).size).toBe(2);
  });
});

describe('Simulator', () => {
  it('runs functions with arguments and return values', async () => {
    expect((await simulate(functionProject)).lines).toEqual(['18']);
  });

  it('reports each running block, then null, and skips loose blocks', async () => {
    const { lines, ran } = await simulate(
      project([
        { ...print('loose'), id: 'loose', disabledReasons: ['SMLAB_LOOSE'] },
        { type: 'esp32_on_start', id: 'start', inputs: { DO: { block: { ...print('hi'), id: 'p' } } } },
      ]),
    );
    expect(lines).toEqual(['hi']);
    expect(ran).toEqual(['start', 'p', null]);
  });

  it('stops a function that calls itself forever', async () => {
    const call = { type: 'procedures_callnoreturn', extraState: { name: 'f' } };
    const { lines } = await simulate(
      project([
        { type: 'procedures_defnoreturn', fields: { NAME: 'f' }, inputs: { STACK: { block: call } } },
        { type: 'esp32_on_start', inputs: { DO: { block: call } } },
      ]),
    );
    expect(lines[0]).toContain('[Sim Error]');
  });
});
