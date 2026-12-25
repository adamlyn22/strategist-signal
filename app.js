// The sculpture. Every beam is one topic, plates are strategists on the side they argued, the shadow is the press.
const D = JSON.parse(document.getElementById('data').textContent);
const $ = (s, el = document) => el.querySelector(s);
const make = (tag, cls, text) => { const n = document.createElement(tag); if (cls) n.className = cls; if (text != null) n.textContent = text; return n; };
const svg = (tag, attrs = {}) => { const n = document.createElementNS('http://www.w3.org/2000/svg', tag); for (const k in attrs) n.setAttribute(k, attrs[k]); return n; };
const TOPICS = Object.keys(D.topics), LAST = D.days.length - 1;
const calm = matchMedia('(prefers-reduced-motion: reduce)');
const stage = $('#stage'), wall = $('#wall'), day = $('#day');
const state = { topic: null, person: null, day: LAST, tour: 0, up: { people: 0, press: 0 } }; // tour: which step is showing, 0 when closed. up: votes hung so far on its beam
const alone = () => state.tour > 0 && state.tour < 4; // the tour's first three steps show one beam and nothing else
const nice = iso => new Date(iso + 'T12:00').toLocaleDateString('en-US', { month: 'short', day: 'numeric' });

/* ---------- counting: same rule as latest() in build.py, up to a given day ---------- */
function votes(dayIndex) {
  const people = new Map(), press = new Map();
  const day = D.days[dayIndex], from = new Date(Date.parse(day) - 30 * 864e5).toISOString().slice(0, 10);
  for (const c of D.calls) {
    if (dayIndex === LAST ? !c.now : c.d > day || c.d < from) continue;
    if (c.p !== 'source') people.set(c.p + '|' + c.t, c);
    press.set(c.o + '|' + c.t, c);
  }
  return { people: [...people.values()], press: [...press.values()].filter(c => c.p === 'source') };
}
const tally = (list, t) => { const v = list.filter(c => c.t === t), up = v.filter(c => c.s > 0).length; return [up, v.length - up]; };
const lean = ([u, d]) => u + d < 3 || u === d ? 0 : u > d ? 1 : -1;
const word = (t, s) => D.topics[t].side[s > 0 ? 0 : 1];
function count(v, t) {
  const n = v[0] + v[1];
  if (n < 3) return n ? `only ${n} vote${n > 1 ? 's' : ''}` : 'no votes yet';
  return lean(v) ? `${Math.max(...v)} of ${n} ${word(t, lean(v)).toLowerCase()}` : `split ${v[0]} to ${v[1]}`;
}
{ const v = votes(LAST);  // the page must agree with the build
  for (const t of TOPICS) console.assert(tally(v.people, t) + '' === D.strategists[t] + '' && tally(v.press, t) + '' === D.press[t] + '', 'count mismatch', t); }

/* ---------- plates: one silhouette per person ---------- */
const CAPS = [ // one end of a plate, top to bottom: [how far it sticks out in px, height 0 to 1]
  [[0, 0], [0, 1]],                                       // square
  [[0, 0], [11, .5], [0, 1]],                             // point
  Array.from({ length: 13 }, (_, i) => [13 * Math.sin(Math.PI * i / 12), (1 - Math.cos(Math.PI * i / 12)) / 2]), // round
  [[9, 0], [0, .5], [9, 1]],                              // notch
  [[10, 0], [0, 1]],                                      // slant
  [[0, 0], [0, .5], [8, .5], [8, 1]],                     // step
];
const PAIRS = [[2, 2], [1, 0], [0, 4], [3, 1], [2, 0], [4, 2], [1, 1], [5, 0], [4, 4], [0, 3], [2, 5], [1, 3], [5, 1], [3, 3], [0, 0]];
const SHAPE = Object.fromEntries(Object.keys(D.people).map((id, i) => [id, PAIRS[i % PAIRS.length].map(k => CAPS[k])]));
const reach = cap => Math.max(...cap.map(p => p[0]));
function cut(el) { // size the plate to its label, then draw the shape
  const [l, r] = SHAPE[el.dataset.person], span = $('span', el);
  span.style.padding = `0 ${reach(r) + 9}px 0 ${reach(l) + 9}px`;
  const w = el._w = el.offsetWidth, h = el.offsetHeight; if (!w) return;
  let s = $('svg', el); if (!s) { s = svg('svg', { 'aria-hidden': 'true' }); s.append(svg('path')); el.prepend(s); }
  const pts = [...r.map(([x, y]) => [w - reach(r) + x, y * h]), ...l.map(([x, y]) => [reach(l) - x, y * h]).reverse()];
  $('path', s).setAttribute('d', 'M' + pts.join('L') + 'Z');
}
function plate(id, cls) {
  const b = make('button', 'plate ' + (cls || '')); b.type = 'button'; b.dataset.person = id;
  b.append(make('span', '', D.people[id].short)); b.setAttribute('aria-label', D.people[id].name); return b;
}

/* ---------- mobiles ---------- */
const shade = svg('svg', { 'aria-hidden': 'true' }), wires = svg('svg', { 'aria-hidden': 'true' });
const MAX = 17 * Math.PI / 180, SX = -30, SY = 26;
const M = [D.feature, ...TOPICS.filter(t => t !== D.feature)].map(t => {
  const g = svg('g', { class: 'shade' }), w = svg('g', { class: 'wire' });
  const parts = el => { const o = { wire: svg('line', { 'stroke-width': 1.5 }), beam: svg('path', { 'stroke-width': 3.5 }), th: [svg('line', { 'stroke-width': 1.5 }), svg('line', { 'stroke-width': 1.5 })] }; el.append(o.wire, o.beam, ...o.th); return o; };
  const sh = parts(g), ob = parts(w);
  const hooks = [0, 1].map(() => { const c = svg('circle', { class: 'hook', r: 3.5 }); w.append(c); return c; });
  const cap = make('button', 'cap'); cap.type = 'button'; cap.dataset.topic = t;
  cap.append(make('b', '', D.topics[t].label), make('span', 'us'), make('span', 'press'));
  const ends = [1, 0].map(i => make('span', 'end', D.topics[t].side[i])); // [minus/left, plus/right]
  const box = make('div'); box.setAttribute('role', 'group'); box.setAttribute('aria-label', D.topics[t].label); // reading order: one topic at a time
  shade.append(g); wires.append(w); box.append(cap, ...ends); stage.append(box);
  return { t, box, g, w, sh, ob, hooks, cap, ends, plates: new Map(), press: new Map(), x: 0, y: 0, L: 100, tx: 0, ty: 0, tL: 100, a: 0, v: 0, to: 0, b: 0, bv: 0, bto: 0, s: 0, sv: 0, on: true, big: false, rowH: 32, shH: 13, drop: 44 };
});
stage.prepend(shade, wires);

