const main = document.querySelector('main'),
  all = chapters.flatMap((c) => c.fields);
const gamePath = location.protocol !== 'file:' && location.pathname.endsWith('/regiment-preview/atlas.html')
  ? 'campaign.html'
  : '../Austerbitz.html';
document.querySelector('a.edition').href = gamePath + '#grand';
const no = (n) => String(n).padStart(2, '0');
const find = (id) => document.querySelector(id);
const pageTitle = (eyebrow, name) => '<div class="title"><em>' + eyebrow + '</em><h1>' + name + '</h1></div>';
const nextChapters = (c) => c.next.map((n) => byKey(n)).filter(Boolean);
const jump = (c) =>
  '<a class="row" href="#' +
  c.key +
  '/1"><span>' +
  no(c.index + 1) +
  '</span><b>' +
  c.name +
  '<small>' +
  c.dates +
  ' · ' +
  c.fields.length +
  ' fields</small></b><i>›</i></a>';
const terrainTags = (f) => '<span class="type">' + f.type + ' · ' + f.w + ' × ' + f.h + ' m</span>';
const routeLinks = (c) =>
  nextChapters(c)
    .map((other) => '<a href="#' + other.key + '/1">' + other.name + ' →</a>')
    .join('') || '<a href="#orders">Review your route →</a>';
