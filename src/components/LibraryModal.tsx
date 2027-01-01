import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  CircuitBoard,
  Cpu,
  Layers,
  Plus,
  Search,
  Sparkles,
  TriangleAlert,
  X,
} from 'lucide-react';
import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { CATEGORY_ICONS } from '../blockly/categoryIcons';
import type { BoardConfig } from '../boards';
import {
  buildLesson,
  groupTitle,
  LESSON_GROUPS,
  LESSONS,
  lessonsFor,
  matchesFilter,
  pick,
  samplesFor,
  searchLessons,
  toWorkspaceState,
  type Lesson,
  type LessonFilter,
  type LessonGroup,
} from '../docs';
import { getTranslations, type Language, type Translations } from '../i18n';
import { extractWiringConnections } from '../wiring/extractConnections';
import { BlockPreview, type InsertSampleBlock } from './BlockPreview';
import { ModuleDiagram } from './WiringPanel';

interface LibraryModalProps {
  language: Language;
  board: BoardConfig;
  initialLessonId?: string | null;
  onSelectLessonId?: (id: string | null) => void;
  onInsertBlock: InsertSampleBlock;
  onLoad: (lesson: Lesson) => void;
  onAppend: (lesson: Lesson) => void;
  onClose: () => void;
}

const FILTERS: LessonFilter[] = ['all', 'lesson', 'sample'];

function GroupIcon({ icon, color, className = 'h-4 w-4 shrink-0' }: { icon: string; color: string; className?: string }) {
  return (
    <svg
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth="2"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      style={{ color }}
      className={className}
      dangerouslySetInnerHTML={{ __html: CATEGORY_ICONS[icon] ?? '' }}
    />
  );
}

const groupOf = (lesson: Lesson) =>
  LESSON_GROUPS.find((g) => g.lessons.includes(lesson)) ?? LESSON_GROUPS[0];

function sampleLabel(sample: NonNullable<Lesson['sample']>, t: Translations['docs']): string {
  return [t.sample, sample.part, t.levels[sample.level]].filter(Boolean).join(' · ');
}

function levelBadgeClass(level: 'basic' | 'intermediate' | 'iot'): string {
  if (level === 'basic') return 'border-[#B7DFC5] bg-[#F1FAF4] text-[#156A36]';
  if (level === 'iot') return 'border-[#C7D2FE] bg-[#EEF2FF] text-[#3730A3]';
  return 'border-[#FDE68A] bg-[#FFFBEB] text-[#92400E]';
}