function hang() { // put today's (or the replay day's) votes on the beams
  const v = votes(state.day);
  if (state.tour) for (const k in state.up) { let n = 0; v[k] = v[k].filter(c => c.t !== D.feature || n++ < state.up[k]); }
  for (const m of M) {
    const p = tally(v.people, m.t), s = tally(v.press, m.t);
    $('.us', m.cap).textContent = D.topics[m.t].who + ': ' + count(p, m.t);
    $('.press', m.cap).textContent = 'Press: ' + count(s, m.t);
    m.to = tilt(p); m.bto = tilt(s);
    m.ob.beam.setAttribute('stroke-width', p[0] + p[1] < 3 ? 1.75 : 3.5);
    sync(m, m.plates, v.people.filter(c => c.t === m.t), c => c.p, c => { const el = plate(c.p); m.box.append(el); return el; });
    sync(m, m.press, v.press.filter(c => c.t === m.t), c => c.o, c => { const el = svg('g'); el.append(svg('rect', { stroke: 'none' }), svg('text')); el.lastChild.textContent = c.o; m.g.append(el); return el; });
    for (const [id, q] of m.plates) {
      q.el.className = `plate ${q.c.s > 0 ? 'plus' : 'minus'}${q.c.m ? ' data' : ''}${state.person && state.person !== id ? ' dim' : ''}${m.big ? ' big' : ''}`;
      const text = D.people[id].short + (q.c.m ? ' data' : ''), label = $('span', q.el);
      q.el.setAttribute('aria-label', `${text}, ${word(m.t, q.c.s).toLowerCase()} on ${D.topics[m.t].label}`);
      if (label.textContent !== text || !q.el._w) { label.textContent = text; cut(q.el); }
    }
    pressWidths(m);
  }
  wake();
}
const pressWidths = m => { for (const q of m.press.values()) if (q.big !== m.big) { q.big = m.big; q.w = m.big ? q.el.lastChild.getComputedTextLength() + 22 : 34 + Math.min(46, q.c.o.length * 2.6); } };
// share of votes decides the tilt; square root keeps a 3 to 2 lean visible. Under 3 votes the beam barely moves.
function tilt([u, d]) { const n = u + d; if (!n) return 0; const s = (u - d) / n; return Math.sign(s) * Math.sqrt(Math.abs(s)) * MAX * (n < 3 ? .12 : 1); }
function sync(m, map, list, key, create) {
  const seen = new Set(), slot = { '-1': 0, 1: 0 };
  for (const c of list) {
    const k = key(c), old = map.get(k), s = slot[c.s]++; seen.add(k);
    if (!old) map.set(k, { el: create(c), c, slot: s, ox: 0, oy: calm.matches || !ready ? 0 : -48, o: 0 });
    else { if (old.c.s !== c.s) { old.ox += (old.c.s - c.s) * m.L; } if (old.slot !== s) old.oy += (old.slot - s) * m.rowH; old.c = c; old.slot = s; }
  }
  for (const [k, q] of map) if (!seen.has(k)) { q.el.remove(); map.delete(k); }
}

const GAP = 8;
const rigPts = (x, y, L, a) => {
  const ca = Math.cos(a), sa = Math.sin(a), px = x - sa * 9, py = y + ca * 9;
  return [[px - L * ca, py - L * sa], [px + L * ca, py + L * sa]];
};
const pressX = (big, x, w) => big ? Math.max(w / 2 + 6, Math.min(W - w / 2 - 6, x)) : x;

// One general intra-beam clearance rule: opposite-side plates clear each other on narrow screens,
// and press blocks clear both sides' end labels & plates (plus opposite-side press blocks if they cross).
function intraClear(m, e, f, pItems, sItems) {
  const { rowH, shH, drop, big } = m, ewOff = big ? 26 : 15, eh = big ? 24 : 18, pad = 6;
  const endBox = i => [e[i][0] - m.ew[i] / 2, e[i][1] + ewOff - (big ? 12 : 9), e[i][0] + m.ew[i] / 2, e[i][1] + ewOff - (big ? 12 : 9) + eh];
  const ends = [endBox(0), endBox(1)];
  const bySide = [[], []];
  for (const p of pItems) bySide[p.side].push(p);
  const pPast = [0, 0];
  // If left and right plates overlap horizontally (e.g. 320-360px phone), drop the lighter side cleanly below
  if (bySide[0].length && bySide[1].length) {
    const span = s => [e[s][0] - Math.max(...bySide[s].map(p => p.w)) / 2, e[s][0] + Math.max(...bySide[s].map(p => p.w)) / 2];
    const [l0, r0] = span(0), [l1, r1] = span(1);
    if (l0 < r1 + pad && l1 < r0 + pad) {
      const dropSide = bySide[1].length <= bySide[0].length ? 1 : 0, keepSide = 1 - dropSide;
      const keepBottom = Math.max(ends[keepSide][3], ...bySide[keepSide].map(p => e[keepSide][1] + drop + p.slot * rowH - rowH / 2 + 8 + p.h));
      const baseTop = e[dropSide][1] + drop - rowH / 2 + 8;
      pPast[dropSide] = Math.max(0, keepBottom + pad - baseTop);
    }
  }
  const fg = [...ends];
  for (let i = 0; i < 2; i++) if (!bySide[i].length) fg.push([e[i][0] - 5, e[i][1] + drop - 12, e[i][0] + 5, e[i][1] + drop + 2]);
  for (const p of pItems) {
    const r = drop + pPast[p.side] + p.slot * rowH, lx = e[p.side][0] - p.w / 2, ty = e[p.side][1] + r - rowH / 2 + 8;
    fg.push([lx, ty, lx + p.w, ty + p.h]);
  }
  // Press blocks on each side clear all foreground boxes (both sides' ends & plates) they overlap horizontally
  const sBySide = [[], []];
  for (const s of sItems) sBySide[s.side].push(s);
  const sPast = [0, 0], sBoxes = [];
  for (let side = 0; side < 2; side++) {
    if (!sBySide[side].length) continue;
    const xs = sBySide[side].map(s => { const cx = pressX(big, f[side][0], s.w); return [cx - s.w / 2, cx + s.w / 2]; });
    const sx0 = Math.min(...xs.map(a => a[0])), sx1 = Math.max(...xs.map(a => a[1]));
    const baseTop = f[side][1] + drop - shH / 2;
    let minTop = baseTop;
    for (const o of fg) if (sx0 < o[2] + pad && o[0] < sx1 + pad) minTop = Math.max(minTop, o[3] + pad);
    for (const o of sBoxes) if (sx0 < o[2] + pad && o[0] < sx1 + pad) minTop = Math.max(minTop, o[3] + pad);
    sPast[side] = Math.max(0, minTop - baseTop);
    for (const s of sBySide[side]) {
      const r = drop + sPast[side] + s.slot * (shH + 4), cx = pressX(big, f[side][0], s.w);
      sBoxes.push([cx - s.w / 2, f[side][1] + r - shH / 2, cx + s.w / 2, f[side][1] + r + shH / 2]);
    }
  }
  return { pPast, sPast, fg, sBoxes };
}

