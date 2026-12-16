'use strict';
/* Жизнь — инструменты: подушка в месяцах, ипотечный калькулятор, проверка покупки и «подождать 30 дней»,
   итоги года, кешбэк, фото чека, опыт за финансовые привычки. */

const monthLabel = n => n.toFixed(1).replace('.', ',') + ' мес.';

// ---------- Подушка в месяцах жизни ----------
function reserveHtml() {
  const sav = totals(balances()).sav, m = monthly(), goal = +S.cfg.reserveMonths || 6, have = m.exp ? sav / m.exp : 0;
  return `<h2 data-sum="${m.exp ? monthLabel(have) : '—'}">🛡 Подушка в месяцах жизни</h2><div class="card" style="padding:10px 12px">
    ${m.exp ? `${irow('Накопления', money(sav))}${irow('Расход в месяц, в среднем', money(Math.round(m.exp)), 'по последним ' + m.days + ' дн.')}${irow('Хватит на', monthLabel(have))}
    <div class="bar"><i style="width:${Math.min(100, have / goal * 100)}%"></i></div>
    <div class="sub">${have >= goal ? 'Цель достигнута' : 'До цели ещё ' + money(Math.round(goal * m.exp - sav))}</div>` : '<div class="muted">Появится, когда будут траты.</div>'}
    <label class="f">Моя цель, месяцев</label><input class="in" id="resGoal" inputmode="numeric" value="${goal}"></div>`;
}

// ---------- Ипотечный калькулятор (аннуитет) ----------
function mortgage(price, downPct, rate, years) {
  const loan = r2(price * (1 - downPct / 100)), n = Math.round(years * 12), i = rate / 1200;
  if (!(loan > 0 && n > 0)) return null;
  const pay = i > 0 ? loan * i / (1 - Math.pow(1 + i, -n)) : loan / n;
  return { down: r2(price - loan), loan, pay: r2(pay), total: r2(pay * n), over: r2(pay * n - loan) };
}
// Справка по программам Казахстана (только при основной валюте ₸). Проверено по официальным сайтам 17.12.2026;
// условия меняются — перед решением сверять на сайте. [название, ставка %, взнос %, лет, пояснение, ссылка]
const KZ_PROGRAMS = [
  ['7-20-25', 7, 20, 25, 'только новостройки; цена жилья до 20–30 млн ₸ по городу; не было жилья', 'https://baspana72025.kz/ru/faq'],
  ['Наурыз (Отбасы)', 7, 20, 19, '7% — для социально уязвимых, иначе 9%; депозит от 2 млн ₸, отбор по баллам', 'https://hcsbk.kz/ru/to-get-a-loan/nauryz/'],
  ['Отау (Отбасы)', 7, 20, 19, '7% — для социально уязвимых, иначе 9%; депозит от 1 млн ₸', 'https://hcsbk.kz/ru/to-get-a-loan/otau/'],
  ['Бақытты Отбасы', 2, 10, 19, 'для очередников отдельных категорий', 'https://hcsbk.kz/ru/affordable-housing/all-about-affordable-housing-programs/'],
  ['Нұрлы жер', 5, 20, 25, 'для вкладчиков-очередников, квартиры программы', 'https://hcsbk.kz/ru/affordable-housing/all-about-affordable-housing-programs/'],
];
const programsHtml = () => baseCur() !== 'KZT' ? '' : `<details style="margin-top:8px"><summary class="muted" style="font-weight:600">Программы Казахстана (на 17.12.2026)</summary>${KZ_PROGRAMS.map((p, i) => `<div class="row"><div style="flex:1;min-width:0"><div class="t">${esc(p[0])} · ${p[1]}% · взнос от ${p[2]}% · до ${p[3]} лет</div><div class="sub">${esc(p[4])} · <a href="${p[5]}" target="_blank" rel="noopener">сайт</a></div></div><button class="btn small light" data-mgp="${i}" style="margin:0;padding:4px 8px">Подставить</button></div>`).join('')}<div class="muted">Приём заявок и лимиты проверяй на сайте банка: они меняются.</div></details>`;
function mortgageHtml() {
  return `<h2>🏠 Ипотечный калькулятор</h2><div class="card" style="padding:10px 12px">
    <label class="f">Цена жилья</label><input class="in" id="mgPrice" inputmode="decimal" placeholder="0">
    <div class="grid2"><div><label class="f">Первый взнос, %</label><input class="in" id="mgDown" inputmode="decimal" value="20"></div><div><label class="f">Ставка, % годовых</label><input class="in" id="mgRate" inputmode="decimal" placeholder="из банка"></div></div>
    <label class="f">Срок, лет</label><input class="in" id="mgYears" inputmode="numeric" value="15">
    <div class="info" id="mgOut">Впиши цену и ставку</div>
    <p class="muted">Расчёт по равным платежам, без страховок и комиссий. Условия и ставку проверяй на сайте банка; это не совет брать кредит.</p>${programsHtml()}</div>`;
}
function bindMortgage() {
  const upd = () => {
    const w = mortgage(num($('#mgPrice').value), num($('#mgDown').value), num($('#mgRate').value), num($('#mgYears').value));
    if (!w || !$('#mgRate').value.trim()) return;
    const m = monthly(), free = m.inc - m.exp;
    $('#mgOut').textContent = `Взнос ${money(w.down)}, кредит ${money(w.loan)}. Платёж в месяц ≈ ${money(Math.round(w.pay))}. Переплата ≈ ${money(Math.round(w.over))}.` + (m.days >= 30 ? (free >= w.pay ? ' Платёж помещается в то, что у тебя сейчас остаётся.' : ` Сейчас остаётся ${signed(free)} в месяц — на платёж не хватает.`) : '');
  };
  ['mgPrice', 'mgDown', 'mgRate', 'mgYears'].forEach(id => $('#' + id).addEventListener('input', upd));
  document.querySelectorAll('[data-mgp]').forEach(b => b.onclick = () => { const p = KZ_PROGRAMS[+b.dataset.mgp]; $('#mgRate').value = p[1]; $('#mgDown').value = p[2]; $('#mgYears').value = p[3]; upd(); toast('Подставила: ' + p[0]); $('#mgPrice').scrollIntoView({ block: 'center' }); });
}

