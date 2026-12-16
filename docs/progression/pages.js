const q = (s) => document.querySelector(s);
const badges = { sun: 'star', night: 'ice', post: 'tent' };
const icon = (k) => game.icons[k] || game.icons[badges[k]] || game.icons.book;
const scene = (i) => `<canvas data-field="${i}" aria-hidden="true"></canvas>`;
const plate = (title, subtitle, body, label = 'In the game') => `
<header><i>${icon('flag')} AUSTERBITZ</i><h1>${title}</h1><b>${label}</b></header>
<div class="headnote">${subtitle}</div>${body}`;
const steps = [
  [0, '01', 'Read the orders', 'Terrain, objectives, local rules'],
  [1, '02', 'Prepare the camp', 'Rations, repairs, detachments'],
  [3, '03', 'Lead the companies', 'Orders, morale, cover, rescue'],
  [5, '04', 'Count the cost', 'Collect spoils, tend wounds, march'],
];
const layers = [
  [
    'scout',
    'Campaign',
    'One theatre',
    'Draft limits, weather and roads',
    'Fund one local service. Plan the next march.',
    'Sets the conditions for this posting. Russia closes the draft.',
    'Show the next two stops and forecast the cost of each route. A bad winter should change what you pack.',
  ],
  [
    'tent',
    'Camp',
    'Travels with you',
    'Supplies and crew service marks',
    'Build facilities, choose rations and pack one crew.',
    'Sets capacity and upkeep. Damaged sites lose services until repaired.',
    'Keep beds, transport, treatment speed, storage and reserve capacity here. A raid can interrupt a service without erasing what the army has learned.',
  ],
  [
    'book',
    'Research',
    'Whole campaign',
    'RP from victories, orders and the staff college',
    'Learn permanent studies in three branches.',
    'Currently changes costs, medical care, movement and training.',
    'Extend the stretcher post idea to other branches. Research opens an action. The camp supplies the people and equipment to carry it out.',
  ],
  [
    'award',
    'Regiment',
    'Whole campaign',
    'Renown, victories and captured colours',
    'Learn Traditions, decorate the standard or trade three flags.',
    'Shares bonuses across companies. Kept trophies train reserves.',
    'Tie traditions to deeds. A rescue under pressure earns the right to adopt a custom. Use renown to choose which customs define the regiment.',
  ],
  [
    'shako',
    'Company',
    'Follows the unit',
    'Company XP, crowns and honours',
    'Spend skill points. Issue gear, choose a banner and appoint staff.',
    'Specialisation survives turnover. A missing officer can still weaken the line.',
    'Let companies practise what research unlocks. Keep proficiency, gear and the company standard through replacements.',
  ],
  [
    'people',
    'Soldier',
    'One life',
    'Personal XP, service and wounds',
    'Promote, transfer, mentor or treat a named soldier.',
    'An experienced survivor returns with a record. A fresh recruit starts inexperienced.',
    'Give medical priority real stakes. Losing a teacher costs a relationship and hard-earned experience, while the company keeps its equipment.',
  ],
  [
    'flag',
    'Battle',
    'One engagement',
    'Deployed strength and field orders',
    'Choose formations and positions. Rotate tired units and recover colours.',
    'XP, loot, casualties, damage and rewards feed the next march.',
    'Tell the player which decisions paid off in the report. Count veterans saved, shortfalls prevented and supplies lost to the storage cap.',
  ],
];
function overview() {
  return plate(
    'How the regiment works',
    'The Grand Campaign  ·  ' + game.chapters + ' campaigns  ·  ' + game.fields + ' battles',
    `<div class="journey">${steps.map(([i, n, t, s]) => `<div>${scene(i)}<h3><em>${n}</em> ${t}</h3><p>${s}</p></div>`).join('')}</div>
 <div class="return">The next battle starts with the people, stores and damage you brought home.</div>
 <div class="matrix"><div class="row titles"><b>Layer</b><b>What you have</b><b>Decision</b><b>What carries through</b></div>
 ${layers.map(([k, t, d, a, b, c], i) => `<button class="row" data-layer="${i}"><span>${icon(k)}<span><b>${t}</b><small>${d}</small></span></span><span>${a}</span><span>${b}</span><span>${c}</span></button>`).join('')}</div>
 <footer>${icon('medic')}<span><b>One casualty, two outcomes</b> &nbsp; The hospital can return a veteran. The depot can fill a vacancy. Only the veteran brings back that soldier’s experience.</span></footer>`,
  );
}
const summary = ['Fund a longer march', 'Return wounded veterans', 'Keep companies together'];
const colors = ['gold', 'red', 'blue', 'green', 'purple', 'frost'];
function tree() {
  const earn = Math.ceil((game.studyCost - game.startingPoints) / 2);
  return plate(
    'The research tree',
    'Start with ' +
      game.startingPoints +
      ' RP  ·  +2 per victory  ·  +1 for all orders fulfilled on a win  ·  +1 per active staff college level on a win',
    `<div class="trees">${game.branches
      .map(
        ({ title, nodes }, i) => `<section class="tree ${colors[i]}">
 <div class="banner">${scene([1, 2, 3][i])}<div><h2>${title}</h2><p>${summary[i]}</p></div></div>
 <div class="path">${nodes.map((n, j) => `<div class="study s${j}">${icon(n.icon)}<h3>${n.name}</h3><p>${n.effect}</p><b>${n.cost} RP</b></div>`).join('')}<div class="bridge">BOTH REQUIRED</div></div>
 </section>`,
      )
      .join('')}</div>
 <div class="tally"><span>${icon('book')} ${game.branches[0].nodes.reduce((sum, n) => sum + n.cost, 0)} RP per branch</span><span>${icon('tree')} ${game.studyCost} RP for all 12 studies</span><span>${icon('flag')} ${earn} wins at base income</span></div>
 <footer>${icon('quill')}<span><b>Read down each branch.</b> Learn the first study, take the two middle studies in either order, then unlock the final study.</span></footer>`,
  );
}

