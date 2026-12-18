/* ===== Umumiy yordamchilar (barcha laboratoriyalar uchun) ===== */
const $ = id => document.getElementById(id);
const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
const fmt = x => (typeof x === "bigint" ? x : Number(x)).toLocaleString("ru-RU").replace(/[  ]/g, " ");
const fmtPct = (p, d = 2) => (p * 100).toFixed(d) + "%";
const SUP = "⁰¹²³⁴⁵⁶⁷⁸⁹", SUB = "₀₁₂₃₄₅₆₇₈₉";
const sup = s => String(s).replace(/[\d-]/g, d => d === "-" ? "⁻" : SUP[d]);
const sub = s => String(s).replace(/[\d-]/g, d => d === "-" ? "₋" : SUB[d]);
const gcd = (a, b) => b ? gcd(b, a % b) : Math.abs(a);
const gcdB = (a, b) => { a = a < 0n ? -a : a; while (b) [a, b] = [b, a % b]; return a; };
function factB(n) { let r = 1n; for (let i = 2n; i <= BigInt(n); i++) r *= i; return r; }
function binomB(n, k) {
  if (k < 0 || k > n) return 0n;
  k = Math.min(k, n - k); let r = 1n;
  for (let i = 1; i <= k; i++) r = r * BigInt(n - k + i) / BigInt(i);
  return r;
}
/* Fisher–Yates (rnd: 0..1 qaytaruvchi funksiya) — sort(() => Math.random() − .5) teng taqsimlamaydi */
function shuffle(a, rnd = Math.random) { for (let i = a.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); [a[i], a[j]] = [a[j], a[i]]; } return a; }
/* Katta sonni qisqa ko'rinishda: 12 345 yoki 1,23·10¹⁸ */
function big(x, lim = 15) {
  if (typeof x !== "bigint" && !Number.isFinite(x)) return x > 0 ? "∞" : x < 0 ? "−∞" : "—";
  const s = typeof x === "bigint" ? (x < 0n ? -x : x).toString() : BigInt(Math.round(Math.abs(x))).toString();
  if (s.length <= lim) return fmt(x);
  return (x < 0 ? "−" : "") + s[0] + "," + s.slice(1, 3) + "·10" + sup(s.length - 1);
}
function niceTicks(max, n = 5) {
  if (!(max > 0)) return { top: 1, step: .2 };
  const raw = max / n, mag = 10 ** Math.floor(Math.log10(raw)), f = raw / mag;
  const step = (f <= 1 ? 1 : f <= 2 ? 2 : f <= 5 ? 5 : 10) * mag;
  return { top: Math.ceil(max / step - 1e-9) * step, step };
}

/* ===== DOM yamash: innerHTML o'rniga mavjud elementlarni yangilash =====
   Elementlar saqlanib qolgani uchun CSS o'tishlari (rang, shaffoflik) silliq ishlaydi.
   data-pk atributli bolalar kalit bo'yicha, qolganlari tartib bo'yicha moslashtiriladi. */
const sameKind = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName;
const keyOf = n => n.nodeType === 1 ? n.getAttribute("data-pk") : null;
function morphNode(a, b) {
  if (a.nodeType !== 1) { if (a.nodeValue !== b.nodeValue) a.nodeValue = b.nodeValue; return; }
  for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name);
  for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value);
  morphChildren(a, b);
}
function morphChildren(a, b) {
  const old = [...a.childNodes], keyed = new Map(), plain = [];
  old.forEach(n => { const k = keyOf(n); if (k) keyed.set(k, n); else plain.push(n); });
  let pi = 0;
  const res = [...b.childNodes].map(nb => {
    const k = keyOf(nb); let on = null;
    if (k) { on = keyed.get(k) || null; keyed.delete(k); }
    else { while (pi < plain.length && !sameKind(plain[pi], nb)) pi++; on = pi < plain.length ? plain[pi++] : null; }
    if (on && sameKind(on, nb)) { morphNode(on, nb); return on; }
    return nb;
  });
  const keep = new Set(res);
  old.forEach(n => { if (!keep.has(n)) n.remove(); });
  res.forEach((n, i) => { const cur = a.childNodes[i]; if (cur !== n) a.insertBefore(n, cur || null); });
}
function patch(el, html) {
  if (!el.firstChild) { el.innerHTML = html; return; }
  const tmp = el.cloneNode(false); tmp.removeAttribute("id"); tmp.innerHTML = html;
  morphChildren(el, tmp);
}

