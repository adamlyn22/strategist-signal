const D = JSON.parse(document.getElementById('data').textContent);
const $ = (s, el = document) => el.querySelector(s), $$ = (s, el = document) => [...el.querySelectorAll(s)];
const NS = 'http://www.w3.org/2000/svg';
const svg = (tag, at = {}, text) => { const n = document.createElementNS(NS, tag); for (const k in at) n.setAttribute(k, at[k]); if (text != null) n.textContent = text; return n; };
const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
const nice = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
const month = by => by.length > 4 ? new Date(by + '-15T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' }) : by;
document.body.classList.add('live');
const stack = (box, n, make) => box.replaceChildren(...Array.from({ length: n }, (_, i) => { const d = document.createElement('div'); d.append(...make(i)); return d; }));
const only = (box, i) => [...box.children].forEach((d, j) => d.style.visibility = j === i ? 'visible' : 'hidden');
const el = (tag, text) => { const n = document.createElement(tag); n.textContent = text; return n; };

/* ---------- 1. the beam: votes hang by name, the public number hangs as a smooth draggable weight ---------- */
const beam = $('#beam'), top1 = $('#top'), say = $('#say'), card = $('#card');
let topic = D.order.includes(location.hash.slice(1)) ? location.hash.slice(1) : D.feature, B = null, raf = 0;
const SHAPES = [
  (w, h) => `M0 0H${w - 13}L${w} ${h / 2}L${w - 13} ${h}H0L13 ${h / 2}Z`, (w, h) => `M13 0H${w}L${w - 13} ${h}H0Z`, (w, h) => `M${h / 2} 0H${w - h / 2}A${h / 2} ${h / 2} 0 0 1 ${w - h / 2} ${h}H${h / 2}A${h / 2} ${h / 2} 0 0 1 ${h / 2} 0Z`,
  (w, h) => `M13 0H${w - 13}L${w} ${h / 2}L${w - 13} ${h}H13L0 ${h / 2}Z`, (w, h) => `M0 0H${w}L${w - 13} ${h}H13Z`, (w, h) => `M0 0H${w}L${w - 13} ${h / 2}L${w} ${h}H0L13 ${h / 2}Z`];
const pen = document.createElement('canvas').getContext('2d');
const wide = (t, px, wt = 600) => { pen.font = `${wt} ${px}px "Familjen Grotesk",system-ui,sans-serif`; return pen.measureText(t).width; };

