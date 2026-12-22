import { fieldNames } from './place-labels';
import { hearing, halfAngle, sight } from './night-watch';
import { defenders, foot, strongpoint, wall } from './street-fighting';
import { gunName, gunArm, crewDuration } from './gun-park';
import { burstScale } from './battery-orders';
import { torchTarget } from './building-fire';
import { dist2 } from './world';
import { coverage } from './care';
import { colourTiming, fieldRole } from './colour-party';
import { FieldReview } from './field-review';
import { impactRadius } from './units';
import { radius as rotRadius, severeRot, thawRadius } from './pyres';
import { towerRange, standing, stations } from './baggage';
import { lineLimit, deploymentEdge } from './deployment';
import { positions, isPost, isPosition, postTitle } from './defences';
import { medicalTent } from './camp';
import { scoutNotes } from './staff-duty';
import { studied, torchKit } from './studies';
import { echoName, originName } from './blight';
import { mounted } from './units';
import { offLimits } from './deployment';
import { troopName } from './columns';
import type { EnemyLine } from './enemy-drill';

import { RADIUS, patrolRadius } from './objectives';
import { depotName, seizureRadius, seizureTime } from './rival-camp';
import { Session, el } from './state';
import { Table } from './view';
import { clamp, Formation, Point, road, slot } from './world';
import { barrier, corners, endpoint, pointAt, fortOutline, snapPost } from './engineering';
import { strains } from './battle';
import { country } from './geography';
import { seaChart } from './shore-art';
import { arena, chartFor, signalHills, heightsRadius, brook, bankWidth, bridgeKind, decks, fork, river, bridgeWidth } from './world';
import { jobs, repairPrice, salvage, closestBuilding, fortifications } from './regiment';
import { commandRadius, standards } from './quartermaster';
import { ranks } from './world';