const labs = [
  [
    'Hospital',
    'medic',
    'A crowded hospital',
    game.care,
    [
      ['Hospital beds I', 'Camp'],
      ['Stretcher teams I', 'Camp'],
      ['Surgical staff I', 'Camp'],
      ['Field nursing', 'Research'],
      ['Convalescents I', 'Traditions'],
      ['Convalescent garden I', 'Camp'],
    ],
    ['Battle beds', 'Stretcher teams', 'Seconds per patient', 'Free discharges at dawn'],
    25,
    'Beds hold patients. Teams collect them. Staff shorten treatment. Discharges happen between battles.',
    'Show recent evacuation counts next to the upgrades so you can distinguish a shortage of beds from a shortage of teams.',
  ],
  [
    'Supplies',
    'wagon',
    'The cost of a victory',
    game.economy,
    [
      ['Supply wagons I', 'Camp'],
      ['Sutlers’ stalls I', 'Camp'],
      ['Field kitchens I', 'Camp'],
      ['Stores ledger', 'Research'],
      ['Local markets I', 'Traditions'],
      ['Train destroyed', 'Battle'],
    ],
    ['Carrying limit', 'Regular rations', 'Victory income', 'Fits in the train'],
    11,
    'Valmy starts with 56 supplies. Regular rations leave the train before the battle. Income here excludes optional objectives and loot. A destroyed train suspends its upgrades.',
    'Three systems pay out for the same win. I would leave income with the camp, let the ledger reserve stores for a future march and use Traditions for lasting regimental identity.',
  ],
  [
    'Replacements',
    'people',
    'A missing veteran',
    game.draft,
    [
      ['Russian campaign', 'Theatre'],
      ['Replacement depot I', 'Camp'],
      ['Hospital beds I', 'Camp'],
      ['Barracks destroyed', 'Battle'],
    ],
    ['Field reserve pool', 'Treatments left'],
    3,
    'The field reserve pool is a ceiling. This example holds the draft fixed and changes the theatre rule. Available vacancies, troop capacity and unit type still matter. Wounded soldiers keep their places. In Russia the depot adds five treatments per level while the draft is closed.',
    'Give the roster two distinct actions. “Return veterans” should show names and recovery time. “Fill vacancies” should show draft, cost and the experience gap.',
  ],
  [
    'Colours',
    'flag',
    'Keep the colours or trade them?',
    null,
    [],
    [],
    0,
    'Three flags of one arm, or one of each arm, form a set. Regular, veteran and elite flags are worth 5, 8 and 12 supplies. Historical captures still count for convoy income after a trade.',
    'Keep this choice. Show the drill bonus you give up next to the supplies you receive. It connects a moment on the field to the next generation of soldiers.',
  ],
];
let lab = 0,
  mask = labs[0][6];
