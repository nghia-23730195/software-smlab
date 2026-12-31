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
  | 'adv_agri'
  | 'adv_weather'
  | 'adv_med'
  | 'adv_robot'
  | 'adv_ind';

export interface Lesson {
  id: string;
  title: Text;
  /** What you will build. */
  goal: Text;
  /** How the part works. */
  how: Text;
  /** Something to try next. */
  challenge: Text;
  /** Safety or accuracy warning. */
  warning?: Text;
  sim?: SimControl;
  /** Needs a spare hardware serial port. */
  uart?: boolean;
  build: (k: LessonKit) => LessonProgram;
}
