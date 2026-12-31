import { ArrowUpRight, BookOpen, Cpu, Search, X } from 'lucide-react';
import { useMemo, useState } from 'react';
import { stripDiacritics } from '../blockly/diacritics';
import type { BoardConfig } from '../boards';
import { getTranslations, type Language } from '../i18n';
import {
  SAMPLE_CATEGORIES,
  SAMPLE_PROJECTS,
  type SampleCategoryId,
  type SampleProject,
} from '../projects/samples';

interface SamplesModalProps {
  language: Language;
  board: BoardConfig;
  onSelectSample: (sample: SampleProject) => void;
  onClose: () => void;
}

function fold(s: string): string {
  return stripDiacritics(s).toLowerCase();
}

export function SamplesModal({ language, board, onSelectSample, onClose }: SamplesModalProps) {
  const t = getTranslations(language).samplesModal;
  const isEn = language === 'en';
  const [selectedCategory, setSelectedCategory] = useState<SampleCategoryId>('all');
  const [query, setQuery] = useState('');

  const categoryCounts = useMemo(() => {
    const counts: Record<string, number> = { all: SAMPLE_PROJECTS.length };
    for (const s of SAMPLE_PROJECTS) {
      const cat = s.category ?? 'iot_core';
      counts[cat] = (counts[cat] ?? 0) + 1;
    }
    return counts;
  }, []);

  const filteredSamples = useMemo(() => {
    const words = fold(query).split(/\s+/).filter(Boolean);
    return SAMPLE_PROJECTS.filter((s) => {
      const cat = s.category ?? 'iot_core';
      if (selectedCategory !== 'all' && cat !== selectedCategory) return false;
      if (words.length === 0) return true;
      const hay = fold(
        `${s.moduleBadge ?? ''} ${s.title.vi} ${s.title.en} ${s.description.vi} ${s.description.en}`,
      );
      return words.every((w) => hay.includes(w));
    });
  }, [selectedCategory, query]);

  const levelBadgeClass = (level: SampleProject['level']) => {
    if (level === 'basic') return 'border-[#B7DFC5] bg-[#F1FAF4] text-[#156A36]';
    if (level === 'iot') return 'border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]';
    return 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]';
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/50 p-3 sm:p-5">
      <div className="flex h-[88vh] w-full max-w-5xl flex-col overflow-hidden rounded-lg border border-[#D8DCD6] bg-white shadow-2xl">
        {/* Header + Search Bar */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E5E0] bg-[#FAFBF9] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-8 w-8 items-center justify-center rounded-md border border-[#CDE6E1] bg-[#E6F4F1] text-[#0F766E]">
              <BookOpen className="h-4 w-4" />
            </div>
            <div>
              <div className="flex items-center gap-2">
                <h3 className="text-sm font-semibold text-[#141615]">{t.title}</h3>
                <span className="rounded-full border border-[#D8DCD6] bg-white px-2 py-0.5 font-mono text-[11px] font-medium text-[#0F766E]">
                  {SAMPLE_PROJECTS.length} {isEn ? 'examples' : 'bài ví dụ'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#5C615E]">
                {t.subtitlePrefix}{' '}
                <span className="font-mono font-semibold text-[#141615]">{board.name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-1 items-center justify-end gap-2 sm:max-w-sm">
            <div className="relative flex-1">
              <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B726E]" />
              <input
                type="text"
                value={query}
                onChange={(e) => setQuery(e.target.value)}
                placeholder={
                  isEn
                    ? 'Search module (DHT11, RFID, LCD 2004, PMS5003...)'
                    : 'Tìm module (DHT11, RFID, LCD 2004, vân tay, độ ẩm...)'
                }
                className="h-8 w-full rounded-md border border-[#D8DCD6] bg-white pr-7 pl-8 text-xs text-[#141615] placeholder-[#8A918C] transition focus:border-[#0F766E] focus:outline-none"
              />
              {query && (
                <button
                  type="button"
                  onClick={() => setQuery('')}
                  className="absolute top-1/2 right-2 -translate-y-1/2 text-[#6B726E] hover:text-[#141615]"
                  aria-label="Clear search"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              )}
            </div>

            <button
              type="button"
              onClick={onClose}
              className="rounded-md p-1.5 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
              aria-label="Close"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Body: Left Category Sidebar + Right Sample Cards */}
        <div className="flex min-h-0 flex-1 flex-col md:flex-row">
          {/* Category Filter Navigation */}
          <nav
            aria-label={isEn ? 'Module categories' : 'Nhóm module'}
            className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-[#E2E5E0] bg-[#F5F6F4] p-2 md:w-60 md:flex-col md:overflow-y-auto md:border-r md:border-b-0 md:p-2.5"
          >
            {SAMPLE_CATEGORIES.map((cat) => {
              const active = selectedCategory === cat.id;
              const count = categoryCounts[cat.id] ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  onClick={() => setSelectedCategory(cat.id)}
                  className={`flex shrink-0 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                    active
                      ? 'bg-white font-semibold text-[#0F766E] shadow-2xs ring-1 ring-[#D8DCD6]'
                      : 'font-medium text-[#4A4F4C] hover:bg-[#EAECE8] hover:text-[#141615]'
                  }`}
                >
                  <span className="truncate">{cat.label[language]}</span>
                  <span
                    className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                      active ? 'bg-[#E6F4F1] text-[#0F766E]' : 'bg-[#E6E9E4] text-[#5C615E]'
                    }`}
                  >
                    {count}
                  </span>
                </button>
              );
            })}
          </nav>

          {/* Cards Grid */}
          <div className="min-h-0 flex-1 overflow-y-auto bg-[#ECEEE9]">
            {filteredSamples.length === 0 ? (
              <div className="flex h-full flex-col items-center justify-center bg-white p-8 text-center">
                <p className="text-sm font-medium text-[#141615]">
                  {isEn ? 'No matching module examples found.' : 'Không tìm thấy bài ví dụ khớp từ khóa.'}
                </p>
                <button
                  type="button"
                  onClick={() => {
                    setQuery('');
                    setSelectedCategory('all');
                  }}
                  className="mt-3 rounded-md border border-[#D8DCD6] bg-[#FAFBF9] px-3 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-[#F1F3EF]"
                >
                  {isEn ? 'Show all examples' : 'Xem tất cả bài ví dụ'}
                </button>
              </div>
            ) : (
              <div className="grid gap-px sm:grid-cols-2">
                {filteredSamples.map((sample) => (
                  <div
                    key={sample.id}
                    className="flex flex-col justify-between bg-white p-4 transition hover:bg-[#FAFBF9]"
                  >
                    <div>
                      <div className="mb-1.5 flex items-center justify-between gap-2">
                        <span className="inline-flex items-center gap-1 rounded border border-[#D8DCD6] bg-[#F5F6F4] px-2 py-0.5 font-mono text-[10.5px] font-semibold text-[#0F766E]">
                          <Cpu className="h-3 w-3 shrink-0" />
                          {sample.moduleBadge ?? 'ESP32 / Arduino'}
                        </span>
                        <span
                          className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-medium uppercase tracking-wider ${levelBadgeClass(sample.level)}`}
                        >
                          {t.levels[sample.level]}
                        </span>
                      </div>

                      <h4 className="text-[13px] leading-snug font-semibold text-[#141615]">
                        {sample.title[language]}
                      </h4>

                      <p className="mt-1.5 text-xs leading-relaxed text-[#4A4F4C]">
                        {sample.description[language]}
                      </p>

                      <p className="mt-2.5 border-l-2 border-[#0F766E]/40 pl-2.5 text-[11px] leading-relaxed text-[#5C615E]">
                        <span className="font-semibold text-[#141615]">{t.wiringLabel}</span>{' '}
                        {sample.wiringNote[language]}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => onSelectSample(sample)}
                      className="mt-3.5 flex w-fit items-center gap-1 rounded-md border border-[#D8DCD6] bg-white px-2.5 py-1 text-xs font-semibold text-[#141615] transition hover:border-[#0F766E] hover:bg-[#E6F4F1] hover:text-[#0F766E]"
                    >
                      <span>{t.openButton}</span>
                      <ArrowUpRight className="h-3.5 w-3.5" />
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