let ready = false, W = 0, solo = false;
function layout(snap) {
  for (const m of M) { m.g.style.display = ''; for (const n of [m.cap, ...m.ends, ...[...m.plates.values()].map(q => q.el)]) n.hidden = false; } // hidden things measure as zero; draw() hides them again
  W = stage.clientWidth;
  const pad = parseFloat(getComputedStyle($('#show')).paddingLeft);
  const one = alone() ? D.feature : state.topic, wide = innerWidth >= 1200 && !alone(), in_ = W - 2 * pad, v = votes(LAST);
  const shown = TOPICS.filter(t => one ? t === one : !state.person || v.people.some(c => c.p === state.person && c.t === t));
  solo = !!one;
  const phone = innerWidth <= 720, rowH = (solo ? phone ? 38 : 36 : phone ? 32 : 27) + (solo || phone ? 5 : 4), shH = solo ? alone() && phone ? 22 : 28 : 7, drop = solo ? 60 : 44;
  const rest = shown.filter(t => t !== D.feature), few = shown.length <= 3;
  const order = !shown.includes(D.feature) ? shown : wide && !few ? [...rest.slice(0, 3), D.feature, ...rest.slice(3)] : [D.feature, ...rest];
  const cols = wide ? (few ? order.length + 1 : 4) : Math.min(order.length, in_ >= 820 ? 3 : in_ >= 580 ? 2 : 1);
  const first = wide ? in_ / 4 : 0, colW = wide ? (few ? (in_ - first) / order.length : in_ / 4) : in_ / cols;

  // Always measure #wall height for the full latest home headline if on home view (even mid-replay/intro)
  let wallH = wall.offsetHeight;
  if (wide && !state.topic && !state.person && state.day < LAST) {
    const fH = $('#focus').hidden, tH = $('#today').hidden, minH = wall.style.minHeight;
    wall.style.minHeight = ''; $('#focus').hidden = true; $('#today').hidden = false;
    wallH = Math.max(wallH, wall.offsetHeight);
    $('#focus').hidden = fH; $('#today').hidden = tH; wall.style.minHeight = minH;
  }

  // Measure captions, end labels, plates, and press blocks for the FULL LATEST board (votes(LAST))
  const active = new Set(order), latest = new Map();
  for (const m of M) {
    m.on = active.has(m.t);
    if (m.on) Object.assign(m, { big: solo, rowH, shH, drop }); // beams that leave keep the size they had
    m.cap.classList.toggle('off', !m.on || m.big); m.g.classList.toggle('big', m.big); m.ends.forEach(e => e.classList.toggle('big', m.big));
    for (const q of m.plates.values()) { q.el.classList.toggle('big', m.big); q.el.tabIndex = m.on ? 0 : -1; cut(q.el); q.el._h = q.el.offsetHeight; }
    pressWidths(m);
    m.ew = m.ends.map(e => e.offsetWidth);

    // Measure caption for LAST counts even if currently displaying an earlier replay day
    const pTally = tally(v.people, m.t), sTally = tally(v.press, m.t);
    const usEl = $('.us', m.cap), prEl = $('.press', m.cap);
    const prevUs = usEl.textContent, prevPr = prEl.textContent;
    if (state.day < LAST) {
      usEl.textContent = D.topics[m.t].who + ': ' + count(pTally, m.t);
      prEl.textContent = 'Press: ' + count(sTally, m.t);
    }
    m.capH = m.cap.offsetHeight; m.capW = m.cap.offsetWidth;
    if (state.day < LAST) { usEl.textContent = prevUs; prEl.textContent = prevPr; }

    if (!m.on) continue;
    // Build full LAST plate & press item specs (temporarily measuring any plate/press not yet on screen during replay)
    const pSlot = [0, 0], pItems = [];
    for (const c of v.people.filter(c => c.t === m.t)) {
      const side = c.s > 0 ? 1 : 0, slot = pSlot[side]++;
      const existing = m.plates.get(c.p);
      let w, h;
      if (existing) { w = existing.el._w; h = existing.el._h || rowH - 4; }
      else {
        const tmp = plate(c.p, `${c.s > 0 ? 'plus' : 'minus'}${c.m ? ' data' : ''}${m.big ? ' big' : ''}`);
        $('span', tmp).textContent = D.people[c.p].short + (c.m ? ' data' : '');
        m.box.append(tmp); cut(tmp); w = tmp._w; h = tmp.offsetHeight || rowH - 4; tmp.remove();
      }
      pItems.push({ side, slot, w, h });
    }
    const sSlot = [0, 0], sItems = [];
    for (const c of v.press.filter(c => c.t === m.t)) {
      const side = c.s > 0 ? 1 : 0, slot = sSlot[side]++;
      const existing = m.press.get(c.o);
      let w;
      if (!m.big) w = 34 + Math.min(46, c.o.length * 2.6);
      else if (existing) w = existing.w;
      else {
        const tmp = svg('text'); tmp.textContent = c.o; m.g.append(tmp); w = tmp.getComputedTextLength() + 22; tmp.remove();
      }
      sItems.push({ side, slot, w });
    }
    latest.set(m.t, { to: tilt(pTally), bto: tilt(sTally), pItems, sItems });
  }

  // Exact settled bounding boxes for a mobile placed at (x, y, L) on the full latest board
  const boxes = (m, x, y, L) => {
    const info = latest.get(m.t), e = rigPts(x, y, L, info.to), f = rigPts(x + SX, y + SY, L, info.bto);
    const { fg, sBoxes } = intraClear(m, e, f, info.pItems, info.sItems);
    const out = [...fg, ...sBoxes];
    if (!m.big) {
      const cx = Math.min(x + 12, W - m.capW - 8), cy = y - m.capH - Math.sin(MAX) * L * .86 - 2;
      out.push([cx, cy, cx + m.capW, cy + m.capH]);
    }
    return out;
  };

  // One general rule: size each beam to fit its column without crushing opposite sides together, then clear all placed boxes in 2D
  const placed = wide ? [[pad, 0, pad + wall.offsetWidth, wallH]] : [];
  const above = Array(cols).fill(0); if (wide) above[0] = wallH + 4;
  let maxY = wide ? wallH : 0;

  order.forEach((t, i) => {
    const m = M.find(m => m.t === t), info = latest.get(t);
    const c = wide ? (few ? i + 1 : (i < 3 ? i + 1 : i - 3)) : (cols === 3 && order.length % 3 === 1 && i === order.length - 1 ? 1 : i % cols);
    const colL = pad + (wide ? (c ? first + (c - 1) * colW : 0) : c * colW), colR = colL + colW;
    const inner = [m.ew[0] / 2, m.ew[1] / 2], over = [m.ew[0] / 2, m.ew[1] / 2];
    const hasP = [false, false];
    for (const p of info.pItems) { hasP[p.side] = true; inner[p.side] = Math.max(inner[p.side], p.w / 2); over[p.side] = Math.max(over[p.side], p.w / 2); }
    // On non-solo, press shadows aren't viewport-clamped, so include their overhang when sizing the column beam
    if (!m.big) for (const s of info.sItems) over[s.side] = Math.max(over[s.side], s.w / 2 + (s.side ? SX : -SX));

    const maxL = solo ? Math.min(alone() ? 360 : 270, colW / 2 - 70) : Math.min(few ? 150 : 128, colW / 2 - 64);
    const fitColL = (colW - GAP - over[0] - over[1]) / 2;
    const fitViewL = (W - 12 - over[0] - over[1]) / 2;
    // Keep opposite sides of the same beam separated (never squash long names on opposite sides into each other)
    const sepL = (inner[0] + inner[1] + GAP) / (2 * Math.cos(info.to));
    const targetL = Math.max(fitColL, Math.min(sepL, fitViewL));
    m.tL = Math.max(38, Math.min(maxL, targetL));

    const loCol = colL + GAP / 2 + over[0] + m.tL, hiCol = colR - GAP / 2 - over[1] - m.tL;
    const loView = 6 + over[0] + m.tL, hiView = W - 6 - over[1] - m.tL;
    const prefX = colL + colW / 2 - (wide && !few && c ? 12 : 0);
    let tx = loCol <= hiCol ? Math.max(loCol, Math.min(hiCol, prefX)) : (loCol + hiCol) / 2;
    if (loView <= hiView) tx = Math.max(loView, Math.min(hiView, tx));
    m.tx = tx;

    const capH = solo ? 6 : m.capH;
    m.from = above[c];
    let ty = (above[c] ? above[c] + 12 : (wide ? 12 : 26)) + capH + Math.sin(MAX) * m.tL * .92;
    for (let pass = 0; pass < 30; pass++) {
      const bs = boxes(m, m.tx, ty, m.tL);
      let push = 0;
      for (const b of bs) {
        if (b[1] < GAP / 2) push = Math.max(push, GAP / 2 - b[1]);
        for (const o of placed) {
          if (b[0] < o[2] + GAP && o[0] < b[2] + GAP && b[1] < o[3] + GAP && o[1] < b[3] + GAP) {
            push = Math.max(push, o[3] + GAP - b[1]);
          }
        }
      }
      if (!push) break;
      ty += push;
    }
    const finalBoxes = boxes(m, m.tx, ty, m.tL);
    m.ty = ty;
    above[c] = ty;
    for (const b of finalBoxes) { placed.push(b); if (b[3] > maxY) maxY = b[3]; }
  });

  for (const m of M) if (!m.on) { m.ty = -260; m.from = -400; }
  stage.style.height = Math.ceil(Math.max(Math.max(maxY, solo ? 300 : 0) + (solo ? 34 : 14), alone() ? innerHeight - stage.offsetTop - $('#show').offsetTop : 0)) + 'px';
  if (snap) for (const m of M) { m.x = m.tx; m.y = m.ty; m.L = m.tL; m.f = m.from; }
}

