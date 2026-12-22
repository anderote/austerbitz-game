import '@fontsource/jersey-10/latin-400.css';
import './style.css';
import { shells, ammunition } from '../regiment/battery-orders';
import { Battle, fireModes } from '../regiment/battle';
import { Table } from '../regiment/view';
import { battlePlan, type Point } from '../regiment/world';
import { campaignLength, stageOf } from '../regiment/road';
import { available, freePlaces, strength } from '../regiment/regiment';
import { capacity, priceEach } from '../regiment/units';
import { attributes, stats, points, canSpend, progress, service, perks } from '../regiment/growth';
import { kitKeys, kitList, requisition } from '../regiment/quartermaster';
import { type Action, type Army, type Facility, command, muster, houses, works, owner, ids } from './army';

import { companies, campaignLink } from './campaign';
import type { Campaign } from '../regiment/regiment';
import type { CampLink } from '../regiment/lan-camp';
import { FieldReview } from '../regiment/field-review';
import { cardSpan, commandGroups } from '../regiment/command-keys';
const review = new FieldReview();
let speed = 1;
function slots(b: Battle) {
  return Array.from(commandGroups(b, new Map()), ([key, group]) => ({
    key,
    members: group.filter((i) => mine().includes(i)),
  }));
}
const el = (id: string) => document.getElementById(id)!;
const field = el('field') as HTMLCanvasElement,
  overlay = el('overlay') as HTMLCanvasElement;
const ink = overlay.getContext('2d')!;
const camp = el('camp'),
  orders = el('orders'),
  status = el('status');
const url = '/seat/' + location.hash.slice(1);
let seat = -1,
  selected = 0,
  army: Army,
  battle: Battle | undefined,
  table: Table | undefined;
let epoch = '',
  ready: boolean[] = [],
  online: boolean[] = [],
  paused: boolean[] = [];
let connection = '',
  syncing = false;
let connected = false,
  tick = 0,
  timer = 0;
function toast(text: string) {
  el('toast').textContent = text;
  clearTimeout(timer);
  timer = window.setTimeout(() => (el('toast').textContent = ''), 2600);
}
function button(kind: string, label: string, key = '', disabled = false, active = false) {
  return (
    '<button data-kind="' +
    kind +
    '" data-key="' +
    key +
    '" ' +
    (disabled ? 'disabled' : '') +
    ' class="' +
    (active ? 'active' : '') +
    '">' +
    label +
    '</button>'
  );
}
let group: number[] = [],
  pin: (Point & { seat: number; until: number }) | undefined,
  pinging = false;
