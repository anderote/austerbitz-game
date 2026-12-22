import anthem from './music/marseillaise.mp3';
import song from './music/depart.mp3';
import dance from './music/carmagnole.mp3';
import march from './music/ira.mp3';
import vigil from './music/veille.mp3';
import marengo from './music/marengo.mp3';
import fanchon from './music/fanchon.mp3';
import juillet from './music/juillet.mp3';
import oignon from './music/oignon.mp3';
import rosette from './music/rosette.mp3';
import bivouac from './music/bivouac.mp3';
import veillons from './music/veillons.mp3';
import dunois from './music/dunois.mp3';
import cadet from './music/cadet.mp3';
import malbrough from './music/malbrough.mp3';
import lune from './music/lune.mp3';
import tambours from './music/tambours.mp3';
import peupliers from './music/peupliers.mp3';
import cantine from './music/cantine.mp3';
import appel from './music/appel.mp3';
import eclaireurs from './music/eclaireurs.mp3';
import hussards from './music/hussards.mp3';
import redoute from './music/redoute.mp3';
import cendres from './music/cendres.mp3';
import lettre from './music/lettre.mp3';
import dniepr from './music/dniepr.mp3';
import route from './music/route.mp3';
import clochers from './music/clochers.mp3';
import medyn from './music/medyn.mp3';
import ponts from './music/ponts.mp3';
import type { Dispatch } from './career';
import type { Preferences, Session } from './state';