const line = (el, x1, y1, x2, y2) => { el.setAttribute('x1', x1); el.setAttribute('y1', y1); el.setAttribute('x2', x2); el.setAttribute('y2', y2); };
function rig(o, x, y, top, L, a, s, lens) { // wire, bent beam, two threads; returns the thread tops
  const ca = Math.cos(a), sa = Math.sin(a), k = 18;
  line(o.wire, x, top, x, y);
  const px = x - sa * k / 2, py = y + ca * k / 2; // the beam arches up to where the wire holds it
  const e = [[px - L * ca, py - L * sa], [px + L * ca, py + L * sa]];
  o.beam.setAttribute('d', `M${e[0]}Q${[px + sa * k, py - ca * k]} ${e[1]}`);
  e.forEach((p, i) => line(o.th[i], p[0], p[1], p[0] + Math.sin(s) * lens[i], p[1] + Math.cos(s) * lens[i]));
  return e;
}
function draw() {
  for (const m of M) {
    const show = m.y > -240, { rowH, shH, drop, big } = m; m.g.style.display = m.w.style.display = show ? '' : 'none';
    m.cap.hidden = !show; m.ends.forEach(e => e.hidden = !show); for (const p of m.plates.values()) p.el.hidden = !show; if (!show) continue;
    const n = [0, 0], q = [0, 0], pItems = [], sItems = [];
    for (const p of m.plates.values()) { const side = p.c.s > 0 ? 1 : 0; n[side]++; pItems.push({ side, slot: p.slot, w: p.el._w, h: p.el._h || rowH - 4 }); }
    for (const p of m.press.values()) { const side = p.c.s > 0 ? 1 : 0; q[side]++; sItems.push({ side, slot: p.slot, w: p.w }); }
    const e0 = rigPts(m.x, m.y, m.L, m.a), f0 = rigPts(m.x + SX, m.y + SY, m.L, m.b);
    const { pPast, sPast } = intraClear(m, e0, f0, pItems, sItems);
    const e = rig(m.ob, m.x, m.y, m.f, m.L, m.a, m.s, n.map((k, i) => k ? drop + pPast[i] + (k - 1) * rowH : drop - 8));
    const f = rig(m.sh, m.x + SX, m.y + SY, m.f, m.L, m.b, m.s * .6, q.map((k, i) => k ? drop + sPast[i] + (k - 1) * (shH + 4) : 0));
    m.sh.th.forEach((l, i) => l.style.display = q[i] ? '' : 'none');
    e.forEach((p, i) => {
      const len = drop - 8; m.hooks[i].style.display = n[i] ? 'none' : ''; m.hooks[i].setAttribute('cx', p[0] + Math.sin(m.s) * len); m.hooks[i].setAttribute('cy', p[1] + Math.cos(m.s) * len + 3);
      const w = big ? 26 : 15; m.ends[i].style.transform = `translate(${p[0] + Math.sin(m.s) * w - m.ew[i] / 2}px,${p[1] + w - (big ? 12 : 9)}px)`;
    });
    m.cap.style.transform = `translate(${Math.min(m.x + 12, W - m.capW - 8)}px,${m.y - m.capH - Math.sin(MAX) * m.L * .86 - 2}px)`;
    const deg = -m.s * 180 / Math.PI;
    for (const p of m.plates.values()) {
      const side = p.c.s > 0 ? 1 : 0, end = e[side], r = drop + pPast[side] + p.slot * rowH;
      p.el.style.transform = `translate(${end[0] + Math.sin(m.s) * r + p.ox - p.el._w / 2}px,${end[1] + Math.cos(m.s) * r + p.oy - rowH / 2 + 8}px) rotate(${deg}deg)`;
    }
    for (const p of m.press.values()) {
      const side = p.c.s > 0 ? 1 : 0, end = f[side], r = drop + sPast[side] + p.slot * (shH + 4), w = p.w, x = end[0] + Math.sin(m.s * .6) * r + p.ox;
      p.el.setAttribute('transform', `translate(${pressX(big, x, w)} ${end[1] + r + p.oy}) rotate(${deg * .6})`);
      const [rect, text] = p.el.children; rect.setAttribute('x', -w / 2); rect.setAttribute('y', -shH / 2); rect.setAttribute('width', w); rect.setAttribute('height', shH); text.setAttribute('y', 5);
    }
  }
}
function settle() { // jump to rest
  for (const m of M) { m.x = m.tx; m.y = m.ty; m.L = m.tL; m.f = m.from; m.a = m.to; m.b = m.bto; m.v = m.bv = m.s = m.sv = 0; for (const p of [...m.plates.values(), ...m.press.values()]) p.ox = p.oy = 0; } draw(); point(); }

