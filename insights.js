'use strict';
/* Жизнь — помощник по расчётам: средние и крупные траты, прогнозы, советы, «что, если?», итоги за период.
   Только проверяемые расчёты по операциям пользователя, без ИИ и без инвестиционных советов. */

const WD_RU = ['Пн', 'Вт', 'Ср', 'Чт', 'Пт', 'Сб', 'Вс'];
const okOp = o => !isPocketOp(o) && !validate(o);
const between = (type, from, to) => live().filter(o => okOp(o) && o.type === type && o.date >= from && o.date <= to);
const sumOps = list => r2(list.reduce((s, o) => s + opBase(o), 0));
const irow = (l, v, sub) => `<div class="row"><div style="flex:1;min-width:0"><div>${esc(l)}</div>${sub ? `<div class="sub">${esc(sub)}</div>` : ''}</div><b style="white-space:nowrap">${v}</b></div>`;
const signed = v => (v < 0 ? '−' : '') + money(Math.abs(Math.round(v)));

// За сколько дней есть данные (не больше 90)
function seenDays() {
  const first = live().filter(okOp).map(o => o.date).sort()[0];
  return first && first <= today() ? Math.min(90, dDiff(today(), first) + 1) : 0;
}
// Обычные траты в день — без регулярных платежей (их прогноз считает отдельно)
function usualPerDay() {
  const days = seenDays(); if (!days) return 0;
  const fixed = new Set(payments().filter(p => p.active !== false && p.kind === 'out').map(p => p.cat + '|' + p.sub));
  return r2(Math.max(0, sumOps(between('Расход', dAdd(today(), 1 - days), today()).filter(o => !o.payId && !fixed.has(o.cat + '|' + o.sub)))) / days);
}
const scheduled = to => payCalendar(today(), to).filter(r => r.status !== 'paid' && r.status !== 'skipped' && !r.p.toSavings);

function habitsHtml() {
  const days = seenDays(), list = between('Расход', dAdd(today(), 1 - Math.max(days, 1)), today()).filter(o => !o.refund);
  if (!list.length) return '';
  const total = sumOps(list), avg = total / list.length;
  const wd = WD_RU.map((n, i) => sumOps(list.filter(o => (dParse(o.date).getDay() + 6) % 7 === i))), mx = Math.max(1, ...wd);
  const big = list.filter(o => opBase(o) >= 3 * avg).sort((a, b) => opBase(b) - opBase(a)).slice(0, 5);
  const by = {}; list.forEach(o => { const k = (o.comment || '').trim().toLowerCase(); if (k) (by[k] = by[k] || []).push(o); });
  const rep = Object.values(by).filter(x => x.length >= 3).sort((a, b) => sumOps(b) - sumOps(a)).slice(0, 5);
  return `<h2 data-sum="${money(Math.round(total / days))} в день">Средние и крупные траты</h2><div class="card">
    <div class="sub" style="padding-top:6px">За последние ${days} дн.</div>
    ${irow('В среднем в день', money(Math.round(total / days)))}${irow('Средний чек', money(Math.round(avg)), 'покупок: ' + list.length)}
    ${WD_RU.map((n, i) => `<div class="row" style="display:block"><div style="display:flex;justify-content:space-between"><span>${n}</span><span>${money(Math.round(wd[i]))}</span></div><div class="bar"><i style="width:${Math.max(0, wd[i]) / mx * 100}%"></i></div></div>`).join('')}
    ${big.length ? '<div class="sub" style="padding-top:8px">Крупные (втрое больше среднего чека)</div>' + big.map(o => irow(o.comment || o.sub, money(opBase(o)), dShort(o.date) + ' · ' + o.cat)).join('') : ''}
    ${rep.length ? '<div class="sub" style="padding-top:8px">Повторяются (3 раза и больше)</div>' + rep.map(x => irow(x[0].comment, money(sumOps(x)), x.length + ' раз')).join('') : ''}
  </div>`;
}

function monthEndHtml() {
  const t = today(), end = dIso(new Date(+t.slice(0, 4), +t.slice(5, 7), 0)), left = dDiff(end, t);
  const spent = sumOps(between('Расход', t.slice(0, 8) + '01', t)), fix = sumOps0(scheduled(end).filter(r => r.p.kind === 'out')), usual = usualPerDay() * left;
  const mt = moneyToday();
  return `<h2 data-sum="к концу месяца ≈ ${money(Math.round(spent + fix + usual))}">Можно потратить сегодня</h2><div class="card">
    ${irow('Можно потратить сегодня', signed(mt.left), mt.perDay ? 'в день ' + money(Math.round(mt.perDay)) : '')}
    ${irow('Уже потрачено за месяц', money(Math.round(spent)))}${irow('Ещё платежи по расписанию', money(Math.round(fix)))}${irow('Обычные траты за ' + left + ' дн.', money(Math.round(usual)))}
    ${irow('Расход к концу месяца, прогноз', money(Math.round(spent + fix + usual)))}
    <p class="muted">Оценка по твоему темпу, не обещание.</p></div>`;
}
const sumOps0 = rows => r2(rows.reduce((s, r) => s + r.left, 0));