const clock = (seconds: number) => Math.floor(seconds / 60) + ':' + String(seconds % 60).padStart(2, '0');
// Indices are stored in the player's preferences. New pieces go at the end.
export const pieces = [
  {
    title: 'La Marseillaise',
    author: 'Claude Joseph Rouget de Lisle',
    source: anthem,
    bpm: 108,
    seconds: 89,
  },
  {
    title: 'Le Chant du départ',
    author: 'Étienne Nicolas Méhul',
    source: song,
    bpm: 119,
    seconds: 93,
  },
  {
    title: 'La Carmagnole',
    author: 'Traditional · 6/8',
    source: dance,
    bpm: 96,
    seconds: 59,
  },
  {
    title: 'Ah ! Ça ira',
    author: 'Bécourt · Le Carillon national',
    source: march,
    bpm: 109,
    seconds: 58,
  },
  {
    title: 'Veillée de Borodino',
    author: 'Variations on Gossec',
    source: vigil,
    bpm: 68,
    seconds: 87,
  },
  {
    title: 'Marche de Marengo',
    author: 'Marche consulaire · Variations',
    source: marengo,
    bpm: 98,
    seconds: 77,
  },
  {
    title: 'Fanchon',
    author: 'Traditional · Chanson à boire',
    source: fanchon,
    bpm: 122,
    seconds: 79,
  },
  {
    title: 'Le Chant du 14 juillet',
    author: 'François-Joseph Gossec · Variations',
    source: juillet,
    bpm: 87,
    seconds: 90,
  },
  {
    title: 'Chanson de l’oignon',
    author: 'Traditional · 6/8 and 2/4',
    source: oignon,
    bpm: 106,
    seconds: 63,
  },
  {
    title: 'Les sables de Rosette',
    author: 'Original · Army of the Orient',
    source: rosette,
    bpm: 99,
    seconds: 82,
  },
  {
    title: 'Au bivouac',
    author: 'Original · Evening waltz',
    source: bivouac,
    bpm: 81,
    seconds: 84,
  },
  {
    title: 'Veillons au salut de l’Empire',
    author: 'Nicolas Dalayrac · Variations',
    source: veillons,
    bpm: 92,
    seconds: 86,
  },
  {
    title: 'Partant pour la Syrie',
    author: 'Hortense de Beauharnais · Romance',
    source: dunois,
    bpm: 104,
    seconds: 99,
  },
  { title: 'Cadet Rousselle', author: 'Traditional · 6/8', source: cadet, bpm: 104, seconds: 67 },
  {
    title: 'Malbrough s’en va-t-en guerre',
    author: 'Traditional · Waltz variations',
    source: malbrough,
    bpm: 131,
    seconds: 82,
  },
  { title: 'Au clair de la lune', author: 'Traditional · Nocturne', source: lune, bpm: 79, seconds: 109 },
  {
    title: 'Les tambours du régiment',
    author: 'Original · Pas redoublé',
    source: tambours,
    bpm: 116,
    seconds: 77,
  },
  { title: 'Sous les peupliers', author: 'Original · Camp waltz', source: peupliers, bpm: 86, seconds: 86 },
  {
    title: 'La veillée des cantinières',
    author: 'Original · Country dance',
    source: cantine,
    bpm: 92,
    seconds: 70,
  },
  { title: 'Premier appel', author: 'Original · Muster for horns', source: appel, bpm: 96, seconds: 92 },
  {
    title: 'Les éclaireurs',
    author: 'Original · Side drum and fife',
    source: eclaireurs,
    bpm: 109,
    seconds: 68,
  },
  {
    title: 'La charge des hussards',
    author: 'Original · Cavalry gallop',
    source: hussards,
    bpm: 119,
    seconds: 67,
  },
  { title: 'La redoute', author: 'Original · Battle march', source: redoute, bpm: 122, seconds: 89 },
  { title: 'La nuit des cendres', author: 'Original · Sarabande', source: cendres, bpm: 69, seconds: 96 },
  { title: 'La lettre', author: 'Original · Homeward air', source: lettre, bpm: 78, seconds: 88 },
  { title: 'Au bord du Dniepr', author: 'Original · River dance', source: dniepr, bpm: 96, seconds: 84 },
  { title: 'La route de Smolensk', author: 'Original · Column calls', source: route, bpm: 102, seconds: 96 },
  {
    title: 'Sous les clochers',
    author: 'Original · Alarm in G minor',
    source: clochers,
    bpm: 112,
    seconds: 88,
  },
  {
    title: 'Les chasseurs de Medyn',
    author: 'Original · Pursuit in 6/8',
    source: medyn,
    bpm: 123,
    seconds: 64,
  },
  { title: 'Les ponts de la Bérézina', author: 'Original · Winter air', source: ponts, bpm: 74, seconds: 99 },
].map((p) => ({ ...p, time: clock(p.seconds) }));
export const programme = {
  title: 'Follow the campaign',
  author: 'Music changes with the scene · ' + pieces.length + ' pieces',
  time: clock(pieces.reduce((n, p) => n + p.seconds, 0)),
};
const openings = [0, 11, 21, 2, 16, 1, 5, 22, 21, 0, 7, 1, 3, 22, 1, 21, 3, 7, 22, 5, 16, 2, 11, 21];
const campPieces = [17, 14, 18, 6, 10, 13, 15, 8];
export function openingCue(
  day: number,
  field?: Pick<Dispatch, 'chapter' | 'name' | 'index' | 'type'>,
  camp = false,
) {
  if (field?.chapter === 'russia') {
    if (camp) return [25, 17, 18, 10, 6, 15, 25, 13, 10, 24, 15, 29][field.index] ?? 25;
    return [27, 5, 28, 4, 26, 27, 22, 28, 23, 4, 27, 29][field.index] ?? 26;
  }
  if (camp) return field?.name === 'Borodino' ? 10 : (campPieces[(day - 1) % campPieces.length] ?? 10);
  if (field?.name === 'Jemappes') return 11;
  if (field?.name === 'Austerlitz') return 16;
  if (field?.name === 'Acre' || field?.name === 'El Arish') return 12;
  if (field?.name === 'Marengo') return 5;
  if (field?.name === 'Borodino' || field?.name === 'Waterloo') return 4;
  if (field?.chapter === 'egypt' && (field.index === 0 || field.name === 'The Pyramids' || field.index === 6))
    return 9;
  if (field?.type === 'Ice') return 4;
  return openings[(day - 1) % openings.length] ?? 0;
}

