// Общие кусочки экрана: числа, значок ранга, графики
import { RANKS, ZONES } from './data.js';
import * as L from './logic.js';
export const $ = (q, r = document) => r.querySelector(q), $$ = (q, r = document) => [...r.querySelectorAll(q)];
export const esc = (x) => String(x).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
export const n = (x, d = 1) => (Math.round(x * 10 ** d) / 10 ** d || 0).toLocaleString('ru-RU');
export const sign = (x, d = 1) => (Math.round(x * 10 ** d) > 0 ? '+' : '') + n(x, d).replace('-', '−');
export const today = () => L.iso(new Date());
export const uid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 7);
export const plural = (k, a, b, c) => { const m = k % 100, t = k % 10; return `${k} ${m > 10 && m < 20 ? c : t === 1 ? a : t > 1 && t < 5 ? b : c}`; };
export const day = (s, year) => L.date(s).toLocaleDateString('ru-RU', { day: 'numeric', month: 'short', ...(year ? { year: 'numeric' } : {}) }).replace(' г.', '');
export const month = (s, year = 1) => L.date(s).toLocaleDateString('ru-RU', { month: 'short', ...(year ? { year: 'numeric' } : {}) }).replace(' г.', '');
export const unit = (ex) => (ex.unit === 'kg' ? 'кг' : 'раз');
export const refText = (ex, ref, x = 0) => (ex.unit !== 'kg' ? `${L.times(`${n(x)} раз`).split(' ').at(-1)} за подход${ref?.w ? ` с весом ${n(ref.w, 2)} кг` : ''}` : ref.k === 1 ? 'кг на 1 раз' : `кг на ${ref.r} раз${ref.r % 10 > 1 && ref.r % 10 < 5 && (ref.r < 10 || ref.r > 20) ? 'а' : ''}`);
export const val = (s) => { const x = parseFloat(String(s).replace(',', '.').replace(/\s/g, '')); return isFinite(x) ? x : null; };
export const wName = (ex) => (ex.one ? 'Гантель, кг' : ex.unit === 'kg' ? 'Вес, кг' : ex.id === 'pushupw' ? 'Рюкзак, кг' : ex.db ? 'Гантель, кг' : 'Доп. вес, кг');
export const inp = (x) => (x === '' || x === null || x === undefined ? '' : String(x).replace('.', ','));
export const range = ([a, b], d = 1) => (n(a, d) === n(b, d) ? n(a, d) : `${n(a, d)}–${n(b, d)}`);
const P = { gear: '<path d="M4 8h9M17 8h3M4 16h3M11 16h9"/><circle cx="15" cy="8" r="2"/><circle cx="9" cy="16" r="2"/>', x: '<path d="M6 6l12 12M18 6L6 18"/>', check: '<path d="M5 12.5l4.5 4.5L19 7.5"/>', bin: '<path d="M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13"/>', find: '<circle cx="11" cy="11" r="6.5"/><path d="M16 16l4.5 4.5"/>', back: '<path d="M15 5l-7 7 7 7"/>', down: '<path d="M6 9l6 6 6-6"/>', go: '<path d="M9 5l7 7-7 7"/>' };
export const icon = (k) => `<svg class="i" viewBox="0 0 24 24" aria-hidden="true">${P[k]}</svg>`;