function forecast() {
  const t = today(), cash = totals(balances()).free, per = usualPerDay(), rows = scheduled(dAdd(t, 90));
  let fixed = cash, low = { v: cash, d: t }; const marks = [];
  for (let i = 0; i <= 90; i++) {
    const d = dAdd(t, i);
    rows.filter(r => r.due === d || (i === 0 && r.due < d)).forEach(r => { fixed += r.p.kind === 'out' ? -r.left : r.left; });
    const v = fixed - per * i;
    if (v < low.v) low = { v, d };
    if (i && i % 30 === 0) marks.push({ d, i, plan: r2(fixed), usual: r2(v), ins: sumOps0(rows.filter(r => r.p.kind === 'in' && r.due <= d)) });
  }
  return { cash, per, low, marks };
}
function forecastHtml() {
  if (!live().length) return '';
  const f = forecast(), last = f.marks[f.marks.length - 1];
  return `<h2 data-sum="через 90 дней ≈ ${signed(last.usual)}">Прогноз остатка на 90 дней</h2><div class="card">
    ${irow('Сейчас на обычных счетах', signed(f.cash))}
    ${f.marks.map(m => irow('Через ' + m.i + ' дней (' + dShort(m.d) + ')', signed(m.usual), 'только по расписанию: ' + signed(m.plan) + (m.ins ? ' · ожидаемые доходы внутри: ' + money(m.ins) : ''))).join('')}
    ${f.low.v < 0 ? `<div class="warn">⚠ Около ${dShort(f.low.d)} денег может не хватить: ${signed(f.low.v)}</div>` : irow('Самый низкий остаток', signed(f.low.v), dShort(f.low.d))}
    <p class="muted">Учтены платежи и поступления из «Бюджет → Платежи» и обычные траты ${money(Math.round(f.per))} в день. Без поступлений в расписании прогноз будет занижен.</p></div>`;
}

// Средний доход (свой + помощь) и расход в месяц по прожитым дням
function monthly() {
  const days = seenDays(); if (!days) return { days: 0, inc: 0, exp: 0 };
  const from = dAdd(today(), 1 - days), k = 30.4 / days;
  return { days, inc: r2((sumOps(between('Доход', from, today())) + sumOps(between('Помощь', from, today()))) * k), exp: r2(sumOps(between('Расход', from, today())) * k) };
}
function advice() {
  const out = { 'Срочно': [], 'Важно': [], 'Где сэкономить': [], 'На будущее': [] }, m = monthly(), pf = payForecast();
  pf.overdue.forEach(r => out['Срочно'].push(`Просрочен платёж «${r.p.name}»: ${money(r.left)}.`));
  if (!pf.enough) out['Срочно'].push(`На платежи не хватает ${money(pf.need - pf.cash)}.`);
  const f = forecast(); if (f.low.v < 0) out['Срочно'].push(`По прогнозу около ${dShort(f.low.d)} не хватит ${money(Math.round(-f.low.v))}.`);
  if (m.days < 30) return { out, note: `Остальные советы появятся после 30 дней учёта (сейчас ${m.days}).` };
  const sav = totals(balances()).sav, months = m.exp ? sav / m.exp : 0;
  if (m.exp && months < 3) out['Важно'].push(`Накоплений хватит на ${months.toFixed(1).replace('.', ',')} мес. расходов. Ориентир — 3–6 месяцев: ещё ${money(Math.round(3 * m.exp - sav))}.`);
  if (m.inc && m.exp > m.inc) out['Важно'].push(`Расходы больше поступлений на ${money(Math.round(m.exp - m.inc))} в месяц.`);
  const t = today(), now = between('Расход', dAdd(t, -29), t), before = between('Расход', dAdd(t, -89), dAdd(t, -30)), beforeDays = Math.min(60, m.days - 30);
  if (beforeDays >= 14) S.cfg.exp.forEach(c => {
    const a = sumOps(now.filter(o => o.cat === c.cat)), b = sumOps(before.filter(o => o.cat === c.cat)) * 30 / beforeDays;
    if (b > 0 && a > b * 1.2 && a - b > 2000) out['Где сэкономить'].push(`«${c.cat}»: ${money(Math.round(a))} за 30 дней, обычно ${money(Math.round(b))}. Разница ${money(Math.round(a - b))}.`);
  });
  if (m.inc) out['На будущее'].push(`Остаётся ${pct((m.inc - m.exp) / m.inc)} поступлений (${signed(m.inc - m.exp)} в месяц).`);
  return { out, note: '' };
}
function adviceHtml() {
  if (!live().length) return '';
  const { out, note } = advice(), n = Object.values(out).reduce((s, x) => s + x.length, 0);
  return `<h2 data-sum="${n ? n + ' совет(а)' : '✓'}">Финансовый помощник</h2><div class="card">
    ${Object.entries(out).filter(([, x]) => x.length).map(([k, x]) => `<div class="sub" style="padding-top:8px"><b>${k}</b></div>${x.map(s => `<div class="row">${esc(s)}</div>`).join('')}`).join('') || '<div class="row muted">Срочного нет.</div>'}
    ${note ? `<p class="muted">${esc(note)}</p>` : ''}<p class="muted">Это расчёты по твоему учёту, не инвестиционные рекомендации.</p></div>`;
}