function effects() {
  const [, k, heading, table, options, stats, initial, description, proposed] = labs[lab];
  const explanation =
    lab === 0
      ? (mask & 8
          ? 'Stretcher post available. Two trips in three favour nearby casualties. '
          : 'No stretcher post. ') +
        (mask & 16 ? 'Three soldiers returning in a victory earn 1 renown. ' : '') +
        description
      : description;
  const picker = `<div class="picker">${labs.map(([name, ico], i) => `<button data-lab="${i}" aria-pressed="${i === lab}">${icon(ico)} ${name}</button>`).join('')}</div>`;
  const test = table
    ? `<div class="sandbox"><div><h2>${icon(k)} ${heading}</h2>
 ${options.map(([label, group], i) => `<button data-bit="${i}" aria-pressed="${!!(mask & (1 << i))}"><span>${mask & (1 << i) ? '✓' : '+'}</span> ${label}<small>${group}</small></button>`).join('')}
 <div class="reset"><button data-mask="0">Clear all</button><button data-mask="${initial}">Restore example</button></div></div>
 <div class="numbers">${stats.map((s, i) => `<section><span>${s}</span><strong>${table[mask][i]}</strong><small>Base ${table[0][i]}  ·  Change ${table[mask][i] > table[0][i] ? '+' : ''}${table[mask][i] - table[0][i]}</small></section>`).join('')}<p>${explanation}</p></div></div>`
    : `<div class="sandbox"><div><h2>${icon(k)} Three veteran flags</h2><p>One each from infantry, cavalry and artillery. Assume space in the train and no other captures.</p>
 <button data-mask="0" aria-pressed="${!mask}">Keep the set</button><button data-mask="1" aria-pressed="${!!mask}">Trade all three</button></div>
 <div class="numbers"><section>Supplies now<strong>${mask ? '+24' : '0'}</strong></section><section>XP per eligible reservist<strong>+${game.training[mask ? 0 : 3]}</strong><small>Per win, up to grade III</small></section><section>Captured colours held<strong>${mask ? 0 : 3}</strong></section><section>Historical income<strong>+1</strong><small>Per victory</small></section><p>${explanation}</p></div></div>`;
  return plate(
    'Trace a bonus',
    'Toggle a choice to see which numbers change. Examples use game formulas and ignore purchase prerequisites.',
    picker + test + `<footer>${icon('quill')}<span><b>Design proposal</b> &nbsp; ${proposed}</span></footer>`,
    'Current rules',
  );
}
// The first item unlocks two paths. Each second-tier action has its own follow-up.
const topics = [
  [
    'Field care',
    'medic',
    'Who comes home?',
    [
      ['Patient rolls', 'View expected return dates by company.'],
      ['Aid posts', 'Designate a collection point for the wounded.'],
      ['Ward priority', 'Choose the next patient by urgency or role.'],
      ['Relay bearers', 'Divide the journey between two stretcher teams.'],
      ['Recovery leave', 'Hold a veteran out one more battle to clear fatigue.'],
      ['Mobile ward', 'Move a small ward forward by giving up beds at camp.'],
    ],
  ],
  [
    'Supply train',
    'wagon',
    'What do we carry?',
    [
      ['Stores ledger', 'Reserve stores for the next march.'],
      ['Packing lists', 'Select a medical or provisions load for a wagon.'],
      ['Depot records', 'Mark a friendly depot for a return journey.'],
      ['Spare teams', 'Transfer a load when a wagon is stranded.'],
      ['Forward stores', 'Send part of the train ahead at the cost of current capacity.'],
      ['Split convoy', 'Send two smaller trains along separate routes.'],
    ],
  ],
  [
    'Intelligence',
    'scout',
    'What lies ahead?',
    [
      ['Survey office', 'Compare a direct road with a safer detour.'],
      ['Village reports', 'Ask about a crossing or a sheltered approach.'],
      ['Dispatch riders', 'Send a rider to check an uncertain report.'],
      ['Landmark notes', 'Remember a surveyed crossing when revisiting a map.'],
      ['Signal posts', 'Ask a friendly post for a second report.'],
      ['Staff map', 'Overlay two verified reports before choosing where to deploy.'],
    ],
  ],
  [
    'Field command',
    'drum',
    'Who takes over?',
    [
      ['Duty roster', 'Pair a reserve company with a specific objective before deployment.'],
      ['Relief orders', 'Pair a tired company with its intended relief.'],
      ['Deputies', 'Name a second officer to inherit a standing order.'],
      ['Rotation plan', 'Queue two reliefs with a minimum rest interval.'],
      ['Rally colours', 'Choose a fallback standard for one wing.'],
      ['Marching orders', 'Send a detachment to the next objective before the first ends.'],
    ],
  ],
  [
    'The outbreak',
    'skull',
    'What can we risk?',
    [
      ['Missing rolls', 'Compare the missing with the names reported among the risen.'],
      ['Search parties', 'Assign a company to look for the missing after victory.'],
      ['Watch ledger', 'Track signs of unrest near unsealed burial sites.'],
      ['Escort duty', 'Escort a found survivor back at the cost of collection time.'],
      ['Burial watch', 'Assign the night watch to one site at the cost of fatigue.'],
      ['Last roll call', 'Spend the salvage window accounting for the missing or collecting stores.'],
    ],
  ],
  [
    'The winter road',
    'ice',
    'Where do we halt?',
    [
      ['Winter Survey', 'Preview exposure on the next snowy march.'],
      ['Shelter Maps', 'Reveal an optional covered halt.'],
      ['Supply Caches', 'Leave supplies for a later return through the area.'],
      ['Warming Posts', 'Spend fuel to shelter a marching company.'],
      ['Sledge Teams', 'Move patients through snow at the cost of cargo space.'],
      ['Winter Quarters', 'Spend a day and supplies to rest, risking a later arrival.'],
    ],
  ],
];
const prices = [3, 8, 8, 18, 18, 35];
function proposal() {
  return plate(
    'Six paths for research',
    '36 proposed studies  ·  Follow each branch from top to bottom. Complete both paths to unlock the final study.',
    `<div class="proposals">${topics
      .map(
        ([title, k, lead, nodes], i) => `<section class="idea ${colors[[1, 0, 3, 2, 4, 5][i]]}">
 <h2>${icon(k)} ${title}</h2><p>${lead}</p>
 <div class="diagram">${nodes.map(([label, desc], j) => `<button class="n${j}" data-topic="${i}-${j}" title="${desc}">${label}</button>`).join('')}</div></section>`,
      )
      .join('')}</div>
 <div class="tally">${icon('book')} Proposed RP costs &nbsp; · &nbsp; 3 to start &nbsp; → &nbsp; 8 per path &nbsp; → &nbsp; 18 per follow-up &nbsp; → &nbsp; 35 to finish &nbsp; · &nbsp; 90 RP per branch</div>
 <footer>${icon('quill')}<span><b>Field care is in play.</b> Field nursing unlocks a stretcher post. Camp supplies the teams. You decide which area to cover. The report names soldiers who returned.</span></footer>`,
    'Design proposal',
  );
}

