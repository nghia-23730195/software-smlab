import * as Blockly from 'blockly';
import { CATEGORY_ICONS } from './categoryIcons';

/** Toolbox row with a coloured icon chip. The look lives in index.css, driven by --cat. */
class IconToolboxCategory extends Blockly.ToolboxCategory {
  protected override createIconDom_(): Element {
    const chip = document.createElement('span');
    chip.className = 'smlab-cat-icon';
    const paths = CATEGORY_ICONS[this.getId()] ?? '';
    chip.innerHTML = `<svg viewBox="0 0 24 24" aria-hidden="true">${paths}</svg>`;
    return chip;
  }

  protected override createDom_(): HTMLDivElement {
    const dom = super.createDom_();
    // Labels are hidden when the pane is narrow, so the name must stay reachable on hover
    dom.title = this.getName();
    return dom;
  }

  protected override addColourBorder_(colour: string): void {
    this.rowDiv_?.style.setProperty('--cat', colour || '#646a66');
  }

  override setSelected(isSelected: boolean): void {
    super.setSelected(isSelected);
    if (this.rowDiv_) this.rowDiv_.style.backgroundColor = '';
  }
}

/** Flyout with its own zoom: the default one follows the canvas zoom and crops long blocks. */
class CompactFlyout extends Blockly.VerticalFlyout {
  override getFlyoutScale(): number {
    const paneWidth = this.targetWorkspace?.getParentSvg().clientWidth ?? 0;
    return paneWidth > 0 && paneWidth < 640 ? 0.62 : 0.72;
  }
}

export const FLYOUT_PLUGIN = 'smlabCompactFlyout';

let registered = false;

export function registerPalette(): void {
  if (registered) return;
  registered = true;
  // Scratch's snapping distances. Blockly's default (28) leaves dead zones between stacked
  // blocks while the preview gap is open, so blocks dropped right on target often stay loose.
  Blockly.config.snapRadius = 48;
  Blockly.config.connectingSnapRadius = 68;
  Blockly.config.currentConnectionPreference = 20;
  // Slim scrollbars for mouse users; touch screens keep Blockly's larger grab area
  if (window.matchMedia('(pointer: fine)').matches) Blockly.Scrollbar.scrollbarThickness = 12;
  Blockly.registry.register(
    Blockly.registry.Type.TOOLBOX_ITEM,
    Blockly.ToolboxCategory.registrationName,
    IconToolboxCategory,
    true,
  );
  Blockly.registry.register(
    Blockly.registry.Type.FLYOUTS_VERTICAL_TOOLBOX,
    FLYOUT_PLUGIN,
    CompactFlyout,
    true,
  );
}
