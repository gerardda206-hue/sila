// Тренировка: обзор, ход по подходам, итог
import * as L from './logic.js';
import { esc, n, today, plural, day, unit, icon, stepper, opts, RIR, wName } from './ui.js';
export const aim = (ex, x) => { const r = x.from ? (x.from === x.to ? `${x.from}` : `${x.from}–${x.to}`) : 'до запаса 2'; return `${x.sets} × ${r}${x.w ? `, ${n(x.w, 2)} кг` : ''}`; };
const setText = (ex, l) => `${l.w || ex.unit === 'kg' ? `${n(l.w, 2)} кг × ` : ''}${l.r}${ex.unit === 'reps' && !l.w ? ' повт.' : ''}`;
export const ASK = {
  leg: ['Этап «Возврат силы» начался по плану. Что говорит врач про ногу?', [['leg2', 'Разрешил всё, включая присед'], ['leg1', 'Можно опираться, без приседа'], ['legwait', 'Ещё нельзя']]],
  gap: ['Тренировок не было больше недели. Как продолжаем?', [['gapsame', 'Не было времени, иду дальше'], ['gaplight', 'Болел или устал, начну легче'], ['gappain', 'Мешает боль или травма']]],
  light: ['Шесть недель работы позади. Сделать эту неделю лёгкой?', [['light', 'Да, лёгкая неделя'], ['lightlater', 'Не сейчас, спроси через неделю']]],
  test: ['Пора проверить лучший жим на 1 раз: прошло 8 недель.', [['test', 'Проверить сегодня'], ['testskip', 'Пропустить в этот раз']]],
};
export const asks = (s) => L.notices(s, today()).slice(0, 1).map((k) => `<section class="ask"><p>${ASK[k][0]}</p>${ASK[k][1].map(([a, t]) => `<button data-a="ask" data-k="${a}">${t}</button>`).join('')}</section>`).join('');