const proposedCost = prices.reduce((sum, n) => sum + n, 0) * topics.length;
let wins = game.fields,
  rate = 50,
  college = 2;
function pacing() {
  return plate(
    'How long should research last?',
    'Grand Campaign  ·  Change the number of victories, the share of orders completed and the college level.',
    `<div class="pace">
  <div class="sliders">${[
    ['Victories', wins, game.fields, 1],
    ['All orders met', rate, 100, 5],
    ['Staff college level', college, 4, 1],
  ]
    .map(
      ([t, v, max, step], i) =>
        `<label>${t}<output></output><input type="range" aria-label="${t}" min="0" step="${step}" value="${v}" max="${max}"></label>`,
    )
    .join('')}</div>
  <div class="race"></div>
  <div class="comparison">
  <section><h2>${icon('book')} Today</h2><p>3 RP to start, 2 per win and 1 for completing all orders. Every staff college level adds 1 RP per victory while the barracks stand.</p>
  <p>The ${game.studyCost} RP tree takes 54 base victories. Four college levels from the start would cut that to 18, before order bonuses.</p></section>
  <section><h2>${icon('flag')} Proposed</h2><p>Keep base and order income. Pay the college bonus once per theatre, on its first win. Six branches cost ${proposedCost} RP. Let two or three shape a campaign before the rest fill out.</p>
  <p>Offer the relevant paths early. Let a standalone Russia campaign start with several prior studies and a fresh choice.</p></section>
  </div>
  </div><footer>${icon('quill')}<span>Assumes a fixed college level throughout, intact barracks, no replays and the normal European itinerary. Each theatre counts once. Order bonuses round down. A real college starts at level zero.</span></footer>`,
    'Balance study',
  );
}
function chartPace() {
  const theatres = game.stops.filter((n) => n <= wins).length;
  const base = game.startingPoints + 2 * wins + Math.floor((wins * rate) / 100);
  q('.race').innerHTML = [
    ['Today', game.studyCost, base + college * wins],
    ['Proposed', proposedCost, base + college * theatres],
  ]
    .map(
      ([t, target, v]) =>
        `<div><div class="score"><b>${t}</b><span>${v} / ${target} RP</span><span>${v >= target ? v - target + ' surplus' : target - v + ' still needed'}</span></div><div class="track"><i style="width:${Math.min(100, (100 * v) / target)}%"></i></div></div>`,
    )
    .join('');
  document.querySelectorAll('output').forEach((o, i) => (o.textContent = [wins, rate + '%', college][i]));
}
const pages = { layers: overview, rewards, tree, effects, proposal, pacing };
const main = q('main'),
  detail = q('#detail');