const eraGroups = fieldPlans.volumes(chapters);
function eraLinks(selected) {
  return (
    '<nav aria-label="Chapters" class="war-eras">' +
    eraGroups
      .map(
        (act) =>
          `<a href="${'#war/' + act.key}" aria-pressed="${act === selected}"><span><b><i>${act.roman} · </i>${act.label}</b><small>${act.dates}</small></span></a>`,
      )
      .join('') +
    `<a href="#war" aria-pressed="${!selected}">All campaigns</a></nav>`
  );
}
function worldHundred() {
  const c = byKey('belgium'),
    selected = eraGroups.at(-1);
  main.innerHTML = `<div class="atlas"><aside>${pageTitle('Chapter IV · 1815', 'Hundred Days')}
 <div class="catalog">${c.fields
   .slice(0, 6)
   .map(
     (f, j) =>
       '<a class="row" href="' + fieldAt(c, j) + '"><span>' + no(j + 1) + '</span><b>' + f.name + '</b></a>',
   )
   .join('')}
 <a class="row" href="#belgium/paris"><span>07</span><b>Paris<small>Victory at Waterloo</small></b></a>
 <a class="row" href="#belgium/7"><span>07</span><b>Loire<small>Withdrawal</small></b></a></div>
 <a class="gold" href="${gamePath}#country-belgium">Play as Napoleon →</a></aside>
 <div class="chart">${eraLinks(selected)}<div class="region"><canvas aria-label="The Hundred Days"></canvas><div class="landings"></div></div>
 <footer>Seven battles · Two endings</footer></div></div>`;
  activeChapter = c;
  activeIndex = 5;
  chapterMap(c, 5);
}
function world(filter) {
  const selected = eraGroups.find((v) => v.key === filter);
  const list = selected?.campaigns ?? chapters;
  const total = list.flatMap((c) => c.fields).length;
  main.innerHTML = `<div class="atlas"><aside>${pageTitle(selected ? 'Chapter ' + selected.roman + ' · ' + selected.dates : 'The regimental record', selected?.label ?? chapters.length + ' campaigns')}
 <div class="catalog">${selected ? list.map(jump).join('') : eraGroups.map((v) => '<a class="volume-label" href="#war/' + v.key + '">' + v.roman + ' · ' + v.label + '<small>' + v.dates + '</small></a>' + v.campaigns.map(jump).join('')).join('')}</div>
 <a class="gold" href="#orders">See the full march →</a></aside>
 <div class="chart">${eraLinks(selected)}<div class="world" data-era="${selected?.key ?? ''}">
 <canvas aria-label="Campaigns across Europe, Egypt and the Levant"></canvas><div class="landings"></div>
 <div class="cartouche"><em>${selected ? 'Chapter ' + selected.roman : 'Grand Campaign'}</em><h1>${selected?.label ?? 'Under the eagle'}</h1><p>${list.length} campaign${list.length === 1 ? '' : 's'} · ${total} fields<br>${selected?.dates ?? '1792–1815'}</p></div></div>
 <footer><span><strong>Choose a number</strong> to open a campaign</span><span>◆ &nbsp;${total} battles</span></footer></div></div>`;
  showWorld();
}
const planDialog = find('#field');
function showTrace() {
  find('#field-title').textContent = 'The Russian march · Example playthrough';
  find('.last-sheet').hidden = find('.next-sheet').hidden = true;
  planDialog.classList.add('trace-screen');
  find('#sheet').classList.remove('field-survey');
  if (!planDialog.open) planDialog.showModal();
  fieldPlans.mountTrace(find('#sheet'), playback);
}
function showPlan(f) {
  planDialog.classList.remove('trace-screen');
  const title = find('#field-title');
  title.textContent = f.id + 1 + ' · ' + f.name;
  const near = (el, row) => {
    el.hidden = !row;
    if (row) {
      el.href = fieldAt(byKey(row.chapter), row.index) + '/plan';
      el.setAttribute('aria-label', row.name + ' field plan');
    } else el.removeAttribute('href');
  };
  near(find('.last-sheet'), all[f.id - 1]);
  near(find('.next-sheet'), all[f.id + 1]);
  if (!planDialog.open) planDialog.showModal();
  fieldPlans.inspect(find('#sheet'), f.id + 1, f === paris);
}
planDialog.addEventListener('close', () => {
  if (planDialog.open) return;
  find('#sheet').replaceChildren();
  const replay = location.hash.endsWith('/trace');
  if (replay || location.hash.endsWith('/plan'))
    history.replaceState(null, '', location.hash.replace(/\/(plan|trace)$/, ''));
  find(replay ? '.watch-march' : '.plan')?.focus({ preventScroll: true });
});
planDialog.addEventListener('click', (e) => {
  if (e.target === planDialog) planDialog.close();
});
const plate = find('#strength');
const strengthLink = '<button type="button" data-plate>Strength map · 1812 ↗</button>';
const traceLink = (page) => '<a class="watch-march" href="#russia/' + page + '/trace">Watch march ▸</a>';
const gameLink = '<a class="play" href="' + gamePath + '#russia">Play Russia ›</a>';
// Keep the plate inside the offline atlas. The figures are an example from
// a completed march. The link on each halt leads to the corresponding orders.
const places = Array.from(plate.querySelectorAll('.place-ink'));
for (const [i, pin] of places.entries()) {
  const a = document.createElementNS('http://www.w3.org/2000/svg', 'a');
  a.setAttribute('href', '#russia/' + (i + 1));
  a.setAttribute('aria-label', byKey('russia').fields[i].name + ' orders');
  pin.before(a);
  a.append(pin);
  a.addEventListener('click', () => plate.close());
}
function inspectStrength() {
  plate.showModal();
  const pane = plate.querySelector('.print');
  const stop = places[activeChapter?.key === 'russia' ? activeIndex : places.length - 1];
  const { x, width } = stop.getBoundingClientRect();
  pane.scrollLeft += x + width / 2 - pane.getBoundingClientRect().x - pane.clientWidth / 2;
}
plate.addEventListener('click', (e) => {
  if (e.target === plate) plate.close();
});
document.addEventListener('click', (e) => {
  if (e.target.closest('[data-plate]')) return inspectStrength();
});
document.addEventListener('keydown', (e) => {
  if (plate.open) return;
  if (planDialog.open) {
    if (planDialog.classList.contains('trace-screen')) return;
    if (e.key === 'ArrowLeft') find('.last-sheet:not([hidden])')?.click();
    if (e.key === 'ArrowRight') find('.next-sheet:not([hidden])')?.click();
    return;
  }
  if (!find('.chapter') || e.target.closest('select,input')) return;
  if (e.key === 'ArrowLeft') find('.previous')?.click();
  if (e.key === 'ArrowRight') find('.forward')?.click();
});
let activeChapter,
  activeIndex = 0;
