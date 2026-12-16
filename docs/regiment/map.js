function atlasDot(p, [x, y]) {
  p.beginPath();
  p.arc(x, y, 3, 0, 2 * Math.PI);
  p.fillStyle = '#703122';
  p.fill();
  p.strokeStyle = '#f6e2b6';
  p.lineWidth = 0.8;
  p.stroke();
}
const byKey = (k) => chapters.find((c) => c.key === k);
const fieldAt = (c, i) => '#' + c.key + '/' + (c.fields[i] === paris ? 'paris' : i + 1);
function showWorld() {
  const el = document.querySelector('.world');
  if (!el) return;
  const { p, project, w, h } = chart(el.querySelector('canvas'), [-14, 27, 45, 60], true);
  const visible =
    fieldPlans.volumes(chapters).find((act) => act.key === el.dataset.era)?.campaigns ?? chapters;
  for (const c of visible) {
    marchTracks(p, project, c, 0, 0, true);
    for (const f of c.fields) atlasDot(p, project(f.x, f.y));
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
  const { p, project, w, h, annotate } = chart(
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
    marchTracks(p, project, c, 0, fields[i].id + 1);
    for (const [m, a] of pts.entries()) {
      const orig = original[m];
      p.beginPath();
      p.moveTo(...a);
      p.lineTo(...orig);
      p.strokeStyle = '#493925';
      p.lineWidth = 1;
      p.stroke();
      atlasDot(p, orig);
    }
    hits = signChapter(p, w, h, fields, pts, i, annotate);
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
