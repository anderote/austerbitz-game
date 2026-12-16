import republic from '../../docs/regiment/dispatches/republic.json';
import empire from '../../docs/regiment/dispatches/empire.json';
import russia from '../../docs/regiment/dispatches/russia.json';
import home from '../../docs/regiment/dispatches/return.json';
import { safe } from './escape';

// Stable map IDs survive inserted chapters, solo campaigns and legacy saves.
export const post: Record<number, string[]> = { ...republic, ...empire, ...russia, ...home };
export function letter(mapId: number, folded = false) {
  const [title, news, company] = post[mapId];
  const read = `<article class="leg-letter">
    <div class="post-mark"><i aria-hidden="true">✦</i> Regimental post <small>Fiction</small></div>
    <h3>${safe(title)}</h3>
    <p>${safe(news)}</p><p>${safe(company)}</p>
  </article>`;
  return folded
    ? `<details class="post-file"><summary>Regimental post · ${safe(title)}</summary>${read}</details>`
    : read;
}
