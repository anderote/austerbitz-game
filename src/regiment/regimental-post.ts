import republic from '../../docs/regiment/dispatches/republic.json';
import empire from '../../docs/regiment/dispatches/empire.json';
import russia from '../../docs/regiment/dispatches/russia.json';
import home from '../../docs/regiment/dispatches/return.json';
import { paris } from './career';
import { safe } from './escape';

// Stable map IDs survive inserted chapters, solo campaigns and legacy saves.
export const post: Record<number, string[]> = { ...republic, ...empire, ...russia, ...home };
export function letter(mapId: number, folded = false) {
  const [title, ...paragraphs] = post[mapId];
  const read = `<article class="leg-letter" aria-label="${safe(title)}">
    <div class="post-mark"><i aria-hidden="true">✦</i> Historical context${mapId === paris.id ? ' <small>Alternate ending</small>' : ''}</div>
    <div class="post-copy"${folded ? '' : ' tabindex="0" role="region" aria-label="Historical overview"'}>
      <h3>${safe(title)}</h3>
      ${paragraphs.map((p) => `<p>${safe(p)}</p>`).join('')}
    </div>
    ${folded ? '' : '<button class="post-turn" type="button" hidden></button>'}
  </article>`;
  return folded
    ? `<details class="post-file"><summary>Historical context · ${safe(title)}</summary>${read}</details>`
    : read;
}
