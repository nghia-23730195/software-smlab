import { ArrowLeft, ArrowRight, ChevronRight, CircuitBoard, Plus, Search, TriangleAlert, X } from 'lucide-react';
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
} from '../docs';
import { getTranslations, type Language, type Translations } from '../i18n';
import { extractWiringConnections } from '../wiring/extractConnections';
import { BlockPreview, type InsertSampleBlock } from './BlockPreview';
import { ModuleDiagram } from './WiringPanel';

interface DocsPanelProps {
  language: Language;
  board: BoardConfig;
  /** The open lesson, or null for the list. */
  lessonId: string | null;
  onOpenLesson: (lessonId: string | null) => void;
  onInsertBlock?: InsertSampleBlock;
  /** Replace the program with the lesson's. */
  onLoad: (lesson: Lesson) => void;
  /** Add the lesson to the program that is already there. */
  onAppend: (lesson: Lesson) => void;
}

const groupOf = (lesson: Lesson) => LESSON_GROUPS.find((g) => g.lessons.includes(lesson)) ?? LESSON_GROUPS[0];

function GroupIcon({ icon, color }: { icon: string; color: string }) {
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
      className="h-4 w-4 shrink-0"
      dangerouslySetInnerHTML={{ __html: CATEGORY_ICONS[icon] ?? '' }}
    />
  );
}

const FILTERS: LessonFilter[] = ['all', 'lesson', 'sample'];
const FILTER_COUNTS = FILTERS.map((f) => LESSONS.filter((l) => matchesFilter(l, f)).length);

function sampleLabel(sample: NonNullable<Lesson['sample']>, t: Translations['docs']): string {
  return [t.sample, sample.part, t.levels[sample.level]].filter(Boolean).join(' · ');
}

interface LessonRowProps {
  lesson: Lesson;
  language: Language;
  onOpen: (lesson: Lesson) => void;
  onLoad: (lesson: Lesson) => void;
  className?: string;
}

function LessonRow({ lesson, language, onOpen, onLoad, className = 'pr-2 pl-3' }: LessonRowProps) {
  const t = getTranslations(language).docs;
  return (
    <li className={`flex items-center gap-2 border-b border-[#EEF0EC] last:border-b-0 ${className}`}>
      <button
        type="button"
        onClick={() => onOpen(lesson)}
        className="min-w-0 flex-1 py-2 text-left text-[13px] leading-snug text-[#141615] transition hover:text-[#0F766E] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0F766E]"
      >
        {pick(lesson.title, language)}
        {lesson.sample && <span className="mt-0.5 block text-[11px] text-[#5C615E]">{sampleLabel(lesson.sample, t)}</span>}
      </button>
      <button
        type="button"
        onClick={() => onLoad(lesson)}
        title={t.loadTitle}
        aria-label={`${t.loadTitle}: ${pick(lesson.title, language)}`}
        className="flex h-7 shrink-0 items-center gap-1 rounded border border-[#B9DDD7] bg-white px-2 text-xs font-semibold text-[#0F766E] transition hover:border-[#0F766E] hover:bg-[#E6F4F1]"
      >
        <CircuitBoard className="h-3.5 w-3.5" />
        {t.loadShort}
      </button>
    </li>
  );
}

export function DocsPanel(props: DocsPanelProps) {
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<LessonFilter>('all');
  const [openGroups, setOpenGroups] = useState<Set<string>>(() => new Set(['start', 'project']));
  const lesson = LESSONS.find((l) => l.id === props.lessonId);

  return lesson ? (
    <LessonView key={lesson.id} {...props} lesson={lesson} />
  ) : (
    <LessonList
      {...props}
      query={query}
      onQueryChange={setQuery}
      filter={filter}
      onFilterChange={setFilter}
      openGroups={openGroups}
      onOpenGroupsChange={setOpenGroups}
    />
  );
}

