import { el } from './state';
import { icon, eagle } from './insignia';
import { compileField, checkBook, lineUp, footprint } from './workshop-field';
import { act, arrange, initialCursor, nearBrush, nearest, place, update } from './workshop-edit';
import { mapSheet, sheetPoint } from './workshop-map';
import {
  designKey,
  manualKey,
  proofKey,
  trialFieldKey,
  leaveEditor,
  maxDesignBytes,
  readAlbum,
  readSheet,
  signature,
  stampNames,
  totalStrength,
  validAlbum,
  waveSize,
  workshopExample,
  writeSheet,
  type Album,
} from './workshop-data';
import { tabs, toolButton as pick, toolPane, type Cursor } from './workshop-tools';
import { clamp, ranks } from './world';
import './workshop.css';

// A blur can commit an edit between pointerdown and click, or as Tab
// moves focus. Keep the existing controls alive through those updates.
function patchPane(host: HTMLElement, html: string) {
  if (!host.childNodes.length) {
    host.innerHTML = html;
    return;
  }
  const tree = document.createElement('template');
  tree.innerHTML = html;
  function sync(current: Node, next: Node) {
    if (current.isEqualNode(next)) return;
    if (current.nodeName !== next.nodeName || current.nodeType === Node.TEXT_NODE) {
      current.parentNode!.replaceChild(next, current);
      return;
    }
    if (current instanceof HTMLElement && next instanceof HTMLElement) {
      for (const n of current.getAttributeNames()) if (!next.hasAttribute(n)) current.removeAttribute(n);
      for (const n of next.getAttributeNames())
        if (current.getAttribute(n) !== next.getAttribute(n)) current.setAttribute(n, next.getAttribute(n)!);
      if (
        (current instanceof HTMLInputElement || current instanceof HTMLTextAreaElement) &&
        (next instanceof HTMLInputElement || next instanceof HTMLTextAreaElement)
      ) {
        if (current.value !== next.value) current.value = next.value;
      }
    }
    const nodes = Array.from(next.childNodes);
    nodes.forEach((child, i) => {
      const here = current.childNodes[i];
      if (here) sync(here, child);
      else current.appendChild(child);
    });
    while (current.childNodes.length > nodes.length) current.removeChild(current.lastChild!);
    if (current instanceof HTMLSelectElement && next instanceof HTMLSelectElement) {
      const index = Array.from(current.options).findIndex((o) => o.hasAttribute('selected'));
      if (index >= 0 && current.selectedIndex !== index) current.selectedIndex = index;
    }
  }
  const tmp = document.createElement('div');
  tmp.append(tree.content);
  const newCount = tmp.childNodes.length;
  Array.from(tmp.childNodes).forEach((v, i) => {
    if (host.childNodes[i]) sync(host.childNodes[i], v);
    else host.append(v);
  });
  while (host.childNodes.length > newCount) host.removeChild(host.lastChild!);
}
const selectKey = 'austerblitz.regiment.1.atelier.page';
const scrollKeep = (c: HTMLElement, act: () => void) => {
  const n = c.scrollTop;
  act();
  c.scrollTop = n;
};
const headerButtons = () =>
  pick('undo', '', 'reset', '', 'Undo · Ctrl or ⌘ Z') +
  pick('redo', '', 'right', '', 'Redo · Shift Ctrl or ⌘ Z') +
  pick('load', 'Import', 'book', '', 'Open a campaign design') +
  pick('save', 'Export', 'save', '', 'Export an editable design to JSON') +
  pick('exit', '', 'close', '', 'Back to the campaign');