function hang(animate) {
  cancelAnimationFrame(raf); raf = 0; beam.replaceChildren();
  const T = D.topics[topic], W = top1.clientWidth, H = top1.clientHeight, small = W < 721;
  let L = Math.min(W * (small ? .24 : .345), 560), cx = W / 2, py = small ? 84 : Math.max(64, Math.min(104, H * .13)), fs = small ? 14 : Math.min(20, W / 70), ph = fs * 1.85, gap = 6, head = small ? 38 : 44;
  const side = s => T.votes.filter(v => v.s === s), n = { '-1': side(-1), 1: side(1) }, w = T.w.side;
  const floor = say.offsetTop - 16, drop = Math.sin(.2) * L;
  const roomFor = s => (s > 0 && W > 1000 ? H - 30 : floor) - py - drop - head - (small ? 12 : 14) - n[s].length * (ph + gap);
  let r = Math.min(small ? 58 : 118, w ? roomFor(w) / 2 : (floor - py - 60) / 2.6);
  if (w && r < 36 && n[w].length) {
    fs = Math.max(12, fs * .84); ph = fs * 1.72; gap = 4; head = 34;
    r = Math.min(small ? 58 : 118, roomFor(w) / 2);
  }
  r = Math.max(r, 26);
  const g = {};
  beam.append(svg('path', { class: 'wire', d: `M${cx} -10V${py}`, 'stroke-width': small ? 2.5 : 4 }));
  if (!w) beam.append(g[0] = svg('g'));
  beam.append(g.b = svg('g')); g.b.append(svg('path', { class: 'wire', d: `M${-L} 12Q0 -16 ${L} 12`, 'stroke-width': small ? 5 : 9 }));
  const parts = [];
  for (const s of [-1, 1]) {
    const G = g[s] = svg('g'); beam.append(G);
    const len = head + n[s].length * (ph + gap);
    G.append(svg('path', { class: 'wire', d: `M0 0V${n[s].length ? len - gap - 4 : head - 14}`, 'stroke-width': small ? 1.5 : 2 }));
    const at = s < 0 ? -12 : 12, an = s < 0 ? 'end' : 'start', press = T.press[s > 0 ? 0 : 1];
    G.append(svg('text', { class: 'side', x: at, y: small ? 20 : 24, 'font-size': small ? 13.5 : 22, 'text-anchor': an }, D.sides[topic][s > 0 ? 0 : 1]));
    if (press) G.append(svg('text', { class: 'press', x: at, y: small ? 35 : 42, 'font-size': small ? 12.5 : 14.5, 'text-anchor': an }, `press ${press}`));
    n[s].forEach((v, i) => {
      const pw = Math.max(wide(v.short, fs) + 42, ph * 2.5), P = svg('g', { class: `plate ${s > 0 ? 'up' : 'dn'}`, role: 'button', tabindex: 0, 'aria-label': `${v.n}: read the call` });
      P.append(svg('path', { d: SHAPES[(v.p.length * 3 + v.p.charCodeAt(1)) % SHAPES.length](pw, ph), transform: `translate(${-pw / 2} 0)` }), svg('text', { y: ph / 2 + fs * .34, 'font-size': fs }, v.short));
      const open = () => quote(v, P); P.onclick = open; P.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); open(); } };
      G.append(P); parts.push({ el: P, s, y: head + i * (ph + gap), h: H, v: 0, on: false });
    });
  }
  const bx = w || 0, by = w ? head + n[w].length * (ph + gap) + r + 4 : (small ? 70 : 76) + r, ball = svg('g', { class: 'ball', role: 'button', tabindex: 0, 'aria-label': T.w.full });
  const wire = svg('path', { class: 'wire', d: `M0 ${w ? (n[w].length ? by - r - 14 : 0) : 0}V${by - r}`, 'stroke-width': small ? 2 : 3 });
  let ns = r * .62; ns = Math.min(ns, r * 1.62 / (wide(T.w.big, 100, 700) / 100)); let ls = Math.min(r * .19, 17), words = T.w.what.split(' '), a = T.w.what, b2 = '';
  if (wide(a, ls, 400) > r * 1.45) { const m = Math.ceil(words.length / 2); a = words.slice(0, m).join(' '); b2 = words.slice(m).join(' '); ls = Math.min(ls, r * 1.55 / (Math.max(wide(a, 100, 400), wide(b2, 100, 400)) / 100)); }
  ball.append(svg('circle', { r }), svg('text', { class: 'n', y: ns * .2, 'font-size': ns }, T.w.big), svg('text', { y: ns * .2 + ls * 1.45, 'font-size': ls }, a), svg('text', { y: ns * .2 + ls * 2.65, 'font-size': ls }, b2));
  ball.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); number(T.w); } };
  g[bx].prepend(wire); g[bx].append(ball);
  B = { th: 0, v: 0, ph: { '-1': 0, 0: 0, 1: 0 }, pv: { '-1': 0, 0: 0, 1: 0 }, ball: { y: H, v: 0, on: false }, drag: null };
  const pull = () => {
    if (B.drag !== null) return B.drag;
    const c = s => parts.filter(p => p.s === s && p.on).length, d = c(1) - c(-1);
    return B.ball.on && w ? w * .185 + d * .006 : Math.max(-.17, Math.min(.17, d * .05));
  };
  const put = () => {
    g.b.setAttribute('transform', `translate(${cx} ${py}) rotate(${B.th * 57.296})`);
    for (const s of [-1, 1]) g[s].setAttribute('transform', `translate(${cx + s * L * Math.cos(B.th) - 12 * Math.sin(B.th)} ${py + s * L * Math.sin(B.th) + 12 * Math.cos(B.th)}) rotate(${B.ph[s] * 57.296})`);
    if (g[0]) g[0].setAttribute('transform', `translate(${cx} ${py}) rotate(${B.ph[0] * 57.296})`);
    for (const p of parts) p.el.setAttribute('transform', `translate(0 ${p.y - p.h})`);
    ball.setAttribute('transform', `translate(0 ${by - B.ball.y})`); wire.style.opacity = B.ball.on ? 1 : 0;
  };
  // single persistent animation loop while dragging or settling — never cancel it on pointermove
  const wake = () => {
    if (raf) return;
    let last = 0, still = 0;
    const tick = now => {
      if (!last) last = now;
      let left = Math.min((now - last) / 1000, .05); last = now;
      while (left > 0) {
        const dt = Math.min(left, .008); left -= dt;
        const k = B.drag !== null ? 160 : 34, damp = B.drag !== null ? 18 : 3.1;
        const acc = (pull() - B.th) * k - B.v * damp;
        B.v += acc * dt; B.th += B.v * dt;
        for (const s of [-1, 0, 1]) { B.pv[s] += (-B.ph[s] * 46 - B.pv[s] * 2.4 - acc * .1) * dt; B.ph[s] += B.pv[s] * dt; }
      }
      put();
      still = B.drag === null && Math.abs(B.v) < .0008 && Math.abs(B.pv[1]) < .001 ? still + 1 : 0;
      if (B.drag !== null || still < 20) raf = requestAnimationFrame(tick);
      else raf = 0;
      if (state.tour) point();
    };
    raf = requestAnimationFrame(tick);
  };
  ball.onpointerdown = e => {
    if (e.button) return; e.preventDefault(); ball.setPointerCapture(e.pointerId); ball.classList.add('grab');
    const topRect = top1.getBoundingClientRect(), sy = e.clientY, sx = e.clientX, th0 = B.th;
    let moved = false;
    const move = ev => {
      const dy = ev.clientY - sy, dx = ev.clientX - sx;
      if (Math.hypot(dx, dy) > 4) moved = true;
      const side = w || ((ev.clientX - topRect.left) >= cx ? 1 : -1);
      B.drag = Math.max(-.28, Math.min(.28, th0 + side * dy / Math.max(L * .85, 180) + dx / 900));
      if (moved) wake();
    };
    const up = ev => {
      ball.releasePointerCapture(ev.pointerId); ball.classList.remove('grab');
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      B.drag = null; if (!moved) number(T.w); else wake();
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  };

  if (!animate || calm) { parts.forEach(p => { p.h = 0; p.on = true; }); B.ball.y = 0; B.ball.on = true; B.th = pull(); put(); return; }
  const fall = (o, k, kick, dt) => { o.v += 3400 * dt; o[k] -= o.v * dt; if (o[k] <= 0) { o[k] = 0; if (!o.on) { o.on = true; kick(); } o.v = o.v > 260 ? -o.v * .16 : 0; } };
  let t0 = 0, last = 0, still = 0; const wait = .2 + parts.length * .12 + .65;
  parts.sort((a, b) => a.y - b.y || a.s - b.s).forEach((p, i) => p.at = .2 + i * .12);
  const step = now => {
    if (!t0) t0 = last = now; const t = (now - t0) / 1000; let left = Math.min((now - last) / 1000, .05); last = now;
    while (left > 0) { const dt = Math.min(left, .008); left -= dt;
      for (const p of parts) if (t > p.at && (p.h > 0 || p.v)) fall(p, 'h', () => { B.v += p.s * .32; }, dt);
      if (t > wait && (B.ball.y > 0 || B.ball.v)) fall(B.ball, 'y', () => { B.v += w * 2.1; if (!w) B.pv[0] += .5; }, dt);
      const acc = (pull() - B.th) * 34 - B.v * 3.1; B.v += acc * dt; B.th += B.v * dt;
      for (const s of [-1, 0, 1]) { B.pv[s] += (-B.ph[s] * 46 - B.pv[s] * 2.4 - acc * .1) * dt; B.ph[s] += B.pv[s] * dt; } }
    put(); still = B.drag === null && t > wait + 1 && Math.abs(B.v) < .0008 && Math.abs(B.pv[1]) < .001 ? still + 1 : 0;
    if (still < 20) raf = requestAnimationFrame(step); else raf = 0;
    if (state.tour) point();
  };
  put(); raf = requestAnimationFrame(step);
}
const mark = () => $$('#topics button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === topic));
function headline() { say.classList.remove('quote'); card.hidden = true; $$('.plate.on', beam).forEach(p => p.classList.remove('on')); $('#l1').textContent = D.topics[topic].crowd; $('#l2').textContent = D.topics[topic].w.line; }
function show(q, tag, url, src, el) {
  headline(); say.classList.add('quote'); card.hidden = false; card.replaceChildren(); if (el) el.classList.add('on');
  const p = document.createElement('p'); p.className = 'q'; p.textContent = q; const m = document.createElement('div'); m.className = 'meta';
  const a = document.createElement('a'); if (/^https?:\/\//.test(url)) a.href = url; a.textContent = src; const s = document.createElement('span'); const e = document.createElement('em'); e.textContent = tag; s.append(e, a);
  const b = document.createElement('button'); b.type = 'button'; b.textContent = 'Close'; b.onclick = headline; m.append(s, b); card.append(p, m);
}
const quote = (v, el) => show(`“${v.q}”`, v.how, v.u, `${v.n}, ${v.o}, ${nice(v.d)}`, el);
const number = w => show(w.full, 'Public number', w.url, w.url.includes('trepp') ? 'Trepp' : 'Federal Reserve data, FRED');
$$('#topics button').forEach(b => b.onclick = () => { topic = b.dataset.t; history.replaceState(null, '', '#' + topic); headline(); mark(); hang(true); if (state.tour) endTour(); if (tlTopic !== topic) setTlTopic(topic); });
addEventListener('keydown', e => { if (e.key === 'Escape') { headline(); if (state.tour) endTour(); } });
headline(); mark();

/* ---------- 2. the hole: a loan from five years ago, sized again at today's rate ---------- */
const LN = D.loan, rate = $('#rate'), hole = $('#hole'), tower = $('#tower'), FL = 22, usd = x => '$' + (x / 1e6).toFixed(2) + ' million';
let grow = 0, userRate = false;
const factor = r => { const m = r / 1200; return m / (1 - (1 + m) ** -360); };
const r0 = LN.then + LN.spread, k0 = factor(r0), pay = 1e7 * k0, owed = 1e7 * (1 + r0 / 1200) ** 60 - pay * ((1 + r0 / 1200) ** 60 - 1) / (r0 / 1200);
const carries = t => pay * (1 + grow / 100) / factor(t + LN.spread);
let floors = [];
function build() {
  tower.replaceChildren(); floors = []; const w = tower.clientWidth, h = tower.clientHeight, cols = w < 160 ? 4 : 7, fh = h / (FL + .5);
  for (let f = 0; f < FL; f++) {
    const in1 = f > FL * .82 ? w * .22 : f > FL * .5 ? w * .1 : 0, fw = w - in1 * 2, cw = fw / cols, y = h - (f + 1) * fh, F = svg('path', { class: 'f' }), G = svg('path', { class: 'g off' }); let a = '';
    for (let c = 0; c < cols; c++) a += `M${(in1 + c * cw + cw * .09).toFixed(1)} ${(y + fh * .14).toFixed(1)}h${(cw * .82).toFixed(1)}v${(fh * .72).toFixed(1)}h${(-cw * .82).toFixed(1)}z`;
    F.setAttribute('d', a); G.setAttribute('d', a); tower.append(F, G); floors.push([F, G]);
  }
}
function size() {
  const t = +rate.value, can = carries(t), gap = owed - can, lit = Math.max(0, Math.min(FL, Math.round(can / owed * FL)));
  floors.forEach(([F, G], i) => { F.classList.toggle('off', i >= lit); G.classList.toggle('off', i < lit); });
  hole.textContent = gap > 5e3 ? '$' + (gap / 1e6).toFixed(2) + 'M' : '$0'; hole.classList.toggle('ok', gap <= 5e3);
  $('#math').textContent = (gap > 5e3 ? 'short. ' : 'No hole. ') + `The owner still owes ${usd(owed)}. At ${(t + LN.spread).toFixed(2)}% the building supports ${usd(can)}.`;
  $('#rateout').textContent = t.toFixed(2) + '%';
  $('#carry').textContent = gap > 5e3 ? 'can’t carry' : 'can carry';
}
{ const pos = v => `calc(15px + (100% - 30px) * ${(v - 1) / 6})`, add = (label, v) => { const b = document.createElement('button'); b.type = 'button'; b.style.left = pos(v); b.innerText = label; b.onclick = () => { userRate = true; glide(+rate.value, v, 700); }; $('#marks').append(b); };
  add(LN.thenDate.slice(0, 4), LN.then); add('Today', LN.now); LN.marks.forEach(m => { if (Math.abs(m.v - LN.now) > .4) add(`${m.n.split(' ').pop()}\nfor ${m.by.slice(0, 4)}`, m.v); }); }
let gl = 0;
function glide(a, b, ms) { cancelAnimationFrame(gl); if (calm) { rate.value = b; return size(); } const s = performance.now(); const go = n => { const x = Math.min(1, (n - s) / ms), y = x < .5 ? 4 * x ** 3 : 1 - (-2 * x + 2) ** 3 / 2; rate.value = a + (b - a) * y; size(); if (x < 1) gl = requestAnimationFrame(go); }; gl = requestAnimationFrame(go); }
rate.oninput = () => { userRate = true; cancelAnimationFrame(gl); size(); };
$$('#income button').forEach(b => b.onclick = () => { grow = +b.dataset.g; $$('#income button').forEach(x => x.setAttribute('aria-pressed', x === b)); size(); });
rate.value = calm ? LN.now : LN.then; build(); size();

/* ---------- 3. CMBS delinquency balls: clickable + draggable with elastic ball-to-ball collisions ---------- */
const plumb = $('#plumb'), lateInfo = $('#late-info');
let activeLate = 0, plumbP = calm ? 1 : .02, plumbDrag = D.late.map(() => ({ dx: 0, dy: 0, vx: 0, vy: 0, held: false })), plumbRaf = 0, plumbGeo = [];
stack(lateInfo, D.late.length, i => {
  const x = D.late[i], diff = x.y ? x.v - x.y : null, a = el('a', 'Trepp CMBS report');
  if (/^https?:/.test(x.u)) a.href = x.u;
  return [el('b', `${x.n}: ${x.v.toFixed(2)}% delinquent` + (diff !== null ? ` (${diff >= 0 ? '+' : '\u2212'}${Math.abs(diff).toFixed(2)} pts YoY)` : '')), el('p', x.why), a];
});
function showLate(i) {
  activeLate = i;
  $$('#plumb .drop').forEach((g, idx) => g.classList.toggle('on', idx === i));
  only(lateInfo, i);
}
const POLE = 8;
function layoutPlumb() {
  const w = plumb.clientWidth, h = plumb.clientHeight, small = w < 640, m = D.late[0].v, cw = w / D.late.length, R = Math.min(cw * (small ? .54 : .44), h * .145);
  const min = small ? 27 : 46, str = small ? 34 : 52; // every ball fits its number and hangs on a visible string
  plumbGeo = D.late.map((x, i) => ({
    r: Math.max(min, R * Math.sqrt(x.v / m)),
    X0: cw * (i + .5),
    Y0: POLE + str + Math.max(0, h - POLE - str - 2 * R - (small ? 52 : 76)) * (x.v / m) * plumbP,
    small
  }));
}
function collidePlumb() {
  if (!plumbGeo.length) layoutPlumb();
  for (let i = 0; i < plumbDrag.length; i++) {
    for (let j = i + 1; j < plumbDrag.length; j++) {
      const gi = plumbGeo[i], gj = plumbGeo[j], di = plumbDrag[i], dj = plumbDrag[j];
      const cix = gi.X0 + di.dx, ciy = Math.max(POLE + 8, gi.Y0 + di.dy) + gi.r;
      const cjx = gj.X0 + dj.dx, cjy = Math.max(POLE + 8, gj.Y0 + dj.dy) + gj.r;
      const dx = cjx - cix, dy = cjy - ciy, dist = Math.hypot(dx, dy) || .01, minD = gi.r + gj.r + 3;
      if (dist < minD) {
        const nx = dx / dist, ny = dy / dist, overlap = minD - dist;
        const mi = gi.r * gi.r, mj = gj.r * gj.r;
        const wi = di.held ? 0 : 1 / mi, wj = dj.held ? 0 : 1 / mj, wSum = wi + wj || 1;
        if (!di.held) { di.dx -= nx * overlap * (wi / wSum); di.dy -= ny * overlap * (wi / wSum); }
        if (!dj.held) { dj.dx += nx * overlap * (wj / wSum); dj.dy += ny * overlap * (wj / wSum); }
        const rvx = dj.vx - di.vx, rvy = dj.vy - di.vy, vn = rvx * nx + rvy * ny;
        if (vn < 0) {
          const imp = -(1 + .84) * vn / wSum;
          if (!di.held) { di.vx -= imp * wi * nx; di.vy -= imp * wi * ny; }
          if (!dj.held) { dj.vx += imp * wj * nx; dj.vy += imp * wj * ny; }
        }
      }
    }
  }
}
function drawPlumb() {
  plumb.replaceChildren(); layoutPlumb();
  plumb.append(svg('line', { class: 'pole', x1: 5, x2: plumb.clientWidth - 5, y1: POLE, y2: POLE }));
  D.late.forEach((x, i) => {
    const d = plumbDrag[i], { r, X0, Y0, small } = plumbGeo[i];
    const X = X0 + d.dx, Y = Math.max(POLE + 8, Y0 + d.dy);
    const fs = Math.min(r * .62, r * 1.7 / (wide(x.v.toFixed(2) + '%', 100, 700) / 100));
    const G = svg('g', { class: 'drop' + (i === activeLate ? ' on' : '') + (d.held ? ' grab' : ''), tabindex: 0, role: 'button', 'aria-label': `${x.n} ${x.v.toFixed(2)}% CMBS delinquency` });
    const line = svg('line', { x1: X0, x2: X, y1: POLE, y2: Y });
    const cir = svg('circle', { cx: X, cy: Y + r, r, fill: i ? 'var(--ink)' : 'var(--low)' });
    const tv = svg('text', { class: 'v', x: X, y: Y + r + fs * .35, 'font-size': fs, style: 'fill:#fff' }, x.v.toFixed(2) + '%');
    const ty = Y + 2 * r + (small ? 18 : 27);
    const tn = svg('text', { x: X, y: ty, 'font-size': small ? 12.5 : 20, 'font-weight': 600 }, x.n);
    G.append(line, cir, tv, tn);
    if (x.y) G.append(svg('text', { x: X, y: ty + (small ? 15 : 22), 'font-size': small ? 11 : 15, style: 'fill:var(--quiet)' }, (small ? 'was ' : 'a year ago ') + x.y.toFixed(2) + '%'));
    G.onpointerenter = () => { if (!plumbDrag.some(z => z.held)) showLate(i); };
    G.onfocus = () => showLate(i);
    G.onkeydown = e => { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); d.vy -= 260; showLate(i); wakePlumb(); } };
    G.onpointerdown = e => {
      if (e.button) return; e.preventDefault(); G.setPointerCapture(e.pointerId); d.held = true; showLate(i); wakePlumb();
      const sx = e.clientX, sy = e.clientY, dx0 = d.dx, dy0 = d.dy; let lx = sx, ly = sy, lt = performance.now(), moved = false;
      const move = ev => {
        const now = performance.now(), dt = Math.max((now - lt) / 1000, .008);
        const ndx = Math.max(-240, Math.min(240, dx0 + ev.clientX - sx)), ndy = Math.max(-60, Math.min(120, dy0 + ev.clientY - sy));
        if (Math.hypot(ev.clientX - sx, ev.clientY - sy) > 5) moved = true;
        d.vx = Math.max(-1400, Math.min(1400, (ev.clientX - lx) / dt));
        d.vy = Math.max(-1400, Math.min(1400, (ev.clientY - ly) / dt));
        d.dx = ndx; d.dy = ndy; lx = ev.clientX; ly = ev.clientY; lt = now;
      };
      const up = ev => {
        G.releasePointerCapture(ev.pointerId); d.held = false;
        removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
        if (!moved) { d.vy -= 320; showLate(i); }
        wakePlumb();
      };
      addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
    };
    plumb.append(G);
  });
}
function drops(p) { plumbP = p; drawPlumb(); }
function wakePlumb() {
  if (plumbRaf) return;
  let last = 0;
  const go = now => {
    if (!last) last = now;
    let left = Math.min((now - last) / 1000, .04); last = now;
    while (left > 0) {
      const dt = Math.min(left, .008); left -= dt;
      for (const d of plumbDrag) if (!d.held) {
        d.vx += (-d.dx * 110 - d.vx * 6.5) * dt;
        d.vy += (-d.dy * 110 - d.vy * 6.5) * dt;
        d.dx += d.vx * dt; d.dy += d.vy * dt;
      }
      collidePlumb();
    }
    drawPlumb();
    const moving = plumbDrag.some(d => d.held || Math.abs(d.dx) > .3 || Math.abs(d.dy) > .3 || Math.abs(d.vx) > 2 || Math.abs(d.vy) > 2);
    if (moving) plumbRaf = requestAnimationFrame(go);
    else { plumbRaf = 0; for (const d of plumbDrag) d.dx = d.dy = d.vx = d.vy = 0; drawPlumb(); }
  };
  plumbRaf = requestAnimationFrame(go);
}
showLate(0);

