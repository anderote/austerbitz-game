import { entryRoads } from './entry-roads';
import { outpostSite } from './outpost-sites';
import { marches } from './march-routes';
import { assignment } from './objectives';
import { fieldParty } from './field-party';
import { paris } from './career';
import { continental, itinerary } from './itinerary';
import { pitch, siteAt } from './rear';
import { stations } from './baggage';
import {
  arena,
  formationPitch,
  SPACING,
  LINE_GAP,
  bankWidth,
  brook,
  crossing,
  bridgeKind,
  dist2,
  fieldIndex,
  wingPosts,
  fronts,
  ground,
  heights,
  onBridge,
  onLake,
  pace,
  ranks,
  type Point,
  type battlePlan,
} from './world';
import { offLimits } from './deployment';
import { country, obstruction, type Feature } from './geography';
import { available, arms, fortifications, oldForts, type Campaign } from './regiment';
import { scene, grandOffset } from './road';
import { historicalOrders, orderBook, stationNames } from './orders-book';
import { russianStart } from './career';
import { Navigation } from './navigation';
import { applyPosting, orderSites } from './order-sites';
import { postedWing } from './world';
import { wingRank, wingSize, wingStation } from './wings';
import { touches } from './engineering';
import { fieldSupport } from './field-support';
import { rivalSite } from './rival-camp';
import { medicalTent } from './camp';
import { battery, mounted } from './units';

// The chart shows the opening positions. Planning a future battle must never
// move the player's companies or create a second playable campaign.
export type Survey = ReturnType<typeof surveyOf>;
export type SurveyMark = Point & { name: string; detail: string; kind: 'orders' | 'outpost' | 'ward' };
export function surveyOf(c: Campaign, day: number, plan: ReturnType<typeof battlePlan>) {
  return plot(
    fieldIndex(c, day),
    c.route?.grand ? itinerary(c).dispatchAt(day).mapId + 1 : russianStart + day,
    day,
    c.night === day ? c : undefined,
    plan,
  );
}

