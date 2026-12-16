import type { Dispatch } from './career';
import { landmark } from './landmarks';
import { markPaper } from './map-marks';

type Spot = [number, number];
type Box = { x: number; y: number; w: number; h: number };

// Spread neighbouring stops just enough for the labels at this print size.
// A hairline still connects every displaced marker to its surveyed point.
export function chapterPosts(locations: Spot[], w: number, h: number): Spot[] {
  const points = locations.map(([x, y]): Spot => [x, y]);
  const dense = w < 460 || h < 235,
    large = w >= 740 && h >= 405;
  const spread = (gapX: number, gapY: number, px: number, py: number) => {
    for (let k = 0; k < 60; k++)
      for (let i = 0; i < points.length; i++) {
        const a = points[i];
        for (let j = i + 1; j < points.length; j++) {
          const b = points[j],
            dx = a[0] - b[0] || 0.25,
            dy = a[1] - b[1] || 0.5;
          const ox = gapX - Math.abs(dx),
            oy = gapY - Math.abs(dy);
          if (ox <= 0 || oy <= 0) continue;
          const axis = ox < oy ? 0 : 1;
          const d = Math.sign(axis === 0 ? dx : dy) * Math.min(ox, oy) * 0.51;
          a[axis] += d;
          b[axis] -= d;
        }
        a[0] = Math.min(w - px, Math.max(px, a[0]));
        a[1] = Math.min(h - py, Math.max(py, a[1]));
      }
  };
  if (large) spread(112, 112, 70, 76);
  else if (dense) spread(65, 59, 28, 29);
  else spread(84, 76, 38, 46);
  // At very small aspect ratios the art can move aside, but numbered
  // destinations must always be individually clickable.
  spread(40, 38, 20, 20);
  return points;
}

export function inkCompass(p: CanvasRenderingContext2D, x: number, y: number, r: number) {
  p.save();
  p.translate(Math.round(x), Math.round(y));
  p.fillStyle = '#f8e7bc99';
  p.strokeStyle = '#6e5130';
  p.lineWidth = 1;
  for (const scale of [0.65, 0.76]) {
    p.beginPath();
    p.arc(0, 0, r * scale, 0, Math.PI * 2);
    p.fill();
    p.stroke();
  }
  const size = (2 * r) / 21;
  markPaper(p, 'rose', -r, -r, size);
  p.font = '700 16px Marche';
  p.fillStyle = '#20304a';
  p.textBaseline = 'middle';
  p.textAlign = 'center';
  p.fillText('N', 0, -r - 10);
  p.restore();
}

