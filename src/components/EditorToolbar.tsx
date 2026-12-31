import { Maximize, Redo2, Rows3, Search, Trash2, Undo2, X, type LucideIcon } from 'lucide-react';
import type { PaletteFilter } from '../blockly/toolbox';
import { getTranslations, type Language } from '../i18n';

interface EditorToolbarProps {
  language: Language;
  query: string;
  onQueryChange: (query: string) => void;
  filter: PaletteFilter;
  onFilterChange: (filter: PaletteFilter) => void;
  canUndo: boolean;
  canRedo: boolean;
  isEmpty: boolean;
  onUndo: () => void;
  onRedo: () => void;
  onTidy: () => void;
  onFit: () => void;
  onClear: () => void;
}

export function EditorToolbar({
  language,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  canUndo,
  canRedo,
  isEmpty,
  onUndo,
  onRedo,
  onTidy,
  onFit,
  onClear,
}: EditorToolbarProps) {
  const t = getTranslations(language).editor;

  const filters: [PaletteFilter, string][] = [
    ['all', t.filterAll],
    ['core', t.filterCore],
    ['parts', t.filterParts],
  ];
  const actions: [string, LucideIcon, () => void, boolean][] = [
    [t.undo, Undo2, onUndo, !canUndo],
    [t.redo, Redo2, onRedo, !canRedo],
    [t.tidy, Rows3, onTidy, isEmpty],
    [t.fit, Maximize, onFit, isEmpty],
    [t.clearAll, Trash2, onClear, isEmpty],
  ];

  return (
    <div className="@container shrink-0 border-b border-[#E2E5E0] bg-white">
      <div className="flex min-h-10 flex-wrap items-center gap-x-2 gap-y-1.5 px-2 py-1.5">
        <div className="relative min-w-0 max-w-64 flex-1 @max-md:max-w-none @max-md:basis-full">
          <Search className="pointer-events-none absolute top-1/2 left-2 h-3.5 w-3.5 -translate-y-1/2 text-[#6B726E]" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            onClick={() => query && onQueryChange(query)}
            onKeyDown={(e) => e.key === 'Escape' && onQueryChange('')}
            placeholder={t.search}
            aria-label={t.searchAria}
            className="h-7 w-full rounded-md border border-[#D8DCD6] bg-[#FAFBF9] pr-7 pl-7 text-xs text-[#141615] transition placeholder:text-[#6B726E] focus:border-[#0F766E] focus:bg-white focus:ring-2 focus:ring-[#0F766E]/20 focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.clearSearch}
              title={t.clearSearch}
              className="absolute top-1/2 right-1 flex h-5 w-5 -translate-y-1/2 items-center justify-center rounded text-[#6B726E] hover:bg-[#EEF0EC] hover:text-[#141615]"
            >
              <X className="h-3 w-3" />
            </button>
          )}
        </div>

        <div
          role="group"
          aria-label={t.filterAria}
          className="flex h-7 shrink-0 items-center rounded-md border border-[#E2E5E0] bg-[#FAFBF9] p-0.5 text-[11px] font-medium"
        >
          {filters.map(([id, label]) => (
            <button
              key={id}
              type="button"
              aria-pressed={filter === id}
              onClick={() => onFilterChange(id)}
              className={`rounded px-2 py-0.5 whitespace-nowrap transition ${
                filter === id
                  ? 'bg-white font-semibold text-[#0F766E] ring-1 ring-[#D8DCD6]'
                  : 'text-[#5C615E] hover:text-[#141615]'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="ml-auto flex shrink-0 items-center">
          {actions.map(([label, Icon, onClick, disabled]) => (
            <button
              key={label}
              type="button"
              onClick={onClick}
              disabled={disabled}
              title={label}
              aria-label={label}
              className="flex h-7 w-7 items-center justify-center rounded text-[#4A4F4C] transition hover:bg-[#EEF0EC] hover:text-[#141615] disabled:pointer-events-none disabled:opacity-35"
            >
              <Icon className="h-3.5 w-3.5" />
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
