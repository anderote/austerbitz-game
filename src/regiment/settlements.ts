import { colonnade } from './brandenburg';
import type { Feature } from './geography';
import { along, type District } from './district';
import type { MarchStage } from './road';
import { siteFeature } from './field-sites';
import type { Trace } from './battlefields';

// The front of the building can face either axis. Its world-space collision
// rectangle is transposed too. All urban plots are checked against the road.
export type Finish =
  | 'lift' | 'mosque' | 'obelisk' | 'cistern'
  | 'millGate' | 'holsten' | 'minster'
  | 'brandenburg' | 'avenue'
  | 'curtain' | 'bastion' | 'archLeft' | 'archRight' | 'duomo' | 'palace'
  | 'cottage'
  | 'cloister'
  | 'tenement'
  | 'store'
  | 'shed'
  | 'market'
  | 'fountain'
  | 'pier'
  | 'gatehouse'
  | 'orchard'
  | 'bank'
  | 'cathedral'
  | 'rampart'
  | 'watchtower'
  | 'palisade'
  | 'belfry'
  | 'derrick'
  | 'sluice'
  | 'frigate'
  | 'granary';

function intersects(f: Feature, line: Trace, pad: number) {
  const w = f.w + pad,
    d = f.d + pad;
  for (let i = 1; i < line.length; i++) {
    const [x, z] = line[i - 1],
      [u, v] = line[i];
    if (
      Math.min(x, u) > f.x + w ||
      Math.max(x, u) < f.x - w ||
      Math.min(z, v) > f.z + d ||
      Math.max(z, v) < f.z - d
    )
      continue;
    // Separating axis perpendicular to the road segment.
    if (Math.abs((u - x) * (f.z - z) - (v - z) * (f.x - x)) <= Math.abs(u - x) * d + Math.abs(v - z) * w)
      return true;
  }
  return false;
}

