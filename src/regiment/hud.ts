import { commandGroups } from './command-keys';
import { barrier } from './engineering';
import { aidLocked } from './regiment';
import { studied } from './studies';
import { coverage } from './care';
import { infantry, stance } from './close-order';
import { fieldRole, colourRange } from './colour-party';
import { canResearch } from './traditions';
import { kitButton, dutyPanel } from './duty-panel';
import { orderRibbon } from './orders-ribbon';
import { standing } from './baggage';
import { platforms } from './gallery';
import {
  positions,
  admits,
  isPosition,
  tier,
  bonuses,
  doctrines,
  paths,
  topTier,
  wings,
  firstBranch,
  secondBranch,
  stepCost,
  canStep,
  maxWalls,
  wallLevel,
  wallCost,
  wallGain,
  postTitle,
  upgradeCost,
  describeBonus,
} from './defences';
import { protection, routThreshold } from './battle';
import './post.css';
import { country } from './geography';
import { river } from './world';
import { buildingImage, unitImage } from './miniatures';
import { billets, markPrice, enlisted, standingWorks, troopCap, workCap } from './regiment';
import { campaignLength, inTrial, stageDay, trials } from './road';
import { progress, heroics, companyTitle } from './growth';
import { ammunition, shells } from './battery-orders';
import { armKeys, mounted, battery, cardOrder, corps } from './units';
import { fireModes } from './battle';
import { instructions, reward } from './objectives';
import { eagle, icon, companyPortrait } from './insignia';
import { Session, el, safe } from './state';
import {
  arms,
  priorities,
  gradeName,
  jobs,
  experience,
  expenses,
  fortifications,
  wounded,
  Work,
} from './regiment';
import { closing } from './column';
import { guardGroup } from './guard';
import { fronts, maps, ranks } from './world';
export const button = (act: string, mark: string, text: string, tip = '', style = '', disabled = false) =>
  `<button type="button" data-action="${act}" class="${style}" ${tip ? 'data-tip="' + safe(tip) + '"' : ''} ${!text ? 'aria-label="' + safe(tip || act) + '"' : ''} ${disabled ? 'disabled' : ''}>${mark ? icon(mark) : ''}${text}</button>`;
const stat = (mark: string, id: string, tip: string) =>
  `<span data-tip="${tip}" class="stat">${icon(mark)}<b id="${id}"></b></span>`;
const meter = (id: string) => `<span class="meter"><i id="${id}"></i></span>`;
function txt(id: string, value: string | number) {
  const n = el(id);
  if (n && n.textContent !== String(value)) n.textContent = String(value);
}
function bar(id: string, amount: number) {
  const n = el(id);
  if (n) n.style.width = Math.max(0, Math.min(100, amount)) + '%';
}
function cooldown(id: string, label: string, n: number) {
  const item = el(id) as HTMLButtonElement;
  if (item) {
    item.disabled = n > 0;
    txt(id + '-text', n ? Math.ceil(n) + 's' : label);
  }
}
export function rallyPrompt(g: Session) {
  const b = g.b,
    s = g.squad;
  if (s.fleeing || b.campLost) return 'Leaving the field';
  const chance = Math.round(100 * b.rallyChance(s)) + '% in ' + Math.ceil(s.routing) + 's';
  return inTrial(g.c, 'blackout') || b.rally ? chance : chance + ' · G';
}
function tools(g: Session) {
  const { c, tool } = g;
  if (tool) {
    const work = (t: Work) =>
      button(
        'work:' + t,
        '',
        buildingImage(t) +
          '<span>' +
          fortifications[t].name +
          '<small>' +
          (t === 'aid' && aidLocked(c) ? 'Field nursing' : icon('coin') + expenses(c, t)) +
          '</small></span>',
        t === 'aid' && aidLocked(c)
          ? 'Research Field nursing in camp to build aid posts'
          : (t === 'barracks' ? '+' + billets(c) + ' troops · ' : '') + fortifications[t].desc,
        tool === t ? 'active' : '',
        t === 'aid' && aidLocked(c),
      );
    return (
      '<div class="tray works ' +
      (g.defences ? 'posts' : '') +
      '"><div class="capacity-line"><span id="billets"></span><span id="plots"></span></div>' +
      (Object.keys(fortifications) as Work[])
        .filter((k) => g.b.hasCamp || k !== 'aid')
        .filter((k) => (isPosition(k) || barrier(k)) === g.defences && (!c.route || k !== 'barracks'))
        .sort((a, b) => Number(barrier(b)) - Number(barrier(a)))
        .map(work)
        .join('') +
      button('work:repair', 'hammer', 'Repair', 'Restore a damaged work', tool === 'repair' ? 'active' : '') +
      button(
        'work:remove',
        'reset',
        'Salvage',
        'Refund today’s work or reclaim half the remaining value of older works.',
        tool === 'remove' ? 'active' : '',
      ) +
      button(
        'rotate',
        'pivot',
        'Rotate <small>Q/E</small>',
        'Rotate left or right • Q / E',
        '',
        barrier(tool) || tool === 'repair' || tool === 'remove' || tool === 'beacon',
      ) +
      button(g.defences ? 'defences' : 'build', 'close', 'Done', 'Finish placing works · Esc', 'stow-tools') +
      '</div>'
    );
  }
  if (!g.camp) return '';
  const item = (key: string, mark: string, label: string, shortcut: string, tip: string, lit = false) =>
    button(key, mark, label + '<small>' + shortcut + '</small>', tip, lit ? 'lit' : '');
  const learnable = canResearch(c);
  return (
    '<div class="tray camp">' +
    item('muster', 'book', 'Muster', 'R', 'Inspect, recruit and train') +
    item('equipment', 'shield', 'Kit', 'K', 'Equipment and standards') +
    item('staff', 'drum', 'Staff', 'N', 'Appoint officers and specialists') +
    item(
      'hospital',
      'medic',
      'Hospital',
      'J',
      'Treat the wounded and upgrade the hospital',
      !!wounded(c).length,
    ) +
    item('scout', 'scout', 'Expedition', 'V', 'Choose a free expedition today', c.expedition < 0) +
    item('traditions', 'award', 'Traditions', 'T', 'Spend renown on permanent bonuses', learnable) +
    item('identity', 'flag', 'Colours', '', 'Edit regimental colours') +
    item('journal', 'grave', 'Journal', '', 'Review past nights') +
    (c.route
      ? item(
          'deploy-all',
          'line',
          'Form army',
          '',
          c.route.custom
            ? 'Restore starting positions for this battlefield'
            : 'Choose a wide front or reserve line · O resets the selected companies',
        )
      : '') +
    '</div>'
  );
}
export function arrangeCards(count: number) {
  const cards = el('cards');
  // Keep the opening army in one rank on a wide screen. Bring the
  // second rank in earlier if cards would disappear behind the clock.
  const room = innerWidth - (innerWidth > 1080 ? 492 : 432);
  const crowded = count > 6 && innerHeight >= 600 && innerWidth > 650 && count * 90 + 20 > room;
  const twoLines = count > 9 || crowded;
  el('hud').classList.toggle('double-rank', twoLines);
  cards.style.setProperty('--columns', String(twoLines ? Math.ceil(count / 2) : count));
}

