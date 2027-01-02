import { syncModulePin } from '../blockly/syncModulePin';
import * as Blockly from 'blockly';
import { Unlink } from 'lucide-react';
import { forwardRef, useEffect, useImperativeHandle, useRef, useState } from 'react';
import { searchBlocks } from '../blockly/blockSearch';
import { registerEsp32Blocks } from '../blockly/blocks';
import { generateBoardCode, registerMicroPythonGenerators } from '../blockly/generators';
import { applyBlocklyLocale } from '../blockly/locale';
import { markLooseBlocks } from '../blockly/looseBlocks';
import { FLYOUT_PLUGIN, registerPalette } from '../blockly/palette';
import { stemTheme } from '../blockly/theme';
import { filterToolbox, getStemToolbox, type PaletteFilter } from '../blockly/toolbox';
import type { BoardConfig } from '../boards';
import { getTranslations, type Language } from '../i18n';
import { BlocklyDialog } from './BlocklyDialog';
import { EditorToolbar } from './EditorToolbar';

export interface BlocklyWorkspaceHandle {
  getWorkspaceState: () => Record<string, unknown>;
  /** Replaces the current blocks (undoable). Throws, leaving them untouched, if the state is invalid. */
  loadWorkspaceState: (state: Record<string, unknown>) => void;
  insertBlock: (state: Blockly.serialization.blocks.State) => void;
  clearWorkspace: () => void;
  /** Give the editor the keyboard, so that shortcuts such as Ctrl+Z act on the blocks. */
  focus: () => void;
  regenerateCode: () => void;
  /** Glow the block that is currently running, or none. */
  highlightBlock: (blockId: string | null) => void;
}

interface BlocklyWorkspaceProps {
  board: BoardConfig;
  language: Language;
  layoutKey?: string;
  initialState?: Record<string, unknown> | null;
  onCodeChange: (code: string, workspaceState: Record<string, unknown>) => void;
  onNotify: (type: 'info' | 'error', message: string) => void;
}

interface EditorStatus {
  canUndo: boolean;
  canRedo: boolean;
  isEmpty: boolean;
  looseCount: number;
}

const FILTER_KEY = 'software-smlab:palette-filter:v1';
const RUNNING_CLASS = 'smlab-running';

function loadSavedFilter(): PaletteFilter {
  try {
    const saved = localStorage.getItem(FILTER_KEY);
    return saved === 'core' || saved === 'parts' ? saved : 'all';
  } catch {
    return 'all';
  }
}

/** Bring the top-left of the program into view, clear of the palette. */
function scrollToStart(ws: Blockly.WorkspaceSvg): void {
  const box = ws.getBlocksBoundingBox();
  ws.scroll(28 - box.left * ws.scale, 40 - box.top * ws.scale);
}