function showChapter(c, i) {
  activeChapter = c;
  activeIndex = i;
  const f = c.fields[i];
  const group = fieldPlans.currentVolume(chapters, f.id + 1);
  const stops = c.fields
    .map(
      (o, j) =>
        '<a href="' +
        fieldAt(c, j) +
        '" class="row ' +
        (i === j ? 'current' : '') +
        '"><span>' +
        no(j + 1) +
        '</span><b>' +
        o.name +
        '<small>' +
        o.date +
        ' · ' +
        o.type +
        '</small></b><i>›</i></a>',
    )
    .join('');
  const link = (f) => f && fieldAt(byKey(f.chapter), f.index);
  const prev = link(all[f.id - 1]),
    next = link(all[f.id + 1]);
  main.innerHTML = `<div class="atlas chapter">
  <aside><a class="back" href="#war/${group.key}">‹ ${group.roman} · ${group.label}</a>${pageTitle('Campaign ' + no(c.index + 1) + ' · ' + c.dates, c.name)}
   <div class="catalog">${stops}</div>
   <div class="postings">${c.key === 'belgium' ? '<em>After Waterloo</em><a href="#belgium/paris">Victory · Paris →</a><a href="#belgium/7">Defeat · Loire →</a>' : '<em>Next posting</em>' + routeLinks(c)}</div></aside>
  <div class="paper">
    <section class="summary"><div><em>${c.army} · ${c.law.draft ? 'Base draft ' + c.law.draft : 'No drafts'}</em>
     <p><strong>${c.law.name}</strong> · ${c.law.note}</p>
 <details class="field-service"><summary>Camp · ${c.law.offices.map((o) => o.name).join(' / ')}</summary>
 ${c.law.offices.map((o) => '<p><b>' + o.name + '</b> · ' + o.effect + '</p>').join('')}
 <p>Choose one service in Camp → March. Each of three ranks lasts to the end of the chapter.</p></details></div>
     ${c.key === 'russia' ? '<div class="plate-links">' + strengthLink + traceLink(i + 1) + gameLink + '</div>' : '<div class="plate-links">' + (c.key === 'belgium' ? '<a href="#belgium/paris">Win · Paris</a><a href="#belgium/7">Lose · Loire</a>' : '') + '<a class="play" href="' + gamePath + '#country-' + c.key + '">Play campaign ›</a></div>'}</section>
    <div class="region"><canvas aria-label="${c.name} route"></canvas><div class="landings"></div></div>
    <div class="orders">
     <a class="plan" href="${fieldAt(c, i)}/plan" aria-label="Inspect ${f.name} on the field plan"><canvas class="tactical" aria-hidden="true"></canvas><div>Inspect field plan ↗</div></a>
     <div class="brief"><em>${f.id + 1} / 180 &nbsp; · &nbsp; ${f.date}</em><h2>${f.name}</h2>${terrainTags(f)}
      ${f.engagement ? '<p><b>' + f.engagement[0] + '</b> · ' + f.engagement[1] + (f.extraction ? ' Complete the orders to win early.' : '') + '</p>' : ''}
      ${f.practice ? '<a href="' + gamePath + '#battle-' + f.practice + '">Practice this battle ›</a>' : ''}
      <ol class="stages">${f.orders.map((o) => `<li><details><summary><b>${o.name}</b><span>${[o.wave && 'Wave ' + o.wave, o.seconds && o.seconds + ' s' + (o.each ? ' each' : '')].filter(Boolean).join(' · ')}</span></summary><p>${o.text}</p></details></li>`).join('')}</ol>
      ${f.posts ? '<p class="posts">Choose a posting · ' + f.posts.join(' / ') + '</p>' : ''}
      <details class="reward"><summary><b>${f.outpost.name}</b> · ${{ hold: 'Hold', signal: 'Signal', escort: 'Escort', screen: 'Screen', forage: 'Supplies', colours: 'Colours', recon: 'Reconnaissance' }[f.outpost.kind]} <span>${f.outpost.reward}</span></summary>
       <p>${f.outpost.text}</p></details>
      <div class="arrows"><a class="previous" href="${prev || '#war'}">‹ ${prev ? 'Previous' : 'War map'}</a><a class="forward" href="${next || '#orders'}">${next ? 'Next field' : 'Full march'} ›</a></div>
     </div>
    </div>
    <div class="footnote">Field ${f.id + 1} of 180 · ${f.weather} · ${f.temperature} °C · Select an order to read the instructions.</div>
  </div>
 </div>`;
  find('.current').scrollIntoView({ block: 'nearest', inline: 'nearest' });
  chapterMap(c, i);
  const small = find('.tactical');
  document.fonts.ready.then(() => {
    if (small.isConnected) fieldPlans.miniature(small, f.id + 1, f === paris);
  });
}
function planner(code) {
  const selected = Number.isInteger(+code) && +code > 0 && +code <= all.length ? +code : 1;
  const f = all[selected - 1],
    chapter = byKey(f.chapter);
  main.innerHTML = `<div class="routepage"><div class="picker">${pageTitle('Grand Campaign · 1792–1815', 'The full march')}
 <p>One regiment fights all 180 battles in order. Pick a starting point to look ahead in the atlas. This leaves your saved game untouched.</p>
 <label>Find a posting<select>${chapters.map((c) => '<option value="' + (c.fields[0].id + 1) + '" ' + (chapter === c ? 'selected' : '') + '>' + no(c.index + 1) + ' · ' + c.name + '</option>').join('')}</select></label>
 <label>Battle<select>${chapter.fields.map((o) => '<option value="' + (o.id + 1) + '" ' + (f === o ? 'selected' : '') + '>' + (o.id + 1) + ' · ' + o.name + '</option>').join('')}</select></label>
 <a class="gold" href="${fieldAt(chapter, f.index)}">Read the field plan ›</a>
 <a class="gold" href="#notes">Service &amp; honours ›</a>
 </div><article id="itinerary"><h2>${f.name}</h2><p>Battle ${selected} of 180 · ${f.date} · ${180 - selected} to follow</p>
 ${chapters
   .slice(chapter.index)
   .map(
     (c) =>
       `<section><em>${c.dates}</em><h3><a href="#${c.key}/1">${no(c.index + 1)} · ${c.name} ›</a></h3><p class="ink">${c.law.name} · ${c.law.note}</p><p>${c.fields
         .filter((o) => o.id >= f.id)
         .map((o) => '<a href="' + fieldAt(c, o.index) + '">' + (o.id + 1) + ' ' + o.name + '</a>')
         .join(' · ')}</p></section>`,
   )
   .join('')}</article></div>`;
  find('.picker').addEventListener('change', (e) => {
    location.hash = '#orders/' + e.target.value;
  });
}
function fieldList() {
  main.innerHTML = `<div class="index">${pageTitle('Battlefield index', '181 battlefields')}<div class="tools"><input aria-label="Find a battlefield" type="search" placeholder="Battle, campaign or objective…"><select aria-label="Terrain"><option value="">All terrain</option>${[
    ...new Set(all.map((f) => f.type)),
  ]
    .sort()
    .map((k) => '<option>' + k + '</option>')
    .join('')}</select><small id="hits"></small></div><div id="list"></div></div>`;
  const filter = () => {
    const norm = (s) =>
      s
        .toLowerCase()
        .normalize('NFD')
        .replace(/[\u0300-\u036f]/g, '');
    const text = norm(find('.tools input').value.trim()),
      type = find('.tools select').value;
    const result = [...all, paris].filter(
      (f) =>
        (!type || f.type === type) &&
        norm(
          [
            f.name,
            f.date,
            byKey(f.chapter).name,
            byKey(f.chapter).law.name,
            ...byKey(f.chapter).law.offices.map((o) => o.name),
            f.type,
            f.weather,
            f.outpost.name,
            f.outpost.text,
            ...(f.engagement || []),
            ...f.orders.flatMap((o) => [o.name, o.text]),
          ].join(' '),
        ).includes(text),
    );
    find('#hits').textContent = result.length + ' shown';
    find('#list').innerHTML =
      result
        .map(
          (f) =>
            `<a href="${f === paris ? '#belgium/paris' : fieldAt(byKey(f.chapter), f.index)}"><canvas class="thumb" data-id="${f === paris ? 'paris' : f.id}" aria-hidden="true"></canvas><div><em>${f.date}</em><h3>${f.name}</h3>${terrainTags(f)}</div></a>`,
        )
        .join('') || '<p>No fields match. Try another name or terrain.</p>';
    for (const cvs of document.querySelectorAll('.thumb'))
      tactical(cvs, cvs.dataset.id === 'paris' ? paris : all[cvs.dataset.id]);
  };
  find('.tools').addEventListener('input', filter);
  filter();
}

