import { continental, itinerary, outcome } from './itinerary';
import { currentVolume, volumes } from './war-eras';
import { hundredDays } from './hundred';
import { countryPins } from './country-pins';
import { icon } from './insignia';
import { charters } from './column';
import { chart } from './paper';
import { countryName, load, marchName, safe } from './state';
import './chapter-select.css';

// Independent expeditions use separate muster books. Browsing a field
// here must never create an army or advance an existing campaign.
export function selectChapter(host: HTMLElement, path: string) {
  const { chapters } = continental;
  const parts = volumes(chapters);
  const place = location.hash.slice('#chapters-'.length);
  let chapter =
    chapters.find((ch) => ch.key === place) ??
    parts.find((v) => v.key === place)?.campaigns[0] ??
    chapters[0];
  let selected = 0;
  const visits = new Map<string, ReturnType<typeof load>>();
  function status(key: string) {
    if (!visits.has(key)) visits.set(key, load(key === 'russia' ? marchName : countryName(key)));
    return visits.get(key);
  }
  function print() {
    const canvas = host.querySelector('canvas');
    if (!canvas || !canvas.clientHeight || !canvas.clientWidth) return;
    const targets = host.querySelector<HTMLElement>('.landings')!;
    if (chapter.key === 'belgium') {
      const save = status(chapter.key);
      const fate = save ? outcome(save) : undefined;
      const { pts, hits, w, h } = hundredDays(canvas, chapter.fields, selected, fate);
      const label = (i: number) =>
        i === 6
          ? fate === 'empire'
            ? 'Paris'
            : fate === 'loire'
              ? 'The Loire'
              : 'Paris or the Loire'
          : chapter.fields[i].name;
      targets.innerHTML = pts
        .map(
          ([x, y], i) =>
            `<button class="campaign-pin number ${selected === i ? 'focus' : ''}" data-battle="${i}" aria-label="${label(i)}" title="${label(i)}" style="top:${(100 * y) / h}%;left:${(100 * x) / w}%">${i + 1}${hits[i]}</button>`,
        )
        .join('');
      return;
    }
    const { p, project, w, h } = chart(canvas, [-14, 27, 45, 60], true);
    const list = currentVolume(chapters, chapter.fields[0].id + 1).campaigns;
    for (const posting of list) {
      p.beginPath();
      for (const f of posting.fields) p.lineTo(...project(f.x, f.y));
      p.setLineDash([4, 3]);
      p.strokeStyle = posting === chapter ? '#a12418' : '#724827';
      p.lineWidth = posting === chapter ? 2.5 : 1.2;
      p.stroke();
      p.setLineDash([]);
    }
    targets.innerHTML = countryPins(p, project, w, h, list)
      .map(
        ({ ch, style, caption, face }) =>
          `<button class="country-pin ${ch === chapter ? 'focus' : ''}" data-posting="${ch.index}" style="${style}" title="${caption}" aria-label="${caption}">${face}</button>`,
      )
      .join('');
  }
  const data = () => {
    const act = currentVolume(chapters, chapter.fields[0].id + 1);
    const last = chapter.key === 'belgium';
    const c = status(chapter.key);
    const fate = c ? outcome(c) : undefined;
    const fields = last && c ? itinerary(c).fields : chapter.fields;
    const label = (i: number) => (i === 6 && !fate ? 'Paris or the Loire' : fields[i].name);
    const focus = fields[selected];
    const current = c?.night ?? 1;
    const score = fields[Math.min(current, chapter.fields.length) - 1];
    const hash = chapter.key === 'russia' ? '#russia' : '#country-' + chapter.key;
    const launch =
      c?.status === 'victory'
        ? 'View victory'
        : c && current > 1
          ? 'Continue at ' + score.name
          : last
            ? 'Play as Napoleon'
            : 'Play ' + chapter.name;
    const choices = last
      ? chapter.fields.map(
          (_, i) =>
            `<button data-battle="${i}" aria-pressed="${i === selected}"><b>${i + 1}</b>${label(i)}</button>`,
        )
      : act.campaigns.map(
          (ch) =>
            `<button data-posting="${ch.index}" aria-pressed="${ch === chapter}"><b>${ch.index + 1}</b>${ch.name}</button>`,
        );
    host.innerHTML = `<div class="book-parts">${parts.map((v) => `<button data-part="${v.key}" aria-pressed="${act.key === v.key}">${icon(v.sign)}<span><b>${v.roman} · </b>${v.label}<small>${v.dates}</small></span></button>`).join('')}</div>
   <div class="chapter-leaf">
    <div class="entry-map world"><canvas aria-label="${last ? 'The Hundred Days · Belgium, Paris and the Loire' : act.label}"></canvas><div class="landings"></div></div>
    <aside>
     <header>${last ? 'The Hundred Days · 1815' : act.label + ' · ' + act.dates}</header>
     <div class="entry-index">${choices.join('')}</div>
     <article>
      <strong>${last ? label(selected) : chapter.name}</strong>
      <small>${last ? focus.date + ' · ' + (selected === 6 && !fate ? 'Finale' : focus.type) : chapter.dates + ' · ' + chapter.fields.length + ' battles'}</small>
      <p>${last ? ['Bring the army back across the Sambre. The Guard has returned from exile.', 'Take the crossroads before the allied lines close.', 'The eastern wing meets the Prussians at Ligny.', 'Keep the Brussels road open for the Guard.', 'Follow the eastern wing to the Dyle crossings.', 'Command as Napoleon. Win at Waterloo to restore the French Empire.', fate === 'empire' ? 'The Empire is yours. Lead the Guard into Paris.' : fate === 'loire' ? 'Bring the survivors to the Loire.' : 'Win Waterloo to enter Paris. After a defeat, save the army on the Loire.'][selected] : charters[chapter.key].note}</p>
     </article>
    </aside>
   </div>
   <div class="entry-status"><span>${c ? 'Day ' + current + ' · ' + safe(c.name) : last ? '7 fields · Victory or retreat' : 'Separate campaign save'}</span><a id="enter-country" href="${path + hash}">${icon('flag')}${launch} <b>›</b></a></div>`;
    print();
    const row = host.querySelector<HTMLElement>('.entry-index [aria-pressed=true]')!;
    if (row.offsetTop + row.offsetHeight > row.parentElement!.clientHeight)
      row.parentElement!.scrollTop = row.offsetTop;
  };
  const resize = new ResizeObserver(print);
  resize.observe(host);
  host.onclick = (e) => {
    const button = (e.target as Element)?.closest('button');
    if (!button) return;
    const d = button.dataset;
    if (d.part) {
      chapter = parts.find((v) => v.key === d.part)!.campaigns[0];
      selected = 0;
    } else if (d.posting !== undefined) {
      chapter = chapters[+d.posting];
      selected = 0;
    } else if (d.battle !== undefined) selected = +d.battle;
    else return;
    const target = d.part ? '[data-part="' + d.part + '"]' : '.entry-index [aria-pressed=true]';
    const keep = document.activeElement?.closest('.landings') ? '.landings .focus' : target;
    data();
    host.querySelector<HTMLElement>(keep)?.focus({ preventScroll: true });
  };
  data();
  return () => {
    resize.disconnect();
    host.onclick = null;
  };
}