function drawCompanyCards(g: Session) {
  const { b, c, fighting, id, selected } = g;
  const grade = (i: number) => {
    const men = b.squads[i].men;
    if (!men.length) return '';
    const n = Math.round(men.reduce((sum, p) => sum + experience(p.man), 0) / men.length);
    return n
      ? '<span class="chevrons stripe-' +
          Math.ceil(n / 4) +
          '" aria-label="Average grade ' +
          n +
          '">' +
          '<i></i>'.repeat(((n - 1) % 4) + 1) +
          '</span>'
      : '';
  };
  const cards = el('cards');
  const scroll = cards.scrollLeft;
  const changed = cards.dataset.selected !== String(id);
  cards.dataset.selected = String(id);
  const bindings = commandGroups(b, g.groups);
  const arranged = cardOrder(c.companies).filter((i) => b.onField(i));
  arrangeCards(arranged.length);
  cards.classList.toggle('in-action', fighting);
  const groups = Object.values(armKeys)
    .map((arm) => {
      const ids = arranged.filter((i) => corps(c.companies[i].arm) === arm && b.squads[i].men.length);
      const on = ids.length > 0 && ids.length === selected.length && ids.every((i) => selected.includes(i));
      return `<button type="button" data-action="select-arm:${arm}" aria-label="Select all ${arm.toLowerCase()}" aria-keyshortcuts="Alt+${arm[0]}" aria-pressed="${on}" data-tip="Select all ${arm.toLowerCase()} · Option / Alt + ${arm[0]}"><kbd>⌥${arm[0]}</kbd>${arm.slice(0, 3)}</button>`;
    })
    .join('');
  cards.innerHTML =
    '<div class="arm-keys">' +
    groups +
    '</div>' +
    arranged
      .map((i, j) => {
        const co = c.companies[i],
          arm = co.arm,
          selectedCard = selected.includes(i);
        const gap = j > 0 && corps(c.companies[arranged[j - 1]].arm) !== corps(arm);
        const mark =
          battery(arm) || mounted(arm)
            ? unitImage(arm)
            : `<img class="foot-model" draggable="false" src="${companyPortrait(c, i)}" alt="">`;
        const title = arms[arm].name;
        const guard = guardGroup(c, i);
        const label = guard
          ? arm === 'light'
            ? 'Chasseurs'
            : 'Gren. Garde'
          : title.replace('-pounders', '-pdr');
        const hotkeys = [...bindings].filter(([, ids]) => ids.includes(i)).map(([key]) => key);
        const tip =
          ranks[i] +
          ' · ' +
          co.name +
          ' · ' +
          title +
          (hotkeys.length ? ' · Group ' + hotkeys.join(', ') : '') +
          (i < 9 ? ' · F' + (i + 1) : '') +
          ' · Shift-click for a range · Ctrl/Cmd-click to toggle · Shift + L for skills and gear';
        return `<div class="unit-card ${gap ? 'first-corps' : ''}"><button class="unit ${guard ? 'imperial' : ''} ${selectedCard ? 'chosen' : ''}" data-arm="${arm}" data-action="select:${i}" aria-label="${ranks[i]} · ${safe(co.name)} · ${title}" aria-pressed="${selectedCard}" data-tip="${safe(tip)}">
      ${mark}
      <span class="roman">${ranks[i]}${hotkeys.length ? `<small class="group-key">${hotkeys[0]}</small>` : ''}</span><span class="level-tab" id="level${i}"></span><span class="count" id="count${i}"></span>
      ${grade(i)}
      <strong class="arm-label">${label.replace('infantry', 'inf<span>antry</span>')}</strong>${meter('grit' + i)}<span class="reload" id="cool${i}"></span></button>
      <button type="button" class="rankup" id="ready${i}" data-action="train-here:${i}" aria-label="Spend points · ${safe(co.name)}" data-tip="Company training" hidden>+</button></div>`;
      })
      .join('');
  cards.scrollLeft = scroll;
  const card = cards.querySelector<HTMLElement>('[data-action="select:' + id + '"]');
  if (changed && card && selected.length) {
    const left = card.parentElement!.offsetLeft;
    const start = left - cards.firstElementChild!.clientWidth - 7,
      end = left + card.offsetWidth + 3;
    if (start < scroll) cards.scrollLeft = start;
    else if (end > scroll + cards.clientWidth) cards.scrollLeft = end - cards.clientWidth;
  }
}

// Reuse the live command buttons so cooldowns, selection and gear stay in sync.
function tabletOrders(aiming: Session['aimOrder']) {
  const bar = el('orders');
  const labels: Record<string, string> = {
    line: 'Line', column: 'Column', square: 'Square', halt: 'Halt', refit: 'Refit', command: 'Bonuses',
  };
  for (const [key, label] of Object.entries(labels))
    bar.querySelector(`[data-action="${key}"]`)?.append(label);
  bar.insertAdjacentHTML('beforeend', button('priority', 'eye', 'Priority', 'Cycle target priority'));
  bar.querySelector('.unit-title')?.insertAdjacentHTML('afterbegin', icon('guard'));
  bar.querySelector('[data-action="touch-group"]')?.insertAdjacentHTML('afterbegin', icon('people'));
  bar.querySelector('[data-action="touch-front"]')?.insertAdjacentHTML('afterbegin', icon('pivot'));
  const pace = bar.querySelector('.pace-order');
  if (pace) pace.innerHTML = icon('right') + '<span>Walk</span>';
  const fire = bar.querySelector('.fire-order');
  if (fire) fire.setAttribute('aria-label', 'Fire or pursuit mode · ' + fire.textContent);
  const charge = bar.querySelector('[data-action="bayonet"] .icon');
  if (charge) charge.outerHTML = icon('next');
  const shell = bar.querySelector('.ammo-order .icon');
  if (shell) shell.outerHTML = icon('wheel');
  const ground = bar.querySelector<HTMLButtonElement>('[data-action="ground"]');
  if (ground) {
    ground.setAttribute('aria-label', 'Attack ground');
    ground.setAttribute('aria-pressed', String(aiming === 'ground'));
    ground.dataset.tip = 'Tap the ground to bombard · Halt stops fire';
    ground.querySelector('span')!.textContent = aiming === 'ground' ? 'Cancel' : 'Bombard';
  }
  const torch = bar.querySelector<HTMLButtonElement>('[data-action="torch"]');
  if (torch) {
    torch.querySelector('span')!.textContent = aiming === 'torch' ? 'Cancel' : 'Torch';
    torch.setAttribute('aria-pressed', String(aiming === 'torch'));
    torch.dataset.tip = 'Tap the ground or a building to throw a torch';
  }
  // Keep the same order within each group as the available commands change.
  const groups = [
    ['Formation', ['touch-group', 'touch-front', 'pace', 'halt', 'line', 'column', 'square']],
    ['Combat', ['fire', 'priority', 'bayonet', 'brace', 'melee', 'shell', 'ground']],
    ['Abilities', ['torch', 'blue-torch', 'focus', 'refit', 'aid-post', 'command', 'duty', 'spike']],
  ] as const;
  const items = Array.from(bar.querySelectorAll<HTMLButtonElement>('button[data-action]'))
    .filter(item => !item.closest('#kit-readout'));
  for (const [title, keys] of groups) {
    const group = document.createElement('div');
    group.className = 'order-group';
    group.setAttribute('role', 'group');
    group.setAttribute('aria-label', title);
    for (const key of keys) {
      const item = items.find(item => item.dataset.action?.split(':')[0] === key);
      if (item) group.append(item);
    }
    if (group.childElementCount) bar.append(group);
  }
  bar.querySelector('.shapes')?.remove();
}