/* Tooltip: wrap — position:relative konteyner */
function tipper(wrap, tip) {
  return {
    show(e, text) {
      const r = wrap.getBoundingClientRect();
      tip.style.left = (e.clientX - r.left + wrap.scrollLeft) + "px";
      tip.style.top = (e.clientY - r.top) + "px";
      tip.textContent = text; tip.style.opacity = 1;
    },
    hide() { tip.style.opacity = 0; }
  };
}
/* Ustunli diagramma. o: {labels, values, sel, W, H, yfmt, xlabel, cls(i), extra(x,y,geom)} */
function barChart(svg, o) {
  const W = o.W || 760, H = o.H || 280, L = o.L || 54, R = 12, T = 14, B = o.xlabel ? 38 : 26;
  const cw = W - L - R, ch = H - T - B, k = o.values.length, bw = cw / Math.max(1, k);
  const vmax = o.values.map(Number).filter(isFinite).reduce((m, v) => v > m ? v : m, o.ymin || 0);
  const { top, step } = niceTicks(vmax || 1);
  const y = v => T + ch - v / top * ch, yfmt = o.yfmt || (v => fmt(+v.toPrecision(6)));
  let g = "";
  for (let v = 0; v <= top + 1e-9; v += step)
    g += `<line class="gl" x1="${L}" x2="${W - R}" y1="${y(v)}" y2="${y(v)}"/><text x="${L - 6}" y="${y(v) + 4}" text-anchor="end">${yfmt(v)}</text>`;
  const every = Math.ceil(k / (o.maxLabels || 24));
  o.values.forEach((v, i) => {
    const pad = Math.min(4, bw * .15), h = Math.max(0, y(0) - y(Number(v) || 0));
    g += `<rect data-pk="b${i}" class="bar ${i === o.sel ? "sel" : ""} ${o.cls ? o.cls(i) : ""}" data-i="${i}" x="${L + i * bw + pad}" y="${y(0) - h}" width="${Math.max(1, bw - 2 * pad)}" height="${h}" rx="2"/>`;
    if (i % every === 0 || i === o.sel)
      g += `<text data-pk="x${i}" x="${L + (i + .5) * bw}" y="${H - B + 15}" text-anchor="middle" ${i === o.sel ? 'style="fill:var(--hl);font-weight:600"' : ""}>${esc(o.labels[i])}</text>`;
  });
  g += `<line class="ax" x1="${L}" x2="${W - R}" y1="${y(0)}" y2="${y(0)}"/>`;
  if (o.xlabel) g += `<text x="${L + cw / 2}" y="${H - 3}" text-anchor="middle">${esc(o.xlabel)}</text>`;
  if (o.extra) g += o.extra({ L, T, cw, ch, bw, y, x: i => L + (i + .5) * bw, top });
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  patch(svg, g);
}

/* ===== Graf chizish va muharrir =====
   G = { pos: [[x,y],...], labels: [...], edges: [{u,v,w}], directed: bool }
   o = { nodeCls(i), edgeCls(j), edgeStyle(j), tag(i), weights: bool, W, H }
   Tugun sinflari: on, soft, hl, sel; "cur" — joriy tugun atrofida pulsatsiya.
   Qirra sinflari: on, hl, dim; "hl" qirra uchidan-uchiga "chiziladi", "rev" — teskari yo'nalishda. */