const REST = { 1: 'Одна тренировка держит силу, но растит её медленно.', 2: 'Между тренировками хотя бы 2 дня.', 3: 'Через день: например, понедельник, среда, пятница.', 4: 'Два дня подряд, день отдыха, снова два дня.', 5: 'Много. Если болит спина или падают повторы, вернись к 4.' };
export function overview(s, ui) {
  const t = today(), w = L.buildWorkout(s, t, ui.pick), days = L.dayList(s, t), p = s.profile, per = L.perWeek(s, t), did = L.doneIn(s, L.weekOf(t)), home = L.program(s, t).startsWith('home'), sets = w.list.reduce((a, x) => a + x.sets, 0), min = Math.round(sets * (home ? 2.2 : 3.4) + (home ? 3 : 10)), was = s.done.find((x) => x.d === t);
  return `<header class="top"><h1>Тренировка</h1><button class="icon" data-a="settings" aria-label="Настройки">${icon('gear')}</button></header>${asks(s)}
  <section class="freq"><h2>Сколько раз в неделю</h2>${[['homeDays', 'Дома', [2, 3, 4, 5]], ['days', 'В зале', [1, 2, 3, 4]]].map(([k, t, a]) => `<div role="group" aria-label="${t}"><span>${t}</span>${(a.includes(p[k]) ? a : [...a, p[k]]).map((x) => `<button data-a="freq" data-k="${k}:${x}" aria-pressed="${p[k] === x}">${x}</button>`).join('')}</div>`).join('')}<ol class="wk">${L.weekPlan(s, t).map((x) => `<li class="${x.d ? 'ok' : ''}"><b>${esc(x.n)}</b><span>${x.d ? day(x.d) : 'впереди'}</span></li>`).join('')}</ol><p class="soft">${REST[Math.min(5, per)]}${!home || p.place === 'home' ? '' : ' Число для зала включится, когда вернёшься в зал.'}</p></section>
  <div class="seg">${days.map((d) => `<button data-a="pick" data-k="${d.n}" aria-pressed="${d.n === w.n}">${d.n}</button>`).join('')}</div>
  <p class="lead">${w.about}</p><p class="soft">${plural(sets, 'подход', 'подхода', 'подходов')}, около ${min} минут. Сделано ${did} из ${per} за неделю.${w.light ? ' Неделя лёгкая.' : ''}</p>
  ${p.leg === 0 ? '<p class="note">Нога без опоры: только лёжа и сидя. Боль в ноге или спине значит стоп.</p>' : p.leg === 1 ? '<p class="note">Присед, становая и жим ногами закрыты, пока врач не разрешит. Поменять можно в настройках.</p>' : ''}
  <ol class="moves">${w.list.map((x) => { const ex = L.exOf(s, x.id); return `<li><button data-a="how" data-k="${x.id}"><b>${esc(ex.name)}</b><span class="num">${aim(ex, x)}</span><span class="soft">${esc(x.tip)}</span></button></li>`; }).join('')}</ol>
  ${was ? `<p class="soft gap">Сегодня уже сделано: ${esc(was.n)}.</p>` : ''}<div class="dock"><button class="go" data-a="start" data-k="${w.n}">Начать «${w.n}»</button></div>`;
}
export function live(s) {
  const a = s.active, x = a.list[a.i], ex = L.exOf(s, x.id), mine = s.logs.filter((l) => l.s === a.id && l.ex === x.id), last = mine.at(-1), prev = L.lastSets({ ...s, logs: s.logs.filter((l) => l.s !== a.id) }, x.id), warm = mine.length ? [] : L.warmup(ex, x.w), cnt = (y) => s.logs.filter((l) => l.s === a.id && l.ex === y.id).length, full = mine.length >= x.sets, end = a.list.every((y) => cnt(y) >= y.sets), next = a.list.findIndex((y, i) => i !== a.i && cnt(y) < y.sets);
  const w = last ? last.w : x.w, r = last ? last.r : x.to || 10;
  return `<header class="top live"><button class="link" data-a="leave">Закончить</button><span class="soft">${esc(a.n)}, ${a.i + 1} из ${a.list.length}</span></header>
  <div class="steps">${a.list.map((y, i) => `<button data-a="jump" data-k="${i}" aria-label="${esc(L.exOf(s, y.id).name)}, подходов ${cnt(y)} из ${y.sets}"${i === a.i ? ' aria-current="step"' : ''}><i style="width:${Math.min(100, (cnt(y) / y.sets) * 100)}%"></i></button>`).join('')}</div>
  <h1 class="ex">${esc(ex.name)}</h1><p class="aim num">${aim(ex, x)}</p><p class="soft">Запас ${plural(x.rir, 'повтор', 'повтора', 'повторов')}. ${esc(x.tip)}</p>
  <div class="tools"><button class="link" data-a="how" data-k="${x.id}">Техника</button>${ex.alt.length ? `<button class="link" data-a="swap">Заменить</button>` : ''}<button class="link" data-a="history" data-k="${x.id}">История</button></div>
  ${warm.length ? `<p class="soft gap">Разминка: ${warm.map(([k, q]) => `${n(k, 2)} × ${q}`).join(', ')}</p>` : ''}${!mine.length && prev.length ? `<p class="soft gap">Прошлый раз, ${day(prev[0].d)}: ${prev.map((l) => setText(ex, l)).join(', ')}</p>` : ''}
  <ol class="sets">${Array.from({ length: Math.max(x.sets, mine.length) }, (_, i) => { const l = mine[i]; return `<li class="${l ? 'ok' : i === mine.length ? 'now' : ''}"><span>${i + 1}</span>${l ? `<b class="num">${setText(ex, l)}</b><span class="soft">запас ${l.rir ?? '–'}${l.rir === 4 ? '+' : ''}</span><button class="x" data-a="delset" data-k="${l.id}" aria-label="Удалить подход ${i + 1}">${icon('x')}</button>` : `<b class="soft">${i === mine.length ? 'Сейчас' : ''}</b>`}</li>`; }).join('')}</ol>
  ${full ? `<div class="dock"><button class="go" data-a="${end || next < 0 ? 'finish' : 'jump'}" data-k="${next}">${end || next < 0 ? 'Завершить тренировку' : `Дальше: ${esc(L.exOf(s, a.list[next].id).name)}`}</button><button class="link wide" data-a="more">Ещё подход</button></div>`
    : `<form data-f="set" class="entry"><div class="two">${stepper('w', wName(ex), w, ex.unit === 'kg' ? ex.step : 1)}${stepper('r', 'Повторы', r, 1)}</div><p class="lab">Сколько ещё смог бы сделать</p>${opts('rir', RIR, x.rir)}<p class="err" aria-live="polite"></p><button class="go">Подход готов</button></form>`}
  <p class="soft gap">${a.test ? 'Отдых 3–5 минут между попытками.' : ex.unit === 'kg' && x.to <= 10 ? 'Отдых 2–3 минуты.' : 'Отдых 1–2 минуты.'}</p>`;
}
export function report(s, d, before) { // итог после тренировки
  const logs = s.logs.filter((l) => l.s === d.id), ids = [...new Set(logs.map((l) => l.ex))], ton = logs.reduce((a, l) => a + l.w * l.r, 0);
  return `<p class="soft">${plural(logs.length, 'подход', 'подхода', 'подходов')}${ton ? `, всего поднято ${n(ton, 0)} кг` : ''}</p><ul class="rows">${ids.map((id) => { const ex = L.exOf(s, id), top = Math.max(...logs.filter((l) => l.ex === id).map((l) => L.strength(ex, l))), was = before[id] || 0, dif = was ? top - was : 0; return `<li><span>${esc(ex.name)}</span><b class="num">${n(top)} ${unit(ex)}</b><span class="delta ${dif > .4 ? 'up' : ''}">${!was ? 'первая запись' : Math.abs(dif) < .5 ? 'как было' : `${dif > 0 ? '+' : '−'}${n(Math.abs(dif))}`}</span></li>`; }).join('')}</ul><p class="soft gap">Для штанги и тренажёров показано, сколько это в пересчёте на 1 раз. Сравнение с лучшим за 8 недель.</p><button class="go" data-a="close">Готово</button>`;
}
export { setText };
