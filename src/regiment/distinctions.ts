import { events, type Mention } from './companions';
import type { Battle, Man, Squad } from './battle';
import type { Campaign, Company, Soldier } from './regiment';
import { battery, corps } from './units';
import { uniforms, type Rival } from './career';
import { ranks } from './world';

// Personal details are stable for existing muster books, including soldiers
// who joined before service decorations were introduced.
export const temperaments = {
  guardian: ['Protective', 'The company takes 5% less damage.'],
  stubborn: ['Unyielding', 'Casualties cause 8% less shock.'],
  restless: ['Restless', 'The company marches 5% faster.'],
  exacting: ['Exacting', 'The company recovers 5% faster between volleys.'],
  patient: ['Patient', 'The company regains stamina 15% faster at rest.'],
  magnetic: ['Magnetic', 'The company recovers 0.33 morale per second.'],
} as const;
export type Temperament = keyof typeof temperaments;
const temper = Object.keys(temperaments) as Temperament[];
export const temperament = (c: Campaign, m: Soldier) =>
  temper[((Math.imul(m.id, 91771) ^ c.seed) >>> 0) % temper.length];
export const scars = {
  limp: ['Old leg wound', '−7% personal movement speed, +4% health.'],
  eye: ['Scar over the eye', '−1 m of sight, +5% close combat power.'],
  arm: ['Stiff shoulder', '+6% time between volleys, +3% health.'],
  burn: ['Powder burns', '−4 accuracy, +6% close combat power.'],
  cheek: ['Cut cheek', 'Takes 5% less damage.'],
} as const;
export type Scar = keyof typeof scars;
const marks = Object.keys(scars) as Scar[];
export const medals = {
  cadence: ['Drummer’s Cross', 'Rallied twenty or more men in a company that was breaking.', '#ad6530'],
  valour: ['Cross of Valour', 'Mentioned in dispatches with at least 12 kills in one battle.', '#cb3528'],
  devotion: ['Medal of Devotion', 'Wounded on three occasions and still serving.', '#31649d'],
  campaign: ['Campaign Star', 'Survived twelve battles.', '#4e8358'],
  command: ['Golden Knot', 'Took command after a captain fell.', '#8a4571'],
  eagle: ['Eagle of the Regiment', 'Recovered enemy colours.', '#935d2f'],
  teacher: ['Instructor’s Medal', 'Trained twelve recruits after a transfer.', '#146766'],
  promise: ['Silver Laurel', 'Fulfilled a personal ambition.', '#634d9c'],
} as const;
export type Medal = keyof typeof medals;
export const honours = {
  unbroken: [
    'The Steady Line',
    5,
    'Win five battles with 60 kills or more without breaking.',
    '+0.25 morale per second.',
  ],
  roads: ['First on the Road', 3, 'Complete three optional missions.', '+6% march speed.'],
  survivors: [
    'The Returned',
    25,
    'Bring 25 patients back to the line during battles.',
    '+4 percentage points to wound survival.',
  ],
  veterans: ['The Old Hands', 2000, 'Earn 2,000 company kills.', '+4% power.'],
  flags: ['Keepers of the Eagle', 2, 'Bring home two captured standards.', '−5% damage taken.'],
  watch: ['Keep the Lamps', 3, 'Win three battles against the risen.', '+1 m sight.'],
} as const;
export type Legacy = keyof typeof honours;
export const distinctions = Object.keys(honours) as Legacy[];
export type Colours = {
  day: number;
  enemy: Rival;
  number: number;
  company: number;
  man: number;
  corrupt?: true;
  suit?: import('./spoils').Suit;
  grade?: import('./spoils').Worth;
  wave?: number;
  exchanged?: number;
};
export type Citation = {
  mentions?: Mention[];
  medals: number;
  scars: number;
  taught: number;
  captains: number[];
  earned: string[];
  colours: Colours[];
  heroes: number[];
  ribbons?: Partial<Record<number, Medal[]>>;
};
export type Personal = {
  fields?: number[];
  peer?: number;
  since?: number;
  rival?: true;
  scars?: Scar[];
  medals?: Medal[];
  detached?: number;
  mentor?: number;
  taught?: number;
  met?: number;
  predecessor?: number;
};
export function distinction(co: Company, k: Legacy) {
  return (co.record?.[k] ?? 0) >= honours[k][1];
}
export function ambition(c: Campaign, m: Soldier) {
  const id = ((Math.imul(m.id, 0x9e3779b1) >>> 0) + c.seed) % 6,
    co = c.companies[m.company];
  if (id === 0) return { text: 'See home again after 16 battles', earned: m.served, goal: 16 };
  if (id === 1)
    return { text: 'Earn three company honours', earned: Math.min(3, co.honours.length), goal: 3 };
  if (id === 2)
    return {
      text: 'Wear two decorations',
      earned: m.personal?.medals?.filter((k) => k !== 'promise').length ?? 0,
      goal: 2,
    };
  if (id === 3)
    return { text: 'Serve in a company that captures colours', earned: co.record?.flags ?? 0, goal: 1 };
  if (id === 4) return { text: 'Earn 90 XP in the field', earned: m.xp, goal: 90 };
  return { text: 'Bring home six victory ribbons', earned: co.ribbons, goal: 6 };
}
export function scar(m: Soldier, kind: Scar) {
  return !!m.personal?.scars?.includes(kind);
}
export function inscribeWound(c: Campaign, m: Soldier) {
  if (!c.route || !m.wounds) return;
  // Most wounds heal. A second wound always leaves a mark if the first did not.
  const h = (Math.imul(m.id ^ c.seed, 0x9e3779b1) + m.wounds * 2791 + c.night * 51) >>> 0;
  if ((m.personal?.scars?.length ?? 0) >= 2 || (m.wounds !== 2 && h % 5 >= 2)) return;
  const choices = marks.filter((k) => !scar(m, k));
  const k = choices[(h >>> 4) % choices.length];
  const journal = (m.personal ??= {});
  (journal.scars ??= []).push(k);
  m.deeds.push('Day ' + c.night + ' · ' + scars[k][0]);
  return k;
}
export const canMove = (c: Campaign, m: Soldier) =>
  !m.fallen &&
  m.returnDay <= c.night &&
  !m.aide &&
  m.role === 'private' &&
  (m.personal?.detached ?? 0) !== c.night;