let raf = 0, then = 0;
function wake() { if (!ready) return; if (calm.matches || document.hidden) return settle(); if (!raf) { then = performance.now(); raf = requestAnimationFrame(step); } }
function step(now) {
  let busy = false; const dt = Math.min(.032, (now - then) / 1000) || .016; then = now;
  for (const m of M) {
    const ease = 1 - Math.exp(-dt * 6.5), dx = m.tx - m.x;
    m.x += dx * ease; m.y += (m.ty - m.y) * ease; m.L += (m.tL - m.L) * ease; m.f += (m.from - m.f) * ease;
    const v0 = m.v;
    m.v += (-24 * (m.a - m.to) - 2.7 * m.v) * dt; m.a += m.v * dt;
    m.bv += (-24 * (m.b - m.bto) - 2.7 * m.bv) * dt; m.b += m.bv * dt;
    m.sv += (-34 * m.s - 2.4 * m.sv) * dt - (m.v - v0) * .55 + dx * ease * .004; m.s = Math.max(-.5, Math.min(.5, m.s + m.sv * dt));
    let moving = Math.abs(dx) + Math.abs(m.ty - m.y) + Math.abs(m.tL - m.L) > .2 || Math.abs(m.v) + Math.abs(m.bv) + Math.abs(m.sv) > .0015 || Math.abs(m.a - m.to) + Math.abs(m.b - m.bto) > .0008;
    const off = Math.exp(-dt * 8);
    for (const p of [...m.plates.values(), ...m.press.values()]) { p.ox *= off; p.oy *= off; if (Math.abs(p.ox) + Math.abs(p.oy) > .3) moving = true; }
    busy = busy || moving;
  }
  draw(); point();
  raf = busy ? requestAnimationFrame(step) : 0; if (!busy) settle();
}