const NR = 17;
function drawGraph(svg, G, o = {}) {
  const W = o.W || 760, H = o.H || 400, mid = "ar-" + (svg.id || "g") + "-";
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  let g = `<defs>${["muted", "accent", "hl"].map(c => `<marker id="${mid}${c}" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0L10,5L0,10z" style="fill:var(--${c})"/></marker>`).join("")}</defs>`;
  if (!G.pos.length && o.empty) g += `<text class="bgtxt" x="${W / 2}" y="${H / 2}" text-anchor="middle">${esc(o.empty)}</text>`;
  const groups = {};
  G.edges.forEach((e, j) => { const key = Math.min(e.u, e.v) + "-" + Math.max(e.u, e.v); (groups[key] = groups[key] || []).push(j); });
  let labels = "";
  G.edges.forEach((e, j) => {
    const cls = o.edgeCls ? o.edgeCls(j) : "";
    const col = /\bhl\b/.test(cls) ? "hl" : /\bon\b/.test(cls) ? "accent" : "muted";
    const [x1, y1] = G.pos[e.u], [x2, y2] = G.pos[e.v];
    let d, lx, ly;
    if (e.u === e.v) {
      const grp = groups[e.u + "-" + e.u], idx = grp.indexOf(j), s = 1 + idx * .45;
      d = `M${x1 - 8},${y1 - NR + 3} C${x1 - 30 * s},${y1 - 62 * s} ${x1 + 30 * s},${y1 - 62 * s} ${x1 + 8},${y1 - NR + 3}`;
      lx = x1; ly = y1 - 52 * s;
    } else {
      const grp = groups[Math.min(e.u, e.v) + "-" + Math.max(e.u, e.v)], m = grp.length, idx = grp.indexOf(j);
      let off = m > 1 ? (idx - (m - 1) / 2) * 30 : 0;
      if (e.u > e.v) off = -off; // normal yo'nalishini bir xil qilish
      const dx = x2 - x1, dy = y2 - y1, len = Math.hypot(dx, dy) || 1, nx = -dy / len, ny = dx / len;
      const cx = (x1 + x2) / 2 + nx * off * 2, cy = (y1 + y2) / 2 + ny * off * 2;
      // uchlarni tugun chegarasigacha qisqartirish
      const a1 = Math.atan2(cy - y1, cx - x1), a2 = Math.atan2(cy - y2, cx - x2);
      const s = G.directed ? NR + 2 : NR;
      const sx = x1 + Math.cos(a1) * NR, sy = y1 + Math.sin(a1) * NR, ex = x2 + Math.cos(a2) * s, ey = y2 + Math.sin(a2) * s;
      d = `M${sx.toFixed(1)},${sy.toFixed(1)} Q${cx.toFixed(1)},${cy.toFixed(1)} ${ex.toFixed(1)},${ey.toFixed(1)}`;
      lx = (x1 + x2) / 2 + nx * off; ly = (y1 + y2) / 2 + ny * off;
    }
    const st = o.edgeStyle ? o.edgeStyle(j) : "";
    g += `<path data-pk="e${j}" class="ed ${cls}" d="${d}" ${st ? `style="${st}"` : ""} ${col === "hl" ? 'pathLength="1"' : ""} ${G.directed ? `marker-end="url(#${mid}${col})"` : ""}/><path data-pk="h${j}" class="ehit" data-e="${j}" d="${d}"/>`;
    if (o.weights && e.w !== undefined) {
      const t = String(e.w), wdt = 8 + t.length * 7;
      labels += `<g data-pk="l${j}" class="wl ${col === "hl" ? "hl" : ""}" data-e="${j}"><rect x="${lx - wdt / 2}" y="${ly - 9}" width="${wdt}" height="18" rx="4"/><text x="${lx}" y="${ly}">${esc(t)}</text></g>`;
    }
  });
  g += labels;
  G.pos.forEach(([x, y], i) => {
    const tag = o.tag ? o.tag(i) : "";
    let tx = x, ty = y - NR - 9;
    if (tag !== "" && tag !== undefined) {
      // yorliqni qirralar eng kam bo'lgan yo'nalishga qo'yish (avval tepaga)
      const angs = [];
      G.edges.forEach(e => {
        if (e.u === e.v) { if (e.u === i) angs.push(-Math.PI / 2); return; }
        const k = e.u === i ? e.v : e.v === i ? e.u : -1;
        if (k >= 0) angs.push(Math.atan2(G.pos[k][1] - y, G.pos[k][0] - x));
      });
      const cands = [-90, -45, -135, 0, 180, 45, 135, 90].map(a => a * Math.PI / 180);
      const gap = c => angs.reduce((m, a) => { let d = Math.abs(a - c) % (2 * Math.PI); if (d > Math.PI) d = 2 * Math.PI - d; return Math.min(m, d); }, Math.PI);
      // birinchi yetarlicha bo'sh (≥ 40°) yo'nalish, bo'lmasa eng bo'shi
      let best = cands.find(c => gap(c) >= 0.7);
      if (best === undefined) best = cands.reduce((b, c) => gap(c) > gap(b) ? c : b);
      const r = NR + 10;
      tx = x + Math.cos(best) * (r + (Math.abs(Math.cos(best)) > 0.3 ? 4 : 0));
      ty = y + Math.sin(best) * r + (Math.sin(best) > 0.3 ? 2 : 0);
    }
    g += `<g data-pk="n${i}" class="nd ${o.nodeCls ? o.nodeCls(i) : ""}" data-n="${i}"><circle class="halo" cx="${x}" cy="${y}" r="${NR}"/><circle cx="${x}" cy="${y}" r="${NR}"/><text x="${x}" y="${y}">${esc(G.labels[i])}</text>${tag !== "" && tag !== undefined ? `<text class="tag" x="${tx.toFixed(1)}" y="${ty.toFixed(1)}">${esc(tag)}</text>` : ""}</g>`;
  });
  patch(svg, g);
}
/* Muharrir: bo'sh joyni bosish — tugun qo'shish, ikki tugunni ketma-ket bosish — qirra,
   tugunni sudrash — joyini o'zgartirish, "O'chirish" rejimida bosish — o'chirish.
   Tugun tanlangan bo'lsa, bo'sh joyni bosish yoki Esc tanlovni bekor qiladi.
   opts: { G, redraw(), changed(), mode(): "edit"|"del", weight(): number|undefined, maxN, allowLoops, multi } */