export function veteran(c: Campaign, m: Soldier) {
  return canMove(c, m) && m.served >= 3 && m.xp >= (m.career ? 72 : 28);
}
export function novice(c: Campaign, company: number) {
  return c.roster
    .filter((m) => m.company === company && canMove(c, m) && m.xp < (m.career ? 28 : 10))
    .sort((a, b) => a.xp - b.xp || b.id - a.id)[0];
}
// Keep each kill on the company roll where it was earned. A soldier's
// personal record, wounds and decorations travel with him.
export function postSoldier(c: Campaign, p: Soldier, to: number, teacher = false) {
  const origin = c.companies[p.company];
  origin.past = (origin.past ?? 0) + p.kills - (p.postedKills ?? 0);
  p.postedKills = p.kills;
  p.company = to;
  const book = (p.personal ??= {});
  book.detached = c.night;
  if (teacher) book.mentor = c.night;
  p.deeds.push(
    'Day ' + c.night + ' · Transferred to ' + c.companies[to].name + (teacher ? ' as an instructor' : ''),
  );
}
export function exchange(c: Campaign, id: number, company: number) {
  const m = c.roster.find((p) => p.id === id),
    to = c.companies[company];
  if (
    !m ||
    !to ||
    c.status !== 'camp' ||
    !c.route ||
    !veteran(c, m) ||
    m.company === company ||
    corps(c.companies[m.company].arm) !== corps(to.arm)
  )
    return false;
  const learner = novice(c, company);
  if (!learner) return false;
  const old = m.company;
  postSoldier(c, m, company, true);
  postSoldier(c, learner, old);
  return true;
}
export const blankCitation = (): Citation => ({
  medals: 0,
  scars: 0,
  taught: 0,
  captains: [],
  earned: [],
  colours: [],
  heroes: [],
});
export function award(c: Campaign, m: Soldier, medal: Medal, r: Citation) {
  const history = (m.personal ??= {});
  const given = (history.medals ??= []);
  if (given.includes(medal)) return;
  given.push(medal);
  m.deeds.push('Day ' + c.night + ' · ' + medals[medal][0]);
  r.medals++;
  if (r.heroes.length < 6 && !r.heroes.includes(m.id)) r.heroes.push(m.id);
  if (r.heroes.includes(m.id)) {
    const rolls = (r.ribbons ??= {});
    (rolls[m.id] ??= []).push(medal);
  }
}