// ---------- Проверка покупки и «подождать 30 дней» ----------
const BUY_RULES = ['Это нужно мне, а не минутное желание?', 'Я буду этим пользоваться часто?', 'Нет ли похожего дома?', 'Покупка не помешает моим целям?', 'Это выгодные условия, я сравнила?'];
const buyRules = () => S.cfg.buyRules || BUY_RULES;
const wishes = () => (S.cfg.wishes || []).filter(w => !w.done);
function buyHtml() {
  const m = monthly(), perDay = m.exp / 30.4, t = today();
  return `<h2 data-sum="${wishes().length ? 'в списке ' + wishes().length : ''}">🛍 Купить или подождать</h2><div class="card" style="padding:10px 12px">
    <div class="grid2"><div><label class="f">Что</label><input class="in" id="buyName"></div><div><label class="f">Цена</label><input class="in" id="buyPrice" inputmode="decimal"></div></div>
    ${buyRules().map(q => `<label class="f" style="color:var(--ink)"><input type="checkbox" data-buyq> ${esc(q)}</label>`).join('')}
    <div class="info" id="buyOut">Впиши цену и отметь то, на что ответ «да».</div>
    <button class="btn small" id="buyWait">⏳ Подождать 30 дней</button><button class="btn small light" id="buyRulesEdit">Мои вопросы</button>
    ${wishes().map(w => { const left = 30 - dDiff(t, w.added); return `<div class="row"><div style="flex:1;min-width:0"><div class="t">${esc(w.name)} · ${money(w.price)}</div><div class="sub">${left > 0 ? 'ещё ' + left + ' дн. подумать' : '30 дней прошли — всё ещё хочется?'}${perDay ? ' · как ' + Math.round(w.price / perDay) + ' дн. обычных трат' : ''}</div></div><button class="btn small light" data-wdone="${w.id}" style="margin:0;padding:4px 8px">Убрать</button></div>`; }).join('')}</div>`;
}
function bindBuy() {
  const upd = () => {
    const price = num($('#buyPrice').value); if (!price) return;
    const all = document.querySelectorAll('[data-buyq]'), yes = [...all].filter(x => x.checked).length, m = monthly(), free = pocketState(mkey(today())).free;
    $('#buyOut').textContent = `«Да» на ${yes} из ${all.length}.${m.exp ? ` Это ${Math.round(price / (m.exp / 30.4))} дн. обычных трат.` : ''} ${price > free ? `В «Свободно» только ${signed(free)}.` : `После покупки в «Свободно» останется ${money(Math.round(free - price))}.`} ${yes < all.length ? 'Можно не спешить.' : ''}`;
  };
  $('#buyPrice').addEventListener('input', upd); document.querySelectorAll('[data-buyq]').forEach(x => x.onchange = upd);
  $('#buyWait').onclick = async () => {
    const name = $('#buyName').value.trim(), price = num($('#buyPrice').value);
    if (!name || !price) return toast('Впиши, что и за сколько');
    S.cfg.wishes = [...(S.cfg.wishes || []), { id: uid(), name, price, added: today() }]; await saveCfg(); toast('Записала, вернёмся через 30 дней'); renderTools();
  };
  $('#buyRulesEdit').onclick = async () => {
    const v = await dialog(`<b>Мои вопросы перед покупкой</b><div class="muted">Каждый с новой строки.</div><textarea class="in" data-dval rows="7">${esc(buyRules().join('\n'))}</textarea>`,
      [{ t: 'Сохранить', v: el => el.querySelector('[data-dval]').value }, { t: 'Отмена', v: null, light: true }]);
    if (v === null) return;
    const list = v.split('\n').map(s => s.trim()).filter(Boolean); S.cfg.buyRules = list.length ? list : null; await saveCfg(); renderTools();
  };
  document.querySelectorAll('[data-wdone]').forEach(b => b.onclick = async () => { S.cfg.wishes = S.cfg.wishes.map(w => w.id === b.dataset.wdone ? { ...w, done: true } : w); await saveCfg(); renderTools(); });
}

