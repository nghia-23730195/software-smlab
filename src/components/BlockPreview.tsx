import * as Blockly from 'blockly';
import { useEffect, useRef, useState } from 'react';
import { registerEsp32Blocks } from '../blockly/blocks';
import { stemTheme } from '../blockly/theme';

export type InsertSampleBlock = (block: Blockly.serialization.blocks.State) => void;

interface BlockPreviewProps {
  state: Record<string, unknown>;
  label: string;
  language?: 'vi' | 'en';
  onInsertBlock?: InsertSampleBlock;
}

const SCALE = 0.62;
const PADDING = 8;

/** A picture of a program: real blocks, but nothing can be clicked or dragged. */
export function BlockPreview({ state, label, language, onInsertBlock }: BlockPreviewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

  const [choices, setChoices] = useState<{ label: string; block: Blockly.serialization.blocks.State }[]>([]);
  const [selected, setSelected] = useState(0);

  useEffect(() => {
    const host = hostRef.current;
    if (!host) return;
    registerEsp32Blocks();
    // Injecting makes the new workspace the main one, which would redirect shortcuts and dialogs
    const main = Blockly.getMainWorkspace();
    const ws = Blockly.inject(host, {
      readOnly: true,
      renderer: 'zelos',
      theme: stemTheme,
      media: `${import.meta.env.BASE_URL}blockly-media/`,
      sounds: false,
      move: { scrollbars: false, drag: false, wheel: false },
      zoom: { startScale: SCALE },
    });
    if (main) Blockly.common.setMainWorkspace(main);

    Blockly.serialization.workspaces.load(state, ws);
    const options = new Map<string, (typeof choices)[number]>();
    for (const block of ws.getAllBlocks(true)) {
      const data = Blockly.serialization.blocks.save(block, { saveIds: false, addNextBlocks: false });
      if (!data) continue;
      // Keep value expressions such as a delay or sensor reading, but leave statement slots empty.
      for (const input of block.inputList) {
        if (input.type === Blockly.inputs.inputTypes.STATEMENT && data.inputs) delete data.inputs[input.name];
      }
      options.set(JSON.stringify(data), { label: block.toString(100), block: data });
    }
    setChoices([...options.values()]);
    setSelected(0);
    const fit = () => {
      const box = ws.getBlocksBoundingBox();
      host.style.width = `${Math.ceil((box.right - box.left) * SCALE) + PADDING * 2}px`;
      host.style.height = `${Math.ceil((box.bottom - box.top) * SCALE) + PADDING * 2}px`;
      Blockly.svgResize(ws);
      ws.translate(PADDING - box.left * SCALE, PADDING - box.top * SCALE);
    };
    fit();
    // Blocks change size once the web font has loaded
    const raf = requestAnimationFrame(fit);

    return () => {
      cancelAnimationFrame(raf);
      ws.dispose();
    };
  }, [state]);

  return (
    <>
    <div className="overflow-x-auto rounded border border-[#E2E5E0] bg-[#FAFBF9]" role="img" aria-label={label}>
      <div ref={hostRef} inert className="smlab-preview pointer-events-none" />
    </div>
    {onInsertBlock && choices.length > 0 && <div className="my-2 flex flex-wrap items-center gap-2">
      <label className="flex min-w-0 flex-1 flex-col gap-1 text-xs font-medium">
        {language === 'en' ? 'Blocks in this activity' : 'Khối trong bài'}
        <select className="max-w-full rounded border bg-white p-2" value={selected}
          onChange={event => setSelected(Number(event.target.value))}>
          {choices.map((choice, i) => <option key={i} value={i}>{choice.label}</option>)}
        </select>
      </label>
      <button type="button" className="self-end rounded border px-3 py-2 text-xs font-semibold text-[#0F766E]"
        onClick={() => onInsertBlock(choices[selected].block)}>
        {language === 'en' ? 'Add block to project' : 'Thêm khối vào dự án'}
      </button>
    </div>}
    </>
  );
}