function render() {
  const key = location.hash.slice(1);
  const page = Object.hasOwn(pages, key) ? key : 'layers';
  main.id = page;
  main.innerHTML = pages[page]();
  document.querySelectorAll('nav a').forEach((el) => {
    if (el.hash === '#' + page) el.setAttribute('aria-current', 'page');
    else el.removeAttribute('aria-current');
  });
  document
    .querySelectorAll('canvas')
    .forEach((canvas) => landscapes.postcard(canvas, game.scenes[canvas.dataset.field]));
  if (page === 'pacing') chartPace();
  detail.innerHTML =
    page === 'layers'
      ? 'Select a row to see how I would change that layer.'
      : page === 'proposal'
        ? 'Select a study to inspect the choice it would unlock.'
        : '';
}
function choose(el) {
  main.querySelectorAll('button[aria-pressed]').forEach((x) => x.setAttribute('aria-pressed', 'false'));
  el.setAttribute('aria-pressed', 'true');
}
main.addEventListener('click', (e) => {
  const el = e.target.closest('button');
  if (!el) return;
  const d = el.dataset;
  if (d.layer !== undefined) {
    const [, t, , , , , desc] = layers[+d.layer];
    choose(el);
    detail.innerHTML = `<b>Proposal · ${t}</b> &nbsp; ${desc}`;
  } else if (d.topic !== undefined) {
    const [i, j] = d.topic.split('-').map(Number);
    const list = topics[i][3],
      [title, desc] = list[j];
    const needs = [[], [0], [0], [1], [2], [3, 4]][j].map((n) => list[n][0]).join(' and ');
    choose(el);
    detail.innerHTML = `<b>${title} · ${prices[j]} RP</b> &nbsp; ${desc}${needs ? ' &nbsp; <small>Requires ' + needs + '</small>' : ''}`;
  } else {
    if (d.lab !== undefined) {
      lab = +d.lab;
      mask = labs[lab][6];
    }
    if (d.bit !== undefined) mask ^= 1 << Number(d.bit);
    if (d.mask !== undefined) mask = +d.mask;
    const selector = ['lab', 'bit', 'mask'].find((k) => d[k] !== undefined);
    render();
    if (selector) q('[data-' + selector + '="' + d[selector] + '"]')?.focus({ preventScroll: true });
  }
});
main.addEventListener('input', () => {
  [wins, rate, college] = Array.from(main.querySelectorAll('input'), (el) => +el.value);
  chartPace();
});
window.addEventListener('hashchange', () => {
  render();
  window.scrollTo(0, 0);
});
render();

