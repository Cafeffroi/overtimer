export const MENU_RADIUS = 90;
export const MENU_ITEM_SIZE = 72;

const EDGE_MARGIN = 2;
const ARC_STEP = (52 * Math.PI) / 180;
const DIRECTIONS = 24;

export interface MenuArea {
  left: number;
  top: number;
  right: number;
  bottom: number;
}

interface Point {
  x: number;
  y: number;
}

export function radialPositions(cx: number, cy: number, area: MenuArea, count: number): Point[] {
  const inset = MENU_ITEM_SIZE / 2 + EDGE_MARGIN;
  const minX = area.left + inset;
  const maxX = area.right - inset;
  const minY = area.top + inset;
  const maxY = area.bottom - inset;
  const clampX = (x: number) => Math.max(minX, Math.min(maxX, x));
  const clampY = (y: number) => Math.max(minY, Math.min(maxY, y));

  const at = (angle: number): Point => ({
    x: cx + Math.cos(angle) * MENU_RADIUS,
    y: cy + Math.sin(angle) * MENU_RADIUS,
  });
  const overflow = (points: Point[]) =>
    points.reduce((sum, p) => sum + Math.abs(p.x - clampX(p.x)) + Math.abs(p.y - clampY(p.y)), 0);
  const indexes = Array.from({ length: count }, (_, i) => i);

  const circle = indexes.map((i) => at(-Math.PI / 2 + (i * 2 * Math.PI) / count));
  if (overflow(circle) === 0) return circle;

  const inward = Math.atan2((minY + maxY) / 2 - cy, (minX + maxX) / 2 - cx);
  let best = circle;
  let bestScore = Infinity;
  for (let d = 0; d < DIRECTIONS; d++) {
    const direction = (d * 2 * Math.PI) / DIRECTIONS;
    const arc = indexes.map((i) => at(direction + (i - (count - 1) / 2) * ARC_STEP));
    const score = overflow(arc) + (1 - Math.cos(direction - inward)) * 0.1;
    if (score < bestScore) {
      bestScore = score;
      best = arc;
    }
  }
  if (best[0].y > best[count - 1].y) best.reverse();
  return best.map((p) => ({ x: clampX(p.x), y: clampY(p.y) }));
}