let pending = Promise.resolve();
function send(kind: string, key = '', extra: Partial<Action> & { campaign?: Campaign } = {}) {
  const body = JSON.stringify({ kind, key, id: selected, group, epoch, connection, ...extra });
  pending = pending
    .then(async () => {
      const res = await fetch(url, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body });
      if (!res.ok) toast('Order unavailable');
    })
    .catch(() => toast('Connection lost'));
}
const mine = () => (battle ? companies(battle.c, seat) : ids(seat));
const side = (id: number) => (battle?.c.wing ? Number(id >= battle.c.wing.split) : owner(id));
let saveTimer = 0;
let campaignHash = '';
let submitting = false;
function refreshBar() {
  const bar = camp.querySelector('#joint');
  if (!bar) return;
  const locked = ready[seat] || submitting || !connected;
  const peer = 1 - seat;
  const canReady = campaignHash && window.regimentCamp?.current?.status === 'camp';
  const message =
    !campaignHash && seat === 1
      ? 'Regiment I chooses the campaign'
      : !connected
        ? 'Reconnecting…'
        : !online[peer]
          ? 'Partner offline'
          : ready[peer]
            ? 'Partner ready'
            : locked
              ? 'Waiting for partner…'
              : 'Partner online';
  bar.innerHTML =
    '<b>Regiment ' +
    (seat ? 'II' : 'I') +
    '</b><span>' +
    message +
    '</span>' +
    (seat === 0 && campaignHash && !locked ? button('choose', 'Campaigns') : '') +
    (ready[seat]
      ? button('cancel', 'Cancel ready')
      : canReady
        ? button('deploy', 'Ready to deploy', '', locked, true)
        : '');
  const f = camp.querySelector('iframe');
  if (f) f.inert = locked;
}
function mountCamp(hash: string, book?: Pick<CampLink, 'current' | 'backup'>) {
  clearTimeout(saveTimer);
  campaignHash = hash;
  submitting = false;
  battle = undefined;
  camp.hidden = false;
  orders.hidden = field.hidden = overlay.hidden = status.hidden = true;
  orders.innerHTML = '';
  camp.innerHTML = '<div id="joint"></div>';
  const link: CampLink = {
    slot: String(seat),
    ...book,
    choose(key) {
      if (seat !== 0) return toast('Regiment I chooses the campaign');
      if (campaignLink(key) || key === '#title') {
        clearTimeout(saveTimer);
        if (link.current && link.current.status === 'camp') send('save', '', { campaign: link.current });
        send('route', key === '#title' ? '' : key);
      }
    },
    save(c) {
      if (window.regimentCamp !== link || submitting || ready[seat]) return;
      const first = !link.current;
      link.current = c;
      clearTimeout(saveTimer);
      const commit = () => send('save', '', { campaign: c });
      if (first) commit();
      else saveTimer = window.setTimeout(commit, 300);
      refreshBar();
    },
    ready(c, advance) {
      if (window.regimentCamp !== link || submitting || ready[seat]) return;
      clearTimeout(saveTimer);
      submitting = true;
      refreshBar();
      send(advance ? 'advance' : 'deploy', '', { campaign: c });
      pending.then(() => {
        submitting = false;
        refreshBar();
      });
    },
  };
  window.regimentCamp = link;
  const frame = document.createElement('iframe');
  frame.title = 'Austerbitz campaign';
  frame.src = '/campaign.html' + (hash || '#title');
  camp.append(frame);
  if (!hash && seat === 1) toast('Regiment I chooses the campaign for both players');
  refreshBar();
}
function drawCamp() {
  const { c, camps, report } = army,
    purse = camps[seat],
    co = c.companies[selected];
  const plan = battlePlan(c),
    xp = service(c, selected),
    budget = progress(co, xp);
  const locked = ready[seat] || c.status === 'victory';
  const draft = Math.max(
    0,
    Math.min(
      10,
      freePlaces(c),
      capacity(co.arm, c) - strength(c, selected),
      Math.floor(purse.cash / priceEach(co.arm, c)),
    ),
  );
  const skills = Object.entries(perks).filter(([, p]) => p.need.every((k) => co.training?.perks.includes(k)));
  camp.innerHTML = `<main>
 <header><img src="/regiment.svg"><div><small>AUSTERBITZ &nbsp; / &nbsp; LAN CO-OP</small><h1>${houses[seat]}</h1></div><strong>${purse.cash} crowns</strong></header>
 ${report ? '<div class="report">' + report + '</div>' : ''}
 <section class="route"><small>RUSSIA &nbsp; • &nbsp; DAY ${c.night} / ${campaignLength(c)} &nbsp; • &nbsp; GUARD</small>
 <h2>${stageOf(c)?.name} &nbsp; / &nbsp; ${plan.title}</h2>
 <p>${plan.report}</p>
 <div class="road">${Array.from({ length: campaignLength(c) }, (_, i) => '<i class="' + (i < c.night ? 'gold' : '') + '"></i>').join('')}</div>
 <b>${available(c).length} allied troops &nbsp; · &nbsp; ${plan.total} enemy &nbsp; · &nbsp; ${plan.waveCounts.length} waves</b>
 ${c.status === 'victory' ? '<h2>Campaign won</h2>' : button('ready', ready[seat] ? 'Cancel readiness' : 'Ready to deploy ›', '', false, true)}</section>
 <h3>Regimental camp</h3>
 <div class="facilities">${(Object.keys(works) as Facility[])
   .map((k) => {
     const level = purse[k],
       price = 50 + level * 25;
     return button(
       'build',
       works[k][0] +
         ' ' +
         level +
         '/3 <b>' +
         (level === 3 ? 'Max' : price + ' cr') +
         '</b><p>' +
         works[k][1] +
         ' per level</p>',
       k,
       locked || level === 3 || purse.cash < price,
     );
   })
   .join('')}</div>
 <div class="desk"><article><h3>Companies</h3>${ids(seat)
   .map((i) =>
     button(
       'select',
       c.companies[i].name +
         ' <b>' +
         available(c, i).length +
         '</b><small>' +
         c.companies[i].arm +
         '</small>',
       String(i),
       false,
       i === selected,
     ),
   )
   .join('')}</article>
 <article><h3>${co.name} &nbsp; · &nbsp; Level ${budget.level}</h3>
 ${button('draft', 'Recruit ' + draft + ' · ' + draft * priceEach(co.arm, c) + ' cr', 'draft', locked || !draft)}
 <h4>Training &nbsp; / &nbsp; ${budget.stats} points</h4>
 <div class="row">${attributes.map((k) => button('skill', stats[k].name + ' ' + points(co, k) + ' +', k, locked || !canSpend(co, xp, k))).join('')}</div>
 <h4>Skills &nbsp; / &nbsp; ${budget.perks} available</h4>
 <div class="grid">${skills.map(([k, p]) => button('skill', p.name + (co.training?.perks.some((x) => x === k) ? ' ✓' : '') + '<p>' + p.text + '</p>', k, locked || !canSpend(co, xp, k))).join('')}</div>
 <h4>Equipment</h4>
 <div class="grid">${kitKeys
   .map((k) => {
     const { lines, cost } = requisition(c, [selected], [k], true);
     if (!lines.length) return '';
     const t = kitList[k].tiers[co.gear[k] + 1];
     return button(
       'gear',
       t.name + ' <b>' + cost + ' cr</b><p>' + t.desc + '</p>',
       k,
       locked || cost > purse.cash,
     );
   })
   .join('')}</div></article></div></main>`;
}
function hud() {
  if (seat < 0) return;
  refreshBar();
  const partner = 1 - seat;
  const note = !connected
    ? 'Reconnecting…'
    : !online[partner]
      ? 'Waiting for ' + houses[partner]
      : syncing
        ? 'Synchronizing battle…'
        : paused.some(Boolean)
          ? 'Paused by ' + houses[paused.indexOf(true)]
          : houses[partner] + (ready[partner] ? ' · Ready' : ' · Online');
  const s = (battle ? houses[seat] + ' · ' + speed + '× &nbsp; / &nbsp; ' : '') + note;
  if (status.innerHTML !== s) status.innerHTML = s;
}
let aim = '', previous = '';
function drawOrders() {
  const b = battle!;
  const s = b.squads[selected],
    deploy = b.state === 'deploy';
  const groupSquads = group.map(i => b.squads[i]);
  const guns = groupSquads.filter(s => b.guns.calibre(s));
  const shell = guns[0] && b.shell(guns[0]);
  const groups = slots(b);
  const html = `<div id="mission"><b>${b.plan.title} · ${deploy ? 'Deployment' : 'Wave ' + b.wave + '/' + b.plan.waveCounts.length}</b>
 <div>${b.fit} allied · ${b.remaining} enemy · ${Math.floor(b.time)} s</div>
 ${b.orders?.active ? b.orders.objective + ' · ' + b.orders.summary + '<p>' + b.orders.detail + '</p>' : b.plan.report}</div>
 <div id="buttons">${button('overview', 'Map')}${button('art', table?.pixelArt ? 'Pixel art' : 'Original')}${button('ink', 'Team ink', '', false, table?.teamInk)}${button('focus', 'Focus')}${button('ping', 'Ping', '', false, pinging)}
 ${deploy ? button('ready', ready[seat] ? 'Cancel' : 'Start battle', '', false, true) : button('pause', paused[seat] ? 'Resume' : 'Pause')}
 ${b.orders?.decision ? button('accord', 'Accept terms', 'yes') + button('accord', 'Refuse', 'no') : ''}
 ${b.blight?.unrest.offeredNow ? button('parley', 'Truce · 30s', 'yes') + button('parley', 'Fight on', 'no') :
   b.ceasefire ? '<span>Truce · ' + Math.ceil(b.blight!.unrest.ceaseUntil-b.time) + 's</span>' : ''}
 ${b.canConclude ? button('conclude', 'Claim victory', '', false, true) : ''}</div>
 <footer><div class="row roster">${mine()
   .map((i) =>
     button(
       'select',
       (groups.find((g) => g.members.includes(i))?.key ?? '–') +
         ' · ' +
         b.c.companies[i].arm +
         '<small>' +
         b.squads[i].men.length +
         ' fit</small>',
       String(i),
       false,
       group.includes(i),
     ),
   )
   .join('')}</div>
 <div class="row"><b>${group.length > 1 ? group.length + ' companies' : b.c.companies[selected].name + ' · ' + Math.round(s.morale) + ' morale'}</b>
 ${Object.entries(fireModes)
   .map(([key, name]) => button('fire', name, key, false, key === s.fireMode))
   .join('')}
 ${deploy ? '' : button('rally', b.rally > 0 ? 'Rally ' + Math.ceil(b.rally) : 'Rally army', '', b.rally > 0) + button('signal', 'Signal')}
 ${button('halt', 'Halt')}${button('pace', 'Run', '', false, !!s.quickMarch)}${button('brace', 'Brace', '', deploy)}${button('charge', 'Charge', '', deploy)}</div>
 ${!deploy && (guns.length || b.pyres.equipped(groupSquads)) ? '<div class="row">' +
    (guns.length ? button('aim-ground', aim === 'bombard' ? 'Cancel aim' : 'Attack ground', '', false, aim === 'bombard') +
      button('shell', ammunition[shell].name, shells[(shells.indexOf(shell)+1)%shells.length]) +
      button('spike', guns.some(s => s.spikeUntil) ? 'Cancel spike' : 'Spike guns · 4s') : '') +
    (b.pyres.equipped(groupSquads) ? button('aim-torch', 'Torch', '', false, aim === 'torch') : '') +
    (b.pyres.blueEquipped(groupSquads) ? button('aim-blue', 'Blue Flame', '', false, aim === 'blue') : '') + '</div>' : ''}
 <small>Tab for ink · Digits by type · F1–F9 by company · Shift for range · Tap ground to move · Right-drag to form a line · Drag to pan · Scroll to zoom · Q/E rotate · Shift queues</small></footer>`;
  // Don't replace the controls under a pointer when a clock or casualty count changes.
  const split = html.indexOf('<div id="buttons">');
  const controls = html.slice(split);
  if (controls !== previous || !orders.firstElementChild) {
    orders.innerHTML = html;
    previous = controls;
  } else orders.firstElementChild.outerHTML = html.slice(0, split);
}
function select(i: number, multi = false) {
  if (multi && battle) {
    if (!group.includes(i)) group.push(i);
    else if (group.length > 1) group = group.filter((n) => n !== i);
  } else group = [i];
  selected = group.at(-1)!;
  if (battle) drawOrders();
  else drawCamp();
}
document.addEventListener('click', (e) => {
  const btn = (e.target as HTMLElement).closest('button');
  if (!btn) return;
  const { kind, key } = btn.dataset;
  if (kind?.startsWith('aim-')) {
    const mode = kind === 'aim-ground' ? 'bombard' : kind.slice(4);
    aim = mode === aim ? '' : mode;
    pinging = false;
    return drawOrders();
  }
  aim = '';
  if (kind === 'choose') return window.regimentCamp?.choose('#title');
  if (kind === 'deploy') return window.regimentCamp?.prepare?.();
  if (kind === 'select' && battle && e.shiftKey) {
    const span = cardSpan(mine(), group[0], Number(key));
    group = e.ctrlKey || e.metaKey ? [...new Set([...group, ...span])] : span;
    selected = group.at(-1)!;
    drawOrders();
  } else if (kind === 'select') select(Number(key), e.ctrlKey || e.metaKey);
  else if (kind === 'art' && table) {
    table.pixelArt = !table.pixelArt;
    drawOrders();
  } else if (kind === 'ink' && table) {
    table.teamInk = !table.teamInk;
    drawOrders();
  } else if (kind === 'ping') {
    pinging = !pinging;
    drawOrders();
  } else if (kind === 'overview') table?.overview(innerHeight - 128);
  else if (kind === 'focus' && battle) table?.focus(battle.squads[selected].at, 1);
  else if (kind) send(kind, key);
});
function resize() {
  overlay.width = innerWidth;
  overlay.height = innerHeight;
  table?.resize();
}
window.onresize = resize;
function advance(target: number) {
  while (tick < target) {
    battle!.step();
    if (tick < target - 6) battle!.effects.length = 0;
    tick++;
  }
}
function replay({ tick: t, seat: i, action }: { tick: number; seat: number; action: Action }) {
  advance(t);
  if (action.kind === 'ready') battle!.begin();
  else command(battle!, i, action);
}
function join() {
  setInterval(() => {
    if (connected) send('heartbeat');
  }, 3000);
  const source = new EventSource(url);
  source.onerror = () => {
    connected = false;
    if (source.readyState === 2) status.textContent = 'Seat unavailable. Use the current link from the host.';
    else hud();
  };
  let queue = Promise.resolve();
  source.onmessage = (e) => {
    queue = queue
      .then(() => receive(e))
      .catch((error) => {
        console.error(error);
        status.textContent = 'Unable to load battle · Reload to reconnect';
        source.close();
        connected = false;
      });
  };
  async function receive(e: MessageEvent) {
    const m = JSON.parse(e.data);
    if (m.replaced) {
      connected = false;
      battle = undefined;
      source.close();
      document.body.innerHTML = '<main>This command has moved to another window.</main>';
      return;
    }
    connected = true;
    if (m.seat !== undefined) {
      if (seat < 0) selected = m.seat * 9;
      seat = m.seat;
      connection = m.connection;
      document.body.className = seat ? 'second' : 'first';
    }
    if (m.epoch) {
      speed = m.speed;
      syncing = m.syncing;
      epoch = m.epoch;
      ready = m.ready;
      paused = m.paused;
      online = m.online;
      hud();
    }
    if (m.warning) toast(m.warning);
    if (m.route !== undefined) {
      mountCamp(m.route, m.book);
      return;
    }
    if (m.army) {
      clearTimeout(saveTimer);
      delete window.regimentCamp;
      status.hidden = false;
      army = m.army;
      group = [selected];
      pin = undefined;
      aim = '';
      pinging = false;
      tick = 0;
      camp.hidden = m.phase !== 'camp';
      orders.hidden = field.hidden = overlay.hidden = !camp.hidden;
      if (!camp.hidden) {
        battle = undefined;
        orders.innerHTML = '';
      } else {
        camp.innerHTML = '';
        battle = muster(army.c);
        selected = mine()[0];
        group = [selected];
        // Long rejoins must let the browser paint and send heartbeats.
        let cursor = 0;
        do {
          const limit = Math.min(tick + 48, m.tick);
          while (cursor < m.log.length && m.log[cursor].tick <= limit) replay(m.log[cursor++]);
          advance(limit);
          if (tick < m.tick) {
            status.textContent = 'Restoring battle · ' + Math.floor((100 * tick) / m.tick) + '%';
            await new Promise((resolve) => setTimeout(resolve, 0));
          }
        } while (tick < m.tick);
        if (m.phase === 'fight') send('caughtUp');
        table ??= new Table(field, battle);
        table.ownCompanies = mine();
        resize();
        battle.effects.length = 0;
        table.draw(battle, 0);
        table.overview(innerHeight - 128);
      }
    }
    if (m.ping) pin = { ...m.ping, until: performance.now() + 5000 };
    if (m.start) battle!.begin();
    if (m.entry) replay(m.entry);
    if (m.tick !== undefined && battle) advance(m.tick);
    if (m.epoch || m.entry) {
      if (battle) drawOrders();
      else if (army && !window.regimentCamp) drawCamp();
    }
  }
}
let down: { x: number; y: number; button: number; last: Point } | undefined;
field.oncontextmenu = (e) => e.preventDefault();
field.onpointerdown = (e) => {
  field.setPointerCapture(e.pointerId);
  down = { x: e.clientX, y: e.clientY, button: e.button, last: { x: e.clientX, z: e.clientY } };
};
field.onpointermove = (e) => {
  if (!down) return;
  if (down.button !== 2) table?.pan(down.last.x - e.clientX, down.last.z - e.clientY);
  down.last = { x: e.clientX, z: e.clientY };
};
field.onpointercancel = () => (down = undefined);
field.onpointerup = (e) => {
  if (!battle || !table || !down) return;
  const { x, y, button } = down;
  down = undefined;
  const drag = Math.hypot(e.clientX - x, e.clientY - y) > 6;
  if (button !== 2 && drag) return;
  if (pinging) {
    pinging = false;
    send('ping', '', table.pick(x, y));
    drawOrders();
    return;
  }
  const picked = table.pick(x, y);
  if (aim && !drag) {
    if (button === 0) send(aim === 'bombard' ? 'bombard' : 'torch', aim, picked);
    aim = '';
    drawOrders();
    return;
  }
  if (!drag && battle.state === 'fight' && (button === 2 || !e.shiftKey)) {
    const gun = battle.guns.at(picked) ?? battle.guns.at(table.pick(x, y, 2.25));
    if (gun) {
      if (!gun.spiked) send('recover-gun', '', { x: gun.x, z: gun.z });
      return;
    }
  }
  if (button === 0) {
    const flag = mine().find((i) => {
      const at = battle!.squads[i].at,
        p = table!.screen(at.x, at.z, 2);
      return Math.hypot(p.x - x, p.y - y) < 18;
    });
    if (flag !== undefined) return select(flag, e.shiftKey);
  }
  send('move', '', {
    ...table.pick(x, y),
    end: drag ? table.pick(e.clientX, e.clientY) : undefined,
    queue: e.shiftKey,
  });
};
field.onwheel = (e) => {
  e.preventDefault();
  table?.magnify(Math.exp(-e.deltaY * 0.0015), e.clientX, e.clientY);
};
window.onkeydown = (e) => {
  if (!battle || !table) return;
  if (e.key === 'Tab' && !e.shiftKey && !e.ctrlKey && !e.metaKey && !e.altKey) {
    e.preventDefault();
    if (!e.repeat) {
      table.teamInk = !table.teamInk;
      drawOrders();
    }
    return;
  }
  if (/^Digit[0-9]$/.test(e.code) && !e.metaKey && !e.ctrlKey) {
    const ids = slots(battle).find((s) => s.key === Number(e.code.slice(-1)))?.members;
    if (ids?.length) {
      group = e.shiftKey ? [...new Set([...group, ...ids])] : ids;
      selected = group.at(-1)!;
      drawOrders();
    }
  }
  if (/^F[1-9]$/.test(e.code)) {
    e.preventDefault();
    const id = mine()[Number(e.code.slice(-1)) - 1];
    if (id !== undefined) select(id, e.shiftKey);
  }
  if (!e.repeat && battle.state === 'fight' && !e.metaKey && !e.ctrlKey && (e.key === ',' || e.key === '.')) {
    send('speed', e.key === ',' ? 'down' : 'up');
  }
  if (e.key === 'q' || e.key === 'e') table.orbit(e.key === 'q' ? -0.12 : 0.12);
  if (e.key === ' ') {
    e.preventDefault();
    if (!e.repeat && battle.state === 'fight') send('pause');
  }
};
function mark(p: Point, label: string, colour: string) {
  const { x, y } = table!.screen(p.x, p.z, 2);
  ink.fillStyle = '#10202d';
  ink.fillRect(x - 13, y - 10, 26, 20);
  ink.strokeStyle = ink.fillStyle = colour;
  ink.strokeRect(x - 13, y - 10, 26, 20);
  ink.fillText(label, x, y + 5);
}
let last = performance.now(),
  updated = 0;
