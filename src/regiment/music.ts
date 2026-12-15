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
import type { Dispatch } from './career';
import type { Preferences } from './state';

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
].map((p) => ({ ...p, time: clock(p.seconds) }));
export const programme = {
  title: 'Campaign',
  author: 'Play all ' + pieces.length + ' in sequence',
  time: clock(pieces.reduce((n, p) => n + p.seconds, 0)),
};
const openings = [0, 11, 13, 2, 16, 1, 5, 8, 14, 0, 7, 12, 3, 4, 1, 6, 3, 7, 8, 5, 16, 2, 11, 13];
const campPieces = [10, 14, 15, 6, 10, 13, 15, 12];
export function openingCue(
  day: number,
  field?: Pick<Dispatch, 'chapter' | 'name' | 'index' | 'type'>,
  camp = false,
) {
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

// Pre-rendered instrumental performances use the audio clock. The field can
// slow down, run at double speed or change frame rate without shifting pitch.
export class Music {
  private serial = 0;
  private opening = -1;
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
  private release() {
    const old = this.current;
    this.current = undefined;
    if (!old) return;
    const at = this.ctx.currentTime;
    old.source.onended = null;
    old.gain.gain.cancelScheduledValues(at);
    old.gain.gain.setTargetAtTime(0, at, 0.068);
    old.source.stop(at + 0.36);
  }
  private async cue(index: number) {
    const generation = ++this.serial;
    this.failed = false;
    this.index = index;
    if (index < 0) {
      this.release();
      return;
    }
    try {
      const response = await fetch(pieces[index].source);
      if (!response.ok) throw Error('Score unavailable');
      const raw = await response.arrayBuffer();
      if (this.serial !== generation) return;
      const audio = await this.ctx.decodeAudioData(raw);
      if (this.serial !== generation) return;
      this.release();
      const gain = this.ctx.createGain(),
        source = this.ctx.createBufferSource();
      const at = this.ctx.currentTime + 0.035;
      gain.gain.value = 0;
      gain.gain.setTargetAtTime(1, at, 0.075);
      source.buffer = audio;
      source.connect(gain);
      gain.connect(this.bus);
      source.loop = this.choice >= 0;
      source.onended = () => {
        if (this.serial !== generation) return;
        this.current = undefined;
        void this.cue((index + 1) % pieces.length);
      };
      source.start(at);
      this.current = { source, gain };
    } catch {
      if (this.serial !== generation) return;
      this.failed = true;
      this.release();
    }
  }
  step(delta: number, opening: number) {
    const repeat = this.prefs.piece >= 0;
    const current = this.index >= 0 ? this.index : repeat ? this.prefs.piece : opening;
    const index = (current + delta + pieces.length) % pieces.length;
    if (repeat) this.prefs.piece = index;
    this.choice = this.prefs.piece;
    this.opening = opening;
    void this.cue(index);
  }
  update(opening: number, paused: boolean, external = false) {
    const p = this.prefs;
    const song = p.sound && p.music && !external ? p.piece : -2;
    if (song !== this.choice || (opening !== this.opening && song === -1)) {
      this.choice = song;
      void this.cue(song === -1 ? opening : song);
    }
    this.opening = opening;
    const level = song === -2 ? 0 : ((paused ? 0.34 : 0.59) * p.musicLevel) / 100;
    if (this.level !== level) {
      this.level = level;
      this.bus.gain.setTargetAtTime(level, this.ctx.currentTime, 0.056);
    }
  }
}
