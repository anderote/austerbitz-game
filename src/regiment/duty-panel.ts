import { icon } from './insignia';
import { el, safe, type Session } from './state';
import { ranks } from './world';
import './duty-panel.css';

export function kitButton(g: Session) {
  if (!g.b.orders) return '';
  const bar = (id: string, name: string, tip: string) =>
    '<div data-tip="' +
    tip +
    '"><b>' +
    name +
    '</b><span><i id="gauge-' +
    id +
    '"></i></span><strong id="val-' +
    id +
    '"></strong></div>';
  return (
    '<button class="kit-switch" data-action="duty" id="kit-switch">' +
    icon('wagon') +
    '<small id="kit-state"></small></button>' +
    (!g.showDuty
      ? ''
      : '<aside id="kit-readout" aria-label="Field service"><header><b>' +
        ranks[g.id] +
        ' · ' +
        safe(g.c.companies[g.id].name) +
        '</b><span id="kit-label"></span><button aria-label="Close field service" data-action="duty">' +
        icon('close') +
        '</button></header>' +
        bar(
          'ammo',
          'Ammunition',
          !g.b.hasCamp
            ? 'No supply wagons. Recover dropped chests on the field.'
            : 'At half stock a team sets out from the wagon park. Pass near a lost chest to recover it.',
        ) +
        bar(
          'energy',
          'Stamina',
          'Moving and fighting tire a company. Halt outside combat or rest at the medical tent.',
        ) +
        bar(
          'cohesion',
          'Cohesion',
          'A captain, music and colours help the ranks reform. Flank and rear attacks cause extra shock.',
        ) +
        '<p id="kit-field"></p><div class="kit-orders">' +
        '<button data-action="kit-cart" data-tip="Give this company priority for the next ammunition wagon.">Priority</button>' +
        '<button data-action="kit-reserve" data-tip="A rested reserve takes the place of an exhausted company of the same arm within 65 m. A new march order cancels reserve duty.">Reserve</button>' +
        '<button data-action="kit-salvage" data-tip="Cycle through fallen colours, then supplies. Keep troops in a flag’s ring for 4 seconds, even on the march. Pass a crate to collect it.">Salvage</button></div></aside>')
  );
}

const label = (node: HTMLElement, value: string) => {
  if (node.textContent !== value) node.textContent = value;
};
export function dutyPanel(g: Session) {
  const toggle = el('kit-switch');
  if (!toggle) return;
  const { b, squad: s } = g,
    k = s.kit,
    f = b.duty;
  const w = f?.travelling(s.id);
  const pct = Math.ceil(k.fraction * 100);
  const title = k.reserve
    ? 'Reserve'
    : !k.ammo && k.max
      ? 'Empty'
      : k.rear > 0 || k.flank > 0
        ? k.state
        : w
          ? 'Inbound'
          : k.fatigue >= 78 || k.cohesion < 32
            ? k.state
            : k.max
              ? pct + '%'
              : k.state;
  label(el('kit-state'), title);
  if (g.showDuty) delete toggle.dataset.tip;
  else
    toggle.dataset.tip =
      'Field service • Shift + Comma · ' +
      (k.max ? k.ammo + ' / ' + k.max + ' rounds · ' : '') +
      Math.round(100 - k.fatigue) +
      '% stamina · ' +
      Math.round(k.cohesion) +
      '% cohesion · ' +
      k.state;
  toggle.classList.toggle('active', g.showDuty);
  toggle.classList.toggle('low', pct <= 20 || k.fatigue >= 78 || k.rear > 0 || k.flank > 0);
  const panel = el('kit-readout');
  if (!panel) return;
  const show = (id: string, n: number, info: string) => {
    const line = el('gauge-' + id);
    line.style.width = Math.ceil(n) + '%';
    line.className = n < 23 ? 'bad' : n < 48 ? 'fair' : '';
    label(el('val-' + id), info);
  };
  show('ammo', pct, k.max ? k.ammo + ' / ' + k.max : 'Mounted');
  show('cohesion', k.cohesion, Math.round(k.cohesion) + '%');
  show('energy', 100 - k.fatigue, Math.round(100 - k.fatigue) + '%');
  label(el('kit-label'), s.routing ? 'Routing' : k.state);
  const report = f
    ? (!b.hasCamp
        ? 'Fixed force · No wagons'
        : f.ready
          ? f.loads + ' loads · ' + f.carts.length + '/' + f.teams + ' out'
          : 'Wagons lost') +
      (w
        ? ' · ' + Math.round(w.health) + '% cart HP'
        : k.smoke > 0.18
          ? ' · ' + Math.round(k.smoke * 100) + '% smoke'
          : k.mud > 0.25
            ? ' · ' + Math.round(k.mud * 100) + '% mud'
            : ' · ' + b.weather.label)
    : 'Reserves automatically relieve tired units within 65 m.';
  label(el('kit-field'), report + (f ? ' · ' + f.prizes.size + ' flags · +' + f.supplies + ' supplies' : ''));
  const action = (name: string, value: string, off: boolean, on = false) => {
    const item = panel.querySelector<HTMLButtonElement>('[data-action="kit-' + name + '"]')!;
    item.disabled = off;
    item.classList.toggle('active', on);
    label(item, value);
  };
  action(
    'cart',
    w ? 'Find wagon' : k.priority ? 'Priority ✓' : 'Priority',
    !w && (!f?.ready || !f?.loads || !k.max || k.fraction >= 0.96 || !s.men.length),
    !!w || k.priority,
  );
  action(
    'reserve',
    k.reserve ? 'Reserve ✓' : 'Reserve',
    !!(s.routing || s.order.station || s.refit || s.queue.length || !s.men.length),
    k.reserve,
  );
  action('salvage', 'Salvage ' + (f?.drops.length ?? 0), !f?.drops.length);
}
