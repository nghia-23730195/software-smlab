import type { BoardConfig } from '../boards';
import { SAMPLE_PROJECTS, type SampleProject } from '../projects/samples';
import { stack, type BlockJson, type LessonKit, type LessonProgram } from './program';
import type { Lesson, LessonGroup } from './types';

/**
 * Lessons that teach the parts of a sample. The sample is listed right after the first one and takes
 * over its warning, simulator hint and serial port note. A sample without an entry goes to the end of
 * the group that matches its category.
 */
const SAMPLE_TOPICS: Record<string, string[]> = {
  'blink-led': ['blink'],
  'button-led': ['button'],
  'servo-sweep': ['servo'],
  'adc-sensor': ['analog-input'],
  'ultrasonic-hcsr04': ['ultrasonic'],
  'oled-lcd-display': ['oled', 'lcd'],
  'oled-096-i2c-text': ['oled'],
  'spi-display-st7789': ['spi-display'],
  'spi-display-ssd1309': ['spi-display'],
  'spi-display-st7735': ['spi-display'],
  'spi-display-ili9341': ['spi-display'],
  'mod-dht11': ['dht'],
  'mod-ds18b20': ['ds18b20'],
  'mod-ntc-mf52at': ['ntc'],
  'mod-mq2-gas': ['mq2', 'buzzer'],
  'mod-mq3-alcohol': ['mq3', 'buzzer'],
  'mod-steam': ['steam'],
  'mod-flame': ['flame', 'buzzer'],
  'mod-photoresistor': ['ldr', 'led'],
  'mod-pir-motion': ['pir', 'led'],
  'mod-obstacle-ir': ['obstacle'],
  'mod-line-tracking': ['line'],
  'mod-photo-interrupter': ['photo-interrupter'],
  'mod-adxl345': ['adxl345'],
  'mod-tilt': ['tilt', 'buzzer'],
  'mod-collision': ['collision'],
  'mod-thin-film-fsr': ['fsr', 'led'],
  'mod-hall': ['hall'],
  'mod-reed-switch': ['reed'],
  'mod-sound': ['sound', 'led'],
  'mod-rfid': ['rfid', 'buzzer'],
  'mod-ir-receiver': ['ir-remote'],
  'mod-ds1307-rtc': ['rtc', 'lcd'],
  'mod-ad-button-5ch': ['ad-button'],
  'mod-capacitive-touch': ['touch', 'led'],
  'mod-potentiometer-servo': ['potentiometer', 'servo'],
  'mod-rotary-encoder': ['encoder'],
  'mod-joystick': ['joystick'],
  'mod-led-module': ['led'],
  'mod-rgb-cathode': ['rgb'],
  'mod-sk6812-neopixel': ['neopixel'],
  'mod-traffic-lights': ['traffic-light'],
  'mod-laser': ['laser'],
  'mod-ht16k33-matrix': ['dot-matrix'],
  'mod-tm1650-tube': ['seven-segment', 'ultrasonic'],
  'mod-lcd128x32': ['lcd-dot', 'ldr'],
  'mod-active-buzzer': ['buzzer'],
  'mod-amp-8002b': ['speaker'],
  'mod-relay': ['relay'],
  'mod-motor-130': ['fan-motor', 'dht'],
  'mod-lcd1602-i2c': ['lcd', 'dht'],
  'mod-lcd2004-i2c': ['lcd2004', 'dht', 'ultrasonic'],
  'adv-soil-irrigation': ['soil', 'relay'],
  'adv-resistive-soil-probe': ['soil'],
  'adv-water-level-float': ['water-level', 'float-switch', 'relay'],
  'adv-ph-sensor': ['ph'],
  'adv-tds-ec': ['tds'],
  'adv-turbidity': ['turbidity'],
  'adv-water-flow': ['water-flow'],
  'adv-bme280-bmp': ['bme280'],
  'adv-aht20-sht31': ['aht20'],
  'adv-mq4-mq7-mq135': ['mq4', 'mq7', 'mq135'],
  'adv-ccs811': ['ccs811'],
  'adv-pms5003-dust': ['pms5003'],
  'adv-uv-bh1750': ['uv', 'bh1750'],
  'adv-raindrop-clothesline': ['rain-level', 'rain-alarm', 'servo'],
  'adv-pulse-max30102': ['pulse', 'max30102'],
  'adv-fingerprint-door': ['fingerprint', 'servo'],
  'adv-emg-bionic-hand': ['emg', 'servo'],
  'adv-mlx90614-fever': ['mlx90614', 'buzzer'],
  'adv-mpu6050-9250': ['mpu6050', 'mpu9250'],
  'adv-compass-hmc-qmc': ['hmc5883l', 'qmc5883'],
  'adv-gps-neo6m': ['gps'],
  'adv-vl53l0x-laser': ['vl53l0x'],
  'adv-hx711-loadcell': ['hx711'],
  'adv-color-tcs': ['tcs34725'],
  'adv-acs712-ina219': ['acs712-ac', 'ina219'],
  'adv-zmpt101b-ac': ['zmpt101b'],
  'adv-lj12a3-ljc18a3': ['inductive', 'capacitive'],
  'adv-rcwl-sw420': ['radar', 'vibration', 'buzzer'],
  'adv-max6675-kiln': ['max6675', 'relay'],
};