function graphEditor(svg, opts) {
  let drag = null, sel = -1, moved = false, down = null, off = [0, 0];
  const pt = e => { const p = svg.createSVGPoint(); p.x = e.clientX; p.y = e.clientY; const q = p.matrixTransform(svg.getScreenCTM().inverse()); return [q.x, q.y]; };
  const vb = () => svg.viewBox.baseVal;
  const clamp = ([x, y]) => [Math.round(Math.max(NR + 2, Math.min(vb().width - NR - 2, x))), Math.round(Math.max(NR + 2, Math.min(vb().height - NR - 2, y)))];
  const api = { get sel() { return sel; }, clear() { sel = -1; } };
  svg.addEventListener("pointerdown", e => {
    if (e.button > 0) return;
    const G = opts.G();
    const nEl = e.target.closest("[data-n]"), eEl = e.target.closest("[data-e]");
    moved = false;
    if (nEl) {
      drag = +nEl.dataset.n; down = [e.clientX, e.clientY];
      const p = pt(e), c = G.pos[drag]; off = [c[0] - p[0], c[1] - p[1]]; // tugun barmoq ostida "sakramasligi" uchun
      try { svg.setPointerCapture(e.pointerId); } catch (_) { }
      return;
    }
    drag = null;
    if (opts.mode() === "del") {
      if (eEl) { G.edges.splice(+eEl.dataset.e, 1); sel = -1; opts.changed(); }
      return;
    }
    if (eEl) { if (opts.edgeClick) opts.edgeClick(+eEl.dataset.e); return; }
    if (sel !== -1) { sel = -1; opts.redraw(); return; } // tanlovni bekor qilish
    if (opts.noAdd) return;
    if (G.pos.length >= (opts.maxN || 26)) { if (opts.onLimit) opts.onLimit(); return; }
    G.pos.push(clamp(pt(e)));
    G.labels.push(opts.label ? opts.label(G.pos.length - 1) : String(G.pos.length));
    sel = -1; opts.changed();
  });
  svg.addEventListener("pointermove", e => {
    if (drag === null) return;
    // sudrash faqat ekranda 5 px dan ko'p siljiganda boshlanadi (bosilgan nuqtaga nisbatan)
    if (!moved && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 5) return;
    moved = true;
    const G = opts.G(), p = pt(e);
    G.pos[drag] = clamp([p[0] + off[0], p[1] + off[1]]); opts.redraw();
  });
  svg.addEventListener("pointercancel", () => { drag = null; moved = false; });
  svg.addEventListener("pointerup", () => {
    if (drag === null) return;
    const G = opts.G(), i = drag; drag = null;
    if (moved) { moved = false; if (opts.moved) opts.moved(); return; }
    if (opts.mode() === "del") {
      G.edges = G.edges.filter(e => e.u !== i && e.v !== i).map(e => ({ ...e, u: e.u > i ? e.u - 1 : e.u, v: e.v > i ? e.v - 1 : e.v }));
      G.pos.splice(i, 1); G.labels.splice(i, 1);
      if (opts.relabel) G.labels = G.pos.map((_, k) => opts.label(k));
      sel = -1; opts.changed(); return;
    }
    if (opts.nodeClick && opts.nodeClick(i)) return;
    if (sel === -1) { sel = i; opts.redraw(); return; }
    if (sel === i && !opts.allowLoops) { sel = -1; opts.redraw(); return; }
    const u = sel, v = i;
    const ex = G.edges.findIndex(e => (e.u === u && e.v === v) || (!G.directed && e.u === v && e.v === u));
    if (ex >= 0 && !opts.multi) G.edges.splice(ex, 1);
    else G.edges.push({ u, v, w: opts.weight ? opts.weight() : undefined });
    sel = -1; opts.changed();
  });
  document.addEventListener("keydown", e => { if (e.key === "Escape" && sel !== -1) { sel = -1; opts.redraw(); } });
  return api;
}
/* Takrorlanmaydigan yorliq: LET(0), LET(1), … dan birinchi bo'shi */
const freeLet = labels => { const used = new Set(labels); for (let k = 0; ; k++) if (!used.has(LET(k))) return LET(k); };
/* Doira bo'ylab joylashtirish */
function circlePos(n, W = 760, H = 400, r) {
  r = r || Math.min(W, H) / 2 - 40;
  return Array.from({ length: n }, (_, i) => [W / 2 + r * Math.cos(-Math.PI / 2 + 2 * Math.PI * i / n), H / 2 + r * Math.sin(-Math.PI / 2 + 2 * Math.PI * i / n)].map(v => Math.round(v)));
}
const LET = i => i < 26 ? String.fromCharCode(65 + i) : "N" + i;
function adjList(G) {
  const A = G.pos.map(() => []);
  G.edges.forEach((e, j) => { A[e.u].push({ v: e.v, w: e.w, j }); if (!G.directed && e.u !== e.v) A[e.v].push({ v: e.u, w: e.w, j }); });
  return A;
}
/* Qadamli animatsiya boshqaruvchisi.
   o: {count(), step(i), speed(): ms, onState(playing), scrub: <input type=range>}
   Tezlik har qadamda qayta o'qiladi — slayder darhol ta'sir qiladi. */