/* ---------- 4. the bank survey: zero-jump interactive bars ---------- */
const sl = $('#sloos'), slInfo = $('#sloos-info');
let activeBar = D.sloos.length - 1, barsP = calm ? 1 : 0;
const qLabel = q => new Date(q + 'T12:00').toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
const fmt = v => (v > 0 ? '+' : v < 0 ? '\u2212' : '') + Math.abs(v).toFixed(1);
stack(slInfo, D.sloos.length, i => {
  const s = D.sloos[i], prev = D.sloos[i - 1];
  return [el('b', `${qLabel(s.q)}: ${fmt(s.v)} net % ${s.v > 0 ? 'tightening' : s.v < 0 ? 'easing' : 'unchanged'}` + (prev ? ` (from ${fmt(prev.v)} in ${qLabel(prev.q)})` : '')),
    el('p', `Nonfarm/nonresidential ${fmt(s.v)}` + (s.m != null ? ` · Multifamily ${fmt(s.m)}` : '') + (s.c != null ? ` · Construction ${fmt(s.c)}` : ''))];
});
function showBar(i) {
  activeBar = i;
  $$('#sloos rect').forEach((r, idx) => r.classList.toggle('on', idx === i));
  only(slInfo, i);
}
function bars(p) {
  barsP = p; sl.replaceChildren();
  const w = sl.clientWidth, h = sl.clientHeight, S = D.sloos, hi = Math.max(...S.map(s => s.v), 1), lo = Math.min(...S.map(s => s.v), -1), padT = 56, padB = 92, y = v => padT + (hi - v) / (hi - lo) * (h - padT - padB), cw = w / S.length;
  S.forEach((s, i) => {
    const L = i === S.length - 1, v = s.v * (L ? p : 1), a = y(Math.max(v, 0)), b = y(Math.min(v, 0));
    const rect = svg('rect', { class: (L ? 'last' + (s.v < 0 ? ' neg' : '') : 'up') + (i === activeBar ? ' on' : ''), x: i * cw + cw * .1, width: cw * .8, y: a, height: Math.max(b - a, 1), tabindex: 0, role: 'button', 'aria-label': `${qLabel(s.q)}: ${s.v}` });
    rect.onpointerenter = () => { if (activeBar !== i) { showBar(i); bars(barsP); } };
    rect.onclick = () => { showBar(i); bars(barsP); };
    rect.onfocus = () => { if (activeBar !== i) { showBar(i); bars(barsP); } };
    sl.append(rect);
    if (L || i === S.length - 2 || i === activeBar) sl.append(svg('text', { class: 'v', x: i * cw + cw / 2, y: s.v > 0 ? a - 12 : b + (L ? 42 : 28), 'text-anchor': 'middle', 'font-size': L ? Math.min(cw * .42, 56) : Math.min(cw * .26, 26) }, (s.v > 0 ? '+' : '\u2212') + Math.abs(s.v).toFixed(1)));
    if (w > 640 || i % 2) sl.append(svg('text', { class: 'q', x: i * cw + cw / 2, y: h - 4, 'text-anchor': 'middle' }, new Date(s.q + 'T12:00').toLocaleDateString('en-US', { month: 'short', year: '2-digit' }).replace(' ', ' \u2019')));
  });
  sl.append(svg('line', { x1: 0, x2: w, y1: y(0), y2: y(0) }));
  sl.append(svg('text', { class: 'q', x: 0, y: 14 }, 'Tightening'), svg('text', { class: 'q', x: 0, y: h - 30 }, 'Easing'));
}
showBar(D.sloos.length - 1);

