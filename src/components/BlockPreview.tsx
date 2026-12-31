import * as Blockly from 'blockly';
import { useEffect, useRef } from 'react';
import { registerEsp32Blocks } from '../blockly/blocks';
import { stemTheme } from '../blockly/theme';

interface BlockPreviewProps {
  state: Record<string, unknown>;
  label: string;
}

const SCALE = 0.62;
const PADDING = 8;

/** A picture of a program: real blocks, but nothing can be clicked or dragged. */
export function BlockPreview({ state, label }: BlockPreviewProps) {
  const hostRef = useRef<HTMLDivElement | null>(null);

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
    <div className="overflow-x-auto rounded border border-[#E2E5E0] bg-[#FAFBF9]" role="img" aria-label={label}>
      <div ref={hostRef} inert className="smlab-preview pointer-events-none" />
    </div>
  );
}
