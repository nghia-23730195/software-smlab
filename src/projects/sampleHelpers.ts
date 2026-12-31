export type BlockJson = Record<string, unknown>;

export const num = (n: number): BlockJson => ({
  shadow: { type: 'math_number', fields: { NUM: n } },
});

export const txt = (s: string): BlockJson => ({
  shadow: { type: 'text', fields: { TEXT: s } },
});

export const blk = (
  type: string,
  fields?: Record<string, unknown>,
  inputs?: Record<string, unknown>,
  extraState?: Record<string, unknown>,
): BlockJson => ({
  type,
  ...(fields ? { fields } : {}),
  ...(inputs ? { inputs } : {}),
  ...(extraState ? { extraState } : {}),
});

/** Joins label string + value block into a single text_join expression */
export const labelVal = (prefix: string, valueBlock: BlockJson): BlockJson => ({
  block: {
    type: 'text_join',
    extraState: { itemCount: 2 },
    inputs: {
      ADD0: txt(prefix),
      ADD1: { block: valueBlock },
    },
  },
});

export const printText = (s: string): BlockJson =>
  blk('esp32_serial_print', undefined, { TEXT: txt(s) });

export const printBlock = (valueBlock: BlockJson): BlockJson =>
  blk('esp32_serial_print', undefined, { TEXT: { block: valueBlock } });

export const printLabeled = (prefix: string, valueBlock: BlockJson): BlockJson =>
  blk('esp32_serial_print', undefined, { TEXT: labelVal(prefix, valueBlock) });

export const waitMs = (ms: number): BlockJson =>
  blk('esp32_sleep_ms', undefined, { MS: num(ms) });

export const waitSec = (s: number): BlockJson =>
  blk('esp32_sleep_s', undefined, { SEC: num(s) });

export const cmp = (aBlock: BlockJson, op: 'GT' | 'LT' | 'GTE' | 'LTE' | 'EQ' | 'NEQ', bVal: number): BlockJson =>
  blk('logic_compare', { OP: op }, { A: { block: aBlock }, B: num(bVal) });

/** Chains an array of statement blocks via `next: { block: ... }` */
export function chain(statements: BlockJson[]): BlockJson {
  if (statements.length === 0) return waitMs(500);
  let head: BlockJson | null = null;
  for (let i = statements.length - 1; i >= 0; i -= 1) {
    const cur = { ...statements[i] };
    if (head) {
      cur.next = { block: head };
    }
    head = cur;
  }
  return head!;
}

export function ifThenElse(condBlock: BlockJson, thenStmts: BlockJson[], elseStmts?: BlockJson[]): BlockJson {
  if (elseStmts && elseStmts.length > 0) {
    return blk(
      'controls_if',
      undefined,
      {
        IF0: { block: condBlock },
        DO0: { block: chain(thenStmts) },
        ELSE: { block: chain(elseStmts) },
      },
      { hasElse: true },
    );
  }
  return blk('controls_if', undefined, {
    IF0: { block: condBlock },
    DO0: { block: chain(thenStmts) },
  });
}

/** Wraps setup statements + an infinite forever loop inside `esp32_on_start` with zero loose blocks */
export function programLoop(setupStmts: BlockJson[], loopStmts: BlockJson[]): Record<string, unknown> {
  const foreverBlock = blk('esp32_forever', undefined, {
    DO: { block: chain(loopStmts) },
  });
  const all = [...setupStmts, foreverBlock];
  return {
    blocks: {
      languageVersion: 0,
      blocks: [
        {
          type: 'esp32_on_start',
          x: 36,
          y: 36,
          inputs: {
            DO: { block: chain(all) },
          },
        },
      ],
    },
  };
}