/* ---------- 5. 30-day consensus timeline ---------- */
const tlChart = $('#tl-chart'), tlInfo = $('#tl-info');
let tlTopic = topic, tlIdx = 29;
function fillTl() {
  const rows = D.timeline[tlTopic] || [], [hiLab, loLab] = D.sides[tlTopic];
  stack(tlInfo, rows.length, i => {
    const r = rows[i];
    return [el('b', `${nice(r.d)} — ${D.names[tlTopic]}: ${r.u} ${hiLab.toLowerCase()} vs. ${r.n} ${loLab.toLowerCase()}`),
      el('p', r.c.length ? r.c.map(x => `${x.n} (${x.s > 0 ? hiLab : loLab}): “${x.q.slice(0, 95)}${x.q.length > 95 ? '…' : ''}”`).join(' · ') : 'No new calls published on this day; running 30-day tally held.')];
  });
}
function showTlDay(i) {
  tlIdx = i; only(tlInfo, i);
  $$('#tl-chart rect.day').forEach(x => x.setAttribute('opacity', +x.dataset.i === i ? 1 : .72));
}
function drawTimeline() {
  tlChart.replaceChildren();
  if (tlChart.clientHeight < 80) return;
  const rows = D.timeline[tlTopic] || [], w = tlChart.clientWidth, h = tlChart.clientHeight, cw = w / Math.max(rows.length, 1);
  const padT = 18, padB = 34, mid = padT + (h - padT - padB) / 2, maxV = Math.max(4, ...rows.map(r => Math.max(r.u, r.n))), scale = (h - padT - padB) / 2 / maxV;
  tlChart.append(svg('line', { class: 'axis', x1: 0, x2: w, y1: mid, y2: mid }));
  rows.forEach((r, i) => {
    const x = i * cw + cw * .14, bw = Math.max(cw * .72, 3);
    if (r.u) tlChart.append(svg('rect', { class: 'day', 'data-i': i, x, y: mid - r.u * scale, width: bw, height: r.u * scale, fill: 'var(--high)', opacity: i === tlIdx ? 1 : .72 }));
    if (r.n) tlChart.append(svg('rect', { class: 'day', 'data-i': i, x, y: mid, width: bw, height: r.n * scale, fill: 'var(--low)', opacity: i === tlIdx ? 1 : .72 }));
    const hit = svg('rect', { x: i * cw, y: 0, width: cw, height: h, fill: 'transparent', tabindex: 0, role: 'button', 'aria-label': `${nice(r.d)}: ${r.u} vs ${r.n}` });
    hit.onpointerenter = () => showTlDay(i); hit.onclick = () => showTlDay(i); hit.onfocus = () => showTlDay(i);
    tlChart.append(hit);
    if (i === 0 || i === 14 || i === rows.length - 1) tlChart.append(svg('text', { class: 'q', x: i * cw + cw / 2, y: h - 6, 'text-anchor': i === 0 ? 'start' : i === rows.length - 1 ? 'end' : 'middle' }, nice(r.d)));
  });
  const [hiLab, loLab] = D.sides[tlTopic];
  tlChart.append(svg('text', { class: 'q', x: 0, y: 12 }, hiLab), svg('text', { class: 'q', x: 0, y: h - 22 }, loLab));
}
function setTlTopic(t) {
  tlTopic = t; tlIdx = (D.timeline[t] || []).length - 1;
  $$('#tl-topics button').forEach(b => b.setAttribute('aria-pressed', b.dataset.t === t));
  drawTimeline(); fillTl(); showTlDay(tlIdx);
}
$$('#tl-topics button').forEach(b => b.onclick = () => setTlTopic(b.dataset.t));
setTlTopic(topic);