/* ---------- wall text, call list, replay strip ---------- */
const list = $('#list'), rows = [...list.children], more = $('#more'); let open = false;
const mine = r => (!state.topic || r.dataset.topic === state.topic) && (!state.person || r.dataset.who === state.person);
const heading = $('#focus h1'), facts = $('#facts'), back = $('#back'), next = $('#next');
const names = l => l.map(c => D.topics[c.t].label).join(' and ');
function words() { // the buttons are permanent, so a click or keyboard focus survives a running replay
  const past = state.day < LAST, now = nice(D.days[state.day]), v = votes(state.day), t = state.topic, plain = !t && !state.person && !past;
  const lines = [], since = l => l.filter(r => !past || r.dataset.d <= D.days[state.day]).length, plural = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  if (t) {
    heading.textContent = D.topics[t].label;
    lines.push(['us', D.topics[t].who + ': ' + count(tally(v.people, t), t)], ['press', 'Press: ' + count(tally(v.press, t), t)]);
  } else if (state.person) {
    const who = D.people[state.person], on = v.people.filter(c => c.p === state.person), led = on.filter(c => lean(tally(v.people, c.t)));
    const against = led.filter(c => lean(tally(v.people, c.t)) !== c.s);
    heading.textContent = who.name; if (who.firm !== who.name) lines.push(['', who.firm]);
    lines.push(['', `${plural(since(rows.filter(mine)), 'call')} on ${plural(on.length, 'topic')} ${past ? 'by ' + now : 'in the last 30 days'}.`]);
    if (led.length) lines.push(['', against.length ? `Against the majority on ${names(against)}.` : `With the majority on ${names(led)}.`]);
  } else if (past) { heading.textContent = now; lines.push(['', `${plural(since(rows), 'call')} since ${nice(D.days[0])}.`]); }
  facts.replaceChildren(...lines.map(([cls, text]) => make('p', cls, text)));
  const label = t || state.person ? 'Show all seven topics' : 'Back to latest'; if (back.textContent !== label) back.textContent = label;
  next.hidden = !t; if (t) next.textContent = 'Next: ' + D.topics[after(t)].label;
  $('#focus').hidden = plain; $('#today').hidden = !plain;
  if (said.dataset.t !== (t || '')) { said.dataset.t = t || ''; said.replaceChildren(...(t ? proof(t) : [])); said.querySelectorAll('.plate').forEach(cut); }
}
const said = $('#said');
function proof(t) { // the newest quote behind today's lean, a person's before an outlet's, copied from the list below
  const v = votes(LAST), side = lean(tally(v.people, t));
  for (const c of [...v.people.filter(c => c.t === t).sort((a, b) => (b.s === side) - (a.s === side) || b.d.localeCompare(a.d)), ...v.press.filter(c => c.t === t).reverse()]) {
    const r = rows.find(r => r.dataset.topic === t && r.dataset.who === c.p && $('blockquote', r).textContent === `“${c.q}”`); if (!r) continue;
    const n = make('div', r.className); n.append(...[...r.children].map(x => x.cloneNode(true))); return [n];
  }
  return [];
}
const after = t => TOPICS[(TOPICS.indexOf(t) + 1) % TOPICS.length];
back.onclick = () => { if (state.topic || state.person) return go(''); scrub(LAST); $('#today h1').focus({ preventScroll: true }); };
next.onclick = () => go(after(state.topic));
function filter() {
  const all = !state.topic && !state.person, keep = rows.filter(r => mine(r)), cap = all && !open ? 14 : Infinity;
  rows.forEach(r => r.hidden = true); keep.slice(0, cap).forEach(r => r.hidden = false);
  more.hidden = !(all && !open && keep.length > 14);
  $('#calls-title').textContent = state.topic ? `Calls on ${D.topics[state.topic].label}` : state.person ? `Calls from ${D.people[state.person].name}` : 'The calls and their sources';
  list.classList.toggle('one', !!state.topic);
  const s = $('#sides'); s.hidden = !state.topic; s.replaceChildren();
  if (state.topic) [1, 0].forEach(i => { const d = make('div'), long = D.topics[state.topic].long[i], cut = long.indexOf(':'); d.append(make('b', '', D.topics[state.topic].side[i])); if (cut > 0) d.append(make('span', '', long.slice(cut + 2).replace(/^./, x => x.toUpperCase()) + '.')); s.append(d); });
  document.querySelectorAll('#roster .plate').forEach(b => b.setAttribute('aria-pressed', b.dataset.person === state.person));
  $('#roster').hidden = !!state.topic;
  rows.filter(r => !r.hidden).forEach(r => { const b = $('.plate', r); if (b) cut(b); });
}
function strip() {
  const el = $('#ticks'), w = el.clientWidth, h = 46, mid = h / 2, gap = (w - 14) / LAST; el.replaceChildren();
  const per = D.days.map(d => [0, 0]); for (const r of rows) if (mine(r)) { const i = D.days.indexOf(r.dataset.d); if (i >= 0) per[i][r.dataset.s > 0 ? 0 : 1]++; }
  const bw = Math.max(2, Math.min(14, gap - 3)), bar = (cls, i, y, height) => height && el.append(svg('rect', { class: cls + (i > state.day ? ' late' : ''), x: 7 + i * gap - bw / 2, width: bw, y, height }));
  if (!state.topic && !state.person) { const u = 38 / Math.max(4, ...per.map(([p, m]) => p + m)); return per.forEach(([p, m], i) => bar('n', i, h - 4 - (p + m) * u, (p + m) * u)); }
  const u = (mid - 2) / Math.max(4, ...per.flat()); per.forEach(([p, m], i) => { bar('p', i, mid - 1 - p * u, p * u); bar('m', i, mid + 1, m * u); });
}
let timer = 0;
function setDay(i) { state.day = i; day.value = i; $('#date').textContent = nice(D.days[i]); day.setAttribute('aria-valuetext', nice(D.days[i])); hang(); words(); strip(); }
function stop() { clearInterval(timer); timer = 0; $('#play').textContent = state.day < LAST ? 'Resume' : 'Replay 30 days'; }
function run(ms) { clearInterval(timer); let i = state.day === LAST ? 0 : state.day; setDay(i); timer = setInterval(() => { if (++i > LAST) return stop(); setDay(i); }, ms); }
const hold = () => { if (!wall.style.minHeight) wall.style.minHeight = wall.offsetHeight + 'px'; }; // shorter text must not pull the beams up
$('#play').onclick = () => { if (timer) return stop(); hold(); run(300); $('#play').textContent = 'Pause'; };
const scrub = i => { hold(); state.day = i; stop(); setDay(i); if (i === LAST) stop(); };
day.oninput = () => scrub(+day.value);
day.addEventListener('pointerdown', e => { const r = day.getBoundingClientRect(); scrub(Math.round(Math.max(0, Math.min(1, (e.clientX - r.left - 7) / (r.width - 14))) * LAST)); }); // iPhone ignores taps on the track
more.onclick = () => { const next = rows.filter(r => !r.hidden).length; open = true; filter(); $('a', rows[next])?.focus({ preventScroll: true }); };
$('.brand').onclick = () => { kept = 0; };

/* ---------- moving between views: #fed, #ed-yardeni ---------- */
const go = id => { if (('#' + id) === location.hash || (!id && !location.hash)) return apply(); location.hash = id; };
let kept = 0;
function apply(first) {
  const id = location.hash.slice(1); if (id === 'how' && !first) return;
  if (!first && state.tour) endTour();
  const was = state.topic || state.person; if (!was && !first) kept = scrollY;
  state.topic = Object.hasOwn(D.topics, id) ? id : null; state.person = Object.hasOwn(D.people, id) ? id : null;
  if (!first) { state.day = LAST; stop(); wall.style.minHeight = ''; }
  hide(); setDay(state.day); words(); layout(first); filter();
  if (!first) scrollTo({ top: state.topic || state.person ? 0 : kept, behavior: 'instant' });
  document.title = (state.topic ? D.topics[id].label + ', ' : state.person ? D.people[id].name + ', ' : '') + 'The Strategist Signal';
  if (!first) $(state.topic || state.person ? '#focus h1' : '#today h1').focus({ preventScroll: true }); // say where we are, and keep the keyboard here
}
addEventListener('hashchange', () => apply());
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (state.tour) skip(); else if (state.topic || state.person) go(''); });
document.addEventListener('click', e => { const b = e.target.closest('[data-person],[data-topic].cap'); if (!b || b.disabled) return; const id = b.dataset.person || b.dataset.topic; go(state.person === id || state.topic === id ? '' : id); });

