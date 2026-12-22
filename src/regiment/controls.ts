import { foot, occupyStreet, strongpoint, wall } from './street-fighting';
import { cardSpan, commandGroups, timeKey } from './command-keys';
import { structureHeight, torchTarget } from './building-fire';
import { armKeys, mounted } from './units';
import { fitMoves, offLimits } from './deployment';
import { isPost, positions, admits } from './defences';
import { hoverSkills } from './hover';
import { barrier, touches } from './engineering';
import { closestBuilding } from './regiment';
import { Session, el } from './state';
import { Table } from './view';
import { Sound } from './sound';
import { strains, Mob, Man } from './battle';
import { chartFor, arena, type Formation, Point, clamp, dist2 } from './world';
import { orders } from './formation';

type XY = { x: number; y: number };
export function controls(
  g: Session,
  view: Table,
  sound: Sound,
  action: (key: string, shift?: boolean) => void,
  select: (ids: number[], shift?: boolean) => void,
  render: () => void,
) {
  const canvas = view.canvas,
    tip = el('tip');
  const keys = new Set<string>();
  const map = el('map');
  const down = new Map<number, XY>();
  let two = false;
  let returnAngle: { from: number; delta: number; pitch: number; t: number } | undefined;
  let displaced = false;
  const resetAngle = () => {
    const diff = Math.PI / 4 - view.yaw;
    returnAngle = {
      from: view.yaw,
      delta: Math.atan2(Math.sin(diff), Math.cos(diff)),
      pitch: view.pitch,
      t: 0,
    };
  };
  let cursor: XY | undefined;
  let lastNumber = -1,
    numberTime = 0;
  let drag:
    | {
        x: number;
        y: number;
        lastX: number;
        lastY: number;
        origin: Point;
        mode: string;
        unit: number;
        mark?: Mob;
        shift: boolean;
      }
    | undefined;
  let hoverTimer = 0;

  let lastTip = '';
  const clearTip = () => {
    clearTimeout(hoverTimer);
    tip.hidden = true;
    lastTip = '';
  };
  const skillHover = hoverSkills(g, clearTip);
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (g.training >= 0 && e.target instanceof Element && !e.target.closest('#training'))
        action('dismiss-train');
    },
    true,
  );
  function at(x: number, y: number) {
    let nearest: Man | undefined;
    let range = clamp((view.w / view.width) * 0.97, 10, 44) ** 2;
    for (const s of g.b.squads)
      for (const p of s.men) {
        const a = view.screen(p.x, p.z, 1.13 + (p.lift ?? 0));
        const d = (a.x - x) ** 2 + (a.y - y) ** 2;
        if (d < range) {
          range = d;
          nearest = p;
        }
      }
    return nearest;
  }
  function enemy(x: number, y: number) {
    if (!g.fighting) return;
    let nearest: Mob | undefined,
      score = 1;
    const reach = clamp((view.w / view.width) * 0.74, 9, 49);
    for (const m of g.b.mobs) {
      if (m.health <= 0) continue;
      const size = strains[m.kind].scale * (m.troop?.unit.retreat ? 1.26 : 1);
      const a = view.screen(m.x, m.z, 1.05 * size + (m.lift ?? 0));
      const d = ((a.x - x) ** 2 + (a.y - y) ** 2) / (reach * size) ** 2;
      if (d < score) {
        score = d;
        nearest = m;
      }
    }
    return nearest;
  }
  const pan = (dx: number, dy: number) => {
    if (g.watch) action('detach');
    view.pan(dx, dy);
  };
  function pointerAt(x: number, y: number) {
    if (g.aimOrder === 'torch' || g.aimOrder === 'ground') {
      // Pick roofs and walls too, particularly when the camera is near level.
      for (let height = 12; height > 0; height -= 0.5) {
        const at = view.pick(x, y, height);
        if(g.aimOrder==='ground'){
          const gate=g.b.engineering.gate;
          if(gate?.remaining && height<=gate.height && Math.abs(gate.x-at.x)<gate.w+.3 && Math.abs(gate.z-at.z)<1)return {x:gate.x,z:gate.z};
          const site=strongpoint(g.b,at);
          if(site && height<=site.height)return {x:site.x,z:site.z};
        }
        const target = torchTarget(g.b, at);
        if (target && height <= structureHeight(target)) return { x: target.x, z: target.z };
      }
    }
    return view.pick(x, y);
  }
  function gateAt(x: number, y: number) {
    if (!g.fighting || g.watch || !g.b.gates.size || g.tool) return;
    // Hit the vertical face as well as the threshold.
    for (const height of [1.7, 0, 3.25]) {
      const aim = view.pick(x, y, height);
      for (const w of g.b.gates.keys()) if (touches(w, aim, 0.28)) return w;
    }
  }
  function updateHover(x: number, y: number) {
    const man = g.tool || g.watch ? undefined : at(x, y);
    if (man !== g.hoverMan) g.hoverAt = performance.now();
    g.hoverMan = man;
    g.hover = man?.man.company ?? -1;
    g.hoverEnemy = enemy(x, y);
    g.hoverGate = man || g.hoverEnemy ? undefined : gateAt(x, y);
    const next =
      g.tool || g.aimOrder || (g.pointer && g.b.pyres.target(g.pointer) && g.b.pyres.equipped(g.group))
        ? 'crosshair'
        : g.hover >= 0 || g.hoverGate || (g.pointer && g.b.guns.at(g.pointer))
          ? 'pointer'
          : g.hoverEnemy
            ? 'crosshair'
            : 'default';
    if (canvas.style.cursor !== next) canvas.style.cursor = next;
  }
  const marchingGroup = (queue: boolean) =>
    g.group.map((s) => ({
      id: s.id,
      men: s.men,
      order: queue ? (s.queue.at(-1) ?? s.order) : s.order,
    }));
  // Pointer events do not reliably emit dblclick for the secondary button.
  // Keep the accepted leg, so Shift + double click queues only one waypoint.
  let lastMarch:
    | {
        x: number;
        y: number;
        time: number;
        map: boolean;
        queue: boolean;
        selection: string;
        legs: { id: number; order: Formation }[];
      }
    | undefined;
  function bombard(aim: Point) {
    const count = g.group.filter(s => g.b.attackGround(s.id, aim)).length;
    if (!count) return g.toast('Halt within range and release any brace or spike order');
    g.aimOrder = false;
    g.camp = false;
    g.ping = { x: aim.x, z: aim.z, time: performance.now() };
    g.toast('Attack ground · Backspace to stop');
    render();
  }
  function issue(point: Point, queue = false, end?: Point, mob?: Mob, click?: PointerEvent) {
    const prior = lastMarch;
    lastMarch = undefined;
    if (!g.group.length) return g.toast('Select a company first');
    if (g.fighting && !end && (!mob || queue)) {
      // A missed or duplicate pickup must never turn into a move for the
      // entire formation. Shift also targets a carriage under an enemy.
      const guns = g.b.guns;
      const gun = guns.at(point) ?? (click && guns.at(view.pick(click.clientX, click.clientY, 2.25)));
      if (gun && g.group.some(s => foot(g.b, s))) {
        if (gun.spiked) return g.toast('Spiked gun · No longer serviceable');
        if (!g.group.some(s => guns.order(s, gun)))
          return g.toast(gun.detail || gun.crew && 'man' in gun.crew
            ? 'Infantry already assigned' : 'No free infantry with a clear route');
        const count = guns.pieces.filter(p => p.detail && g.selected.includes(p.detail.runner.man.company)).length;
        g.toast(count > 1 ? count + ' crews sent · Right-click another gun to add it'
          : 'Recover gun · 2½ seconds at the carriage · Right-click more guns to add crews');
        g.ping = { x: gun.x, z: gun.z, time: performance.now() };
        g.preview = [];
        render();
        return;
      }
    }
    if (g.fighting && !end && !queue) {
      const pyres = g.b.pyres;
      const camp = !mob && g.b.rivalCamp?.at(point);
      if (camp && g.group.every(s => g.b.guns.calibre(s))) return bombard(camp);
      if (g.group.every(s => g.b.shell(s) === 'incendiary') && pyres.incendiaryTarget(point)) {
        const guns = g.group.filter(s => g.b.fireIncendiary(s.id, point));
        if (!guns.length) return g.toast('Need a stationary gun in range');
        g.ping = { ...point, time: performance.now() };
        g.toast('Incendiary shot · ' + guns.length + (guns.length === 1 ? ' battery' : ' batteries'));
        g.camp = false;
        render();
        return;
      }
      const site = pyres.target(point);
      if (site && pyres.equipped(g.group)) {
        const error = pyres.order(site, g.group, point);
        if (error) return g.toast(error);
        const { x, z } = site.aim!;
        g.ping = { x, z, time: performance.now() };
        g.toast('Torch ordered · ' + site.bearer!.man.name);
        g.camp = false;
        render();
        return;
      }
    }
    let count = 0;
    if (mob) {
      let charging = 0;
      for (const s of g.group)
        if (g.b.mark(s.id, mob)) {
          count++;
          if (s.charge) charging++;
        }
      if (charging) {
        g.ping = { x: mob.x, z: mob.z, time: performance.now() };
        g.toast(
          mob.troop?.unit.retreat
            ? 'Pursuing the rout · Backspace to halt'
            : 'Cavalry charging · Backspace to halt',
        );
      } else if (g.group.some((s) => mounted(g.c.companies[s.id].arm)) && offLimits(g.b.map, true, mob)) {
        g.toast('Enemy arrival zone · Cavalry will hold at the boundary');
        if (!count) return;
      } else if (count && !g.group.some((s) => s.men.some((p) => p.ranged && dist2(p, mob) < s.reach ** 2)))
        g.toast('Target marked · Waiting for range');
    } else {
      if (
        g.fighting &&
        !end &&
        !queue &&
        g.b.ice?.intact(point.x, point.z) &&
        g.group.every((s) => g.b.guns.calibre(s))
      ) {
        for (const s of g.group) if (g.b.breakIce(s.id, point)) count++;
        if (!count) return g.toast('Need a stationary gun with clear range to the ice');
        g.ping = { ...point, time: performance.now() };
        g.toast(count === 1 ? 'One round at the ice' : count + ' batteries targeting the ice');
        g.camp = false;
        render();
        return;
      }
      if (g.fighting && !end && dist2(point, g.b.ward) < 36) {
        action('refit', queue);
        return;
      }
      const fort = !end && g.group.length === 1 ? closestBuilding(g.c, point) : undefined;
      if (fort && isPost(fort)) {
        const arm = g.c.companies[g.id].arm;
        if (!admits(fort.kind, arm))
          return g.toast('This position needs ' + positions[fort.kind].arm.toLowerCase());
        const fail = g.b.occupy(g.id, fort, queue);
        if (fail) return g.toast(fail);
        g.post = fort;
        g.camp = false;
        g.hint = false;
        g.save();
        render();
        return;
      }
      if(g.fighting && !end && !queue && !fort && g.group.length===1 && foot(g.b,g.squad)){
        let house=strongpoint(g.b,point);
        if(click?.currentTarget===canvas)for(let h=9;h>.25;h-=.65){
          const p=view.pick(click.clientX,click.clientY,h);
          const site=strongpoint(g.b,p);
          if(site && site.height>=h){house=site;break}
        }
        if(house){
          const message=occupyStreet(g.b,g.squad,house);
          g.toast(message || (wall(house)?'Raise ladders · Cover the crossing':'Hold the house · Windows give 40% cover'));
          if(!message) {
            g.post=undefined;
            g.camp=false;
            g.ping={x:house.x,z:house.z,time:performance.now()};
            render();
          }
          return;
        }
      }
      g.post = undefined;
      const group = marchingGroup(queue);
      const moves = orders(group, point, end, g.b.map);
      const limited = !fort && fitMoves(g.b.map, g.fighting, moves, g.b.squads);
      if (limited)
        g.toast(g.fighting ? 'Enemy arrival zone · Holding at its edge' : 'Deploy behind the blue line');
      const visiting = !queue && group.filter(({ id }) => g.b.squads[id].refit || g.b.wardQueue.has(id));
      const tap =
        click && g.fighting && !end
          ? {
              x: click.clientX,
              y: click.clientY,
              time: click.timeStamp,
              map: click.currentTarget === map,
              queue,
              selection: g.selected.join(','),
            }
          : undefined;
      if (
        tap &&
        prior &&
        tap.map === prior.map &&
        queue === prior.queue &&
        tap.selection === prior.selection &&
        tap.time - prior.time <= 370 &&
        Math.hypot(tap.x - prior.x, tap.y - prior.y) <= 10
      ) {
        let changed = false;
        for (const { id, order } of prior.legs) {
          const s = g.b.squads[id];
          if (!g.b.canSetPace(id)) continue;
          if (s.order === order) s.order = { ...s.order, run: true };
          else if (s.queue.includes(order)) order.run = true;
          else continue;
          changed = true;
        }
        if (changed) {
          g.toast(queue ? 'Run to waypoint' : 'Run');
          render();
          return;
        }
      }
      const before = new Set(
        group.map(({ id }) => {
          const s = g.b.squads[id];
          return queue ? (s.queue.at(-1) ?? s.order) : s.order;
        }),
      );
      for (const { id, to } of moves)
        if (g.fighting) to.run = g.b.canSetPace(id) && !!g.b.squads[id].quickMarch;
      count += g.b.moveGroup(moves, queue);
      if (tap && count) {
        const legs = group
          .map(({ id }) => {
            const s = g.b.squads[id];
            return { id, order: queue ? (s.queue.at(-1) ?? s.order) : s.order };
          })
          .filter((leg) => !before.has(leg.order));
        lastMarch = { ...tap, legs };
      }
      if (count) {
        if (
          !limited &&
          visiting &&
          visiting.some(({ id }) => !g.b.squads[id].refit && !g.b.wardQueue.has(id))
        )
          g.toast('New orders · Refit cancelled');
        const bounds = arena(g.b.map);
        g.ping = {
          x: clamp(point.x, bounds.left, bounds.right),
          z: limited ? moves[0].to.z : clamp(point.z, bounds.front, bounds.rear),
          time: performance.now(),
        };
        if (!g.fighting) g.save();
      }
    }
    if (!count) g.toast('No company can take that order');
    g.hint = false;
    g.camp = false;
    render();
  }
  function cancel() {
    g.reviewing = false;
    lastMarch = undefined;
    drag = undefined;
    returnAngle = undefined;
    down.clear();
    g.placing = undefined;
    g.hoverEnemy = g.hoverGate = undefined;
    g.hoverMan = undefined;
    cursor = undefined;
    g.hover = -1;
    g.pointer = undefined;
    g.preview = [];
    g.marquee = undefined;
    keys.clear();
    two = false;
    canvas.style.cursor = '';
  }
  document.addEventListener(
    'pointerdown',
    () => {
      sound.wake();
      clearTip();
    },
    { capture: true },
  );
  document.addEventListener('pointerover', (e) => {
    const target = (e.target as Element).closest<HTMLElement>('[data-tip]');
    if (!target) {
      clearTip();
      return;
    }
    const track = target.dataset.action === 'audio' ? sound.currentTrack : undefined;
    const text = (track ? 'Now playing · ' + track + ' · ' : '') + target.dataset.tip!;
    if (text === lastTip || e.pointerType === 'touch') return;
    clearTip();
    lastTip = text;
    hoverTimer = window.setTimeout(() => {
      if (!target.isConnected) return;
      tip.textContent = text;
      tip.hidden = false;
      const r = target.getBoundingClientRect();
      tip.style.left =
        clamp(r.left + r.width / 2 - tip.offsetWidth / 2, 8, view.w - tip.offsetWidth - 8) + 'px';
      tip.style.top = (r.top > tip.offsetHeight + 18 ? r.top - tip.offsetHeight - 10 : r.bottom + 10) + 'px';
    }, 435);
  });
  document.addEventListener('click', (e) => {
    const openPosts = (e.target as Element).closest<HTMLButtonElement>('.quick-open');
    if (openPosts) {
      const was = openPosts.getAttribute('aria-expanded') === 'true';
      for (const other of document.querySelectorAll('.quick-open[aria-expanded="true"]'))
        other.setAttribute('aria-expanded', 'false');
      openPosts.setAttribute('aria-expanded', String(!was));
      return;
    }
    const target = (e.target as Element).closest<HTMLElement>('[data-action]');
    if (!target) {
      if (e.target === el('shade')) action('close');
      return;
    }
    const selectedPin = g.panel === 'road' && target.dataset.action === 'road-stage:' + g.roadDay &&
      target.matches('.campaign-pin.focus,.russian-city.looking,.place-ink.selected');
    const a = selectedPin ? 'map-mode:terrain' : target.dataset.action!;
    clearTip();
    sound.select();
    if (a === 'touch-group' || a === 'touch-front') {
      const mode = a === 'touch-group' ? 'group' : 'front';
      g.touchMode = g.touchMode === mode ? null : mode;
      render();
      if (g.touchMode) g.toast(mode === 'group'
        ? 'Tap companies to add or remove · Tap ground to move together'
        : 'Drag across the ground to draw a front · Tap Front to cancel');
      return;
    }
    const add = g.touchMode === 'group' && a.startsWith('select:');
    if (!add) g.touchMode = null;
    if (!add && a.startsWith('select:') && target.matches('#cards .unit')) {
      const id = Number(a.slice(7));
      const toggle = e.ctrlKey || e.metaKey;
      if (e.shiftKey) {
        const cards = Array.from(document.querySelectorAll<HTMLElement>('#cards .unit[data-action^="select:"]'),
          card => Number(card.dataset.action!.slice(7)));
        const span = cardSpan(cards, g.selected[0], id);
        select(toggle ? [...new Set([...g.selected, ...span])] : span);
        return;
      }
      action(a, toggle);
      return;
    }
    action(a, e.shiftKey || add);
  });
  const commands: Record<string, string> = {
    enter: 'begin',
    escape: 'escape',
    x: 'square',
    l: 'line',
    '[': 'narrower',
    ']': 'wider',
    g: 'rally',
    f: 'melee',
    b: 'build',
    y: 'defences',
    r: 'muster',
    v: 'scout',
    t: 'traditions',
    k: 'equipment',
    j: 'hospital',
    p: 'command',
    '<': 'duty',
    n: 'staff',
    u: 'support',
    h: 'camera',
    m: 'audio',
    home: 'home',
    c: 'center',
    '?': 'manual',
    '/': 'manual',
    '+': 'in',
    '=': 'in',
    '-': 'out',
    o: 'restore-line',
    i: 'fire',
    backspace: 'halt',
  };
  window.addEventListener('keydown', (e) => {
    if (e.target instanceof HTMLInputElement || e.target instanceof HTMLTextAreaElement ||
        e.target instanceof HTMLSelectElement || (e.target instanceof HTMLElement && e.target.isContentEditable)) {
      if (e.key === 'Escape') action('close');
      return;
    }
    const k = e.key.toLowerCase();
    if (k === 'tab') {
      if (g.panel || e.ctrlKey || e.altKey || e.metaKey) return;
      e.preventDefault();
      if (e.repeat) return;
      if (e.shiftKey) returnAngle = undefined;
      action(e.shiftKey ? 'map' : 'teamInk');
      return;
    }
    if (k === 'home' || k === 'escape') returnAngle = undefined;
    if (e.code === 'Space' && !g.panel && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) g.reviewing = true;
      return;
    }
    const digit = e.code.match(/^(?:Digit|Numpad)([0-9])$/)?.[1] ?? k;
    if (g.fighting) {
      const change = timeKey(e, g.paused ? 0 : g.prefs.speed);
      if (change !== undefined) {
        e.preventDefault();
        if (!e.repeat && change) action(change);
        return;
      }
    }
    if (
      g.fighting &&
      (!g.panel || g.panel === 'command') &&
      !g.tool &&
      e.shiftKey &&
      !e.metaKey &&
      !e.ctrlKey &&
      !e.altKey &&
      (k === 'x' || k === 'f' || k === 'g')
    ) {
      e.preventDefault();
      if (!e.repeat) action(k === 'g' ? 'focus' : k === 'x' ? 'brace' : 'bayonet');
      return;
    }
    if (g.panel) {
      if (
        g.reviewBookOpen &&
        (k === 'arrowleft' || k === 'arrowright') &&
        !e.altKey &&
        !e.metaKey &&
        !e.ctrlKey &&
        !e.shiftKey &&
        !e.defaultPrevented &&
        !(
          e.target instanceof HTMLElement &&
          (e.target.isContentEditable || e.target.closest('select,textarea,[role="slider"]'))
        )
      ) {
        e.preventDefault();
        if (!e.repeat) action('review-step:' + (k === 'arrowleft' ? -1 : 1));
        return;
      }
      if (
        g.panel === 'command' &&
        !e.ctrlKey &&
        !e.metaKey &&
        !e.altKey &&
        !e.shiftKey &&
        (k === 'p' || (g.fighting && ['backspace', 'i', 'g', 'f'].includes(k)))
      ) {
        e.preventDefault();
        if (!e.repeat) action(k === 'p' ? 'close' : commands[k]);
        return;
      }
      if (k === 'escape') action('escape');
      if (g.panel === 'posting' && k === 'enter' && !(e.target instanceof HTMLButtonElement)) {
        e.preventDefault();
        if (!e.repeat) action('pick-apply');
      }
      if (g.panel === 'road') {
        if (k === 'arrowleft' || k === 'arrowright') {
          e.preventDefault();
          action('road-stage:' + (g.roadDay + (k === 'arrowleft' ? -1 : 1)));
        } else if (
          k === 'enter' &&
          (!(e.target instanceof HTMLButtonElement) || e.target.classList.contains('waypoint'))
        ) {
          e.preventDefault();
          action('road-go');
        }
      }
      return;
    }
    if (e.altKey && !e.ctrlKey && !e.metaKey && Object.hasOwn(armKeys, e.code)) {
      e.preventDefault();
      if (!e.repeat) action('select-arm:' + armKeys[e.code as keyof typeof armKeys]);
      return;
    }
    const fn = /^f[1-9]$/.test(k);
    if (fn || /^[0-9]$/.test(digit)) {
      e.preventDefault();
      if (e.repeat) return;
      const n = Number(fn ? k.slice(1) : digit);
      if (e.ctrlKey || e.metaKey) {
        if (g.group.length) {
          g.groups.set(
            n,
            g.group.map((s) => s.id),
          );
          g.toast('Group ' + n + ' · ' + g.group.map((s) => g.c.companies[s.id].name).join(' / '));
        } else {
          g.groups.delete(n);
          g.toast('Group ' + n + ' reset');
        }
        render();
      } else {
        const ids = fn
          ? (n <= g.b.squads.length ? [n - 1] : [])
          : (commandGroups(g.b, g.groups).get(n) ?? []);
        if (!ids.length) return;
        select(ids, e.shiftKey);
        const now = performance.now();
        if (!e.shiftKey && (fn ? n + 10 : n) === lastNumber && now - numberTime < 355) {
          action('center');
          lastNumber = -1;
        } else {
          numberTime = now;
          lastNumber = fn ? n + 10 : n;
        }
      }
      return;
    }
    if ((e.ctrlKey || e.metaKey) && k === 'a') {
      e.preventDefault();
      action('all');
      return;
    }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'escape') cancel();
    if (e.shiftKey && (k === 'l' || (k === 'r' && !g.tool))) {
      e.preventDefault();
      if (!e.repeat) action(k === 'l' ? 'growth' : 'hire');
      return;
    }
    if (g.tool && ['r', 'q', 'e'].includes(k)) {
      e.preventDefault();
      if (!e.repeat) action('rotate', k === 'q' || (k === 'r' && e.shiftKey));
      return;
    }
    if (g.fighting && k === 'b' && e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) action('ground');
      return;
    }
    if (k === 't' && g.fighting && !e.ctrlKey && !e.metaKey && !e.altKey) {
      e.preventDefault();
      if (!e.repeat) action(e.shiftKey ? 'blue-torch' : 'torch');
      return;
    }
    if (g.fighting && k === 'r') {
      e.preventDefault();
      if (!e.repeat) action('pace');
      return;
    }
    if (g.fighting && k === 'o' && e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) action('mission');
      return;
    }
    if (g.fighting && k === 'j' && e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) action('refit');
      return;
    }
    if (g.fighting && (k === 'v' || k === 'j')) {
      e.preventDefault();
      if (!e.repeat) {
        const mode = k === 'j' ? 'hold' : 'volley';
        action('fire:' + (g.squad.fireMode === mode ? 'free' : mode));
      }
      return;
    }
    if (k === 'm' && e.shiftKey) {
      e.preventDefault();
      if (!e.repeat) {
        sound.wake();
        action('settings');
      }
      return;
    }
    if (k in commands) {
      e.preventDefault();
      if (!e.repeat) {
        sound.wake();
        action(k === 'i' && e.shiftKey ? 'priority' : commands[k]);
      }
    } else keys.add(k);
  });
  window.addEventListener('keyup', (e) => {
    if (e.code === 'Space') g.reviewing = false;
    keys.delete(e.key.toLowerCase());
  });
  document.addEventListener('visibilitychange', () => {
    if (document.hidden) g.reviewing = false;
  });
  window.addEventListener('blur', cancel);
  const cards = el('cards');
  cards.addEventListener(
    'wheel',
    (e) => {
      if (Math.abs(e.deltaY) <= Math.abs(e.deltaX) || cards.scrollWidth <= cards.clientWidth) return;
      cards.scrollLeft += e.deltaY * (e.deltaMode === 1 ? 14 : 1);
      e.preventDefault();
    },
    { passive: false },
  );
  canvas.addEventListener('contextmenu', (e) => e.preventDefault());
  canvas.addEventListener('auxclick', (e) => e.preventDefault());
  canvas.addEventListener(
    'wheel',
    (e) => {
      e.preventDefault();
      if (g.panel) return;
      const unit = e.deltaMode === 1 ? 14 : 1;
      view.magnify(
        Math.exp(-clamp(e.deltaY * unit * (e.ctrlKey ? 0.012 : 0.00165), -0.36, 0.36)),
        e.clientX,
        e.clientY,
      );
    },
    { passive: false },
  );
  const chart = (e: PointerEvent) => {
    const atlas = chartFor(g.b.map);
    const r = map.getBoundingClientRect();
    return {
      x: (((e.clientX - r.left) / r.width) * 420 - atlas.cx) / atlas.scale,
      z: (((e.clientY - r.top) / r.height) * 420 - atlas.cz) / atlas.scale,
    };
  };
  map.addEventListener('contextmenu', (e) => e.preventDefault());
  map.addEventListener('pointerdown', (e) => {
    if (g.panel) return;
    e.preventDefault();
    if (e.button === 2) {
      if (g.tool) action(g.defences ? 'defences' : 'build');
      else issue(chart(e), e.shiftKey, undefined, undefined, e);
      return;
    }
    if (g.watch) action('detach');
    map.setPointerCapture(e.pointerId);
    if (g.tactical) action('map');
    view.focus(chart(e));
  });
  map.addEventListener('pointermove', (e) => {
    if (map.hasPointerCapture(e.pointerId)) view.focus(chart(e));
  });
  canvas.addEventListener('dblclick', (e) => {
    if (g.panel || g.tool || e.button !== 0 || e.altKey || e.ctrlKey || e.metaKey || e.shiftKey) return;
    const p = at(e.clientX, e.clientY);
    if (p) action('watch:' + p.man.id);
  });
  // Overlay affordances must never swallow an order or middle-button orbit.
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (
        g.panel ||
        e.button === 0 ||
        !(e.target instanceof Element) ||
        !e.target.closest('#quick-skills,#training,.field-flag')
      )
        return;
      e.preventDefault();
      beginGesture(e);
    },
    true,
  );
  document.addEventListener('contextmenu', (e) => {
    if (e.target instanceof Element && e.target.closest('#quick-skills,#training,.field-flag'))
      e.preventDefault();
  });
  canvas.addEventListener('pointerdown', beginGesture);
  function beginGesture(e: PointerEvent) {
    if (g.panel) return;
    const x = e.clientX,
      y = e.clientY;
    returnAngle = undefined;
    displaced = false;
    if (e.button === 1) e.preventDefault();
    canvas.setPointerCapture(e.pointerId);
    down.set(e.pointerId, { x, y });
    if (down.size > 1) {
      two = true;
      drag = undefined;
      g.marquee = undefined;
      g.placing = undefined;
      g.preview = [];
      return;
    }
    const unit = at(x, y)?.man.company ?? -1;
    const mode =
      e.button === 1
        ? e.shiftKey
          ? 'pan'
          : 'turn'
        : e.altKey
          ? 'orbit'
          : g.aimOrder
            ? 'torch'
            : g.tool
              ? 'work'
              : e.button === 2 || (e.pointerType === 'touch' && g.touchMode === 'front')
                ? 'order'
                : e.pointerType === 'touch'
                  ? unit >= 0
                    ? 'soldier'
                    : 'touch'
                  : 'box';
    g.pointer = pointerAt(x, y);
    drag = {
      x,
      y,
      lastX: x,
      lastY: y,
      origin: g.pointer,
      mode,
      unit,
      shift: e.shiftKey,
      mark: mode === 'order' || mode === 'touch' ? enemy(x, y) : undefined,
    };
    if (mode === 'work' && !barrier(g.tool) && e.button === 0) g.placing = g.pointer;
    if (mode === 'soldier' && !g.touchMode && !g.selected.includes(unit)) select([unit]);
    if (g.camp) action('camp');
  }
  canvas.addEventListener('pointermove', (e) => {
    const x = e.clientX,
      y = e.clientY;
    if (two && down.size === 2) {
      const old = down.get(e.pointerId)!;
      const other = Array.from(down.entries()).find(([id]) => id !== e.pointerId)?.[1];
      if (!old || !other) return;
      const before = Math.hypot(old.x - other.x, old.y - other.y);
      const after = Math.hypot(x - other.x, y - other.y);
      if (before > 8 && after > 8) {
        // Each pointer contributes half of the midpoint movement. A symmetric
        // pinch cancels vertically, while parallel vertical strokes tilt the view.
        const twist = Math.atan2(y - other.y, x - other.x) - Math.atan2(old.y - other.y, old.x - other.x);
        view.orbit(twist, (old.y - y) * 0.0025);
        view.magnify(after / before, (x + other.x) / 2, (y + other.y) / 2);
        if (!g.watch) view.pan((old.x - x) / 2, 0);
      }
      down.set(e.pointerId, { x, y });
      return;
    }
    g.pointer = pointerAt(x, y);
    if (!drag) {
      if (e.pointerType !== 'touch') cursor = { x, y };
      updateHover(x, y);
      return;
    }
    const dx = drag.lastX - x,
      dy = drag.lastY - y;
    drag.lastX = x;
    drag.lastY = y;
    if (drag.mode === 'turn') {
      if (!displaced && Math.hypot(x - drag.x, y - drag.y) < 5) return;
      view.orbit((displaced ? dx : drag.x - x) * 0.006, (displaced ? dy : drag.y - y) * 0.005);
      displaced = true;
    } else if (drag.mode === 'orbit') view.orbit(dx * 0.006, dy * 0.005);
    else if (drag.mode === 'touch') {
      if (!displaced && Math.hypot(x - drag.x, y - drag.y) < 10) return;
      displaced = true;
      pan(dx, dy);
    } else if (drag.mode === 'pan') pan(dx, dy);
    else if (Math.hypot(x - drag.x, y - drag.y) >= 6) {
      if (
        drag.mode === 'work' &&
        barrier(g.tool) &&
        !g.placing &&
        (e.buttons === 2 || e.pointerType === 'touch')
      )
        g.placing = drag.origin;
      if (drag.mode === 'box') g.marquee = { x: drag.x, y: drag.y, w: x - drag.x, h: y - drag.y };
      if (drag.mode === 'order' || drag.mode === 'soldier') {
        g.preview = orders(
          marchingGroup(drag.shift),
          drag.mode === 'soldier' ? g.pointer : drag.origin,
          drag.mode === 'soldier' ? undefined : g.pointer,
          g.b.map,
        );
        fitMoves(g.b.map, g.fighting, g.preview, g.b.squads);
      }
    } else if (drag.mode === 'order') g.preview = [];
  });
  canvas.addEventListener('pointerup', (e) => {
    down.delete(e.pointerId);
    if (two) {
      if (!down.size) two = false;
      return;
    }
    if (!drag || g.panel) {
      cancel();
      return;
    }
    const d = drag,
      x = e.clientX,
      y = e.clientY;
    drag = undefined;
    const simple = !displaced && Math.hypot(x - d.x, y - d.y) < (e.pointerType === 'touch' ? 10 : 6);
    const aim = (g.pointer = pointerAt(x, y));
    if (d.mode === 'torch') {
      if (!g.aimOrder) return;
      if (e.button === 2) return action('escape');
      if (!simple) return;
      if (g.aimOrder === 'ground') return bombard(aim);
      const blue = g.aimOrder === 'blue';
      const message = g.b.pyres.orderAt(aim, g.group, blue);
      if (message) return g.toast(message);
      g.aimOrder = false;
      g.ping = { x: aim.x, z: aim.z, time: performance.now() };
      g.toast(blue ? 'Blue Flame ordered' : 'Torch ordered');
      render();
      return;
    }
    const gate =
      simple && (d.mode === 'box' || d.mode === 'touch') && d.unit < 0 && !d.shift && !enemy(x, y)
        ? gateAt(x, y)
        : undefined;
    const post =
      simple && (d.mode === 'box' || d.mode === 'touch' || d.mode === 'soldier') && !d.shift && !g.watch
        ? closestBuilding(g.c, aim)
        : undefined;
    if (post && isPost(post)) {
      if (d.unit >= 0) select([d.unit]);
      g.post = post;
      render();
      return;
    }
    if (d.mode === 'turn') {
      if (!displaced && simple) resetAngle();
    } else if (gate) g.b.toggleGate(gate);
    else if (d.mode === 'work') {
      if (barrier(g.tool)) {
        if (e.button === 2 || e.pointerType === 'touch') {
          if (!simple && !g.placing) g.placing = d.origin;
          action('place');
        } else action('defences');
      } else {
        if (simple) g.placing = undefined;
        action(e.button === 2 ? (g.defences ? 'defences' : 'build') : 'place');
        g.placing = undefined;
      }
    } else if (simple && (d.mode === 'soldier' || d.mode === 'box')) {
      if (d.unit >= 0) {
        const same = g.c.companies[d.unit].arm;
        if (e.metaKey || e.ctrlKey)
          select(
            g.b.squads.filter((s) => g.c.companies[s.id].arm === same && s.men.length).map((s) => s.id),
            d.shift,
          );
        else {
          select([d.unit], d.shift || g.touchMode === 'group');
        }
      } else if (!d.shift) select([]);
    } else if (d.mode === 'box' && !simple) {
      const ids = g.b.squads
        .filter((s) =>
          s.men.some((m) => {
            const p = view.screen(m.x, m.z, 1 + (m.lift ?? 0));
            return (
              p.x >= Math.min(x, d.x) &&
              p.x <= Math.max(x, d.x) &&
              p.y >= Math.min(y, d.y) &&
              p.y <= Math.max(y, d.y)
            );
          }),
        )
        .map((s) => s.id);
      select(ids, d.shift);
    } else if (d.mode === 'order' || d.mode === 'soldier' || (d.mode === 'touch' && simple)) {
      if (d.mode === 'order' && e.pointerType === 'touch' && simple) {
        g.preview = [];
        g.toast('Drag to draw a front · Tap Front to cancel');
        return;
      }
      g.touchMode = null;
      const begin = d.origin;
      const draw = d.mode === 'order' && !simple;
      issue(
        draw ? begin : aim,
        d.shift,
        draw ? aim : undefined,
        simple ? (d.mark && d.mark.health > 0 ? d.mark : enemy(x, y)) : undefined,
        (d.mode === 'order' || d.mode === 'touch') && simple ? e : undefined,
      );
    }
    g.preview = [];
    g.marquee = undefined;
  });
  canvas.addEventListener('pointerleave', () => {
    g.hover = -1;
    g.pointer = undefined;
    g.hoverMan = undefined;
    g.hoverEnemy = g.hoverGate = undefined;
    cursor = undefined;
  });
  canvas.addEventListener('pointercancel', cancel);
  return (dt: number) => {
    const key = (...names: string[]) => Number(names.some((k) => keys.has(k)));
    const d = dt * view.w * 0.55;
    const dx = key('d', 'arrowright') - key('a', 'arrowleft');
    const dy = key('s', 'arrowdown') - key('w', 'arrowup');
    if (dx || dy) pan(dx * d, dy * d);
    if (cursor && !drag && g.prefs.edge && !g.tactical && document.hasFocus()) {
      const edge = (v: number, span: number) =>
        clamp(Math.min(0, v - 16) / 16 + Math.max(0, v - span + 16) / 16, -1, 1);
      const side = edge(cursor.x, view.w),
        top = edge(cursor.y, view.h);
      if (side || top) pan(side * d, top * d);
    }
    if (cursor && !drag) {
      g.pointer = pointerAt(cursor.x, cursor.y);
      updateHover(cursor.x, cursor.y);
    }
    const rot = g.tool ? 0 : key('e') - key('q'),
      tilt = key('z') - key('y');
    if (rot || tilt) {
      returnAngle = undefined;
      view.orbit(rot * dt * 1.25, tilt * dt);
    }
    if (returnAngle) {
      const a = returnAngle;
      a.t = Math.min(1, a.t + dt / 0.42);
      const t = a.t * a.t * (3 - 2 * a.t);
      view.orbit(
        a.from + a.delta * t - view.yaw,
        a.pitch + (Math.atan(1 / Math.SQRT2) - a.pitch) * t - view.pitch,
      );
      if (a.t === 1) returnAngle = undefined;
    }
    skillHover();
  };
}