export function LibraryModal({
  language,
  board,
  initialLessonId = null,
  onSelectLessonId,
  onInsertBlock,
  onLoad,
  onAppend,
  onClose,
}: LibraryModalProps) {
  const isEn = language === 'en';
  const t = getTranslations(language).docs;

  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LessonFilter>('all');
  const [selectedGroup, setSelectedGroup] = useState<'all' | LessonGroup>('all');
  const [activeLessonId, setActiveLessonId] = useState<string | null>(initialLessonId);

  const openLesson = (id: string | null) => {
    setActiveLessonId(id);
    onSelectLessonId?.(id);
  };

  useEffect(() => {
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        if (activeLessonId) {
          openLesson(null);
        } else {
          onClose();
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeLessonId, onClose]);

  const activeLesson = useMemo(
    () => (activeLessonId ? LESSONS.find((l) => l.id === activeLessonId) ?? null : null),
    [activeLessonId],
  );

  const filterCounts = useMemo(
    () => FILTERS.map((f) => LESSONS.filter((l) => matchesFilter(l, f)).length),
    [],
  );

  const deferredQuery = useDeferredValue(query.trim());

  const visibleLessons = useMemo(() => {
    const base = deferredQuery
      ? searchLessons(deferredQuery, language)
      : selectedGroup === 'all'
        ? LESSONS
        : (LESSON_GROUPS.find((g) => g.id === selectedGroup)?.lessons ?? []);
    return base.filter((l) => {
      if (!matchesFilter(l, filter)) return false;
      if (deferredQuery && selectedGroup !== 'all') {
        const grp = LESSON_GROUPS.find((g) => g.id === selectedGroup);
        if (!grp?.lessons.includes(l)) return false;
      }
      return true;
    });
  }, [deferredQuery, language, selectedGroup, filter]);

  const groupCounts = useMemo(() => {
    const map: Record<string, number> = {
      all: LESSONS.filter((l) => matchesFilter(l, filter)).length,
    };
    for (const g of LESSON_GROUPS) {
      map[g.id] = g.lessons.filter((l) => matchesFilter(l, filter)).length;
    }
    return map;
  }, [filter]);

  return (
    <div
      className="fixed inset-0 z-50 flex items-center justify-center bg-[#141615]/50 p-2.5 sm:p-5"
      onMouseDown={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
    >
      <div
        role="dialog"
        aria-modal="true"
        aria-label={t.tab}
        className="flex h-[90vh] w-full max-w-6xl flex-col overflow-hidden rounded-xl border border-[#D8DCD6] bg-white shadow-2xl"
      >
        {/* Top Window Header */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#E2E5E0] bg-[#FAFBF9] px-4 py-3 sm:px-5">
          <div className="flex items-center gap-2.5">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#B9DDD7] bg-[#E6F4F1] text-[#0F766E]">
              <BookOpen className="h-4.5 w-4.5" />
            </div>
            <div>
              <div className="flex flex-wrap items-center gap-2">
                <h2 className="text-sm font-semibold text-[#141615]">
                  {isEn
                    ? 'STEM Library — Interactive Lessons & Module Examples'
                    : 'Thư viện STEM — Bài học & Dự án mẫu theo từng Module'}
                </h2>
                <span className="rounded-full border border-[#B9DDD7] bg-[#E6F4F1] px-2 py-0.5 font-mono text-[11px] font-semibold text-[#0F766E]">
                  {LESSONS.length} {isEn ? 'items' : 'bài'}
                </span>
              </div>
              <p className="mt-0.5 text-xs text-[#5C615E]">
                {isEn ? 'Pins & code automatically adapt to ' : 'Tự động đồng bộ sơ đồ chân & code theo bo mạch '}
                <span className="font-mono font-semibold text-[#141615]">{board.name}</span>
              </p>
            </div>
          </div>

          <div className="flex flex-1 flex-wrap items-center justify-end gap-2 sm:max-w-xl">
            {!activeLesson && (
              <>
                <div className="relative min-w-[180px] flex-1">
                  <Search className="pointer-events-none absolute top-1/2 left-2.5 h-3.5 w-3.5 -translate-y-1/2 text-[#6B726E]" />
                  <input
                    type="text"
                    value={query}
                    onChange={(e) => setQuery(e.target.value)}
                    placeholder={t.search}
                    aria-label={t.searchAria}
                    className="h-8 w-full rounded-md border border-[#D8DCD6] bg-white pr-7 pl-8 text-xs text-[#141615] placeholder:text-[#7A827D] focus:border-[#0F766E] focus:outline-none"
                  />
                  {query && (
                    <button
                      type="button"
                      onClick={() => setQuery('')}
                      aria-label={t.clearSearch}
                      className="absolute top-1/2 right-1.5 -translate-y-1/2 rounded p-0.5 text-[#5C615E] hover:bg-[#EEF0EC] hover:text-[#141615]"
                    >
                      <X className="h-3.5 w-3.5" />
                    </button>
                  )}
                </div>

                <div
                  role="group"
                  aria-label={t.filterAria}
                  className="flex h-8 shrink-0 items-center rounded-md border border-[#E2E5E0] bg-[#F1F3EF] p-0.5"
                >
                  {FILTERS.map((f, idx) => (
                    <button
                      key={f}
                      type="button"
                      aria-pressed={filter === f}
                      onClick={() => setFilter(f)}
                      className={`flex items-center gap-1 rounded px-2 py-1 text-xs whitespace-nowrap transition ${
                        filter === f
                          ? 'bg-white font-semibold text-[#0F766E] shadow-2xs ring-1 ring-[#D8DCD6]'
                          : 'font-medium text-[#4A4F4C] hover:text-[#141615]'
                      }`}
                    >
                      <span>{t.filters[f]}</span>
                      <span className="font-mono text-[10px] text-[#6B726E]">{filterCounts[idx]}</span>
                    </button>
                  ))}
                </div>
              </>
            )}

            <button
              type="button"
              onClick={onClose}
              aria-label={isEn ? 'Close library window' : 'Đóng cửa sổ thư viện'}
              className="rounded-md p-1.5 text-[#5C615E] transition hover:bg-[#EEF0EC] hover:text-[#141615]"
            >
              <X className="h-4.5 w-4.5" />
            </button>
          </div>
        </div>

        {/* Body: Either Detailed Activity View OR 2-Pane Category + Cards Browser */}
        {activeLesson ? (
          <LibraryDetailView
            lesson={activeLesson}
            language={language}
            board={board}
            onBack={() => openLesson(null)}
            onOpenLesson={openLesson}
            onInsertBlock={(block) => {
              onInsertBlock(block);
              onClose();
            }}
            onLoad={(lesson) => {
              onLoad(lesson);
              onClose();
            }}
            onAppend={(lesson) => {
              onAppend(lesson);
              onClose();
            }}
          />
        ) : (
          <div className="flex min-h-0 flex-1 flex-col md:flex-row">
            {/* Left Category Sidebar */}
            <nav
              aria-label={isEn ? 'Library categories' : 'Danh mục thư viện'}
              className="no-scrollbar flex shrink-0 gap-1 overflow-x-auto border-b border-[#E2E5E0] bg-[#F5F6F4] p-2 md:w-64 md:flex-col md:overflow-y-auto md:border-r md:border-b-0 md:p-2.5"
            >
              <button
                type="button"
                onClick={() => setSelectedGroup('all')}
                className={`flex shrink-0 items-center justify-between gap-2 rounded-md px-2.5 py-2 text-left text-xs transition ${
                  selectedGroup === 'all'
                    ? 'bg-white font-semibold text-[#0F766E] shadow-2xs ring-1 ring-[#D8DCD6]'
                    : 'font-medium text-[#4A4F4C] hover:bg-[#EAECE8] hover:text-[#141615]'
                }`}
              >
                <span className="flex items-center gap-2 truncate">
                  <Layers className="h-3.5 w-3.5 shrink-0 text-[#0F766E]" />
                  <span className="truncate">{isEn ? 'All Categories' : 'Tất cả danh mục'}</span>
                </span>
                <span
                  className={`shrink-0 rounded px-1.5 py-0.5 font-mono text-[10px] ${
                    selectedGroup === 'all' ? 'bg-[#E6F4F1] text-[#0F766E]' : 'bg-[#E6E9E4] text-[#5C615E]'
                  }`}
                >
                  {groupCounts.all ?? 0}
                </span>
              </button>

              {LESSON_GROUPS.map((group) => {
                const count = groupCounts[group.id] ?? 0;
                if (count === 0) return null;
                const active = selectedGroup === group.id;
                return (
                  <button
                    key={group.id}
                    type="button"
                    onClick={() => setSelectedGroup(group.id)}
                    className={`flex shrink-0 items-center justify-between gap-2 rounded-md px-2.5 py-1.5 text-left text-xs transition ${
                      active
                        ? 'bg-white font-semibold text-[#0F766E] shadow-2xs ring-1 ring-[#D8DCD6]'
                        : 'font-medium text-[#4A4F4C] hover:bg-[#EAECE8] hover:text-[#141615]'
                    }`}
                  >
                    <span className="flex min-w-0 items-center gap-2">
                      <GroupIcon icon={group.icon} color={group.color} className="h-3.5 w-3.5 shrink-0" />
                      <span className="truncate">{groupTitle(group, language)}</span>
                    </span>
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

            {/* Right Cards Grid */}
            <div className="min-h-0 flex-1 overflow-y-auto bg-[#F5F6F4] p-3.5 sm:p-4">
              {visibleLessons.length === 0 ? (
                <div className="flex h-full flex-col items-center justify-center rounded-lg border border-[#E2E5E0] bg-white p-8 text-center">
                  <p className="text-sm font-medium text-[#141615]">{t.noResults(deferredQuery || query)}</p>
                  <button
                    type="button"
                    onClick={() => {
                      setQuery('');
                      setFilter('all');
                      setSelectedGroup('all');
                    }}
                    className="mt-3 rounded-md border border-[#D8DCD6] bg-[#FAFBF9] px-3 py-1.5 text-xs font-medium text-[#0F766E] hover:bg-[#E6F4F1]"
                  >
                    {isEn ? 'Reset filters' : 'Xem lại toàn bộ thư viện'}
                  </button>
                </div>
              ) : (
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {visibleLessons.map((item) => {
                    const grp = groupOf(item);
                    const isSample = Boolean(item.sample);
                    return (
                      <div
                        key={item.id}
                        onClick={() => openLesson(item.id)}
                        className="group flex cursor-pointer flex-col justify-between rounded-lg border border-[#DFE3DD] bg-white p-3.5 transition hover:border-[#0F766E] hover:shadow-sm"
                      >
                        <div>
                          <div className="mb-2 flex items-center justify-between gap-1.5">
                            <span className="inline-flex min-w-0 items-center gap-1 rounded border border-[#E2E5E0] bg-[#FAFBF9] px-2 py-0.5 font-mono text-[10.5px] font-medium text-[#2F3331]">
                              {isSample ? (
                                <Cpu className="h-3 w-3 shrink-0 text-[#0F766E]" />
                              ) : (
                                <Sparkles className="h-3 w-3 shrink-0 text-[#D97706]" />
                              )}
                              <span className="truncate">
                                {item.sample?.part ?? groupTitle(grp, language)}
                              </span>
                            </span>

                            {item.sample ? (
                              <span
                                className={`shrink-0 rounded border px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase ${levelBadgeClass(
                                  item.sample.level,
                                )}`}
                              >
                                {t.levels[item.sample.level]}
                              </span>
                            ) : (
                              <span className="shrink-0 rounded border border-[#FDE68A] bg-[#FFFBEB] px-1.5 py-0.5 font-mono text-[10px] font-semibold text-[#B45309]">
                                {isEn ? 'Lesson' : 'Bài học'}
                              </span>
                            )}
                          </div>

                          <h3 className="text-[13.5px] leading-snug font-semibold text-[#141615] group-hover:text-[#0F766E]">
                            {pick(item.title, language)}
                          </h3>
                          <p className="mt-1.5 line-clamp-2 text-xs leading-relaxed text-[#5C615E]">
                            {pick(item.goal, language)}
                          </p>
                        </div>

                        <div
                          className="mt-3.5 flex items-center justify-between gap-2 border-t border-[#F1F3EF] pt-2.5"
                          onClick={(e) => e.stopPropagation()}
                        >
                          <button
                            type="button"
                            onClick={() => openLesson(item.id)}
                            className="text-xs font-medium text-[#4A4F4C] transition hover:text-[#0F766E]"
                          >
                            {isEn ? 'View wiring & guide →' : 'Xem sơ đồ & hướng dẫn →'}
                          </button>

                          <button
                            type="button"
                            onClick={() => {
                              onLoad(item);
                              onClose();
                            }}
                            title={t.loadTitle}
                            className="flex h-7 shrink-0 items-center gap-1 rounded-md border border-[#B9DDD7] bg-[#F1FAF8] px-2.5 text-xs font-semibold text-[#0F766E] transition hover:border-[#0F766E] hover:bg-[#0F766E] hover:text-white"
                          >
                            <CircuitBoard className="h-3.5 w-3.5" />
                            <span>{t.loadShort}</span>
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}
            </div>
          </div>
        )}
      </div>
    </div>
  );
}

function DetailSection({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="rounded-lg border border-[#E2E5E0] bg-white p-4">
      <h4 className="mb-2 text-xs font-semibold tracking-wider text-[#5C615E] uppercase">{title}</h4>
      <div className="text-[13px] leading-relaxed text-[#2F3331]">{children}</div>
    </section>
  );
}

function LibraryDetailView({
  lesson,
  language,
  board,
  onBack,
  onOpenLesson,
  onInsertBlock,
  onLoad,
  onAppend,
}: {
  lesson: Lesson;
  language: Language;
  board: BoardConfig;
  onBack: () => void;
  onOpenLesson: (id: string) => void;
  onInsertBlock: InsertSampleBlock;
  onLoad: (lesson: Lesson) => void;
  onAppend: (lesson: Lesson) => void;
}) {
  const t = getTranslations(language).docs;
  const scrollRef = useRef<HTMLDivElement | null>(null);
  const program = useMemo(() => buildLesson(lesson, board, language), [lesson, board, language]);
  const state = useMemo(() => toWorkspaceState(program), [program]);
  const modules = useMemo(
    () => extractWiringConnections(state, board, language).filter((m) => m.id !== 'builtin_led'),
    [state, board, language],
  );

  const { sample } = lesson;
  const siblings = LESSONS.filter((l) => Boolean(l.sample) === Boolean(sample));
  const index = siblings.indexOf(lesson);
  const previous = siblings[index - 1];
  const next = siblings[index + 1];
  const samples = samplesFor(lesson);
  const topics = lessonsFor(lesson);
  const group = groupOf(lesson);
  const lacksUart = lesson.uart && (board.id === 'esp8266' || board.group === 'stm32');

  useEffect(() => {
    scrollRef.current?.scrollTo({ top: 0 });
  }, [lesson.id]);

  return (
    <div className="flex min-h-0 flex-1 flex-col bg-[#F5F6F4]">
      {/* Sub-toolbar: Back + Title + Primary Actions */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#E2E5E0] bg-white px-4 py-2.5 sm:px-5">
        <button
          type="button"
          onClick={onBack}
          className="inline-flex items-center gap-1.5 rounded-md border border-[#D8DCD6] bg-[#FAFBF9] px-2.5 py-1.5 text-xs font-medium text-[#141615] transition hover:border-[#0F766E] hover:text-[#0F766E]"
        >
          <ArrowLeft className="h-3.5 w-3.5" />
          <span>{t.back}</span>
        </button>

        <div className="flex flex-wrap items-center gap-2">
          <button
            type="button"
            onClick={() => onAppend(lesson)}
            title={t.appendTitle}
            className="flex h-8 items-center gap-1.5 rounded-md border border-[#D8DCD6] bg-white px-3 text-xs font-medium text-[#141615] transition hover:border-[#0F766E] hover:text-[#0F766E]"
          >
            <Plus className="h-3.5 w-3.5" />
            <span>{t.append}</span>
          </button>
          <button
            type="button"
            onClick={() => onLoad(lesson)}
            title={t.loadTitle}
            className="flex h-8 items-center gap-1.5 rounded-md bg-[#0F766E] px-3.5 text-xs font-semibold text-white transition hover:bg-[#115E59]"
          >
            <CircuitBoard className="h-3.5 w-3.5" />
            <span>{t.load}</span>
          </button>
        </div>
      </div>

      {/* Main 2-Column Spacious Content */}
      <div ref={scrollRef} className="min-h-0 flex-1 overflow-y-auto p-4 sm:p-5">
        <div className="mb-4 rounded-lg border border-[#E2E5E0] bg-white p-4">
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5C615E]">
            <GroupIcon icon={group.icon} color={group.color} />
            <span className="font-medium">{groupTitle(group, language)}</span>
            {sample && (
              <>
                <span>·</span>
                <span className="font-mono text-[#0F766E]">{sampleLabel(sample, t)}</span>
              </>
            )}
          </div>
          <h3 className="mt-1.5 text-lg font-semibold text-[#141615]">{pick(lesson.title, language)}</h3>
          <p className="mt-1 text-sm leading-relaxed text-[#3A3F3C]">{pick(lesson.goal, language)}</p>

          {[
            lesson.warning && pick(lesson.warning, language),
            lacksUart && t.noUart(board.shortName),
            program.outOfPins && t.outOfPins(board.shortName),
          ]
            .filter((note): note is string => Boolean(note))
            .map((note) => (
              <p
                key={note}
                className="mt-3 flex gap-2 rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-3 py-2 text-xs leading-relaxed text-[#78350F]"
              >
                <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
                <span>{note}</span>
              </p>
            ))}
        </div>

        <div className="grid gap-4 lg:grid-cols-12">
          {/* Left 7 Cols: Synchronized Wokwi Wiring Diagram & Pin Table */}
          <div className="space-y-4 lg:col-span-7">
            <DetailSection title={t.wiring}>
              {modules.length > 0 ? (
                <>
                  <div className="mb-3">
                    <ModuleDiagram
                      language={language}
                      board={board}
                      modules={modules}
                      hoveredId={null}
                      onHover={() => {}}
                    />
                  </div>
                  {sample && <p className="mb-3 text-xs text-[#4A4F4C]">{pick(sample.wiring, language)}</p>}
                  <div className="space-y-3">
                    {modules.map((m) => (
                      <div key={m.id} className="rounded-md border border-[#ECEEE9] bg-[#FAFBF9] p-2.5">
                        <table className="w-full border-collapse text-xs">
                          <thead>
                            <tr className="border-b border-[#D8DCD6] text-left text-[#5C615E]">
                              <th className="pb-1.5 pr-2 font-semibold text-[#141615]">{m.title}</th>
                              <th className="w-[42%] pb-1.5 font-semibold text-[#141615]">{board.shortName}</th>
                            </tr>
                          </thead>
                          <tbody className="font-mono">
                            {m.wires.map((w) => (
                              <tr key={w.modulePin} className="border-b border-[#EEF0EC] last:border-b-0">
                                <td className="py-1 pr-2">
                                  <span
                                    aria-hidden="true"
                                    style={{ backgroundColor: w.color }}
                                    className="mr-2 inline-block h-2 w-2 rounded-full"
                                  />
                                  {w.modulePin}
                                </td>
                                <td className="py-1 font-semibold text-[#141615]">{w.mcuPin}</td>
                              </tr>
                            ))}
                          </tbody>
                        </table>
                        <p className="mt-1.5 text-xs leading-relaxed text-[#5C615E]">{m.note}</p>
                      </div>
                    ))}
                  </div>
                </>
              ) : (
                <p>{t.noWiring}</p>
              )}
            </DetailSection>

            <DetailSection title={t.parts}>
              <ul className="list-disc space-y-1 pl-4 marker:text-[#0F766E]">
                <li>{board.name}</li>
                {modules.map((m) => (
                  <li key={m.id}>{m.title}</li>
                ))}
              </ul>
            </DetailSection>
          </div>

          {/* Right 5 Cols: Block Program Preview, How It Works, Simulation & Related */}
          <div className="space-y-4 lg:col-span-5">
            <DetailSection title={t.program}>
              <BlockPreview
                state={state}
                language={language}
                onInsertBlock={onInsertBlock}
                label={`${t.program}: ${program.explain || pick(lesson.goal, language)}`}
              />
              {program.explain && <p className="mt-2 text-xs text-[#4A4F4C]">{program.explain}</p>}
            </DetailSection>

            {lesson.how && <DetailSection title={t.how}>{pick(lesson.how, language)}</DetailSection>}

            <DetailSection title={t.simulate}>
              {t.simulateSteps}
              {lesson.sim && ` ${t.simControl[lesson.sim]}`}
            </DetailSection>

            {lesson.challenge && (
              <DetailSection title={t.challenge}>{pick(lesson.challenge, language)}</DetailSection>
            )}

            {[
              { title: t.relatedSamples, list: samples },
              { title: t.relatedLessons, list: topics },
            ]
              .filter((r) => r.list.length > 0)
              .map((rel) => (
                <DetailSection key={rel.title} title={rel.title}>
                  <ul className="divide-y divide-[#EEF0EC]">
                    {rel.list.map((item) => (
                      <li key={item.id} className="flex items-center justify-between gap-2 py-1.5 first:pt-0 last:pb-0">
                        <button
                          type="button"
                          onClick={() => onOpenLesson(item.id)}
                          className="text-left text-xs font-medium text-[#141615] hover:text-[#0F766E] hover:underline"
                        >
                          {pick(item.title, language)}
                        </button>
                        <button
                          type="button"
                          onClick={() => onLoad(item)}
                          className="shrink-0 rounded border border-[#B9DDD7] bg-[#F1FAF8] px-2 py-0.5 text-[11px] font-semibold text-[#0F766E] hover:bg-[#0F766E] hover:text-white"
                        >
                          {t.loadShort}
                        </button>
                      </li>
                    ))}
                  </ul>
                </DetailSection>
              ))}
          </div>
        </div>

        {/* Previous / Next Navigation Footer */}
        <nav className="mt-5 flex items-center justify-between gap-3 rounded-lg border border-[#E2E5E0] bg-white px-4 py-3 text-xs font-medium text-[#0F766E]">
          {previous ? (
            <button
              type="button"
              onClick={() => onOpenLesson(previous.id)}
              className="flex items-center gap-1.5 text-left hover:underline"
            >
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              <span>{pick(previous.title, language)}</span>
            </button>
          ) : (
            <span />
          )}
          {next && (
            <button
              type="button"
              onClick={() => onOpenLesson(next.id)}
              className="flex items-center gap-1.5 text-right hover:underline"
            >
              <span>{pick(next.title, language)}</span>
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}
        </nav>
      </div>
    </div>
  );
}