export function settle(stage: MarchStage, land: District, place: (f: Feature, gap?: number) => boolean) {
  const f = stage.field!,
    type = f.type,
    study = land.study;
  const routes = [land.main, ...land.forks, ...land.lanes];
  let seed = (f.id + 1) * 2477;
  const roll = () => ((seed = Math.imul(seed, 1664525) + 1013904223) >>> 0) / 4294967296;
  const street = (q: Feature) =>
    routes.some((t) => intersects(q, t, land.urban ? 3.1 : 2.15)) ||
    land.streams.some((t) => intersects(q, t, 1.85));
  function building(
    x: number,
    z: number,
    finish: Finish,
    w: number,
    d: number,
    height: number,
    face = 0,
    gap = 1.75,
  ) {
    const kind =
      finish === 'lift' || finish === 'obelisk' || finish === 'cistern' || finish === 'curtain' || finish === 'bastion' || finish === 'archLeft' || finish === 'archRight' ||
      finish === 'derrick' || finish === 'sluice' || finish === 'pier' || finish === 'bank' || finish === 'gatehouse' || finish === 'fountain' ||
      finish === 'rampart' || finish === 'watchtower' || finish === 'palisade'
        ? 'wall'
        : finish === 'orchard'
          ? 'grove'
          : 'house';
    const q: Feature = {
      kind,
      x,
      z,
      w: face % 2 ? d : w,
      d: face % 2 ? w : d,
      height,
      finish,
      face,
      variant: Math.floor(roll() * 256),
    };
    if (finish==='sluice' || finish==='lift') return !routes.some((t)=>intersects(q,t,2.1)) && place(q,gap);
    return (finish === 'pier' || finish === 'bank' || !street(q)) && place(q, gap);
  }
  // Named landmarks take precedence over ordinary houses. Shift the
  // foundation to the nearest bank if its survey point is on the road.
  function nearby(x: number, z: number, tryLot: (x: number, z: number) => boolean) {
    if (tryLot(x, z)) return true;
    for (const r of [5, 9, 13, 17, 21]) {
      for (const [dx, dz] of [
        [1, 0],
        [-1, 0],
        [0, -1],
        [0, 1],
        [0.72, 0.72],
        [0.72, -0.72],
        [-0.72, 0.72],
        [-0.72, -0.72],
      ])
        if (tryLot(Math.round(x + r * dx), Math.round(z + r * dz))) return true;
    }
    return false;
  }
  function farm(x: number, z: number, side: number) {
    if (!building(x - 7 * side, z - 5, 'cottage', 4.25, 3.3, 5.65) && study)
      nearby(x, z, (u, v) => building(u, v, 'cottage', 4.15, 3.13, 5.64));
    building(x + 7 * side, z, 'shed', 5.15, 3.4, 5.35, -side);
    building(x - 2 * side, z - 14, 'shed', 5.65, 2.7, 4.7);
    building(x - 14 * side, z + 7, 'orchard', 7, 6, 0);
    // A broken return wall leaves the court accessible from the road.
    const wall = {
      x: x - 7 * side,
      z: z + 7,
      w: 4.7,
      d: 0.53,
      height: 1.94,
      kind: 'wall' as const,
      finish: 'bank' as const,
    };
    if (!street(wall)) place(wall);
  }
  function hamlet(x: number, z: number) {
    const step = 10 + roll() * 3,
      bend = roll() * 4;
    let count = 0;
    for (const j of [-1, 1])
      for (let i = -2; i <= 2; i++) {
        const u = x + i * step + (j > 0 ? 3 : 0),
          v = z + j * 8 + Math.sin(i * 0.74) * bend;
        if (
          building(
            u,
            v,
            roll() < 0.2 ? 'shed' : 'cottage',
            3.5 + roll(),
            2.8 + roll(),
            5.1 + roll() * 2,
            j < 0 ? 0 : 2,
          )
        )
          count++;
      }
    if (study && count < 3) {
      for (let i = 0; i < 3; i++)
        nearby(x, z, (u, v) => building(u, v, 'cottage', 3.6, 2.7, 5.4 + i * 0.5, i % 2));
    }
    building(x - 10, z - 20, 'orchard', 10, 5, 0);
  }
  for (const [x,z,kind,w,face=0] of study?.masonry ?? []) {
    if (kind === 'brandenburg') {
      for(const [i,dx] of colonnade.entries()) {
        place({kind:'wall',x:x+dx,z,w:1.12,d:3.84,height:12.5,variant:i,finish:kind},.01);
      }
    } else if (kind==='millGate' || kind==='holsten') {
      for(const side of [-1,1]){
        const offset=side*7.5;
        const tower:Feature={kind:'wall',finish:kind,face,variant:Number(side>0),
          x:x+(face%2?0:offset),z:z-(face%2?offset:0),w:3.38,d:3.38,height:kind==='holsten'?20:15};
        if (!street(tower)) place(tower,.01);
      }
    } else if (kind==='minster') {
      nearby(x,z,(u,v)=>building(u,v,kind,6.4,7.9,23,face,.38));
    } else if (kind === 'portal') {
      // Two independent piers. Keep the road underneath open and place
      // the whole gate together, even if a later road plan shifts inland.
      const half = (side:number): Feature => ({
        kind:'wall', x:x+side*7.5, z, w:3.15, d:2.34, height:9.1,
        finish:side<0?'archLeft':'archRight',
      });
      const left=half(-1),right=half(1);
      if(!street(left)&&!street(right)){
        place(left,.01); place(right,.01);
      }
    } else if (kind==='curtain') {
      const span = w ?? 8, count=Math.ceil(span/4.8), width=span/count;
      for(let i=0;i<count;i++) {
        const delta=(2*i+1-count)*width;
        building(x+(face%2?0:delta),z+(face%2?-delta:0),kind,width-.04,1.44,5.5,face,0);
      }
    } else if (kind==='bastion') {
      building(x,z,kind,w??4.73,w??4.73,6.84,face,0);
    } else if(kind==='palace') {
      nearby(x,z,(u,v)=>building(u,v,kind,w??8.3,4.3,9.4,face,.26));
    } else {
      nearby(x,z,(u,v)=>building(u,v,kind,6.4,7.9,19.8,face,.38));
    }
  }
  // Reserve the trees before subdividing the adjacent lots. Leave the
  // intersecting cross streets open for the carriages and parade.
  for(const [x,near,far] of study?.avenues ?? []) {
    for(let z=near;z>=far;z-=5.25){
      const f:Feature={kind:'grove',finish:'avenue',x,z,w:.83,d:.83,height:0};
      if (!street(f)) place(f,.45);
    }
  }
  if (study?.aqueduct) {
    const [start, z, span, n, height] = study.aqueduct;
    for (let i = 0; i <= n; i++) building(start + span * i, z, 'pier', 1.26, 1.42, height, 0, 1);
  }
  if (f.name === 'Capua') {
    for (const s of [-1, 1]) {
      building(s * 7.4, -36, 'gatehouse', 3.15, 3.15, 6.6);
      building(s * 16.1, -36, 'bank', 5.25, 1.2, 2.7, 0, 0.1);
      for (let i = 0; i < 4; i++) {
        const z = -44 - i * 9.62;
        building(
          along(land.main, z) + s * 10,
          z,
          i === 0 ? 'store' : 'tenement',
          4.57,
          3.58,
          7.7 + roll() * 2.9,
          -s,
          0.1,
        );
        building(
          s * (21 + i * 10),
          -44,
          i === 1 ? 'store' : 'tenement',
          4.66,
          3.68,
          6.45 + roll() * 3.7,
          0,
          0.1,
        );
      }
    }
    building(-31, -54, 'belfry', 2.61, 2.58, 13.5);
    building(37, -54, 'orchard', 14, 6, 0);
  }
  if (f.name === 'Lodi') {
    // The Adda leaves the bridge approach open on the near bank.
    for (const s of [-1, 1]) {
      building(s * 19, -42, 'orchard', 9, 4.2, 0);
      building(s * 42, -57, 'cottage', 4.6, 3.1, 5.3);
    }
  }
  // Separate faces instead of a continuous collision slab. Roads and
  // branch lanes cut real gates, including a passage for the gun teams.
  function curtain(x: number, z: number, half: number, tiers: number, angle = 0) {
    for (let j = -half; j <= half; j++) {
      const u = x + j * 6.4, v = z + j * angle;
      if (tiers === 0) building(u, v, 'palisade', 3.16, .58, 2.67, 0, 0);
      else if (j % 5 === 0) building(u, v, 'watchtower', 3.15, 3.15, 9.8 + tiers*1.75, 0, 0);
      else building(u, v, 'rampart', 3.16, 1.46, 3.32 + tiers*1.4, 0, 0);
    }
  }
  if (f.name==='Den Helder') {
    // A rectangular repair yard and an open water gate. Its landward
    // entrances straddle the actual roads so wagons can still turn.
    for(const x of [-45,-91])for(const z of [-80,-51])
      building(x,z,'bank',1.55,7.7,2.44,0,0);
    for(const z of [-89,-42])for(const x of [-78,-52])
      building(x,z,'bank',10.1,1.35,2.3,0,0);
    for(const s of [-1,1]) building(-37,-64+s*7.8,'sluice',5.03,1.12,4.35,s===1?0:2,0);
    building(-54,-78,'derrick',2.15,2.13,8.6);
    building(-82,-78,'granary',5.4,3.9,7.4);
    building(-53,-51,'store',4.2,3.2,6.3);
    building(-82,-50,'shed',5.1,3.4,4.6);
  } else if(f.name==='Den Bosch') {
    for(const s of [-1,1]) building(33+s*6,-57,'sluice',5.4,1.15,4.35,s>0?1:3,.1);
    for(const x of [-22,8,56]) building(x,-67,'bank',5.15,1.36,2.4,0,0);
  }
  if (f.name === 'Smolensk') {
    for (const u of [-9.2,9.2]) building(u,-87,'watchtower',3.1,3.15,13.6,0,0);
    curtain(0, -87, 11, 2);
    curtain(-98,-96,4,2,1.4);
    curtain(98,-98,4,2,-1.4);
  } else if (f.name === 'Moscow') {
    for (const side of [-1,1]) {
      for(let i=0;i<=10;i++) {
        if(i===4 || i===5) continue;
        const x=35+side*(4.5+i*2.95), z=-90-i*5.6;
        if(i===0 || i===3 || i===6 || i===10)
          building(x,z,'watchtower',2.73,2.72, i===3 ? 16 : 12,0,0);
        else building(x,z,'rampart',2.1,2.78,6.24,0,0);
      }
      for(let i=1;i<=4;i++) building(35+side*i*6.65,-146,'rampart',3.29,1.61,6.24,0,0);
    }
  } else if (f.name === 'Maloyaroslavets') {
    curtain(-18,-59,2,1);
    curtain(-16,-73,2,1);
  } else if (f.name === 'Yelnya') {
    curtain(0,-43,6,0);
    curtain(-2,-111,5,0);
    for (const [x,z] of [[30,-63],[36,-66],[31,-80],[37,-82],[-34,-87],[-40,-90],[-25,-104]]) {
      const q = siteFeature('bivouac', x, z);
      if (!street(q)) place(q,.4);
    }
  }
  for (const [x,z] of study?.tents??[]) {
    const q=siteFeature('bivouac',x,z);
    if(!street(q))place(q,.7);
  }
  const plots = study?.places?.slice() ?? [];
  const priority = (kind: string) =>
    kind === 'lift' || kind === 'mosque' || kind === 'obelisk' || kind === 'cistern' || kind === 'cathedral' || kind === 'graveyard' || kind === 'church' || kind === 'tower' || kind === 'granary'
      ? 0
      : kind === 'hamlet' || kind === 'farm'
        ? 2
        : 1;
  plots.sort((a, b) => priority(a[3]) - priority(b[3]));
  for (const [name, x, z, kind] of plots) {
    switch (kind) {
      case 'farm':
        farm(x, z, land.hand);
        break;
      case 'hamlet':
        hamlet(x, z);
        break;
      case 'lift':
        nearby(x,z,(u,v)=>building(u,v,'lift',1.69,2.72,4.2,0,.6));
        break;
      case 'mosque':
        nearby(x,z,(u,v)=>building(u,v,'mosque',5.32,4.36,12.2,0,.6));
        break;
      case 'pyramid': {
        const variant = name === 'Menkaure' ? 3 : name === 'Khafre' ? 2 : 1;
        const w = variant === 3 ? 10.6 : variant === 2 ? 18.7 : 21;
        nearby(x,z,(u,v)=>{
          const q: Feature = {kind:'pyramid',x:u,z:v,w,d:w,height:w*1.29,variant};
          return !street(q) && place(q,1);
        });
        break;
      }
      case 'obelisk':
        nearby(x,z,(u,v)=>building(u,v,'obelisk',1.85,1.85,18,0,.4));
        break;
      case 'cistern':
        nearby(x,z,(u,v)=>building(u,v,'cistern',2.43,2.43,2.9,0,.4));
        break;
      case 'cathedral':
        nearby(x, z, (u,v) => building(u, v, 'cathedral', 5.66, 4.92, 17.8, 0, .4));
        break;
      case 'graveyard':
        for (const dx of [-7, 5]) for (const offset of [-5, 4]) {
          nearby(x + dx, z + offset, (u,v) => {
            const row = siteFeature('grave', u,v);
            return !street(row) && place(row,.5);
          });
        }
        nearby(x-10,z-12,(u,v) => {
          const church = siteFeature('chapel',u,v);
          return !street(church) && place(church,.65);
        });
        break;
      case 'church':
        nearby(x, z, (x, z) => {
          const chapel = siteFeature('chapel', x, z);
          return !street(chapel) && place(chapel);
        });
        break;
      case 'mill':
        // The blades can overhang the street. The base must leave a lane
        // for the gunners and the baggage train at Krippendorf.
        nearby(x, z, (u, v) => {
          const mill: Feature = { kind: 'mill', x: u, z: v, w: 3.9, d: 3.3, height: 10 };
          return !routes.some(t => intersects(mill, t, 2.15)) && place(mill);
        });
        break;
      case 'granary':
        nearby(x, z, (u, v) => building(u, v, 'granary', 6.1, 3.8, 9.8));
        break;
      case 'tower':
        nearby(x, z, (u, v) => building(u, v, 'belfry', 2.55, 2.55, 13.1));
        break;
      case 'grove':
      case 'orchard':
      case 'garden':
        if (!building(x, z, 'orchard', kind === 'grove' ? 16 : 8.5, kind === 'grove' ? 9 : 5.1, 0)) {
          nearby(x, z, (u, v) => building(u, v, 'orchard', 7.36, 4.68, 0));
          if (kind === 'grove') nearby(x, z, (u, v) => building(u, v, 'orchard', 6.7, 4.85, 0));
        }
        break;
      case 'wood':
        for (const [dx, dz] of [
          [0, 0],
          [-15, -15],
          [14, 14],
          [17, -18],
          [-5, 24],
        ])
          place({ kind: 'grove', x: x + dx, z: z + dz, w: 9.7, d: 7.45, height: 0 }, 0.25);
        break;
      case 'earthwork': {
        const major = f.name === 'Borodino' && x < 0;
        // Stepped earth faces point towards the French. The rear stays open.
        const run = major ? 4 : 3;
        for (let i = -run; i <= run; i++) {
          const bx = x + i * 3.17,
            bz = z + 3.7 - Math.abs(i) * 1.11;
          building(bx, bz, 'bank', 1.56, 0.99, major ? 2.21 : 1.68, 0, 0);
        }
        break;
      }
      case 'fort':
        nearby(x,z,(x,z)=>{
          const q: Feature = {kind:'fort', x,z,w:7.6,d:5.3,height:7.7};
          return !street(q) && place(q, .65);
        });
        break;
      case 'rock':
        nearby(x, z, (x, z) => {
          const q: Feature = { kind: 'quarry', x, z, w: 6, d: 4, height: 3.4 };
          return !street(q) && place(q);
        });
        break;
      case 'ruin':
        if(f.name==='Zaragoza'){
          place({kind:'house',finish:'cloister',variant:x<0?0:1,x,z,w:4.7,d:3.9,height:x<0?11:8.5});
          if(x<0)place({kind:'wall',x:-10,z:-43,w:3.15,d:1.02,height:3.54},0.1);
        } else nearby(x,z,(x,z)=>{
          const q: Feature = {kind:'ruin',x,z,w:4.7,d:3.9,height:4};
          return !street(q) && place(q);
        });
        break;
    }
  }
  for(const [x,z,n,face] of study?.terraces??[]){
    const storey=roll()<.52 ? 6.75 : 9.62;
    for(let i=0;i<n;i++){
      const offset=(i-(n-1)/2)*7.84;
      const u=x+(face%2?0:offset),v=z+(face%2?offset:0);
      building(u,v,(i===0||roll()<.22)?'store':'tenement',3.80,3.33,storey+roll()*1.3,face,.15);
    }
  }
  if (land.blocks) {
    const { near, far, streets, crossings, square } = land.blocks;
    const centre = streets[(streets.length - 1) / 2];
    const cuts = [near, ...crossings, far];
    // Build the market first. Open porticoes face the through street and
    // leave a clear intersection wide enough to wheel a field gun.
    for (const sign of [-1, 1]) {
      building(
        centre + sign * 10,
        square - 7,
        sign < 0 ? 'fountain' : 'market',
        sign < 0 ? 2.1 : 3.2,
        2.2,
        sign < 0 ? 2.8 : 3.6,
      );
      for (const m of [8, 16])
        building(centre + sign * m, square + 7, 'market', 2.72, 2.2, 3.2 + roll() * 0.5, 2, 0.6);
    }
    // Lots share a party wall or a narrow rear alley. End lots sometimes
    // face the cross street. Set each block to a different cornice height.
    for (const roadX of streets)
      for (const side of [-1, 1]) {
        for (let j = 0; j < cuts.length - 1; j++) {
          const first = cuts[j] - (j ? 3.65 : 0.55),
            last = cuts[j + 1] + 3.65,
            len = first - last;
          const count = Math.max(1, Math.round(len / (land.city ? 9.6 + 1.1 * roll() : 10 + 3.9 * roll())));
          const slot = len / count,
            levels = land.city ? (roll() < 0.45 ? 2 : 3) : roll() < 0.3 ? 1 : 2;
          const kerb = 4.12 + 0.7 * roll();
          for (let i = 0; i < count; i++) {
            const z = first - slot * (i + 0.5);
            if ((!land.city && roll() < 0.32) || (land.city && roll() < 0.06)) continue;
            const w = slot * 0.5 - (land.city ? 0.12 : 0.72 + roll() * 0.88);
            const d = land.city ? 3.65 + roll() * 0.86 : 3.2 + roll() * 1.1;
            const x = roadX + side * (kerb + d + roll() * 0.22);
            const market = Math.abs(x - centre) < 23 && Math.abs(z - square) < 16;
            if (market || (f.name === 'Moscow' && x>0 && x<76 && z< -84 && z> -155)) continue;
            const corner = i === 0 || i === count - 1;
            const face = corner && roll() < 0.55 ? (i === 0 ? 0 : 2) : -side;
            const high =
              (levels + (corner && land.city && roll() < 0.47 ? 1 : 0)) * 2.96 +
              (land.south ? 1.33 : 2.29) +
              roll() * 1.24;
            const shop = roll() < (corner ? 0.53 : 0.23);
            const type = f.name === 'Zaragoza' && roll() < 0.1 ? 'ruin' : shop ? 'store' : 'tenement';
            if (type === 'ruin') {
              const q: Feature = { kind: 'ruin', x, z, w: d, d: w, height: 3.72 };
              if (!street(q)) place(q, 0.12);
            } else if (w >= 2.84) {
              building(x, z, type, face % 2 ? w : d, face % 2 ? d : w, high, face, 0.12);
            }
          }
        }
      }
    if (!stage.width)
      for (const side of [-1, 1]) {
        building(centre + side * 23, -21, 'market', 3.25, 2.33, 3.38);
        building(centre + side * 47, -25, 'store', 4.6, 3.8, 7.5, -side);
      }
  } else if (!study && !land.pass && !land.marsh && type !== 'Ice' && type !== 'Snow') {
    const forward = stage.width ? -54 : -32 - (f.id % 5) * 3;
    const x = land.hand * (38 + ((f.id * 17) % 31));
    if (type === 'Farms' || type === 'Village' || type === 'Plain') farm(x, forward, land.hand);
    if (type === 'Village' || type === 'Crossing') hamlet(-x, forward - 12);
    if (['Ridge', 'Plateau', 'Forest', 'Coast'].includes(type)) {
      building(x, forward, 'cottage', 4.2, 3.28, 5.8);
      building(x - 12, forward - 2, 'orchard', 6, 5, 0);
    }
  }
  return { farm, hamlet, street, building, nearby };
}