/* ---------- 6. calls with a date: crisp target track (no fake sliders) ---------- */
const WHAT = { sp500: ['S&P 500', v => v.toLocaleString('en-US', { maximumFractionDigits: 0 })], us10y: ['10-year Treasury', v => v.toFixed(2) + '%'], fedfunds: ['Fed funds rate', v => v.toFixed(2) + '%'] };
D.bets.forEach(b => {
  const [n, f] = WHAT[b.what], up = b.up, li = document.createElement('li');
  li.className = 'reveal';
  li.innerHTML = '<div><b></b><p></p><p class="src" style="margin-top:4px"><a></a></p></div><div class="track"><i></i><s></s><u></u><u class="t"></u><span></span><span class="t"></span><span class="left"></span></div>';
  $('b', li).textContent = b.name; $('p', li).textContent = `${n} at ${f(b.value)} by ${b.by.endsWith('-12') ? 'the end of ' + b.by.slice(0, 4) : month(b.by)}`;
  const a = $('a', li); if (/^https?:/.test(b.url)) a.href = b.url; a.textContent = `${b.outlet}, ${nice(b.said)}`;
  const [d1, d2] = $$('u', li), [s1, s2] = $$('span', li), bar = $('s', li), P = up ? [6, 92] : [92, 6];
  d1.style.left = P[0] + '%'; d2.style.left = P[1] + '%'; d2.classList.toggle('dn', !up);
  bar.style.left = Math.min(P[0], P[1]) + '%'; bar.style.width = Math.abs(P[1] - P[0]) + '%';
  s1.textContent = b.hit ? `reached ${nice(b.hit)}` : b.over ? `ended at ${f(b.now)}, not reached` : `${f(b.now)} now`;
  s2.textContent = f(b.value); s1.style.left = P[0] + '%'; s2.style.left = P[1] + '%';
  s1.style.transform = up ? 'translateX(-20px)' : 'translateX(-70%)'; s2.style.transform = 'translateX(-50%)';
  const days = Math.round((new Date(b.end + 'T12:00') - new Date().setHours(12, 0, 0, 0)) / 864e5), mo = Math.round(days / 30.44);
  $('.left', li).textContent = b.over || days < 0 ? 'Closed' : days === 0 ? 'Ends today' : days < 45 ? `${days} day${days > 1 ? 's' : ''} left` : `${mo} months left`;
  $('#betlist').append(li);
});
if (!D.bets.length) $('#bets').hidden = true;