// The same engagement advances several different records.
function rewards() {
  const flows = [
    [
      'coin',
      'Crowns',
      'Bounties and victory pay',
      'Buy recruits, equipment, specialists or field works.',
      'Rebuild a depleted company or improve an intact one?',
    ],
    [
      'chest',
      'Supplies',
      'Convoy income, objectives, salvage and traded flags',
      'Fund the camp, rations, crews and attachments. Wagon capacity limits what fits.',
      'How much can I invest without cutting the next issue?',
    ],
    [
      'award',
      'Renown',
      'Victories, objectives and captured colours',
      'Learn one of ' +
        game.traditions +
        ' Traditions, decorate the standard or co-fund a local service with crowns.',
      'A permanent benefit or help for this theatre?',
    ],
    [
      'book',
      'Research points',
      'Victory, orders and the staff college',
      'Buy permanent studies. Company skills have a separate budget.',
      'Which future problem is worth preparing for now?',
    ],
    [
      'shako',
      'Company XP',
      'Kills, orders and recovered colours',
      'Earn a stat point per level and a tree point every third promotion in the Grand Campaign.',
      'Which job should this company specialise in?',
    ],
    [
      'people',
      'Personal XP',
      'Individual kills, surviving a win, mentoring and reserve drill',
      'Raise a soldier’s grade and qualify veterans for appointments. Experience stays with the soldier.',
      'Promote a veteran here or send a teacher to a young company?',
    ],
    [
      'flag',
      'Trophies',
      'Enemy colours brought home after a win',
      'Keep flags for reserve drill or trade a matching set of three for supplies.',
      'Is the next march worth slowing reserve training?',
    ],
    [
      'wagon',
      'Crew marks',
      'A victory with that crew packed, plus a mark for fulfilling all orders',
      'Qualify the crew for higher upgrades. Supplies still pay the bill.',
      'Keep training a familiar crew or pack one better suited to this battle?',
    ],
  ];
  return plate(
    'Where the rewards go',
    'Grand Campaign  ·  Money and stores can be spent. Experience and service marks record who did the work.',
    `<div class="flowmap">
 <div class="flow first"><b>Record</b><b>Earned from</b><b>What it does</b><b>The decision</b></div>
 ${flows.map(([k, n, src, use, choice]) => `<div class="flow"><strong>${icon(k)} ${n}</strong><span>${src}</span><span>${use}</span><span>${choice}</span></div>`).join('')}
 </div>
 <div class="example"><h2>One company’s first victory</h2>
 <p>Its soldiers score 12 kills in total, including two by one surviving private. The company helps complete all orders. No flags, extra bonuses or staff college.</p>
 <div class="receipt">${[
   ['people', 'Private', '2 × 2 + 4 = 8 XP', 'Two kills plus survival'],
   ['shako', 'Company', '12 + 12 = 24 XP', 'First level gained'],
   ['book', 'Regiment', '2 + 1 = 3 RP', 'Victory plus all orders'],
 ]
   .map(([k, t, a, b]) => `<div>${icon(k)}<b>${t}</b><strong>${a}</strong><span>${b}</span></div>`)
   .join('')}</div></div>
 <footer>${icon('dispatch')}<span><b>Report design</b> &nbsp; Group the rewards by recipient. Show who earned a promotion, what the company learned and what the camp can now afford.</span></footer>`,
  );
}
