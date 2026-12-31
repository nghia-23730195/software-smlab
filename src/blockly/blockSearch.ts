import * as Blockly from 'blockly';
import type { Language } from '../i18n';
import { stripDiacritics } from './diacritics';
import { getStemToolbox, type ToolboxBlock } from './toolbox';

interface IndexedBlock {
  item: ToolboxBlock;
  label: string;
  extra: string;
}

const indexByLanguage = new Map<Language, IndexedBlock[]>();

/** Lower-case and strip Vietnamese diacritics, so "nhiet do" finds "Nhiệt độ". */
export function foldText(text: string): string {
  return stripDiacritics(text).toLowerCase();
}

function buildIndex(lang: Language): IndexedBlock[] {
  const ws = new Blockly.Workspace();
  const seen = new Set<string>();
  const index: IndexedBlock[] = [];
  try {
    for (const category of getStemToolbox(lang).contents) {
      if (category.kind !== 'category') continue;
      for (const item of category.contents ?? []) {
        const key = item.type + JSON.stringify(item.extraState ?? null);
        if (seen.has(key)) continue;
        seen.add(key);
        const block = Blockly.serialization.blocks.append(
          { type: item.type, extraState: item.extraState },
          ws,
        );
        index.push({
          item,
          label: foldText(block.toString()),
          extra: foldText(`${category.name} ${block.getTooltip()} ${item.type.replace(/_/g, ' ')}`),
        });
      }
    }
  } finally {
    ws.dispose();
  }
  return index;
}

/** Every word must match; blocks whose own label matches come before category/tooltip matches. */
export function searchBlocks(query: string, lang: Language): ToolboxBlock[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  if (words.length === 0) return [];
  let index = indexByLanguage.get(lang);
  if (!index) {
    index = buildIndex(lang);
    indexByLanguage.set(lang, index);
  }
  const inLabel: ToolboxBlock[] = [];
  const elsewhere: ToolboxBlock[] = [];
  for (const { item, label, extra } of index) {
    if (words.every((w) => label.includes(w))) inLabel.push(item);
    else if (words.every((w) => label.includes(w) || extra.includes(w))) elsewhere.push(item);
  }
  return [...inLabel, ...elsewhere];
}