type PinKind = 'adc' | 'pwm' | 'io';

// Stands for "the n-th pin of this kind" in the sample, until the kit gives it a real pin
const PLACEHOLDER = /^@(adc|pwm|io):/;
const placeholders = (kind: PinKind, list: string) =>
  Array.from({ length: 12 }, (_, i) => ({ value: `@${kind}:${list}${i}`, label: '' }));

/**
 * Samples take pins by position from the board's lists. The same pin is in several lists, so on many
 * boards two parts would end up on one pin: hand out free pins instead.
 */
function withFreePins(sample: SampleProject, k: LessonKit): BlockJson[] {
  const board: BoardConfig = {
    ...k.board,
    adcPins: placeholders('adc', 'a'),
    pwmPins: placeholders('pwm', 'p'),
    digitalInputPins: placeholders('io', 'i'),
    digitalOutputPins: placeholders('io', 'o'),
  };
  const state = sample.buildWorkspaceState(board) as { blocks?: { blocks?: BlockJson[] } };
  const given = new Map<string, string>();
  const replace = (node: unknown): unknown => {
    if (typeof node === 'string') {
      const kind = PLACEHOLDER.exec(node)?.[1] as PinKind | undefined;
      if (!kind) return node;
      const pin = given.get(node) ?? (kind === 'adc' ? k.adc() : kind === 'pwm' ? k.pwm() : k.pin());
      given.set(node, pin);
      return pin;
    }
    if (Array.isArray(node)) return node.map(replace);
    if (!node || typeof node !== 'object') return node;
    const { RX, TX } = node as { RX?: unknown; TX?: unknown };
    if (typeof RX === 'string' && typeof TX === 'string' && !given.has(RX)) {
      const uart = k.uart();
      given.set(RX, uart.RX);
      given.set(TX, uart.TX);
    }
    return Object.fromEntries(Object.entries(node).map(([key, value]) => [key, replace(value)]));
  };
  return replace(state.blocks?.blocks ?? []) as BlockJson[];
}

const unchained = (first?: BlockJson): BlockJson[] => stack(first).map(({ next: _next, ...b }) => b);

function buildSample(sample: SampleProject, k: LessonKit): LessonProgram {
  const [start] = withFreePins(sample, k);
  const steps = unchained(start?.inputs?.DO?.block);
  const forever = steps.at(-1)?.type === 'esp32_forever' ? steps.pop() : undefined;
  return { setup: steps, loop: unchained(forever?.inputs?.DO?.block), explain: '' };
}

const GROUP_OF_CATEGORY: Partial<Record<string, LessonGroup>> = { displays: 'display', iot_core: 'wifi' };

/** Puts every sample project in the group of its lesson. */
export function addSamples<G extends { id: LessonGroup; lessons: Lesson[] }>(groups: G[]): G[] {
  const merged = groups.map((g) => ({ ...g, lessons: [...g.lessons] }));
  const taught = new Map(groups.flatMap((g) => g.lessons).map((l) => [l.id, l]));

  for (const project of SAMPLE_PROJECTS) {
    const topics = (SAMPLE_TOPICS[project.id] ?? []).filter((id) => taught.has(id));
    const main = taught.get(topics[0]);
    const withoutNumber = (title: string) => title.replace(/^\d+\.\s*/, '');
    const sample: Lesson = {
      id: project.id,
      title: [withoutNumber(project.title.vi), withoutNumber(project.title.en)],
      goal: [project.description.vi, project.description.en],
      warning: main?.warning,
      sim: main?.sim,
      uart: main?.uart,
      sample: {
        level: project.level,
        part: project.moduleBadge,
        wiring: [project.wiringNote.vi, project.wiringNote.en],
        topics,
      },
      build: (k) => buildSample(project, k),
    };

    const category = project.category ?? 'iot_core';
    const group =
      merged.find((g) => main && g.lessons.includes(main)) ??
      merged.find((g) => g.id === (GROUP_OF_CATEGORY[category] ?? category)) ??
      merged[0];
    let at = main ? group.lessons.indexOf(main) + 1 : group.lessons.length;
    while (main && group.lessons[at]?.sample?.topics[0] === main.id) at += 1;
    group.lessons.splice(at, 0, sample);
  }
  return merged;
}