/* ---------- the tour: one beam fills up while it is explained, then the rest come down ---------- */
const guide = $('#tour'), arrow = $('#arrow'), roomy = () => innerWidth >= 900; // with room, the card hangs between the two sides
let drip = 0, card = null;
const PLAIN = { fed: 'Dovish means leaning toward lower rates, hawkish toward high rates.', inflation: 'Sticky means prices are slow to calm down.', equities: 'Bullish means expecting prices to rise, bearish to fall.' }; // the other topics' words explain themselves
const say = () => { // every step's words, from the day's own votes
  const T = D.topics[D.feature], v = votes(LAST), p = tally(v.people, D.feature), s = tally(v.press, D.feature), who = T.who.toLowerCase(), n = v => v[0] + v[1];
  const on = v => `on the ${word(D.feature, lean(v)).toLowerCase()} side`;
  const few = n(p) < 3, open = matchMedia('(pointer: coarse)').matches ? 'Tap' : 'Click';
  return [
    ['A daily tracker of what market strategists think', `It follows ${Object.keys(D.people).length} strategists and research firms on rates, the economy and commercial real estate (CRE). Every opinion links to its source.`],
    ['Names hang on the side they argued', lean(p) ? `${Math.max(...p)} of the ${n(p)} ${who} with a view on ${T.label.replace('Inflation', 'inflation')} are ${on(p)}, so it sinks.` : few ? `Only ${n(p)} ${n(p) === 1 ? who.slice(0, -1) + ' has' : who + ' have'} spoken on ${T.label}, too few to tip the beam.` : `On ${T.label}, ${who} are split ${p[0]} to ${p[1]}, so the beam stays level.`, PLAIN[D.feature]],
    ['The pale beam is the press', (lean(s) ? `${Math.max(...s)} of ${n(s)} news outlets are ${on(s)}` : 'News outlets have no clear lean here') + (lean(p) * lean(s) < 0 ? `. Crossed beams mean they disagree with the ${who}.` : `. If the beams cross, they disagree with the ${who}.`)],
    ['Now open one', `There are ${TOPICS.length} topics. ${open} ${T.label} to read who said what, in their own words.`],
  ][state.tour - 1];
};
function tour(at) {
  const was = state.tour; state.tour = at; clearInterval(drip);
  document.body.classList.toggle('alone', alone()); document.body.dataset.tour = at;
  const v = votes(LAST), all = k => v[k].filter(c => c.t === D.feature).length;
  state.up = { people: at > 1 ? Infinity : 0, press: at > 2 ? Infinity : 0 };
  const filling = !calm.matches && at > was && { 2: 'people', 3: 'press' }[at]; // names go up one at a time, but only on the way forward
  if (filling) { state.up[filling] = 0; drip = setInterval(() => { if (++state.up[filling] >= all(filling)) { state.up[filling] = Infinity; clearInterval(drip); } hang(); }, filling === 'people' ? 380 : 220); }
  const [title, text, means] = say();
  $('h2', guide).textContent = title; $('p', guide).textContent = text; $('.means', guide).textContent = means || ''; $('.means', guide).hidden = !means;
  $('#tour-next').textContent = at === 4 ? 'Open ' + D.topics[D.feature].label : 'Next'; $('#tour-back').hidden = at === 1; $('#tour-skip').textContent = at === 4 ? 'Close' : 'Skip'; $('#tour-at').textContent = `${at} of 4`;
  guide.hidden = false; hang();
  if (was !== at && (!was || at === 4 || was === 4)) { layout(!was); strip(); if (!was) settle(); else wake(); }
  place(); point();
}
function endTour() { state.tour = 0; clearInterval(drip); guide.hidden = true; document.body.classList.remove('alone'); delete document.body.dataset.tour; point(); }
function skip() { const cut = alone(); endTour(); if (cut) { hang(); layout(true); strip(); settle(); } $('#today h1').focus({ preventScroll: true }); }
function openTour() {
  if (location.hash) history.pushState(null, '', location.pathname + location.search);
  state.topic = state.person = null; state.day = LAST; stop(); wall.style.minHeight = ''; hide(); endTour(); setDay(LAST); filter(); tour(1);
  document.title = 'The Strategist Signal'; scrollTo(0, 0); $('#tour-title').focus({ preventScroll: true });
}
function place() { // centered, then moved only as far as it must to leave its subject in view
  if (!state.tour) return;
  const w = guide.offsetWidth, h = guide.offsetHeight, vw = document.documentElement.clientWidth, vh = innerHeight, m = M[0], top = stage.getBoundingClientRect().top;
  let x = (vw - w) / 2, y = (vh - h) / 2;
  if (alone() && roomy()) y = Math.max(y, top + m.ty + 96);
  else if (state.tour === 4) {
    const cx = Math.min(m.tx + 12, W - m.capW - 8), cy = top + m.ty - m.capH - Math.sin(MAX) * m.tL * .86 - 2;
    if (roomy()) { if (x < cx + m.capW + 90 && y < cy + m.capH + 20 && y + h > cy - 20) x = cx + m.capW + 90 + w < vw - 12 ? cx + m.capW + 90 : Math.max(12, cx - 90 - w); }
    else y = cy - h - 52;
  } else if (!roomy() && state.tour > 1) y = vh - h - 12;
  y = Math.max(8, Math.min(vh - h - 12, y));
  card = { l: x, t: y, r: x + w, b: y + h }; guide.style.transform = `translate(${x}px,${y}px)`;
}
function point() { // the arrow, from the card to the real thing
  const at = state.tour, m = M[0]; arrow.classList.toggle('on', at > 0); if (!at || !card) return;
  const string = $('line', arrow), hung = alone() && roomy(), top = stage.getBoundingClientRect().top; string.style.display = hung ? '' : 'none';
  if (hung) line(string, m.x, top + m.y, m.x, card.t); // the card is part of the sculpture
  const v = votes(LAST), kind = at === 2 ? 'people' : 'press', t = tally(v[kind], D.feature), side = t[0] > t[1] ? 1 : -1;
  const els = at === 4 ? [m.cap] : at === 1 || state.up[kind] !== Infinity ? [] : [...(at === 2 ? m.plates : m.press).values()].filter(q => q.c.s === side).map(q => q.el);
  let b = els.map(e => e.getBoundingClientRect()); if (at === 3 && hung && b.some(r => r.left < card.r + 24 && r.right > card.l - 24)) b = b.sort((p, q) => p.width - q.width).slice(0, 1); // a long outlet name leaves no room, so aim at the shortest
  const T = b.length && { l: Math.min(...b.map(r => r.left)), r: Math.max(...b.map(r => r.right)), t: Math.min(...b.map(r => r.top)), b: Math.max(...b.map(r => r.bottom)) };
  arrow.classList.toggle('aim', !!T); if (!T) return;
  const mid = (a, b) => (a + b) / 2, within = (v, a, b) => Math.max(a, Math.min(b, v)); let a, z;
  if (T.r + 24 < card.l || T.l - 24 > card.r) { const left = T.r < card.l, y = mid(T.t, T.b); a = [left ? card.l : card.r, within(y, card.t + 26, card.b - 26)]; z = [left ? T.r + 9 : T.l - 9, y]; }
  else if (T.b > card.t - 20 && T.t < card.b + 20) return arrow.classList.remove('aim'); // no room to point without crossing it
  else { const up = T.b < card.t, x = mid(T.l, T.r); a = [within(x, card.l + 30, card.r - 30), up ? card.t : card.b]; z = [x, up ? T.b + 9 : T.t - 9]; }
  const d = Math.hypot(z[0] - a[0], z[1] - a[1]) || 1, u = [(z[0] - a[0]) / d, (z[1] - a[1]) / d], n = [-u[1], u[0]], e = [z[0] - u[0] * 15, z[1] - u[1] * 15];
  $('.shaft', arrow).setAttribute('d', `M${a}L${e}`); $('.head', arrow).setAttribute('d', `M${z}L${[e[0] + n[0] * 11, e[1] + n[1] * 11]}L${[e[0] - n[0] * 11, e[1] - n[1] * 11]}Z`);
}
$('#tour-next').onclick = () => state.tour === 4 ? go(D.feature) : tour(state.tour + 1);
$('#tour-back').onclick = () => { tour(state.tour - 1); if (state.tour === 1) $('#tour-next').focus({ preventScroll: true }); };
$('#tour-skip').onclick = skip;
$('header [href="#how"]').onclick = e => { e.preventDefault(); openTour(); };
document.addEventListener('click', e => { if (state.tour === 4 && !e.target.closest('#tour,.cap,.plate')) endTour(); });