/* ---------- 7. the list ---------- */
const items = $$('#list li'), more = $('#more'), fbar = $('#filter'); let all = false, pick = '', pickP = location.hash.startsWith('#p=') && D.people[location.hash.slice(3)] ? location.hash.slice(3) : '';
const pchip = document.createElement('button'); pchip.id = 'who-filter'; pchip.type = 'button'; pchip.hidden = true;
pchip.onclick = () => { pickP = ''; history.replaceState(null, '', '#' + topic); list(); };
fbar.append(pchip);
function list() {
  let n = 0, tot = 0;
  items.forEach(li => { const ok = (!pick || li.dataset.t === pick) && (!pickP || li.dataset.p === pickP); if (ok) tot++; li.hidden = !ok || (!all && ++n > 8); });
  pchip.hidden = !pickP; if (pickP) pchip.textContent = `${D.people[pickP] || pickP} \u00d7`;
  more.hidden = all || tot <= 8; more.textContent = `Show all ${tot}`;
}
$$('#filter button[data-t]').forEach(b => b.onclick = () => { pick = b.dataset.t; all = false; $$('#filter button[data-t]').forEach(x => x.setAttribute('aria-pressed', x === b)); list(); });
$$('#list .who-btn').forEach(b => b.onclick = () => { pickP = pickP === b.dataset.p ? '' : b.dataset.p; all = false; history.replaceState(null, '', pickP ? '#p=' + pickP : '#' + topic); list(); });
more.onclick = () => { all = true; list(); }; list();