// «Что, если?» — ничего не сохраняет и не меняет фактические данные
function whatIf(extra, cut, months, goal) {
  const m = monthly(), per = r2(m.inc - m.exp + extra + cut), sav = totals(balances()).total;
  return { per, end: r2(sav + per * months), need: goal > sav ? (per > 0 ? Math.ceil((goal - sav) / per) : Infinity) : 0 };
}
function whatIfHtml() {
  const m = monthly(); if (!m.days) return '';
  return `<h2>Что, если?</h2><div class="card" style="padding:10px 12px">
    <div class="muted">Сейчас в среднем: пришло ${money(Math.round(m.inc))}, ушло ${money(Math.round(m.exp))} в месяц.</div>
    <div class="grid2"><div><label class="f">Доход больше на, в месяц</label><input class="in" id="wiInc" inputmode="decimal" placeholder="0"></div><div><label class="f">Расход меньше на</label><input class="in" id="wiCut" inputmode="decimal" placeholder="0"></div></div>
    <div class="grid2"><div><label class="f">Через сколько месяцев</label><input class="in" id="wiM" inputmode="numeric" value="12"></div><div><label class="f">Хочу накопить</label><input class="in" id="wiGoal" inputmode="decimal" placeholder="необязательно"></div></div>
    <div class="info" id="wiOut"></div></div>`;
}
function bindWhatIf() {
  if (!$('#wiOut')) return;
  const upd = () => {
    const n = Math.max(1, Math.round(num($('#wiM').value)) || 12), goal = num($('#wiGoal').value), w = whatIf(num($('#wiInc').value), num($('#wiCut').value), n, goal);
    $('#wiOut').textContent = `В месяц будет оставаться ${signed(w.per)}. Через ${n} мес. всего денег ≈ ${signed(w.end)}.` + (goal ? (w.need === Infinity ? ' При таких цифрах до суммы не дойти.' : w.need ? ` До ${money(goal)} — примерно ${w.need} мес.` : ' Эта сумма уже есть.') : '');
  };
  ['wiInc', 'wiCut', 'wiM', 'wiGoal'].forEach(id => $('#' + id).addEventListener('input', upd)); upd();
}
// вызывается в конце экрана аналитики
function insightsAppend() {
  const end = $('#view').lastElementChild;
  const html = adviceHtml() + monthEndHtml() + forecastHtml() + habitsHtml() + whatIfHtml();
  if (end && end.tagName === 'P') end.insertAdjacentHTML('beforebegin', html); else $('#view').insertAdjacentHTML('beforeend', html);
  bindWhatIf();
}

// ---------- «Обзор»: итоги за неделю, квартал, год ----------
const PERIODS = [['7', 'Неделя', 7], ['91', 'Квартал', 91], ['365', 'Год', 365]];
function periodHtml() {
  if (!live().length) return '';
  const p = PERIODS.find(x => x[0] === S.ovPer) || PERIODS[0], n = p[2], t = today();
  const sums = (from, to) => ({ inc: sumOps(between('Доход', from, to)), help: sumOps(between('Помощь', from, to)), exp: sumOps(between('Расход', from, to)) });
  const a = sums(dAdd(t, 1 - n), t), b = sums(dAdd(t, 1 - 2 * n), dAdd(t, -n));
  const line = (l, k) => irow(l, money(Math.round(a[k])), b[k] ? 'за такой же срок до этого: ' + money(Math.round(b[k])) : '');
  return `<h2 data-sum="расход ${money(Math.round(a.exp))}">За период: ${p[1].toLowerCase()}</h2><div class="card">
    <div class="seg" style="padding-top:8px">${PERIODS.map(([k, l]) => `<button class="chip ${k === p[0] ? 'on' : ''}" data-ovper="${k}">${l}</button>`).join('')}</div>
    ${line('Свой доход', 'inc')}${line('Помощь', 'help')}${line('Расход', 'exp')}</div>`;
}
document.addEventListener('click', e => { const el = e.target.closest('[data-ovper]'); if (el) { S.ovPer = el.dataset.ovper; renderOverview(); } });