function frame(now: number) {
  if (battle && table) {
    table.draw(battle, Math.min(0.1, (now - last) / 1000), { selected: group, hover: -1 });
    battle.effects.length = 0;
    ink.clearRect(0, 0, innerWidth, innerHeight);
    review.selection(ink, table, {
      b: battle,
      c: battle.c,
      selected: group,
      fighting: battle.state === 'fight',
    });
    ink.font = 'bold 14px monospace';
    ink.textAlign = 'center';
    for (const s of battle.squads)
      if (s.men.length)
        mark(
          s.at,
          (side(s.id) ? 'B' : 'A') + (s.id - (side(s.id) ? (battle.c.wing?.split ?? 9) : 0) + 1),
          group.includes(s.id) ? '#ffe276' : side(s.id) ? '#ffad99' : '#87deff',
        );
    for (const g of battle.guns.pieces) if (!g.spiked) mark(g, '⚙', '#ffdb85');
    for (const s of battle.squads) if (s.bombard && group.includes(s.id)) mark(s.bombard, '⊕', '#ffb175');
    for (const m of battle.orders?.marks ?? []) {
      ink.beginPath();
      for (let i = 0; i <= 48; i++) {
        const p = table.screen(
          m.x + Math.cos((i * Math.PI) / 24) * m.radius,
          m.z + Math.sin((i * Math.PI) / 24) * m.radius,
        );
        ink.lineTo(p.x, p.y);
      }
      ink.strokeStyle = '#ffe47a';
      ink.stroke();
      mark(m, String.fromCharCode(65 + m.index), '#ffe47a');
    }
    if (pin && pin.until > now) {
      const p = table.screen(pin.x, pin.z, 2);
      ink.beginPath();
      ink.arc(p.x, p.y, 22 + ((pin.until - now) % 900) / 25, 0, Math.PI * 2);
      ink.strokeStyle = pin.seat ? '#ffad99' : '#87deff';
      ink.stroke();
      mark(pin, pin.seat ? 'B!' : 'A!', ink.strokeStyle);
    }
    const s = battle.squads[selected];
    if (s.men.length) {
      const from = table.screen(s.at.x, s.at.z),
        to = table.screen(s.order.x, s.order.z);
      ink.strokeStyle = '#ffe276';
      ink.beginPath();
      ink.moveTo(from.x, from.y);
      ink.lineTo(to.x, to.y);
      ink.stroke();
    }
    if (down?.button === 2) {
      ink.beginPath();
      ink.moveTo(down.x, down.y);
      ink.lineTo(down.last.x, down.last.z);
      ink.stroke();
    }
    if (now - updated > 350) {
      drawOrders();
      updated = now;
    }
  }
  last = now;
  requestAnimationFrame(frame);
}
if (/^#[a-f0-9]{32}$/.test(location.hash)) {
  join();
  requestAnimationFrame(frame);
} else
  camp.innerHTML =
    '<main><h1>Austerbitz</h1>Open your regiment’s private link from the host terminal.</main>';