// ---------- Итоги года, инфляция, кешбэк ----------
const isCashback = o => o.type === 'Доход' && /к[эе]шб[эе]к/i.test(o.sub || '');
function yearData(y, upto) {
  const from = y + '-01-01', to = upto || y + '-12-31';
  const exp = between('Расход', from, to), cats = {}; exp.forEach(o => { cats[o.cat] = (cats[o.cat] || 0) + opBase(o); });
  const top = Object.entries(cats).sort((a, b) => b[1] - a[1])[0];
  const big = exp.slice().sort((a, b) => opBase(b) - opBase(a))[0];
  return { inc: sumOps(between('Доход', from, to)), help: sumOps(between('Помощь', from, to)), exp: sumOps(exp), n: exp.length, top, big, cash: sumOps(between('Доход', from, to).filter(isCashback)) };
}
function yearHtml() {
  const t = today(), y = t.slice(0, 4), a = yearData(y), prev = yearData(String(+y - 1), (+y - 1) + t.slice(4)), infl = S.cfg.inflation;
  if (!a.n && !a.inc) return '';
  const real = prev.exp && infl !== undefined && infl !== '' ? (a.exp / (prev.exp * (1 + infl / 100)) - 1) : null;
  return `<h2 data-sum="отложено ${signed(a.inc + a.help - a.exp)}">✨ Итоги ${y} года</h2><div class="card" style="padding:10px 12px">
    ${irow('Свой доход', money(Math.round(a.inc)))}${irow('Помощь', money(Math.round(a.help)))}${irow('Расход', money(Math.round(a.exp)), 'покупок: ' + a.n)}${irow('Отложено', signed(a.inc + a.help - a.exp))}
    ${a.top ? irow('Больше всего ушло на', money(Math.round(a.top[1])), a.top[0]) : ''}${a.big ? irow('Самая крупная покупка', money(opBase(a.big)), (a.big.comment || a.big.sub) + ' · ' + dShort(a.big.date)) : ''}
    ${irow('Кешбэк', money(Math.round(a.cash)))}
    ${prev.exp ? irow('Расход за тот же срок год назад', money(Math.round(prev.exp))) : ''}
    ${real !== null ? irow('Изменение расхода без учёта инфляции цен', (real >= 0 ? '+' : '−') + Math.abs(Math.round(real * 100)) + '%') : ''}
    <label class="f">Инфляция за год, % <span class="muted">(с сайта статистики своей страны)</span></label><input class="in" id="yInfl" inputmode="decimal" value="${infl ?? ''}"></div>`;
}

// ---------- Опыт за финансовые привычки (по желанию; по умолчанию выключено) ----------
const finXp = () => ({ on: false, week: 20, month: 50, ...(S.cfg.finXp || {}) });
function xpHtml() {
  const x = finXp();
  return `<h2 data-sum="${x.on ? 'включено' : 'выключено'}">🎮 Связь с игрой</h2><div class="card" style="padding:10px 12px">
    <label class="f" style="color:var(--ink)"><input type="checkbox" id="xpOn" ${x.on ? 'checked' : ''}> Начислять опыт за финансовые привычки</label>
    <div class="grid2"><div><label class="f">7 дней учёта подряд, XP</label><input class="in" id="xpWeek" inputmode="numeric" value="${x.week}"></div><div><label class="f">Месяц закрыт, XP</label><input class="in" id="xpMonth" inputmode="numeric" value="${x.month}"></div></div>
    <div class="muted">Начисляется один раз за каждую неделю и месяц, начиная с сегодняшних.</div></div>`;
}
async function finAward() {
  const x = finXp(); if (!x.on) return;
  const L = gameData(); if (!L || !Array.isArray(L.bonus)) return;
  const give = async (id, xp, reason) => { if (xp > 0 && !L.bonus.some(b => b.id === id)) { await putRec('bonus', { id, date: today(), xp, reason }); toast(`🎮 +${xp} XP · ${reason}`); } };
  const days = new Set(live().filter(okOp).map(o => o.date)), t = today();
  if (x.since && [0, 1, 2, 3, 4, 5, 6].every(i => days.has(dAdd(t, -i)) && dAdd(t, -i) >= x.since)) {
    const monday = dAdd(t, -((dParse(t).getDay() + 6) % 7)); await give('fin:week:' + monday, x.week, '7 дней учёта подряд');
  }
  for (const [M, c] of Object.entries(S.cfg.closed || {})) if (x.since && c.at >= x.since) await give('fin:close:' + M, x.month, 'Закрыт ' + mlabel(M).toLowerCase());
}