// Order within the section is deliberate. A new posting changes the opening,
// and a return to a section continues where that section left off. The score
// is independent of the simulation's pseudo-random stream and game speed.
const sets = {
  Title: [0, 7, 12, 1, 11],
  'Campaign map': [12, 11, 7, 14, 1],
  Camp: campPieces,
  Deployment: [19, 20, 7, 12, 11],
  Battle: [22, 0, 5, 21, 16, 2, 1, 3],
  'Army of the Orient': [9, 21, 12, 22, 5, 16],
  'Dead March': [23, 4, 22, 16, 21],
  'After action': [24, 7, 15, 10, 11],
  Retreat: [4, 23, 24, 15],
};
export type Venue = keyof typeof sets;
// Arrangement for the eastbound march and the homeward column. Keep the
// first 25 track numbers intact when loading a favourite from an older save.
const russianSets: Partial<Record<Venue, number[]>> = {
  'Campaign map': [26, 25, 7, 24, 29],
  Camp: [25, 10, 17, 6, 15, 18, 13],
  Deployment: [26, 19, 20, 11, 7],
  Battle: [22, 27, 28, 16, 21, 5, 4],
  'Dead March': [23, 27, 4, 22, 29],
  'After action': [24, 29, 15, 25, 10],
  Retreat: [29, 4, 23, 24],
};
type Field = Parameters<typeof openingCue>[1];
export type Programme = { where: Venue; tracks: readonly number[] };
export function venue(
  g: Pick<Session, 'b' | 'c' | 'panel' | 'fromCamp' | 'campReview'> &
    Partial<Pick<Session, 'journalFrom' | 'registerFrom' | 'plateFrom'>>,
  field?: Field,
): Venue {
  if (g.b.state === 'over' || g.panel === 'report' || g.c.status !== 'camp')
    return g.c.status === 'defeat' ? 'Retreat' : 'After action';
  if (g.b.state === 'fight') {
    if (!g.b.plan.regiments.some((n) => n > 0)) return 'Dead March';
    if (field?.chapter === 'egypt') return 'Army of the Orient';
    return 'Battle';
  }
  const fromMap =
    (g.panel === 'journal' && g.journalFrom === 'road') ||
    (g.panel === 'army-roll' && g.registerFrom === 'road') ||
    (g.panel === 'plate' && g.plateFrom === 'journal' && g.journalFrom === 'road');
  if (g.panel === 'road' || g.panel === 'march' || g.panel === 'trace' || fromMap) return 'Campaign map';
  if (g.panel === 'base' || g.fromCamp || g.campReview) return 'Camp';
  return 'Deployment';
}

let last: { where: Venue; day: number; field?: Field; score: Programme } | undefined;
export function programmeFor(where: Venue, day = 1, field?: Field): Programme {
  if (last && last.where === where && last.day === day && last.field === field) return last.score;
  const east = field?.chapter === 'russia';
  const list = (east && russianSets[where]) || sets[where];
  const posting = east ? field.index + 1 : day;
  const rotate = Math.max(0, posting - 1) % list.length;
  let start = list[rotate];
  if (where === 'Battle' || where === 'Camp') start = openingCue(posting, field, where === 'Camp');
  if (where === 'Army of the Orient') {
    const overture = openingCue(posting, field);
    start = list.includes(overture) ? overture : list[(posting + 1) % list.length];
  }
  if (where === 'Dead March') start = day % 2 ? 23 : 4;
  if (where === 'After action') start = day % 3 ? 24 : 7;
  if (where === 'Retreat') start = day % 2 ? 4 : 23;
  if (where === 'Deployment' && field?.chapter === 'egypt') start = 19;
  if (east) {
    const i = field.index;
    if (where === 'Campaign map') start = i < 3 ? 7 : i < 6 ? 26 : i < 9 ? 24 : 29;
    if (where === 'Deployment') start = [26, 20, 19, 26, 20, 19, 26, 20, 19, 26, 11, 19][i] ?? 26;
    if (where === 'Dead March') start = i === 5 ? 27 : i === 11 ? 29 : i % 2 ? 23 : 4;
    if (where === 'After action') start = i === 11 ? 24 : i >= 8 ? 29 : i % 2 ? 24 : 15;
    if (where === 'Retreat') start = i >= 8 ? 29 : 4;
  }
  const alternatives = [...list.slice(rotate), ...list.slice(0, rotate)];
  const tracks = [start, ...alternatives.filter((x) => x !== start)];
  const score = { where, tracks };
  last = { where, day, field, score };
  return score;
}

export class Repertoire {
  private heard = new Map<Venue, { score: Programme; index: number }>();
  select(score: Programme, previous: number, step?: number) {
    const { where, tracks } = score;
    const recent = this.heard.get(where);
    const same = recent && tracks[0] === recent.score.tracks[0];
    const at = tracks.indexOf(step === undefined && same ? recent.index : previous);
    let next = step !== undefined ? Math.max(0, at) + step : same && at >= 0 ? at + 1 : 0;
    const wrap = (i: number) => tracks[((i % tracks.length) + tracks.length) % tracks.length];
    if (step === undefined && wrap(next) === previous) next++;
    const index = wrap(next);
    this.heard.set(where, { score, index });
    return index;
  }
}