export function hud(g: Session) {
  const { b, c, prefs, fighting, id, selected } = g;
  const co = c.companies[id],
    s = g.squad;
  const mission = b.objectiveSite;
  el('hud').className = [
    fighting ? 'combat' : '',
    g.cinematic ? 'hidden' : '',
    g.tool ? 'engineering' : '',
    g.tactical ? 'tactical' : '',
  ].join(' ');
  el('restore').innerHTML = g.cinematic
    ? button('camera', 'eye', '', 'Restore interface • H', 'square-btn slim')
    : '';
  el('brand').innerHTML = eagle;
  el('brand').dataset.tip = c.name + (fighting ? '' : ' · Edit regimental colours');
  el('brand').dataset.action = fighting ? 'campaign' : 'identity';
  el('chapter').innerHTML =
    '<button data-action="' +
    (g.routeAvailable ? 'road' : 'campaign') +
    '" data-tip="' +
    (g.routeAvailable ? 'Campaign map' : 'Field orders') +
    '" class="place">' +
    '<b>' +
    (c.route?.survival ? 'The Marchfeld' : maps[b.map].name) +
    '</b><span class="date">' +
    (g.replay
      ? trials[g.replay.trial].name + ' · ' + stageDay(c)
      : g.practice
        ? c.route?.survival ? 'Endless' : c.route
          ? 'Quick battle'
          : 'Quick siege'
        : c.route
          ? 'Battle ' + c.night + ' / ' + (c.night <= campaignLength(c) ? campaignLength(c) : '∞')
          : (fighting ? 'Night ' : 'Day ') + c.night + ' / ' + (c.night <= 7 ? '7' : '∞')) +
    ' · ' +
    (fighting ? '<span id="wave"></span>' : c.route?.survival ? 'Hold the plain' : b.outlook) +
    '</span></button>';
  el('supplies').innerHTML =
    '<div class="stock">' +
    stat('people', 'fit', 'Fit for duty').replace('</b>', '</b><small id="capacity"></small>') +
    (fighting && b.hospital
      ? button('ward-focus', 'medic', '<b id="beds"></b>', 'Locate the field hospital', 'bed-count')
      : '') +
    (b.rivalCamp
      ? button('rival-camp', 'flag', '<b id="rival-ward"></b>', 'Locate enemy baggage', 'bed-count')
      : '') +
    stat(
      b.hasCamp ? 'cart' : 'people',
      'convoy',
      b.hasCamp ? 'Convoy integrity · Defend the southern road' : 'Fixed force',
    ) +
    stat('coin', 'stores', 'Crowns · Spend on recruits, equipment and field works') +
    (fighting ? stat('skull', 'dead', 'Enemies slain') : stat('star', 'glory', 'Renown · Learn traditions')) +
    '</div>' +
    button(
      'audio',
      prefs.sound ? 'sound' : 'mute',
      '',
      prefs.sound ? 'Mute audio • M · Soundtrack • Shift + M' : 'Enable audio • M · Soundtrack • Shift + M',
      'square-btn',
    ) +
    button('manual', 'help', '', 'Field guide • ?', 'square-btn') +
    button('menu', 'menu', '', g.practice ? 'Siege menu • Esc' : 'Campaign menu • Esc', 'square-btn');
  const label = (name: string) => '<span class="action-label">' + name + '</span>';
  el('actions').innerHTML =
    (g.routeAvailable
      ? button('road', 'scout', label('Map'), c.route?.grand ? 'Grand Campaign' : 'Russian campaign')
      : '') +
    (c.route?.survival ? button('camp','tent',label('Camp'),'Upgrade medicine and fortifications · Pauses battle','primary') : fighting
      ? ''
      : button(
          'camp',
          'tent',
          label('Camp'),
          'Camp · Muster, hospital, staff and expeditions',
          g.camp ? 'active' : '',
        )) +
    (g.routeAvailable
      ? button('review', 'book', label('Review'), 'Review army · Muster, staff, colours and formation • R')
      : '') +
    button(
      'growth',
      'award',
      label('Skills') + '<b id="readyCount"></b>',
      'Company skills, gear and standards • Shift + L',
    ) +
    (fighting && !b.hasCamp
      ? ''
      : button(
          'hire',
          closing(c) ? 'medic' : 'horse',
          label(closing(c) ? 'Care' : fighting ? 'Refit' : 'Hire'),
          closing(c)
            ? 'Recover survivors · No replacements in Russia • Shift + R'
            : fighting
              ? 'Reinforce the selected company • Shift + R'
              : 'Hire troops at camp or reinforce a company • Shift + R',
          closing(c) ? 'care' : '',
        )) +
    button(
      'build',
      'hammer',
      label('Build'),
      'Build and repair field works • B',
      g.tool && !g.defences ? 'active' : '',
    ) +
    button(
      'defences',
      'fort',
      label('Defences'),
      'Draw barriers or place upgradeable garrisons · Y',
      g.tool && g.defences ? 'active' : '',
    ) +
    (c.route?.survival ? button('campaign','flag',label('Endless'),'Survival rules and score') : fighting
      ? button(
          'mission',
          'flag',
          '<span id="signal"></span>',
          mission.text + ' ' + instructions(mission) + ' ' + reward(mission) + ' · Shift+O',
          'signal',
        )
      : button('campaign', 'flag', label('Orders'), mission.name + ' · ' + reward(mission)));
  el('tools').innerHTML = tools(g);
  el('viewtools').innerHTML =
    button('map', 'scout', '', 'Tactical view • Shift+Tab', g.tactical ? 'active' : '') +
    button(
      'support',
      'flag',
      '',
      'Command radius and musicians • U',
      g.showSupport ? 'active' : '',
      !selected.length,
    ) +
    button('home', 'home', '', 'Reset camera • Home') +
    button('camera', 'camera', '', 'Hide interface • H') +
    (fighting && location.hash === '#red-mill' ? button('director', 'play', '', 'Watch the battle • V') : '');
  drawCompanyCards(g);
  el('flags').innerHTML = c.companies
    .map(
      (co, i) =>
        `<button hidden class="field-flag ${selected.includes(i) ? 'selected' : ''}" id="f${i}" data-action="select:${i}" aria-label="Select ${safe(co.name)}">${ranks[i]}${meter('fgrit' + i)}</button>`,
    )
    .join('');
  const riders = selected.length > 0 && selected.every((i) => mounted(c.companies[i].arm));
  const guns = g.group.filter(s => b.guns.calibre(s));
  const spiking = guns.some(s => s.spikeUntil);
  const shell = guns.length ? b.shell(guns[0]) : 'round';
  const mixed = guns.some(s => b.shell(s) !== shell);
  const next = mixed ? 'round' : shells[(shells.indexOf(shell) + 1) % shells.length];
  const marchers = selected.filter((id) => b.canSetPace(id));
  const fire = selected.every((i) => b.squads[i].fireMode === s.fireMode)
    ? riders
      ? s.fireMode === 'hold'
        ? 'Hold'
        : 'Pursue'
      : fireModes[s.fireMode]
    : 'Mixed';
  const heroic = co.training?.hero;
  if (!selected.length || g.tool || g.aimOrder || g.panel) g.touchMode = null;
  const touchOrders = !g.tool && matchMedia('(any-pointer: coarse)').matches
    ? (['group', 'front'] as const).map(mode =>
        `<button ${g.aimOrder ? 'disabled' : ''} data-action="touch-${mode}" aria-pressed="${g.touchMode === mode}" class="${g.touchMode === mode ? 'active' : ''}">${mode === 'group' ? 'Group' : 'Front'}</button>`
      ).join('')
    : '';
  el('orders').innerHTML = !selected.length
    ? ''
    : `
    ${touchOrders}<button class="unit-title" data-action="growth" data-tip="Company skills, gear and standards • Shift + L">
    <b>${selected.length > 1 ? selected.length + ' companies' : ranks[id] + ' · ' + safe(co.name)}</b><span id="order-note"></span>${selected.length === 1 ? '<i id="xp-bar"></i>' : ''}</button>
    <div class="shapes">${button('line', 'line', '', 'Form a line • L', s.formation === 'line' ? 'active' : '')}${button('column', 'column', '', 'Form the narrowest column that fits · [ and ] adjust files', s.formation === 'column' ? 'active' : '')}${button('square', 'square', '', 'Form square • X', s.formation === 'square' ? 'active' : '')}</div>
    ${marchers.length ? button('pace', '', 'Walk', 'Walk or run · R · Running costs more fatigue. Double right-click to run one leg.', 'pace-order') : ''}
    ${button('fire', s.fireMode === 'hold' ? 'hold' : s.fireMode === 'volley' ? 'next' : 'aim', fire, (riders ? 'Pursue nearby enemies or hold position · I' : guns.length ? 'Fire orders · I' : 'Fire orders · I · At will adds two firing ranks at normal damage. Volley concentrates damage' + (c.route ? ' and adds one firing rank.' : '.')) + '   /   Priority · ' + (selected.every((i) => b.squads[i].priority === s.priority) ? (guns.length === selected.length && s.priority === 'nearest' ? 'Formation centre' : priorities[s.priority]) : 'Mixed') + '   /   Shift + I to change', 'fire-order')}
    ${guns.length ? button('shell:' + next, 'aim', '<span>' + (mixed ? 'Mixed ammo' : ammunition[shell].name) + '</span>', (mixed ? 'Selected batteries' : ammunition[shell].hint) + ' · Click for ' + ammunition[next].name + ' · ' + ammunition[next].hint, 'ammo-order') : ''}
    ${fighting && guns.length ? button('ground', 'aim', '<span>Attack ground</span>', 'Attack ground · Shift + B then click · Keep firing at a point until halted or given another order', g.aimOrder === 'ground' ? 'active' : '') + button('spike', 'wheel', '<span>' + (spiking ? 'Cancel spike' : 'Spike') + '</span>', 'Spike all guns in the selected companies · Permanently disables them after 4 seconds · Click again to cancel', spiking ? 'active' : '') : ''}
    ${fighting && g.group.some(infantry) ? button('melee', 'lance', '<span>Bayonets</span>', 'Fix or remove bayonets · F · Reloads take 20% longer while fixed.', 'steel-order') + button('bayonet', 'lance', '<span>Charge</span>', 'Bayonet charge · Shift + F · Mark an enemy within 40 m or rush the nearest. Costs fatigue.', 'steel-order') + button('brace', 'shield', '<span>Brace</span>', 'Brace · Shift + X · Halt and give up fire to resist contact after 1.5 s. Repeat to release.', 'steel-order') : ''}
    ${fighting && b.pyres.equipped(g.group) ? button('torch', 'fire', '<span>T</span>', 'Throw torch · T then click ground or a building · Esc cancels', g.aimOrder === 'torch' ? 'active' : '') : ''}
    ${fighting && b.pyres.blueEquipped(g.group) ? button('blue-torch', 'fire', '<span>' + (g.aimOrder === 'blue' ? 'Cancel' : 'Blue') + '</span>', 'Blue Flame · Shift + T · Burns active zombies only. Spares bodies, buildings and the living.', 'blue-order' + (g.aimOrder === 'blue' ? ' active' : '')) : ''}
    ${fighting ? button('halt', 'halt', '', riders ? 'Halt and hold • Backspace · I resumes pursuit' : 'Halt and clear the route • Backspace') + '<button data-action="focus" id="focus" data-tip="' + (riders ? 'Charge' : 'Surge') + ' • Shift + G' + (heroic ? ' · ' + heroics[heroic].name : '') + '">' + icon('horn') + '<span id="focus-text"></span></button>' : ''}
    ${fighting && b.hasCamp ? button('refit', 'medic', '', 'Return to the medical tent · Shift + J · Heal, take available replacements and return to the same post') : ''}
    ${b.hospital && studied(c, 'nursing') && selected.length === 1 ? button('aid-post', 'returned', 'Rescue', 'Place the stretcher post here · ' + coverage + ' m · Click again to clear · Hold Space for area', (fighting ? b.hospital.post?.company : c.baggage?.care?.company) === id ? 'active' : '', !standing(c, 'ward') || !b.hospital.eligible(b, id)) : ''}
    ${kitButton(g)}
    ${button('command', 'flag', '', 'Active bonuses and standards • P · Colour recovery ' + colourRange(b, s).toFixed(1) + ' m · Improves with level')}
    `;
  if (selected.length && matchMedia('(pointer: coarse) and (min-width: 720px)').matches)
    tabletOrders(g.aimOrder);
  const speeds = [0.5, 1, 2]
    .map((speed) =>
      button(
        'speed:' + speed,
        '',
        speed + '×',
        'Simulation speed • Comma slows, period speeds up',
        prefs.speed === speed && !g.paused ? 'active' : '',
      ),
    )
    .join('');
  el('watch').innerHTML = g.watch
    ? button(
        'unwatch',
        'eye',
        '<span><b>' +
          safe(g.watch.man.name) +
          '</b> · ' +
          gradeName(g.watch.man, g.watch.xp) +
          ' · ' +
          g.watch.man.xp +
          ' XP<small id="watch-state"></small></span><span aria-hidden="true">×</span>',
        'Stop following and restore the camera · Esc',
        'following',
      ) +
      (g.watchReturn
        ? button(
            'person-back',
            'back',
            'Back to ' + g.watchReturn,
            'Stop following and return to your place',
            'watch-return',
          )
        : '')
    : '';
  el('phase').innerHTML = fighting
    ? '<button hidden id="end-field" data-action="end-field" data-tip="Take the victory now. Unfinished orders and colours still on the ground are left behind.">' +
      icon('flag') +
      '<span>End battle<small id="end-note"></small></span></button><div class="speedset">' +
      button(
        'pause',
        g.paused ? 'play' : 'pause',
        '',
        g.paused ? 'Resume • Semicolon' : 'Pause • Semicolon',
        g.paused ? 'active' : '',
      ) +
      speeds +
      '</div>' +
      '<button class="primary" id="rally" data-action="rally" data-tip="Restore morale and rally all companies • G">' +
      icon('drum') +
      '<span id="rally-text"></span></button>'
    : b.party
      ? button(
          'field-party',
          'people',
          b.party.ids.length +
            (b.reinforcements.length ? ' + ' + b.reinforcements.length + ' marching' : ' companies') +
            (b.party.cost ? ' · −' + b.party.cost + ' supplies' : '') +
            ' ▸',
          b.party.order.name +
            ' · Change companies · ' +
            (b.orders?.ceremonial ? 'Open city' : b.orders?.march ? 'Enemy strength unknown' : b.plan.total.toLocaleString() + ' enemies'),
          'forecast',
        ) +
        button(
          'begin',
          'flag',
          b.orders?.ceremonial ? 'Enter city' : 'Begin battle',
          b.orders?.ceremonial ? 'March through the gates · Enter' : b.orders?.march ? 'Start the march · Enter' : 'Stand your ground · Enter',
          'primary',
          !b.fit,
        )
      : '<button class="forecast" data-action="campaign">' +
        icon(b.orders?.ceremonial ? 'flag' : 'skull') +
        (c.route?.survival ? 'First wave · 4,200</button>' : b.plan.army
          ? 'Wave 1 · ' + (b.fit + b.allies.length).toLocaleString() + ' vs ' + b.plan.waveCounts[0].toLocaleString() + '</button>'
          : b.orders?.ceremonial ? 'Open city · Hold fire</button>' : b.orders?.march
          ? 'Two posts · Scout ahead</button>'
          : b.plan.total.toLocaleString() +
            ' ' +
            b.enemyName +
            ' · ' +
            b.plan.waveCounts.length +
            ' waves</button>') +
        button(
          'begin',
          c.route ? 'flag' : 'moon',
          b.orders?.ceremonial ? 'Enter city' : c.route ? 'Begin battle' : 'Begin night',
          b.orders?.ceremonial ? 'March through the gates · Enter' : b.orders?.march
            ? 'Start the march · Enter'
            : !b.hasCamp
              ? 'Deploy fixed force · Enter'
              : 'Defend the convoy • Enter',
          'primary',
          !b.fit,
        );
  tickHUD(g);
}
export function tickHUD(g: Session) {
  showPosition(g);
  orderRibbon(g);
  dutyPanel(g);
  const { b, c, fighting, paused } = g;
  const s = g.squad;
  const selected = g.selected.map((i) => b.squads[i]);
  const fit = selected.reduce((n, s) => n + s.men.length, 0);
  const morale = fit ? Math.round(selected.reduce((n, s) => n + s.morale * s.men.length, 0) / fit) : 0;
  if (fighting && inTrial(c, 'isolated'))
    for (const k of ['build', 'defences', 'hire']) {
      const node = document.querySelector<HTMLButtonElement>('#actions [data-action="' + k + '"]');
      if (node) {
        node.disabled = true;
        node.dataset.tip = 'Cut off · No supplies';
      }
    }
  const used = enlisted(c),
    cap = troopCap(c);
  txt('billets', used + ' / ' + cap + ' troops');
  txt('plots', standingWorks(c) + ' / ' + workCap(c) + ' works');
  txt('fit', b.fit);
  el('fit').parentElement!.dataset.tip =
    b.fit +
    ' fit · ' +
    used +
    ' / ' +
    cap +
    ' on the rolls' +
    (c.route ? ' · Expand barracks at camp' : ' · Barracks add ' + billets(c) + ' spaces');
  txt('capacity', '/' + cap);
  if (fighting && b.hospital) {
    const h = b.hospital,
      capacity = h.capacity(b),
      working = capacity > 0;
    const msg = working
      ? h.beds.length +
        '/' +
        capacity +
        ' beds occupied · ' +
        h.teams.length +
        '/' +
        h.crews.available(b.time, h.plan.bearers) +
        ' active crews · ' +
        h.waiting.length +
        ' waiting · ' +
        h.returned +
        ' returned' +
        (h.post ? ' · Stretcher post at ' + ranks[h.post.company] + ' · Hold Space for area' : '') +
        (b.wardQueue.size ? ' · ' + b.wardQueue.size + ' companies waiting' : '')
      : 'Hospital destroyed · Repair between battles';
    txt('beds', working ? h.beds.length + '/' + capacity : '×');
    const beds = el('beds')?.parentElement;
    if (beds) {
      beds.classList.toggle('danger', !working || h.beds.length === capacity);
      beds.dataset.tip = msg + ' · Click to visit';
    }
    const aid = document.querySelector<HTMLButtonElement>('#orders [data-action="aid-post"]');
    if (aid) aid.disabled = !working || (h.post?.company !== g.id && !h.eligible(b, g.id));
    const order = document.querySelector<HTMLButtonElement>('#orders [data-action="refit"]');
    if (order) {
      order.disabled = !working;
      order.dataset.tip = working
        ? 'Shift + J · Heal and return to post. Groups take turns, worst hit first. · ' +
          (closing(c) ? 'No replacements in Russia · ' : b.reserves + ' reserves · ') +
          msg
        : msg;
    }
  }
  txt('stores', c.stores);
  el('stores').parentElement!.dataset.tip = c.route?.survival ? 'Spend crowns at Camp · +' + b.bounty.toLocaleString() + ' earned from kills' :
    'Crowns · ' +
    (c.marks ?? 0) +
    '/' +
    markPrice(c) +
    ' bounty marks' +
    (fighting ? ' · +' + b.bounty + ' this night' : ' · Hire, equip and build');
  const riders = selected.length > 0 && selected.every((s) => mounted(c.companies[s.id].arm));
  const foe = b.rivalCamp;
  if (foe) {
    txt('rival-ward', foe.ruined ? 'Lost' : foe.besieged ? 'Halt' : foe.overrun ? 'Taken' : foe.beds.length + '/' + foe.plan.beds);
    el('rival-ward').parentElement!.dataset.tip = foe.overrun
      ? (foe.ruined ? 'Enemy hospital or train destroyed' : 'Enemy baggage taken') + ' · Evacuation halted'
      : 'Locate enemy baggage · ' +
        foe.teams.length +
        ' stretchers · ' +
        foe.returned +
        ' returned · Hold flag with four men for 8s or destroy hospitals or wagons';
  }
  txt('convoy', !b.hasCamp ? 'Fixed' : b.resolve ? b.resolve + '%' : 'Lost');
  el('convoy').parentElement!.dataset.tip = !b.hasCamp
    ? 'Fixed force · No train, replacements or hospital in the field'
    : b.campLost
      ? 'Camp lost · Broken companies will leave the field. Keep a company fighting and rebuild between battles.'
      : 'Convoy integrity · Protect the train and at least one camp facility to rally routing companies.';
  if (fighting) {
    txt('dead', b.kills);
    const signal = el('signal');
    if (signal) {
      signal.parentElement!.hidden =
        !!b.orders?.march || b.objective === 'closed' || (b.objective === 'held' && b.wave > 2);
      if (b.objective === 'held')
        signal.parentElement!.dataset.tip = 'Recall the detachment to the line • Shift+O';
      else if (b.sortie.waitingForReturn)
        signal.parentElement!.dataset.tip = 'Send the escort back to the rear · Shift+O';
      else
        signal.parentElement!.dataset.tip =
          b.objectiveSite.text +
          ' ' +
          instructions(b.objectiveSite) +
          ' ' +
          reward(b.objectiveSite) +
          ' · Shift+O';
      txt('signal', b.objective === 'held' ? 'Complete · Recall ' + ranks[b.heldBy] : b.sortie.status);
    }
    const ending = el('end-field');
    if (ending) {
      ending.hidden = !b.canConclude;
      if (!ending.hidden) {
        txt('end-note', b.fieldNote);
        ending.dataset.tip = b.canExtract
          ? 'Leave with victory now. Enemy troops still on the field give no XP or spoils.'
          : 'Take the victory now. Unfinished orders and colours still on the ground are left behind.';
      }
    }
    el('wave').title = b.orders?.ceremonial ? 'No hostile force' : b.outlook;
    const waveText = (b.orders?.march ? 'March ' : 'Wave ') + b.wave + '/' + b.plan.waveCounts.length;
    if (b.plan.army) {
      const allies = b.wings.reduce((n, w) => n + w.men.length, 0);
      el('wave').title += ' · ' + b.fit + ' yours · ' + allies + ' allied · ' + b.mobs.length + ' enemies in the field';
      txt('wave', waveText + ' · ' + (b.fit + allies).toLocaleString() + ' vs ' + b.mobs.length.toLocaleString());
    } else {
      txt('wave', c.route?.survival ? 'Wave ' + b.wave + ' · ' + b.mobs.length.toLocaleString() + ' foes'
        : b.orders?.ceremonial ? 'Open city' : waveText);
    }

    if (inTrial(c, 'blackout')) {
      for (const k of ['rally', 'focus'])
        if (el(k)) {
          (el(k) as HTMLButtonElement).disabled = true;
          txt(k + '-text', 'Unavailable');
        }
    } else {
      cooldown('rally', b.campLost ? 'Inspire' : 'Rally all', b.rally);
      if (el('rally')) {
        el('rally').dataset.tip = b.campLost
          ? 'Boost morale for the troops still fighting · G'
          : 'Restore morale and rally all companies · G';
        if (b.campLost && b.unsteady) (el('rally') as HTMLButtonElement).disabled = true;
      }
      const ready = g.group.filter((p) => !p.routing);
      if (ready.length)
        cooldown('focus', riders ? 'Charge' : 'Surge', Math.min(...ready.map((p) => p.focus)));
      else if (el('focus')) {
        txt('focus-text', fit ? 'Routing' : 'Empty');
        (el('focus') as HTMLButtonElement).disabled = true;
      }
    }
  } else {
    txt('glory', c.glory);
  }
  if (fighting) {
    const foot = selected.filter((p) => infantry(p) && p.men.length && !p.routing);
    const melee = document.querySelector<HTMLButtonElement>('#orders [data-action="melee"]');
    if (melee) {
      const active = foot.length > 0 && foot.every((s) => s.melee);
      melee.disabled = !foot.length;
      melee.classList.toggle('active', active);
      melee.setAttribute('aria-pressed', String(active));
    }
    for (const action of ['bayonet', 'brace']) {
      const btn = document.querySelector<HTMLButtonElement>('#orders [data-action="' + action + '"]');
      if (!btn) continue;
      const charge = action === 'bayonet';
      const on = foot.some((s) => s.steel?.mode === (charge ? 'charge' : 'brace'));
      const wait = Math.ceil(Math.min(...foot.map((s) => (s.chargeReady ?? 0) - b.time)));
      btn.classList.toggle('active', on);
      btn.setAttribute('aria-pressed', String(on));
      btn.disabled =
        !foot.length || (charge && foot.every((s) => (s.chargeReady ?? 0) > b.time || s.kit.fatigue >= 90));
      const label = btn.querySelector('span')!;
      const text = charge
        ? on
          ? 'Rush'
          : foot.length && wait > 0
            ? 'In ' + wait + 's'
            : 'Charge'
        : on
          ? 'Release'
          : 'Brace';
      if (label.textContent !== text) label.textContent = text;
    }
  }
  let readyCount = 0;
  for (const p of b.squads) {
    const i = p.id;
    if (!b.onField(i)) continue;
    const q = progress(c.companies[i], p.merit);
    const count = q.stats + q.perks;
    // Relief can put a company on the field between interface updates.
    // Rebuild the sorted row before updating its new cards, preserving selection.
    if (!el('count' + i)) drawCompanyCards(g);
    const token = el('count' + i).parentElement!;
    const breakAt = routThreshold(p);
    const state =
      !fighting || !p.men.length
        ? ''
        : p.routing
          ? 'Rout'
          : p.steel
            ? stance(p, b.time)
            : p.charge
              ? p.marked?.troop?.unit.retreat
                ? 'Chase'
                : 'Rush'
              : p.marching >= p.men.length * 0.5
                ? mounted(c.companies[i].arm)
                  ? 'Ride'
                  : 'Move'
                : p.forming >= p.men.length * 0.5
                  ? 'Form'
                  : b.wardQueue.has(i)
                    ? 'Wait'
                    : p.refit && b.resting(p)
                      ? 'Heal'
                      : p.kit.max && !p.kit.ammo
                        ? 'Dry'
                        : p.kit.reserve
                          ? 'Res'
                          : p.kit.fatigue >= 78
                            ? 'Tired'
                            : p.kit.rear > 0
                              ? 'Rear'
                              : p.kit.flank > 0
                                ? 'Side'
                                : '';
    if (token.dataset.motion !== state) token.dataset.motion = state;
    if (fighting) {
      const mark = Math.round(breakAt) + '%';
      if (token.style.getPropertyValue('--break-at') !== mark) token.style.setProperty('--break-at', mark);
    }
    txt('level' + i, state || q.level);
    readyCount += count;
    const plus = el('ready' + i);
    plus.hidden = count <= 0;
    if (count > 0) {
      const tip = 'Train ' + ranks[i] + ' · ' + q.stats + ' stat points · ' + q.perks + ' tree points';
      if (plus.dataset.tip !== tip) plus.dataset.tip = tip;
    }
    if (i === g.id) bar('xp-bar', q.fraction * 100);
    txt('count' + i, battery(c.companies[i].arm) ? p.men.filter((m) => !m.man.aide).length : p.men.length);
    bar('grit' + i, p.morale);
    bar('fgrit' + i, p.morale);
    bar('cool' + i, (100 * p.cool) / p.cycle);
    token.classList.toggle('empty', !p.men.length);
    token.classList.toggle('routing', p.routing > 0);
    const shaken = p.routing > 0 || p.morale - breakAt <= 18;
    el('grit' + i).classList.toggle('low', shaken);
    el('fgrit' + i).classList.toggle('low', shaken);
    el('f' + i).classList.toggle('routing', p.routing > 0);
  }
  txt('readyCount', readyCount || '');
  const currentLevel = progress(c.companies[g.id], s.merit);
  const title = companyTitle(c.companies[g.id], currentLevel.level);
  const marching = selected.reduce((n, q) => n + q.marching, 0);
  const forming = selected.reduce((n, q) => n + q.forming, 0);
  const motion =
    !fighting || !fit || (selected.length === 1 && s.routing)
      ? ''
      : s.steel || s.melee
        ? stance(s, b.time)
        : riders && selected.some((q) => q.charge)
          ? selected.some((q) => q.marked?.troop?.unit.retreat)
            ? 'Pursuing'
            : 'Charging'
          : marching >= fit * 0.5
            ? riders
              ? 'Riding'
              : selected.some((q) => q.fightingMarch)
                ? 'Marching fire'
                : 'Marching'
            : forming >= fit * 0.5
              ? 'Forming line'
              : '';
  const note = !fit
    ? s.fleeing
      ? 'Left the field'
      : 'Depleted'
    : selected.length === 1 && s.routing
      ? 'Routing · ' + rallyPrompt(g)
      : selected.length === 1 && (s.ralliedUntil ?? 0) > b.time
        ? 'Rallied · ' + Math.ceil(s.ralliedUntil! - b.time) + 's safe from rout'
        : fighting
          ? (riders ? fit + ' riders' : selected.reduce((n, q) => n + q.ready, 0) + ' ready') +
            ' · ' +
            morale +
            '%'
          : selected.length > 1
            ? fit + ' fit · ' + morale + '% morale'
            : (s.sheltered ? 'Garrison · ' : s.highGround ? s.highGround + ' · ' : '') +
              s.reach.toFixed(1).replace(/\.0$/, '') +
              (riders ? 'm pursuit · ' : 'm sight · ') +
              morale +
              '%';
  txt(
    'order-note',
    fighting && selected.length === 1 && s.refit && !s.routing
      ? b.resting(s)
        ? 'Refitting · then return'
        : 'To tent · then return'
      : fighting && selected.length === 1 && b.wardQueue.has(s.id)
        ? 'Waiting for tent'
        : fighting && selected.length === 1 && b.resting(s)
          ? closing(c)
            ? 'At tent · Recovery'
            : 'At tent · ' + b.reserves + ' reserve'
          : motion
            ? motion + ' · ' + morale + '%'
            : (selected.length === 1
                ? 'Lv ' + currentLevel.level + ' · ' + (title ? title + ' · ' : '')
                : '') + note,
  );
  const pace = document.querySelector<HTMLButtonElement>('#orders .pace-order');
  if (pace) {
    const group = selected.filter((s) => b.canSetPace(s.id));
    const n = group.filter((s) => s.order.run).length;
    const label = n && n === group.length ? 'Run' : n ? 'Mixed' : 'Walk';
    const caption = pace.querySelector('span') ?? pace;
    if (caption.textContent !== label) caption.textContent = label;
    pace.classList.toggle('active', !!n);
    pace.setAttribute('aria-pressed', n && n !== group.length ? 'mixed' : String(!!n));
  }
  const current = el('order-note');
  if (current && fighting)
    current.parentElement!.dataset.tip =
      'Open skills and gear · ' +
      selected
        .map(
          (s) =>
            ranks[s.id] +
            '   ' +
            s.kills +
            ' slain · ' +
            s.firing +
            ' aiming · ' +
            s.shots +
            ' shots · ' +
            s.hits +
            ' hits · ' +
            s.marching +
            ' moving · Breaks at ' +
            Math.round(routThreshold(s)) +
            '% morale',
        )
        .join(' / ');
  const promotion = b.promotion;
  const msg = fighting
    ? paused
      ? (g.tactical && innerHeight <= 550) || innerWidth <= 720
        ? 'Paused'
        : 'Paused   ·   Orders remain open'
      : b.unsteady
        ? b.campLost
          ? 'All companies fleeing'
          : 'Regiment breaking · ' +
            Math.ceil(10 - b.unsteady) +
            's to rally' +
            (!b.rally && !inTrial(g.c, 'blackout') ? ' · Press G' : '')
        : b.alertLife > 0
          ? b.alert
          : promotion && promotion.until > b.time
            ? ranks[promotion.id] + ' · Level ' + promotion.level + ' · Skills available'
            : ''
    : '';
  const victory = el('victory');
  victory.hidden = !b.victorySeconds;
  if (b.victorySeconds) {
    const drops = b.duty?.drops ?? [];
    const flags = drops.filter((p) => p.colours).length;
    txt('victory-clock', b.victorySeconds + 's');
    txt(
      'victory-loot',
      paused
        ? 'Paused'
        : b.duty?.search.status ||
            (drops.length
              ? drops.length - flags + ' packs · ' + flags + ' colours'
              : 'Gather your companies'),
    );
    el('victory-track').style.width = (100 * b.victorySeconds) / 30 + '%';
  }
  txt('event', msg);
  el('event').classList.toggle('on', !!msg);
  el('event').classList.toggle('paused', paused);
  const count = (n: number, word: string) => n + ' ' + word + (n === 1 ? '' : 's');
  const touch = matchMedia('(pointer: coarse)').matches;
  const touchGuide = touch && g.aimOrder
    ? g.aimOrder === 'ground' ? 'Tap ground to bombard · Halt stops fire' : g.aimOrder === 'blue' ? 'Tap ground to burn active zombies · Tap Cancel to stop' : 'Tap ground or a building to throw · Tap the torch to cancel'
    : touch && barrier(g.tool)
      ? 'Tap successive posts or drag a wall · Done to finish'
      : touch && g.tool && !['repair', 'remove'].includes(g.tool)
        ? 'Tap to place · Rotate to turn · Done to finish'
        : '';
  const guide = touchGuide || (g.aimOrder
    ? g.aimOrder === 'ground' ? 'Attack ground · Left-click to fire · Esc cancels · Backspace stops fire' : g.aimOrder === 'blue' ? 'Blue Flame · Click ground to burn active zombies only · Esc cancels' : 'Throw torch · Left-click ground or a building · Right-click or Esc to cancel'
    : g.tool
      ? barrier(g.tool)
        ? 'Right-click ' + (g.placing ? 'next post' : 'first post') + ' · Left-click to finish'
        : isPosition(g.tool)
          ? positions[g.tool].arm + ' · Click to place · Q / E rotate · Right-click to finish'
          : g.tool === 'remove'
            ? 'Select a structure to reclaim crowns'
            : g.tool === 'repair'
              ? 'Choose a damaged structure to repair'
              : g.tool === 'gate'
                ? 'Opens for marching troops   ·   Q / E to rotate   ·   Join barriers at either end'
                : 'Click to place   ·   Q / E to rotate   ·   Esc to finish'
      : g.showSupport
        ? s.men.length
          ? 'Support · 16m   /   ' +
            count(s.drums, 'drum') +
            ' · ' +
            count(s.fifes, 'fife') +
            ' · ' +
            count(s.flags.length, 'standard') +
            (s.heldColours ? ' · ' + s.heldColours + ' captured' : '') +
            '   /   U to hide'
          : 'Choose a company fit for duty'
        : g.tactical
          ? (country(b.map)?.name ?? '') +
            (river(b.map) ? ' · Cross at bridges' : ' · Flank around buildings') +
            ' · Heights extend sight'
          : fighting
            ? b.counterWarning
              ? 'Counterattack in ' + b.counterWarning + 's   ·   ' + fronts[b.plan.fronts[b.wave]]
              : b.countdown
                ? 'Next wave in ' + Math.ceil(b.countdown) + 's   ·   ' + fronts[b.plan.fronts[b.wave]]
                : b.time < 6
                  ? touch ? 'Tap to move · Double-tap to run · Front to draw a line' : '1–9 groups · , slower · . faster · ; pause  ·  F bayonets · G rally · Shift + G surge'
                  : b.objective === 'open' && b.wave <= 2 && b.time < 24
                    ? 'Optional · ' + (instructions(b.objectiveSite) || b.objectiveSite.text)
                    : ''
            : g.hint
              ? g.practice
                ? g.replay
                  ? 'Replay · Only new honours return to camp'
                  : g.c.route
                    ? c.route?.survival ? 'Endless · Spend kill bounties at Camp' : maps[b.map].name + ' · ' + (b.orders?.objective ?? 'Defend the convoy')
                    : 'Hold the crossing · Your campaign is safe'
                : touch
                  ? 'Tap a company, then tap to move · Drag to pan · Pinch to zoom'
                  : 'Left-click to select   ·   Right-click to walk   ·   Double right-click to run   ·   Right-drag to form'
              : '');
  const p = g.watch;
  if (p) {
    const mode = b.squads[p.man.company].fireMode;
    const activity = !fighting
      ? jobs[fieldRole(p)]
      : p.thrust
        ? 'Thrust'
        : b.squads[p.man.company].fallenColours?.runner === p
          ? 'Recovering colours'
          : p.target
            ? 'Aiming ' + Math.floor(p.aim * 100) + '%'
            : p.shot > 0
              ? p.combat
                ? 'In contact'
                : 'Firing'
              : p.moving
                ? 'Marching'
                : p.ranged && p.settle
                  ? 'Halting · ' + p.settle.toFixed(1) + 's'
                  : !p.ranged
                    ? jobs[fieldRole(p)]
                    : p.recovery > 0
                      ? 'Ready in ' + p.recovery.toFixed(1) + 's'
                      : mode === 'hold'
                        ? 'Holding fire'
                        : mode === 'volley'
                          ? 'Awaiting volley'
                          : 'Ready';
    const record = fighting
      ? (p.ranged ? ' · ' + p.hits + '/' + p.attacks + ' hits' : '') + ' · ' + p.kills + ' slain'
      : '';
    txt('watch-state', Math.ceil((100 * p.hp) / p.max) + '% health · ' + activity + record);
  }
  txt('hint', p ? '' : guide);
  el('hint').classList.toggle('on', !p && !!guide);
}

