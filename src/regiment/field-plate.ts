import { allFields } from './career';
import { markPaper } from './map-marks';
import { sheetFor, type Survey } from './survey';
import { engraveRelief, worldPen } from './relief';
import { ground, signalHills, type Point, randomStream, clamp } from './world';
import { deploymentEdge } from './deployment';
import { corners } from './engineering';

type Pen = CanvasRenderingContext2D;
type Page = ReturnType<typeof sheetFor>;
const ink = '#402f21',
  sepia = '#876240',
  blue = '#244e76',
  lake = '#1b6b69',
  red = '#9c3529',
  paper = '#f5e6c3';
const face = (p: Pen, n: number, style = '') =>
  (p.font = (style.includes('bold') ? '700 ' : '400 ') + n + 'px Marche,sans-serif');
function hair(p: Pen, x: number, y: number, w: number, h: number, color = ink, line = 1) {
  p.strokeStyle = color;
  p.lineWidth = line;
  p.beginPath();
  p.moveTo(x, y);
  p.lineTo(x + w, y + h);
  p.stroke();
}
function caption(p: Pen, text: string, x: number, y: number, color = ink, halo = paper) {
  p.strokeStyle = halo;
  p.fillStyle = color;
  p.lineWidth = 4;
  p.lineJoin = 'round';
  p.strokeText(text, x, y);
  p.fillText(text, x, y);
}
function compass(p: Pen, x: number, y: number, turn: boolean) {
  p.save();
  p.translate(x, y);
  if (turn) p.rotate(Math.PI / 2);
  for (const r of [13, 15]) {
    p.beginPath();
    p.arc(0, 0, r, 0, Math.PI * 2);
    p.strokeStyle = sepia;
    p.lineWidth = 1;
    p.stroke();
  }
  markPaper(p, 'rose', -21, -21, 2);
  p.translate(0, -25);
  if (turn) p.rotate(-Math.PI / 2);
  p.textAlign = 'center';
  face(p, 14, 'bold');
  caption(p, 'N', 0, 0);
  p.restore();
}
function frame(p: Pen, s: Survey, page: Page) {
  const { width, height, x0, y0, w, h } = page;
  const tint = p.createLinearGradient(0, 0, width * 0.4, height);
  tint.addColorStop(0, '#ebd3a7');
  tint.addColorStop(0.2, '#f4e3bc');
  tint.addColorStop(0.75, '#f8edcb');
  tint.addColorStop(1, '#edd6a8');
  p.fillStyle = tint;
  p.fillRect(0, 0, width, height);
  const rand = randomStream(2783);
  p.fillStyle = '#764a2423';
  for (let i = 0; i < 6700; i++) p.fillRect(rand() * width, rand() * height, rand() * 1.5, rand() * 0.9);
  p.lineWidth = 1.25;
  p.strokeStyle = sepia;
  p.strokeRect(11, 11, width - 22, height - 22);
  p.lineWidth = 0.76;
  p.strokeRect(14, 14, width - 28, height - 28);
  for (const x of [7, width - 25]) for (const y of [7, height - 25]) markPaper(p, 'tack', x, y, 2);
  for (const side of [0, 1]) {
    const a = side ? w + x0 : x0,
      b = side ? h + y0 : y0;
    for (let j = 0; j * 10 * page.scale < w; j++)
      hair(p, x0 + j * 10 * page.scale, b, 0, (side ? 1 : -1) * (j % 5 ? 2.5 : 6), ink, 1);
    for (let j = 0; j * 10 * page.scale < h; j++)
      hair(p, a, y0 + j * 10 * page.scale, (side ? 1 : -1) * (j % 5 ? 2.5 : 6), 0, ink, 1);
  }
  p.textBaseline = 'middle';
  p.textAlign = 'left';
  p.fillStyle = ink;
  face(p, 18);
  p.fillText('Plan de bataille', 30, 35);
  face(p, 16, 'bold');
  p.fillStyle = sepia;
  p.fillText(
    'PL.  ' + String(s.page).padStart(3, '0') + '   ·   ' + (s.stage.field ?? allFields[s.number - 1]).date,
    30,
    58,
    280,
  );
  const name = s.stage.name;
  p.textAlign = 'center';
  p.fillStyle = ink;
  face(p, 39, 'bold');
  p.fillText(name, width / 2, 46, 535);
  p.textAlign = 'right';
  face(p, 18);
  p.fillText(s.land.name === name ? s.stage.region : s.land.name, 1080, 35, 223);
  face(p, 16);
  p.fillText(
    s.bounds.right - s.bounds.left + ' × ' + (s.bounds.rear - s.bounds.front) + ' m    ·    ' + s.weather,
    1080,
    58,
    224,
  );
  compass(p, 1129, 47, page.turn);
  const y = height - 36;
  p.textAlign = 'left';
  face(p, 18, 'bold');
  const mark = (x: number, color: string, txt: string) => {
    p.fillStyle = color;
    p.fillRect(x, y - 5, 26, 10);
    p.strokeStyle = ink;
    p.lineWidth = 1;
    p.strokeRect(x, y - 5, 26, 10);
    p.fillStyle = ink;
    p.fillText(txt, x + 34, y + 1);
  };
  mark(33, blue, s.current ? 'French line' : 'Deployment');
  let x = 193;
  if (s.wings.length) {
    mark(x, lake, 'Allies');
    x += 113;
  }
  mark(x, red, 'Enemy approach');
  x += 186;
  p.save();
  p.translate(x + 5, y);
  p.rotate(Math.PI / 4);
  p.fillStyle = '#c18727';
  p.fillRect(-6, -6, 12, 12);
  p.strokeStyle = ink;
  p.strokeRect(-6, -6, 12, 12);
  p.restore();
  p.fillStyle = ink;
  p.fillText('First orders', x + 23, y + 1);
  p.textAlign = 'right';
  face(p, 17);
  p.fillText('Contours every metre', 909, y + 1);
  const bar = page.scale * (page.scale > 3.95 ? 5 : 10);
  for (let i = 0; i < 5; i++) {
    p.fillStyle = i % 2 ? paper : ink;
    p.fillRect(942 + i * bar, y - 3, bar, 7);
    p.lineWidth = 1;
    p.strokeStyle = ink;
    p.strokeRect(942 + i * bar, y - 3, bar, 7);
  }
  p.fillStyle = ink;
  p.textAlign = 'left';
  face(p, 16, 'bold');
  p.fillText((page.scale > 3.95 ? '25' : '50') + ' m', 950 + 5 * bar, y + 1);
}

