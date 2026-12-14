const byKey = (k) => chapters.find((c) => c.key === k);
const fieldAt = (c, i) => '#' + c.key + '/' + (c.fields[i] === paris ? 'paris' : i + 1);
function showWorld() {
  const el = document.querySelector('.world');
  if (!el) return;
  const { p, project, w, h } = chart(el.querySelector('canvas'), [-14, 27, 45, 60], true);
  const visible =
    fieldPlans.volumes(chapters).find((act) => act.key === el.dataset.era)?.campaigns ?? chapters;
  for (const c of visible) {
    const path = c.fields.map((f) => project(f.x, f.y));
    pen(p, path, '#fff1c888', 4);
    p.setLineDash([4, 4]);
    pen(p, path, '#8f4229', 1.5);
    p.setLineDash([]);
    for (const pt of path) oval(p, ...pt, 2.7, 2.7, '#703122', '#f6e2b6', 0.65);
  }
  const title = fieldPlans.paperTitleBox(el.querySelector('canvas'), el.querySelector('.cartouche'));
  el.querySelector('.landings').innerHTML = fieldPlans
    .countryPins(p, project, w, h, visible, title)
    .map(
      ({ ch, style, face, caption }) =>
        `<a class="country-pin pin" data-campaign="${ch.index + 1}" href="${fieldAt(ch, 0)}" title="${caption}" aria-label="${caption}" style="${style}">${face}</a>`,
    )
    .join('');
}
function chapterMap(c, i) {
  const el = document.querySelector('.region');
  if (!el) return;
  const fields = c.fields,
    xs = fields.map((f) => f.x),
    ys = fields.map((f) => f.y);
  const midX = (Math.min(...xs) + Math.max(...xs)) * 0.5,
    midY = (Math.min(...ys) + Math.max(...ys)) * 0.5;
  const r = Math.max(1.18, (Math.max(...xs) - Math.min(...xs)) * 0.68),
    d = Math.max(0.74, (Math.max(...ys) - Math.min(...ys)) * 0.68);
  const { p, project, w, h } = chart(
    el.querySelector('canvas'),
    [midX - r, midY - d, midX + r, midY + d],
    false,
  );
  let pts, hits;
  if (c.key === 'belgium') {
    ({ pts, hits } = fieldPlans.hundredDays(
      el.querySelector('canvas'),
      fields,
      i,
      fields[i] === paris ? 'empire' : i === 6 ? 'loire' : 'open',
    ));
  } else {
    const original = fields.map((f) => project(f.x, f.y));
    pts = chapterPosts(original, w, h);
    for (const [m, a] of pts.entries()) {
      const orig = original[m];
      line(p, ...a, ...orig, '#493925', 1);
      oval(p, ...orig, 3, 3, navy);
    }
    pen(p, pts, '#fff1c888', 5);
    p.setLineDash([4, 4]);
    pen(p, pts, '#8f4229', 2.5);
    p.setLineDash([]);
    hits = signChapter(p, w, h, fields, pts, i);
  }
  el.querySelector('.landings').innerHTML = pts
    .map(
      ([x, y], m) =>
        '<a href="' +
        fieldAt(c, m) +
        '" style="left:' +
        (100 * x) / w +
        '%;top:' +
        (100 * y) / h +
        '%" aria-label="' +
        fields[m].name +
        '" title="' +
        fields[m].name +
        '" class="dot ' +
        (i === m ? 'active' : '') +
        '">' +
        (m + 1) +
        hits[m] +
        '</a>',
    )
    .join('');
}
