/** Prefer the sample's usual pin, then use an available pin of the same capability. */
export function availablePin(pins: readonly { value: string }[], preferred: number, occupied: string[]): string {
  const candidate = pins[preferred];
  if (candidate && !occupied.includes(candidate.value)) return candidate.value;
  const free = pins.find(pin => !occupied.includes(pin.value));
  if (!free) throw new Error('No free pin available for sample');
  return free.value;
}
