import { foldText } from '../blockly/blockSearch';
import { getStemToolbox } from '../blockly/toolbox';
import type { BoardConfig } from '../boards';
import type { Language } from '../i18n';
import { PROJECT_LESSONS, START_LESSONS } from './lessonsBasics';
import {
  ACTUATOR_LESSONS,
  DISPLAY_LESSONS,
  ENV_LESSONS,
  INPUT_LESSONS,
  MAGNET_LESSONS,
  MOTION_LESSONS,
  OUTPUT_LESSONS,
} from './lessonsKit';
import { AGRI_LESSONS, INDUSTRY_LESSONS, MEDICAL_LESSONS, ROBOT_LESSONS, WEATHER_LESSONS } from './lessonsPro';
import { LessonKit, type BuiltProgram } from './program';
import { addSamples } from './samples';
import type { Lesson, LessonFilter, LessonGroup, Text } from './types';

export { appendToState, toWorkspaceState, usedPins, type BuiltProgram } from './program';
export type { Lesson, LessonFilter, LessonGroup, SimControl } from './types';

interface LessonGroupDef {
  id: LessonGroup;
  /** Icon in CATEGORY_ICONS. */
  icon: string;
  color: string;
  /** Groups without a title take the name of the palette category with the same id. */
  title?: Text;
  /** Lessons, each followed by the sample projects for the same part. */
  lessons: Lesson[];
}

export const LESSON_GROUPS: LessonGroupDef[] = addSamples<LessonGroupDef>([
  { id: 'start', icon: 'lifecycle', color: '#B45309', title: ['Bắt đầu', 'Getting started'], lessons: START_LESSONS },
  { id: 'project', icon: 'functions', color: '#BE123C', title: ['Dự án hoàn chỉnh', 'Complete projects'], lessons: PROJECT_LESSONS },
  { id: 'kit_env', icon: 'kit_env', color: '#0F766E', lessons: ENV_LESSONS },
  { id: 'kit_motion', icon: 'kit_motion', color: '#047857', lessons: MOTION_LESSONS },
  { id: 'kit_mag', icon: 'kit_mag', color: '#4338CA', lessons: MAGNET_LESSONS },
  { id: 'kit_input', icon: 'kit_input', color: '#2563EB', lessons: INPUT_LESSONS },
  { id: 'kit_output', icon: 'kit_output', color: '#C2410C', lessons: OUTPUT_LESSONS },
  { id: 'kit_actuator', icon: 'kit_actuator', color: '#7C3AED', lessons: ACTUATOR_LESSONS },
  { id: 'display', icon: 'oled', color: '#4F46E5', title: ['Màn hình OLED, LCD', 'OLED and LCD screens'], lessons: DISPLAY_LESSONS },
  { id: 'wifi', icon: 'wifi', color: '#BE185D', lessons: [] },
  { id: 'adv_agri', icon: 'adv_agri', color: '#0284C7', lessons: AGRI_LESSONS },
  { id: 'adv_weather', icon: 'adv_weather', color: '#B45309', lessons: WEATHER_LESSONS },
  { id: 'adv_med', icon: 'adv_med', color: '#DB2777', lessons: MEDICAL_LESSONS },
  { id: 'adv_robot', icon: 'adv_robot', color: '#4F46E5', lessons: ROBOT_LESSONS },
  { id: 'adv_ind', icon: 'adv_ind', color: '#0F766E', lessons: INDUSTRY_LESSONS },
]);

/** Lessons and sample projects, in the order of the list. */
export const LESSONS: Lesson[] = LESSON_GROUPS.flatMap((g) => g.lessons);

export const matchesFilter = (lesson: Lesson, filter: LessonFilter): boolean =>
  filter === 'all' || (filter === 'sample') === Boolean(lesson.sample);

/** Sample projects that use a part from this lesson. */
export const samplesFor = (lesson: Lesson): Lesson[] => LESSONS.filter((l) => l.sample?.topics.includes(lesson.id));

/** Lessons about the parts in a sample project. */
export const lessonsFor = (sample: Lesson): Lesson[] =>
  LESSONS.filter((l) => !l.sample && sample.sample?.topics.includes(l.id));

export const pick = (text: Text, lang: Language): string => text[lang === 'en' ? 1 : 0];

export function groupTitle(group: LessonGroupDef, lang: Language): string {
  if (group.title) return pick(group.title, lang);
  const category = getStemToolbox(lang).contents.find((c) => c.kind === 'category' && c.toolboxitemid === group.id);
  return category?.kind === 'category' ? category.name.replace(/^\d+\.\s*/, '') : group.id;
}

/** The lesson's program with pins that are free on this board. */
export function buildLesson(
  lesson: Lesson,
  board: BoardConfig,
  lang: Language,
  usedPins: Iterable<string> = [],
): BuiltProgram {
  const kit = new LessonKit(board, lang, usedPins);
  const program = lesson.build(kit);
  return { ...program, outOfPins: kit.outOfPins };
}

/** Matches every word of the query, with or without Vietnamese accents. */
export function searchLessons(query: string, lang: Language): Lesson[] {
  const words = foldText(query).split(/\s+/).filter(Boolean);
  const matches = (text: string) => words.every((w) => text.includes(w));
  const inTitle: Lesson[] = [];
  const samples: Lesson[] = [];
  const elsewhere: Lesson[] = [];
  for (const group of LESSON_GROUPS) {
    for (const lesson of group.lessons) {
      const title = foldText(`${lesson.title.join(' ')} ${lesson.sample?.part ?? ''}`);
      if (matches(title)) (lesson.sample ? samples : inTitle).push(lesson);
      else if (matches(`${title} ${foldText(`${pick(lesson.goal, lang)} ${groupTitle(group, lang)}`)}`)) {
        elsewhere.push(lesson);
      }
    }
  }
  return [...inTitle, ...samples, ...elsewhere];
}