function notes() {
  main.innerHTML = `<article class="notes">${pageTitle('Austerbitz · Grand Campaign', 'One regiment under the eagle')}
 <p class="standfirst">Lead one French regiment from Valmy to Waterloo through four chapters and 24 campaigns. The Grand Campaign combines overlapping postings into one fictional career.</p>
 <h2>Marching orders</h2>
 <p>The 180 fields can be played in sequence. The regiment keeps its soldiers, wounds, standards, purchases, honours and service records. A new field gives the companies fresh deployment positions. Returning to a saved field restores the orders you gave there. Seven Nights and each of the 24 separate campaigns have their own saves.</p>
 <p>Open Orders for your next assignment. Each numbered line in the atlas expands to show its instructions. Keep a company fighting to hold the field. Protect your camp so broken companies can rally. Complete orders for extra supplies. At fields with a named operation, completing the sequence also wins the battle immediately. If you miss it, repel all the waves to win. Optional assignments earn separate rewards. Press Shift + O during a battle to see the current assignment. The amounts shown here apply in the Grand Campaign.</p>
 <h2>The Old Guard returns</h2>
 <p>At the end of the Early Republic, up to 96 experienced infantrymen join the Guard. Inspect the roll in camp or the journal. Those same veterans return at Charleroi in 1815. Their names, XP, wounds and medals travel with them. Starting the Hundred Days separately gives you a different army with its own Guard.</p>
 <p>Command as Napoleon at <a href="#belgium/6">Waterloo</a>. Victory restores the French Empire and opens <a href="#belgium/paris">the Tuileries in Paris</a>. After a loss you may retry or accept defeat and take your casualties with you to <a href="#belgium/7">the Loire</a>. Both endings are fictional.</p>
 <h2>Russia, 1812</h2>
 <p>The standalone march opens at Smolensk with 2,150 men. In the Grand Campaign you bring the regiment you have at the end of the previous chapter. In either case the depots close. You can heal a casualty or transfer a veteran, but nobody new will arrive until Saxony. Protect the hospital, leave room on the wagons and prepare for the cold before leaving Moscow.</p>
 <p>Charles Joseph Minard’s 1869 chart inspired the map. Ochre follows the advance to Moscow and black traces the retreat. The width follows men fit to fight. Hospital discharges can widen the band. Hatching shows estimates for the road ahead. The thermometer supplies the game’s temperatures.</p>
 <p>See a completed march below. In your own game, open the muster roll to trace individual losses and save your map.</p>
 <div class="plate-links">${strengthLink}${traceLink(12)}${gameLink}</div>
 <h2>Life in the regiment</h2>
 <p>Companies earn stat and skill points together. Individual soldiers keep their own records. At camp, open Service to see captains, wounds, medals and captured colours, or transfer veterans to train a new company. Between battles, decide how fast to travel and what the wagons carry. Check the arrival count before signing the orders.</p>
 <p>Play the battles in order to unlock later postings. Revisit a field to improve its honours using a copy of the regiment. Only the newly earned honours and their reward return to camp.</p>
 <h2>The rising</h2>
 <p>The outbreak starts at Borodino, battle 141. The living armies and the dead can share the same field. The campaign is alternate history.</p>
 <h2>How to read the maps</h2>
 <p>The pins mark approximate locations. The small sketches under All fields show the broad layout. Choose a field and open its plan to read the actual terrain, bridges, ice and deployment zone. Gold diamonds mark your first orders. The atlas uses the first posting and shows enemy directions. In the game, the plan also marks your companies and gives enemy numbers for your difficulty.</p>
 <p>Point at the paper to read elevations and base movement speed. Click or tap to mark a place. With the paper focused, use the arrows to move the pin or hold Shift for ten metres. The flag cycles through posts and the disk button saves the plan.</p>
 <h2>Reference shelf</h2>
 <p>Dates and campaign geography draw on these references. The regiment’s itinerary, officers, missions, losses and outbreak are fictional. Campaign maps use NOAA ETOPO1 elevation data and Natural Earth geography. Marching routes illustrate travel across the terrain.</p>
 <div class="references"><a href="https://www.ngdc.noaa.gov/mgg/global/relief/ETOPO1/data/ice_surface/grid_registered/binary/" target="_blank" rel="noopener">NOAA ETOPO1 ↗</a><a href="https://www.dbnl.org/onzekinderboeken/tekst/_ned017198301_01/_ned017198301_01_0011.php" target="_blank" rel="noopener">Low Countries ↗</a><a href="https://www.mayo.ie/getmedia/a6bbe2e1-8478-460e-831b-b01e0dc46a44/In-Humberts-Footsteps.pdf#page=3" target="_blank" rel="noopener">Ireland ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/articles/the-taking-and-the-siege-of-malta/" target="_blank" rel="noopener">Malta ↗</a><a href="https://infokerkyra.gr/en/history/siege-of-corfu-1798-1799-en/" target="_blank" rel="noopener">Corfu ↗</a><a href="https://collection.nam.ac.uk/detail.php?acc=1965-01-140-1" target="_blank" rel="noopener">Maida ↗</a><a href="https://www.historyofwar.org/articles/combat_gospic.html" target="_blank" rel="noopener">Gospić ↗</a><a href="https://www.patrimoinevivantwalloniebruxelles.be/patrimoines/pratiques/fiche_pratiques/?n=37" target="_blank" rel="noopener">Waterloo ↗</a><a href="https://commons.wikimedia.org/wiki/File:Minard.png" target="_blank" rel="noopener">Minard’s 1869 chart ↗</a><a href="https://www.historyofwar.org/articles/battles_jemappes.html" target="_blank" rel="noopener">Revolutionary frontier ↗</a><a href="https://www.historyofwar.org/articles/campaign_first_coalition_rhine.html" target="_blank" rel="noopener">Rhine ↗</a><a href="https://www.napoleon.org/wp-content/themes/napoleon/annexes/hors-serie/premiere-campagne-italie/fr/chronologie/chrono.html" target="_blank" rel="noopener">Italy, 1796 ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/articles/the-campaign-in-egypt" target="_blank" rel="noopener">Egypt ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/the-second-italian-campaign/" target="_blank" rel="noopener">Marengo ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/austerlitz-2-december-1805-a-timeline" target="_blank" rel="noopener">Ulm and Austerlitz ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/the-twin-battles-of-jena-and-auerstedt-14-october-1806" target="_blank" rel="noopener">Jena and Auerstedt ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/the-events-leading-up-to-the-battle-of-eylau-8-february-1807" target="_blank" rel="noopener">Eylau ↗</a><a href="https://www.napoleon.org/histoire-des-2-empires/chronologies/1807-1808-campagne-du-portugal-en-route-vers-lespagne" target="_blank" rel="noopener">Portugal, 1807–08 ↗</a><a href="https://www.historyofwar.org/articles/battles_oporto_1809_2.html" target="_blank" rel="noopener">Porto ↗</a><a href="https://www.nam.ac.uk/explore/peninsular-war" target="_blank" rel="noopener">Peninsular War ↗</a><a href="https://www.napoleon.org/histoire-des-2-empires/chronologies/la-campagne-dautriche-1809-dessling-a-wagram" target="_blank" rel="noopener">Wagram ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/napoleons-russian-campaign-from-the-niemen-to-moscow/" target="_blank" rel="noopener">Russian advance ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/napoleons-russian-campaign-the-retreat/" target="_blank" rel="noopener">Retreat ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/timelines/1813-and-the-lead-up-to-the-battle-of-leipzig" target="_blank" rel="noopener">Leipzig ↗</a><a href="https://www.napoleon.org/en/history-of-the-two-empires/articles/200-years-ago-1814-the-french-campaign-step-by-step/" target="_blank" rel="noopener">France, 1814 ↗</a><a href="https://www.nam.ac.uk/explore/battle-waterloo" target="_blank" rel="noopener">Waterloo ↗</a><a href="https://www.napoleon-series.org/military-information/encyclopedia-of-battles/" target="_blank" rel="noopener">Battle index ↗</a><a href="https://www.naturalearthdata.com/about/terms-of-use/" target="_blank" rel="noopener">Natural Earth ↗</a></div></article>`;
}
function route() {
  if (plate.open) plate.close();
  const [key, k, sheet] = location.hash.slice(1).split('/'),
    campaign = byKey(key),
    victory = key === 'belgium' && k === 'paris',
    c = victory ? { ...campaign, fields: [...campaign.fields.slice(0, -1), paris] } : campaign;
  const trace = key === 'russia' && sheet === 'trace';
  if (planDialog.open && (!c || (sheet !== 'plan' && !trace))) planDialog.close();
  for (const a of document.querySelectorAll('nav a'))
    a.classList.toggle('chosen', a.getAttribute('href') === '#' + (c || !key ? 'war' : key));
  activeChapter = undefined;
  window.scrollTo(0, 0);
  if (c) {
    showChapter(c, victory ? 6 : Number.isInteger(+k) && +k > 0 && +k <= c.fields.length ? +k - 1 : 0);
    if (trace) showTrace();
    else if (sheet === 'plan') {
      const selected = location.hash,
        field = c.fields[activeIndex];
      document.fonts.ready.then(() => {
        if (location.hash === selected) showPlan(field);
      });
    }
  } else if (key === 'orders') planner(k);
  else if (key === 'fields') fieldList();
  else if (key === 'notes') notes();
  else if (key === 'war' && k === 'hundred') worldHundred();
  else world(k);
  document.title = (c ? c.fields[activeIndex].name + ' · ' : '') + 'Campaign atlas · Austerbitz';
}
window.addEventListener('hashchange', route);
let refresh;
function reframe() {
  clearTimeout(refresh);
  refresh = setTimeout(() => (activeChapter ? chapterMap(activeChapter, activeIndex) : showWorld()), 70);
}
window.addEventListener('resize', reframe);
route();
document.fonts.ready.then(reframe);
