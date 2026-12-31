import * as Blockly from 'blockly';

const LOOSE_REASON = 'SMLAB_LOOSE';
const ROOT_TYPES = new Set([
  'esp32_on_start',
  'esp32_forever',
  'procedures_defnoreturn',
  'procedures_defreturn',
]);

/**
 * As in Scratch, a stack only runs when it hangs off a starting block. Loose stacks are
 * disabled (greyed out and left out of the generated code). Returns the loose top blocks.
 */
export function markLooseBlocks(workspace: Blockly.Workspace): Blockly.Block[] {
  const loose: Blockly.Block[] = [];
  const recordUndo = Blockly.Events.getRecordUndo();
  Blockly.Events.setRecordUndo(false);
  try {
    for (const top of workspace.getTopBlocks(true)) {
      if (top.isInsertionMarker()) continue;
      const isLoose = !ROOT_TYPES.has(top.type);
      if (isLoose) loose.push(top);
      for (const block of top.getDescendants(false)) {
        if (block.hasDisabledReason(LOOSE_REASON) !== isLoose) {
          block.setDisabledReason(isLoose, LOOSE_REASON);
        }
      }
    }
  } finally {
    Blockly.Events.setRecordUndo(recordUndo);
  }
  return loose;
}