/* ---------- 8. 4-step walkthrough tour with arrow ---------- */
const guide = $('#tour'), arrow = $('#arrow'), state = { tour: 0 };
function tourSteps() {
  const T = D.topics[topic], n = T.votes.length, u = T.votes.filter(v => v.s > 0).length, d = n - u;
  return [
    ['A daily consensus tracker vs. public numbers', `Follows ${Object.keys(D.people).length} strategists and CRE research firms. Every counted quote appears word for word in its source.`],
    ['Names hang on the side they argued', n ? `${Math.max(u, d)} of ${n} on ${D.names[topic]} point one way. Click any colored plate to read their exact quote and source.` : `Click any colored plate on the beam to read the exact quote and source.`],
    ['The black weight is the real number', `Never an opinion — ${T.w.big} (${T.w.what}) always pulls the beam toward what the data shows. Drag it to swing the beam, or click to see the math.`],
    ['Switch topics up top, or scroll down', `Use the top bar to switch macro and CRE topics, then scroll for the 2021 loan hole, interactive CMBS delinquency balls, bank tightening, and the 30-day timeline.`]
  ];
}
function placeTour() {
  if (!state.tour) return;
  const w = guide.offsetWidth, h = guide.offsetHeight, vw = document.documentElement.clientWidth, vh = innerHeight;
  let x = (vw - w) / 2, y = vh - h - 22;
  if (vw > 900) {
    const sayTop = say.getBoundingClientRect().top;
    if (state.tour === 1) { x = (vw - w) / 2; y = Math.min(sayTop - h - 18, top1.offsetTop + top1.clientHeight * .26); }
    else if (state.tour === 2 || state.tour === 3) {
      const target = state.tour === 2 ? ($('#beam .plate') || $('#beam')) : ($('#beam .ball') || $('#beam'));
      const r = target.getBoundingClientRect();
      x = r.left > vw / 2 ? Math.max(24, r.left - w - 64) : Math.min(vw - w - 24, r.right + 64);
      y = Math.max(top1.offsetTop + 16, Math.min(sayTop - h - 18, r.top - 16));
    } else if (state.tour === 4) {
      const r = $('#topics').getBoundingClientRect();
      x = (vw - w) / 2; y = r.bottom + 36;
    }
  }
  guide.style.transform = `translate(${Math.round(x)}px,${Math.round(y)}px)`;
  point();
}
function point() {
  const at = state.tour; arrow.classList.toggle('on', at > 0);
  if (!at) return;
  const el = at === 2 ? $('#beam .plate') : at === 3 ? $('#beam .ball') : at === 4 ? $('#topics') : null;
  if (!el) { arrow.classList.remove('aim'); return; }
  const T = el.getBoundingClientRect(), C = guide.getBoundingClientRect();
  if (!T.width || !T.height) { arrow.classList.remove('aim'); return; }
  const mid = (a, b) => (a + b) / 2, within = (v, a, b) => Math.max(a, Math.min(b, v));
  let a, z;
  if (T.right + 22 < C.left || T.left - 22 > C.right) {
    const left = T.right < C.left, y = mid(T.top, T.bottom);
    a = [left ? C.left : C.right, within(y, C.top + 26, C.bottom - 26)]; z = [left ? T.right + 8 : T.left - 8, y];
  } else {
    const up = T.bottom < C.top, x = mid(T.left, T.right);
    a = [within(x, C.left + 30, C.right - 30), up ? C.top : C.bottom]; z = [x, up ? T.bottom + 8 : T.top - 8];
  }
  const d = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, u = [(z[0] - a[0]) / d, (z[1] - a[1]) / d], n = [-u[1], u[0]], e = [z[0] - u[0] * 14, z[1] - u[1] * 14];
  $('.shaft', arrow).setAttribute('d', `M${a}L${e}`);
  $('.head', arrow).setAttribute('d', `M${z}L${[e[0] + n[0] * 10, e[1] + n[1] * 10]}L${[e[0] - n[0] * 10, e[1] - n[1] * 10]}Z`);
  arrow.classList.add('aim');
}
function tour(at) {
  state.tour = at; document.body.dataset.tour = at;
  const [title, text] = tourSteps()[at - 1];
  $('h2', guide).textContent = title; $('p', guide).textContent = text;
  $('#tour-next').textContent = at === 4 ? 'Done' : 'Next'; $('#tour-back').hidden = at === 1;
  $('#tour-skip').textContent = at === 4 ? 'Close' : 'Skip'; $('#tour-at').textContent = `${at} of 4`;
  guide.hidden = false; placeTour();
}
function endTour() { state.tour = 0; delete document.body.dataset.tour; guide.hidden = true; arrow.classList.remove('on', 'aim'); }
function openTour() { scrollTo(0, 0); tour(1); $('#tour-title').focus({ preventScroll: true }); }
$('#tour-open').onclick = openTour;
$('#tour-next').onclick = () => state.tour >= 4 ? endTour() : tour(state.tour + 1);
$('#tour-back').onclick = () => { if (state.tour > 1) tour(state.tour - 1); };
$('#tour-skip').onclick = endTour;