// Значок ранга: тонкая линия цвета камня. Металл шестигранный, у камней больше граней, у последнего лучи
// Знаки стихий, поле 24 на 24
const GL = ['<path d="M12 4l1.8 6.2L20 12l-6.2 1.8L12 20l-1.8-6.2L4 12l6.2-1.8z" class="f"/>',
  '<path d="M3 9h11a2.6 2.6 0 1 0-2.6-2.6M3 13h15a2.6 2.6 0 1 1-2.6 2.6M3 17h7"/>',
  '<path d="M8 4c-2 3-3 4.4-3 6a3 3 0 0 0 6 0c0-1.6-1-3-3-6zM16.5 10c-2 3-3 4.4-3 6a3 3 0 0 0 6 0c0-1.6-1-3-3-6z"/>',
  '<path d="M2 10c2.5-3 5-3 7 0s4.5 3 7 0 4-2.5 6 0M2 16c2.5-3 5-3 7 0s4.5 3 7 0 4-2.5 6 0"/>',
  '<path d="M12 3c1 4 6 6 6 11.5a6 6 0 0 1-12 0c0-2.5 1.5-3.8 2.5-5.5.7 1.5 1.3 2 2 2.2C11.5 8.5 11 6 12 3z" class="f"/>',
  '<path d="M13.5 2L5 13.5h6L9.5 22 19 9.5h-6.5z" class="f"/>',
  '<path d="M12 3v18M4.2 7.5l15.6 9M19.8 7.5l-15.6 9M9.5 4.5L12 7l2.5-2.5M9.5 19.5L12 17l2.5 2.5"/>',
  '<path d="M6.5 13.5a4 4 0 0 1 .4-8 5.3 5.3 0 0 1 10-.1 4 4 0 0 1 .6 8.1zM8 17l-1.5 4M13 17l-1.5 4M18 17l-1.5 4"/>',
  '<path d="M2 20L10 5l4 7 2-3 6 11z"/><path d="M6.6 11.5l3.4-6.5 3.3 6-2 1.6-2-1.4z" class="f"/>',
  '<path d="M12 9.5a2.5 2.5 0 1 0 2.5 2.5M12 9.5c4 0 6 2 6 5M12 9.5c-4.5-.5-7 2-6.5 6M14.5 12c.5 4-2 6.5-5.5 6.5M9.5 12c-.5-4.5 2.5-7 8.5-7.5"/>',
  '<path d="M3 4h18M5 8h13M8 12h9M10 16h5M12 20h2"/>',
  '<path d="M2 20c7 0 7-12 14-13 3-.4 5 1.5 5 3.5 0 1.8-1.5 2.8-3 2.5-1.3-.3-1.8-1.5-1-2.5-4 .5-3.5 7 5 9.5z" class="f"/>',
  '<path d="M2 21l6.5-10h7L22 21z" class="f"/><path d="M12 8V3M8.5 7.5L6.5 4M15.5 7.5l2-3.5"/>',
  '<circle cx="8" cy="16" r="4.5" class="f"/><path d="M12 11.5L20 3M13 16l7-7M7.5 10.5l6-6"/>',
  '<circle cx="12" cy="12" r="3.6" class="f"/><path d="M12 1.5v5M12 17.5v5M1.5 12h5M17.5 12h5M4.6 4.6l3.5 3.5M15.9 15.9l3.5 3.5M19.4 4.6l-3.5 3.5M8.1 15.9l-3.5 3.5"/>'];
export function gem(i) { // знак ранга: чем выше, тем богаче оправа
  if (i < 0) return '<svg class="gem" viewBox="-50 -50 100 100" aria-hidden="true"><circle r="41" fill="none" stroke="#5a565c" stroke-width="2.5" stroke-dasharray="4 7"/></svg>';
  const c = RANKS[i].color, k = Math.floor(i / 5), ring = k ? `<circle r="46" fill="none" stroke="${c}" stroke-width="${k > 1 ? 4 : 2}" ${k > 1 ? 'stroke-dasharray="26.9 9.230"' : 'stroke-opacity=".55"'}/>` : '';
  return `<svg class="gem" viewBox="-50 -50 100 100" aria-hidden="true">${ring}<circle r="39" fill="${c}" fill-opacity=".16" stroke="${c}" stroke-width="2.5"/><g transform="translate(-25.2 -25.2) scale(2.1)" fill="none" stroke="${c}" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" style="--c:${c}">${GL[i]}</g></svg>`;
}
// ---------- 3D-фигура ----------
// Точки мышц в процентах картинки: tools/body-mask.py
export const PT = { front: { chest: [38.5, 23.3], front: [25.2, 19.7], side: [19.2, 21.2], bi: [21.2, 29], abs: [41.2, 37.5], quad: [36.5, 62.3] }, back: { side: [18.9, 19.9], rear: [23.7, 21.2], tri: [21.5, 29], lat: [38.8, 32.8], upper: [43.3, 21.6], ham: [39.6, 52] } };
const HAS = { front: ['chest', 'front', 'side', 'bi', 'lat', 'abs', 'quad', 'ham'], back: ['side', 'rear', 'tri', 'lat', 'upper', 'abs', 'quad', 'ham'] };
// paint: мышца → цвет. base: real живые мышцы, clay серые
export const figure = (side, paint, base = 'clay', cls = '') => `<div class="fig ${cls}"><img src="body/${side}-${base}.webp" alt="" draggable="false" decoding="async">${HAS[side].filter((z) => paint[z]).map((z) => `<i style="background-image:linear-gradient(${paint[z]},${paint[z]}),url(body/${side}-clay.webp);-webkit-mask-image:url(body/m-${side}-${z}.webp);mask-image:url(body/m-${side}-${z}.webp)"></i>`).join('')}</div>`;
export const thumb = (z) => { if (!z) return '<span class="thumb"></span>'; const side = ZONES[z][1], [x, y] = PT[side][z], big = ['quad', 'ham', 'abs', 'lat', 'chest', 'upper'].includes(z), w = big ? 128 : 190, h = w * 2.5, X = big && z !== 'quad' && z !== 'ham' ? 50 : x; return `<span class="thumb" aria-hidden="true"><span style="width:${w}px;left:${(30 - X / 100 * w).toFixed(0)}px;top:${(30 - y / 100 * h).toFixed(0)}px">${figure(side, { [z]: '#ff2a35' })}</span></span>`; };
const maps = {}; export async function hitZone(side, x, y) { // какая мышца под пальцем, x и y от 0 до 1
  if (!maps[side]) { const im = new Image(); im.src = `body/map-${side}.png`; await im.decode(); const c = document.createElement('canvas'); c.width = im.width; c.height = im.height; const g = c.getContext('2d', { willReadFrequently: true }); g.drawImage(im, 0, 0); maps[side] = { w: im.width, h: im.height, d: g.getImageData(0, 0, im.width, im.height).data }; }
  const m = maps[side], K = ['', 'chest', 'front', 'side', 'rear', 'bi', 'tri', 'lat', 'upper', 'low', 'abs', 'quad', 'ham'], cx = Math.round(x * m.w), cy = Math.round(y * m.h);
  for (let r = 0; r < 10; r++) for (let a = 0; a < (r ? 12 : 1); a++) { const px = Math.round(cx + r * Math.cos(a * Math.PI / 6)), py = Math.round(cy + r * Math.sin(a * Math.PI / 6)); if (px < 0 || py < 0 || px >= m.w || py >= m.h) continue; const z = K[Math.round(m.d[(py * m.w + px) * 4] / 16)]; if (z && z !== 'low') return z; } return '';
}