function rank(
  p: Pen,
  x: number,
  z: number,
  w: number,
  d: number,
  a: number,
  color: string,
  code: string,
  scale: number,
  horse = false,
  guns = false,
) {
  p.save();
  p.translate(x, z);
  p.rotate(a);
  const h = Math.max(d, 4.4 / scale),
    u = -w / 2,
    v = -h / 2;
  p.strokeStyle = '#fff2c9';
  p.lineWidth = 2.8 / scale;
  p.strokeRect(u, v, w, h);
  p.fillStyle = color;
  p.fillRect(u, v, w, h);
  p.strokeStyle = '#1a2d37';
  p.lineWidth = 1.1 / scale;
  p.strokeRect(u, v, w, h);
  p.fillStyle = '#152832';
  p.fillRect(u, v, w, 1.45 / scale);
  if (horse) {
    for (const k of [0, w * 0.66]) hair(p, u + k, v, w * 0.34, h, '#f1d18a', 1.4 / scale);
  } else if (guns) {
    for (const side of [-1, 1]) {
      p.beginPath();
      p.arc(side * w * 0.32, 0, Math.min(w * 0.12, h * 0.3), 0, Math.PI * 2);
      p.fillStyle = '#f9dfa3';
      p.fill();
    }
  }
  if (w * scale >= 21 && h * scale >= 10) {
    p.textAlign = 'center';
    p.textBaseline = 'middle';
    p.fillStyle = '#fff2ca';
    face(p, Math.min(h * 0.85, 14 / scale), 'bold');
    p.fillText(code, 0, 0.36 / scale, w * 0.9);
  }
  p.restore();
}

function deployment(p: Pen, s: Survey, page: Page) {
  const {
    map,
    bounds: { left, right, rear },
  } = s;
  const k = page.scale;
  p.save();
  worldPen(p,page);
  p.beginPath();
  for(const [x,z] of deploymentEdge(map)) p.lineTo(x,z);
  p.setLineDash([7 / k, 4 / k]);
  p.lineWidth = 1.9 / k;
  p.strokeStyle = blue;
  p.stroke();
  p.setLineDash([]);
  p.lineTo(right, rear);
  p.lineTo(left, rear);
  p.closePath();
  p.fillStyle = '#437da021';
  p.fill();
  hair(p, left, rear, right - left, 0, '#4361728a', 0.84 / k);
  for (const f of s.works) {
    p.beginPath();
    for (const pt of corners(f)) p.lineTo(pt.x, pt.z);
    p.closePath();
    p.fillStyle = '#9b7d5160';
    p.fill();
    p.strokeStyle = '#66462c';
    p.lineWidth = 3.5 / k;
    p.stroke();
    p.lineWidth = 1.08 / k;
    p.strokeStyle = '#ecd4a1';
    p.stroke();
  }
  for (const f of s.base) {
    p.fillStyle = f.life > 0 ? '#7c5734' : '#9d968a';
    p.fillRect(f.x - f.w, f.z - f.depth, f.w * 2, f.depth * 2);
    if (f.depth >= 1) hair(p, f.x - f.w, f.z + f.depth * 0.8, f.w * 2, -f.depth * 1.6, paper, 1.2 / k);
  }
  for (const unit of s.wings) rank(p, unit.x, unit.z, 23.4, 6.78, 0, lake, unit.name.split(' ')[0], k);
  for (const co of s.companies) rank(p, co.x, co.z, co.w, co.d, co.angle, blue, co.code, k, co.horse, co.gun);
  p.restore();
}

