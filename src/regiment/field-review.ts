import { halfSector } from './exchange';
import { country } from './geography';
import type { Table } from './view';
import type { Session } from './state';
import type { Squad } from './battle';
import { clamp, formationPitch, SPACING, LINE_GAP, type Point, signalHills } from './world';
import { battery, mounted } from './units';
import { SurveyLines, heightInterval } from './contours';

type Dot = { x: number; y: number };
const friendly = '#68d3ff',
  ally = '#86ebaf',
  hostile = '#ff815e',
  dead = '#e6b5ff',
  selected = '#ffdf80';
const inside = (v: Table, p: Dot, r: number) => p.x > -r && p.x < v.w + r && p.y > -r && p.y < v.h + r;

export class FieldReview {
  private paper = document.createElement('canvas');
  private key = '';
  private anchor?: (typeof signalHills)[number];
  private spacing = 0;
  private survey = new SurveyLines();
  private chart(v: Table, map: number, px: number) {
    const key = [map, v.w, v.h, v.width, v.pitch, v.yaw, v.x, v.z, px].join('/');
    if (key === this.key && this.anchor === signalHills[map]) return;
    this.key = key;
    this.anchor = signalHills[map];
    const relief = country(map)?.relief ?? 1;
    this.spacing = Math.max(0.125, heightInterval(v.width, v.w, v.pitch) * (relief < 0.38 ? 0.5 : 1));
    const a = this.paper.getContext('2d')!;
    if (this.paper.width !== Math.round(v.w * px) || this.paper.height !== Math.round(v.h * px)) {
      this.paper.width = Math.round(v.w * px);
      this.paper.height = Math.round(v.h * px);
    }
    a.setTransform(px, 0, 0, px, 0, 0);
    a.clearRect(0, 0, v.w, v.h);
    const curves = this.survey.get(map, this.spacing);
    const labels: (Dot & { level: number })[] = [];
    a.lineJoin = 'round';
    for (const major of [true, false]) {
      a.beginPath();
      for (const curve of curves) {
        const { level, line } = curve;
        if (curve.major !== major || line.length < 4) continue;
        let prev: Dot | undefined;
        let mileage = major ? 210 : 127;
        for (let i = 0; i < line.length; i++) {
          const p = line[i],
            q = v.projectAt(p.x, p.z, level + 0.055);
          if (!inside(v, q, 150)) {
            prev = undefined;
            continue;
          }
          if (!prev) a.moveTo(q.x, q.y);
          else {
            const x = (q.x + prev.x) * 0.5,
              y = (q.y + prev.y) * 0.5;
            a.quadraticCurveTo(prev.x, prev.y, x, y);
            mileage += Math.hypot(q.x - prev.x, q.y - prev.y);
          }
          prev = q;
          if (
            mileage > (major ? 290 : 345) &&
            inside(v, q, -58) &&
            q.y > 91 &&
            q.y < v.h - 148 &&
            !labels.some(
              (l) => Math.abs(l.x - q.x) < (major ? 220 : 245) && Math.abs(l.y - q.y) < (major ? 100 : 118),
            )
          ) {
            labels.push({ level, ...q });
            mileage = 0;
          }
        }
        if (prev) a.lineTo(prev.x, prev.y);
      }
      a.strokeStyle = major ? '#1b241fcc' : '#1a251c9c';
      a.lineWidth = major ? 3 : 2;
      a.stroke();
      a.strokeStyle = major ? '#ffde91bf' : '#f3e2b376';
      a.lineWidth = major ? 1.28 : 0.88;
      a.stroke();
    }
    a.font = '700 15px Marche';
    a.textBaseline = 'middle';
    a.textAlign = 'center';
    for (const q of labels) {
      const label = (q.level > 0 ? '+' : '') + q.level + 'm';
      const x = Math.round(q.x),
        y = Math.round(q.y);
      a.lineWidth = 3.4;
      a.strokeStyle = '#192424e7';
      a.strokeText(label, x, y);
      a.fillStyle = '#ffeab4';
      a.fillText(label, x, y);
    }
  }
  // Keep the two outer flanks tied to the front rank. A wide company
  // should have the same reach at its edges as it has in the centre.
  private sector(a: CanvasRenderingContext2D, v: Table, g: Pick<Session, 'c' | 'b' | 'selected' | 'fighting'>, s: Squad, active: boolean) {
    const arm = g.c.companies[s.id].arm,
      horse = mounted(arm),
      gun = battery(arm);
    const { angle, files } = s.order;
    const step = formationPitch(s.order);
    const front = gun ? s.men.filter((m) => m.ranged && m.hp > 0).length : s.men.length;
    const half = horse ? 0 : Math.min(44, ((Math.max(1, Math.min(files, front)) - 1) * SPACING * step) / 2);
    const depth =
      horse || gun || s.position ? 0 : Math.min(10, ((Math.ceil(front / files) - 1) * LINE_GAP * step) / 2);
    const left = Math.cos(angle),
      down = Math.sin(angle);
    const halfAngle = halfSector(arm);
    let reach = s.reach;
    if (g.fighting && !horse) {
      let sum = 0,
        n = 0;
      for (const man of s.men)
        if (man.ranged && man.hp > 0 && man.reach > 0) {
          sum += man.reach;
          n++;
        }
      if (n) reach = sum / n;
    }
    if (reach <= 0) return;
    const location = (side: number, d: number) =>
      v.screen(s.at.x + side * left + (depth + d) * down, s.at.z + side * down - (depth + d) * left, 0.15);
    const arc = new Path2D(),
      zone = new Path2D();
    const l = location(-half, 0);
    zone.moveTo(l.x, l.y);
    const at = (f: number, r: number = reach) => {
      const t = horse ? f * Math.PI : f * halfAngle;
      return location(half * clamp(f * 4, -1, 1) + Math.sin(t) * r, Math.cos(t) * r);
    };
    const side = (sign: number, reverse: boolean) => {
      const pieces = Math.ceil(reach / 4);
      for (let i = reverse ? 1 : 0; i <= pieces; i++) {
        const p = at(sign, reach * (reverse ? 1 - i / pieces : i / pieces));
        zone.lineTo(p.x, p.y);
      }
    };
    if (!horse) side(-1, false);
    const segments = horse ? 72 : 48;
    for (let i = 0; i <= segments; i++) {
      const p = at((i * 2) / segments - 1);
      if (i) arc.lineTo(p.x, p.y);
      else arc.moveTo(p.x, p.y);
      if (!i && horse) zone.moveTo(p.x, p.y);
      else zone.lineTo(p.x, p.y);
    }
    if (!horse) side(1, true);
    zone.closePath();
    const tint = active ? selected : gun ? '#b3e5fc' : '#79ccfa';
    a.fillStyle = active ? (g.selected.length < 4 ? '#ffc24531' : '#ffc33e0d') : '#58aeed06';
    a.fill(zone);
    if (!horse) {
      a.lineWidth = active ? 4.25 : 1.7;
      a.strokeStyle = active ? '#212320cf' : '#152a3e56';
      a.stroke(zone);
      a.lineWidth = active ? 2.1 : 1;
      a.strokeStyle = tint + (active ? 'ed' : '86');
      a.stroke(zone);
    }
    a.lineWidth = active ? 4 : 2.1;
    a.strokeStyle = active ? '#192529db' : '#122a3993';
    a.stroke(arc);
    if (horse || s.fireMode === 'hold') a.setLineDash([6, 4]);
    a.strokeStyle = tint + (active ? 'ff' : 'b5');
    a.lineWidth = active ? 2.4 : 1.22;
    a.stroke(arc);
    a.setLineDash([]);
    if (active && g.selected.length <= 3) {
      let tag = at(0),
        distance = reach;
      if (!horse) {
        const middle = new Path2D();
        for (let i = 0; i <= 32; i++) {
          const p = at(i / 16 - 1, reach * 0.5);
          if (i) middle.lineTo(p.x, p.y);
          else middle.moveTo(p.x, p.y);
        }
        a.setLineDash([7, 5]);
        a.lineWidth = 2.8;
        a.strokeStyle = '#241d11b0';
        a.stroke(middle);
        a.lineWidth = 1.3;
        a.strokeStyle = '#ffe8a4';
        a.stroke(middle);
        a.setLineDash([]);
      }
      if (!inside(v, tag, -30) || tag.y < 105 || tag.y > v.h - 150) {
        const here = at(0, reach * 0.5);
        if (horse || !inside(v, here, -30) || here.y < 90 || here.y > v.h - 160) return;
        tag = here;
        distance = reach * 0.5;
      }
      const words =
        (s.fireMode === 'hold' ? 'Hold · ' : '') +
        (distance === reach
          ? Math.round(distance) + 'm'
          : Math.round(distance) + ' / ' + Math.round(reach) + 'm');
      a.font = '700 15px Marche';
      a.textAlign = 'center';
      a.textBaseline = 'middle';
      const w = a.measureText(words).width + 14;
      a.fillStyle = '#142430f0';
      a.fillRect(tag.x - w / 2, tag.y - 11, w, 22);
      a.fillStyle = tint;
      a.fillText(words, tag.x, tag.y);
    }
  }
  selection(a: CanvasRenderingContext2D, v: Table, g: Pick<Session, 'c' | 'b' | 'selected' | 'fighting'>) {
    if (!g.selected.length) return;
    a.save();
    a.setLineDash([]);
    for (const id of g.selected) {
      const squad = g.b.squads[id];
      if (!squad || squad.routing || !g.b.onField(id) || !squad.men.some(m => m.hp > 0 && !m.fled)) continue;
      this.sector(a, v, g, squad, true);
    }
    a.restore();
  }
  draw(a: CanvasRenderingContext2D, v: Table, g: Session) {
    const b = g.b;
    a.save();
    a.setLineDash([]);
    this.chart(v, b.map, a.getTransform().a);
    a.fillStyle = '#0b1d2b30';
    a.fillRect(0, 0, v.w, v.h);
    a.drawImage(this.paper, 0, 0, v.w, v.h);
    // A ground tick for every live figure. Collect one path per colour so
    // large formations don't stamp thousands of translucent discs.
    const radius = clamp((v.w / v.width) * 0.32, 1.25, 7);
    const armies = new Map([friendly, ally, hostile, dead, selected].map((c) => [c, new Path2D()]));
    const place = (p: Point, c: string, lift = 0) => {
      const q = v.screen(p.x, p.z, lift + 0.09);
      if (!inside(v, q, 10)) return;
      const path = armies.get(c)!;
      path.moveTo(q.x - radius, q.y);
      path.lineTo(q.x + radius, q.y);
    };
    for (const s of [...b.squads].sort(
      (l, r) => Number(g.selected.includes(l.id)) - Number(g.selected.includes(r.id)),
    )) {
      if (!s.men.length) continue;
      const active = g.selected.includes(s.id);
      const hue = active ? selected : friendly;
      for (const p of s.men) if (p.hp > 0) place(p, hue, p.lift);
      if (s.routing) continue;

      if (!mounted(b.c.companies[s.id].arm) || active) this.sector(a, v, g, s, active);
      const target = s.marked ?? s.groundTarget;
      if (target) {
        const from = v.screen(s.at.x, s.at.z, 0.4),
          to = v.screen(target.x, target.z, 0.7);
        const face = Math.atan2(to.y - from.y, to.x - from.x);
        a.beginPath();
        a.moveTo(from.x, from.y);
        a.lineTo(to.x, to.y);
        a.strokeStyle = '#3a161d';
        a.lineWidth = 4;
        a.stroke();
        a.strokeStyle = '#ff8a60';
        a.lineWidth = 2;
        a.stroke();
        a.beginPath();
        a.moveTo(to.x, to.y);
        for (const sign of [-1, 1])
          a.lineTo(to.x - 14 * Math.cos(face + sign * 0.44), to.y - 14 * Math.sin(face + sign * 0.44));
        a.fillStyle = '#ff8a60';
        a.fill();
      }
    }
    for (const p of b.allies) if (p.hp > 0) place(p, ally, p.lift);
    for (const m of b.mobs) if (m.health > 0) place(m, m.troop ? hostile : dead, m.lift);
    a.lineCap = 'round';
    for (const [color, path] of armies) {
      a.lineWidth = 2 + radius * 0.4;
      a.strokeStyle = '#15202ba3';
      a.stroke(path);
      a.lineWidth = 1 + radius * 0.29;
      a.strokeStyle = color;
      a.stroke(path);
    }
    a.font = '700 15px Marche';
    a.textAlign = 'center';
    a.textBaseline = 'middle';
    const intervals = 'Contours ' + this.spacing + 'm';
    const arcs =
      g.selected.length === 1 && mounted(g.c.companies[g.squad.id].arm) ? 'Pursuit radius' : 'Firing arcs';
    let legend = intervals + '   ·   ' + arcs;
    const cursor = g.pointer;
    if (cursor && v.w > 880) {
      const actual = b.surface.level(cursor.x, cursor.z);
      const here = g.squad.at;
      const diff = actual - b.surface.level(here.x, here.z);
      legend =
        'Height  ' +
        (Math.abs(actual) < 0.05 ? '0.0' : actual.toFixed(1)) +
        'm' +
        (g.selected.length === 1 && Math.abs(diff) >= 0.05
          ? '   ' + (diff > 0 ? '▲ +' : '▼ ') + diff.toFixed(1) + 'm'
          : '') +
        '    ·    ' +
        intervals +
        '    ·    ' +
        arcs;
    }
    const width = a.measureText(legend).width + 24;
    const y = g.fighting ? 51 : 23;
    a.fillStyle = '#152333ed';
    a.fillRect((v.w - width) / 2, y, width, 23);
    a.fillStyle = '#ffdf97';
    a.fillText(legend, v.w / 2, y + 11);
    a.restore();
  }
}
