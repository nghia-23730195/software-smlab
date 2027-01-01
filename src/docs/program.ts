import { stripDiacritics } from '../blockly/diacritics';
import type { BoardConfig, BoardId } from '../boards';
import type { Language } from '../i18n';
import { extractWiringConnections, formatAdcPin, formatMcuPin } from '../wiring/extractConnections';

/** A block in Blockly's JSON serialization format. */
export interface BlockJson {
  type: string;
  id?: string;
  x?: number;
  y?: number;
  fields?: Record<string, unknown>;
  inputs?: Record<string, { block?: BlockJson; shadow?: BlockJson }>;
  extraState?: Record<string, unknown>;
  next?: { block?: BlockJson };
}

interface VariableJson {
  name: string;
  id: string;
}

export interface LessonProgram {
  setup?: BlockJson[];
  loop: BlockJson[];
  variables?: VariableJson[];
  /** What the program does, in the reader's language. */
  explain: string;
}

export interface BuiltProgram extends LessonProgram {
  /** The board has too few free pins, so some pins are used twice. */
  outOfPins: boolean;
}

export type Compare = 'GT' | 'LT' | 'EQ' | 'NEQ';

// Pins that upset booting, USB or the serial console: only used when nothing else is free
const LAST_RESORT_PINS: Partial<Record<BoardId, string[]>> = {
  'esp32-devkit': ['0', '5', '12', '15'],
  'nodemcu-32s': ['0', '5', '12', '15'],
  'lolin32-lite': ['0', '5', '12', '15'],
  'esp32-s3': ['0', '3'],
  'esp32-c3': ['2', '9', '20', '21'],
  'esp32-s2': ['0'],
  'esp32-c6': ['4', '5', '8', '9', '15'],
  esp8266: ['0', '15', '16'],
  'rp2040-pico': ['0', '1'],
  'rp2350-pico2': ['0', '1'],
};

export const num = (value: number) => ({ shadow: { type: 'math_number', fields: { NUM: value } } });
export const str = (value: string) => ({ shadow: { type: 'text', fields: { TEXT: value } } });
export const block = (
  type: string,
  fields?: BlockJson['fields'],
  inputs?: BlockJson['inputs'],
  extraState?: BlockJson['extraState'],
): BlockJson => ({
  type,
  ...(fields && { fields }),
  ...(inputs && { inputs }),
  ...(extraState && { extraState }),
});

function chain(blocks: BlockJson[]): BlockJson | undefined {
  return blocks.reduceRight<BlockJson | undefined>(
    (next, b) => (next ? { ...b, next: { block: next } } : b),
    undefined,
  );
}

const slot = (blocks: BlockJson[]) => {
  const first = chain(blocks);
  return first ? { block: first } : {};
};

export const sleepMs = (ms: number) => block('esp32_sleep_ms', undefined, { MS: num(ms) });
export const sleepS = (s: number) => block('esp32_sleep_s', undefined, { SEC: num(s) });
export const compare = (value: BlockJson, op: Compare, limit: number) =>
  block('logic_compare', { OP: op }, { A: { block: value }, B: num(limit) });
export const either = (a: BlockJson, b: BlockJson) =>
  block('logic_operation', { OP: 'OR' }, { A: { block: a }, B: { block: b } });
export const when = (condition: BlockJson, then: BlockJson[], otherwise?: BlockJson[]) =>
  block(
    'controls_if',
    undefined,
    { IF0: { block: condition }, DO0: slot(then), ...(otherwise && { ELSE: slot(otherwise) }) },
    otherwise && { hasElse: true },
  );
export const getVar = (id: string) => block('variables_get', { VAR: { id } });
export const setVar = (id: string, value: BlockJson) =>
  block('variables_set', { VAR: { id } }, { VALUE: { block: value } });
export const addToVar = (id: string, value: BlockJson) =>
  block('math_change', { VAR: { id } }, { DELTA: { block: value } });

/** Hands out free pins of the active board and builds the blocks that depend on board or language. */
export class LessonKit {
  readonly board: BoardConfig;
  readonly lang: Language;
  outOfPins = false;
  private readonly used: Set<string>;

  constructor(board: BoardConfig, lang: Language, usedPins: Iterable<string> = []) {
    this.board = board;
    this.lang = lang;
    this.used = new Set([
      ...usedPins,
      formatMcuPin(board.ledPin, board),
      formatMcuPin(board.defaultI2c.sda, board),
      formatMcuPin(board.defaultI2c.scl, board),
    ]);
  }

  t = (vi: string, en: string): string => (this.lang === 'en' ? en : vi);

  private take(candidates: string[], format: (pin: string) => string): string {
    const lastResort = new Set(LAST_RESORT_PINS[this.board.id] ?? []);
    const free = candidates.filter((pin) => !this.used.has(format(pin)));
    const pin = free.find((p) => !lastResort.has(p)) ?? free[0];
    if (pin === undefined) {
      this.outOfPins = true;
      return candidates[0];
    }
    this.used.add(format(pin));
    return pin;
  }

  /** A pin that works both as input and output; analog-capable pins are kept for `adc()`. */
  pin(): string {
    const inputs = new Set(this.board.digitalInputPins.map((p) => p.value));
    const analog = new Set(this.board.adcPins.map((p) => formatAdcPin(p.value, this.board)));
    const both = this.board.digitalOutputPins.map((p) => p.value).filter((p) => inputs.has(p));
    const isAnalog = (p: string) => analog.has(formatMcuPin(p, this.board));
    return this.take([...both.filter((p) => !isAnalog(p)), ...both.filter(isAnalog)], (p) =>
      formatMcuPin(p, this.board),
    );
  }

