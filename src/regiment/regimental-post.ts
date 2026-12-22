import { estimates, strengthLabel } from './army-strength';
import republic from '../../docs/regiment/dispatches/republic.json';
import empire from '../../docs/regiment/dispatches/empire.json';
import russia from '../../docs/regiment/dispatches/russia.json';
import home from '../../docs/regiment/dispatches/return.json';
import bibliography from '../../docs/regiment/dispatches/reading.json';
import { allFields, paris } from './career';
import { studyOf } from './battlefields';
import { safe } from './escape';

// Stable map IDs survive inserted chapters, solo campaigns and legacy saves.
export const post: Record<number, string[]> = { ...republic, ...empire, ...russia, ...home };
export const readings: Record<number, string[][]> = Object.fromEntries(
  Object.entries(bibliography).map(([key, entries]) => {
    const sources = entries.slice();
    for (const [name, url] of estimates[Number(key)]?.sources ?? []) {
      if (sources.some(([, href]) => href === url)) continue;
      let label = name;
      for (let i = 1; sources.some(([k]) => k === label); i++)
        label = name + ' · Strength' + (i === 1 ? '' : ' ' + i);
      sources.push([label, url]);
    }
    return [key, sources];
  }),
);
export function letter(mapId: number, folded: boolean | 'page' = false) {
  const [title, ...paragraphs] = post[mapId];
  const field = allFields[mapId];
  const alternate = mapId === paris.id;
  const study = studyOf(field);
  const estimate = estimates[mapId];
  const label = strengthLabel(mapId);
  const sources = readings[mapId] ?? [];
  const further = sources
    .map(
      ([name, url]) =>
        `<a href="${safe(url)}" target="_blank" rel="noopener noreferrer" title="${safe(name)} · Opens online">${safe(name)} ↗</a>`,
    )
    .join('');
  const prose = (parts: string[]) => parts.map((p) => `<p>${safe(p)}</p>`).join('');
  const read = `<article class="leg-letter" aria-label="${safe(title)}">
    <div class="post-mark"><i aria-hidden="true">✦</i> Historical context${folded ? '' : '<button class="post-expand" aria-expanded="false" type="button">Full page</button>'}</div>
    <div class="post-copy"${folded ? '' : ' tabindex="0" role="region" aria-label="Historical overview"'}>
      <h3>${safe(title)}</h3>
      <div class="post-columns"><div>${prose(paragraphs.slice(0, 2))}</div>
      <div><h4>${alternate ? 'Alternate ending' : 'What followed'}</h4>${prose(paragraphs.slice(2))}</div></div>
      ${estimate ? `<aside class="post-ground"><b>${label ? 'Estimated strength · ' + safe(label) : 'Forces present'}</b> ${safe(estimate.context)}</aside>` : ''}
      ${study ? `<aside class="post-ground"><b>On the game map</b> ${safe(study.note)}</aside>` : ''}
      ${further ? `<footer class="post-sources" aria-label="Further reading"><b>Sources</b>${further}</footer>` : ''}
    </div>
    ${folded ? '' : '<button class="post-turn" type="button" hidden></button>'}
  </article>`;
  if (folded === 'page') return read;
  return folded
    ? `<details class="post-file"><summary>Historical context · ${safe(title)}</summary>${read}</details>`
    : read;
}