/* ---------- touch and breeze ---------- */
const tip = $('#tip');
function hide() { tip.hidden = true; }
function quote(el) {
  const m = M.find(m => m.plates.get(el.dataset.person)?.el === el); if (!m) return hide(); const c = m.plates.get(el.dataset.person).c;
  tip.replaceChildren(document.createTextNode(`“${c.q}”`), make('small', '', `${c.o}, ${nice(c.d)}`)); tip.hidden = false; el.setAttribute('aria-describedby', 'tip');
  const r = el.getBoundingClientRect(), x = Math.max(12, Math.min(innerWidth - tip.offsetWidth - 12, r.left + r.width / 2 - tip.offsetWidth / 2)), y = r.top - tip.offsetHeight - 10;
  tip.style.transform = `translate(${x}px,${y < 8 ? r.bottom + 10 : y}px)`;
}
stage.addEventListener('pointerover', e => { const b = e.target.closest('.plate'); if (b && e.pointerType === 'mouse') quote(b); else hide(); });
stage.addEventListener('pointerleave', hide);
stage.addEventListener('focusin', e => { if (e.target.matches('.plate:focus-visible')) quote(e.target); }); stage.addEventListener('focusout', hide);
stage.addEventListener('pointermove', e => {
  if (e.pointerType !== 'mouse' || calm.matches || e.target.closest('.plate,.cap')) return;
  const r = stage.getBoundingClientRect(), x = e.clientX - r.left, y = e.clientY - r.top;
  for (const m of M) if (m.on && Math.abs(x - m.x) < m.L + 60 && y > m.y - 40 && y < m.y + 200) { const f = Math.max(-30, Math.min(30, e.movementX)); m.sv += f * .006; m.v += Math.max(-20, Math.min(20, e.movementY)) * Math.sign(x - m.x) * .0035; wake(); }
});
let sy = scrollY;
addEventListener('scroll', () => { const dy = Math.max(-40, Math.min(40, scrollY - sy)); sy = scrollY; const at = document.activeElement; if (at.matches('#stage .plate:focus-visible')) quote(at); else hide(); if (calm.matches) return;
  for (const m of M) if (m.on) { m.sv += dy * .003 * (m.x > W / 2 ? 1 : -1); m.v += dy * .0012; } if (scrollY < stage.offsetTop + stage.offsetHeight) wake(); }, { passive: true });
addEventListener('scroll', () => { if (state.tour) { place(); point(); } }, { passive: true });

/* ---------- start ---------- */
document.body.classList.add('live'); $('#replay').hidden = false;
const seen = new Set(D.calls.filter(c => c.now).map(c => c.p));
for (const id in D.people) if (seen.has(id)) $('#roster').append(plate(id));
$('#from').textContent = 'Calls per day since ' + nice(D.days[0]);
const recut = () => { document.querySelectorAll('#roster .plate,#said .plate').forEach(cut); };
hang(); apply(true); recut(); ready = true; settle();
if (!location.hash) openTour(); // a link straight to a topic skips it
const fit = () => { recut(); layout(true); filter(); strip(); place(); settle(); };
const font = $('#font'); new Promise(r => { if (font.sheet && font.media === 'all') r(); font.addEventListener('load', r); }).then(() => document.fonts.load('600 15px "Familjen Grotesk"')).then(fit, () => {});
let rw = innerWidth; addEventListener('resize', () => { if (innerWidth === rw) return state.tour ? (layout(true), place(), settle()) : 0; rw = innerWidth; wall.style.minHeight = ''; fit(); });
