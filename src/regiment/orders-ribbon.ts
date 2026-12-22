import { engagements } from './engagements';
import { positions } from './imperial-reserve';
import { passage } from './passage';
import { originName } from './blight';
import type { Session } from './state';
import { el, safe } from './state';
import { icon } from './insignia';
import { ranks } from './world';

import './orders-ribbon.css';

const cmd = (action: string, text: string, tip: string, cl = '', disabled = false) =>
  '<button type="button" data-action="' +
  action +
  '" data-tip="' +
  safe(tip) +
  '" class="' +
  cl +
  '"' +
  (disabled ? ' disabled' : '') +
  '>' +
  text +
  '</button>';
let last = '',
  actor: object | undefined;
export function orderRibbon(g: Session) {
  const h = el('dispatch-orders');
  const o = g.b.orders;
  h.hidden = !!g.c.route?.survival || !o || g.cinematic || !!g.tool || !!g.panel || g.c.status !== 'camp' || g.tactical;
  if (!o || h.hidden) return;
  const engagement = o.script.engagement && engagements[o.script.engagement];
  const relief = o.relief;
  const march = o.march;
  const waves = relief?.waves ?? [];
  const guard = o.imperial;
  const signal = g.fighting && !o.complete && !o.failed && !o.decision ? o.actionPlan?.signal : undefined;
  const condition = guard?.state;
  const details = g.showOrders;
  const field = o.ceremonial ? undefined : g.b.command;
  const request = (!o.decision && field?.request) || undefined;
  const haunt = g.b.blight,
    source = o.decision ? undefined : haunt?.signal;
  const unrest = haunt?.unrest;
  const drift = unrest?.wave;
  const offered = unrest?.offeredNow;
  const truce = !!unrest?.truce;
  const fever = g.b.hasCamp ? (haunt?.unwell.size ?? 0) : 0;
  const info = details ? field?.sign : '';
  const incoming = g.b.reinforcements;
  const column = incoming.length
    ? 'French reinforcements · ' +
      incoming
        .filter((p) => p.wave === incoming[0].wave)
        .map((p) => ranks[p.id])
        .join(', ') +
      ' by wave ' +
      incoming[0].wave
    : '';
  const lines = details && field?.seen ? field.army.situation : '';
  const available = (g.c.baggage?.supplies ?? 0) >= 5;
  const canSend = g.selected.length > 0 && !!g.squad.men.length && !g.squad.routing;
  const sent = request?.sent;
  const decision = o.decision;
  const choose = !g.fighting && o.script.posts;
  const duty = o.step;
  const crossing = duty?.action === 'cross' ? o.crossing : undefined;
  const units = o.marks.filter((p) => !p.goal);
  const detailsFor = units.map((p) => o.detailFor(g.squad, p));
  const pair = details ? o.pair(g.selected) : undefined;
  const torches = details && !g.fighting
    ? g.b.squads.filter(s=>s.men.length && g.c.companies[s.id].gear.torches).map(s=>ranks[s.id])
    : [];
  const key = [
    torches.join(','),
    o.rallying ? o.musterSize : 0,
    march?.intelligence,
    march?.instruction,
    march?.report,
    march?.response,
    column,
    waves.map((w) => w.id).join(','),
    condition,
    signal?.title,
    pair?.map((p) => p.s.id + '-' + p.hold).join(','),
    ...detailsFor.map((s) => s.id),
    details,
    info,
    lines,
    details ? g.b.wings.map((w) => w.assignment).join(',') : '',
    request?.wing.id,
    source?.number,
    offered, truce, drift?.wing,
    source?.sent,
    !!fever,
    available,
    sent,
    canSend,
    g.id,
    g.fighting,
    o.index,
    o.waiting,
    o.posting,
    decision,
    g.selected.length,
    o.failed,
    ...detailsFor.map((s) => s.id + '-' + (!!s.men.length && !s.routing && o.eligible(s))),
    ...units.map((p) => p.guard + '-' + !!p.enemyHeld + '-' + p.name.split(' · ')[0]),
  ].join('/');
  if (key !== last || actor !== o) {
    last = key;
    actor = o;
    h.classList.toggle('detail', details);
    h.classList.toggle('decision', decision);
    const panels = o.script.path
      .map(
        (s, i) =>
          '<li class="' +
          (i < o.index ? 'met' : i === o.index ? 'live' : '') +
          '"><span>' +
          (i < o.index ? '✓' : i + 1) +
          '</span>' +
          safe(march?.confirmed && i === 1 ? 'Secure ' + march.second.name : s.name) +
          '</li>',
      )
      .join('');
    const options = choose
      ? '<div class="posting">' +
        choose
          .map(([, name], i) =>
            cmd('posting:' + i, safe(name), 'Take this posting', o.posting === i ? 'chosen' : ''),
          )
          .join('') +
        '</div>'
      : '';
    const imperial = () => {
      if (!guard) return '';
      const r = guard.report;
      const title = icon('crown') + 'Napoleon · Imperial Guard';
      const reminder =
        'Send your ready Guard companies once. Half of the veterans must reach the gold circle. French formations within 29 m rally and recover.';
      if (r) {
        return (
          '<div class="guard-order">' +
          cmd(
            'guard-find',
            icon('crown') +
              ' ' +
              positions[r.sector] +
              ' · ' +
              (r.rallied !== undefined
                ? 'Rallied ' + r.rallied
                : condition === 'lost'
                  ? 'Guard broken'
                  : '<b id="vanguard-count"></b> in place'),
            'Locate the Guard order · ' + r.sent + ' veterans committed',
          ) +
          '</div>'
        );
      }
      return (
        '<div class="guard-order"><strong data-tip="' +
        reminder +
        '">' +
        title +
        '</strong>' +
        (!g.fighting
          ? '<span>One sector rally during battle</span>'
          : condition === 'absent'
            ? '<span>Guard unavailable</span>'
            : '<div class="posting">' +
              positions
                .map((name, i) =>
                  cmd('guard-go:' + i, name, 'Commit the Guard at ' + name + ' · ' + reminder),
                )
                .join('') +
              '</div>') +
        '</div>'
      );
    };
    const counts = crossing
      ? '<div class="bridge-counts">' +
        cmd(
          'find-order:0',
          icon('people') + 'Foot <b id="foot-roll"></b>',
          'West bridge · Get at least ' +
            passage.foot.toLocaleString('en-US') +
            ' marchers across. Click to locate the bridge.',
        ) +
        cmd(
          'find-order:1',
          icon('wagon') + 'Wagons <b id="train-roll"></b>',
          'East bridge · Bring at least ' +
            passage.wagons +
            ' wagons across with the wounded. Click to locate the bridge.',
        ) +
        '</div>'
      : '';
    const response = decision
      ? '<div class="reply">' +
        (o.options ? o.options.map(([text,tip],i) => cmd(i ? 'decline' : 'agree',safe(text),tip,i ? '' : 'chosen')).join('') :
         duty?.action === 'bell'
          ? cmd('agree', 'Ring the bell', 'Sound the final signal', 'chosen')
          : cmd('agree', 'Accept truce', 'Surviving opponents can join your allies.', 'chosen') +
            cmd('decline', 'Refuse · +8%', 'Keep the escorts with the convoy. Recover up to 8% integrity.')) +
        '</div>'
      : '';
    const links = units
      .map(
        (p, i) =>
          '<div class="duty-line">' +
          cmd(
            'find-order:' + i,
            '<span>' + String.fromCharCode(65 + i) + '</span>' + safe(p.name.split(' · ')[0]),
            p.enemyHeld
              ? 'Clear the enemy, then keep your company in the ring for 1.5 s to recapture it.'
              : 'Find the position',
            p.enemyHeld ? 'focus occupied' : 'focus',
          ) +
          cmd(
            'detail-order:' + i + (detailsFor[i] !== g.squad ? ':' + detailsFor[i].id : ''),
            'Send ' + ranks[detailsFor[i].id],
            detailsFor[i] === g.squad
              ? 'Order the selected company to this posting'
              : march
                ? march.instruction
                : o.rearGuard ? o.rearGuard.instruction
                : (o.step?.special === 'colours' ? 'This duty needs an officer or flag bearer. Send ' : 'Send the nearest available company, ') +
                  g.c.companies[detailsFor[i].id].name +
                  '.',
            'send',
            !detailsFor[i].men.length || !!detailsFor[i].routing || !o.eligible(detailsFor[i]) || o.waiting,
          ) +
          '</div>',
      )
      .join('');
    const dual = pair
      ? '<div class="duty-line">' +
        cmd(
          'cover-pair:' + pair.map((p) => p.s.id).join(','),
          (pair.every((p) => p.hold) ? 'Posted' : 'Cover both') +
            ' · ' +
            pair.map((p) => ranks[p.s.id]).join(' + '),
          pair.map((p) => ranks[p.s.id] + ' → ' + p.post.name.split(' · ')[0]).join(' · ') +
            '. Select two companies to choose the pair.',
          'send paired',
          pair.every((p) => p.hold),
        ) +
        '</div>'
      : '';
    const colours = offered
      ? '<div class="reply">' +
        cmd('cease-fire', 'Truce · <b id="parley-clock"></b>', 'Both armies hold their fire against each other for 30 seconds. The dead are still fair targets.', 'chosen') +
        cmd('refuse-flag', 'Fight on', 'Decline the temporary truce.') + '</div>'
      : truce ? '<div class="duty-line"><button disabled>Truce · Fire only at the dead · <b id="parley-clock"></b></button></div>' : '';
    const drifting = drift ? '<div class="duty-line phantom">' +
      cmd('find-invasion', (drift.wing < 0 ? 'West' : 'East') + ' road · Dead approaching <b id="stray-clock"></b>',
        'Your guns or theirs have drawn a horde. Show the road.', 'focus') + '</div>' : '';
    const warning = source
      ? '<div class="duty-line phantom">' +
        cmd(
          'find-source',
          originName[source.kind] + ' <b id="source-clock"></b>',
          'Find the outbreak. Hold the circle for five seconds to stop it.',
          'focus',
        ) +
        cmd(
          'seal',
          canSend ? (source.sent === g.id ? ranks[g.id] + ' sent' : 'Seal · ' + ranks[g.id]) : 'Select unit',
          'Order the selected company to contain the rising.',
          'send',
          !canSend,
        ) +
        '</div>'
      : '';
    const dispatch = request
      ? '<div class="neighbour"><button data-action="aid-find" data-tip="Find the allied rendezvous. Hold for four seconds to rally the regiment and earn six supplies on victory.">' +
        icon('flag') +
        '<span>' +
        safe(request.wing.name) +
        ' asks for help</span><b id="aid-clock"></b></button>' +
        '<div class="reply">' +
        cmd(
          'aid-send',
          sent !== undefined && sent === g.id
            ? ranks[g.id] + ' sent'
            : canSend
              ? 'Send ' + ranks[g.id]
              : 'Select unit',
          'Move the selected company to the turquoise circle. Hold four seconds.',
          'send',
          !canSend,
        ) +
        cmd('aid-stores', '5 supplies', 'Send immediate relief from the train.', '', !available) +
        cmd('aid-pass', 'Pass', 'Leave this wing to defend itself.') +
        '</div></div>'
      : '';
    const lead = detailsFor[0];
    const scouting = march
      ? '<div class="march-report"><div class="duty-line">' +
        cmd(
          'march-find',
          '◆ ' + safe(march.indicator?.name ?? march.route.junction.name),
          o.index === 1
            ? 'Inspect the road junction'
            : march.confirmed
              ? 'Locate the reserve'
              : 'Locate the blue diamond · Halt here for 3 s',
          'focus',
        ) +
        (g.fighting && !march.confirmed
          ? cmd(
              'march-scout',
              canSend ? 'Scout · ' + ranks[g.id] : 'Select unit',
              'Send this company to observe the enemy from the lookout.',
              'send',
              !canSend,
            )
          : o.index === 1 && lead && !details
            ? cmd(
                'detail-order:0:' + lead.id,
                'Send ' + ranks[lead.id],
                march.instruction,
                'send',
                !lead.men.length || !!lead.routing || !o.eligible(lead),
              )
            : '') +
        '</div><p>' +
        safe(march.intelligence) +
        '</p></div>'
      : '';
    const intelligence = march
      ? '<div class="opponent"><b>Scout report</b><span>' +
        safe(march.report + (o.index === 0 ? ' ' + march.response : '')) +
        '</span></div>'
      : field
        ? '<div class="opponent"><b>' +
          safe(field.commander) +
          ' · ' +
          safe(info) +
          '</b><span>' +
          safe(field.plan.description) +
          '</span>' +
          (lines ? '<small>' + safe(lines) + '</small>' : '') +
          (column ? '<small>' + safe(column) + '</small>' : '') +
          (g.b.wings.length
            ? '<small>' + [
                ...g.b.wings.filter((w) => !w.formation).map((w) => safe(w.rank + 'e ' + w.assignment)),
                ...(g.b.plan.army?.positions.length ? [g.b.plan.army.positions.length + ' supporting battalions'] : []),
              ].join(' · ') + '</small>'
            : '') +
          '</div>'
        : '';
    const title =
      '<b>' +
      (o.complete ? '✓' : o.index + 1 + '/' + o.count) +
      '</b><span>' +
      safe(o.objective) +
      '<small id="duty-counter"></small></span><i aria-hidden="true">' +
      (details ? '−' : '+') +
      '</i>';
    const arrivals = !waves.length
      ? ''
      : '<div class="arrival-plan">' +
        (g.fighting ? (relief?.landing ? '<span>Boats</span>' : '<span>Relief</span>') : '<span>Assign ' + ranks[g.id] + '</span>') +
        waves
          .map((w, i) => {
            const label = '<b>' + ranks[w.id] + '</b> · <span id="relief-' + i + '"></span>';
            return g.fighting
              ? '<span>' + label + '</span>'
              : cmd(
                  'relief-order:' + i,
                  label,
                  g.c.companies[w.id].name +
                    (relief?.landing ? ' lands on the beach at ' : ' arrives at ') +
                    w.due +
                    ' s. Click to assign the selected company to this wave.',
                  'send',
                );
          })
          .join('') +
        '</div>';
    const scroll = h.querySelector('.duty-sheet')?.scrollTop ?? 0;
    h.classList.toggle('needy', !!request);
    h.innerHTML =
      (engagement
        ? '<div class="mission-strip"><b>' +
          engagement[0] +
          '</b><span>' +
          (o.sustained && !o.failed
            ? o.complete ? 'Victory available' : o.script.engagement === 'holdout' ? 'Hold both lines' : 'Cut off reserves'
            : o.canExtract
            ? 'Exit available'
            : o.failed || o.complete
              ? 'Hold the field'
              : march
                ? 'Take both posts'
                : o.script.victory ? 'Win on orders' : o.extraction
                  ? 'Open an exit'
                  : 'Repel every wave') +
          '</span></div>'
        : '') +
      '<div class="duty-head">' +
      cmd('find-order', icon('flag'), 'Locate the next objective', 'pin', !duty) +
      cmd('headquarters', title, 'Headquarters · View orders and send a company', 'details') +
      '</div>' +
      '<div class="duty-meter"><i id="duty-bar"></i></div>' +
      scouting +
      arrivals +
      counts +
      options +
      imperial() +
      (signal ? '<div class="guard-order"><strong>' + safe(signal.title) +
        '</strong><div class="posting">'+signal.options.map(([label,tip],i)=>cmd('field-signal:'+i,safe(label),tip)).join('')+
        '</div></div>' : '') +
      response +
      dispatch +
      warning +
      drifting + colours +
      (details
        ? '<div class="duty-sheet">' +
          (engagement
            ? '<p>' +
              (march
                ? march.confirmed
                  ? 'Send a company from the first fight to the second post. Others can go ahead.'
                  : 'Halt at the blue diamond for 3 seconds to reveal both garrisons. Take the gold rings in sequence.'
                : relief && !waves.length
                  ? g.fighting
                    ? 'Relief has arrived.'
                    : 'The whole detachment starts together.'
                  : relief && g.fighting
                    ? relief.landing
                      ? 'Infantry land in two boat divisions at ' + relief.landing.shore.bay.name + '. They form just inland. Select them to give new orders.'
                      : 'The relief companies march from the rear when their clocks run out.'
                    : o.rallying
                      ? 'Hold the exit together. The clock resets if you lose the centre or a company pulls back.'
                      : engagement[1]) +
              '</p>'
            : '') +
          '<ol>' +
          panels +
          '</ol><p>' +
          safe(o.detail) +
          '</p>' +
          links +
          dual +
          intelligence +
          (!g.fighting
            ? '<p>' + (torches.length
              ? 'Torches · ' + torches.join(', ') + '. Select a company and right-click green lights before the dead rise. Pull men clear of the flames.'
              : 'Dense piles can rise repeatedly. Issue torches in Gear (K) and right-click the green lights. Move clear of the flames.') + '</p>'
            : '') +
          (haunt
            ? '<p>Violet circle · Hold for 5 s to prevent a rising and earn 4 supplies.</p>' +
              (fever
                ? '<div class="reply">' +
                  cmd(
                    'ward-focus',
                    'Black fever · <b id="fever-count"></b>',
                    'Reach a hospital bed before a shade escapes.',
                    'chosen',
                  ) +
                  '</div>'
                : '')
            : '') +
          '<small>' +
          (march
            ? 'Secure both posts and defeat or rout the enemy.'
            : o.sustained && !o.failed
              ? 'Complete both objectives and choose End battle for victory. You can leave enemy troops on the field.'
            : o.extraction && !o.failed
              ? 'Complete all orders to unlock a safe exit. Choose End battle to leave with victory or keep fighting.'
              : g.c.difficulty === 'story'
                ? 'Story · Orders earn extra supplies.'
                : 'Complete orders for supplies. Hold the field to win.') +
          (o.orderAward && !g.practice && !o.failed
            ? ' Meet every order and win for +' + o.orderAward + ' XP per contributing company.'
            : '') +
          '</small></div>'
        : '');
    const sheet = h.querySelector('.duty-sheet');
    if (sheet && scroll) sheet.scrollTop = scroll;
  }
  if (guard?.report && condition === 'moving') {
    const current = el('vanguard-count'),
      text = guard.report.arrived + '/' + guard.goal;
    if (current && current.textContent !== text) current.textContent = text;
  }
  if (crossing) {
    const meter = (id: string, lane: number, n: number, target: number) => {
      const label = el(id),
        button = label.parentElement!;
      const num = n.toLocaleString('en-US') + (n >= target ? ' ✓' : '/' + target.toLocaleString('en-US'));
      if (label.textContent !== num) label.textContent = num;
      button.classList.toggle('met', n >= target);
      button.classList.toggle(
        'danger',
        crossing.crews.some((k) => k.lane === lane && k.health < 40),
      );
      const pct = Math.min(100, Math.round((100 * n) / target)) + '%';
      if (button.style.getPropertyValue('--progress') !== pct) button.style.setProperty('--progress', pct);
    };
    meter('foot-roll', 0, crossing.rescued, passage.foot);
    meter('train-roll', 1, crossing.carts, passage.wagons);
  }
  if (request) {
    const clock = el('aid-clock'),
      t = request.held
        ? 'Hold ' + Math.ceil(4 - request.held) + 's'
        : Math.max(0, Math.ceil(request.until - g.b.time)) + 's';
    if (clock.textContent !== t) clock.textContent = t;
  }
  if (unrest && (offered || truce)) {
    const clock=el('parley-clock'), t=Math.max(0,Math.ceil((truce ? unrest.ceaseUntil : unrest.offerUntil) - g.b.time))+'s';
    if (clock.textContent!==t)clock.textContent=t;
  }
  if (drift) {
    const clock=el('stray-clock'), t=drift.count ? ' · '+(drift.total - drift.count) : ' · '+Math.max(0,Math.ceil(drift.due - g.b.time))+'s';
    if (clock.textContent!==t)clock.textContent=t;
  }
  if (source) {
    const t = source.held
      ? ' · ' + Math.ceil(5 - source.held) + 's'
      : source.phase === 'rising'
        ? ' · ' + source.left
        : ' · ' + Math.max(0, Math.ceil(source.due - g.b.time)) + 's';
    const clock = el('source-clock');
    if (clock.textContent !== t) clock.textContent = t;
  }
  if (details && fever) {
    const x = el('fever-count');
    if (x.textContent !== String(fever)) x.textContent = String(fever);
  }
  for (const [i, w] of waves.entries()) {
    const elTime = el('relief-' + i);
    const text = Math.max(0, Math.ceil(w.due - g.b.time)) + ' s';
    if (elTime.textContent !== text) elTime.textContent = text;
  }
  const caption = el('duty-counter');
  const react = o.counterOrder;
  const value =
    (o.grace ? Math.ceil(o.grace) + 's left · ' : '') +
    o.summary +
    (o.movements?.sleeping ? ' · Quiet ' + Math.ceil(119-g.b.time) + 's' : '') +
    (react && !g.b.counterWarning && o.index === g.b.wave - 1 ? ' · Expect a counterattack' : '');
  if (caption.textContent !== value) caption.textContent = value;
  h.classList.toggle('urgent', !!o.grace || o.marks.some((p) => p.contested || p.enemyHeld));
  el('duty-bar').style.width = Math.round(100 * o.ratio) + '%';
}