/* ---------- motion & seamless bidirectional scroll reveals ---------- */
const spring = (fn, ms) => { if (calm) return fn(1); const s = performance.now(); const go = n => { const t = (n - s) / ms; fn(t >= 1 ? 1 : 1 - Math.exp(-6 * t) * Math.cos(9 * t)); if (t < 1) requestAnimationFrame(go); }; requestAnimationFrame(go); };
const done = new Set(), watch = (el, fn, at) => new IntersectionObserver(es => {
  if (es.some(e => e.isIntersecting)) { done.add(el.id); fn(); }
}, { threshold: at }).observe(el);
drops(calm ? 1 : .02); bars(calm ? 1 : 0);
watch(plumb, () => spring(drops, 1400), .2);
watch(sl, () => spring(bars, 1100), .3);
watch(hole, () => { if (!userRate) setTimeout(() => glide(LN.then, LN.now, 2200), 350); }, .45);

$$('#news li, #list li').forEach(el => el.classList.add('reveal'));
if (!calm) {
  const rev = new IntersectionObserver(es => es.forEach(e => { if (e.isIntersecting) { e.target.classList.add('in'); rev.unobserve(e.target); } }), { threshold: .08, rootMargin: '0px 0px -4% 0px' });
  $$('.reveal').forEach((el, i) => { el.style.transitionDelay = `${(i % 4) * 45}ms`; rev.observe(el); });
} else $$('.reveal').forEach(el => el.classList.add('in'));

let lastW = 0; const redraw = () => { if (innerWidth === lastW) return; lastW = innerWidth; hang(false); build(); size(); drops(done.has('plumb') || calm ? 1 : .02); bars(done.has('sloos') || calm ? 1 : 0); drawTimeline(); if (state.tour) placeTour(); };
addEventListener('scroll', () => { if (state.tour) placeTour(); }, { passive: true });
addEventListener('hashchange', () => {
  const h = location.hash.slice(1);
  if (D.order.includes(h) && h !== topic) { topic = h; headline(); mark(); hang(true); setTlTopic(h); }
  else if (h.startsWith('p=')) { pickP = D.people[h.slice(2)] ? h.slice(2) : ''; all = false; list(); $('#calls').scrollIntoView(); }
});
if (pickP) $('#calls').scrollIntoView();

(document.fonts ? Promise.race([document.fonts.load('600 20px "Familjen Grotesk"'), new Promise(r => setTimeout(r, 1200))]) : Promise.resolve()).then(() => {
  lastW = innerWidth; hang(true); drops(calm ? 1 : .02); bars(calm ? 1 : 0); drawTimeline(); addEventListener('resize', redraw);
  if (!location.hash) openTour();
});