  pwm(): string {
    return this.take(
      this.board.pwmPins.map((p) => p.value),
      (p) => formatMcuPin(p, this.board),
    );
  }

  adc(): string {
    return this.take(
      this.board.adcPins.map((p) => p.value),
      (p) => formatAdcPin(p, this.board),
    );
  }

  /** Pins for a serial module. Pico and Mega can only use certain pairs. */
  uart(): { RX: string; TX: string } {
    const fixed =
      this.board.group === 'rp2' ? ['9', '8'] : this.board.id === 'arduino-mega' ? ['10', '11'] : null;
    if (fixed && !fixed.some((p) => this.used.has(formatMcuPin(p, this.board)))) {
      fixed.forEach((p) => this.used.add(formatMcuPin(p, this.board)));
      return { RX: fixed[0], TX: fixed[1] };
    }
    return { RX: this.pin(), TX: this.pin() };
  }

  led(on: boolean): BlockJson {
    return block('esp32_builtin_led', { STATE: on ? 'ON' : 'OFF' });
  }

  /** Text without diacritics: serial terminals and small displays often cannot show them. */
  label(vi: string, en: string): string {
    return stripDiacritics(this.t(vi, en));
  }

  join(label: string, value: BlockJson, unit = ''): BlockJson {
    return block(
      'text_join',
      undefined,
      { ADD0: str(`${label}: `), ADD1: { block: value }, ...(unit && { ADD2: str(` ${unit}`) }) },
      { itemCount: unit ? 3 : 2 },
    );
  }

  print(vi: string, en: string, value?: BlockJson, unit = ''): BlockJson {
    const label = this.label(vi, en);
    return block('esp32_serial_print', undefined, {
      TEXT: value ? { block: this.join(label, value, unit) } : str(label),
    });
  }
}

export function toWorkspaceState(program: LessonProgram): Record<string, unknown> {
  return appendToState({}, program);
}

/** Labels of the board pins that the program already uses. */
export function usedPins(state: Record<string, unknown>, board: BoardConfig): Set<string> {
  return new Set(
    extractWiringConnections(state, board)
      .flatMap((m) => m.wires)
      .map((w) => w.mcuPin.replace(/ \((RX|TX)\)$/, '')),
  );
}

export function stack(first?: BlockJson): BlockJson[] {
  const result: BlockJson[] = [];
  for (let cur = first; cur; cur = cur.next?.block) result.push(cur);
  return result;
}

function attachToEnd(parent: BlockJson, addition: BlockJson | undefined): void {
  if (!addition) return;
  const last = stack(parent.inputs?.DO?.block).at(-1);
  if (last) last.next = { block: addition };
  else parent.inputs = { ...parent.inputs, DO: { block: addition } };
}

const isSetupDone = (existing: BlockJson[], wanted: BlockJson) =>
  existing.some(
    (b) => b.type === wanted.type && Object.entries(wanted.fields ?? {}).every(([k, v]) => b.fields?.[k] === v),
  );

/**
 * Add a program to the one in `state`: its set-up blocks run first, and its loop goes to the end of
 * the existing "forever", because a second endless loop would never get its turn.
 */
export function appendToState(state: Record<string, unknown>, program: LessonProgram): Record<string, unknown> {
  const next = structuredClone(state) as {
    blocks?: { languageVersion?: number; blocks?: BlockJson[] };
    variables?: VariableJson[];
  };
  const tops = next.blocks?.blocks ?? [];
  let addition = structuredClone(program);

  // A variable with the same name must be the same variable
  const variables = next.variables ?? [];
  for (const wanted of program.variables ?? []) {
    const existing = variables.find((v) => v.name === wanted.name);
    if (!existing) variables.push(wanted);
    else if (existing.id !== wanted.id) {
      addition = JSON.parse(
        JSON.stringify(addition).replaceAll(`{"id":"${wanted.id}"}`, JSON.stringify({ id: existing.id })),
      );
    }
  }

  let start = tops.find((b) => b.type === 'esp32_on_start');
  const forever =
    stack(start?.inputs?.DO?.block).find((b) => b.type === 'esp32_forever') ??
    tops.find((b) => b.type === 'esp32_forever');
  const loop = chain(addition.loop);

  if (!start && (!forever || addition.setup?.length)) {
    const lowest = Math.max(0, ...tops.map((b) => b.y ?? 0));
    start = block('esp32_on_start');
    start.x = 36;
    start.y = tops.length > 0 ? lowest + 320 : 36;
    tops.push(start);
  }

  if (start) {
    const existing = stack(start.inputs?.DO?.block);
    const setup = (addition.setup ?? []).filter((b) => !isSetupDone(existing, b));
    if (setup.length > 0) {
      const last = setup[setup.length - 1];
      if (existing[0]) last.next = { block: existing[0] };
      start.inputs = { ...start.inputs, DO: { block: chain(setup) } };
    }
  }
  if (forever) attachToEnd(forever, loop);
  else if (start && loop) attachToEnd(start, block('esp32_forever', undefined, { DO: { block: loop } }));

  return {
    ...next,
    blocks: { languageVersion: 0, ...next.blocks, blocks: tops },
    ...(variables.length > 0 && { variables }),
  };
}