// The offline atlas knows a field's ground and the advertised wave directions.
// It has no regiment or difficulty from which to infer enemy numbers.
export const atlasSurvey = (day: number, restored = false) => {
  const id = restored && day === continental.grandLength ? paris.id : continental.dispatchAt(day).mapId;
  return plot(grandOffset + id, id + 1, day);
};
function plot(map: number, number: number, day: number, c?: Campaign, plan?: ReturnType<typeof battlePlan>) {
  const stage = scene(map),
    bounds = arena(map);
  const current = !!c;
  const works = c ? c.works.filter((w) => w.life > 0) : oldForts(map);
  const script = (c && orderBook(c)) || historicalOrders[number - 1];
  const nav = new Navigation(works, map);
  const support = fieldSupport(
    script,
    plan?.regiments.some(Boolean) ?? stage.columns.some(([, , men]) => men > 0),
    stage.name,
  );
  const site = orderSites(map, number, nav, script);
  const posting = current && script.posts?.[c.route?.posting ?? 0] ? (c.route?.posting ?? 0) : 0;
  applyPosting(site, number, script, posting);
  const posts: SurveyMark[] = [];
  const first = script.path[0];
  const march = script.engagement === 'march' ? marches[stage.name] : undefined;
  for (const key of first.at) {
    posts.push({
      ...site[key],
      kind: 'orders',
      name: first.labels?.[first.at.indexOf(key)] ?? (march
        ? march.first.name
        : key === 'seat' && script.posts
          ? script.posts[posting][1]
          : stationNames[key]),
      detail: first.name,
    });
  }
  if (first.action === 'escort' || first.action === 'intercept') {
    if (first.via)
      posts.push({
        ...site[first.via],
        kind: 'orders',
        name: 'Cover ' + stationNames[first.via].toLowerCase(),
        detail: first.name,
      });
    if (first.to) posts.push({ ...site[first.to], kind: 'orders', name: 'Exit', detail: first.name });
  }
  // Single-click tours include later known orders without printing their
  // symbols over the opening deployment. A scout still has to find the
  // second garrison, and a changing line of advance has no fixed exit.
  const nextOrders: SurveyMark[] = [];
  if (!march && script.engagement !== 'breakout') {
    let variablePost = !!first.choice;
    for (const step of script.path.slice(1)) {
      if (script.engagement === 'siege' && variablePost) break;
      for (const [j, key] of step.at.entries()) {
        if (variablePost && key === 'seat') continue;
        const name = step.labels?.[j] ?? (key === 'seat' && script.posts
          ? script.posts[posting][1] : stationNames[key]);
        nextOrders.push({...site[key], kind:'orders', name, detail:step.name});
      }
      for (const key of [step.via, step.to]) {
        if (key && !(variablePost && key === 'seat'))
          nextOrders.push({...site[key], kind:'orders', name: key === step.via ? stationNames[key] : 'Exit', detail:step.name});
      }
      variablePost ||= !!step.choice;
    }
  }
  const {x,z}=outpostSite(map), name=stage.dispatch[2],
    ward = medicalTent(map);
  const task = stage.field && !stage.design ? assignment(stage.field) : 'hold';
  if (march)
    posts.push({ ...march.lookout, kind: 'outpost', detail: 'Scout for 3 seconds · ' + march.advice });
  else if (task !== 'colours' && task !== 'forage')
    posts.push({
      x,
      z,
      kind: 'outpost',
      name: { signal: 'First signal', escort: 'Rendezvous', hold: 'Outpost', screen: 'Perimeter' }[task],
      detail: name,
    });
  if (support === 'both')
    posts.push({
      ...rivalSite(map, nav).flag,
      kind: 'outpost',
      name: 'Enemy baggage',
      detail: 'Hold for 8s or destroy the wagons or wards to cut evacuation',
    });
  if (support !== 'detached')
    posts.push({ x: ward.x, z: ward.z, kind: 'ward', name: 'Hospital', detail: 'Behind the line' });
  const wings = (plan?.wings ?? (march ? [] : wingPosts(map))).map((x, i) => ({
    ...wingStation(x,postedWing(map,i)?.z),
    name: postedWing(map,i)?.name ?? wingRank(map, i) + 'e de ligne',
    count: wingSize,
  }));
  for (const at of plan?.army?.positions ?? []) {
    wings.push({ ...at, name: wingRank(map, wings.length) + 'e de ligne', count: wingSize });
  }
  const party = current ? fieldParty(c) : undefined;
  const companies = current
    ? c.companies.flatMap((co, i) => {
        if (party && !party.ids.includes(i)) return [];
        const count = available(c, i).length;
        const k = formationPitch(co.order);
        const w = Math.max(1.5, Math.min(count, co.order.files) * SPACING * k),
          d = Math.max(1.45, Math.ceil(count / co.order.files) * LINE_GAP * k);
        return count
          ? [
              {
                ...co.order,
                w,
                d,
                count,
                code: ranks[i],
                name: co.name,
                arm: arms[co.arm].name,
                horse: mounted(co.arm),
                gun: battery(co.arm),
              },
            ]
          : [];
      })
    : [];
  const sides = plan?.fronts ?? stage.columns.map(([, side]) => side);
  const approaches = fronts.map((name, i) => ({
    name,
    waves: march ? [] : sides.flatMap((f, j) => (f === i ? [j + 1] : [])),
    total: plan?.waveCounts.reduce((a, n, j) => a + (sides[j] === i ? n : 0), 0) ?? 0,
  }));
  return {
    map,
    number, // Stable dispatch number used by terrain, dates and mission scripts.
    page: map < grandOffset ? continental.firstRussian + day - 1 : day,
    day,
    stage,
    bounds,
    current,
    support,
    base: current && support !== 'detached' ? pitch(c, map) : [],
    works,
    companies,
    approaches,
    entries: entryRoads({ b: { map, roads: nav }, script, sites: site, number }),
    posts,
    tour: [
      ...posts.filter((p) => p.kind === 'orders'),
      ...nextOrders,
      ...posts.filter((p) => p.kind !== 'orders'),
    ],
    wings,
    land: country(map),
    weather: plan?.weather ?? stage.weather,
  };
}