// While a position is selected, the preview uses the occupant's live stats.
// Only the next tier's incremental effects are quoted. No promotions are spent.
function showPosition(g: Session) {
  const item = el('station'),
    w = g.post;
  if (!item) return;
  if (
    !w ||
    w.life <= 0 ||
    !g.c.works.includes(w) ||
    g.panel ||
    g.cinematic ||
    g.tool ||
    g.watch ||
    g.training >= 0 ||
    g.b.state === 'over'
  ) {
    item.hidden = true;
    if (w && (!g.c.works.includes(w) || w.life <= 0)) g.post = undefined;
    return;
  }
  const occupant = g.b.tenant(w),
    active = occupant?.position === w,
    n = tier(w),
    a = positions[w.kind],
    cost = upgradeCost(w, g.c),
    permitted =
      g.selected.length === 1 &&
      admits(w.kind, g.c.companies[g.id].arm) &&
      !g.squad.routing &&
      g.squad.men.length > 0;
  const who = occupant
    ? ranks[occupant.id] +
      ' · ' +
      safe(g.c.companies[occupant.id].name) +
      (active ? '' : ' · ' + (occupant.routing ? 'Routing' : 'Moving in'))
    : a.arm + ' · Vacant';
  const actual =
    active && occupant
      ? `<div class="joint-stat"><span>${occupant.reach.toFixed(1)} m ${a.arm === 'Cavalry' ? 'pursuit' : 'sight'}</span><span>${occupant.cycle.toFixed(2)} s cycle</span><span>${Math.round(100 * (1 - protection(g.c, occupant) * (occupant.sheltered ? 0.72 : 1)))}% protection</span></div>`
      : '';
  const afford = cost && cost <= g.c.stores && !(g.fighting && inTrial(g.c, 'isolated'));
  const stamp = [
    g.c.works.indexOf(w),
    w.kind,
    n,
    w.path,
    w.wing,
    w.steps,
    w.masonry,
    g.c.stores,
    who,
    actual,
    g.id,
    permitted,
    afford,
  ].join('/');
  item.hidden = false;
  item.style.bottom =
    Math.max(
      10,
      innerHeight -
        Math.min(
          el('orders').getBoundingClientRect().top || innerHeight,
          el('cards').getBoundingClientRect().top,
        ) +
        9,
    ) + 'px';
  if (item.dataset.key !== stamp) {
    item.dataset.key = stamp;
    const choose = n === firstBranch || n === secondBranch;
    const arm = occupant ? g.c.companies[occupant.id].arm : undefined;
    const slots = platforms(w, n, arm),
      more = platforms(w, n + 1, arm) - slots;
    const benches = slots
      ? `<div class="post-steps">${icon('wall')}${slots} raised positions${more > 0 ? ' · +' + more + ' next rank' : ''}</div>`
      : '';
    const locked = g.fighting && inTrial(g.c, 'isolated'),
      price = wallCost(w, g.c),
      steps = w.steps ?? 0;
    const structural = `<div class="post-paths">
      ${button('post-upgrade:walls', '', `<b>Walls ${wallLevel(w)}/${maxWalls}</b><small>+${wallGain(w.kind)} HP</small><span>${price ? icon('coin') + price : 'Max'}</span>`, 'Increase durability without losing existing repairs. Walls III unlocks company paths.', 'path-gold', locked || !price || g.c.stores < price)}
      ${canStep(w) ? button('post-upgrade:steps', '', `<b>Firing steps ${steps}/3</b><small>${w.kind === 'redoubt' ? 'Perimeter ranks' : 'Raised ranks'}</small><span>${steps === 3 ? 'Max' : icon('coin') + stepCost}</span>`, w.kind === 'redoubt' ? 'Raise a full rank around all four walls, leaving the rear gate clear. Three ranks seat 138 riflemen.' : 'Raise a row of firing positions. Each new row stands above the previous one.', 'path-blue', locked || steps >= 3 || g.c.stores < stepCost) : ''}
    </div>`;
    const note = choose
      ? `<div class="post-choose">Choose ${n === firstBranch ? 'a path' : 'a second specialty'} · permanent for this site</div>
      <div class="post-paths">${doctrines
        .map((path) => {
          const d = (n === firstBranch ? paths : wings)[w.kind][path];
          const preview =
            n === firstBranch ? bonuses(w.kind, secondBranch, path) : bonuses(w.kind, topTier, w.path, path);
          return button(
            'post-upgrade:' + path,
            '',
            `<b>${d.name}</b><small>${describeBonus(w.kind, d.add)} per rank</small><span>${icon('coin')} ${cost}</span>`,
            d.tiers.join(' → ') + ' · ' + preview + (n === firstBranch ? ' at rank VIII' : ' at rank XII'),
            'path-' + path,
            !afford,
          );
        })
        .join('')}</div>`
      : n < topTier
        ? `<div class="next-post">Next · ${postTitle(w, n + 1)}<br>${bonuses(w.kind, n + 1, w.path, w.wing)}</div>`
        : '';
    item.innerHTML = `<header><b>${postTitle(w)}</b><span>${n}/${topTier} ◆</span>${button('post-close', 'close', '', 'Close position')}</header>
 <div class="post-body"><div class="post-banner">${buildingImage(w.kind, n, w.path, w.wing)}<div><strong>${who}</strong><small id="post-life"></small>${benches}</div></div>
 <p>${w.path ? '<b>' + paths[w.kind][w.path].name + (w.wing ? ' + ' + wings[w.kind][w.wing].name : '') + ' · </b>' : ''}${(w.kind === 'redoubt' ? '−28% damage inside · ' : '') + bonuses(w.kind, n, w.path, w.wing)}</p>${actual}
 ${structural}${n < firstBranch ? '<div class="post-choose">Company paths unlock at Walls III</div>' : note}
 <nav>${occupant ? button('post-select', 'flag', 'Select ' + ranks[occupant.id], 'Select this company. Right-click elsewhere to leave.') : button('post-enter', 'flag', permitted ? 'Garrison ' + ranks[g.id] : 'Select ' + a.arm, 'One compatible company at a time', '', !permitted)}
 ${n < firstBranch || choose ? '' : n < topTier ? button('post-upgrade', 'coin', 'Company bonus · ' + cost, 'Improve the position for any future occupant', 'primary', !afford) : '<span>Fully upgraded</span>'}</nav></div>`;
  }
  txt('post-life', a.name + ' · ' + Math.ceil(w.life) + ' / ' + w.max);
}