function player(o) {
  let i = 0, t = null;
  const sync = () => { if (o.scrub) { o.scrub.max = Math.max(1, o.count()); o.scrub.value = i; o.scrub.style.setProperty("--p", (o.count() ? i / o.count() * 100 : 0) + "%"); } };
  const tick = () => {
    api.set(i + 1);
    if (i >= o.count()) { api.stop(); return; }
    t = setTimeout(tick, Math.max(16, o.speed()));
  };
  const api = {
    get i() { return i; },
    set(k) { i = Math.max(0, Math.min(o.count(), k)); o.step(i); sync(); },
    next() { if (i < o.count()) api.set(i + 1); else api.stop(); },
    prev() { api.stop(); api.set(i - 1); },
    play() {
      if (t) return api.stop();
      if (i >= o.count()) api.set(0);
      t = setTimeout(tick, Math.min(120, o.speed())); o.onState && o.onState(true);
    },
    stop() { clearTimeout(t); t = null; o.onState && o.onState(false); },
    reset() { api.stop(); api.set(0); },
    get playing() { return !!t; }
  };
  if (o.scrub) o.scrub.addEventListener("input", () => { api.stop(); api.set(+o.scrub.value); });
  return api;
}
/* Klaviatura: Probel — ijro/pauza, ← → — qadam, Home — boshiga, End — oxiriga.
   b: { play, next, prev, reset, end } — tugma elementlari (ularning click hodisasi chaqiriladi) */
function playerKeys(b) {
  document.addEventListener("keydown", e => {
    if (e.ctrlKey || e.metaKey || e.altKey || e.defaultPrevented) return;
    const t = e.target;
    if (t.closest && t.closest("input, textarea, select, [contenteditable]")) return;
    const act = { " ": "play", ArrowRight: "next", ArrowLeft: "prev", Home: "reset", End: "end" }[e.key];
    if (!act || !b[act]) return;
    if (act === "play" && t.closest && t.closest("button")) return; // fokusdagi tugmani brauzer o'zi bosadi
    e.preventDefault(); b[act].click();
  });
}