type Snapshot = { a: Album; t: Cursor };
const clone = (a: Album, t: Cursor) => structuredClone({ a, t });
const same = (x: Album, y: Album) => JSON.stringify(x) === JSON.stringify(y);
export function openWorkshop() {
  const root = document.createElement('main');
  root.id = 'workshop';
  root.className = 'atelier';
  el('hud').hidden = true;
  el('world').hidden = true;
  document.body.append(root);
  root.innerHTML = `<header><span class="atelier-eagle">${eagle}</span><h1>Campaign editor</h1><small id="workshop-name"></small>${headerButtons()}</header>
 <nav class="sheets"><div id="workshop-pages"></div>${pick('new-field', 'Field', 'plus', '', 'Add a battlefield after this one')}</nav>
 <div class="workshop-layout"><section class="workshop-chart">
 <div class="workshop-heading"><h2 id="workshop-title"></h2><span id="workshop-scale"></span></div>
 <div class="workshop-canvas"><canvas class="survey" role="img" aria-label="Editable battlefield plan"></canvas><i id="brush-cursor" hidden></i></div>
 <div class="workshop-legend"><span id="workshop-tip"></span><span id="workshop-pos"></span></div>
 </section><aside><nav id="workshop-tabs" class="workshop-tabs"></nav><div id="workshop-tools"></div></aside></div>
 <footer><span id="draft-status" role="status"></span><span id="draft-strength"></span>${pick('resume', 'Resume', 'play', '', 'Return to the active custom campaign')}${pick('test', 'Test field', 'eye', '', 'Try this field in 3D with the starting army')}${pick('play', 'Play campaign', 'flag', 'gold')}</footer>
 <input type="file" id="workshop-load" accept=".json,application/json" hidden>`;
  const find = (cmd: string) => root.querySelector<HTMLButtonElement>('[data-cmd="' + cmd + '"]')!;
  const canvas = root.querySelector<HTMLCanvasElement>('.survey')!;
  const brush = el('brush-cursor');
  const upload = el('workshop-load') as HTMLInputElement;
  const tools = el('workshop-tools'),
    names = el('workshop-pages'),
    status = el('draft-status');
  let a = readSheet(designKey) ?? workshopExample();
  const active = readSheet(manualKey);
  let t = initialCursor();
  try {
    const saved = JSON.parse(sessionStorage.getItem(selectKey) || 'null');
    if (
      saved?.id === signature(a) &&
      Number.isInteger(saved.page) &&
      saved.page >= 0 &&
      saved.page < a.fields.length
    )
      t.index = saved.page;
  } catch {
    /* A draft can also be exported without storage. */
  }
  const remember = () => {
    try {
      sessionStorage.setItem(selectKey, JSON.stringify({ page: t.index, id: signature(a) }));
    } catch {
      /* optional */
    }
  };
  const history: Snapshot[] = [],
    future: Snapshot[] = [];
  let drawing: { before: Snapshot; grab: number; erase: boolean; pointer: number } | undefined;
  let notice = 0,
    frame = 0;
  const current = () => a.fields[t.index];
  const persist = () => {
    const ok = writeSheet(designKey, a);
    status.textContent = ok ? 'Draft saved locally' : 'Storage full · Export your design';
    status.classList.toggle('studio-error', !ok);
    remember();
  };
  function say(msg: string) {
    clearTimeout(notice);
    status.textContent = msg;
    notice = window.setTimeout(persist, 3800);
  }
  const blit = () => {
    cancelAnimationFrame(frame);
    compileField(a, t.index);
    mapSheet(canvas, a, t.index, {
      wave: t.tab === 'waves' ? t.wave : 0,
      company: t.tab === 'army' ? t.unit : undefined,
      objective: t.tab === 'orders' && !t.flag ? t.order : undefined,
    });
  };
  function draw(preserve = true, patch = false) {
    brush.hidden = true;
    arrange(a, t);
    const f = current();
    const key = (document.activeElement as HTMLElement)?.dataset.set;
    el('workshop-title').textContent = f.name;
    el('workshop-name').textContent = a.name;
    el('workshop-scale').textContent = f.w + ' × ' + f.h + ' m · ' + f.weather;
    const prev = names.scrollLeft;
    const labels = a.fields
      .map((p, i) => pick('field:' + i, i + 1 + ' · ' + p.name, '', i === t.index ? 'selected' : ''))
      .join('');
    if (names.innerHTML !== labels) patchPane(names, labels);
    names.scrollLeft = prev;
    names.querySelector('.selected')?.scrollIntoView({ block: 'nearest', inline: 'nearest' });
    find('new-field').disabled = a.fields.length >= 24;
    find('undo').disabled = !history.length;
    find('redo').disabled = !future.length;
    find('resume').hidden = !active || signature(active) === signature(a);
    find('play').querySelector('span')!.textContent =
      active && signature(active) === signature(a) ? 'Continue campaign' : 'Play campaign';
    if (!patch)
      el('workshop-tabs').innerHTML = Object.entries(tabs)
        .map(([k, v]) =>
          pick(
            'tab:' + k,
            v,
            { ground: 'home', army: 'shako', orders: 'horn', waves: 'skull', book: 'book' }[k]!,
            k === t.tab ? 'selected' : '',
          ),
        )
        .join('');
    if (!preserve) tools.scrollTop = 0;
    scrollKeep(tools, () => {
      if (patch) patchPane(tools, toolPane(a, t));
      else tools.innerHTML = toolPane(a, t);
    });
    if (key) tools.querySelector<HTMLElement>('[data-set="' + key + '"]')?.focus({ preventScroll: true });
    el('draft-strength').innerHTML =
      '<span>' +
      icon('people') +
      totalStrength(a).toLocaleString() +
      ' French</span><span>' +
      icon('skull') +
      waveSize(f).toLocaleString() +
      ' attackers</span>';
    el('workshop-tip').textContent =
      t.tab === 'ground'
        ? t.brush === 'move'
          ? 'Drag a feature to move it'
          : t.brush === 'erase'
            ? 'Drag to erase scenery'
            : stampNames[t.brush] + ' · Click or drag to place · Right-click to erase'
        : t.tab === 'army'
          ? ranks[t.unit] + ' · Drag a company or click the blue deployment zone'
          : t.tab === 'orders'
            ? t.flag
              ? 'Choose a location for the gold flag'
              : 'Choose the location of order ' + (t.order + 1)
            : t.tab === 'waves'
              ? 'Click west, centre or east to set the approach'
              : 'Select a field above to edit it or change its place in the march';
    canvas.dataset.tool = t.tab;
    canvas.style.aspectRatio = f.w + ' / ' + f.h;
    remember();
    blit();
  }
  const undo = (back = true) => {
    const list = back ? history : future,
      s = list.pop();
    if (!s) return;
    (back ? future : history).push(clone(a, t));
    a = s.a;
    t = s.t;
    persist();
    draw(false);
  };
  const commit = (before: Snapshot, keep = true, patch = false) => {
    let message = '';
    if (validAlbum(a) && !same(a, before.a)) {
      const f = current(),
        old = before.a.fields[t.index];
      // Snap only the affected pages and leave hand-edited coordinates elsewhere.
      const rosterChanged = JSON.stringify(a.units) !== JSON.stringify(before.a.units);
      const key = (p: typeof f) => JSON.stringify([p.w, p.forts, p.marks, p.positions]);
      if (rosterChanged || !old || key(f) !== key(old)) {
        let adjusted = 0;
        for (let i = 0; i < a.fields.length; i++)
          if (rosterChanged || i === t.index) {
            const moved = lineUp(a, i);
            if (moved < 0) {
              message = 'No room for the army on ' + a.fields[i].name;
              break;
            }
            adjusted += moved;
          }
        if (adjusted && !message)
          message = 'Moved ' + adjusted + ' formation' + (adjusted > 1 ? 's' : '') + ' to open ground';
      }
    }
    if (!validAlbum(a)) {
      a = before.a;
      t = before.t;
      draw(keep);
      say('Outside the allowed range · Change undone');
      return;
    }
    if (!same(a, before.a)) {
      history.push(before);
      if (history.length > 45) history.shift();
      future.length = 0;
      persist();
    }
    draw(keep, patch);
    if (message) say(message);
  };
  function leave(target: string) {
    remember();
    location.hash = target;
  }
  function launch(proof: boolean) {
    const copy = structuredClone(a);
    // A field's slot determines the shape of roads and rivers. Keep it on
    // its original sheet, even while testing a single engagement.
    try {
      const issue = checkBook(copy, proof ? t.index : undefined);
      if (issue) {
        t.index = issue.index;
        draw(false);
        say(issue.message);
        return;
      }
    } catch (err) {
      say(err instanceof Error ? err.message : 'Check troop spacing and the map settings.');
      return;
    }
    if (
      active &&
      !proof &&
      !same(a, active) &&
      !confirm(
        'Start ' +
          a.name +
          '? This replaces the active custom run of ' +
          active.name +
          '. Your historical campaigns are separate.',
      )
    )
      return;
    if (proof)
      try {
        sessionStorage.setItem(trialFieldKey, String(t.index));
      } catch {
        say('Enable session storage to try a field.');
        return;
      }
    if (!writeSheet(proof ? proofKey : manualKey, copy)) {
      say('Browser storage is unavailable. Export your design to keep it.');
      return;
    }
    persist();
    leave(proof ? 'proof' : 'custom');
  }
  function save() {
    const link = document.createElement('a');
    link.download =
      (a.name
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, '-')
        .replace(/-$/, '') || 'campaign') + '.regiment.json';
    const url = URL.createObjectURL(new Blob([JSON.stringify(a, null, 2)], { type: 'application/json' }));
    link.href = url;
    link.click();
    window.setTimeout(() => URL.revokeObjectURL(url), 5000);
  }
  upload.onchange = async () => {
    const file = upload.files?.[0];
    if (!file) return;
    upload.value = '';
    try {
      const incoming = file.size <= maxDesignBytes ? readAlbum(await file.text()) : undefined;
      if (!incoming) {
        say('Not a valid Regiment design. The draft is unchanged.');
        return;
      }
      const before = clone(a, t);
      a = incoming;
      t = initialCursor();
      commit(before, false);
      say('Imported ' + a.name);
    } catch {
      say('Could not read this file.');
    }
  };
  tools.addEventListener('change', (e) => {
    const input = e.target as HTMLInputElement | HTMLSelectElement;
    const key = input.dataset.set;
    if (!key) return;
    const before = clone(a, t);
    const value =
      input instanceof HTMLInputElement && input.type === 'number'
        ? String(clamp(Number(input.value), Number(input.min), Number(input.max)))
        : input.value;
    update(a, t, key, value);
    commit(before, true, true);
    if (input.isConnected) {
      const refresh = document.createElement('template');
      refresh.innerHTML = toolPane(a, t);
      const canon = refresh.content.querySelector<HTMLInputElement>('[data-set="' + key + '"]');
      if (canon && input.value !== canon.value) input.value = canon.value;
    }
  });
  root.addEventListener('click', (e) => {
    const btn = (e.target as Element).closest<HTMLButtonElement>('button[data-cmd]');
    if (!btn || btn.disabled || drawing) return;
    const cmd = btn.dataset.cmd!,
      [op, arg] = cmd.split(':'),
      n = Number(arg);
    switch (op) {
      case 'load':
        upload.click();
        return;
      case 'save':
        save();
        return;
      case 'test':
        launch(true);
        return;
      case 'play':
        launch(false);
        return;
      case 'exit':
        leave(leaveEditor());
        return;
      case 'resume':
        leave('custom');
        return;
      case 'undo':
      case 'redo':
        undo(op === 'undo');
        return;
      case 'brush':
        t.brush = arg as Cursor['brush'];
        break;
      case 'size':
        t.size = n;
        break;
      case 'tab':
        t.tab = arg as Cursor['tab'];
        draw(false);
        return;
      case 'wave':
        t.wave = n;
        break;
      case 'unit':
        t.unit = n;
        break;
      case 'order':
        t.order = n;
        t.flag = false;
        break;
      case 'marker':
        t.flag = false;
        break;
      case 'outpost':
        t.flag = true;
        break;
      default: {
        const before = clone(a, t);
        act(a, t, cmd);
        commit(before, op !== 'template');
        return;
      }
    }
    draw();
  });
  const xy = (e: PointerEvent) => {
    const r = canvas.getBoundingClientRect();
    return sheetPoint((e.clientX - r.left) / r.width, (e.clientY - r.top) / r.height, current());
  };
  function drag(e: PointerEvent) {
    if (!drawing || drawing.pointer !== e.pointerId) return;
    place(a, t, xy(e), drawing.grab, drawing.erase);
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(blit);
  }
  canvas.oncontextmenu = (e) => e.preventDefault();
  canvas.onpointerdown = (e) => {
    if (drawing || e.button === 1 || t.tab === 'book') return;
    const p = xy(e),
      f = current(),
      before = clone(a, t);
    if (t.tab === 'waves') {
      f.waves[t.wave].side = p.x < -f.w / 6 ? 0 : p.x > f.w / 6 ? 2 : 1;
      commit(before);
      return;
    }
    const erase = e.button === 2;
    let grab = -1;
    if (t.tab === 'ground' && (e.shiftKey || t.brush === 'move') && !erase) {
      grab = nearBrush(f.marks, p);
      if (grab < 0) return;
    }
    if (t.tab === 'army') {
      const hit = nearest(f.positions, p, 7);
      if (hit >= 0) t.unit = hit;
    }
    if (t.tab === 'orders' && !t.flag) {
      const hit = nearest(f.orders, p, 4);
      if (hit >= 0) t.order = hit;
    }
    drawing = { before, erase, pointer: e.pointerId, grab };
    canvas.setPointerCapture(e.pointerId);
    drag(e);
  };
  canvas.onpointermove = (e) => {
    const p = xy(e);
    const f = current();
    el('workshop-pos').textContent =
      Math.abs(p.x) + (p.x < 0 ? ' W' : ' E') + ' · ' + Math.abs(p.z) + (p.z < 0 ? ' N' : ' S');
    if (t.tab === 'ground' && t.brush !== 'move' && t.brush !== 'erase' && !drawing) {
      const { w, d } = footprint({ ...p, kind: t.brush, size: t.size });
      brush.hidden = false;
      const valid = p.z <= -5 && p.z >= 52 - f.h + 7 && Math.abs(p.x) <= f.w / 2 - 6;
      const scale = canvas.clientWidth / f.w;
      brush.className =
        (valid ? '' : 'blocked ') + (['grove', 'lake', 'hill'].includes(t.brush) ? 'oval' : '');
      Object.assign(brush.style, {
        width: 2 * w * scale + 'px',
        height: 2 * d * scale + 'px',
        left: canvas.offsetLeft + canvas.clientWidth / 2 + p.x * scale + 'px',
        top: canvas.offsetTop + (p.z - 52 + f.h) * scale + 'px',
      });
    } else brush.hidden = true;
    drag(e);
  };
  canvas.onpointerleave = () => {
    brush.hidden = true;
    el('workshop-pos').textContent = '';
  };
  canvas.onpointerup =
    canvas.onpointercancel =
    canvas.onlostpointercapture =
      (e) => {
        if (!drawing || e.pointerId !== drawing.pointer) return;
        const { before } = drawing;
        drawing = undefined;
        commit(before);
      };
  document.addEventListener('keydown', (e) => {
    if ((e.target as HTMLElement).matches('input,textarea,select') || drawing) return;
    if (e.key === 'Escape') {
      find('exit').click();
      return;
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'z') {
      e.preventDefault();
      undo(!e.shiftKey);
    }
    if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 's') {
      e.preventDefault();
      save();
    }
  });
  window.addEventListener('hashchange', () => location.reload());
  persist();
  draw(false);
  document.fonts.ready.then(blit);
  el('boot').remove();
}