export const BlocklyWorkspace = forwardRef<BlocklyWorkspaceHandle, BlocklyWorkspaceProps>(
  function BlocklyWorkspace(
    { board, language, layoutKey, initialState, onCodeChange, onNotify },
    ref,
  ) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const workspaceRef = useRef<Blockly.WorkspaceSvg | null>(null);
    const savedStateRef = useRef<Record<string, unknown> | null>(initialState ?? null);
    const boardRef = useRef<BoardConfig>(board);
    const languageRef = useRef<Language>(language);
    const onCodeChangeRef = useRef(onCodeChange);
    const loadedBoardIdRef = useRef(board.id);
    const looseBlockIdRef = useRef<string | null>(null);
    const runningBlockRef = useRef<SVGElement | null>(null);

    const [query, setQuery] = useState('');
    const [filter, setFilter] = useState<PaletteFilter>(loadSavedFilter);
    const filterRef = useRef(filter);
    const [status, setStatus] = useState<EditorStatus>({
      canUndo: false,
      canRedo: false,
      isEmpty: true,
      looseCount: 0,
    });
    const t = getTranslations(language).editor;

    boardRef.current = board;
    languageRef.current = language;
    onCodeChangeRef.current = onCodeChange;
    filterRef.current = filter;

    const emitChange = () => {
      const ws = workspaceRef.current;
      if (!ws) return;
      const loose = markLooseBlocks(ws);
      looseBlockIdRef.current = loose[0]?.id ?? null;

      let code: string;
      try {
        code = generateBoardCode(ws, boardRef.current, languageRef.current);
      } catch (err) {
        // One unsupported block must not stop autosave or freeze the code panel
        const comment = boardRef.current.codeTarget === 'arduino-cpp' ? '//' : '#';
        const reason = err instanceof Error ? err.message : String(err);
        code = `${comment} ${getTranslations(languageRef.current).editor.codeError}: ${reason}\n`;
      }
      const state = Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      savedStateRef.current = state;
      onCodeChangeRef.current(code, state);

      const next: EditorStatus = {
        canUndo: ws.getUndoStack().length > 0,
        canRedo: ws.getRedoStack().length > 0,
        isEmpty: ws.getTopBlocks(false).length === 0,
        looseCount: loose.length,
      };
      setStatus((prev) =>
        (Object.keys(next) as (keyof EditorStatus)[]).every((k) => prev[k] === next[k]) ? prev : next,
      );
    };

    const clearBlocks = () => {
      const ws = workspaceRef.current;
      if (!ws) return;
      Blockly.Events.setGroup(true);
      try {
        for (const block of ws.getTopBlocks(false)) block.dispose(false);
      } finally {
        Blockly.Events.setGroup(false);
      }
    };

    useImperativeHandle(ref, () => ({
      getWorkspaceState: () => {
        const ws = workspaceRef.current;
        if (!ws) return savedStateRef.current ?? {};
        return Blockly.serialization.workspaces.save(ws) as Record<string, unknown>;
      },
      loadWorkspaceState: (state: Record<string, unknown>) => {
        const ws = workspaceRef.current;
        if (!ws) {
          savedStateRef.current = state;
          return;
        }
        const previous = Blockly.serialization.workspaces.save(ws);
        try {
          Blockly.serialization.workspaces.load(state, ws, { recordUndo: true });
        } catch (err) {
          Blockly.serialization.workspaces.load(previous, ws);
          ws.clearUndo();
          emitChange();
          throw err;
        }
        emitChange();
        scrollToStart(ws);
      },
      insertBlock: (state) => {
        const ws = workspaceRef.current;
        if (!ws) throw new Error(t.loadError);
        const box = ws.getBlocksBoundingBox();
        const x = Number.isFinite(box.left) ? box.left : 32;
        const y = Number.isFinite(box.bottom) ? box.bottom + 40 : 32;
        Blockly.Events.setGroup(true);
        try {
          const block = Blockly.serialization.blocks.append({ ...state, x, y }, ws, { recordUndo: true });
          ws.centerOnBlock(block.id);
          if (block instanceof Blockly.BlockSvg) Blockly.common.setSelected(block);
        } finally {
          Blockly.Events.setGroup(false);
        }
        emitChange();
      },
      clearWorkspace: clearBlocks,
      focus: () => {
        if (workspaceRef.current) Blockly.getFocusManager().focusTree(workspaceRef.current);
      },
      regenerateCode: emitChange,
      highlightBlock: (blockId: string | null) => {
        runningBlockRef.current?.classList.remove(RUNNING_CLASS);
        const block = blockId ? workspaceRef.current?.getBlockById(blockId) : null;
        runningBlockRef.current = block?.getSvgRoot() ?? null;
        runningBlockRef.current?.classList.add(RUNNING_CLASS);
      },
    }));

    // Re-inject Blockly cleanly whenever language changes so built-in blocks,
    // custom blocks, toolbox categories, and context menus all re-localize
    useEffect(() => {
      const container = containerRef.current;
      if (!container) return;

      applyBlocklyLocale(language);
      registerEsp32Blocks();
      registerMicroPythonGenerators();
      registerPalette();
      container.innerHTML = '';

      const workspace = Blockly.inject(container, {
        toolbox: filterToolbox(getStemToolbox(language), filterRef.current),
        plugins: { flyoutsVerticalToolbox: FLYOUT_PLUGIN },
        // Served locally so icons and sounds also work offline
        media: `${import.meta.env.BASE_URL}blockly-media/`,
        theme: stemTheme,
        renderer: 'zelos',
        grid: {
          spacing: 24,
          length: 3,
          colour: '#CBD5E1',
          snap: true,
        },
        zoom: {
          controls: true,
          wheel: true,
          startScale: 0.8,
          maxScale: 2,
          minScale: 0.4,
          scaleSpeed: 1.15,
        },
        trashcan: true,
        // Wheel scrolls and Ctrl+wheel zooms, as in Scratch
        move: {
          scrollbars: true,
          drag: true,
          wheel: true,
        },
      });

      workspaceRef.current = workspace;

      const stateToLoad = savedStateRef.current;
      if (stateToLoad && Object.keys(stateToLoad).length > 0) {
        try {
          Blockly.serialization.workspaces.load(stateToLoad, workspace);
        } catch {
          // Ignore malformed saved state
        }
      }

      // A single drag or load fires many events: regenerate once per batch
      let pending = 0;
      const scheduleEmit = () => {
        if (pending) return;
        pending = window.setTimeout(() => {
          pending = 0;
          if (workspace.isDragging()) return;
          emitChange();
        }, 0);
      };

      const handleWorkspaceEvent = (event: Blockly.Events.Abstract) => {
        if (event.type === Blockly.Events.TOOLBOX_ITEM_SELECT) {
          if ((event as Blockly.Events.ToolboxItemSelect).newItem) setQuery('');
          return;
        }
        if (event.type === Blockly.Events.BLOCK_CHANGE) {
          syncModulePin(workspace, event as Blockly.Events.BlockChange, boardRef.current);
        }
        const isDrag = event.type === Blockly.Events.BLOCK_DRAG;
        const isDragStart = isDrag && (event as Blockly.Events.BlockDrag).isStart;
        // Search results are not tied to a category, so Blockly would leave them covering the canvas
        if (isDragStart) workspace.getToolbox()?.getFlyout()?.hide();
        if (event.isUiEvent && (!isDrag || isDragStart)) return;
        scheduleEmit();
      };
      workspace.addChangeListener(handleWorkspaceEvent);

      emitChange();

      let rafId = 0;
      const observer = new ResizeObserver(() => {
        Blockly.svgResize(workspace);
        cancelAnimationFrame(rafId);
        rafId = requestAnimationFrame(() => {
          Blockly.svgResize(workspace);
        });
      });
      observer.observe(container);

      return () => {
        cancelAnimationFrame(rafId);
        observer.disconnect();
        workspace.removeChangeListener(handleWorkspaceEvent);
        if (pending) {
          window.clearTimeout(pending);
          emitChange();
        }
        savedStateRef.current = Blockly.serialization.workspaces.save(workspace) as Record<
          string,
          unknown
        >;
        runningBlockRef.current = null;
        workspace.dispose();
        workspaceRef.current = null;
      };
    }, [language]);

    // Recalculate Blockly SVG metrics immediately whenever pane layout or viewMode changes
    useEffect(() => {
      const ws = workspaceRef.current;
      if (!ws) return;
      Blockly.svgResize(ws);
      const raf = requestAnimationFrame(() => {
        Blockly.svgResize(ws);
      });
      const timer = window.setTimeout(() => {
        Blockly.svgResize(ws);
      }, 50);
      return () => {
        cancelAnimationFrame(raf);
        window.clearTimeout(timer);
      };
    }, [layoutKey]);

    // Refresh code & dropdown labels when active board changes
    useEffect(() => {
      const ws = workspaceRef.current;
      if (!ws || loadedBoardIdRef.current === board.id) return;
      loadedBoardIdRef.current = board.id;
      Blockly.serialization.workspaces.load(Blockly.serialization.workspaces.save(ws), ws);
      ws.clearUndo();
      emitChange();
    }, [board.id]);

    const handleFilterChange = (next: PaletteFilter) => {
      setFilter(next);
      setQuery('');
      const ws = workspaceRef.current;
      ws?.getToolbox()?.clearSelection();
      ws?.updateToolbox(filterToolbox(getStemToolbox(language), next));
      try {
        localStorage.setItem(FILTER_KEY, next);
      } catch {
        // Ignore storage quota errors
      }
    };

    const handleQueryChange = (next: string) => {
      setQuery(next);
      const toolbox = workspaceRef.current?.getToolbox();
      const flyout = toolbox?.getFlyout();
      if (!toolbox || !flyout) return;
      toolbox.clearSelection();
      if (!next.trim()) {
        flyout.hide();
        return;
      }
      const results = searchBlocks(next, language);
      flyout.show(
        (results.length > 0
          ? results
          : [{ kind: 'label', text: t.noResults(next.trim()) }]) as Blockly.utils.toolbox.FlyoutItemInfoArray,
      );
    };

    const showLooseBlock = () => {
      const ws = workspaceRef.current;
      const block = looseBlockIdRef.current ? ws?.getBlockById(looseBlockIdRef.current) : null;
      if (!ws || !block) return;
      ws.centerOnBlock(block.id);
      Blockly.common.setSelected(block);
    };

    return (
      <div className="flex h-full w-full flex-col">
        <EditorToolbar
          language={language}
          query={query}
          onQueryChange={handleQueryChange}
          filter={filter}
          onFilterChange={handleFilterChange}
          canUndo={status.canUndo}
          canRedo={status.canRedo}
          isEmpty={status.isEmpty}
          onUndo={() => workspaceRef.current?.undo(false)}
          onRedo={() => workspaceRef.current?.undo(true)}
          onTidy={() => {
            const ws = workspaceRef.current;
            if (!ws) return;
            ws.cleanUp();
            scrollToStart(ws);
          }}
          onFit={() => workspaceRef.current?.zoomToFit()}
          onClear={() => {
            clearBlocks();
            onNotify('info', t.cleared);
          }}
        />
        <div className="smlab-blocks relative min-h-0 flex-1">
          <div ref={containerRef} className="absolute inset-0 overflow-hidden" />
          {status.looseCount > 0 && (
            <div
              role="status"
              className="smlab-loose-notice flex items-center gap-2 rounded-md border border-[#FCD34D] bg-[#FFFBEB] py-1 pr-1 pl-2.5 text-xs text-[#78350F]"
            >
              <Unlink className="h-3.5 w-3.5 shrink-0" />
              <span>{t.looseBlocks(status.looseCount)}</span>
              <button
                type="button"
                onClick={showLooseBlock}
                className="shrink-0 rounded px-2 py-0.5 font-semibold underline-offset-2 transition hover:bg-[#FEF3C7] hover:underline"
              >
                {t.showLoose}
              </button>
            </div>
          )}
        </div>
        <BlocklyDialog language={language} />
      </div>
    );
  },
);