// Only the current performance and a fading tail are live. The audio clock
// continues independently of frame rate, fast forward and the pause menu.
export class Music {
  private serial = 0;
  private score?: Programme;
  private active?: Programme;
  private order = new Repertoire();
  private change?: ReturnType<typeof setTimeout>;
  private request?: AbortController;
  private choice = -2;
  private level = -1;
  private bus: GainNode;
  private current?: { source: AudioBufferSourceNode; gain: GainNode };
  index = -1;
  failed = false;
  constructor(
    private ctx: AudioContext,
    limiter: AudioNode,
    private prefs: Preferences,
  ) {
    this.bus = ctx.createGain();
    this.bus.gain.value = 0;
    this.bus.connect(limiter);
  }
  private disconnect(voice: { source: AudioBufferSourceNode; gain: GainNode }) {
    voice.source.onended = null;
    voice.source.disconnect();
    voice.gain.disconnect();
  }
  private release() {
    const old = this.current;
    this.current = undefined;
    if (!old) return;
    const at = this.ctx.currentTime;
    old.source.onended = () => this.disconnect(old);
    old.gain.gain.setTargetAtTime(0, at, 0.18);
    old.source.stop(at + 1.08);
  }
  private async cue(index: number) {
    clearTimeout(this.change);
    this.change = undefined;
    this.request?.abort();
    this.request = undefined;
    this.active = index < 0 ? undefined : this.score;
    const generation = ++this.serial;
    this.failed = false;
    this.index = index < 0 ? -1 : index;
    if (index < 0) {
      this.release();
      return;
    }
    try {
      this.request = new AbortController();
      const response = await fetch(pieces[index].source, { signal: this.request.signal });
      if (!response.ok) throw Error('Score unavailable');
      const raw = await response.arrayBuffer();
      if (this.serial !== generation) return;
      this.request = undefined;
      const audio = await this.ctx.decodeAudioData(raw);
      if (this.serial !== generation) return;
      const fade = this.current ? 0.18 : 0.075;
      this.release();
      const gain = this.ctx.createGain(),
        source = this.ctx.createBufferSource();
      const at = this.ctx.currentTime + 0.035;
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, at, fade);
      source.buffer = audio;
      source.connect(gain);
      gain.connect(this.bus);
      source.loop = this.choice >= 0;
      source.onended = () => {
        this.disconnect({ source, gain });
        if (this.current?.source === source) this.current = undefined;
        if (this.serial !== generation || this.change !== undefined || !this.score || this.choice !== -1)
          return;
        void this.cue(this.order.select(this.score, index, 1));
      };
      source.start(at);
      this.current = { source, gain };
    } catch {
      if (this.serial !== generation) return;
      this.failed = true;
      this.release();
    }
  }
  step(delta: number, score: Programme) {
    const repeat = this.prefs.piece >= 0;
    const index = repeat
      ? (this.prefs.piece + delta + pieces.length) % pieces.length
      : this.order.select(score, this.index, delta);
    if (repeat) this.prefs.piece = index;
    this.choice = this.prefs.piece;
    this.score = score;
    void this.cue(index);
  }
  update(score: Programme, paused: boolean, external = false) {
    const p = this.prefs;
    const song = p.sound && p.music && !external ? p.piece : -2;
    const previous = this.score;
    this.score = score;
    const switchScene = previous?.where !== score.where || previous.tracks[0] !== score.tracks[0];
    if (song !== this.choice) {
      this.choice = song;
      void this.cue(song === -1 ? this.order.select(score, this.index) : song);
    } else if (song === -1 && switchScene) {
      // Flipping through the order book must not decode a whole performance.
      // Commit a transition only if the player actually stays in the scene.
      clearTimeout(this.change);
      this.change = undefined;
      if (!this.current || this.active?.where !== score.where || this.active.tracks[0] !== score.tracks[0])
        this.change = setTimeout(() => void this.cue(this.order.select(score, this.index)), 550);
    }
    const level = song === -2 ? 0 : ((paused ? 0.34 : 0.59) * p.musicLevel) / 100;
    if (this.level !== level) {
      this.level = level;
      this.bus.gain.setTargetAtTime(level, this.ctx.currentTime, 0.056);
    }
  }
}
