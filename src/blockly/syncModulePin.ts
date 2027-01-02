import * as Blockly from 'blockly';
import type { BoardConfig } from '../boards';
import { extractWiringConnections } from '../wiring/extractConnections';

const pinFields = new Set(['PIN', 'TRIG', 'ECHO', 'RX', 'TX', 'CLK', 'SCK', 'MOSI', 'MISO', 'CS', 'DC', 'RST', 'DT', 'DIO']);
const ldrConfigFields = new Set(['MODE', 'DARK', 'BRIGHT']);

function moduleId(block: Blockly.Block, board: BoardConfig, overrides: Record<string, string> = {}) {
  const fields: Record<string, unknown> = {};
  for (const input of block.inputList) {
    for (const field of input.fieldRow) {
      if (field.name) fields[field.name] = field.getValue();
    }
  }
  const state = { blocks: { blocks: [{ type: block.type, fields: { ...fields, ...overrides } }] } };
  return extractWiringConnections(state, board)[0]?.id;
}

/** Change all attached uses of one module terminal in the same undo step. */
export function syncModulePin(workspace: Blockly.Workspace, event: Blockly.Events.BlockChange, board: BoardConfig) {
  const { name, oldValue, newValue } = event;
  if (!event.recordUndo || event.element !== 'field' || !name || oldValue === newValue) return;
  const source = workspace.getBlockById(event.blockId ?? '');
  if (!source || !source.getParent()) return;

  if (source.type === 'esp32_ldr_read' && ldrConfigFields.has(name) && newValue != null) {
    const id = moduleId(source, board);
    if (!id) return;
    const peers = workspace
      .getAllBlocks(false)
      .filter(
        (block) =>
          block !== source &&
          block.type === 'esp32_ldr_read' &&
          block.getParent() &&
          String(block.getFieldValue(name)) !== String(newValue) &&
          moduleId(block, board) === id,
      );
    if (!peers.length) return;
    const group = Blockly.Events.getGroup();
    Blockly.Events.setGroup(event.group || true);
    event.group = Blockly.Events.getGroup();
    try {
      for (const block of peers) block.setFieldValue(newValue, name);
    } finally {
      Blockly.Events.setGroup(group);
    }
    return;
  }

  if (!pinFields.has(name) || typeof oldValue !== 'string' || typeof newValue !== 'string') return;
  if (source.getFieldValue(name) !== newValue) return;
  const before = moduleId(source, board, { [name]: oldValue });
  if (!before || before === moduleId(source, board)) return;
  const peers = workspace.getAllBlocks(false).filter(block =>
    block !== source && block.getParent() && block.getFieldValue(name) === oldValue && moduleId(block, board) === before);
  if (!peers.length) return;
  const group = Blockly.Events.getGroup();
  Blockly.Events.setGroup(event.group || true);
  event.group = Blockly.Events.getGroup();
  try {
    for (const block of peers) block.setFieldValue(newValue, name);
  } finally {
    Blockly.Events.setGroup(group);
  }
}