// Keep the actual scale in both axes. Rotate the few deep passes and defiles
// east-down on the sheet, including the compass, clicks and keyboard movement.
export function sheetFor(map: number) {
  const { left, right, front, rear } = arena(map);
  const width = right - left,
    depth = rear + 8 - front,
    turn = depth > width;
  const x0 = 26,
    y0 = 80,
    w = 1148,
    scale = w / Math.max(width, depth),
    h = scale * Math.min(width, depth);
  const toPaper = ({ x, z }: Point) =>
    turn
      ? { x: x0 + w - (z - front) * scale, y: y0 + (x - left) * scale }
      : { x: x0 + (x - left) * scale, y: y0 + (z - front) * scale };
  function toGround(x: number, y: number) {
    if (x < x0 || x > x0 + w || y < y0 || y > y0 + h) return;
    return turn
      ? { x: left + (y - y0) / scale, z: front + (x0 + w - x) / scale }
      : { x: left + (x - x0) / scale, z: front + (y - y0) / scale };
  }
  return { x0, y0, w, h, scale, turn, toPaper, toGround, width: 1200, height: Math.ceil(y0 + h + 65) };
}
const terrainNames: Record<Feature['kind'], string> = {
  house: 'House',
  quarry: 'Quarry',
  ruin: 'Ruins',
  grove: 'Woods',
  fort: 'Fort',
  wall: 'Wall',
  pyramid: 'Pyramid',
  mill: 'Mill',
};
export function surveyPoint(s: Survey, p: Point) {
  const { map, bounds } = s,
    { x, z } = p;
  const base = siteAt(s.base, p);
  const work = s.works.find((w) => touches(w, p));
  const post = s.posts.find((m) => dist2(m, p) < 3.1 ** 2);
  const flank = s.entries.sides.find((q) => dist2(q, p) < 13 ** 2);
  const company = s.companies.find((co) => {
    const dx = x - co.x,
      dz = z - co.z,
      c = Math.cos(co.angle),
      a = Math.sin(co.angle);
    return (
      Math.abs(dx * c + dz * a) < Math.max(1, co.w * 0.5) &&
      Math.abs(dz * c - dx * a) < Math.max(1, co.d * 0.5)
    );
  });
  const ally = s.wings.find((q) => Math.abs(q.x - x) < 11.7 && Math.abs(q.z - z) < 3.4);
  const movement = pace(x, z, map),
    feature = obstruction(x, z, map),
    high = heights(p, map);
  const deck = onBridge(x, map) && Math.abs(z - brook(x, map)) < bankWidth[map] + 1;
  const rear = z > bounds.rear;
  const historic = s.land.district?.study?.places?.find(
    ([name, u, v]) => name && Math.hypot(u - x, v - z) < 9,
  );
  const finish = feature?.finish;
  const description = finish
    ? {
        holsten:'Holsten Gate',
        millGate:'Brick gatehouse',
        minster:'Gothic church',
        brandenburg:'Brandenburg Gate · Colonnade',
        avenue:'Avenue of limes',
        lift: 'Shaduf · Irrigation lift',
        mosque: 'Mosque',
        cistern: 'Village well',
        obelisk: 'Obelisk',
        curtain:'Stone curtain wall',
        archLeft:'Gate pier',
        archRight:'Gate pier',
        bastion:'Bastion',
        duomo:'Cathedral',
        palace:'Palace',
        frigate: 'Ship in the ice',
        sluice: 'Lock gate',
        derrick:'Dockyard crane',
        cloister: 'Ruined convent',
        cathedral: 'Cathedral',
        rampart: 'Brick curtain wall',
        watchtower: 'Watchtower',
        palisade: 'Palisade',
        pier: 'Aqueduct pier',
        bank: 'Earthwork',
        gatehouse: 'Gate tower',
        granary: 'Granary',
        tenement: 'Town house',
        market: 'Market',
        store: 'Shop',
        cottage: 'Dwelling',
        belfry: 'Bell tower',
        fountain: 'Fountain',
        shed: 'Barn',
        orchard: 'Orchard',
      }[finish]
    : feature?.design === 'chapel'
      ? 'Church'
      : undefined;
  const span = deck ? bridgeKind(map, crossing(x, map)) : undefined;
  const sea = s.land.coast;
  const land = sea && sea.distance(x,z)<=0 ? (sea.ponds.find(p=>p.distance(x,z)<=0)?.name ?? sea.side(x)?.bay.name ?? 'Open water') : base
    ? stations[base.id]
    : work
      ? fortifications[work.kind].name
      : feature
        ? (description ?? terrainNames[feature.kind])
        : rear
          ? 'Camp'
          : deck
            ? span === 'ford'
              ? 'Ford'
              : span === 'roman'
                ? 'Roman bridge'
                : span === 'pontoon' ? 'Bridge of boats' : 'Bridge'
            : onLake(x, z, map)
              ? 'Ice'
              : movement === 0
                ? 'River'
                : movement === 1.22
                  ? s.land.district?.urban && s.land.paving?.(x, z)
                    ? 'Paved street'
                    : 'Road'
                  : movement === 0.63
                    ? 'Woods'
                    : movement === 0.51
                      ? 'Stream'
                      : movement === 0.69
                        ? 'Marsh'
                        : movement === 0.84
                          ? 'Cropland'
                          : movement < 1
                            ? 'Riverbank'
                            : 'Open ground';
  const title =
    post?.name ?? flank?.label ??
    (company ? company.code + ' · ' + company.name : (ally?.name ?? historic?.[0] ?? high?.name ?? land));
  const blocked = !!feature || movement === 0;
  const sector = rear ? 'Rear area' : offLimits(map, false, p) ? 'Beyond deployment' : 'Deployment zone';
  const detail =
    post?.detail ?? (flank ? 'Watch the flank for reinforcements' : undefined) ??
    (base
      ? 'Rank ' + base.rank + ' · ' + Math.round((base.life * 100) / base.max) + '% intact'
      : undefined) ??
    (company
      ? company.arm + ' · ' + company.count + ' fit'
      : ally
        ? 'Allied regiment · ' + ally.count + ' fit'
        : sector);
  const h = ground(x, z, map);
  const speed = blocked ? 'Impassable' : rear ? 'Camp' : Math.round(movement * 100) + '% pace';
  const measure = [title !== land ? land : '', h.toFixed(1) + ' m', speed].filter(Boolean).join(' · ');
  return { title, detail, measure, sector, land, h, movement, blocked };
}