// ---------- прогноз столбиками ----------
export function bars(o, ex, sel) {
  const u = unit(ex), all = [{ m: 0, lo: o.now, hi: o.now }, ...o.months], top = Math.max(...all.map((x) => x.hi)), low = Math.min(...all.map((x) => x.lo)), base = Math.max(0, low - Math.max((top - low) * 1.6, top * .12)), H = (v) => 34 + (v - base) / (top - base || 1) * 116;
  return `<div class="bars" role="group" aria-label="Прогноз">${all.map((x) => { const a = H(x.lo), b = H(x.hi), t = x.m ? `${x.m} мес.` : o.rested ? 'Было' : 'Сейчас', v = range([x.lo, x.hi]), inner = `<b class="num">${v}</b><i style="height:${b.toFixed(0)}px">${x.hi > x.lo ? `<u style="height:${(b - a).toFixed(0)}px"></u>` : ''}</i><span>${t}</span>`; return x.m ? `<button data-a="month" data-k="${x.m}" aria-expanded="${sel === x.m}" aria-label="Через ${x.m} мес.: ${v} ${u}. Что делать">${inner}</button>` : `<div>${inner}</div>`; }).join('')}</div>`;
}

// ---------- графики ----------
let pts = [], tipText = null;
const W = 390;
function frame({ from, to, lo, hi, H, right = 52 }) { const a = L.date(from).getTime(), b = Math.max(L.date(to).getTime(), a + L.DAY * 7), top = 14, bot = 26; return { W, H, x: (d) => ((L.date(d).getTime() - a) / (b - a)) * (W - right), y: (v) => top + (1 - (v - lo) / (hi - lo || 1)) * (H - top - bot), right, a, b }; }
function months(f) {
  const a = new Date(f.a), list = []; for (let d = new Date(a.getFullYear(), a.getMonth() + 1, 1, 12); d <= f.b; d = new Date(d.getFullYear(), d.getMonth() + 1, 1, 12)) list.push(L.iso(d));
  const every = Math.ceil(list.length / 6); let g = ''; list.forEach((m, i) => { const x = f.x(m); if (i % every === 0 && x > 16 && x < W - f.right - 6) g += `<text x="${x.toFixed(1)}" y="${f.H - 5}" text-anchor="middle">${L.date(m).getMonth() === 0 ? L.date(m).getFullYear() : L.date(m).toLocaleDateString('ru-RU', { month: 'short' }).replace('.', '')}</text>`; }); return g;
}
const line = (a) => `M${a.map((p) => `${p.x.toFixed(1)} ${p.y.toFixed(1)}`).join('L')}`;
const corr = (s, key, from, to) => [from, ...L.phases(s).map((p) => p.end).filter((d) => d > from && d < to), to].map((d) => [d, L.expect(s, key, d)]).filter((x) => x[1]);
function band(s, key, f, from, to) { // план полосой, подпись прямо на ней
  const e = corr(s, key, from, to); if (e.length < 2) return ''; const [d, v] = e[0], y = f.y(v[1]) - 6;
  return `<path class="band" d="M${e.map(([d, v]) => `${f.x(d).toFixed(1)} ${f.y(v[1]).toFixed(1)}`).join('L')}L${e.slice().reverse().map(([d, v]) => `${f.x(d).toFixed(1)} ${f.y(v[0]).toFixed(1)}`).join('L')}Z"/><text x="${(f.x(d) + 6).toFixed(1)}" y="${y.toFixed(1)}" class="lit out">план</text>`;
}
export function liftChart(s, ex, span) { // твои записи: линия, подписи на самих точках
  const t = today(), { k, b } = L.refOf(s, ex.id), data = L.series(s, ex.id).map((p) => ({ ...p, v: (p.v - b) / k }));
  if (!data.length) { pts = []; return '<p class="none">Линия появится после первой записи.</p>'; }
  const back = L.addDays(t, span === 'm3' ? -90 : span === 'year' ? -365 : -3650), min = L.addDays(t, -28), from = [back, data[0].d].sort()[1] < min ? [back, data[0].d].sort()[1] : min;
  let show = data.filter((p) => p.d >= L.weekOf(from)); if (!show.length) show = data.slice(-1);
  const vs = show.map((p) => p.v), goal = s.goals[ex.id]?.to; if (goal && goal < Math.max(...vs) * 1.3) vs.push(goal);
  let lo = Math.min(...vs), hi = Math.max(...vs); const pad = Math.max((hi - lo) * .18, ex.unit === 'kg' ? ex.step * 1.4 : 2); lo = Math.max(0, lo - pad); hi += pad;
  const f = frame({ from, to: t, lo, hi, H: 220, right: 84 }); let g = '', used = [];
  ex.ranks.forEach((x, i) => { const v = (x - b) / k; if (v < lo || v > hi) return; const y = f.y(v); g += `<path d="M0 ${y.toFixed(1)}H${W - 84}" class="grid"/>`; if (used.every((u) => Math.abs(u - y) > 14)) { used.push(y); g += `<circle cx="${W - 74}" cy="${y.toFixed(1)}" r="3" fill="${RANKS[i].color}"/><text x="${W - 66}" y="${(y + 4).toFixed(1)}">${n(v)}<tspan class="dim"> ${RANKS[i].name.slice(0, 7)}</tspan></text>`; } });
  if (goal && goal >= lo && goal <= hi) g += `<path d="M0 ${f.y(goal).toFixed(1)}H${W - 84}" stroke="#f3efef" stroke-dasharray="2 5"/><text x="2" y="${(f.y(goal) - 5).toFixed(1)}" class="lit">цель ${n(goal)}</text>`;
  pts = show.map((p) => ({ ...p, x: Math.min(W - 90, Math.max(6, f.x(p.d < from ? from : p.d))), y: f.y(p.v) })); tipText = (p) => `${day(p.d)}: ${ex.unit === 'kg' ? `${n(p.w, 2)} кг × ${p.r}` : `${p.r} раз${p.w ? ` с ${n(p.w, 2)} кг` : ''}`}`;
  const mark = (p, end) => `<text x="${p.x.toFixed(1)}" y="${(p.y - 11).toFixed(1)}" class="val" text-anchor="${end ? 'end' : 'start'}">${n(p.v)}</text>`; g += pts.length > 1 ? mark(pts[0]) + mark(pts.at(-1), 1) : mark(pts[0], pts[0].x > 200);
  return wrap(f, g, `${esc(ex.name)}: от ${n(show[0].v)} до ${n(show.at(-1).v)} ${unit(ex)}`);
}
export function bodyChart(s, key) { // вес или талия, план полосой
  const t = today(), src = key === 'kg' ? L.trend(s).map((x) => ({ d: x.d, v: x.t, raw: x.kg })) : [...s.sizes].sort((a, b) => (a.d < b.d ? -1 : 1)).filter((x) => x[key]).map((x) => ({ d: x.d, v: x[key], raw: x[key] }));
  if (!src.length) { pts = []; return ''; } const from = src[0].d < L.addDays(t, -21) ? src[0].d : L.addDays(t, -21), to = L.addDays(t, 21), has = ['kg', 'waist'].includes(key) && L.expect(s, key, t), e = has ? corr(s, key, from, to).flatMap((x) => x[1]) : [], vs = [...src.flatMap((p) => [p.v, p.raw]), ...e], lo = Math.min(...vs) - .8, hi = Math.max(...vs) + .8, f = frame({ from, to, lo, hi, H: 190, right: 40 });
  let g = has ? band(s, key, f, from, to) : ''; const st = [.5, 1, 2, 5, 10].find((k) => (hi - lo) / k <= 5) || 20; for (let v = Math.ceil(lo / st) * st; v <= hi; v += st) g += `<path d="M0 ${f.y(v).toFixed(1)}H${W - 40}" class="grid"/><text x="${W - 32}" y="${(f.y(v) + 4).toFixed(1)}">${n(v)}</text>`;
  if (key === 'kg') g += src.map((p) => `<circle cx="${f.x(p.d).toFixed(1)}" cy="${f.y(p.raw).toFixed(1)}" r="1.8" fill="#77707a"/>`).join('');
  pts = src.map((p) => ({ ...p, x: f.x(p.d), y: f.y(p.v) })); tipText = (p) => `${day(p.d)}: ${n(p.raw)} ${key === 'kg' ? `кг, в среднем ${n(p.v)}` : 'см'}`; return wrap(f, g, `${key === 'kg' ? 'Вес тела' : 'Замер'}: сейчас ${n(src.at(-1).v)}`);
}
const wrap = (f, g, label) => { const e = pts.at(-1); return `<div class="chart" id="chart" data-h="${f.H}"><svg viewBox="0 0 ${W} ${f.H}" role="img" aria-label="${label}">${g}${months(f)}${pts.length > 1 ? `<path class="ln" pathLength="1" d="${line(pts)}"/>` : ''}<path id="cross" class="now"/>${e ? `<circle id="dot" cx="${e.x.toFixed(1)}" cy="${e.y.toFixed(1)}" r="5" fill="#ff1f35" stroke="#050506" stroke-width="2"/>` : ''}</svg><div class="tip" hidden></div></div>`; };
export function hover(e) {
  const c = e.target.closest?.('#chart'); if (!c || !pts.length) return; const b = c.getBoundingClientRect(), k = W / b.width, x = (e.clientX - b.left) * k, p = pts.reduce((a, q) => (Math.abs(q.x - x) < Math.abs(a.x - x) ? q : a)), tip = $('.tip', c);
  $('#dot').setAttribute('cx', p.x); $('#dot').setAttribute('cy', p.y); $('#cross').setAttribute('d', `M${p.x} 26V${c.dataset.h - 26}`); tip.hidden = false; tip.textContent = tipText(p); const w = tip.offsetWidth / 2 + 4; tip.style.left = Math.min(b.width - w, Math.max(w, p.x / k)) + 'px';
}

