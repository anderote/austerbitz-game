import type { Campaign } from './regiment';
import { proposedLine, flankStart, lineLimit } from './deployment';
import { engraveRelief } from './relief';
import { country } from './geography';
import { corners } from './engineering';
import { battery, mounted } from './units';
import { guardGroup } from './guard';
import { ranks, arena, fieldIndex, type Point } from './world';
import './deployment-panel.css';

// A compact strip of the actual deployment zone. Each block is a company.
// Use the same scale for both choices so the reserve is easy to see.
export function formationChoices(
  c: Campaign,
  party?: readonly number[],
  draft?: Campaign['deployment'],
  focus?: number,
) {
  if (party && !party.length)
    return '<p class="lead">Choose at least one company to preview a formation.</p>';
  const fit = c.companies.map(() => 0);
  for (const m of c.roster)
    if (!m.fallen && m.returnDay <= c.night && (!party || party.includes(m.company))) fit[m.company]++;
  const variants = (['wide', 'reserve'] as const).map((key) => ({
    key,
    orders: proposedLine(c, key, party),
  }));
  const all = variants.flatMap((v) => v.orders?.filter((_, i) => fit[i]) ?? []);
  const map = fieldIndex(c);
  const extent = Math.ceil(Math.max(108, ...all.map((f) => Math.abs(f.x) + 15)));
  const rear = Math.ceil(Math.max(40, ...all.map((f) => f.z + 8)));
  const limit = lineLimit(map, false),
    edge = lineLimit(map, false, flankStart + 1);
  const front = Math.min(-12, limit - 6, edge - 6);
  const boundary = `M${-extent} ${edge}H${-flankStart}V${limit}H${flankStart}V${edge}H${extent}`;
  const works = c.works
    .filter((w) => w.life > 0)
    .map(
      (w) =>
        '<polygon points="' +
        corners(w)
          .map((v) => v.x + ',' + v.z)
          .join(' ') +
        '"/>',
    )
    .join('');
  const viewBox = [-extent, front, 2 * extent, rear - front].join(' ');
  return (
    '<div class="layout-options">' +
    variants
      .map(({ key, orders }) => {
        const reserve = key === 'reserve';
        const active = (draft ?? c.deployment ?? 'wide') === key;
        const sectors =
          orders
            ?.map((p, i) => {
              if (!fit[i]) return '';
              const arm = c.companies[i].arm;
              const colour = guardGroup(c, i)
                ? '#a83421'
                : mounted(arm)
                  ? '#23765c'
                  : battery(arm)
                    ? '#624735'
                    : '#214d8b';
              const w = battery(arm) ? 13 : mounted(arm) ? 16 : 20;
              return `<g transform="translate(${Math.round(p.x)} ${Math.round(p.z)}) rotate(${-p.angle * 57.296})">
              <title>${ranks[i]} · ${fit[i]}</title>
              <rect x="${-w / 2}" y="-3.5" width="${w}" height="7" fill="${colour}" stroke="${i === focus ? '#ffb625' : '#241d25'}" stroke-width="${i === focus ? 1.6 : 0.64}"/>
              <text x="0" y="1.85" fill="#fff4cc" text-anchor="middle">${ranks[i]}</text>
              </g>`;
            })
            .join('') ?? '';
        const chart = `<span class="post-map" style="--ratio:${((2 * extent) / (rear - front)).toFixed(3)}"><canvas aria-hidden="true"></canvas>
        <svg viewBox="${viewBox}" aria-hidden="true">
        <path d="${boundary}" fill="none" stroke="#86472a" stroke-width=".68" stroke-dasharray="2.7,1.7"/>
        <g fill="#b68251" stroke="#432d22" stroke-width=".54">${works}</g>
        ${sectors}</svg></span>`;
        const title = reserve ? 'Reserve line' : 'Wide front';
        const text = reserve
          ? 'Keep a second line near the convoy.'
          : 'Cover both flanks and nearby outposts.';
        return `<button data-action="deploy-layout:${key}" ${orders ? '' : 'disabled'} class="${active ? 'active' : ''}"><strong>${title} ${active ? (draft ? '<em>Draft</em>' : '<em>Default</em>') : ''}</strong>${chart}<span>${orders ? text : 'Make room for the full army.'}</span></button>`;
      })
      .join('') +
    '</div><div class="line-key"><span>Infantry</span><span>Cavalry</span><span>Artillery</span>' +
    (c.guard?.returnDay ? '<span>Guard</span>' : '') +
    (party
      ? '</div><p>Choose a line for this detachment. Deploy confirms the new posts and sets your default.</p>'
      : '</div><p>Choose a line to replace current posts and set the default for future fields.</p>')
  );
}

// The atlas and both previews use the same ground plan. Cache one crop,
// without the company's orders or the player's mutable fortifications.
let lastMap: { key: string; canvas: HTMLCanvasElement } | undefined;
export function paintFormationMaps(host: HTMLElement, map: number) {
  const svg = host.querySelector<SVGSVGElement>('.post-map svg');
  if (!svg) return;
  const { x: left, y: front, width, height } = svg.viewBox.baseVal;
  const key = map + '/' + [left, front, width, height].join('/');
  if (key !== lastMap?.key) {
    const canvas = document.createElement('canvas');
    const w = (canvas.width = 960),
      scale = w / width,
      h = (canvas.height = Math.ceil(height * scale));
    const ctx = canvas.getContext('2d')!;
    ctx.fillStyle = '#f0d9ac';
    ctx.fillRect(0, 0, w, h);
    const toGround = (x: number, y: number) => ({ x: left + x / scale, z: front + y / scale });
    const toPaper = ({ x, z }: Point) => ({ x: (x - left) * scale, y: (z - front) * scale });
    engraveRelief(
      ctx,
      { map, bounds: arena(map), land: country(map) },
      { x0: 0, y0: 0, w, h, width: w, height: h, scale, turn: false, toGround, toPaper },
    );
    lastMap = { key, canvas };
  }
  const image = lastMap.canvas;
  host.querySelectorAll<HTMLCanvasElement>('.post-map canvas').forEach((canvas) => {
    canvas.width = image.width;
    canvas.height = image.height;
    canvas.getContext('2d')!.drawImage(image, 0, 0);
  });
}
