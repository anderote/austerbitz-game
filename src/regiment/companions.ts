import type { Battle, Man, Squad } from './battle';
import type { Soldier } from './regiment';
import { award, type Citation } from './distinctions';
import { commandRadius } from './quartermaster';
import { clamp, dist2, ranks } from './world';

export const events = [
  'command',
  'drum',
  'gun',
  'loss',
  'rivalry',
  'partners',
  'veteran',
  'standard',
] as const;
export type Mention = {
  kind: (typeof events)[number];
  who: number;
  other?: number;
  company: number;
  value: number;
  at: number;
  served: number;
  wounds: number;
};

// Contiguous postings occupy a single pair of integers, even after a
// hundred battles. Leave gaps for time in hospital, camp, or the Guard.
export function recordField(m: Soldier, day: number) {
  const ranges = ((m.personal ??= {}).fields ??= []);
  const end = ranges.at(-1) ?? 0;
  if (day <= end) return;
  if (day === end + 1 && ranges.length) ranges[ranges.length - 1] = day;
  else ranges.push(day, day);
}
export function foughtAt(m: Soldier, day: number) {
  const ranges = m.personal?.fields ?? [];
  for (let i = 0; i < ranges.length; i += 2) {
    if (day < ranges[i]) return false;
    if (day <= ranges[i + 1]) return true;
  }
  return false;
}

function bond(a: Soldier, b: Soldier, day: number) {
  const rival = a.home !== b.home && ((a.id + b.id + day) % 5 === 0 || a.trait === b.trait);
  for (const [m, other] of [
    [a, b],
    [b, a],
  ]) {
    const p = (m.personal ??= {});
    p.peer = other.id;
    p.since = day;
    if (rival) p.rival = true;
  }
  return rival;
}

export class FieldStories {
  private entries = new Map<string, Mention>();
  private drums = new Map<Soldier, number>();
  constructor(private readonly b: Battle) {}
  private note(kind: Mention['kind'], m: Soldier, value: number, other?: Soldier) {
    const key = kind + '/' + m.company;
    const previous = this.entries.get(key);
    if (previous && value <= previous.value) return;
    this.entries.set(key, {
      kind,
      who: m.id,
      other: other?.id,
      company: m.company,
      value,
      at: Math.floor(this.b.time),
      served: m.served,
      wounds: m.wounds,
    });
  }
  relieve(s: Squad, old: Man) {
    const best = s.men
      .filter(
        (p) =>
          p.hp > 0 && !p.fled && p.man.role === 'sergeant' && !p.gun && dist2(s.at, p) <= commandRadius ** 2,
      )
      .sort((a, b) => b.man.xp - a.man.xp || a.man.id - b.man.id)[0];
    if (!best || best === old || s.routing) return;
    s.acting = best;
    s.morale = Math.min(100, s.morale + 4);
    this.note('command', best.man, s.men.filter((p) => p.hp > 0).length, old.man);
    this.b.message('Sgt. ' + best.man.name + ' takes command of ' + ranks[s.id]);
  }
  rally(s: Squad) {
    const drummer = s.men.find(
      (m) => m.man.role === 'drummer' && m.hp > 0 && !m.fled && dist2(s.at, m) <= commandRadius ** 2,
    );
    if (!drummer) return;
    const n = s.men.filter((m) => m.hp > 0 && !m.fled).length;
    this.drums.set(drummer.man, Math.max(n, this.drums.get(drummer.man) ?? 0));
    this.note('drum', drummer.man, n);
  }
  gun(p: Man) {
    if (!p.wing) this.note('gun', p.man, 1);
  }
  standard(p: Man, number: number) {
    if (!p.wing) this.note('standard', p.man, number);
  }

  finish(r: Citation, won: boolean) {
    const b = this.b,
      c = b.c;
    if (c.route?.replay) return;
    const present = new Map(b.men.map((p) => [p.man.id, p]));
    for (const [m, n] of this.drums) if (won && n >= 20) award(c, m, 'cadence', r);
    const posts = new Map<number, Soldier[]>();
    for (const p of present.values()) {
      const m = p.man;
      recordField(m, c.night);
      if (won && m.served === 12 && !m.fallen) this.note('veteran', m, m.kills);
      const peer = m.personal?.peer;
      if (peer !== undefined) {
        const q = present.get(peer);
        if (!q || q.man.company !== m.company || m.fallen) continue;
        if (q.man.fallen) {
          if (!m.personal?.rival) {
            m.morale = Math.max(30, m.morale - 6);
            this.note('loss', m, m.served, q.man);
          }
        } else if (m.personal?.rival) {
          if (p.kills > q.kills) {
            m.morale = clamp(m.morale + 4, 30, 100);
            this.note('rivalry', m, p.kills, q.man);
          }
        } else if (q.hp > 0 && p.hp > 0) m.morale = Math.min(100, m.morale + 3);
        continue;
      }
      if (
        !won ||
        m.personal?.detached === c.night ||
        m.fallen ||
        p.hp <= 0 ||
        m.served < 2 ||
        !foughtAt(m, c.night - 1) ||
        p.fled
      )
        continue;
      if (!posts.has(m.company)) posts.set(m.company, []);
      posts.get(m.company)!.push(m);
    }
    // Stable muster order. Don't change a relationship on transfer or
    // replace the dead with a new partner. No additional combat RNG.
    for (const men of posts.values()) {
      men.sort((a, b) => a.id - b.id);
      for (let i = 1; i < men.length; i += 2) {
        const a = men[i - 1],
          other = men[i];
        if (!bond(a, other, c.night)) this.note('partners', a, a.served, other);
      }
    }
    const priority = ['drum', 'command', 'gun', 'loss', 'standard', 'veteran', 'partners', 'rivalry'];
    const chosen: Mention[] = [];
    const known = new Set<number>();
    // Each commander receives a separate page when the combined army
    // hands the reports back to the two original saves.
    for (const seat of c.wing ? [0, 1] : [0]) {
      const start = chosen.length;
      for (const kind of priority) {
        const first = [...this.entries.values()]
          .filter(
            (e) =>
              e.kind === kind && !known.has(e.who) && (!c.wing || Number(e.company >= c.wing.split) === seat),
          )
          .sort((a, b) => b.value - a.value || a.at - b.at || a.who - b.who)[0];
        if (!first) continue;
        const m = present.get(first.who)?.man;
        if (!m) continue;
        first.served = m.served;
        first.wounds = m.wounds;
        chosen.push(first);
        known.add(first.who);
        if (chosen.length - start === 4) break;
      }
    }
    if (chosen.length) r.mentions = chosen;
  }
}