interface LessonListProps extends DocsPanelProps {
  query: string;
  onQueryChange: (query: string) => void;
  filter: LessonFilter;
  onFilterChange: (filter: LessonFilter) => void;
  openGroups: Set<string>;
  onOpenGroupsChange: (groups: Set<string>) => void;
}

function LessonList({
  language,
  onOpenLesson,
  onLoad,
  query,
  onQueryChange,
  filter,
  onFilterChange,
  openGroups,
  onOpenGroupsChange,
}: LessonListProps) {
  const t = getTranslations(language).docs;
  const search = useDeferredValue(query.trim());
  const results = useMemo(
    () => (search ? searchLessons(search, language).filter((l) => matchesFilter(l, filter)) : null),
    [search, language, filter],
  );

  const toggleGroup = (id: string) => {
    const next = new Set(openGroups);
    if (!next.delete(id)) next.add(id);
    onOpenGroupsChange(next);
  };

  const renderRow = (lesson: Lesson) => (
    <LessonRow key={lesson.id} lesson={lesson} language={language} onOpen={(l) => onOpenLesson(l.id)} onLoad={onLoad} />
  );

  return (
    <div className="flex h-full flex-col border-l border-[#E2E5E0] bg-white">
      <div className="shrink-0 border-b border-[#E2E5E0] p-2.5">
        <div className="relative">
          <Search className="pointer-events-none absolute top-2 left-2.5 h-4 w-4 text-[#6B726E]" />
          <input
            type="text"
            value={query}
            onChange={(e) => onQueryChange(e.target.value)}
            placeholder={t.search}
            aria-label={t.searchAria}
            className="h-8 w-full rounded-md border border-[#D8DCD6] bg-white pr-8 pl-8 text-[13px] text-[#141615] placeholder:text-[#6B726E] focus:border-[#0F766E] focus:outline-none"
          />
          {query && (
            <button
              type="button"
              onClick={() => onQueryChange('')}
              aria-label={t.clearSearch}
              className="absolute top-1 right-1 rounded p-1 text-[#5C615E] hover:bg-[#F1F3EF] hover:text-[#141615]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
        <div role="group" aria-label={t.filterAria} className="mt-2 flex rounded-md border border-[#E2E5E0] bg-[#F5F6F4] p-0.5">
          {FILTERS.map((f, i) => (
            <button
              key={f}
              type="button"
              aria-pressed={filter === f}
              onClick={() => onFilterChange(f)}
              className={`flex-1 rounded px-1.5 py-1 text-xs whitespace-nowrap transition ${
                filter === f
                  ? 'bg-white font-semibold text-[#0F766E] ring-1 ring-[#D8DCD6]'
                  : 'font-medium text-[#4A4F4C] hover:text-[#141615]'
              }`}
            >
              {t.filters[f]} <span className="font-mono text-[11px] font-normal text-[#5C615E]">{FILTER_COUNTS[i]}</span>
            </button>
          ))}
        </div>
        <p className="mt-2 text-xs leading-relaxed text-[#5C615E]">{t.intro}</p>
      </div>

      <div className="min-h-0 flex-1 overflow-y-auto">
        {results ? (
          results.length > 0 ? (
            <ul>{results.map(renderRow)}</ul>
          ) : (
            <p className="px-3 py-6 text-center text-[13px] text-[#5C615E]">{t.noResults(search)}</p>
          )
        ) : (
          LESSON_GROUPS.map((group) => {
            const isOpen = openGroups.has(group.id);
            const lessons = group.lessons.filter((l) => matchesFilter(l, filter));
            if (lessons.length === 0) return null;
            return (
              <section key={group.id} className="border-b border-[#E2E5E0]">
                <h3 className="sticky top-0 z-10">
                  <button
                    type="button"
                    aria-expanded={isOpen}
                    onClick={() => toggleGroup(group.id)}
                    className="flex w-full items-center gap-2 bg-[#FAFBF9] px-3 py-2 text-left text-[13px] font-semibold text-[#141615] transition hover:bg-[#F1F3EF] focus-visible:outline-2 focus-visible:-outline-offset-2 focus-visible:outline-[#0F766E]"
                  >
                    <GroupIcon icon={group.icon} color={group.color} />
                    <span className="min-w-0 flex-1">{groupTitle(group, language)}</span>
                    <span className="font-mono text-[11px] font-normal text-[#5C615E]">{lessons.length}</span>
                    <ChevronRight className={`h-4 w-4 text-[#6B726E] transition-transform ${isOpen ? 'rotate-90' : ''}`} />
                  </button>
                </h3>
                {isOpen && <ul className="border-t border-[#EEF0EC]">{lessons.map(renderRow)}</ul>}
              </section>
            );
          })
        )}
      </div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="mt-5">
      <h4 className="mb-1.5 text-[13px] font-semibold text-[#141615]">{title}</h4>
      <div className="text-[13px] leading-relaxed text-[#3A3F3C]">{children}</div>
    </section>
  );
}

export function LessonView({
  lesson,
  language,
  board,
  onOpenLesson,
  onInsertBlock,
  onLoad,
  onAppend,
}: DocsPanelProps & { lesson: Lesson }) {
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
  // MicroPython on these chips has no second serial port with free pins
  const lacksUart = lesson.uart && (board.id === 'esp8266' || board.group === 'stm32');

  useEffect(() => scrollRef.current?.focus({ preventScroll: true }), []);

  return (
    <div className="flex h-full flex-col border-l border-[#E2E5E0] bg-white">
      <button
        type="button"
        onClick={() => onOpenLesson(null)}
        className="flex shrink-0 items-center gap-1.5 border-b border-[#E2E5E0] px-3 py-2 text-left text-xs font-medium text-[#4A4F4C] transition hover:bg-[#FAFBF9] hover:text-[#0F766E]"
      >
        <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
        {t.back}
      </button>

      <div ref={scrollRef} tabIndex={-1} className="min-h-0 flex-1 overflow-y-auto px-4 pt-4 pb-6 outline-none">
        <div className="flex items-center gap-1.5 text-xs text-[#5C615E]">
          <GroupIcon icon={group.icon} color={group.color} />
          {groupTitle(group, language)}
        </div>
        <h3 className="mt-1.5 text-lg leading-snug font-semibold text-balance text-[#141615]">
          {pick(lesson.title, language)}
        </h3>
        {sample && <p className="mt-1 text-xs text-[#5C615E]">{sampleLabel(sample, t)}</p>}
        <p className="mt-1.5 text-[13px] leading-relaxed text-[#3A3F3C]">{pick(lesson.goal, language)}</p>

        {[
          lesson.warning && pick(lesson.warning, language),
          lacksUart && t.noUart(board.shortName),
          program.outOfPins && t.outOfPins(board.shortName),
        ]
          .filter((note): note is string => Boolean(note))
          .map((note) => (
            <p
              key={note}
              className="mt-3 flex gap-2 rounded-md border border-[#FCD34D] bg-[#FFFBEB] px-2.5 py-2 text-xs leading-relaxed text-[#78350F]"
            >
              <TriangleAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              {note}
            </p>
          ))}

        <Section title={t.parts}>
          <ul className="list-disc pl-4 marker:text-[#9CA39E]">
            <li>{board.name}</li>
            {modules.map((m) => (
              <li key={m.id}>{m.title}</li>
            ))}
          </ul>
        </Section>

        <Section title={t.wiring}>
          {modules.length > 0 && (
            <div className="mb-3">
              <ModuleDiagram
                language={language}
                board={board}
                modules={modules}
                hoveredId={null}
                onHover={() => {}}
              />
            </div>
          )}
          {modules.length === 0 && <p>{t.noWiring}</p>}
          {sample && modules.length > 0 && <p className="mb-2">{pick(sample.wiring, language)}</p>}
          {modules.map((m) => (
            <div key={m.id} className="mb-3 last:mb-0">
              <table className="w-full border-collapse text-xs">
                <caption className="sr-only">{m.title}</caption>
                <thead>
                  <tr className="border-b border-[#D8DCD6] text-left text-[#5C615E]">
                    <th className="py-1 pr-2 font-medium">{m.title}</th>
                    <th className="w-[42%] py-1 font-medium">{board.shortName}</th>
                  </tr>
                </thead>
                <tbody className="font-mono">
                  {m.wires.map((w) => (
                    <tr key={w.modulePin} className="border-b border-[#EEF0EC]">
                      <td className="py-1 pr-2">
                        <span
                          aria-hidden="true"
                          style={{ backgroundColor: w.color }}
                          className="mr-2 inline-block h-2 w-2 rounded-full"
                        />
                        {w.modulePin}
                      </td>
                      <td className="py-1">{w.mcuPin}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              <p className="mt-1.5 text-xs leading-relaxed text-[#5C615E]">{m.note}</p>
            </div>
          ))}
        </Section>

        {lesson.how && <Section title={t.how}>{pick(lesson.how, language)}</Section>}

        <Section title={t.program}>
          <BlockPreview
            state={state}
            language={language}
            onInsertBlock={onInsertBlock}
            label={`${t.program}: ${program.explain || pick(lesson.goal, language)}`}
          />
          {program.explain && <p className="mt-2">{program.explain}</p>}
        </Section>

        <Section title={t.simulate}>
          {t.simulateSteps}
          {lesson.sim && ` ${t.simControl[lesson.sim]}`}
        </Section>

        {lesson.challenge && <Section title={t.challenge}>{pick(lesson.challenge, language)}</Section>}

        {[
          { title: t.relatedSamples, lessons: samples },
          { title: t.relatedLessons, lessons: topics },
        ]
          .filter((related) => related.lessons.length > 0)
          .map((related) => (
            <Section key={related.title} title={related.title}>
              <ul className="border-t border-[#EEF0EC]">
                {related.lessons.map((l) => (
                  <LessonRow
                    key={l.id}
                    lesson={l}
                    language={language}
                    onOpen={(open) => onOpenLesson(open.id)}
                    onLoad={onLoad}
                    className=""
                  />
                ))}
              </ul>
            </Section>
          ))}

        <nav className="mt-6 flex justify-between gap-3 border-t border-[#E2E5E0] pt-3 text-xs font-medium text-[#0F766E]">
          {previous ? (
            <button type="button" onClick={() => onOpenLesson(previous.id)} className="flex items-center gap-1 text-left hover:underline">
              <ArrowLeft className="h-3.5 w-3.5 shrink-0" />
              {pick(previous.title, language)}
            </button>
          ) : (
            <span />
          )}
          {next && (
            <button type="button" onClick={() => onOpenLesson(next.id)} className="flex items-center gap-1 text-right hover:underline">
              {pick(next.title, language)}
              <ArrowRight className="h-3.5 w-3.5 shrink-0" />
            </button>
          )}
        </nav>
      </div>

      <div className="flex shrink-0 flex-wrap gap-2 border-t border-[#E2E5E0] bg-[#FAFBF9] p-2.5">
        <button
          type="button"
          onClick={() => onLoad(lesson)}
          title={t.loadTitle}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md bg-[#0F766E] px-3 text-[13px] font-semibold whitespace-nowrap text-white transition hover:bg-[#115E59]"
        >
          <CircuitBoard className="h-4 w-4" />
          {t.load}
        </button>
        <button
          type="button"
          onClick={() => onAppend(lesson)}
          title={t.appendTitle}
          className="flex h-9 flex-1 items-center justify-center gap-1.5 rounded-md border border-[#D8DCD6] bg-white px-3 text-[13px] font-medium whitespace-nowrap text-[#141615] transition hover:border-[#0F766E] hover:text-[#0F766E]"
        >
          <Plus className="h-4 w-4" />
          {t.append}
        </button>
      </div>
    </div>
  );
}
