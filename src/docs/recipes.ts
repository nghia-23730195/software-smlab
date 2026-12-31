import { block, compare, sleepMs, when, type BlockJson, type Compare, type LessonKit, type LessonProgram } from './program';
import type { Text } from './types';

const seconds = (ms: number, k: LessonKit) =>
  (ms / 1000).toLocaleString(k.lang === 'en' ? 'en-US' : 'vi-VN');

interface Reading {
  label: Text;
  read: BlockJson;
  unit?: string;
}

/** Print one or more readings, over and over. */
export function monitor(k: LessonKit, ms: number, readings: Reading[]): LessonProgram {
  const names = readings.map((r) => k.t(...r.label).toLowerCase()).join(', ');
  return {
    loop: [...readings.map((r) => k.print(...r.label, r.read, r.unit)), sleepMs(ms)],
    explain: k.t(
      `Khối "Lặp mãi mãi" đọc ${names} rồi in ra Serial Monitor, cứ ${seconds(ms, k)} giây một lần.`,
      `The "Forever" block reads ${names} and prints it to the Serial Monitor every ${seconds(ms, k)} s.`,
    ),
  };
}

/** Print a reading and light the on-board LED when it passes a limit. */
export function alarm(
  k: LessonKit,
  ms: number,
  { label, read, unit }: Reading,
  op: Compare,
  limit: number,
): LessonProgram {
  const name = k.t(...label);
  const value = `${limit}${unit ? (unit === '%' ? unit : ` ${unit}`) : ''}`;
  return {
    loop: [k.print(...label, read, unit), when(compare(read, op, limit), [k.led(true)], [k.led(false)]), sleepMs(ms)],
    explain: k.t(
      `Cứ ${seconds(ms, k)} giây mạch đọc cảm biến và in ra Serial Monitor. Khi "${name}" ${op === 'GT' ? 'lớn hơn' : 'nhỏ hơn'} ${value} thì LED trên mạch sáng, ngược lại thì tắt.`,
      `Every ${seconds(ms, k)} s the board reads the sensor and prints it. When "${name}" is ${op === 'GT' ? 'above' : 'below'} ${value} the on-board LED turns on, otherwise it turns off.`,
    ),
  };
}

/** Light the on-board LED and print a message while something is detected. */
export function detect(k: LessonKit, type: string, event: Text, fields: BlockJson['fields'] = {}): LessonProgram {
  const condition = block(type, 'PIN' in fields ? fields : { PIN: k.pin(), ...fields });
  return {
    loop: [when(condition, [k.led(true), k.print(...event)], [k.led(false)]), sleepMs(200)],
    explain: k.t(
      `Cứ 0,2 giây mạch hỏi cảm biến một lần. Nếu câu trả lời là "có" thì LED trên mạch sáng và Serial Monitor in "${k.label(...event)}"; nếu không thì LED tắt.`,
      `Every 0.2 s the board asks the sensor. If the answer is "yes", the on-board LED turns on and the Serial Monitor prints "${k.label(...event)}"; otherwise the LED is off.`,
    ),
  };
}

/** Same as `alarm`, for the many sensors that only need one analog pin. */
export function analog(
  k: LessonKit,
  type: string,
  label: Text,
  unit: string,
  op: Compare,
  limit: number,
  { ms = 1000, fields = {} }: { ms?: number; fields?: BlockJson['fields'] } = {},
): LessonProgram {
  return alarm(k, ms, { label, read: block(type, { ...fields, PIN: k.adc() }), unit }, op, limit);
}
