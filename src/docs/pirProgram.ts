import { block, getVar, setVar, sleepMs, when, type BlockJson, type LessonProgram } from './program';

export function pirProgram(pin: string, motion: BlockJson[], idle: BlockJson[], explain: string): LessonProgram {
  const current = 'pir_current';
  const previous = 'pir_previous';
  const changed = block('logic_compare', { OP: 'NEQ' }, {
    A: { block: getVar(current) }, B: { block: getVar(previous) },
  });
  return {
    variables: [{ id: current, name: 'pirNow' }, { id: previous, name: 'pirPrevious' }],
    setup: [setVar(previous, block('math_number', { NUM: -1 }))],
    loop: [
      setVar(current, block('esp32_pir_motion', { PIN: pin, TRIGGER: 'ACTIVE' })),
      when(changed, [when(getVar(current), motion, idle), setVar(previous, getVar(current))]),
      sleepMs(25),
    ],
    explain,
  };
}
