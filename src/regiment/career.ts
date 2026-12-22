import { pressure, studyOf } from './battlefields';
import { marches } from './march-routes';
import atlas from './dispatches.json';
import countries from './countries.json';
import type { MarchStage, Column } from './road';
import type { Weather, Sector } from './world';

// Each dispatch is a distinct stop on one fictional regiment's itinerary.
// Calendar dates describe the source battles, not the order of a simulation clock.
export const chapters = atlas;
export const dispatches = chapters.flatMap((c) => c.fields);
export type Dispatch = (typeof dispatches)[number];
// Raw IDs also key terrain, existing scripts and the edition embedded in
// old saves. New maps are appended here, then ordered by the itinerary.
export const allChapters = [...chapters, ...countries];
export const allFields = allChapters.flatMap((c): Dispatch[] => c.fields);
// The dispatch book has two different battlefields for the final day.
// Keep every previous ID stable, including the legacy Loire epilogue.
export const paris: Dispatch = {
  ...dispatches.at(-1)!,
  id: allFields.length,
  name: 'Paris · The Tuileries',
  date: 'Jul 1815',
  type: 'City',
  x: 2.33,
  y: 48.86,
  w: 352,
  h: 231,
  mission:
    'You won Waterloo. Bring the imperial eagle to the palace garden and hold the gates until the Guard passes in review.',
  reward:
    'Complete the victorious return to Paris and enter the regiment in the roll of the restored Empire.',
  layout: ['Tg===gT', 'cA.=.Ac', 'H.===.H', '==.=.==', 'TH===HT'],
};
allFields.push(paris);
export const theatre = (f: Dispatch) => allChapters.find((c) => c.key === f.chapter)!;
export const russianStart = chapters.find((c) => c.key === 'russia')!.fields[0].id;
export const outbreak = dispatches.find((f) => f.name === 'Borodino')!.id + 1;
export const grandLength = dispatches.length;
export const dispatchAt = (day: number) => dispatches[(day - 1) % grandLength];

export const uniforms = {
  Dutch: { name: 'Dutch', coat: 0x284a78, facing: 0xe06b26, flag: 0xe4a749 },
  Maltese: { name: 'Maltese', coat: 0xa5362d, facing: 0xe9d7ab, flag: 0xad3225 },
  Neapolitan: { name: 'Neapolitans', coat: 0xe6dbc4, facing: 0x4372ac, flag: 0xffeec9 },
  Russian: { name: 'Russians', coat: 0x345943, facing: 0xbf3433, flag: 0xf0dba6 },
  Austrian: { name: 'Austrians', coat: 0xe6dfc5, facing: 0xa63d31, flag: 0xffcb37 },
  Prussian: { name: 'Prussians', coat: 0x25304d, facing: 0xc93830, flag: 0xe7e1cf },
  British: { name: 'British', coat: 0xb52d2c, facing: 0xeac541, flag: 0xad282b },
  Spanish: { name: 'Spanish', coat: 0xded5b5, facing: 0x965025, flag: 0xe8ac2f },
  Ottoman: { name: 'Ottomans', coat: 0x398a88, facing: 0xd3352c, flag: 0xb52023 },
  Portuguese: { name: 'Portuguese', coat: 0x485688, facing: 0xf4ce65, flag: 0xf1e4b0 },
  Piedmontese: { name: 'Piedmontese', coat: 0x41527e, facing: 0xe6884b, flag: 0xce4332 },
  Coalition: { name: 'Coalition', coat: 0x49596a, facing: 0xb23830, flag: 0xedd086 },
};
export type Rival = keyof typeof uniforms;
function opposition(f: Dispatch): Rival {
  switch (f.chapter) {
    case 'holland':
      return f.index===5?'Coalition':[2, 3].includes(f.index) ? 'British' : 'Dutch';
    case 'ireland':
      return 'British';
    case 'malta':
      return 'Maltese';
    case 'ionian':
      return f.index < 3 ? 'Ottoman' : 'Russian';
    case 'naples':
      return f.index < 4 ? 'Neapolitan' : 'British';
    case 'dalmatia':
      return 'Austrian';
    case 'north':
      return f.index === 0 ? 'Prussian' : 'Austrian';
    case 'italy':
      return f.index < 3 ? 'Piedmontese' : 'Austrian';
    case 'rhine':
    case 'austria':
    case 'alps':
      return 'Austrian';
    case 'egypt':
      return f.index === 8 ? 'British' : 'Ottoman';
    case 'danube':
      return f.index < 6 ? 'Austrian' : 'Coalition';
    case 'prussia':
      return 'Prussian';
    case 'poland':
    case 'russia':
      return 'Russian';
    case 'portugal':
      return f.index % 3 === 0 ? 'Portuguese' : 'British';
    case 'lines':
      return f.index % 2 ? 'Portuguese' : 'British';
    case 'spain':
    case 'castile':
    case 'pyrenees':
      return f.index % 3 === 2 ? 'British' : 'Spanish';
    case 'belgium':
      return [1, 3, 5].includes(f.index) ? 'Prussian' : 'British';
    default:
      return 'Coalition';
  }
}
export const isWinter = (f: Dispatch) =>
  f.chapter !== 'egypt' &&
  f.name !== 'Medyn' &&
  (f.type === 'Snow' ||
    f.type === 'Ice' ||
    f.layout.some((r) => r.includes('i')) ||
    (/^(Dec|Jan|Feb)/.test(f.date) && f.y > 44));