// ---------- Экран «Инструменты» (вкладка в «Бюджете») ----------
function renderTools() {
  $('#view').innerHTML = budgetSeg() + reserveHtml() + buyHtml() + mortgageHtml() + yearHtml() + (financeOnly() ? '' : xpHtml());
  bindBudgetSeg(); bindBuy(); bindMortgage();
  $('#resGoal').onchange = async e => { S.cfg.reserveMonths = Math.max(1, Math.round(num(e.target.value)) || 6); await saveCfg(); renderTools(); };
  if ($('#yInfl')) $('#yInfl').onchange = async e => { S.cfg.inflation = e.target.value.trim() === '' ? '' : num(e.target.value); await saveCfg(); renderTools(); };
  const saveXp = async () => {
    const on = $('#xpOn').checked, old = finXp();
    S.cfg.finXp = { on, week: Math.max(0, Math.round(num($('#xpWeek').value))), month: Math.max(0, Math.round(num($('#xpMonth').value))), since: on ? (old.on && old.since) || today() : '' };
    await saveCfg(); renderTools();
  };
  ['xpOn', 'xpWeek', 'xpMonth'].forEach(id => { if ($('#' + id)) $('#' + id).onchange = saveXp; });
}

// ---------- Кешбэк прямо в форме траты ----------
const cashbackRowHtml = d => (S.edit || d.type !== 'Расход' || d.split || d.cur) ? '' :
  `<label class="f">Кешбэк за эту покупку <span class="muted">(если пришёл сразу)</span></label><input class="in" id="cashback" inputmode="decimal" value="${esc(d.cashback || '')}" placeholder="0">`;
async function addCashback(amount, op) {
  let c = S.cfg.inc.find(x => x.subs.some(s => /к[эе]шб[эе]к/i.test(s)));
  if (!c) { c = { cat: 'Банк', subs: ['Кэшбэк и бонусы'] }; const same = S.cfg.inc.find(x => x.cat === 'Банк'); if (same) { same.subs.push(c.subs[0]); c = same; } else S.cfg.inc.push(c); await saveCfg(); }
  const now = Date.now() + 1;
  const inc = { id: uid(), type: 'Доход', date: op.date, amount, account: op.account, cat: c.cat, sub: c.subs.find(s => /к[эе]шб[эе]к/i.test(s)), person: '', to: '', amountTo: 0, rate: op.rate || 0, comment: 'кешбэк' + (op.comment ? ': ' + op.comment : ''), createdAt: now, updatedAt: now, device: DEVICE, deleted: false };
  if (!validate(inc)) { S.ops.push(inc); await DB.put(inc); }
}

// ---------- Фото чека: только на этом устройстве, в облако не уходит ----------
const photoKey = id => 'photo:' + id;
function shrinkPhoto(file) {
  return new Promise((res, rej) => {
    const img = new Image(), url = URL.createObjectURL(file);
    img.onload = () => { const k = Math.min(1, 1600 / Math.max(img.width, img.height)), c = document.createElement('canvas'); c.width = Math.round(img.width * k); c.height = Math.round(img.height * k); c.getContext('2d').drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url); res(c.toDataURL('image/jpeg', .72)); };
    img.onerror = () => rej(new Error('не картинка')); img.src = url;
  });
}
const photoRowHtml = d => d.split ? '' : `<div style="margin-top:8px"><label class="chip" style="display:inline-block">📷 ${d.photo ? 'Заменить фото чека' : 'Фото чека'}<input type="file" accept="image/*" id="photoFile" hidden></label>
  <div id="photoBox">${d.photo ? `<img src="${d.photo}" alt="чек" style="max-width:100%;border-radius:12px;margin-top:6px"><button class="mini-btn" id="photoDel">убрать фото</button>` : ''}</div></div>`;
function bindPhotoRow(d, sync) {
  if (S.edit && d.photo === undefined) DB.get(photoKey(S.edit)).then(p => { d.photo = p || ''; if (p && S.tab === 'add' && S.draft === d) { sync(); renderAdd(); } });
  if ($('#photoFile')) $('#photoFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    try { const p = await shrinkPhoto(f); sync(); d.photo = p; d.photoNew = true; renderAdd(); } catch (err) { toast('⚠ ' + err.message); }
  };
  if ($('#photoDel')) $('#photoDel').onclick = () => { sync(); d.photo = ''; d.photoNew = true; renderAdd(); };
}
