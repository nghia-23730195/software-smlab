import { expect, it } from 'vitest';
import { routeJumper } from '../wokwi/routeJumper';

it('leaves a left header outward, avoids an intervening module and enters a bottom header from below', () => {
  const board = { x: 35, y: 40, width: 100, height: 180 };
  const sensor = { x: 240, y: 60, width: 90, height: 65 };
  const relay = { x: 145, y: 130, width: 75, height: 95 };
  const bodies = [board, relay, sensor];
  const route = routeJumper({ x: 40, y: 160 }, { x: 265, y: 120 }, board, sensor, bodies, 1);
  const points = [...route.matchAll(/[ML] (-?[\d.]+) (-?[\d.]+)/g)].map(m => [Number(m[1]), Number(m[2])]);
  expect(points[0]).toEqual([40, 160]);
  expect(points[1][0]).toBeLessThan(board.x);
  expect(points.at(-2)![1]).toBeGreaterThan(sensor.y + sensor.height);
  expect(points.at(-1)).toEqual([265, 120]);
  for (let i = 2; i < points.length - 1; i++) {
    const [x, y] = points[i - 1], [xx, yy] = points[i];
    expect(x === xx || y === yy).toBe(true);
    for (const b of bodies) {
      expect(Math.max(x, xx) > b.x && Math.min(x, xx) < b.x + b.width &&
        Math.max(y, yy) > b.y && Math.min(y, yy) < b.y + b.height).toBe(false);
    }
  }
});
