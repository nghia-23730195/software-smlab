import * as Blockly from 'blockly';
import { expect, it } from 'vitest';
import { registerEsp32Blocks } from '../blockly/blocks';
import { syncModulePin } from '../blockly/syncModulePin';
import { setActiveBoard } from '../boards';
import { extractWiringConnections } from '../wiring/extractConnections';

it('moves both uses of a PIR to the new GPIO and preserves a separate PIR', () => {
  const board = setActiveBoard('nodemcu-32s');
  registerEsp32Blocks();
  const ws = new Blockly.Workspace();
  try {
    const pins = ['27', '27', '25'];
    Blockly.serialization.workspaces.load({ blocks: { languageVersion: 0, blocks: pins.map((PIN, i) => ({
      type: 'esp32_on_start', inputs: { DO: { block: { type: 'controls_if', inputs: {
        IF0: { block: { type: 'esp32_pir_motion', id: 'pir' + i, fields: { PIN, TRIGGER: i === 1 ? 'EDGE' : 'ACTIVE' } } },
      } } } },
    })) } }, ws);
    const source = ws.getBlockById('pir0')!;
    source.setFieldValue('26', 'PIN');
    syncModulePin(ws, new Blockly.Events.BlockChange(source, 'field', 'PIN', '27', '26'), board);
    expect(ws.getBlockById('pir1')!.getFieldValue('PIN')).toBe('26');
    expect(ws.getBlockById('pir2')!.getFieldValue('PIN')).toBe('25');
    const modules = extractWiringConnections(Blockly.serialization.workspaces.save(ws), board);
    expect(modules.map(module => module.id).sort()).toEqual(['pir_25', 'pir_26']);
  } finally {
    ws.dispose();
  }
});

it('syncs pin and calibration settings across two LDR A/AO blocks sharing the same sensor pin', () => {
  const board = setActiveBoard('esp32-devkit');
  registerEsp32Blocks();
  const ws = new Blockly.Workspace();
  try {
    Blockly.serialization.workspaces.load(
      {
        blocks: {
          languageVersion: 0,
          blocks: [
            {
              type: 'esp32_on_start',
              inputs: {
                DO: {
                  block: {
                    type: 'esp32_serial_print',
                    inputs: {
                      TEXT: { block: { type: 'esp32_ldr_read', id: 'ldr0', fields: { PIN: '34' } } },
                    },
                    next: {
                      block: {
                        type: 'esp32_serial_print',
                        inputs: {
                          TEXT: { block: { type: 'esp32_ldr_read', id: 'ldr1', fields: { PIN: '34' } } },
                        },
                      },
                    },
                  },
                },
              },
            },
          ],
        },
      },
      ws,
    );
    const b0 = ws.getBlockById('ldr0')!;
    const b1 = ws.getBlockById('ldr1')!;
    b0.setFieldValue(88, 'DARK');
    syncModulePin(ws, new Blockly.Events.BlockChange(b0, 'field', 'DARK', 92, 88), board);
    expect(Number(b1.getFieldValue('DARK'))).toBe(88);
  } finally {
    ws.dispose();
  }
});