function inscriptions(p: Pen, s: Survey, page: Page) {
  const { toPaper, x0, y0, w, h, scale, turn } = page;
  const taken: { x: number; y: number; a: number; b: number }[] = [];
  const occupy = (q: Point, a: number, b: number) => {
    const { x, y } = toPaper(q);
    taken.push({ x, y, a: turn ? b : a, b: turn ? a : b });
  };
  for (const co of s.companies) occupy(co, (co.w * scale) / 2 + 2, (co.d * scale) / 2 + 2);
  for (const unit of s.wings) occupy(unit, 11.7 * scale, 3.4 * scale);
  for (const mark of s.posts) occupy(mark, 11, 11);
  // The red arrows describe approach sectors and their scheduled waves,
  // never a promise of an exact path once the enemy commanders respond.
  for (const [i, sector] of s.approaches.entries()) {
    if (!s.entries.front || !sector.waves.length) continue;
    const side = i - 1;
    const span = turn ? h : w;
    const along = span * (0.5 + side * 0.33);
    const x = x0 + (turn ? w - 49 : along),
      y = y0 + (turn ? along : 30);
    p.save();
    p.translate(x, y);
    if (turn) p.rotate(Math.PI / 2);
    p.rotate(side * 0.24);
    const r = sector.waves[0] === 1 ? 1 : 0.72;
    p.scale(r, r);
    p.beginPath();
    p.moveTo(-5, -6);
    p.lineTo(5, -6);
    p.lineTo(5, 24);
    p.lineTo(12, 19);
    p.lineTo(0, 43);
    p.lineTo(-12, 19);
    p.lineTo(-5, 24);
    p.closePath();
    p.fillStyle = red;
    p.strokeStyle = '#fbe4b9';
    p.lineWidth = 3;
    p.stroke();
    p.fill();
    p.restore();
    const tx = turn ? x - 53 : x,
      ty = turn ? y - 24 : y - 14;
    const name = !sector.total || s.entries.sides.length
      ? sector.name
      : turn
        ? sector.total.toLocaleString()
        : sector.name + '   ·   ' + sector.total.toLocaleString();
    p.textAlign = 'center';
    face(p, 19, 'bold');
    caption(p, name, tx, ty, red);
    taken.push({ x: tx, y: ty, a: p.measureText(name).width / 2 + 7, b: 13 });
    taken.push({ x, y: y + (turn ? 0 : 15), a: turn ? 50 : 27, b: turn ? 22 : 34 });
  }
  function label(pt: Point, txt: string, color: string, priority: boolean, small = false) {
    const { x, y } = toPaper(pt);
    p.textAlign = 'center';
    face(p, small ? 15.5 : priority ? 19 : 17, priority ? 'bold' : '');
    const a = p.measureText(txt).width / 2 + 4,
      b = small ? 9 : 11;
    const options = [
      [0, -25],
      [0, 24],
      [a + 14, 0],
      [-a - 14, 0],
      [a + 7, -22],
      [-a - 7, -22],
      [a + 6, 21],
      [-a - 6, 21],
      [0, -44],
      [0, 44],
    ];
    if (priority)
      for (const r of [52, 74, 96, 117, 158, 210])
        for (const dy of [-r, r, 0]) for (const dx of [0, a + r, -a - r]) options.push([dx, dy]);
    for (const [dx, dy] of options) {
      const u = clamp(x + dx, x0 + a + 3, x0 + w - a - 3),
        v = clamp(y + dy, y0 + b + 3, y0 + h - b - 3);
      if (taken.some((box) => Math.abs(box.x - u) < a + box.a + 2 && Math.abs(box.y - v) < b + box.b + 1))
        continue;
      taken.push({ x: u, y: v, a, b });
      if (Math.hypot(u - x, v - y) > 20) hair(p, x, y, u - x, v - y, color + 'b8', 1.1);
      caption(p, txt, u, v, color);
      return true;
    }
    return false;
  }
  // A column approaching from the side need not have come from the
  // front sector in the ledger. Label the road, leaving its strength open.
  for (const m of s.entries.sides) {
    const { x, y } = toPaper(m);
    const dx = turn ? 0 : -m.side, dy = turn ? -m.side : 0;
    p.save();
    p.translate(x + dx * 7, y + dy * 7);
    p.rotate(Math.atan2(dy,dx));
    p.beginPath();
    p.moveTo(0,-4);
    p.lineTo(22,-4);
    p.lineTo(20,-10);
    p.lineTo(39,0);
    p.lineTo(20,10);
    p.lineTo(22,4);
    p.lineTo(0,4);
    p.closePath();
    p.strokeStyle = '#fbe4b9';
    p.lineWidth = 3;
    p.fillStyle = red;
    p.stroke();
    p.fill();
    p.restore();
    taken.push({x:x+dx*23,y:y+dy*23,a:turn?12:23,b:turn?23:12});
    label(m, m.label, red, true, true);
  }
  for (const m of s.posts) {
    const { x, y } = toPaper(m);
    if (m.kind === 'orders') {
      label(m, m.name, '#73361e', true);
      p.save();
      p.translate(x, y);
      p.rotate(Math.PI * 0.25);
      p.fillStyle = ink;
      p.fillRect(-9, -9, 18, 18);
      p.fillStyle = '#edaf3c';
      p.fillRect(-7, -7, 14, 14);
      p.fillStyle = '#684431';
      p.fillRect(-3, -3, 6, 6);
      p.restore();
    } else if (m.kind === 'outpost') {
      label(m, m.name, '#573c28', true, true);
      p.fillStyle = ink;
      p.fillRect(x - 1.3, y - 14, 2.6, 18);
      p.beginPath();
      p.moveTo(x + 1, y - 15);
      p.lineTo(x + 16, y - 11);
      p.lineTo(x + 1, y - 6);
      p.closePath();
      p.fillStyle = '#fff4d1';
      p.fill();
      p.strokeStyle = ink;
      p.lineWidth = 1.5;
      p.stroke();
    } else {
      label(m, m.name, blue, true, true);
      p.fillStyle = '#faedcb';
      p.fillRect(x - 8, y - 8, 16, 16);
      p.strokeStyle = ink;
      p.lineWidth = 1.2;
      p.strokeRect(x - 8, y - 8, 16, 16);
      p.fillStyle = red;
      p.fillRect(x - 6, y - 2, 12, 4);
      p.fillRect(x - 2, y - 6, 4, 12);
    }
  }
  const places=s.land.district?.study?.places;
  for(const [xName,x,z,kind] of places??[]){
    if (!xName || s.posts.some((post) => post.name === xName)) continue;
    const water=/(ice|pond|brook|Adda|river|Alpone|Volturno|Russbach)/i.test(xName);
    label({x,z},xName,water?'#305565':'#4f3827',false,kind==='post' && !water);
  }
  for (const q of signalHills[s.map]) {
    if(places?.some(([,x,z])=>Math.hypot(q.x-x,q.z-z)<32)) continue;
    const { x, y } = toPaper(q);
    if (taken.some((box) => Math.abs(x - box.x) < box.a + 5 && Math.abs(y - box.y) < box.b + 5)) continue;
    const height = ground(q.x, q.z, s.map).toFixed(1);
    if (!label(q, q.name + '  ·  ' + height, '#503b27', false)) continue;
    p.beginPath();
    p.moveTo(x, y - 5);
    p.lineTo(x + 4, y + 3);
    p.lineTo(x - 4, y + 3);
    p.closePath();
    p.fillStyle = ink;
    p.fill();
    p.strokeStyle = paper;
    p.lineWidth = 0.8;
    p.stroke();
    taken.push({ x, y, a: 5, b: 6 });
  }
}
export function drawFieldPlate(canvas: HTMLCanvasElement, s: Survey) {
  const page = sheetFor(s.map);
  const { width, height, x0, y0, w, h } = page;
  canvas.width = width * 2;
  canvas.height = height * 2;
  const pen = canvas.getContext('2d')!;
  pen.scale(2, 2);
  pen.lineJoin = 'round';
  frame(pen, s, page);
  pen.save();
  pen.beginPath();
  pen.rect(x0, y0, w, h);
  pen.clip();
  engraveRelief(pen, s, page);
  deployment(pen, s, page);
  inscriptions(pen, s, page);
  pen.restore();
  pen.strokeStyle = ink;
  pen.lineWidth = 1.3;
  pen.strokeRect(x0, y0, w, h);
  pen.lineWidth = 0.85;
  pen.strokeRect(x0 - 3.5, y0 - 3.5, w + 7, h + 7);
  // Two creases in the paper stay beneath the pin and interactive readout.
  for (const x of [width * 0.324, width * 0.667]) {
    const fold = pen.createLinearGradient(x - 8, 0, x + 8, 0);
    fold.addColorStop(0, '#683d1400');
    fold.addColorStop(0.48, '#683d1411');
    fold.addColorStop(0.5, '#fffcec61');
    fold.addColorStop(1, '#fffcec00');
    pen.fillStyle = fold;
    pen.fillRect(x - 8, 0, 16, height);
  }
  return page;
}
