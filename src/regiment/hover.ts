import { attributes, progress, points, stats, limitFor } from './growth';
import { el, Session, safe } from './state';
import { mounted, battery } from './units';
import { clamp } from './world';
import './hover.css';

// Only the bottom cards expose quick allocation. Allow the pointer to cross
// the gap to the buttons without chasing soldiers or obstructing field orders.
export function hoverSkills(g: Session, clearTip: () => void) {
  const pop = el('quick-skills');
  let source: Element | null = null;
  let pending = -1,
    since = 0,
    last = 0,
    stamp = '';
  function hide() {
    g.quick = -1;
    pop.hidden = true;
    stamp = '';
    pending = -1;
  }
  function reset() {
    hide();
    source = null;
  }
  document.addEventListener(
    'pointermove',
    (e) => {
      if (e.pointerType === 'touch' || e.buttons) {
        reset();
        return;
      }
      source = e.target as Element;
    },
    { passive: true },
  );
  document.addEventListener(
    'pointerdown',
    (e) => {
      if (e.button !== 0 || !pop.contains(e.target as Node)) reset();
    },
    true,
  );
  document.addEventListener('keydown', reset);
  window.addEventListener('blur', reset);
  window.addEventListener('resize', reset);
  document.documentElement.addEventListener('pointerleave', reset);
  pop.addEventListener('pointerenter', clearTip);
  pop.addEventListener('contextmenu', (e) => e.preventDefault());
  return () => {
    if (
      g.training >= 0 ||
      !source ||
      g.panel ||
      g.tool ||
      g.camp ||
      g.watch ||
      g.cinematic ||
      g.showSupport ||
      g.placing ||
      g.marquee ||
      g.b.state === 'over'
    ) {
      hide();
      return;
    }
    const now = performance.now();
    const token = source.closest<HTMLElement>('#cards .unit[data-action]');
    const sticky = !pop.hidden && (pop.contains(source) || pop.matches(':hover'));
    const i = sticky ? g.quick : token?.isConnected ? Number(token.dataset.action!.split(':')[1]) : -1;
    if (i !== pending) {
      pending = i;
      since = now;
    }
    const s = g.b.squads[i],
      co = g.c.companies[i];
    const p = co && s ? progress(co, s.merit) : undefined;
    if (!p || !co || !s || !(p.stats + p.perks)) {
      if (now - last > 270 || sticky) hide();
      return;
    }
    if (!sticky && now - since < 260) return;
    last = now;
    const cache = [i, p.stats, p.perks].join('-');
    if (cache === stamp && !pop.hidden) return;
    const relocate = g.quick !== i || pop.hidden;
    stamp = cache;
    g.quick = i;
    clearTip();
    const rider = mounted(co.arm);
    const rows = p.stats
      ? attributes
          .filter((k) => k !== 'rank' || (!rider && !battery(co.arm)))
          .map((k) => {
            const n = points(co, k),
              d = stats[k];
            const label =
              rider && k === 'accuracy' ? 'Charge' : rider && k === 'tempo' ? 'Attack rate' : d.name;
            return `<button data-action="quick:${i}-${k}" aria-label="${safe(co.name)} · ${label}, ${n} of ${limitFor(co)}. ${p.stats} points available." ${n >= limitFor(co) ? 'disabled' : ''}>
        <b>${n >= limitFor(co) ? '✓' : '+'}</b>${label} <small>${n}/${limitFor(co)}</small></button>`;
          })
          .join('')
      : '';
    pop.innerHTML =
      rows +
      (p.perks
        ? `<button data-action="sheet:${i}" aria-label="Choose a perk for ${safe(co.name)}"><b>+</b>Perk <small>×${p.perks}</small></button>`
        : '');
    pop.hidden = false;
    if (relocate && token) {
      const rect = token.getBoundingClientRect(),
        w = pop.offsetWidth,
        h = pop.offsetHeight;
      const left = rect.left + (rect.width - w) * 0.5;
      const top = rect.top > h + 12 ? rect.top - h - 4 : rect.bottom + 4;
      pop.style.left = clamp(left, 6, innerWidth - w - 6) + 'px';
      pop.style.top = clamp(top, 6, innerHeight - h - 6) + 'px';
    }
  };
}