// Labels are part of their button's hit area even on tightly folded routes.
// Place text first, starting with the selected stop. A small screen can
// omit a landscape without losing a name or its numbered control.
export function signChapter(
  p: CanvasRenderingContext2D,
  w: number,
  h: number,
  fields: Dispatch[],
  points: Spot[],
  active: number,
  annotate?: (fits: (r: Box) => boolean, taken: Box[]) => void,
) {
  const taken: Box[] = points.map(([x, y]) => ({ x, y, w: 38, h: 36 }));
  const fits = (a: Box) =>
    a.x - a.w / 2 >= 7 &&
    a.y - a.h / 2 >= 8 &&
    a.x + a.w / 2 <= w - 7 &&
    a.y + a.h / 2 <= h - 8 &&
    !taken.some((b) => 2 * Math.abs(a.x - b.x) < a.w + b.w && 2 * Math.abs(a.y - b.y) < a.h + b.h);
  const hits = points.map(() => '');
  const ordered = points.map((_, i) => i).sort((i, j) => Number(j === active) - Number(i === active));
  const reserve = (i: number, r: Box, kind: 'name' | 'art') => {
    taken.push(r);
    const [x, y] = points[i];
    hits[i] +=
      '<span aria-hidden="true" class="map-target map-' +
      kind +
      '" style="left:calc(50% + ' +
      Math.round(r.x - x - r.w / 2) +
      'px);top:calc(50% + ' +
      Math.round(r.y - y - r.h / 2) +
      'px);width:' +
      r.w +
      'px;height:' +
      r.h +
      'px"></span>';
  };
  p.save();
  p.imageSmoothingEnabled = false;
  p.textAlign = 'center';
  p.textBaseline = 'middle';
  p.lineJoin = 'round';
  const tiny = w < 495 || h < 240;
  const compact = w < 740 || h < 400;
  const size = tiny ? 15 : compact ? 17 : 20;
  const tryArt = (i: number) => {
    const [x, y] = points[i];
    const sizes = compact ? [1.5, 1] : [2, 1.5, 1];
    for (const scale of sizes) {
      const width = 32 * scale,
        height = 26 * scale;
      for (const [u, v] of [
        [0, -1],
        [1, 0],
        [-1, 0],
        [0, 1],
        [-0.65, -1],
        [0.65, -1],
        [0.65, 1],
        [-0.65, 1],
      ]) {
        const xx = Math.round(x + u * (21 + width / 2)),
          yy = Math.round(y + v * (19 + height / 2));
        const rect = { x: xx, y: yy, w: width, h: height };
        if (!fits(rect)) continue;
        reserve(i, rect, 'art');
        p.drawImage(
          landmark(fields[i]),
          Math.round(xx - width / 2),
          Math.round(yy - height / 2),
          width,
          height,
        );
        return;
      }
    }
  };
  for (const i of ordered) {
    const [x, y] = points[i];
    const f = fields[i];
    const font = size + (i === active && !compact ? 2 : 0);
    p.font = '700 ' + font + 'px Marche';
    const wrapped = f.name.split(/ (?=[^ ]+$)/);
    // The active name takes priority over every other annotation. Place
    // longer names on two lines if the route folds back on itself.
    const layouts = [[f.name]];
    if (wrapped.length > 1) layouts.push(wrapped);
    label: for (const lines of layouts) {
      const width = Math.ceil(Math.max(...lines.map((t) => p.measureText(t).width))) + 8;
      const height = font * lines.length + 3;
      const edge = width / 2 + 20,
        above = Math.ceil(height / 2) + 20;
      const positions: Spot[] = [
        [0, above],
        [0, -above],
        [edge, 0],
        [-edge, 0],
        [width / 2, above],
        [-width / 2, above],
        [width / 2, -above],
        [-width / 2, -above],
        [edge, 21],
        [-edge, 21],
        [edge, -21],
        [-edge, -21],
        [0, 54],
        [0, -54],
        [width / 2, 55],
        [-width / 2, 55],
        [width / 2, -55],
        [-width / 2, -55],
      ];
      if (compact && (i === active || lines.length > 1))
        for (const d of [38, 51, 69, 82]) {
          for (let k = 0; k < 16; k++) {
            positions.push([Math.cos((k * Math.PI) / 8) * d, Math.sin((k * Math.PI) / 8) * d]);
          }
        }
      for (const [u, v] of positions) {
        const xx = Math.round(Math.min(w - 9 - width / 2, Math.max(9 + width / 2, x + u))),
          yy = Math.round(y + v);
        const box = { x: xx, y: yy, w: width, h: height };
        if (!fits(box)) continue;
        reserve(i, box, 'name');
        p.lineWidth = 4;
        p.strokeStyle = '#f7e5bd';
        p.fillStyle = i === active ? '#972d1a' : '#192f43';
        for (const [index, line] of lines.entries()) {
          const baseline = yy + Math.round(font * (index - (lines.length - 1) / 2)) + 1;
          p.strokeText(line, xx, baseline);
          p.fillText(line, xx, baseline);
        }
        break label;
      }
    }
    if (i === active) tryArt(i);
  }
  for (const i of ordered) if (i !== active && hits[i]) tryArt(i);
  if (!compact) {
    const rose = { x: w - 64, y: h - 68, w: 78, h: 99 };
    if (fits(rose)) {
      taken.push(rose);
      inkCompass(p, rose.x, rose.y + 6, 31.5);
    }
  }
  annotate?.(fits, taken);
  p.restore();
  return hits;
}
