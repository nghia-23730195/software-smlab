export interface Body { x: number; y: number; width: number; height: number }
interface Point { x: number; y: number }

function exitPoint(p: Point, body: Body, clearance: number, labelHeight: number): Point {
  const right = body.x + body.width;
  const bottom = body.y + body.height;
  const sides = [
    { distance: Math.abs(p.x - body.x), x: body.x - clearance, y: p.y },
    { distance: Math.abs(p.x - right), x: right + clearance, y: p.y },
    { distance: Math.abs(p.y - bottom), x: p.x, y: bottom + clearance },
    { distance: Math.abs(p.y - body.y), x: p.x, y: body.y - labelHeight - clearance },
  ];
  return sides.sort((a, b) => a.distance - b.distance)[0];
}

// Route on the free horizontal and vertical lanes bordering the component bodies.
export function routeJumper(start: Point, end: Point, from: Body, to: Body, bodies: Body[], lane: number, labelHeight = 0) {
  const gap = 9 + (lane % 6) * 5;
  const a = exitPoint(start, from, gap, labelHeight);
  const b = exitPoint(end, to, gap, labelHeight);
  const sorted = (values: number[]) => [...new Set(values)].sort((x, y) => x - y);
  const xs = sorted([a.x, b.x, ...bodies.flatMap(r => [r.x - gap, r.x + r.width + gap])]);
  const ys = sorted([a.y, b.y, ...bodies.flatMap(r => [r.y - gap, r.y + r.height + gap])]);
  const width = xs.length;
  const index = (p: Point) => ys.indexOf(p.y) * width + xs.indexOf(p.x);
  const first = index(a), last = index(b);
  // Each edge is a clear straight run. Charge its length and one bend allowance.
  const queue = [{ node: first, cost: 0 }];
  const best = new Map([[first, 0]]);
  const parent = new Map([[first, -1]]);
  while (queue.length) {
    queue.sort((left, right) => right.cost - left.cost);
    const { node: current, cost } = queue.pop()!;
    if (current === last) break;
    if (cost !== best.get(current)) continue;
    const col = current % width, row = Math.floor(current / width);
    for (const [dc, dr] of [[1, 0], [-1, 0], [0, 1], [0, -1]]) {
      for (let c = col + dc, r = row + dr; c >= 0 && c < width && r >= 0 && r < ys.length; c += dc, r += dr) {
        const blocked = bodies.some(body => dc
          ? ys[r] > body.y && ys[r] < body.y + body.height && Math.min(xs[col], xs[c]) < body.x + body.width && Math.max(xs[col], xs[c]) > body.x
          : xs[c] > body.x && xs[c] < body.x + body.width && Math.min(ys[row], ys[r]) < body.y + body.height && Math.max(ys[row], ys[r]) > body.y);
        if (blocked) break;
        const next = r * width + c;
        const nextCost = cost + Math.abs(xs[col] - xs[c]) + Math.abs(ys[row] - ys[r]) + 18;
        if (nextCost >= (best.get(next) ?? Infinity)) continue;
        best.set(next, nextCost);
        parent.set(next, current);
        queue.push({ node: next, cost: nextCost });
      }
    }
  }
  const points: Point[] = [];
  if (parent.has(last)) {
    for (let n = last; n !== -1; n = parent.get(n)!) points.push({ x: xs[n % width], y: ys[Math.floor(n / width)] });
    points.reverse();
  } else {
    // Overlapping bodies may enclose a terminal.
    points.push(a, { x: a.x, y: b.y }, b);
  }
  return [start, ...points, end].map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
}
