import type { LessonKit, LessonProgram } from './program';

/** [Vietnamese, English] */
export type Text = [vi: string, en: string];

/** The control in the sandbox that changes what the lesson's sensor reads. */
export type SimControl =
  | 'temperature'
  | 'distance'
  | 'light'
  | 'soil'
  | 'analog'
  | 'motion'
  | 'flame'
  | 'button'
  | 'knob';

export type LessonGroup =
  | 'start'
  | 'project'
  | 'kit_env'
  | 'kit_motion'
  | 'kit_mag'
  | 'kit_input'
  | 'kit_output'
  | 'kit_actuator'
  | 'display'
  | 'wifi'
  | 'adv_agri'
  | 'adv_weather'
  | 'adv_med'
  | 'adv_robot'
  | 'adv_ind';

export type LessonFilter = 'all' | 'lesson' | 'sample';

export interface SampleInfo {
  level: 'basic' | 'intermediate' | 'iot';
  /** Name of the part, such as "DHT11 / XHT11". */
  part?: string;
  wiring: Text;
  /** Ids of the lessons that teach its parts. */
  topics: string[];
}

export interface Lesson {
  id: string;
  title: Text;
  /** What you will build. */
  goal: Text;
  /** How the part works. */
  how?: Text;
  /** Something to try next. */
  challenge?: Text;
  /** Safety or accuracy warning. */
  warning?: Text;
  sim?: SimControl;
  /** Needs a spare hardware serial port. */
  uart?: boolean;
  /** Set on the ready-made projects from src/projects: a program without a full lesson around it. */
  sample?: SampleInfo;
  build: (k: LessonKit) => LessonProgram;
}