function weather(f: Dispatch): Weather {
  if (isWinter(f)) return f.type === 'Snow' ? 'Whiteout' : f.type === 'Ice' ? 'Freezing fog' : 'Snowfall';
  if (f.chapter === 'egypt') return 'Clear skies';
  if (f.chapter === 'ireland') return f.index === 2 ? 'Morning mist' : f.index % 2 ? 'Rain' : 'Clear skies';
  if (f.chapter === 'malta') return 'Clear skies';
  if (f.chapter === 'dalmatia' && f.index === 1) return 'Morning mist';
  if (['Moscow', 'Smolensk', 'The suburbs'].includes(f.name)) return 'Falling ash';
  if (f.type === 'Marsh' || f.id % 7 === 2)
    return 'Rain';
  return f.id % 4 === 2 ? 'Morning mist' : 'Clear skies';
}
const stations: Record<string, [string, string]> = {
  Plain: ['Windmill post', 'the miller and his grain carts'],
  Ridge: ['Forward signal', 'the signal party on the crest'],
  Crossing: ['The bridge train', 'the pioneers by the crossing'],
  Farms: ['Harvest stores', 'the farmers and their wagons'],
  Village: ['The bell tower', 'the village picket'],
  Fortress: ['Outlying work', 'the garrison’s supply chest'],
  Pass: ['Mountain guides', 'the guides at the pass'],
  Desert: ['The last well', 'the water carriers'],
  Ice: ['The ice patrol', 'the men stranded by the lake'],
  Snow: ['Winter stores', 'the quartermaster’s sledges'],
  Forest: ['The lost path', 'the scouts beyond the trees'],
  Marsh: ['The causeway', 'the engineers with the timber'],
  Coast: ['The shore party', 'the sailors and their stores'],
  Town: ['Market square', 'the market convoy'],
  City: ['The old quarter', 'the wounded in the old quarter'],
  Plateau: ['Observation post', 'the watchers on the high road'],
  Epilogue: ['The last eagle', 'the surviving colour party'],
};
// Use the corresponding year of the original campaign for wave size.
const period: Record<string, number> = {
  holland: 6,
  malta: 25,
  ireland: 29,
  ionian: 32,
  naples: 49,
  dalmatia: 78,
};
export function assembleStages(russian: MarchStage[]): MarchStage[] {
  return allFields.map((f): MarchStage => {
    const study = studyOf(f);
    const chapter = theatre(f),
      old = f.chapter === 'russia' ? russian[f.index] : undefined;
    const shape = f.layout.join(''),
      snow = isWinter(f),
      river = shape.includes('~') && (shape.includes('+') || f.type === 'Crossing');
    const seed = (f.id * 79 + f.w * 3 + f.h * 13) % 101,
      shift = (seed % 9) - 4;
    const isLast = f.index === chapter.fields.length - 1,
      after = (f.id >= outbreak && f.id < grandLength) || f === paris;
    const year = period[f.chapter] !== undefined ? period[f.chapter] + f.index : f.id;
    // Den Helder combines four waves and six flanks immediately after
    // two winter losses. Build the fourth wave into the Dutch finale.
    const size =
      f.chapter === 'holland' && isLast
        ? 115
        : 98 + Math.min(year, 104) * 1.36 + (f.w - 320) * 0.084 + (isLast ? 36 : 0);
    const count = f.id < 4 ? 3 : isLast || f.id % 4 === 1 || after ? 4 : 3;
    const columns: Column[] = Array.from({ length: count }, (_, i) => {
      const n = Math.round((size + ((i + seed) % 4) * 8) * (1 + i * 0.16) * (after ? 1.42 : 1));
      return [
        n,
        ((seed + i * 2) % 3) as Sector,
        after ? (i === 0 && f.id % 3 !== 0 ? Math.round(n * 0.55) : 0) : n,
      ];
    });
    const local = countries.find((ch) => ch.key === f.chapter)?.fields[f.index];
    const [site, detail] =
      f === paris
        ? ['Palace square', 'the colour party at the palace gates']
        : local
          ? [local.site, local.party]
          : stations[f.type];
    const ridge = shape.includes('^') || f.type === 'Pass';
    const dispatch: MarchStage['dispatch'] = [
      shift * 3 + (seed % 2 ? 7 : -7),
      river ? -13 : -15 - (seed % 6),
      site,
      'Hold the marked ground to recover ' + detail + '.',
    ];
    return {
      name: f.name,
      chapter: chapter.name,
      title: f.date + ' · ' + f.type,
      xy: [f.x, f.y],
      region: chapter.name,
      text:
        (f === paris || marches[f.name] ? f.mission : local?.mission) ??
        old?.text ??
        (f.id === 0
          ? 'The regiment makes its first stand on the mill ridge. Keep the enemy off the road while the baggage train moves out.'
          : dispatch[3]),
      columns: (old?.columns ?? columns).map(([n, sector, living], i) =>
        [n, study ? pressure(study.pressure[i % study.pressure.length]) : sector, living]),
      weather: study?.weather ?? old?.weather ?? weather(f),
      landscape: old?.landscape ?? (snow ? 1 : river ? 2 : 0),
      bridges: study?.wings ?? old?.bridges ?? [-31 + shift, shift, 32 + shift],
      width: study?.channel ?? (f.name === 'Capua' ? 4.1 : old?.width ?? (river ? 1.75 + (seed % 6) * 0.22 : 0)),
      forts: f.name==='Berlin' ? [] : old?.forts ?? (f.type === 'Fortress' ? [0, 1] : shape.includes('A') ? [seed % 2] : []),
      hills: old?.hills ?? [
        [-26 + shift, -7, 'West post'],
        [26 + shift, -8, 'East post'],
        [-48 - shift, -44 + shift, ridge ? 'West ridge' : 'West field'],
        [shift * 3, -43 - shift, f.id === 0 ? 'The windmill' : site],
        [47 + shift, -43 + shift, ridge ? 'Upper shelf' : 'Far road'],
      ],
      dispatch: old?.dispatch ?? dispatch,
      field: f,
      rival: opposition(f),
    };
  });
}

// The original dimensions anchor roads and landmarks in existing campaigns.
// Extra playable ground is placed on the flanks and beyond the approaches.
export function fieldSize(f: Pick<Dispatch, 'w' | 'h' | 'name' | 'type'>) {
  const study = studyOf(f);
  const { w, h } = f;
  return {
    width: w + 4 * Math.round(w * 0.025) + (study?.width ?? 0),
    depth: h + 2 * Math.round(h * 0.045) + (study?.depth ?? (f.type === 'Pass' && h >= 315 ? 38 : 0)),
  };
}
export const theatres = allFields.map((field) => {
  const { w } = field;
  const { width, depth } = fieldSize(field);
  const rear = w < 235 ? 80 : w < 290 ? 64 : 52;
  return { left: -width / 2, right: width / 2, rear, front: rear - depth };
});
