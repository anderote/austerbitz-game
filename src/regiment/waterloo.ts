import type { Detachment } from './columns';
import type { FieldOrders } from './field-orders';
import type { ForwardLines } from './forward-lines';
import type { Feature } from './geography';
import type { FieldAction } from './named-actions';
import { dist2 } from './world';

// The three outposts, reverse slope and eastern march are part of one
// mobilisation. A hurried breakthrough can beat the march on Plancenoit.
export class Waterloo implements FieldAction {
  readonly batteries = 2;
  readonly reply = 105;
  readonly houses: Feature[] = [];
  private readonly horses: Detachment[] = [];
  private readonly east: Detachment[] = [];
  private readonly ridge: Detachment[] = [];
  private charged = false;
  private visible = false;
  private arrival = false;
  private joined = false;
  private reinforced = false;
  contact?: string;
  constructor(private o: FieldOrders) {}
  assigned(u: Detachment) {
    return u.cavalry;
  }
  deploy(lines: ForwardLines) {
    const { sites: p, posting } = this.o;
    const troops = lines.foot.slice();
    // Keep a Prussian vanguard in smaller chapter battles too. Give the
    // player's chosen farm first call on the available Allied infantry.
    const advance = troops.length >= 2 ? troops.pop() : undefined;
    const column = troops.length >= 6 ? troops.pop() : undefined;
    const posts = [
      {
        at: { x: -68, z: -48 },
        houses: [
          { x: -63, z: -36 },
          { x: -64, z: -46 },
        ],
      },
      {
        at: { x: -9, z: -88 },
        houses: [
          { x: -7, z: -76 },
          { x: -13, z: -85 },
        ],
      },
      {
        at: { x: 67, z: -98 },
        houses: [
          { x: 72, z: -85 },
          { x: 56, z: -83 },
        ],
      },
    ];
    for (const i of [posting, ...[0, 1, 2].filter((j) => j !== posting)]) {
      const post = posts[i],
        u = lines.post(troops.shift(), post.at);
      if (!u) break;
      for (const h of post.houses) lines.house(u, h, this.houses, 12);
    }
    // Wellington keeps his main body away from the French guns.
    for (const x of [-22, 21, -55, 57]) {
      const u = lines.post(troops.shift(), { x, z: -145 - Math.abs(x) * 0.13 });
      if (u) this.ridge.push(u);
    }
    const cavalry = lines.horse.slice();
    // Bülow's cavalry screen enters ahead of his infantry at the wood.
    if (cavalry.length > 1) {
      const scout = cavalry.pop()!;
      scout.rival = 'Prussian';
      lines.enter(scout, p.gate, 1, 3);
      this.east.push(scout);
    }
    for (const [i, u] of cavalry.entries()) {
      lines.post(u, { x: i ? 47 : -44, z: -134 });
      this.horses.push(u);
    }
    for (const [i, u] of lines.guns.entries()) {
      lines.post(u, { x: i % 2 ? 38 : -35, z: -120 - 6 * Math.floor(i / 2) });
    }
    for (const [i, u] of [advance, column].entries())
      if (u) {
        u.rival = 'Prussian';
        u.volleyTime = 8;
        lines.enter(u, i ? { x: p.gate.x + 13, z: p.gate.z } : p.gate, 1, 9 + 13 * i);
        this.east.push(u);
      }
    this.contact = 'Three farms screening the ridge';
  }
  update() {
    const { b, sites: p, index } = this.o;
    const reports = b.command?.scouts.contacts ?? [];
    if (!this.visible && (index || reports.some((c) => !c.routing && dist2(c, p.road) < 33 ** 2))) {
      this.visible = true;
      this.ridge.forEach((u, i) => {
        if (!u.retreat) u.post = { x: [-7, 18, -43, 49][i], z: -121 };
      });
      this.contact = 'Infantry on the crest';
      b.message('A second line is coming over the crest', true);
    }
    const column = reports
      .filter((c) => !c.routing && !c.guns && c.z < -72 && Math.abs(c.x) < 54)
      .sort((a, b) => a.z - b.z)[0];
    if (!this.charged && this.horses.length && column) {
      this.charged = true;
      this.contact = 'Heavy cavalry counterattacking';
      for (const u of this.horses) u.post = { x: column.x, z: column.z };
      b.message('Allied cavalry over the ridge · Form square', true);
    }
    if (!this.arrival && this.east.length && b.time >= 22) {
      this.arrival = true;
      this.contact = 'Prussians on the eastern road';
      b.message('Scouts report Prussians east of Plancenoit · Cover the village', true);
    }
    if (this.charged && !this.joined && this.horses.every((u) => u.retreat || u.size <= u.lost)) {
      this.contact = this.arrival ? 'Prussians on the eastern road' : 'Cavalry repulsed';
    }
    const near = this.east.find(
      (u) => !u.retreat && u.drill && u.drill.alive && dist2(u.drill.at, p.gate) < 49 ** 2,
    );
    if (!this.joined && near) {
      this.joined = true;
      this.contact = 'Prussians before Plancenoit';
      b.message('The Prussian vanguard has reached Plancenoit', true);
    }
    if (!this.reinforced && this.joined && !index) {
      this.reinforced = true;
      const reserves = this.ridge.slice(0, 2);
      for (const [i, u] of reserves.entries()) if (!u.retreat) u.post = { x: i ? 16 : -9, z: -115 };
      if (reserves.length) b.message('Wellington has had time to reinforce his centre', true);
    }
  }
}