type XY = { x: number; y: number };
const badgeOffsets = Array.from({ length: 11 * 11 }, (_, i) => [(i % 11) - 5, Math.floor(i / 11) - 5]).sort(
  ([x, y], [u, v]) => x * x * 2 + y * y - u * u * 2 - v * v,
);
export class Field {
  private review = new FieldReview();
  private overlay = (el('overlay') as HTMLCanvasElement).getContext('2d')!;
  private map = (el('map') as HTMLCanvasElement).getContext('2d')!;
  private parchment = document.createElement('canvas');
  private last = -1;
  private convoy = false;
  constructor(private view: Table) {
    this.resize();
  }
  resize() {
    const { w, h } = this.view;
    const px = Math.min(2, window.devicePixelRatio || 1);
    this.overlay.canvas.width = w * px;
    this.overlay.canvas.height = h * px;
    this.overlay.setTransform(px, 0, 0, px, 0, 0);
  }
  private drawMap(g: Session) {
    const ctx = this.map;
    const { b } = g;
    const atlas = chartFor(b.map),
      limits = arena(b.map),
      land = country(b.map);
    const line = b.convoyZ,
      range = limits.right + 4,
      front = land ? limits.front - 30 : -69;
    if (this.last !== b.map || this.convoy !== b.hasCamp) {
      this.convoy = b.hasCamp;
      this.last = b.map;
      this.parchment.width = this.parchment.height = 420;
      const a = this.parchment.getContext('2d')!;
      a.fillStyle = '#29343c';
      a.fillRect(0, 0, 420, 420);
      a.translate(atlas.cx, atlas.cz);
      a.scale(atlas.scale, atlas.scale);
      a.fillStyle =
        !land || land.season === 'winter' ? '#49514a' : land.season==='desert' ? '#946d46' :
        land.district?.urban ? '#65554b' : land.district?.marsh ? '#385c4c' : land.season === 'summer' ? '#4b653f' : '#726543';
      a.fillRect(-range, front, range * 2, line - front);
      a.fillStyle = '#4c443b';
      a.fillRect(-range, line, 2 * range, 27);
      a.strokeStyle = '#c0a58044';
      a.lineWidth = 0.25;
      for (let i = -range; i <= range; i += land ? 20 : 10) {
        a.beginPath();
        a.moveTo(i, front);
        a.lineTo(i, line + 20);
        a.moveTo(-range, i);
        a.lineTo(range, i);
        a.stroke();
      }
      const routes=land?.district;
      if(routes) {
        for(const water of [true,false]){
          a.strokeStyle=water?'#78afd1':routes.urban?'#b5a392':'#a58f70';
          a.lineWidth=water?3.15:routes.city?2.16:1.8;
          a.beginPath();
          for (const trace of water?routes.streams:routes.lanes){
            a.moveTo(...trace[0]);
            for(let i=1;i<trace.length;i++)a.lineTo(...trace[i]);
          }
          a.stroke();
        }
        const span=routes.study?.aqueduct;
        if(span){
          const [x,z,w,n]=span;
          a.fillStyle='#d5a57c';
          a.fillRect(x,z-.85,w*n,1.7);
        }
      }
      a.strokeStyle = '#9d8868';
      a.lineWidth = 2;
      a.beginPath();
      for (let z = front; z <= line + 20; z++) a.lineTo(road(z, b.map), z);
      a.stroke();
      a.lineWidth = 1.38;
      for (const side of [-1, 1]) {
        a.beginPath();
        for (let z = front; z <= 9; z++) a.lineTo(fork(z, b.map, side), z);
        a.stroke();
      }
      if (b.ice) {
        a.fillStyle = '#84c3d9';
        for (const l of b.ice.sheets) {
          a.beginPath();
          a.ellipse(l.x, l.z, l.w, l.d, 0, 0, 2 * Math.PI);
          a.fill();
        }
      }
      if (river(b.map)) {
        a.strokeStyle = '#6e9aad';
        const bank = bankWidth[b.map];
        a.lineWidth = bank*2;
        a.beginPath();
        for (let x = -range; x <= range; x++) a.lineTo(x, brook(x, b.map));
        a.stroke();
        a.fillStyle = '#b89c77';
        for (const x of decks[b.map])
          a.fillRect(x - bridgeWidth(x) / 2, brook(x, b.map) - bank - 1.4, bridgeWidth(x), bank*2 + 2.8);
      }
      if (land?.coast) seaChart(a, land.coast, false);
      if (land)
        for (const f of land.features) {
          if (f.kind === 'pyramid') {
            a.fillStyle = '#ffe5a0';
            a.fillRect(f.x - f.w, f.z - f.d, f.w * 2, f.d * 2);
            a.fillStyle = '#865035';
            a.beginPath();
            a.moveTo(f.x - f.w, f.z - f.d);
            a.lineTo(f.x + f.w, f.z - f.d);
            a.lineTo(f.x + f.w, f.z + f.d);
            a.lineTo(f.x, f.z);
            a.fill();
          } else if (f.kind === 'fort') {
            a.fillStyle = '#e3d6b9';
            a.fillRect(f.x - f.w, f.z - f.d, f.w * 2, f.d * 2);
            a.fillStyle = '#524645';
            a.fillRect(f.x - f.w + 2, f.z - f.d + 2, 2 * f.w - 4, 2 * f.d - 4);
            a.fillStyle = '#fff0c9';
            for (const i of [-1, 1])
              for (const j of [-1, 1]) a.fillRect(f.x + i * (f.w - 1) - 2, f.z + j * (f.d - 1) - 2, 4, 4);
          } else {
            a.fillStyle =
              f.kind === 'grove'
                ? '#233f2a'
                : f.kind === 'quarry'
                  ? '#33343b'
                  : f.kind === 'wall'
                    ? '#fff1c8'
                    : f.kind === 'ruin'
                      ? '#73433b'
                      : '#c99670';
            a.fillRect(f.x - f.w, f.z - f.d, f.w * 2, f.d * 2);
          }
        }
      a.strokeStyle = '#ad9978';
      a.lineWidth = 0.7;
      for (const t of signalHills[b.map]) {
        for (let j = 0; j < 2; j++) {
          a.beginPath();
          a.arc(t.x, t.z, heightsRadius - j * 2.3, 0, Math.PI * 2);
          a.stroke();
        }
      }
      a.lineWidth = 0.6;
      if (b.hasCamp) {
        a.strokeStyle = '#f8cb81';
        a.beginPath();
        a.moveTo(-30, line);
        a.lineTo(30, line);
        a.stroke();
        const ward = medicalTent(b.map);
        a.fillStyle = '#ffefe2';
        a.fillRect(ward.x - 3, ward.z - 3, 6, 6);
        a.fillStyle = '#c53222';
        a.fillRect(ward.x - 1, ward.z - 2.5, 2, 5);
        a.fillRect(ward.x - 2.5, ward.z - 1, 5, 2);
      }
      if (b.map === 2) {
        a.fillStyle = '#2b5164';
        a.fillRect(-42, 23, 39, 12);
        a.fillRect(3, 23, 39, 12);
      }
    }
    ctx.drawImage(this.parchment, 0, 0);
    ctx.save();
    ctx.translate(atlas.cx, atlas.cz);
    ctx.scale(atlas.scale, atlas.scale);
    for(const f of b.ruins){
      ctx.fillStyle='#55483b';
      ctx.fillRect(f.x-f.w,f.z-f.d,f.w*2,f.d*2);
    }
    if (b.pyres.woods.flames.length){
      ctx.fillStyle='#f47a31';
      for(const t of b.pyres.woods.flames)ctx.fillRect(t.x-1.8,t.z-1.8,3.6,3.6);
    }
    for(const t of b.pyres.buildings.burning.keys()){
      ctx.fillStyle='#ff6826';
      ctx.fillRect(t.x-2,t.z-2,4,4);
    }
    for(const f of b.engineering.banks){
      ctx.fillStyle=f.height?'#b65329':'#6e9aad';
      ctx.fillRect(f.x-f.w,f.z-f.d,f.w*2,f.d*2);
      ctx.strokeStyle='#fbba63';ctx.lineWidth=1.1;
      ctx.beginPath();ctx.moveTo(f.x-2,f.z-2);ctx.lineTo(f.x+2,f.z+2);
      ctx.moveTo(f.x-2,f.z+2);ctx.lineTo(f.x+2,f.z-2);ctx.stroke();
    }
    if (land) {
      ctx.fillStyle = '#ac342e88';
      if(b.orders?.approaches.front!==false) ctx.fillRect(-range, front, range * 2, lineLimit(b.map, true) - front);
      for(const q of b.orders?.approaches.sides??[])ctx.fillRect(q.x,q.z-16,-17*q.side,32);
      if (!g.fighting) {
        ctx.fillStyle = '#648df15c';
        ctx.beginPath();
        ctx.moveTo(-range, limits.rear);
        for (const [x,z] of deploymentEdge(b.map,range)) ctx.lineTo(x,z);
        ctx.lineTo(range,limits.rear);
        ctx.fill();
      }
    }
    if (b.ice) {
      ctx.fillStyle = '#0e2c44';
      for (const p of b.ice.cuts) {
        ctx.beginPath();
        ctx.arc(p.x, p.z, p.radius, 0, Math.PI * 2);
        ctx.fill();
      }
    }
    if (b.rivalCamp) {
      const { x, z } = b.rivalCamp.site.flag;
      ctx.fillStyle = '#fff0bc';
      ctx.fillRect(x - 6, z - 6, 12, 12);
      ctx.fillStyle = b.rivalCamp.ruined ? '#4a3936' : b.rivalCamp.overrun ? '#214889' : '#a32818';
      ctx.fillRect(x - 4, z - 4, 8, 8);
    }
    for (const site of b.base) {
      if (site.id === 'ward' && site.life) continue;
      ctx.fillStyle = !site.life ? '#602b21' : b.time - site.last < 3 ? '#ffb539' : '#9dbfbc';
      if (site.walls)
        for (const wall of site.walls)
          ctx.fillRect(
            wall.x - wall.w,
            wall.z - wall.depth,
            Math.max(1.7, wall.w * 2),
            Math.max(1.7, wall.depth * 2),
          );
      else ctx.fillRect(site.x - site.w, site.z - 1.4, site.w * 2, 3);
    }
    for (const w of b.wings) {
      ctx.fillStyle = '#4ff1cd';
      for (const p of w.men) ctx.fillRect(p.x - 0.71, p.z - 0.72, 1.44, 1.44);
    }
    for (const s of b.squads) {
      ctx.fillStyle = g.selected.includes(s.id) ? '#ffda70' : '#a4d7ff';
      for (const p of s.men) ctx.fillRect(p.x - 0.59, p.z - 0.59, 1.18, 1.18);
    }
    const post = b.hospital?.marker(b);
    if (post) {
      ctx.save();
      ctx.strokeStyle = '#d8ffd6';
      ctx.lineWidth = 1.2;
      ctx.beginPath();
      ctx.arc(post.x, post.z, coverage, 0, 2 * Math.PI);
      ctx.stroke();
      ctx.fillStyle = '#fff1d9';
      ctx.fillRect(post.x - 3, post.z - 3, 6, 6);
      ctx.fillStyle = '#ad2925';
      ctx.fillRect(post.x - 1, post.z - 2.5, 2, 5);
      ctx.fillRect(post.x - 2.5, post.z - 1, 5, 2);
      ctx.restore();
    }
    ctx.fillStyle = '#fff5ce';
    for (const w of b.c.works)
      if (w.life > 0) {
        ctx.beginPath();
        if (w.kind === 'redoubt') {
          for (const [x, z] of fortOutline(w)) {
            const q = pointAt(w, x, z);
            ctx.lineTo(q.x, q.z);
          }
          ctx.strokeStyle = '#f0d8a7';
          ctx.lineWidth = 1.14;
          ctx.stroke();
        } else if (w.kind === 'gate' && (b.gates.get(w)?.lift ?? 0) >= 0.73) {
          for (const side of [-1, 1]) {
            const p = pointAt(w, side * 2.93);
            ctx.fillRect(p.x - 0.86, p.z - 0.86, 1.72, 1.72);
          }
        } else {
          for (const p of corners(w)) ctx.lineTo(p.x, p.z);
          ctx.fill();
        }
      }
    if (b.orders) {
      const site = b.blight?.signal;
      if (site) {
        ctx.strokeStyle = '#fc84ff';
        ctx.lineWidth = 2.6;
        ctx.beginPath();
        ctx.arc(site.x, site.z, 10, 0, 2 * Math.PI);
        ctx.stroke();
      }
      const aid = b.command?.request;
      if (aid) {
        ctx.strokeStyle = '#55ffdc';
        ctx.beginPath();
        ctx.arc(aid.x, aid.z, 14, 0, 2 * Math.PI);
        ctx.lineWidth = 2.7;
        ctx.stroke();
      }
      const march = b.orders.march;
      if (march) {
        const p = march.indicator;
        ctx.save();
        if (march.confirmed) {
          ctx.setLineDash([5, 4]);
          ctx.lineWidth = 1.5;
          ctx.strokeStyle = '#ffdf8d';
          ctx.beginPath();
          ctx.moveTo(march.route.first.x, march.route.first.z);
          ctx.lineTo(march.second.x, march.second.z);
          ctx.stroke();
        }
        if (p) {
          ctx.translate(p.x, p.z);
          ctx.rotate(Math.PI / 4);
          ctx.fillStyle = march.confirmed ? '#ff8761' : '#66ecff';
          ctx.fillRect(-5, -5, 10, 10);
          ctx.strokeStyle = '#182538';
          ctx.lineWidth = 1.6;
          ctx.setLineDash([]);
          ctx.strokeRect(-5, -5, 10, 10);
        }
        ctx.restore();
      }
      if (b.orders.actionPlan?.fleet) for (const boat of b.orders.actionPlan.fleet.boats) {
        if(!boat.hull || boat.passed || Math.abs(boat.x)>range)continue;
        ctx.save();
        ctx.translate(boat.x,boat.z);
        ctx.rotate(-boat.yaw);
        ctx.fillStyle=boat.enemy?'#ef5d4a':'#a4eaff';
        ctx.fillRect(-6,-2.4,12,4.8);
        ctx.strokeStyle='#1a2030';
        ctx.lineWidth=1.6;
        ctx.strokeRect(-6,-2.4,12,4.8);
        ctx.restore();
      }
      const intercept = b.orders.step?.action === 'intercept';
      const [lead, exit] = b.orders.marks;
      if (intercept && lead && exit) {
        ctx.save();
        ctx.setLineDash([5, 4]);
        ctx.strokeStyle = '#fece72';
        ctx.lineWidth = 1.7;
        ctx.beginPath();
        ctx.moveTo(lead.x, lead.z);
        for (const p of b.orders.parties[0]?.remainingPath ?? []) ctx.lineTo(p.x, p.z);
        ctx.lineTo(exit.x, exit.z);
        ctx.stroke();
        ctx.restore();
      }
      for (const m of b.orders.marks) {
        ctx.beginPath();
        ctx.arc(m.x, m.z, m.radius, 0, Math.PI * 2);
        ctx.lineWidth = 2.2;
        ctx.strokeStyle = m.goal
          ? '#95fff5'
          : m.enemyHeld
            ? '#ff374a'
            : m.contested
              ? '#ff6a33'
              : m.guard >= 0
                ? '#72ffb5'
                : '#ffca37';
        if (m.enemyHeld) {
          ctx.fillStyle = '#af263fbf';
          ctx.fill();
        }
        ctx.stroke();
      }
      if (b.duty) {
        ctx.fillStyle = '#f6be59';
        for (const p of b.duty.drops) {
          ctx.fillStyle = p.colours ? '#fff2a2' : '#dc9744';
          const d = p.colours ? 2.35 : 1.25;
          ctx.fillRect(p.x - d, p.z - d, d * 2, d * 2);
        }
        ctx.fillStyle = '#bcffb4';
        for (const { ride: p } of b.duty.carts) ctx.fillRect(p.x - 1.8, p.z - 1.8, 3.6, 3.6);
      }
      ctx.fillStyle = intercept ? '#ff7660' : '#69f7e2';
      for (const p of b.orders.traffic)
        if (p.present) ctx.fillRect(p.x - 1.5, p.z - 1.5, 3, 3);
    }
    if (b.sortie.marked) {
      const pt = b.sortie.target;
      ctx.beginPath();
      ctx.arc(pt.x, pt.z, b.objectiveSite.kind === 'screen' ? patrolRadius : RADIUS, 0, Math.PI * 2);
      ctx.lineWidth = 0.64;
      ctx.strokeStyle = '#ffda6d';
      ctx.stroke();
    }
    ctx.fillStyle = '#ff6250';
    if (b.breachSite) {
      const p = b.breachSite;
      ctx.beginPath();
      ctx.arc(p.x, p.z, 4.6, 0, Math.PI * 2);
      ctx.strokeStyle = '#ef7654';
      ctx.lineWidth = 0.95;
      ctx.stroke();
    }
    for (const m of b.mobs) {
      if (m.troop?.role === 'crew' && !m.troop.unit.retreat) {
        ctx.fillStyle = '#551c21';
        ctx.fillRect(m.x - 3, m.z - 3, 6, 6);
        ctx.fillStyle = '#ffbf45';
        ctx.fillRect(m.x - 2, m.z - 2, 4, 4);
        ctx.fillStyle = '#ff6250';
      } else ctx.fillRect(m.x - 0.61, m.z - 0.61, 1.22, 1.22);
    }
    if (!b.orders?.march && (!g.fighting || b.pending || b.countdown)) {
      const f = b.plan.fronts[b.countdown ? b.wave : Math.max(0, b.wave - 1)];
      const x = (f - 1) * 23;
      ctx.beginPath();
      ctx.moveTo(x, limits.front + 16);
      ctx.lineTo(x - 3, limits.front + 8);
      ctx.lineTo(x + 3, limits.front + 8);
      ctx.fill();
    }
    const { w, h } = this.view;
    ctx.beginPath();
    for (const [x, y] of [
      [0, 15],
      [w, 15],
      [w, h - 38],
      [0, h - 38],
    ]) {
      const p = this.view.pick(x, y);
      ctx.lineTo(p.x, p.z);
    }
    ctx.closePath();
    ctx.lineWidth = 0.61;
    ctx.strokeStyle = '#fff9d2c9';
    ctx.stroke();
    ctx.restore();
  }
  private stroke(points: XY[], color: string, width: number, dash: number[] = [], fill?: string) {
    const a = this.overlay;
    a.beginPath();
    for (const p of points) a.lineTo(p.x, p.y);
    if (fill) {
      a.closePath();
      a.fillStyle = fill;
      a.fill();
    }
    a.lineWidth = width;
    a.strokeStyle = color;
    a.setLineDash(dash);
    a.stroke();
  }
  private zones(g: Session) {
    const { map } = g.b,
      { front, left, right, rear } = arena(map);
    const red = lineLimit(map, true);
    const band = (path: number[][], line: string, fill: string) => {
      const poly: XY[] = [];
      for (let i = 0; i < path.length; i++) {
        const [x, z] = path[i],
          [tx, tz] = path[(i + 1) % path.length];
        const n = Math.ceil(Math.hypot(tx - x, tz - z) / 3);
        for (let t = 0; t < n; t++)
          poly.push(this.view.screen(x + ((tx - x) * t) / n, z + ((tz - z) * t) / n, 0.14));
      }
      this.stroke(poly, '#101b278b', 3, [], fill);
      this.stroke([...poly, poly[0]], line, 1.8, [8, 4]);
    };
    const entries=g.b.orders?.approaches;
    for(const q of entries?.sides??[]){
      const x=q.x-17*q.side, near=Math.min(rear,q.z+16),far=Math.max(front,q.z-16);
      band([[q.x,far],[q.x,near],[x,near],[x,far]],'#ff9282','#b32a1e28');
      if(!g.fighting)this.caption(this.view.screen(x,q.z,.45),q.label,'#ffb29f');
    }
    if(entries?.front!==false)band(
      [
        [left, front],
        [right, front],
        [right, red],
        [left, red],
      ],
      '#ff9282',
      '#b32a1e28',
    );
    if (!g.fighting)
      band(
        [
          [left, rear],
          ...deploymentEdge(map),
          [right, rear],
        ],
        '#86d7ff',
        g.tactical ? '#467cdb26' : '#467cdb17',
      );
    if (!g.fighting) {
      const x = clamp(this.view.pick(this.view.w / 2, this.view.h / 2).x, left + 9, right - 9);
      const blue = lineLimit(map, false, x);
      this.caption(this.view.screen(x, blue - 1.2, 0.45), 'French deployment', '#bde4ff');
      if(entries?.front!==false)this.caption(this.view.screen(x, red - 1.2, 0.45), 'Enemy arrival', '#ffb29f');
    }
  }
  private circle(p: Point, radius: number, color: string, dash: number[] = []) {
    const r: XY[] = [];
    for (let i = 0; i <= 64; i++) {
      const angle = (Math.PI * i) / 32;
      r.push(this.view.screen(p.x + Math.sin(angle) * radius, p.z + Math.cos(angle) * radius, 0.08));
    }
    this.stroke(r, color, 1.5, dash);
  }
  private ghost(f: Formation, n: number, col: string) {
    const a = this.overlay;
    a.fillStyle = col;
    for (let i = 0; i < n; i++) {
      const q = slot(f, i, n);
      const p = this.view.screen(q.x, q.z, 0.04);
      a.beginPath();
      a.arc(p.x, p.y, clamp((this.view.w / this.view.width) * 0.19, 2, 7), 0, 6.3);
      a.fill();
    }
  }
  // Pin the order to its formation centre, independent of the path a single
  // soldier happens to take. Future legs use their own facing and pace.
  private destination(f: Formation, n: number, col: string, text: string) {
    const centre = this.view.screen(f.x, f.z, 0.28);
    const left = slot(f, 0, n);
    const right = slot(f, Math.min(n, f.files) - 1, n);
    const front = { x: (left.x + right.x) / 2, z: (left.z + right.z) / 2 };
    const a = this.view.screen(front.x, front.z, 0.3);
    const ahead = this.view.screen(front.x + Math.sin(f.angle), front.z - Math.cos(f.angle), 0.3);
    const angle = Math.atan2(ahead.y - a.y, ahead.x - a.x);
    const wing = (d: number, side: number) => ({
      x: a.x + Math.cos(angle) * d - Math.sin(angle) * side,
      y: a.y + Math.sin(angle) * d + Math.cos(angle) * side,
    });
    const edge = [this.view.screen(left.x, left.z, 0.3), this.view.screen(right.x, right.z, 0.3)];
    this.stroke(edge, '#121a29', 4);
    this.stroke(edge, col, 2);
    this.stroke([wing(2, -6), wing(14, 0), wing(2, 6)], '#101b25', 1.6, [], col);
    this.caption({ x: centre.x, y: centre.y + (Math.sin(angle) > 0 ? -22 : 22) }, text, col);
  }
  private drawSupport(g: Session) {
    const s = g.squad;
    if (!s.men.length) return;
    const a = this.overlay;
    const { w, h } = this.view;
    const centre = this.view.screen(s.at.x, s.at.z, 0.15);
    this.circle(s.at, commandRadius, '#153348bd', [7, 4]);
    this.circle(s.at, commandRadius, '#fff0acde', [3, 8]);
    const labels: { x: number; y: number; half: number }[] = [];
    const staff = s.men.filter((p) => fieldRole(p) === 'officer' || fieldRole(p) === 'sergeant');
    const sources = [...s.sources, ...staff];
    for (const squad of g.b.squads) {
      if (!g.prefs.badges || !squad.men.length) continue;
      const marker = this.view.screen(squad.at.x, squad.at.z, 4.95);
      labels.push({ x: marker.x, y: marker.y, half: 18 });
    }
    const small = w < 780 || h < 540;
    a.font = '600 ' + (small ? 11 : 14) + 'px Marche';
    a.textAlign = 'center';
    for (const p of sources) {
      if (p.hp <= 0) continue;
      const { company } = p.man;
      const role = fieldRole(p);
      const musician = role === 'drummer' || role === 'fifer';
      const tint = musician ? '#a1ecdc' : role === 'bearer' ? '#ffda7d' : '#c7deff';
      const caption = role === 'bearer' ? standards[g.c.companies[company].standard].name : jobs[role];
      const label = ranks[company] + ' · ' + caption;
      const at = this.view.screen(p.x, p.z, 1.55 + (p.lift ?? 0));
      if (at.x < 0 || at.x > w || at.y < 40 || at.y > h - 60) continue;
      const half = Math.ceil(a.measureText(label).width * 0.5) + 7;
      const x = clamp(at.x, half + 2, w - half - 2);
      let y = at.y - (role === 'bearer' ? 58 : 32);
      const hits = () => labels.some((i) => Math.abs(x - i.x) < i.half + half + 3 && Math.abs(y - i.y) < 23);
      while (hits() && y > 70) y -= 23;
      if (y < 70) {
        y = at.y + 28;
        while (hits()) y += 23;
      }
      labels.push({ x, y, half });
      if (s.id !== company) {
        this.stroke([centre, at], '#0e263698', 3.6);
        this.stroke([centre, at], tint, 1.8, [4, 3]);
      }
      this.stroke([at, { x, y }], tint, 1.35);
      a.fillStyle = tint;
      a.beginPath();
      a.arc(at.x, at.y, 3.5, 0, Math.PI * 2);
      a.fill();
      a.fillStyle = '#122131ef';
      a.fillRect(x - half, y - 10, half * 2, 20);
      a.fillStyle = tint;
      a.fillRect(x - half, y - 10, 2, 20);
      a.fillText(label, x, y + (small ? 4 : 5));
    }
  }
  private enemyFlag(origin: XY) {
    const a = this.overlay,
      x = Math.round(origin.x) - 2,
      y = Math.round(origin.y) + 23;
    a.fillStyle = '#241920';
    a.fillRect(x, y, 4, 23);
    a.fillRect(x + 2, y + 2, 16, 12);
    a.fillRect(x + 15, y + 4, 6, 12);
    a.fillStyle = '#eeb46a';
    a.fillRect(x + 1, y + 1, 2, 21);
    a.fillStyle = '#b62f2d';
    a.fillRect(x + 3, y + 3, 14, 10);
    a.fillRect(x + 16, y + 5, 4, 10);
    a.fillStyle = '#ff8071';
    a.fillRect(x + 3, y + 3, 14, 2);
    a.fillStyle = '#ffe1a2';
    a.fillRect(x + 7, y + 7, 6, 2);
    a.fillRect(x + 9, y + 5, 2, 6);
  }
  // The bright edge is the fighting front. The footprint shows where
  // the files are dressing, so a wheel or a crossing is legible at a glance.
  private enemyFront(line: EnemyLine, focus: boolean) {
    const { at, front, passage } = line;
    const side = passage ? passage.width * 0.5 : line.halfWidth + 0.86;
    const depth = passage ? 8 : line.halfDepth + 0.86;
    const point = (file: number, rank: number) =>
      this.view.screen(at.x + front.z * file + front.x * rank, at.z - front.x * file + front.z * rank, 0.23);
    const head = [point(-side, depth), point(side, depth)];
    if (focus) {
      const edge = [...head, point(side, -depth), point(-side, -depth), head[0]];
      this.stroke(edge, '#31161cd9', 3.5);
      this.stroke(edge, '#ffab78', 1.6, [5, 4], '#dc483315');
    }
    this.stroke(head, '#2b151ede', focus ? 5 : 3);
    this.stroke(head, line.mark || line.party ? '#ffc264' : '#ff6956', focus ? 2.7 : 1.6);
    if (focus || line.halted) {
      const tip = point(0, depth + 2.2);
      this.stroke([point(-1.7, depth), tip, point(1.7, depth)], '#391b21', 1.1, [], '#ffce86');
    }
  }
  private caption(p: XY, text: string, tint = '#f9e5b7', dark = '#101b25ec') {
    const a = this.overlay;
    a.font = '600 14px Marche';
    a.textAlign = 'center';
    const half = Math.ceil(a.measureText(text).width / 2) + 9;
    if (p.x < 0 || p.y < 0 || p.x > this.view.w || p.y > this.view.h) return;
    const x = clamp(p.x, half + 6, this.view.w - half - 6),
      y = clamp(p.y, 21, this.view.h - 21);
    a.fillStyle = dark;
    a.fillRect(x - half, y - 12, half * 2, 24);
    a.fillStyle = tint;
    a.fillText(text, x, y + 5);
  }
  private symbol(
    p: XY,
    kind: 'bridge' | 'ridge' | 'guns' | 'ward' | 'wagon' | 'fort' | 'flag',
    color: string,
  ) {
    const a = this.overlay;
    const x = Math.round(p.x),
      y = Math.round(p.y);
    if (this.view.w / this.view.width < 1.45) {
      a.fillStyle = '#102332';
      a.fillRect(x - 5, y - 5, 10, 10);
      a.fillStyle = color;
      if (kind === 'flag') {
        a.fillRect(x - 3, y - 3, 1, 7);
        a.fillRect(x - 2, y - 3, 5, 4);
      } else if (kind === 'bridge') {
        a.fillRect(x - 3, y - 3, 2, 6);
        a.fillRect(x + 1, y - 3, 2, 6);
      } else if (kind === 'ridge') {
        for (let i = 0; i < 3; i++) a.fillRect(x - i - 1, y - 3 + i * 2, 2 * i + 2, 2);
      } else a.fillRect(x - 3, y - 3, 6, 6);
      return;
    }
    a.fillStyle = '#101f2edd';
    a.fillRect(x - 8, y - 8, 16, 16);
    a.fillStyle = color;
    if (kind === 'flag') {
      a.fillRect(x - 5, y - 5, 2, 11);
      a.fillRect(x - 3, y - 5, 8, 6);
    } else if (kind === 'bridge') {
      a.fillRect(x - 5, y - 5, 2, 10);
      a.fillRect(x + 3, y - 5, 2, 10);
      for (let i = -1; i <= 1; i++) a.fillRect(x - 3, y - 1 + i * 3, 6, 2);
    } else if (kind === 'ridge') {
      for (let i = 0; i < 4; i++) a.fillRect(x - i * 2 - 1, y - 4 + i * 2, 4 * i + 2, 2);
    } else if (kind === 'guns') {
      a.fillRect(x - 5, y - 2, 10, 3);
      a.fillRect(x + 3, y - 4, 3, 6);
      a.fillRect(x - 4, y + 1, 4, 4);
    } else if (kind === 'ward') {
      a.fillRect(x - 5, y - 2, 10, 4);
      a.fillRect(x - 2, y - 5, 4, 10);
    } else if (kind === 'wagon') {
      a.fillRect(x - 5, y - 4, 10, 6);
      for (const i of [-1, 1]) a.fillRect(x - 1 + i * 3, y + 3, 3, 2);
    } else {
      a.fillRect(x - 5, y - 2, 10, 6);
      for (let i = -1; i <= 1; i++) a.fillRect(x - 1 + i * 4, y - 5, 2, 3);
    }
  }
  private construction(g: Session) {
    const p = g.pointer!;
    const at = this.view.screen(p.x, p.z);
    at.y -= 43;
    if (g.tool === 'repair' || g.tool === 'remove') {
      const w = closestBuilding(g.c, p);
      if (!w) return;
      const points = corners(w).map((pt) => this.view.screen(pt.x, pt.z));
      const price = repairPrice(w);
      const text =
        g.tool === 'repair'
          ? price
            ? 'Repair  ·  −' + price + ' crowns'
            : 'Fully repaired'
          : 'Salvage  ·  +' + salvage(g.c, w) + ' crowns';
      const col = g.tool === 'remove' ? '#ff8e78' : '#72eabb';
      this.stroke(points, col, 2, [], col + '55');
      this.caption(at, fortifications[w.kind].name + '   /   ' + text, col);
      return;
    }
    const works = g.construction;
    const post = (pt: Point, color: string) => {
      const foot = this.view.screen(pt.x, pt.z),
        head = { x: foot.x, y: foot.y - 13 };
      this.stroke([foot, head], '#171e21', 5);
      this.stroke([foot, head], color, 2.5);
      this.stroke(
        [
          { x: head.x - 4, y: head.y - 3 },
          { x: head.x + 4, y: head.y - 3 },
          { x: head.x + 4, y: head.y + 3 },
          { x: head.x - 4, y: head.y + 3 },
        ],
        '#171e21',
        1.5,
        [],
        color,
      );
    };
    if (barrier(g.tool) && !works.length) {
      post(g.placing ?? snapPost(g.c.works, p), '#ffda70');
      this.caption(at, g.placing ? 'Next post · 2 m minimum' : 'First post', '#ffda70');
      return;
    }
    const { cost, reason } = g.b.construction(works);
    const col = reason ? '#ed7052' : '#a8ffdc';
    for (const site of works) {
      const pts = corners(site).map((q) => this.view.screen(q.x, q.z));
      this.stroke([...pts, pts[0]], '#182832', 3.2);
      this.stroke(pts, col, 1.8, [], reason ? '#a6263a78' : '#0e584e80');
      if (site.kind === 'gate') {
        for (const side of [-1, 1]) {
          const a = pointAt(site, side * 2.93, -0.68),
            b = pointAt(site, side * 2.93, 0.68);
          this.stroke([this.view.screen(a.x, a.z), this.view.screen(b.x, b.z)], col, 7);
        }
      }
      if (site.kind !== 'redoubt' && isPosition(site.kind)) {
        const edge = [
          [-4.7, 6],
          [-10, 6],
          [-10, -6],
          [10, -6],
          [10, 6],
          [4.7, 6],
        ].map(([u, v]) => {
          const p = pointAt(site, u, v);
          return this.view.screen(p.x, p.z, 0.16);
        });
        this.stroke(edge, col, 4);
        const front = pointAt(site, 0, -9);
        this.caption(this.view.screen(front.x, front.z), positions[site.kind].arm, col);
      }
      if (site.kind === 'redoubt') {
        const path = fortOutline(site).map(([u, v]) => {
          const q = pointAt(site, u, v);
          return this.view.screen(q.x, q.z, 0.13);
        });
        this.stroke(path, col, 4);
      }
      if (site.kind === 'beacon' || site.kind === 'aid')
        this.circle(site, site.kind === 'beacon' ? 10 : 8, '#155550', [5, 5]);
    }
    if (barrier(g.tool)) {
      post(endpoint(works[0], -1), '#ffda70');
      post(endpoint(works[works.length - 1]), col);
    }
    this.caption(
      at,
      reason || (works.length > 1 ? works.length + ' sections   ·   ' : '') + cost + ' crowns',
      col,
    );
  }
  // Keep map symbols and progress bars at a distance. Only label individual
  // collection parties and contested ground once the player zooms in.
  private closeLabels(g: Session) {
    return !g.tactical && this.view.zoom >= 1.1;
  }
  private details(g: Session) {
    const a = this.overlay,
      b = g.b,
      view = this.view,
      now = performance.now();
    const pixels = view.w / view.width;
    const badges: { x: number; y: number; half: number }[] = [];
    if (!g.watch && !g.tool && !g.preview.length) {
      for (const w of b.wings) {
        if (!w.men.length) continue;
        const over = g.pointer && Math.abs(w.at.x - g.pointer.x) < 13 && Math.abs(w.at.z - g.pointer.z) < 6;
        if (!over && !g.tactical && !g.prefs.badges) continue;
        const marker = view.screen(w.at.x, w.at.z, 4.94);
        marker.y = Math.min(marker.y, view.screen(w.at.x, w.at.z).y - 26);
        if (marker.x < 0 || marker.x > view.w || marker.y < 55 || marker.y > view.h - 76) continue;
        if (over) continue;
        if ((g.tactical && pixels < 1.45) || (w.formation && pixels < 5.5)) {
          a.fillStyle = '#103634';
          a.fillRect(marker.x - 7, marker.y - 4, 14, 8);
          a.fillStyle = w.state === 'Routing' ? '#ffa371' : '#74f3d8';
          a.fillRect(marker.x - 6, marker.y - 3, 12, 6);
          continue;
        }
        const wide = pixels >= 6.8,
          short = pixels < 2;
        const half = short ? 20 : wide ? 79 : 39;
        if (w.formation && badges.some((q) => Math.abs(q.x - marker.x) < q.half + half && Math.abs(q.y - marker.y) < 25)) continue;
        if (short && badges.some((q) => Math.abs(q.x - marker.x) < 42 && Math.abs(q.y - marker.y) < 26))
          marker.y -= 26;
        badges.push({ ...marker, half });
        const text = short
          ? w.rank + 'e'
          : wide
            ? 'Allied · ' + w.name + ' · ' + w.men.length
            : w.rank + 'e · ' + w.men.length;
        this.caption(marker, text, w.state === 'Routing' ? '#ffbc87' : '#99f5d8', '#0b3436ef');
      }
      if (g.pointer)
        for (const w of b.wings)
          if (w.men.length && Math.abs(w.at.x - g.pointer.x) < 13 && Math.abs(w.at.z - g.pointer.z) < 6) {
            const p = view.screen(w.at.x, w.at.z, 4.94);
            p.y = Math.min(p.y, view.screen(w.at.x, w.at.z).y - 26);
            this.caption(
              p,
              'Allied · ' + w.name + ' · ' + w.men.length + ' · ' + w.assignment + ' · ' + w.state,
              '#99f5d8',
              '#0b3436ef',
            );
            badges.push({ ...p, half: 116 });
          }
    }
    const guard = b.orders?.imperial;
    if (guard?.at && guard.state === 'moving') {
      this.circle(guard.at, 17, '#ffe27b');
      this.circle(guard.at, 17.3, '#9d4121');
    }
    if (g.ping) {
      const t = (now - g.ping.time) / 660;
      if (t > 1) g.ping = undefined;
      else {
        a.globalAlpha = 1 - t;
        this.circle(g.ping, 2.3 - t * 1.75, '#ffdf8d');
        a.globalAlpha = 1;
      }
    }
    if (b.rivalCamp) {
      const camp = b.rivalCamp,
        { flag } = camp.site;
      const hovered = g.pointer && camp.at(g.pointer, 1.5);
      if (hovered && !g.aimOrder) {
        const percent = Math.ceil(100 * hovered.life / hovered.max);
        const burning = b.pyres.buildings.burning.has(hovered);
        this.caption(view.screen(hovered.x, hovered.z, 4), depotName[hovered.section] + ' · ' + percent +
          '% · ' + (burning ? 'Burning' : 'Torch or shell'), burning ? '#ff9773' : '#ffdfbc');
      }
      const hover = g.pointer && dist2(g.pointer, flag) < 225;
      if (g.tactical || hover || camp.occupied || camp.contested || (g.ping && dist2(g.ping, flag) < 1)) {
        const color = camp.ruined ? '#fbb892' : camp.overrun ? '#99ffce' : '#ffc292';
        if (!camp.ruined) this.circle(flag, seizureRadius, color, [5, 4]);
        const msg = camp.ruined ? 'Baggage destroyed · Evacuation cut' : camp.overrun
          ? 'Baggage taken · Evacuation cut'
          : camp.besieged ? 'Enemy evacuation suspended'
          : camp.contested
            ? 'Baggage contested'
            : camp.occupied
              ? 'Taking baggage · ' + Math.ceil(seizureTime - camp.occupied) + 's'
              : 'Enemy baggage · Hold 8s';
        if (this.closeLabels(g)) this.caption(view.screen(flag.x, flag.z, 6.5), msg, color);
        else this.symbol(view.screen(flag.x, flag.z, 3), 'wagon', color);
        if (!hovered && !camp.overrun && this.closeLabels(g))
          this.caption(
            view.screen(camp.site.gate.x, camp.site.gate.z - 3, 5),
            '✚ ' +
              camp.beds.length +
              '/' +
              camp.plan.beds +
              ' · ' +
              camp.teams.length +
              ' teams out · ' +
              camp.returned +
              ' returned',
            color,
          );
      }
    }
    if (
      b.hasCamp &&
      (g.tactical ||
        (g.fighting && (g.group.some((s) => b.nearWard(s.order)) || (g.pointer && b.nearWard(g.pointer)))))
    ) {
      const h = b.hospital,
        working = standing(b.c, 'ward');
      if (working) {
        this.circle(b.ward, b.wardRadius, '#234934bd', [7, 3]);
        this.circle(b.ward, b.wardRadius, '#afffcde8', [4, 6]);
        if (g.tactical && !(g.pointer && b.nearWard(g.pointer)))
          this.symbol(view.screen(b.ward.x, b.ward.z, 1), 'ward', '#9df8be');
        else
          this.caption(
            view.screen(b.ward.x, b.ward.z, 5.4),
            g.tactical
              ? '✚ ' + b.reserves + ' reserve'
              : '✚ Medical tent · ' + b.reserves + ' reserve · Shift + J',
            '#c7ffcb',
          );
        if (h && !g.tactical) {
          const at = view.screen(b.ward.x, b.ward.z, 5.4);
          this.caption(
            { x: at.x, y: at.y + 22 },
            h.beds.length +
              '/' +
              h.capacity(b) +
              ' beds · ' +
              h.teams.length +
              '/' +
              h.plan.bearers +
              ' teams · ' +
              h.returned +
              ' returned',
          );
        }
      } else this.caption(view.screen(b.ward.x, b.ward.z, 4.2), 'Hospital destroyed', '#ffac91');
    }
    if (!g.tactical)
      for (const site of b.base) {
        const hover =
          g.pointer &&
          Math.abs(site.x - g.pointer.x) <= site.w + 0.6 &&
          Math.abs(site.z - g.pointer.z) <= site.depth + 1.4;
        if (!hover && !(b.time - site.last < 3.8)) continue;
        if (site.id === 'ward' && site.life > 0 && g.fighting && hover) continue;
        const at = view.screen(site.x, site.z, site.id === 'guard' ? 6.2 : 4.9);
        this.caption(
          at,
          (site.id === 'guard' ? `Guardhouse · ${site.floors} floors · ${site.sentries} shooters` : stations[site.id]) +
            ' · ' +
            (site.life ? Math.ceil(site.life) + ' / ' + site.max : 'Destroyed'),
          site.life ? '#ffe8ae' : '#ff9b7f',
        );
      }
    if (!g.fighting || g.tactical || g.tool || g.preview.length) {
      if (g.c.route) this.zones(g);
      const bounds = arena(b.map);
      const outline = [];
      for (const side of [-1, 1]) {
        for (let i = bounds.left; i <= bounds.right; i += 2)
          outline.push(view.screen(i * side, side < 0 ? bounds.front : bounds.rear));
        for (let z = 0; z < bounds.rear - bounds.front; z += 2)
          outline.push(
            view.screen(side < 0 ? bounds.left : bounds.right, side < 0 ? bounds.front + z : bounds.rear - z),
          );
      }
      this.stroke([...outline, outline[0]], '#162633bb', 2, [5, 4]);
      this.stroke([...outline, outline[0]], '#ffebbaad', 1, [5, 4]);
      fieldNames(g,view,a);
      for (const h of signalHills[b.map]) {
        this.circle(h, heightsRadius, '#31544cb0', [5, 4]);
        const p = view.screen(h.x, h.z, 3.2);
        const near = g.pointer && Math.hypot(g.pointer.x - h.x, g.pointer.z - h.z) < heightsRadius;
        if (!near && (g.tactical || g.c.route)) {
          if(g.tactical) this.symbol(p, 'ridge', '#95e2ad');
          continue;
        }
        if(g.tactical)p.y-=28;
        const origin = g.preview[0]?.anchor;
        if (origin) {
          const pin = view.screen(origin.x, origin.z);
          if (Math.abs(p.x - pin.x) < 108 && Math.abs(p.y - pin.y) < 28) p.y = pin.y - 34;
        }
        this.caption(p, h.name + '   +3.5 sight', '#b0f1df');
      }
      if (g.tactical) {
        if (!b.orders?.march) {
          const front = b.plan.fronts[b.countdown ? b.wave : Math.max(0, b.wave - 1)];
          this.caption(
            view.screen((front - 1) * 27, bounds.front + 2, 1.5),
            '↓    Wave ' + (b.wave + (b.countdown ? 1 : 0) || 1) + ' approach',
            '#ffad90',
          );
        }
        if (b.hasCamp) {
          const convoy = view.screen(
            -(Math.sign(b.ward.x) || 1) * Math.min(bounds.right - 12, Math.max(23, 126 / pixels)),
            b.convoyZ,
            1.7,
          );
          if (g.pointer && Math.abs(g.pointer.z - b.convoyZ) < 4)
            this.caption(convoy, 'Convoy  ·  ' + b.resolve + '%', '#ffe0a5');
          else this.symbol(convoy, 'wagon', '#ffe0a5');
        }
        for (const x of decks[b.map]) {
          const z = brook(x, b.map),
            p = view.screen(x, z, 1.02);
          const span = b.engineering.spans.get(x);
          if(span?.building){
            this.caption({x:p.x,y:p.y-24}, 'Repair · '+Math.floor(span.completion*100)+'%', '#ffc877');
            continue;
          }
          if (!g.pointer || Math.hypot(g.pointer.x - x, g.pointer.z - z) > Math.max(5, 8 / pixels)) {
            this.symbol(p, 'bridge', '#f3d9a1');
            continue;
          }
          const name =
            Math.abs(x) > 50
              ? x < 0
                ? 'West flank'
                : 'East flank'
              : x < -6
                ? 'West'
                : x > 6
                  ? 'East'
                  : 'Centre';
          const wear=span&&span.life<1?' · '+Math.max(1,Math.round(span.life*100))+'%':'';
          this.caption({ x: p.x, y: p.y - 26 }, name + (bridgeKind(b.map,x)==='ford'?' ford · ':' bridge · ') + bridgeWidth(x) + ' m' + wear);
        }
        for (const w of g.c.works) {
          if (w.kind === 'aid' && w.life > 0) this.circle(w, 8, '#72eabbcc', [4, 6]);
          if (w.kind === 'beacon' && w.life > 0) this.circle(w, 10, '#ffde86ce', [4, 6]);
        }
      }
    }
    if (g.tool || g.preview.length || g.marquee) return;
    if(g.fighting && !g.tool&&!g.aimOrder&&!g.watch){
      const site=g.pointer&&g.group.length===1&&foot(b,g.squad)&&strongpoint(b,g.pointer);
      if(site&&!g.hoverEnemy){
        const holder=b.squads.find(s=>s.house===site||s.escalade?.f===site);
        const name=holder?ranks[holder.id]+' · '+(holder.house?'House held':'Scaling wall'):
          b.pyres.buildings.burning.has(site)?'Burning roof':defenders(b,site)?'Enemy at the windows':wall(site)?'Right-click · Raise ladders':'Right-click · Hold house';
        this.caption(view.screen(site.x,site.z,site.height+1), name,'#ffe1a5');
      }
      if (b.orders?.actionPlan?.houses && (g.tactical || g.pointer)) {
        for (const f of b.orders.actionPlan.houses) {
          if (!g.tactical && (!g.pointer || Math.hypot(g.pointer.x-f.x,g.pointer.z-f.z)>14)) continue;
          const n=defenders(b,f);
          if (n) this.caption(view.screen(f.x,f.z,f.height+2),n+' at windows','#ffe5c0','#5d221be8');
        }
      }
      for(const s of b.squads){
        if(s.escalade && (s.escalade.raised||g.selected.includes(s.id))){
          const q=s.escalade;
          this.caption(view.screen(q.f.x,q.f.z,q.f.height+1.7),ranks[s.id]+' · '+(q.raised?q.number+' across':'Bring ladders'));
        }else if(s.house && (g.tactical || g.selected.includes(s.id))){
          const at=s.men.filter(m=>m.goal.deck&&dist2(m,m.goal)<.52).length;
          this.caption(view.screen(s.house.x,s.house.z,s.house.height+2),ranks[s.id]+' · '+at+' at windows');
        }
      }
    }
    const pointed = g.hoverGate ?? (g.pointer && closestBuilding(g.c, g.pointer));
    if (pointed && pointed.kind !== 'redoubt' && !g.watch && !g.hoverMan && !g.hoverEnemy) {
      const place = view.screen(pointed.x, pointed.z, pointed.kind === 'gate' ? 4.9 : 2);
      place.y -= 24;
      if (isPost(pointed)) {
        const holder = b.tenant(pointed),
          note = holder
            ? ranks[holder.id] + (holder.position === pointed ? ' garrisoned' : ' moving in')
            : 'Right-click to garrison';
        this.caption(place, postTitle(pointed) + ' · ' + note + ' · Click for upgrades');
        return;
      }
      const state = b.gates.get(pointed);
      const info =
        state && g.fighting ? (state.held ? '  ·  Click for auto' : '  ·  Click to hold open') : '';
      this.caption(
        place,
        fortifications[pointed.kind].name +
          '   ' +
          Math.ceil((pointed.life * 100) / pointed.max) +
          '%' +
          info +
          (b.c.tech.maintenance && g.fighting && pointed.life > 0 && pointed.life < pointed.max
            ? b.repairDelay(pointed) > 0
              ? ' · Repair in ' + Math.ceil(b.repairDelay(pointed)) + 's'
              : ' · Repairing'
            : ''),
      );
    }
    for (const fort of b.c.works)
      if (fort.kind === 'redoubt' && fort.life > 0) {
        const selected = pointed === fort;
        if (!g.tactical && (!selected || g.watch || g.hoverMan || g.hoverEnemy)) continue;
        const garrison = b.squads.find(
          (s) => s.sheltered && s.men.length && Math.hypot(s.at.x - fort.x, s.at.z - fort.z) < 6,
        );
        const q = view.screen(fort.x, fort.z, 4.1);
        if (g.tactical && !selected) {
          this.symbol(q, 'fort', '#f1dcaa');
          continue;
        }
        q.y -= 24;
        const status = garrison
          ? ranks[garrison.id] + ' · ' + garrison.men.length + ' garrisoned'
          : !selected
            ? ''
            : g.selected.length === 1
              ? (matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Right-click') +
                ' to garrison ' +
                ranks[g.id]
              : 'Select one company';
        this.caption(
          q,
          'Redoubt ' + Math.ceil((fort.life * 100) / fort.max) + '%' + (status ? '  ·  ' + status : ''),
          '#f1dcaa',
        );
      }
    if (g.watch) {
      const p = g.watch;
      const head = view.screen(p.x, p.z, 2.92 + (p.lift ?? 0));
      const y = Math.min(head.y, view.screen(p.x, p.z).y - 24);
      const x = head.x;
      this.stroke(
        [
          { x: x - 7, y: y - 8 },
          { x, y: y - 5 },
          { x: x + 7, y: y - 8 },
          { x: x + 7, y: y - 3 },
          { x, y: y + 1 },
          { x: x - 7, y: y - 3 },
        ],
        '#3a2017',
        1.5,
        [],
        '#ffe8a4',
      );
      if (p.target) {
        const to = view.screen(p.target.x, p.target.z, 1.18);
        this.stroke([view.screen(p.x, p.z, 1.45 + (p.lift ?? 0)), to], '#ffd891ae', 1.25, [4, 6]);
        this.circle(p.target, 0.74, '#ffb78b');
      }
    } else if (g.quick < 0 && g.hoverMan && g.hoverMan.hp > 0 && now - g.hoverAt > 480 && !g.showSupport) {
      const p = g.hoverMan;
      const name = p.man.name + (p.prize ? '  ★ Elite bearer' : '');
      const status = p.target
        ? 'Aiming  ' + Math.floor(p.aim * 100) + '%'
        : p.shot > 0
          ? p.combat
            ? 'In contact'
            : 'Firing'
          : !p.ranged
            ? jobs[p.man.role]
            : p.recovery > 0
              ? 'Recovering  ' + p.recovery.toFixed(1) + 's'
              : p.moving
                ? 'Marching'
                : b.squads[p.man.company].fireMode === 'hold'
                  ? 'Holding fire'
                  : 'Ready';
      const q = view.screen(p.x, p.z, 2.5 + (p.lift ?? 0));
      q.y -= 20;
      this.caption(q, name + '  ·  ' + Math.ceil((100 * p.hp) / p.max) + '%  ·  ' + status);
      this.circle(p, 0.61, '#fff3b4');
      if (p.target)
        this.stroke(
          [
            view.screen(p.x, p.z, 1.42 + (p.lift ?? 0)),
            view.screen(p.target.x, p.target.z, 1.15 + (p.target.lift ?? 0)),
          ],
          '#ffde94e6',
          1.5,
          [4, 4],
        );
    }
    if (!g.fighting) return;
    if ((g.tactical || g.paused) && b.plan.guns.some((n) => n > 0)) {
      const seen = new Set<number>();
      for (const m of b.mobs) {
        const t = m.troop;
        if (t?.role !== 'crew' || t.unit.retreat || seen.has(t.unit.number)) continue;
        seen.add(t.unit.number);
        const p = view.screen(m.x, m.z, 4.05);
        if (g.tactical || pixels < 4) this.symbol(p, 'guns', '#ffb44f');
        else this.caption(p, 'Field guns  ·  ' + (t.unit.size - t.unit.lost), '#ffbd71');
      }
    }
    for(const flag of b.command?.manoeuvres.whiteFlags??[]) {
      const p=view.screen(flag.x,flag.z,3.8);
      this.caption(p,'⚐  No. '+flag.number+' · '+flag.men+' surrendered','#fffde3','#353542ec');
    }
    const hovered = g.hoverEnemy?.troop?.unit.drill;
    if ((g.tactical || g.reviewing) && b.command) {
      for (const line of b.command.army.lines)
        if (line !== hovered && !line.unit.retreat && line.at.z >= arena(b.map).front)
          this.enemyFront(line, g.reviewing);
    }
    if (hovered && !hovered.unit.retreat) this.enemyFront(hovered, true);
    const marks = new Set(g.group.map((s) => s.marked));
    if (g.hoverEnemy) marks.add(g.hoverEnemy);
    for (const m of marks) {
      if (!m || m.health <= 0) continue;
      const locked = g.group.some((s) => s.marked === m);
      const k = strains[m.kind],
        p = view.screen(m.x, m.z, 1.16 * k.scale + (m.lift ?? 0));
      const r = clamp((view.w / view.width) * k.scale * 0.98, 10, 57);
      a.strokeStyle = locked ? '#ffb79a' : '#fff1cc';
      a.setLineDash([]);
      a.lineWidth = 2;
      for (let i = 0; i < 4; i++) {
        const start = Math.PI * 0.5 * i;
        a.beginPath();
        a.arc(p.x, p.y, r, start + 0.28, start + 1.29);
        a.stroke();
      }
      if (m.kind !== 'marshal' && g.hoverEnemy === m)
        this.caption(
          { x: p.x, y: p.y - r - 20 },
          (locked ? 'Priority   ·   ' : '') +
            (m.troop ? troopName(m.troop) : m.echo ? echoName(m.echo) : k.name) +
            (m.kind === 'hollow' && m.frenzy ? ' · Half musket damage' : '') +
            '   ' +
            Math.ceil((m.health / m.max) * 100) +
            '%',
          '#ffcfaf',
        );
      if (g.hoverEnemy === m && hovered && !hovered.unit.retreat && hovered.joined) {
        const y = p.y - r - 20;
        this.caption({ x: p.x, y: y > 55 ? y - 24 : p.y + r + 22 }, hovered.caption, '#fff0ae', '#762c24f2');
      }
      if (
        g.hoverEnemy === m &&
        g.group.some((s) => mounted(g.c.companies[s.id].arm) && s.men.length && !s.routing)
      ) {
        const y = p.y + r + 22;
        const label = offLimits(b.map, true, m)
          ? 'Arrival zone'
          : locked
            ? 'Backspace · Halt'
            : m.troop?.unit.retreat
              ? 'Right-click · Pursue'
              : 'Right-click · Charge';
        if (!hovered || hovered.unit.retreat || p.y - r - 20 > 55)
          this.caption({ x: p.x, y }, label, '#fff1aa', '#58331ef2');
      }
      if (locked && g.group.some((s) => s.marked === m && s.charge)) {
        for (const s of g.group)
          if (s.charge && s.marked === m)
            this.stroke([view.screen(s.at.x, s.at.z, 1), p], '#ffcb76ef', 2, [8, 4]);
      }
      if (locked) this.circle(m, k.scale, '#f67c5d');
    }
    if ((g.tactical || g.paused) && g.selected.length === 1 && !g.showSupport && !g.watch) {
      for (const p of g.squad.men)
        if (p.target)
          this.stroke(
            [
              view.screen(p.x, p.z, 1.44 + (p.lift ?? 0)),
              view.screen(p.target.x, p.target.z, 1 + (p.target.lift ?? 0)),
            ],
            '#fff0b993',
            1,
            [2, 5],
          );
    }
  }
  render(g: Session) {
    const { b } = g,
      { w, h } = this.view;
    const a = this.overlay;
    a.clearRect(0, 0, w, h);
    if ((g.cinematic && !g.reviewing) || g.panel) return;
    if (g.reviewing) this.review.draw(a, this.view, g);
    else this.review.selection(a, this.view, g);
    this.drawMap(g);
    const close = this.closeLabels(g);
    const flags: XY[] = [];
    const small = g.tactical || this.view.w / this.view.width < 2.1;
    const tiny = g.tactical && this.view.w / this.view.width < 1.45;
    el('flags').classList.toggle('compact', small);
    el('flags').classList.toggle('distant', tiny);
    for (const s of b.squads) {
      const id = s.id;
      const pos = this.view.screen(s.at.x, s.at.z, 4.95);
      pos.y = Math.min(pos.y, this.view.screen(s.at.x, s.at.z).y - (tiny ? 9 : 22));
      const flag = el('f' + id);
      const show =
        (g.prefs.badges || g.reviewing) &&
        s.men.length > 0 &&
        pos.y > 40 &&
        pos.y < h - 76 &&
        pos.x > 0 &&
        pos.x < w;
      flag.hidden = !show || !!g.tool || !!g.watch;
      if (show) {
        const half = tiny ? 9 : small ? 12 : 14;
        const step = tiny ? 14 : small ? 20 : 26;
        const top = 50,
          bottom = g.tactical ? this.view.ordersTop - step / 2 - 4 : h - 76;
        const origin = { x: clamp(pos.x, half, w - half), y: clamp(pos.y, top, bottom) };
        // Search outwards from the projected unit. A short landscape
        // viewport has room to the sides when the orders bar is close.
        for (const [i, j] of badgeOffsets) {
          const x = origin.x + i * (half * 2 + 2),
            y = origin.y + j * step;
          if (x < half || x > w - half || y < top || y > bottom) continue;
          if (flags.some((f) => Math.abs(f.x - x) < half * 2 + 1 && Math.abs(f.y - y) < step - 1)) continue;
          pos.x = x;
          pos.y = y;
          break;
        }
        if (pos.y !== origin.y || pos.x !== origin.x)
          this.stroke([pos, { x: origin.x, y: origin.y + (tiny ? 9 : 21) }], '#152332ba', 1.2);
        flags.push(pos);
        flag.style.transform =
          'translate3d(' +
          Math.round(pos.x - half) +
          'px,' +
          Math.round(pos.y - (tiny ? 6 : small ? 10 : 16)) +
          'px,0)';
      }
      if (!s.men.length) continue;
      const active = g.selected.includes(id);
      const warm = g.hover === id;
      const moving =
        s.queue.length ||
        s.wheel ||
        s.marching ||
        s.men.some((p) => p.moving || p.path.length || dist2(p, p.goal) > 0.16);
      const target = s.marked ?? s.groundTarget ?? s.bombard;
      if (s.spikeUntil) this.caption({ x: pos.x, y: pos.y - 24 },
        'Spiking · ' + Math.ceil(s.spikeUntil - b.time) + 's', '#ffc492', '#632219ee');
      if (g.fighting && (active || warm) && s.bombard) {
        const arm = b.guns.calibre(s);
        if (arm) {
          this.circle(s.bombard, impactRadius(arm) * burstScale(b.shell(s)), '#ffb451', [5, 3]);
          this.circle(s.bombard, .55, '#ffc48b');
        }
      }
      if (active && g.fighting && !g.watch) for (const p of s.men) {
        if (p.gun && p.hp > 0 && !p.fled) this.symbol(this.view.screen(p.x,p.z,2.85), 'guns', '#a0f5bf');
      }
      if (g.reviewing && g.fighting && !s.routing && target) {
        const at = this.view.screen(target.x, target.z, 0.7);
        this.caption(
          { x: at.x, y: at.y - 18 },
          ranks[id] +
            ' · ' +
            (s.charge || s.steel?.mode === 'charge' ? 'Charge' : s.bombard ? 'Attack ground' : s.groundTarget?.incendiary ? 'Incendiary' : s.groundTarget ? 'Ice' : 'Attack'),
          '#ffb18d',
          '#491d1eef',
        );
      }
      if (g.reviewing && g.fighting && !moving && !target && !s.routing && (active || warm)) {
        const status =
          s.steel?.mode === 'brace'
            ? 'Brace'
            : s.fireMode === 'hold'
              ? 'Hold fire'
              : s.fireMode === 'volley'
                ? 'Volley'
                : 'At will';
        this.caption(
          { x: pos.x, y: pos.y - 23 },
          ranks[id] + ' · ' + status + (s.melee ? ' · Bayonets' : ''),
          '#ffe08a',
        );
      }
      if (g.fighting && (active || g.reviewing) && s.queue.length) {
        for (const p of s.queue) this.ghost(p, s.men.length, '#ffdf8a83');
      }
      if (!g.watch && g.fighting && moving) {
        // Pick the central file so a long line wheeling in place doesn't
        // draw a detour via the path of the leftmost soldier.
        const lead =
          g.reviewing && !s.routing
            ? s.men.reduce((best, p) => (dist2(p.goal, s.order) < dist2(best.goal, s.order) ? p : best))
            : s.men.find((p) => p.path.length);
        const route =
          g.reviewing && !s.routing
            ? [s.at, ...(lead?.path ?? []), s.order]
            : lead
              ? [lead, ...lead.path, lead.goal]
              : [s.at, s.order];
        const path = [...route, ...s.queue].map((p) => this.view.screen(p.x, p.z, 0.25));
        if (g.reviewing) {
          const col = s.routing ? '#ff9c77' : active ? '#ffe08a' : '#8ad8ff';
          this.stroke(path, '#172438c0', 4.3);
          this.stroke(path, col, 2, [6, 4]);
          for (let j = 1; j < path.length; j++) {
            const end = path[j],
              dx = end.x - path[j - 1].x,
              dy = end.y - path[j - 1].y,
              length = Math.hypot(dx, dy);
            if (length < 11) continue;
            const wing = (sign: number) => ({
              x: end.x - (12 * dx + sign * 6 * dy) / length,
              y: end.y - (12 * dy - sign * 6 * dx) / length,
            });
            this.stroke([wing(1), end, wing(-1)], '#172438', 1.4, [], col);
          }
        } else this.stroke(path, active ? '#ffdc80' : '#e5e9e992', active ? 2.4 : 1.3, [5, 4]);
        if (g.reviewing && !s.routing) {
          const col = active ? '#ffe08a' : '#8ad8ff';
          const n = s.men.length;
          for (let j = 0; j <= s.queue.length; j++) {
            const f = j ? s.queue[j - 1] : s.order;
            const verb = !j && s.refit ? 'Refit' : f.station ? 'Garrison' : f.run ? 'Run' : 'March';
            const text = ranks[id] + (s.queue.length ? ' · ' + (j + 1) : '') + ' · ' + verb;
            if (!j) {
              a.fillStyle = active ? '#ffe087c9' : '#8ad8ffb8';
              a.beginPath();
              const radius = clamp((this.view.w / this.view.width) * 0.2, 1.6, 6);
              for (const m of s.men) {
                const q = this.view.screen(m.goal.x, m.goal.z, 0.08);
                a.moveTo(q.x + radius, q.y);
                a.arc(q.x, q.y, radius, 0, Math.PI * 2);
              }
              a.fill();
            }
            this.destination(f, n, col, text);
          }
        } else if (!s.routing) this.ghost(s.order, s.men.length, active ? '#ffdc8094' : '#d5e3e44d');
      }
    }
    if (g.showSupport && !g.tool && g.selected.length) this.drawSupport(g);
    this.details(g);
    if (g.reviewing || g.tactical || !g.fighting) {
      for (const p of scoutNotes(b)) {
        if (p.kind === 'wave' && !studied(b.c, 'atlas')) continue;
        const color = p.kind === 'watch' ? '#ffab88' : p.kind === 'wave' ? '#ffde89' : '#a6f3dc';
        this.circle(p, 5, color, [4, 4]);
        this.caption(this.view.screen(p.x, p.z, 3.4), p.text, color);
      }
      if (b.duty?.ready && studied(b.c, 'forward'))
        for (const [i, point] of b.duty.depots.entries()) {
          this.caption(this.view.screen(point.x, point.z, 2.8), 'Depot ' + (i + 1), '#ffde89');
        }
    }
    if (b.hospital && (g.tactical || g.reviewing || g.pointer)) {
      const mark = (q: typeof b.hospital.waiting[number]) => {
        if (q.body.patient !== 'revival') return;
        const hover = g.pointer && dist2(g.pointer, q.body) < 4;
        if (g.tactical || g.reviewing || hover)
          this.caption(this.view.screen(q.body.x, q.body.z, (q.body.lift ?? 0) + 1.9),
            hover ? '✚ Recover ' + q.man.man.name : '✚', '#bafad5');
      };
      for (const q of b.hospital.waiting) mark(q);
      for (const t of b.hospital.teams) if (!t.loaded) mark(t.casualty);
    }
    if (b.hospital && (g.tactical || g.pointer))
      for (const s of b.hospital.facilities(b)) {
        if (!g.tactical && (!g.pointer || dist2(g.pointer, s) > 10)) continue;
        this.caption(
          this.view.screen(s.x, s.z, 3.6),
          '✚ ' +
            s.used +
            '/' +
            s.capacity +
            (s.inbound ? '  +' + s.inbound + ' inbound' : '') +
            ' · ' +
            Number(s.seconds.toFixed(1)) +
            's',
          '#bafad5',
        );
      }
    for (const tower of b.towers) {
      if (!tower.life) continue;
      const hover = g.pointer && dist2(g.pointer, tower) < 9;
      if (g.tactical || hover) this.circle(tower, towerRange(tower.rank), '#edcc84ab', [6, 6]);
    }
    const torch = torchKit(b.c);
    for (const gun of b.guns.pieces) {
      const hover = g.pointer && dist2(g.pointer, gun) < 2.35 ** 2;
      if (gun.spiked && !hover && !g.reviewing) continue;
      const detail = gun.detail;
      const tint = gun.spiked ? '#c7bbaa' : gun.crew ? 'man' in gun.crew ? '#a9ffbd' : '#ffa694' : detail ? '#a9ffbd' : '#ffdc85';
      if (detail && !gun.working && (hover || g.tactical || g.selected.includes(detail.runner.man.company))) {
        this.stroke([detail.runner, ...detail.path, detail.destination].map(p => this.view.screen(p.x, p.z, 0.6)), '#9affc5db', 1.5, [5, 4]);
        a.setLineDash([]);
      }
      const point = this.view.screen(gun.x, gun.z, 2.25 + b.surface.pile(gun.x, gun.z));
      if (hover || gun.working > 0) {
        const order = gun.spiked ? 'Spiked'
          : detail && !gun.working && (!gun.crew || 'man' in gun.crew)
            ? ranks[detail.runner.man.company] + (dist2(detail.runner,gun)>1.3**2 ? ' · Crew en route' : ' · Contested')
            : gun.crew
              ? ('man' in gun.crew ? 'Crewing' : 'Enemy crewing') + ' · ' + Math.floor(100 * gun.working / crewDuration) + '%'
              : 'Right-click with infantry';
        this.caption(point, gunName(gun.arm) + ' · ' + order, tint);
      } else this.symbol(point, 'guns', tint);
    }
    if (g.aimOrder === 'ground' && g.pointer) {
      const point = g.pointer;
      const guns = g.group.filter(s => b.guns.calibre(s));
      const firing = guns.filter(s => b.canBombard(s, point));
      const tint = firing.length ? '#ffcf71' : '#ff8373';
      for (const s of guns) {
        let closest;
        for (const p of s.men) if (p.hp > 0 && !p.fled && gunArm(p,g.c.companies[s.id].arm) &&
          (!closest || dist2(p,point) < dist2(closest,point))) closest = p;
        if (closest) this.circle(closest, b.gunReach(s,closest), '#ffe0a691', [7,6]);
      }
      const first = firing[0] ?? guns[0];
      if (first) this.circle(point, impactRadius(b.guns.calibre(first)!) * burstScale(b.shell(first)), tint, [4, 3]);
      this.circle(point, .55, tint);
      this.caption(this.view.screen(point.x, point.z, 2.6),
        firing.length ? b.rivalCamp?.at(point) ? 'Bombard enemy camp' : 'Attack ground' : 'Halt within range', tint);
    } else if (g.aimOrder && g.pointer) {
      const point = g.pointer;
      const blue = g.aimOrder === 'blue';
      this.circle(point, blue ? torch.blueRadius : torch.radius * (1 - b.weather.rain * torch.wet / 3), blue ? '#6befff' : '#ffd05f', [4, 3]);
      this.caption(
        this.view.screen(point.x, point.z, 2.1 + b.surface.pile(point.x, point.z)),
        blue ? 'Blue Flame · Zombies only' : torchTarget(b, point) ? 'Target building' : 'Throw torch · ' + torch.reach + ' m',
        blue ? '#a9faff' : '#ffe6a2',
        blue ? '#082854ef' : '#402614ef',
      );
    }
    for (const site of b.pyres.sites) {
      if (site.phase === 'burning' || site.empty || b.fieldSecured) continue;
      const hover = !g.aimOrder && g.pointer && b.pyres.target(g.pointer) === site;
      const frozen = site.frozen && site.phase === 'warning';
      const stirring = frozen && Number.isFinite(site.due);
      if (!g.tactical && !g.reviewing && !hover && !site.bearer && !site.toss && !stirring) continue;
      const active = site.phase === 'active',
        lethal = active && site.core >= severeRot;
      const hue = site.blue ? '#6befff' : site.bearer || site.toss ? '#ffdc87' : lethal ? '#f6b1ff' : frozen ? '#a4e6ff' : '#a0ffcd';
      if (site.manual) this.circle(site, 1.8, hue, [4, 3]);
      else if (frozen) this.circle(site, thawRadius, '#87dbff', [5, 3]);
      else this.circle(site, active ? site.reach : torch.reach, '#85ffc1', [6, 4]);
      if (lethal) this.circle(site, rotRadius, '#ea8bff', [4, 3]);
      const equipped = b.pyres.equipped(g.group);
      if (hover && equipped) this.circle(site, rotRadius, '#ffd690', [3, 3]);
      if (!close && !hover) continue;
      const hazard = stirring
        ? 'Dead rising in ' + Math.max(1, Math.ceil(site.due - b.time)) + 's'
        : frozen ? 'Frozen dead' : lethal ? 'Deadly rot' : active ? 'Restless mound' : 'Restless dead';
      const label = site.toss
        ? 'Torch away'
        : site.bearer
          ? site.tended
            ? 'Throwing'
            : 'Torch en route'
          : hazard +
            ' · ' +
            (equipped ? 'Right-click to throw torch' : 'Select infantry with torches');
      this.caption(
        this.view.screen(site.x, site.z, 2.8 + b.surface.pile(site.x, site.z)),
        label,
        hue,
        '#172228ed',
      );
    }
    const aidPost = b.hospital?.marker(b);
    if (
      aidPost &&
      (g.reviewing ||
        g.tactical ||
        (g.selected.includes(aidPost.company) && !g.fighting) ||
        (g.pointer && Math.hypot(g.pointer.x - aidPost.x, g.pointer.z - aidPost.z) < 3))
    ) {
      this.circle(aidPost, coverage, '#173d34ee');
      this.circle(aidPost, coverage, '#abffce', [7, 5]);
      const base = this.view.screen(aidPost.x, aidPost.z, 3.9);
      const offsets = [-41, 36, -70, 64];
      const shift =
        offsets.find(
          (d) => !flags.some((f) => Math.abs(f.x - base.x) < 96 && Math.abs(f.y - base.y - d) < 27),
        ) ?? -41;
      const label = { x: base.x, y: base.y + shift };
      this.stroke([base, label], '#25402c', 2);
      this.caption(label, '✚ Stretcher post · ' + coverage + ' m', '#c7ffcb');
    }

    if (!g.tool)
      for (const s of b.squads) {
        const f = s.fallenColours;
        if (!f) continue;
        const at = this.view.screen(f.x, f.z, 1.7 + f.lift);
        const tint = f.runner ? '#97efc4' : '#ffcf75';
        if (close && (g.showSupport || g.selected.includes(s.id))) {
          const message = f.runner ? 'Recovering colours' : 'Colours down';
          for (const { man, post } of f.escorts ?? [])
            this.stroke([this.view.screen(man.x, man.z, 0.35), this.view.screen(post.x, post.z, 0.35)], tint, 1, [3, 4]);
          this.caption(at, ranks[s.id] + ' · ' + message, tint);
        } else this.symbol(at, 'flag', tint);
      }
    if (b.duty && !g.tool) {
      for (const cart of b.duty.carts) {
        const { ride: r } = cart;
        if(cart.fuse){
          this.circle(r,6.5,'#ff682c',[4,4]);
          this.caption(this.view.screen(r.x,r.z,4.25),'Powder · '+Math.ceil(cart.fuse-b.time)+'s','#fff2cc','#84271f');
          continue;
        }
        if (cart.to < 0 || (!g.showDuty && cart.health > 80 && cart.to !== g.id)) continue;
        const tint = cart.health < 80 ? '#ff7752' : '#90facd';
        const cartAt = this.view.screen(r.x, r.z, 3.9);
        if (close) this.caption(cartAt, 'Supply · ' + ranks[cart.to], tint);
        else this.symbol(cartAt, 'wagon', tint);
        if (g.showDuty)
          this.stroke(
            [
              this.view.screen(r.x, r.z, 0.35),
              this.view.screen(b.squads[cart.to].at.x, b.squads[cart.to].at.z, 0.35),
            ],
            tint,
            1.5,
            [5, 4],
          );
      }
      const service = g.showDuty || g.reviewing;
      const clutter: XY[] = [];
      const prize = (p: XY, label: string, tint: string, urgent = false) => {
        if (p.x < 0 || p.y < 0 || p.x > this.view.w || p.y > this.view.h) return;
        if (!urgent && clutter.some((q) => Math.abs(p.x - q.x) < 115 && Math.abs(p.y - q.y) < 26)) return;
        clutter.push(p);
        this.caption(p, label, tint);
      };
      for (const p of b.duty.drops) {
        const runner = b.squads.find((s) => s.parties?.some(party => party.drop === p));
        const urgent = !!runner || p.held > 0 || p.mark === g.salvageFocus;
        const screen = this.view.screen(p.x, p.z, 2.4);
        const tint = p.contested ? '#ff874b' : p.held ? '#90facd' : p.colours ? '#fff0bb' : '#ecc17d';
        if (urgent || service) this.circle(p, colourTiming.touch, tint, [4, 5]);
        if (runner && !p.held && (g.tactical || service || g.selected.includes(runner.id))) {
          const party = runner.parties!.find(q => q.drop === p)!;
          for (const { man, post } of party.escorts)
            this.stroke([this.view.screen(man.x, man.z, 0.35), this.view.screen(post.x, post.z, 0.35)], tint, 1, [3, 4]);
          const man = party.runner;
          this.stroke(
            [this.view.screen(man.x, man.z, 0.35), this.view.screen(p.x, p.z, 0.35)],
            tint,
            1.5,
            [5, 4],
          );
        }
        if (!close || (!urgent && !service)) {
          if (p.colours) this.symbol(screen, 'fort', tint);
          else if (urgent || service || p.contested) this.symbol(screen, 'wagon', tint);
          continue;
        }
        prize(
          screen,
          p.contested
            ? 'Contested'
            : p.held
              ? 'Recover · ' +
                Math.max(1, Math.ceil((p.colours ? colourTiming.capture : 0.48) - p.held - 1e-8)) +
                's'
              : p.enemyHeld
                ? 'Enemy recovery · ' + Math.ceil(colourTiming.reclaim - p.enemyHeld) + 's'
                : runner
                  ? ranks[runner.id] + (p.colours ? ' · Fetching colours' : ' · Fetching supplies')
                  : p.colours
                    ? p.name
                    : '+' + p.supplies + ' supplies',
          tint,
          urgent,
        );
      }
      if (close && service) {
        for (const [flag, p] of b.duty.prizes)
          prize(this.view.screen(p.x, p.z, 3.8), ranks[flag.company] + ' · № ' + flag.number, '#86fbb3');
        for (const [p, flag] of b.duty.recaptured)
          prize(this.view.screen(p.x, p.z, 3.8), 'Retaken · № ' + flag.number, '#ff9573');
      }
    }
    const aid = b.command?.request;
    if (aid && !g.tool && !b.orders?.decision) {
      this.circle(aid, 14, '#5af6cf', [8, 6]);
      if (close) this.caption(
        this.view.screen(aid.x, aid.z, 2.9),
        aid.held ? 'Holding · ' + Math.ceil(4 - aid.held) + 's' : 'Aid · ' + aid.wing.name,
        '#72ffe0',
        '#0c3439ef',
      );
    }
    const approaching = b.blight?.unrest.wave;
    if (approaching && !g.tool) {
      const at = this.view.screen(approaching.x, approaching.z, 4);
      const warning = approaching.count ? 'Horde · ' + (approaching.total - approaching.count) :
        'Horde · ' + Math.max(0, Math.ceil(approaching.due - b.time)) + 's';
      this.circle(approaching, 7, '#f7a4ff', [6, 5]);
      this.caption(at, warning, '#f7a4ff', '#371d45f0');
    }
    const source = b.blight?.signal;
    if (source && !g.tool) {
      const at = this.view.screen(source.x, source.z, 4.2),
        accent = source.held ? '#a5ffe3' : '#f7a4ff';
      this.circle(source, 10, accent, [5, 5]);
      const label = source.held
        ? 'Sealing · ' + Math.ceil(5 - source.held) + 's'
        : source.phase === 'rising'
          ? 'Rising · ' + source.left
          : originName[source.kind] + ' · ' + Math.max(0, Math.ceil(source.due - b.time)) + 's';
      this.caption(at, label, accent, '#371d45f0');
    }
    const dispatch = b.orders;
    if (dispatch && !dispatch.waiting && !g.tool) {
      const rolls=dispatch.rearGuard?.party;
      if (rolls) this.caption(this.view.screen(rolls.at.x,rolls.at.z,3.2), dispatch.rearGuard!.papersName, '#ffe8aa','#433121eb');
      if (dispatch.movements?.sleeping) {
        // Show the sentry's line of sight, including shadows behind houses.
        for (const m of b.mobs) {
          if (m.troop?.watch?.berth !== -1 || m.health <= 0) continue;
          const q = this.view.screen(m.x, m.z, .08);
          const points = [q];
          for (let i = -9; i <= 9; i++) {
            const a = m.face + halfAngle * i / 9;
            const dx = Math.sin(a), dz = -Math.cos(a);
            const p = {x:m.x+dx*sight,z:m.z+dz*sight};
            if (!b.cover.clear(m,p,false)) {
              let lo = 0, hi = sight;
              for (let n=0;n<4;n++) {
                const r = (hi + lo)*.5;
                p.x = m.x+dx*r;
                p.z = m.z+dz*r;
                if (b.cover.clear(m,p,false)) lo = r;
                else hi = r;
              }
              p.x=m.x+dx*lo;
              p.z=m.z+dz*lo;
            }
            points.push(this.view.screen(p.x,p.z,.08));
          }
          points.push(q);
          this.stroke(points, g.tactical ? '#ffcb86d9' : '#ffce8659', 1, [], g.tactical ? '#ffac5033' : '#ffac5016');
          if (g.tactical) this.circle(m, hearing, '#ffb08e82', [3,5]);
        }
      }
      if (dispatch.actionPlan?.fleet) for (const boat of dispatch.actionPlan.fleet.boats) {
        if (!boat.hull || boat.passed || Math.abs(boat.x)>arena(b.map).right)continue;
        const tint=boat.enemy?'#ffb29a':'#a8f1ff';
        this.caption(this.view.screen(boat.x,boat.z,7.2), boat.name + ' · ' + boat.hull + '%',tint,'#102b40ec');
      }
      const march = dispatch.march;
      if (march?.response && g.tactical) {
        const p = march.route.junction;
        this.caption(this.view.screen(p.x, p.z, 4), p.name + ' · Enemy route', '#ffbc85', '#39213dec');
      }
      if (march?.indicator) {
        const p = march.indicator;
        const tint = march.confirmed ? '#ffad90' : '#82efff';
        this.circle(p, 9, tint, [4, 4]);
        this.caption(
          this.view.screen(p.x, p.z, 4),
          march.confirmed ? '◆ Reserve · ' + p.name : '◆ Scout · ' + p.name,
          tint,
          '#102b40ec',
        );
      }
      for (const target of dispatch.marks) {
        if (target.progress >= 1 && !dispatch.decision && dispatch.step?.action !== 'cross') continue;
        const accent = target.goal
          ? '#88eee2'
          : target.enemyHeld
            ? '#ff9d8e'
            : target.contested
              ? '#ff835a'
              : target.guard >= 0
                ? '#81f3ad'
                : '#ffd46b';
        const q = this.view.screen(target.x, target.z, 3.9);
        const origin = { ...q };
        for (let n = 0; n < 4 && flags.some((f) => Math.abs(f.x - q.x) < 72 && Math.abs(f.y - q.y) < 32); n++)
          q.y -= 30;
        if (q.y !== origin.y) this.stroke([{ x: q.x, y: q.y + 12 }, origin], accent, 1.4, [4, 4]);
        this.circle(target, target.radius, '#28211aaa', [5, 4]);
        this.circle(
          target,
          target.radius,
          target.enemyHeld ? '#ff4d4b' : accent,
          target.enemyHeld ? [] : [9, 6],
        );
        const compact = this.view.w < 720 || !close;
        const letter = target.goal ? '⇥' : String.fromCharCode(65 + target.index);
        const reclaim = target.enemyHeld && !target.contested && target.guard >= 0;
        const label = close && target.enemyHeld ? (reclaim ? 'Retaking ' : 'Enemy · ') + letter : letter;
        this.caption(
          q,
          label + (compact ? '' : '   ' + target.name),
          target.enemyHeld ? '#fff4cf' : accent,
          target.enemyHeld ? '#762c24f2' : undefined,
        );
        a.fillStyle = '#0a162a';
        a.fillRect(q.x - 32, q.y + 12, 64, 4);
        a.fillStyle = accent;
        a.fillRect(q.x - 32, q.y + 12, 64 * target.progress, 3);
        if (target.occupation) {
          a.fillStyle = '#391e22';
          a.fillRect(q.x - 32, q.y + 16, 64, 5);
          a.fillStyle = '#ff6454';
          a.fillRect(q.x + 32 - 64 * target.occupation, q.y + 17, 64 * target.occupation, 3);
          if (target.enemyHeld) this.enemyFlag(origin);
        }
      }
    }
    if (b.sortie.marked) {
      const pt = b.sortie.target;
      this.circle(pt, b.objectiveSite.kind === 'screen' ? patrolRadius : RADIUS, '#f4ce78', [6, 4]);
      if (b.sortie.escort >= 0) {
        const at = b.sortie.rescue!.lead;
        this.circle(at,2.4,'#ffde84',[3,4]);
        this.stroke(
          [this.view.screen(at.x, at.z, 1.85), this.view.screen(pt.x, pt.z, 0.3)],
          '#ffde84',
          1.7,
          [5, 6],
        );
      }
      const q = this.view.screen(pt.x, pt.z, 0.26);
      const f = b.sortie.fraction;
      a.setLineDash([]);
      a.fillStyle = '#152335ca';
      a.beginPath();
      a.arc(q.x, q.y, 15, 0, Math.PI * 2);
      a.fill();
      a.strokeStyle = '#fdd887';
      a.lineWidth = 3;
      a.beginPath();
      a.arc(q.x, q.y, 15, -Math.PI * 0.5, Math.PI * (2 * f - 0.5));
      a.stroke();
      a.fillStyle = '#ffde84';
      a.textAlign = 'center';
      a.font = '600 15px Marche';
      a.fillText(g.fighting ? b.sortie.pin : '★', q.x, q.y + 5);
    }
    for (const m of g.preview) {
      const s = b.squads[m.id];
      this.ghost(m.to, s.men.length, '#c8ffe7');
      const face = this.view.screen(m.to.x, m.to.z, 0.3);
      const arrow = [pointAt(m.to, -0.8, -1), pointAt(m.to, 0, -2.8), pointAt(m.to, 0.8, -1)];
      const corners = arrow.map((p) => this.view.screen(p.x, p.z, 0.32));
      this.stroke([...corners, face], '#0e3739', 1.4, [], '#baffdb');
      const reach =
        s.reach +
        (s.highGround ? -3.5 : 0) +
        (signalHills[b.map].some((h) => Math.hypot(m.to.x - h.x, m.to.z - h.z) < heightsRadius) ? 3.5 : 0);
      if (g.preview.length < 3) this.circle(m.to, reach, '#14645fc7', [6, 5]);
      if (g.showSupport && m.id === g.id) this.circle(m.to, commandRadius, '#247572', [5, 3]);
      this.stroke([this.view.screen(s.at.x, s.at.z), this.view.screen(m.to.x, m.to.z)], '#be8526', 2, [6, 4]);
    }
    const lead = g.preview[0];
    if (lead?.anchor && b.squads[lead.id].men.length) {
      const head = slot(lead.to, 0, b.squads[lead.id].men.length);
      const pin = this.view.screen(head.x, head.z, 0.04),
        origin = this.view.screen(lead.anchor.x, lead.anchor.z, 0.04);
      const limited = Math.hypot(pin.x - origin.x, pin.y - origin.y) > 2;
      if (limited) this.stroke([origin, pin], '#edaf4d', 2, [4, 4]);
      const x = Math.round(pin.x),
        y = Math.round(pin.y);
      a.fillStyle = '#142841';
      a.fillRect(x - 6, y - 6, 13, 13);
      a.fillStyle = limited ? '#ff9745' : '#ffe178';
      a.fillRect(x - 4, y - 4, 9, 9);
      a.fillStyle = '#283d45';
      a.fillRect(x - 1, y - 1, 3, 3);
      const n = b.squads[lead.id].men.length, files = Math.min(n, lead.to.files);
      this.caption({ x: clamp(x, 92, this.view.w - 92), y: clamp(y - 24, 62, this.view.h - 70) },
        files + (files === 1 ? ' file' : ' files') + ' × ' + Math.ceil(n / files) + ' ranks', '#c8ffe7');
    }
    if (g.marquee) {
      const p = g.marquee;
      a.strokeStyle = '#fff4cc';
      a.setLineDash([]);
      a.lineWidth = 1.6;
      a.fillStyle = '#ecc16633';
      a.fillRect(p.x, p.y, p.w, p.h);
      a.strokeRect(p.x, p.y, p.w, p.h);
    }
    if (g.tool && g.pointer) this.construction(g);
    if (b.ice && !g.tool && !g.watch && !g.aimOrder) {
      for (const s of g.group)
        if (s.groundTarget)
          this.circle(s.groundTarget, impactRadius(s.groundTarget.crew.gun ?? g.c.companies[s.id].arm) * (s.groundTarget.incendiary ? burstScale('incendiary') : 0.88), '#ffcc68', [4, 3]);
      const p = g.pointer;
      if (p && !g.hoverEnemy && !g.hoverMan && !g.preview.length && b.ice.intact(p.x, p.z)) {
        const batteries =
          g.fighting && g.group.length && g.group.every((s) => b.guns.calibre(s));
        if (batteries)
          this.circle(
            p,
            Math.min(4.3, impactRadius(b.guns.calibre(g.group[0])!) * 0.88),
            '#d5f7ff',
            [6, 4],
          );
        const pos = this.view.screen(p.x, p.z, 0.12);
        this.caption(
          { x: pos.x, y: pos.y - 32 },
          batteries ? 'Right-click to break ice · Drag to move' : 'Thin ice · Passable until broken',
          '#d4f8ff',
        );
      }
    }
    if (g.fighting) {
      if (b.breachSite) {
        const p = b.breachSite;
        this.circle(p, 3.4 + 0.15 * Math.sin(b.time * 7), '#f87d61', [5, 3]);
        const pos = this.view.screen(p.x, p.z, 2.94);
        a.fillStyle = '#471827eb';
        a.fillRect(pos.x - 62, pos.y - 11, 124, 23);
        a.fillStyle = '#ffceb2';
        a.font = '600 14px Marche';
        a.textAlign = 'center';
        a.fillText('RISING  ·  ' + p.count + ' IN ' + Math.ceil(p.time) + 's', pos.x, pos.y + 5);
      }
      const priority = new Set(g.group.map((s) => s.marked));
      for (const m of b.mobs) {
        if (m.kind === 'lost' || m.kind === 'runner') continue;
        if (m.kind === 'hollow' && g.hoverEnemy !== m && !priority.has(m) && this.view.width >= 60) continue;
        // Keep the silhouette of a large column readable at command zoom.
        if (
          m.kind !== 'marshal' &&
          g.hoverEnemy !== m &&
          !priority.has(m) &&
          !(m.hit > 0 || (m.health < m.max && this.view.width < 60))
        )
          continue;
        const p = this.view.screen(
          m.x,
          m.z,
          (m.lift ?? 0) + (m.kind === 'marshal' ? 5.52 : m.kind === 'brute' ? 3.34 : 2.95),
        );
        if (m.kind === 'marshal') {
          a.fillStyle = '#1f101be3';
          a.fillRect(p.x - 51, p.y - 28, 102, 22);
          a.textAlign = 'center';
          a.fillStyle = '#ffe0a2';
          a.font = '600 15px Marche';
          a.fillText('THE MARSHAL', p.x, p.y - 12);
          a.fillRect(p.x - 48, p.y - 4, (96 * m.health) / m.max, 4);
          continue;
        }
        a.fillStyle = '#210f18';
        a.fillRect(p.x - 13, p.y - 3, 26, 5);
        a.fillStyle = m.kind === 'brute' ? '#f46c49' : m.kind === 'hollow' ? '#e8ad5b' : '#e753aa';
        a.fillRect(p.x - 12, p.y - 2, (24 * m.health) / m.max, 3);
      }
      for (const site of b.base) {
        if (site.life <= 0 || site.life === site.max) continue;
        const p = this.view.screen(site.x, site.z, site.id === 'guard' ? 5.55 : 3.73);
        a.fillStyle = '#181925';
        a.fillRect(p.x - 24, p.y, 48, 6);
        a.fillStyle = site.life > site.max * 0.4 ? '#ffcd68' : '#f76045';
        a.fillRect(p.x - 23, p.y + 1, (46 * site.life) / site.max, 4);
      }
      for (const w of b.c.works) {
        if (w.life <= 0 || w.life === w.max) continue;
        const p = this.view.screen(w.x, w.z, 2.3);
        a.fillStyle = '#1b1d20';
        a.fillRect(p.x - 17, p.y - 3, 34, 5);
        a.fillStyle = '#f2ba63';
        a.fillRect(p.x - 16, p.y - 2, (32 * w.life) / w.max, 3);
      }
    }
  }
}
