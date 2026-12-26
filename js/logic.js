// Чистые расчёты без экрана: их проверяет tests/logic.test.mjs
import { RANKS, EXERCISES, PROGRAMS, MODES, MUSCLES, zoneOf } from './data.js';
export const DAY = 864e5;
export const iso = (d) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`;
export const date = (s) => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d, 12); };
export const addDays = (s, n) => { const d = date(s); d.setDate(d.getDate() + n); return iso(d); };
export const weekOf = (s) => addDays(s, -((date(s).getDay() + 6) % 7)); // понедельник
export const daysBetween = (a, b) => Math.round((date(b) - date(a)) / DAY);
export const weeksBetween = (a, b) => daysBetween(a, b) / 7;
export const clamp = (x, a, b) => Math.min(b, Math.max(a, x));
export const roundTo = (x, s) => +(Math.round(x / s) * s).toFixed(2);
const downTo = (x, s) => Math.max(0, +(Math.floor(x / s + 1e-9) * s).toFixed(2));
// «2 раз» → «2 раза», «1–3 раз» → «1–3 раза», «1,5 раз» → «1,5 раза». Число перед словом решает форму
export const times = (t) => t.replace(/(\d+)(,\d+)?( раз)(?![а-яё])/g, (m, a, f, w) => { const x = +a % 100, k = x % 10; return `${a}${f || ''}${w}${f || (k > 1 && k < 5 && (x < 10 || x > 20)) ? 'а' : ''}`; });
const byDate = (a, b) => (a.d < b.d ? -1 : a.d > b.d ? 1 : 0);

// ---------- данные ----------
export const empty = () => ({ v: 2, profile: null, logs: [], custom: [], goals: {}, weights: [], sizes: [], photos: [], done: [], food: [], light: [], gaps: [], tests: [], kcal: { add: 0, at: '' }, best: {}, plan: null, active: null });
const isDate = (s) => typeof s === 'string' && /^\d{4}-\d\d-\d\d$/.test(s) && iso(date(s)) === s;
const num = (x, a, b) => typeof x === 'number' && isFinite(x) && x >= a && x <= b;
const isId = (x) => typeof x === 'string' && /^[\w-]{1,40}$/.test(x);
const arr = (x, ok) => (Array.isArray(x) ? x.filter((e) => e && typeof e === 'object' && ok(e)) : []);
const pair = (x, a, b) => (Array.isArray(x) && x.length === 2 && num(x[0], a, b) && num(x[1], a, b) && x[0] <= x[1] ? [x[0], x[1]] : null);
export const SIZE_KEYS = ['shoulders', 'chest', 'waist', 'arm', 'leg'];
export const DEFAULT = { age: 20, height: 175, weight: 70, leg: 2, place: 'gym', days: 2, homeDays: 3, workDays: 0, workHours: 8, exp: 1, dumbbell: 10 };
export function cleanProfile(p) {
  if (!p || typeof p !== 'object') return null;
  const lim = { age: [14, 90], height: [130, 220], weight: [35, 220], leg: [0, 2], days: [1, 6], homeDays: [1, 6], workDays: [0, 7], workHours: [1, 14], exp: [0, 3], dumbbell: [1, 60] }, r = { ...DEFAULT };
  for (const k in lim) if (num(p[k], ...lim[k])) r[k] = p[k];
  for (const k of ['leg', 'days', 'homeDays', 'workDays', 'exp']) r[k] = Math.round(r[k]);
  r.place = p.place === 'home' ? 'home' : 'gym'; return r;
}
const cleanPlan = (p) => { const ph = arr(p?.phases, (e) => MODES[e.mode] && num(e.weeks, 1, 104)).map((e) => ({ mode: e.mode, weeks: Math.round(e.weeks), kg: pair(e.kg, 30, 250), waist: pair(e.waist, 40, 200), lift: pair(e.lift, 10, 500) })); return ph.length && isDate(p.start) ? { start: weekOf(p.start), from: { kg: pair(p.from?.kg, 30, 250), waist: pair(p.from?.waist, 40, 200), lift: pair(p.from?.lift, 10, 500) }, phases: ph } : null; };
export const slotOk = (x, known) => x && known.has(x.id) && num(x.sets, 1, 12);
// Копия приходит извне, поэтому каждое поле проверяется. Копии версии 1 тоже читаются
export function normalize(s, today = iso(new Date())) {
  if (!s || typeof s !== 'object' || ![1, 2].includes(s.v)) return null;
  const r = empty(); r.profile = cleanProfile(s.profile);
  r.custom = arr(s.custom, (e) => isId(e.id) && /^c-/.test(e.id) && typeof e.name === 'string' && ['kg', 'reps'].includes(e.unit) && Array.isArray(e.ranks) && e.ranks.length === 15 && e.ranks.every((x, i) => num(x, 0, 2000) && (!i || x > e.ranks[i - 1])))
    .map((e) => { const m = MUSCLES.some(([k]) => e.m?.[k]) ? Object.fromEntries(MUSCLES.filter(([k]) => e.m[k]).map(([k]) => [k, 1])) : {}; return { id: e.id, name: e.name.slice(0, 40), place: e.place === 'home' ? 'home' : 'gym', unit: e.unit, leg: 0, step: num(e.step, .25, 50) ? e.step : 2.5, low: e.ranks[0], ranks: e.ranks.slice(), m, alt: [], how: '' }; });
  const known = new Set([...EXERCISES, ...r.custom].map((e) => e.id));
  r.logs = arr(s.logs, (e) => isId(e.id) && known.has(e.ex) && isDate(e.d) && num(e.w, 0, 1000) && num(e.r, 1, 500)).map((e) => ({ id: e.id, ex: e.ex, d: e.d, w: e.w, r: Math.round(e.r), rir: num(e.rir, 0, 10) ? Math.round(e.rir) : null, s: isId(e.s) ? e.s : '', t: /^\d+-\d+$/.test(e.t) ? e.t : '' }));
  for (const [k, g] of Object.entries(s.goals || {})) if (known.has(k) && g && num(g.to, 1, 2000) && num(g.months, 1, 60)) r.goals[k] = { to: g.to, months: g.months };
  for (const [k, b] of Object.entries(s.best || {})) if (known.has(k) && num(b, 0, 1000)) r.best[k] = b;
  r.weights = arr(s.weights, (e) => isDate(e.d) && num(e.kg, 30, 300)).map(({ d, kg }) => ({ d, kg }));
  r.sizes = arr(s.sizes, (e) => isDate(e.d)).map((e) => { const o = { d: e.d }; for (const k of SIZE_KEYS) if (num(e[k], 10, 250)) o[k] = e[k]; return o; });
  r.photos = arr(s.photos, (e) => isId(e.id) && isDate(e.d)).map(({ id, d }) => ({ id, d }));
  r.done = arr(s.done, (e) => isDate(e.d) && typeof e.n === 'string').map((e) => ({ d: e.d, n: e.n.slice(0, 40), id: isId(e.id) ? e.id : '' }));
  r.food = arr(s.food, (e) => isDate(e.d) && num(e.kcal, 300, 12000)).map((e) => ({ d: e.d, kcal: e.kcal, p: num(e.p, 0, 700) ? e.p : null, f: num(e.f, 0, 700) ? e.f : null, c: num(e.c, 0, 1800) ? e.c : null }));
  r.light = (Array.isArray(s.light) ? s.light : []).filter(isDate); r.tests = (Array.isArray(s.tests) ? s.tests : []).filter(isDate);
  r.gaps = arr(s.gaps, (e) => isDate(e.d) && ['same', 'light', 'later'].includes(e.how)).map(({ d, how }) => ({ d, how }));
  if (s.kcal && num(s.kcal.add, -1200, 1200)) r.kcal = { add: s.kcal.add, at: isDate(s.kcal.at) ? s.kcal.at : '' };
  r.plan = cleanPlan(s.plan) || (r.profile ? makePlan(r, today) : null);
  const a = s.active; if (a && isId(a.id) && isDate(a.d) && typeof a.n === 'string' && Array.isArray(a.list) && a.list.length && a.list.every((x) => slotOk(x, known))) r.active = { id: a.id, d: a.d, n: a.n.slice(0, 40), i: clamp(Math.round(a.i) || 0, 0, a.list.length - 1), light: !!a.light, test: !!a.test, list: a.list.map((x) => ({ id: x.id, sets: Math.round(x.sets), from: num(x.from, 0, 100) ? x.from : 0, to: num(x.to, 0, 100) ? x.to : 0, rir: num(x.rir, 0, 5) ? x.rir : 2, w: num(x.w, 0, 1000) ? x.w : 0, tip: typeof x.tip === 'string' ? x.tip.slice(0, 200) : '' })) };
  return r;
}

// ---------- упражнения и ранги ----------
export const allEx = (s) => [...EXERCISES, ...s.custom];
export const exOf = (s, id) => { const e = allEx(s).find((x) => x.id === id); return e?.bw && s.profile ? { ...e, base: e.bw * s.profile.weight } : e; }; // base: сколько своего веса на руках
// Дополнительный вес переводится в повторы без веса: k повторов плюс b
const load = (ex, w) => (ex.base && w ? { k: 1 + w / ex.base, b: 30 * w / ex.base } : { k: 1, b: 0 });
const eq = (ex, l) => { const { k, b } = load(ex, l.w); return l.r * k + b; };
export const max1 = (w, r, rir = 0, cap = 15) => { const n = Math.min(r + (rir || 0), cap); return n <= 1 ? w : w * (1 + n / 30); }; // формула Эпли, на высоких повторах врёт
export const cap = (ex) => (ex.one ? 30 : 15); // дома гантель часто лёгкая, поэтому считаем до 30 повторов
export const repsAt = (e, w) => (e <= w ? 1 : Math.min(40, Math.floor((e / w - 1) * 30 + 1e-6))); // сколько раз выйдет с весом w
export const value = (ex, l) => (ex.unit === 'reps' ? eq(ex, l) : max1(l.w, l.r, 0, cap(ex))); // для ранга: вес вместе с повторами
export const lifted = (s, id) => { const ex = exOf(s, id); return ex.unit === 'reps' || ex.one ? bestOf(s, id) : Math.max(s.best[id] || 0, 0, ...logsOf(s, id).map((l) => l.w)); }; // для цели: что реально поднято
export const strength = (ex, l) => (ex.unit === 'reps' ? eq(ex, l) : max1(l.w, l.r, l.rir, cap(ex)));
export const logsOf = (s, id) => s.logs.filter((l) => l.ex === id).sort(byDate);
export function bestOf(s, id) { const ex = exOf(s, id); return Math.max(s.best[id] || 0, 0, ...logsOf(s, id).map((l) => value(ex, l))); }
export const topOf = (s, id, from = '') => { const ex = exOf(s, id); return Math.max(0, from ? 0 : s.best[id] || 0, ...logsOf(s, id).filter((l) => l.d >= from).map((l) => strength(ex, l))); };
export const rankIndex = (ranks, x) => ranks.filter((t) => x >= t - 1e-9).length - 1;
export function rankOf(s, id) {
  const ex = exOf(s, id), best = bestOf(s, id), i = rankIndex(ex.ranks, best), next = ex.ranks[i + 1] ?? null, from = i < 0 ? 0 : ex.ranks[i];
  return { i, best, rank: RANKS[i] || null, next, nextRank: RANKS[i + 1] || null, part: next === null ? 1 : clamp((best - from) / (next - from), 0, 1) };
}
export function zones(s) { // лучший ранг для каждой мышцы на фигуре
  const r = {}; for (const ex of allEx(s)) { const z = zoneOf(ex), k = rankOf(s, ex.id); if (z && k.i >= 0 && (!r[z] || k.i > r[z].i || (k.i === r[z].i && k.part > r[z].part))) r[z] = { i: k.i, part: k.part, ex }; } return r;
}
export const ladder = (from, to, step) => { const r = []; for (let i = 0; i < 15; i++) { const x = roundTo(from + (to - from) * i / 14, step); r.push(i && x <= r[i - 1] ? +(r[i - 1] + step).toFixed(2) : x); } return r; };
export function series(s, id, from = '') { // лучшее за неделю: v сила в пересчёте на 1 раз, w и r сам подход
  const ex = exOf(s, id), m = new Map();
  for (const l of logsOf(s, id)) { const k = weekOf(l.d), v = strength(ex, l), o = m.get(k); if (k >= (from && weekOf(from)) && (!o || v > o.v)) m.set(k, { d: k, v, w: l.w, r: l.r, rir: l.rir }); }
  return [...m.values()];
}
export function streak(s, today) {
  const w = new Set([...s.logs, ...s.done].map((x) => weekOf(x.d))); let k = weekOf(today), n = 0;
  if (!w.has(k)) k = addDays(k, -7); // текущая неделя ещё не закончилась
  while (w.has(k)) { n++; k = addDays(k, -7); } return n;
}
export const slope = (pts) => { const n = pts.length, mx = pts.reduce((a, p) => a + p.x, 0) / n, my = pts.reduce((a, p) => a + p.y, 0) / n, q = pts.reduce((a, p) => a + (p.x - mx) ** 2, 0); return q ? pts.reduce((a, p) => a + (p.x - mx) * (p.y - my), 0) / q : 0; };
export function volume(s, week) { // подходы по мышцам за неделю, без разминки и очень лёгких
  const r = Object.fromEntries(MUSCLES.map(([k]) => [k, 0]));
  for (const l of s.logs) if (weekOf(l.d) === week && (l.rir ?? 0) <= 4) for (const [k, v] of Object.entries(exOf(s, l.ex).m || {})) r[k] += v; return r;
}

// ---------- план на два года ----------
export function makePlan(s, today) { // общий план, если личного нет
  const p = s.profile, kg = p.weight, L = s.best.bench || 0, k = (a, b) => [a, b].map((x) => Math.round(kg + x)), l = (a, b) => (L ? [a, b].map((x) => Math.round(L * x)) : null);
  const ph = [...(p.leg < 2 ? [{ mode: 'heal', weeks: 9, kg: k(-1, 1), lift: l(.88, 1) }, { mode: 'return', weeks: 13, kg: k(-1, 1), lift: l(.97, 1.02) }] : []), { mode: 'recomp', weeks: 13, kg: k(-1, 1), lift: l(1.05, 1.08) }, { mode: 'gain', weeks: 35, kg: k(5, 7), lift: l(1.18, 1.28) }, { mode: 'cut', weeks: 13, kg: k(2, 4), lift: l(1.18, 1.3) }, { mode: 'gain', weeks: 22, kg: k(4, 7), lift: l(1.3, 1.46) }];
  return { start: weekOf(today), from: { kg: [kg, kg], waist: null, lift: L ? [L, L] : null }, phases: ph.map((x) => ({ waist: null, ...x })) };
}
export function phases(s) { let d = s.plan.start; return s.plan.phases.map((p, i) => { const from = d; d = addDays(d, p.weeks * 7); return { ...p, i, from, end: d, name: MODES[p.mode].name }; }); }
export function phaseAt(s, day) { const a = phases(s), p = a.find((x) => day < x.end) || a.at(-1); return { ...p, week: clamp(Math.floor(weeksBetween(p.from, day)) + 1, 1, p.weeks) }; }
export function expect(s, key, day) { // план на дату: от и до
  const a = phases(s); let prev = s.plan.from[key], pd = s.plan.start;
  for (const p of a) { const to = p[key]; if (to) { if (day <= p.end) { if (!prev) return to; const t = clamp(daysBetween(pd, day) / Math.max(1, daysBetween(pd, p.end)), 0, 1); return [0, 1].map((i) => prev[i] + (to[i] - prev[i]) * t); } prev = to; pd = p.end; } }
  return prev;
}
export function status(s, key, today) {
  const e = expect(s, key, today); let v = null;
  if (key === 'kg' && s.weights.length) v = trend(s).at(-1).t; if (key === 'waist') v = [...s.sizes].sort(byDate).filter((x) => x.waist).at(-1)?.waist ?? null;
  if (key === 'lift') { const t = topOf(s, 'bench', addDays(today, -56)); v = t || null; }
  const tol = { kg: .7, waist: 1, lift: 1.5 }[key]; return { v, e, is: v === null || !e ? 'none' : v < e[0] - tol ? 'low' : v > e[1] + tol ? 'high' : 'ok' };
}
export const trend = (s) => { let t = null, last = ''; return [...s.weights].sort(byDate).map((x) => { const k = t === null ? 1 : 1 - Math.exp(-Math.max(1, daysBetween(last, x.d)) / 9); t = t === null ? x.kg : t + (x.kg - t) * k; last = x.d; return { ...x, t }; }); }; // сглаженный вес: вода и еда шумят

// ---------- питание ----------
export const bodyWeight = (s) => (s.weights.length ? trend(s).at(-1).t : s.profile.weight);
export function food(s, today) {
  const p = s.profile, ph = phaseAt(s, today), M = MODES[ph.mode], kg = bodyWeight(s), bmr = 10 * kg + 6.25 * p.height - 5 * p.age + 5, hurt = p.leg === 0, r10 = (x) => Math.round(x / 10) * 10;
  const rate = (hurt ? 0 : M.rate) * kg, extra = rate * 1100 + s.kcal.add, protein = Math.round(kg * (hurt ? 2 : M.protein)), fat = Math.round(kg * .9);
  const base = (h) => bmr / 24 * (7.5 * .95 + h * (7 * 4 + 4 * 1.5) / 11 + (16.5 - h) * (hurt ? 1.45 : 1.6)), train = bmr / 24 * 1.4 * 3.4; // работа: 7 активных часов из 11
  const pack = (name, k, n) => { const kcal = r10(k + extra); return { name, n, kcal, protein, fat, carbs: Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4)) }; };
  const home = program(s, today).startsWith('home'), homeTrain = bmr / 24 * .6 * 2.5, wd = hurt ? 0 : p.workDays, tr = Math.min(7 - wd, perWeek(s, today)), days = hurt ? [pack('Каждый день дома', base(0) + homeTrain * (p.homeDays - 3) / 7, 7)] : [wd && pack('Рабочий день', base(p.workHours), wd), tr && pack('День тренировки', base(0) + (home ? homeTrain : train), tr), 7 - wd - tr && pack('Выходной', base(0), 7 - wd - tr)].filter(Boolean);
  return { kg, bmr, rate, protein, fat, days, avg: days.reduce((a, d) => a + d.kcal * d.n, 0) / 7, hurt, mode: ph.mode };
}
export function energy(s, today) { // настоящий расход из записей еды и веса
  const from = addDays(today, -28), since = s.kcal.at > from ? s.kcal.at : from, w = trend(s).filter((x) => x.d >= from && x.d <= today), span = w.length ? daysBetween(w[0].d, w.at(-1).d) : 0;
  if (w.length < 4 || span < 13) return { state: 'wait', weights: w.length, food: s.food.filter((x) => x.d >= from).length };
  const real = slope(w.map((x) => ({ x: weeksBetween(from, x.d), y: x.kg }))), f = food(s, today), eaten = s.food.filter((x) => x.d >= w[0].d && x.d <= w.at(-1).d);
  if (s.kcal.at && daysBetween(s.kcal.at, today) < 14) return { state: 'ok', real, plan: f.rate, add: 0, recent: true };
  if (eaten.length >= Math.max(10, span * .6)) { const mean = eaten.reduce((a, x) => a + x.kcal, 0) / eaten.length, tdee = mean - real * 1100, add = Math.round((tdee + f.rate * 1100 - f.avg) / 10) * 10; return { state: 'ok', real, plan: f.rate, tdee: Math.round(tdee / 10) * 10, mean: Math.round(mean), add: Math.abs(add) < 80 ? 0 : clamp(add, -400, 400) }; }
  const d = real - f.rate; return { state: 'ok', real, plan: f.rate, add: d > .15 ? -150 : d < -.15 ? 150 : 0, since };
}
export const fatPart = (p, waist) => clamp(64 - 20 * p.height / waist, 4, 50); // мужская формула RFM, грубо

// ---------- прогноз цели ----------
const EXP = [1.3, 1, .8, .5];
const mix = (a, b, t) => a + (b - a) * t;
export const freqFactor = (f) => { const a = [.6, .9, 1, 1.13, 1.32], x = clamp(f, 0, 4), i = Math.min(3, Math.floor(x)); return mix(a[i], a[i + 1], x - i); }; // Grgic, 2018: отношение к двум разам
const slots = (s, day, id) => { const a = dayList(s, day); return { main: a.filter((d) => !d.opt), opt: a.find((d) => d.opt), has: (d) => d?.list.find((x) => x[0] === id) }; };
export function timesPerWeek(s, id, day) { // сколько раз в неделю упражнение стоит в плане
  const { main, opt, has } = slots(s, day, id), per = perWeek(s, day), extra = opt && per > main.length ? 1 : 0, k = main.length ? main.filter(has).length / main.length : 0; return +((per - extra) * k + (extra && has(opt) ? 1 : 0)).toFixed(2);
}
export function gate(s, ex, today) { // закрыто ли упражнение сейчас и с какого дня откроется
  const p = s.profile, locked = ex.leg > p.leg || (ex.place === 'gym' && p.place === 'gym' && program(s, today) !== 'gym'); if (!locked) return { locked, date: today };
  const h = phases(s).find((x) => x.mode === 'heal' && x.end > today); return { locked, date: h ? h.end : null };
}
export function pace(s, id, today, f = 2) { // прибавка в месяц: из исследований, со временем из записей
  const ex = exOf(s, id), now = topOf(s, id), k = EXP[s.profile.exp] * freqFactor(f), cut = phaseAt(s, today).mode === 'cut';
  let lo = (ex.unit === 'reps' ? Math.max(.04 * now, .017 * (30 + now)) : .017 * now) * k * (cut ? .2 : 1), hi = (ex.unit === 'reps' ? Math.max(.105 * now, .025 * (30 + now)) : .025 * now) * k * (cut ? .6 : 1), own = 0;
  const a = series(s, id, addDays(today, -112)), weeks = a.length ? weeksBetween(a[0].d, a.at(-1).d) : 0;
  if (a.length >= 4 && weeks >= 3) { const m = slope(a.map((x) => ({ x: weeksBetween(a[0].d, x.d) / 4.345, y: x.v }))); if (m > 0) { own = clamp((weeks - 2) / 6, .15, .85); const top = hi * 1.6; lo = mix(lo, Math.min(m * .6, hi), own); hi = Math.max(lo, mix(hi, Math.min(m * 1.1, top), own)); } }
  return { now, lo, hi, own, cur: a.at(-1)?.v ?? now };
}
const LIFT1 = ['bench', 'squat', 'deadlift'];
export function refOf(s, id) { // в каких повторах показывать вес: для трёх главных на 1 раз, для остальных как в последнем подходе
  const ex = exOf(s, id), l = logsOf(s, id).at(-1); if (ex.unit === 'reps') { const w = l?.w || 0; return { r: 1, w, ...load(ex, w) }; } if (!l || LIFT1.includes(id)) return { r: 1, k: 1, b: 0 }; const n = Math.min(l.r + (l.rir || 0), cap(ex)); return { r: l.r, w: l.w, k: n <= 1 ? 1 : 1 + n / 30, b: 0 };
}
// Прогноз на 1, 2 и 3 месяца и что для него делать
export function outlook(s, id, today) {
  const ex = exOf(s, id), top = topOf(s, id), g = gate(s, ex, today); if (!top) return { state: 'nodata', ...g };
  const start = g.date || today, after = { ...s, profile: { ...s.profile, leg: Math.max(s.profile.leg, ex.leg, g.locked ? 1 : 0) } }, ref = refOf(s, id), logs = logsOf(s, id), last = logs.at(-1), rested = !last || weeksBetween(last.d, start) >= 6;
  const f0 = timesPerWeek(after, id, start), f = f0 || 2, p = pace(s, id, today, f), recent = topOf(s, id, addDays(today, -56)), now = rested ? top : p.own && recent ? p.cur : recent || top, back = now < top ? (top - now) / 2 : 0;
  const q = ex.unit === 'reps' || now / ref.k >= 15 ? 1 : .5, see = (x) => (x - ref.b) / ref.k, dn = (x) => +(Math.floor(see(x) / q + 1e-6) * q).toFixed(2), upp = (x) => +(Math.ceil(see(x) / q - 1e-6) * q).toFixed(2), shown = ex.unit === 'reps' ? Math.max(1, Math.round(see(now))) : roundTo(see(now), .5);
  const low = (m) => (rested ? now * Math.min(1, .8 + .055 * m) + p.lo * Math.max(0, m - 3.6) : now + p.lo * m), high = (m) => (rested ? now * Math.min(1, .93 + .035 * m) + p.hi * Math.max(0, m - 2) : now + Math.max(p.hi, Math.min(back, p.hi * 3)) * m);
  const { main, opt, has } = slots(after, start, id), slot = main.map(has).find(Boolean) || has(opt) || [id, 3, ...(ex.unit === 'kg' ? [8, 10, 2] : [])], [, sets, from = 0, to = 0, rir = 2] = slot;
  const work = (e) => { if (ex.one) { const w = last?.w || s.profile.dumbbell, b = Math.max(1, repsAt(e, w) - rir); return { sets, from: Math.max(1, Math.round(b * .8)), to: b, rir, w }; } if (ex.unit === 'kg') return { sets, from, to, rir, w: Math.max(ex.bar ? 20 : ex.step, downTo(e / (1 + Math.min(to + rir, 15) / 30), ex.step)) }; const b = Math.max(1, Math.round(see(e) - rir)); return { sets, from: Math.max(1, Math.round(b * .8)), to: b, rir, w: last ? last.w : ex.db ? s.profile.dumbbell : 0 }; };
  const months = [1, 2, 3].map((m) => { const a = low(m), b = high(m), lo = rested ? Math.max(ex.unit === 'reps' ? 1 : q, dn(a)) : Math.max(dn(a), Math.min(shown, dn(now + p.lo * m) + q)), hi = Math.max(upp(b), lo); return { m, lo, hi, reps: ex.one && last ? [repsAt(lo * ref.k, last.w), repsAt(b, last.w)].map((x) => Math.max(1, x - (rested ? 0 : last.rir || 0))) : null, n: Math.round(f * 4.345 * m), work: work((a + b) / 2) }; });
  return { state: 'ok', ...g, rested, now: shown, calc: !!last && ex.unit === 'kg' && !rested && logs.every((l) => l.w < shown - .25), ref, f, inPlan: f0 > 0, own: p.own, months, first: work(rested ? low(0) : now), gain: [months[2].lo - shown, months[2].hi - shown] };
}
export function forecast(s, id, today) {
  const ex = exOf(s, id), g = s.goals[id]; if (!g) return null;
  if (!topOf(s, id)) return { state: 'nodata' }; if (lifted(s, id) >= g.to) return { state: 'done' };
  const { lo, hi, own, cur } = pace(s, id, today, timesPerWeek(s, id, today) || 2);
  const need = Math.max(0, g.to - cur), back = ex.place === 'gym' ? phases(s).filter((p) => ['heal', 'return'].includes(p.mode) && p.end > today).at(-1) : null, wait = back ? Math.max(0, weeksBetween(today, back.end) / 4.345) : 0;
  const m = [need / hi, need / lo].map((x) => wait + Math.max(.25, x)), act = Math.max(0, g.months - wait);
  return { state: 'ok', own, wait, months: m, dates: m.map((x) => addDays(today, Math.round(x * 30.4))), rate: [lo, hi], fits: g.months >= m[0], by: [cur + lo * act, cur + hi * act], logs: logsOf(s, id).length };
}

// ---------- тренировка ----------
export function program(s, today) { const p = s.profile; if (p.leg === 0) return 'home0'; if (p.place === 'home') return p.leg === 1 ? 'home1' : 'home2'; return p.leg === 1 && phaseAt(s, today).mode === 'heal' ? 'home1' : 'gym'; }
export const perWeek = (s, today) => (program(s, today).startsWith('home') ? s.profile.homeDays : s.profile.days);
export const doneIn = (s, week) => s.done.filter((x) => weekOf(x.d) === week).length;
export function dayList(s, today) {
  const p = s.profile; return PROGRAMS[program(s, today)].map((d) => ({ ...d, list: d.list.filter(([id]) => exOf(s, id).leg <= p.leg) }));
}
export function nextDay(s, today) {
  const a = dayList(s, today), main = a.filter((d) => !d.opt), opt = a.find((d) => d.opt), names = main.map((d) => d.n), last = [...s.done].sort(byDate).filter((x) => names.includes(x.n)).at(-1);
  if (opt && doneIn(s, weekOf(today)) >= main.length && !s.done.some((x) => x.n === opt.n && weekOf(x.d) === weekOf(today))) return opt;
  return main[last ? (names.indexOf(last.n) + 1) % main.length : 0];
}
export function weekPlan(s, today) { // все тренировки недели: сделанные и те, что впереди
  const wk = weekOf(today), done = [...s.done].sort(byDate).filter((x) => weekOf(x.d) === wk), r = done.map((x) => ({ n: x.n, d: x.d })), q = { ...s, done: [...s.done] };
  while (r.length < perWeek(s, today)) { const n = nextDay(q, today).n; r.push({ n, d: '' }); q.done.push({ d: today, n, id: '' }); } return r;
}
export function buildWorkout(s, today, n) {
  const d = dayList(s, today).find((x) => x.n === n) || nextDay(s, today), light = s.light.includes(weekOf(today)), ph = phaseAt(s, today), first = s.done.filter((x) => x.d >= ph.from && x.n.startsWith('Зал')).length < s.profile.days * 2;
  const list = d.list.map(([id, sets, from = 0, to = 0, rir = 2]) => {
    let n1 = sets, q = rir; if (ph.mode === 'return' && d.n.startsWith('Зал')) { n1 = first ? 2 : Math.min(sets, 3); q = 3; } if (ph.mode === 'cut' && n1 > 3) n1 = 3; if (light) { n1 = Math.max(1, Math.round(n1 * .6)); q = Math.min(4, q + 2); }
    return { id, sets: n1, from, to, rir: q, ...target(s, id, from, to, q, today, light) };
  });
  return { n: d.n, about: d.about, opt: !!d.opt, light, list };
}
export const lastSets = (s, id, tag = '') => { const a = logsOf(s, id).filter((l) => !tag || l.t === tag), l = a.at(-1); return l ? a.filter((x) => x.d === l.d && x.s === l.s) : []; };
export function target(s, id, from, to, rir, today, light = false) {
  const ex = exOf(s, id), logs = logsOf(s, id), last = logs.at(-1), away = last ? weeksBetween(last.d, today) : 99, soft = [...s.gaps].sort(byDate).at(-1), eased = soft?.how === 'light' && daysBetween(soft.d, today) < 7;
  if (ex.one) { // гантель дома: вес из последней записи, повторы из силы
    const w = last?.w || s.profile.dumbbell, e = Math.max(0, ...logs.filter((l) => l.d >= addDays(today, -28)).map((l) => strength(ex, l))) || topOf(s, id) * .85; if (!e) return { w, from: 0, to: 0, tip: 'Первый раз: просто найди своё число.' };
    const easy = light || eased || away >= 3, b = Math.max(1, Math.round((repsAt(e, w) - rir) * (easy ? .7 : 1))); return { w, from: Math.max(1, Math.round(b * .8)), to: b + (easy ? 0 : 1), tip: easy ? 'Легче обычного, без отказа.' : b >= 20 ? 'Если есть гантель тяжелее, бери её. Если нет, опускай 3 секунды.' : 'Попробуй на один повтор больше, чем в прошлый раз.' };
  }
  if (ex.unit === 'reps') {
    const w = last ? last.w : ex.db ? s.profile.dumbbell : 0, { k, b: plus } = load(ex, w), best = Math.max(0, ...logs.filter((l) => l.d >= addDays(today, -28)).map((l) => Math.round((eq(ex, l) - plus) / k) + (l.rir || 0)));
    if (!best) return { w, from: 0, to: 0, tip: 'Первый раз: просто найди своё число.' };
    const b = Math.max(1, Math.round((best - rir) * (light || eased ? .7 : 1))); return { w, from: Math.max(1, Math.round(b * .8)), to: b + (light || eased ? 0 : 1), tip: light || eased ? 'Легче обычного, без отказа.' : best >= 25 ? 'Опускай 3 секунды и держи паузу внизу: так снова станет тяжело.' : 'Попробуй на один повтор больше, чем в прошлый раз.' };
  }
  const mid = (e) => downTo(e / (1 + Math.min(to + rir, 15) / 30), ex.step), floor = ex.bar ? 20 : ex.step, prev = lastSets(s, id, `${from}-${to}`), st = String(ex.step).replace('.', ',');
  let w, tip;
  if (!last && !s.best[id]) { w = ex.low; tip = 'Записей нет. Начни с этого веса, приложение подстроится после первого подхода.'; }
  else if (away >= 3) { const e = Math.max(topOf(s, id)); w = mid(e * (away >= 6 ? .8 : .9)); tip = 'После перерыва легче обычного. Сила вернётся быстро.'; }
  else if (prev.length && weeksBetween(prev[0].d, today) < 3) {
    const top = Math.max(...prev.map((l) => l.w)), a = prev.filter((l) => l.w === top), rr = a.filter((l) => l.rir !== null), avg = rr.length ? rr.reduce((x, l) => x + l.rir, 0) / rr.length : rir, full = a.length >= 2 && a.every((l) => l.r >= to);
    if (full && avg >= rir - 1) { w = top + ex.step; tip = `Плюс ${st} кг: в прошлый раз вышли все повторы.`; }
    else if (a.every((l) => l.r >= from) && avg >= rir + 2) { w = top + ex.step; tip = `Плюс ${st} кг: в прошлый раз было легко.`; }
    else if (a.filter((l) => l.r < from).length * 2 > a.length) { w = Math.min(top - ex.step, roundTo(top * .95, ex.step)); tip = 'Чуть легче: в прошлый раз не хватило повторов.'; }
    else { w = top; tip = `Тот же вес. Добавь повтор, при ${to} во всех подходах вес вырастет.`; }
  } else { w = mid(topOf(s, id, addDays(today, -56))); tip = 'Вес посчитан из твоих последних подходов.'; }
  if (light || eased) { w = downTo(w * .9, ex.step); tip = 'Лёгкая неделя: меньше подходов и веса, силу это бережёт.'; if (eased && !light) tip = 'Легче обычного после пропуска.'; }
  return { w: Math.max(floor, +w.toFixed(2)), from, to, tip };
}
export function warmup(ex, w) { if (!ex.bar || w <= 30) return []; const a = [[20, 10], [.5, 5], [.7, 3], [.85, 1]].map(([k, r]) => [k === 20 ? 20 : downTo(w * k, 2.5), r]); return a.filter(([x], i) => x >= 20 && x < w && (!i || x > a[i - 1][0])); }
export function testWorkout(s, today) { // проверка максимума без страховки: выход на одиночные с запасом
  const e = topOf(s, 'bench', addDays(today, -56)) || topOf(s, 'bench'), w = Math.max(20, downTo(e * .95, 2.5));
  return { n: 'Проверка жима', about: 'Одиночный подход в раме с упорами', test: true, light: false, list: [{ id: 'bench', sets: 3, from: 1, to: 1, rir: 1, w, tip: 'Только в раме с упорами. Вышло легко: плюс 2,5 кг. Штанга замедлилась: стоп.' }, ...[['pulldown', 3, 8, 10, 2], ['side', 3, 12, 15, 1], ['triceps', 2, 10, 12, 2]].map(([id, sets, from, to, rir]) => ({ id, sets, from, to, rir, ...target(s, id, from, to, rir, today) }))] };
}
export function notices(s, today) { // вопросы, на которые отвечает человек
  const r = [], ph = phaseAt(s, today), wk = weekOf(today), done = [...s.done].sort(byDate), last = done.at(-1), gym = program(s, today) === 'gym';
  if (s.plan.phases[0].mode === 'heal' && ph.mode !== 'heal' && s.profile.leg < 2) r.push('leg');
  if (last && daysBetween(last.d, today) >= 9 && !s.gaps.some((g) => g.d > last.d && (g.how !== 'later' || g.d === today))) r.push('gap');
  const lt = [...s.light].sort().at(-1) || '', weeks = new Set(done.map((x) => weekOf(x.d)).filter((x) => x > lt && x < wk)).size;
  if (gym && weeks >= 6 && !s.light.includes(wk) && !s.gaps.some((g) => g.how === 'later' && g.d >= wk)) r.push('light');
  const since = [...s.tests].sort().at(-1) || s.logs.filter((l) => l.ex === 'bench').sort(byDate)[0]?.d;
  if (gym && ['recomp', 'gain', 'cut'].includes(ph.mode) && since && weeksBetween(since, today) >= 8 && !s.light.includes(wk) && !r.length) r.push('test');
  return r;
}