export function inheritCommand(c: Campaign, s: Squad, r: Citation) {
  const old = c.roster.find((m) => m.company === s.id && m.fallen === c.night && m.role === 'officer');
  if (!old || c.roster.some((m) => m.company === s.id && !m.fallen && m.role === 'officer')) return;
  const candidates = s.men
    .filter(
      (p) =>
        p.hp > 0 &&
        !p.man.fallen &&
        p.man.returnDay <= c.night &&
        (p.man.role === 'sergeant' || p.man.role === 'private') &&
        p.man.xp >= 12 &&
        (!battery(c.companies[s.id].arm) || p.man.aide),
    )
    .map((p) => p.man);
  const who = candidates.sort(
    (a, b) =>
      Number(b === s.acting?.man) - Number(a === s.acting?.man) ||
      Number(b.role === 'sergeant') - Number(a.role === 'sergeant') ||
      b.xp - a.xp ||
      a.id - b.id,
  )[0];
  if (!who) return;
  who.role = 'officer';
  (who.personal ??= {}).predecessor = old.id;
  who.deeds.push('Day ' + c.night + ' · Succeeded Captain ' + old.name);
  old.deeds.push('Day ' + c.night + ' · Command passed to ' + who.name);
  who.morale = 100;
  r.captains.push(who.id);
  award(c, who, 'command', r);
  return who;
}
export function mentorship(c: Campaign, s: Squad, r: Citation, report: { xp: number; advanced: number }) {
  const teachers = s.men.filter(
    (p) => p.hp > 0 && p.man.personal?.mentor && c.night - p.man.personal!.mentor! < 4,
  );
  if (!teachers.length) return;
  const pupils = s.men
    .filter((p) => p.hp > 0 && p.man.role === 'private' && p.man.xp < (p.man.career ? 28 : 10))
    .sort((a, b) => a.man.xp - b.man.xp || a.man.id - b.man.id);
  let i = 0;
  for (const { man: t } of teachers) {
    const history = t.personal!;
    for (const { man: m } of pupils.slice(i, i + 8)) {
      const threshold = m.career ? 28 : 10,
        extra = Math.min(4, threshold - m.xp);
      m.xp += extra;
      report.xp += extra;
      if (m.xp === threshold) report.advanced++;
      r.taught++;
      history.taught = (history.taught ?? 0) + 1;
      m.deeds.push('Day ' + c.night + ' · Drilled by ' + t.name + ' · +' + extra + ' XP');
    }
    if ((history.taught ?? 0) >= 12) award(c, t, 'teacher', r);
    i += 8;
  }
}
export function companyHistory(b: Battle, s: Squad, r: Citation) {
  const c = b.c,
    co = c.companies[s.id];
  const record = (co.record ??= {});
  const advance = (k: Legacy, n: number) => {
    if (!n || distinction(co, k)) return;
    const [name, goal] = honours[k];
    record[k] = Math.min(goal, (record[k] ?? 0) + n);
    if (record[k] === goal) {
      const text = ranks[s.id] + ' · ' + name;
      r.earned.push(text);
      co.honours.push(name + ' • Day ' + c.night);
    }
  };
  advance('unbroken', Number(s.kills >= 60 && !s.discipline.breaks));
  advance('roads', Number(s.id === b.heldBy));
  advance('survivors', s.kit.returned);
  advance('veterans', Math.max(0, s.merit - (record.veterans ?? 0)));
  advance('flags', r.colours.filter((q) => q.company === s.id).length);
  advance('watch', Number(b.risen > 0 || b.plan.regiments.every((n) => !n)));
}
export function decorate(c: Campaign, p: Man, r: Citation, star: number) {
  const m = p.man;
  if (m.id === star && p.kills >= 12) award(c, m, 'valour', r);
  if (r.colours.some((q) => q.man === m.id)) award(c, m, 'eagle', r);
  if (m.fallen) return;
  if (m.wounds >= 3) award(c, m, 'devotion', r);
  if (m.served >= 12) award(c, m, 'campaign', r);
  if (m.personal?.met) return;
  const a = ambition(c, m);
  if (a.earned >= a.goal) {
    (m.personal ??= {}).met = c.night;
    m.deeds.push('Day ' + c.night + ' · ' + a.text);
    award(c, m, 'promise', r);
    m.morale = Math.min(100, m.morale + 12);
  }
}
export function validService(c: Campaign) {
  const whole = (n: number, max = 1e8) => Number.isSafeInteger(n) && n >= 0 && n <= max;
  const day = (n?: number) => n === undefined || (whole(n, c.night) && n > 0);
  const all = c.guard?.away.length ? [...c.roster, ...c.guard.away] : c.roster;
  const ids = new Set(all.map((m) => m.id));
  const men = new Map(all.map((m) => [m.id, m]));
  const keys = (a: unknown[] | undefined, k: object, limit: number) =>
    a === undefined ||
    (Array.isArray(a) &&
      a.length <= limit &&
      new Set(a).size === a.length &&
      a.every((v) => typeof v === 'string' && Object.hasOwn(k, v)));
  let credit = 0,
    bank = 0;
  for (const m of all) {
    if (!whole(m.postedKills ?? 0, m.kills)) return false;
    credit += m.postedKills ?? 0;
    const p = m.personal;
    if (p === undefined) continue;
    if (
      !p ||
      typeof p !== 'object' ||
      Array.isArray(p) ||
      !keys(p.scars, scars, 2) ||
      !keys(p.medals, medals, Object.keys(medals).length) ||
      (p.fields !== undefined &&
        (!Array.isArray(p.fields) ||
          p.fields.length % 2 !== 0 ||
          p.fields.length > 2 * c.night ||
          !p.fields.every(
            (d, i, list) => whole(d, c.night) && d > 0 && (!i || d >= list[i - 1] + (i % 2 === 0 ? 1 : 0)),
          ))) ||
      (p.peer === undefined
        ? p.since !== undefined || p.rival !== undefined
        : p.peer === m.id ||
          !p.since ||
          !day(p.since) ||
          men.get(p.peer)?.personal?.peer !== m.id ||
          men.get(p.peer)?.personal?.since !== p.since ||
          men.get(p.peer)?.personal?.rival !== p.rival ||
          (p.rival !== undefined && p.rival !== true)) ||
      !day(p.detached) ||
      !day(p.met) ||
      !day(p.mentor) ||
      !whole(p.taught ?? 0) ||
      (p.predecessor !== undefined && (!ids.has(p.predecessor) || p.predecessor === m.id))
    )
      return false;
  }
  for (const co of c.companies) {
    if (!whole(co.past ?? 0) || !whole(co.standardXP ?? 0) || !whole(co.orderXP ?? 0)) return false;
    bank += co.past ?? 0;
    if (
      co.record !== undefined &&
      (!co.record ||
        typeof co.record !== 'object' ||
        Array.isArray(co.record) ||
        !Object.entries(co.record).every(
          ([k, v]) => Object.hasOwn(honours, k) && whole(v, honours[k as Legacy][1]),
        ))
    )
      return false;
  }
  if (credit !== bank) return false;
  return c.history.every((r) => {
    if (!r) return false;
    const a = r.citations;
    return (
      a === undefined ||
      (!!a &&
        [a.medals, a.scars, a.taught].every((n) => whole(n)) &&
        [a.captains, a.heroes].every((list) => Array.isArray(list) && list.every((id) => ids.has(id))) &&
        (a.ribbons === undefined ||
          (!!a.ribbons &&
            typeof a.ribbons === 'object' &&
            !Array.isArray(a.ribbons) &&
            Object.entries(a.ribbons).every(
              ([key, v]) => a.heroes.includes(Number(key)) && keys(v, medals, Object.keys(medals).length),
            ))) &&
        (a.mentions === undefined ||
          (Array.isArray(a.mentions) &&
            a.mentions.length <= (c.wing ? 8 : 4) &&
            a.mentions.every(
              (t) =>
                t &&
                events.includes(t.kind) &&
                ids.has(t.who) &&
                (t.other === undefined || (t.other !== t.who && ids.has(t.other))) &&
                whole(t.company, c.companies.length - 1) &&
                whole(t.value) &&
                whole(t.at) &&
                whole(t.served) &&
                whole(t.wounds),
            ))) &&
        Array.isArray(a.earned) &&
        a.earned.every((t) => typeof t === 'string' && t.length < 128) &&
        Array.isArray(a.colours) &&
        new Set(
          a.colours.map(
            (f) => f && [f.wave ?? 0, f.enemy, f.number, !!f.corrupt, f.suit ?? 'foot'].join('/'),
          ),
        ).size === a.colours.length &&
        a.colours.every(
          (f) =>
            f &&
            f.day === r.night &&
            typeof f.enemy === 'string' &&
            Object.hasOwn(uniforms, f.enemy) &&
            whole(f.number) &&
            whole(f.company, c.companies.length - 1) &&
            ids.has(f.man) &&
            (f.wave === undefined || (whole(f.wave) && f.wave > 0)) &&
            (f.suit === undefined || ['foot', 'horse', 'gun'].includes(f.suit)) &&
            (f.grade === undefined || (whole(f.grade, 3) && f.grade > 0)) &&
            (f.exchanged === undefined || (r.won && whole(f.exchanged, c.night) && f.exchanged >= r.night)) &&
            (f.corrupt === undefined || f.corrupt === true),
        ))
    );
  });
}