// ---------- поля форм ----------
export const opts = (name, list, cur) => `<div class="opts" role="group" data-name="${name}">${list.map(([k, t]) => `<button type="button" data-a="opt" data-k="${k}" aria-pressed="${String(k) === String(cur)}">${t}</button>`).join('')}</div>`;
export const picked = (f, name) => $(`[data-name=${name}] [aria-pressed=true]`, f)?.dataset.k;
export const fld = (name, t, v, mode = 'decimal') => `<div><label for="p-${name}">${t}</label><input id="p-${name}" name="${name}" inputmode="${mode}" value="${inp(v)}" autocomplete="off"></div>`;
export const stepper = (name, t, v, by) => `<div class="stp"><label for="s-${name}">${t}</label><div><button type="button" data-a="inc" data-k="-${by}" aria-label="${t}: меньше">−</button><input id="s-${name}" name="${name}" inputmode="decimal" value="${inp(v)}" autocomplete="off"><button type="button" data-a="inc" data-k="${by}" aria-label="${t}: больше">+</button></div></div>`;
export const RIR = [[0, '0'], [1, '1'], [2, '2'], [3, '3'], [4, '4+']];
export const seg = (a, list, cur) => `<div class="seg" role="group">${list.map(([k, t]) => `<button data-a="${a}" data-k="${k}" aria-pressed="${k === cur}">${t}</button>`).join('')}</div>`;
