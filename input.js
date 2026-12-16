'use strict';
/* Жизнь — удобный ввод: свои окна вместо браузерных, калькулятор, долги в форме «+»,
   траты в другой валюте, назначение поступления, ввод нескольких трат текстом.
   Подключается после app.js. */

// ---------- Свои окна вместо confirm() и prompt() ----------
function dialog(html, btns, onOpen) {
  return new Promise(res => {
    const el = document.createElement('div'); el.className = 'modal dlg';
    el.innerHTML = `<div class="modal-box">${html}<div class="err" data-derr></div>${btns.map((b, k) => `<button class="btn ${b.light ? 'light' : ''}" data-mb="${k}">${esc(b.t)}</button>`).join('')}</div>`;
    document.body.appendChild(el);
    el.querySelectorAll('[data-mb]').forEach(x => x.onclick = () => {
      const b = btns[+x.dataset.mb], v = typeof b.v === 'function' ? b.v(el) : b.v;
      if (v === undefined) return;            // кнопка не готова закрыть окно (ошибка показана внутри)
      el.remove(); res(v);
    });
    if (onOpen) onOpen(el);
  });
}
const dlgText = t => `<div style="white-space:pre-line;text-align:left">${esc(t)}</div>`;
const ask = (text, yes = 'Да') => dialog(dlgText(text), [{ t: yes, v: true }, { t: 'Отмена', v: false, light: true }]);
const askText = (text, def = '', numeric = false) => dialog(
  `${dlgText(text)}<input class="in" data-dval style="margin-top:8px" ${numeric ? 'inputmode="decimal"' : ''} value="${esc(def)}">`,
  [{ t: 'Готово', v: el => el.querySelector('[data-dval]').value }, { t: 'Отмена', v: null, light: true }],
  el => el.querySelector('[data-dval]').focus());

// ---------- Калькулятор в полях суммы ----------
const isAmountField = el => el && el.tagName === 'INPUT' && el.getAttribute('inputmode') === 'decimal';
function calcHint(el) {
  if (calcValue(el.value) === null) return;
  el.value = String(calcValue(el.value));
  toast('= ' + el.value.replace('.', ','));
}
// перехватываем раньше обработчиков полей, чтобы они получили уже готовое число
document.addEventListener('change', e => { if (isAmountField(e.target)) calcHint(e.target); }, true);
const calcBar = document.createElement('div');
calcBar.className = 'calcbar';
calcBar.innerHTML = ['+', '−', '×', '÷', '='].map(k => `<button type="button" data-ck="${k}">${k}</button>`).join('');
calcBar.addEventListener('pointerdown', e => e.preventDefault());   // клавиатура не закрывается
calcBar.addEventListener('click', e => {
  const k = e.target.dataset.ck, el = document.activeElement; if (!k || !isAmountField(el)) return;
  if (k === '=') calcHint(el); else el.value = el.value.replace(/[+\-−×÷*/]\s*$/, '') + k;
  el.dispatchEvent(new Event('input', { bubbles: true }));
});
document.addEventListener('focusin', e => {
  if (!isAmountField(e.target)) return calcBar.remove();
  const r = e.target.getBoundingClientRect();
  calcBar.style.top = (r.bottom + window.scrollY + 2) + 'px';
  calcBar.style.left = Math.max(8, Math.min(r.left, innerWidth - 228)) + 'px';
  document.body.appendChild(calcBar);
});
document.addEventListener('focusout', () => setTimeout(() => { if (!isAmountField(document.activeElement)) calcBar.remove(); }, 0));
// «остаток» в строках разделённого чека: всё нераспределённое — в первую пустую строку
function fillRest(d) {
  const rows = [...document.querySelectorAll('[data-spamt]')], total = num($('#amount').value);
  const target = rows.find(x => !num(x.value)) || rows[rows.length - 1]; if (!target) return;
  const rest = r2(total - rows.filter(x => x !== target).reduce((s, x) => s + num(x.value), 0));
  if (rest <= 0) return toast('Распределять нечего');
  target.value = rest; target.dispatchEvent(new Event('input', { bubbles: true }));
}

// ---------- Долги прямо в форме «+» и покупки «за других» ----------
const shopPerson = () => S.cfg.shopPerson || '';   // за кого чаще всего покупают — спрашиваем один раз
function debtRow(d) {
  if (S.edit) return '';
  const open = debts().map(x => ({ x, rest: debtBalance(x) })).filter(i => i.rest > 0);
  const shop = d.type === 'Расход' && !d.split ? `<button class="chip" id="forShop">🤝 Купила за других — вернут</button>` : '';
  return `<div class="quick">${open.map(({ x, rest }) => `<button class="chip" data-qdebt="${x.id}">${isLent(x) ? '💰 Вернули' : '💳 Оплатить'}: ${esc(x.name)} · ${money(rest)}</button>`).join('')}${shop}<button class="chip" id="textEntry">✍ Несколько трат текстом</button></div>`;
}
function bindDebtRow(d, sync) {
  document.querySelectorAll('[data-qdebt]').forEach(b => b.onclick = () => {
    const x = debts().find(y => y.id === b.dataset.qdebt), rest = debtBalance(x), lent = isLent(x), base = newDraft();
    S.draft = { ...base, type: lent ? 'Мне вернули долг' : 'Я вернула долг', amount: String(lent ? rest : Math.min(+x.monthly || rest, rest)), account: x.account || base.account, person: x.person || '', debtId: x.id, payId: lent ? '' : 'debt:' + x.id };
    S.autoHint = ''; renderAdd();
  });
  if ($('#forShop')) $('#forShop').onclick = async () => {
    sync();
    let person = shopPerson();
    if (!person) person = (await askText('Кто вернёт деньги? Например: Мама, Соседка, Работа') || '').trim();
    if (!person) return;
    if (!S.cfg.people.some(p => p.name === person)) { S.cfg.people.push({ name: person, role: 'Другое' }); await saveCfg(); }
    const x = debts().find(y => y.id === S.cfg.shopDebt);
    Object.assign(d, { type: 'Заём выдан', cat: '', sub: '', person, debtId: x ? x.id : '', shop: true });
    S.autoHint = 'Это не твой расход: деньги уйдут со счёта и появятся в «Мне должны»'; renderAdd();
  };
}

// ---------- Трата в другой валюте со счёта в основной ----------
const curAllowed = d => { const T = TYPE[d.type]; return !T.to && !d.split && curOf(d.account) === baseCur(); };
// при открытии сохранённой операции возвращаем в поле исходную сумму
function curInit(d) {
  if (d.origCur) { d.cur = d.origCur; d.charged = String(d.amount); d.amount = String(d.origAmount); delete d.origCur; delete d.origAmount; }
  if (d.cur && !curAllowed(d)) { delete d.cur; delete d.charged; delete d.curRate; }
  if (d.cur && !d.curRate) d.curRate = d.charged && num(d.amount) ? String(+(num(d.charged) / num(d.amount)).toFixed(4)) : (Rates.get(d.cur) ? String(+Rates.get(d.cur).toFixed(4)) : '');
}
const curCharged = d => num(d.charged) || r2(num(d.amount) * num4(d.curRate));
const num4 = s => { const v = parseFloat(String(s ?? '').replace(/\s/g, '').replace(',', '.')); return isFinite(v) && v > 0 ? v : 0; };
function curRowHtml(d) {
  if (!curAllowed(d)) return '';
  const opts = CURRENCIES.filter(c => !c.metal).map(c => `<option value="${c.code === baseCur() ? '' : c.code}" ${(d.cur || '') === (c.code === baseCur() ? '' : c.code) ? 'selected' : ''}>${esc(c.sym)} · ${esc(c.name)}</option>`).join('');
  const s = d.cur ? CUR[d.cur].sym : '';
  return `<div class="currow"><span class="muted">Сумма в</span><select class="chip" id="opCur">${opts}</select></div>
    ${d.cur ? `<div class="grid2"><div><label class="f">Курс: 1 ${esc(s)} =</label><input class="in" id="curRate" inputmode="decimal" value="${esc(d.curRate || '')}" placeholder="курс"></div>
      <div><label class="f">Спишется, ${esc(CUR[baseCur()].sym)}</label><input class="in" id="charged" inputmode="decimal" value="${esc(d.charged || '')}" placeholder="${curCharged(d) || 'по курсу'}"></div></div>
      <div class="muted">Банк может списать чуть иначе — впиши точную сумму из приложения банка.</div>` : ''}`;
}
function bindCurRow(d, sync) {
  const el = $('#opCur'); if (!el) return;
  el.onchange = () => {
    sync(); d.cur = el.value; delete d.charged; delete d.curRate; if (!d.cur) delete d.cur;
    renderAdd();
    if (d.cur && Rates.stale() && navigator.onLine !== false) Rates.refresh().then(() => { if (S.tab === 'add' && !d.curRate) renderAdd(); }).catch(() => {});
  };
  const upd = () => { const c = $('#charged'); if (c) c.placeholder = r2(num($('#amount').value) * num4($('#curRate').value)) || 'по курсу'; };
  if ($('#curRate')) { $('#curRate').addEventListener('input', upd); $('#amount').addEventListener('input', upd); }
}
// из черновика в операцию: основная сумма — списанная, исходная хранится рядом
function curApply(d, op) {
  delete op.cur; delete op.charged; delete op.curRate; delete op.origCur; delete op.origAmount;
  if (!d.cur) return '';
  op.origCur = d.cur; op.origAmount = num(d.amount); op.amount = curCharged(d);
  return op.amount > 0 ? '' : 'Укажи курс или сумму списания';
}

// ---------- Для чего деньги: сразу в карман ----------
function dstRowHtml(d) {
  if (S.edit || !(d.type === 'Доход' || d.type === 'Помощь')) return '';
  const list = pocketState(S.month).list.filter(p => !p.linkSavings);
  return `<label class="f">Для чего эти деньги <span class="muted">(необязательно — сразу в карман)</span></label><select class="in" id="dst"><option value="">Распределю потом</option>${list.map(p => `<option value="${esc(p.name)}" ${d.dst === p.name ? 'selected' : ''}>${esc((p.kind === 'goal' ? '🎯 ' : '') + (p.label || p.name))}</option>`).join('')}</select>`;
}

// ---------- Несколько трат одним текстом ----------
function parseSpends(text) {
  return String(text).split(/\n|;|,\s+/).map(s => s.trim()).filter(Boolean).map(line => {
    const sum = '(\\d[\\d ]*(?:[.,]\\d+)?(?:\\s*[+*×−-]\\s*\\d+(?:[.,]\\d+)?)*)\\s*(?:₸|тг|тенге)?';
    let m = line.match(new RegExp('^(.*?)[\\s:—-]*' + sum + '$', 'i'));
    if (m && m[1].trim()) return { comment: m[1].trim(), amount: num(m[2]), line };
    m = line.match(new RegExp('^' + sum + '\\s+(.+)$', 'i'));
    return m ? { comment: m[2].trim(), amount: num(m[1]), line } : { comment: line, amount: 0, line };
  });
}
async function textEntry() {
  const raw = await dialog(
    `<b>✍ Несколько трат текстом</b><div class="muted">Например: кофе 1500, такси 2000. Каждую трату можно с новой строки.</div>
     <textarea class="in" data-dval rows="5" style="margin-top:8px"></textarea>`,
    [{ t: 'Дальше', v: el => el.querySelector('[data-dval]').value }, { t: 'Отмена', v: null, light: true }],
    el => el.querySelector('[data-dval]').focus());
  if (!raw) return;
  const rows = parseSpends(raw), good = rows.filter(r => r.amount > 0), bad = rows.filter(r => !(r.amount > 0));
  if (!good.length) return toast('Не нашла сумм — напиши, например: кофе 1500');
  const pairs = S.cfg.exp.flatMap(c => c.subs.map(s => ({ cat: c.cat, sub: s.name })));
  good.forEach(r => { const t = { type: 'Расход', comment: r.comment, cat: '', sub: '' }; autoFill(t); r.k = pairs.findIndex(p => p.cat === t.cat && p.sub === t.sub); });
  const accs = openAccs().filter(a => accCur(a) === baseCur()), start = newDraft();
  const picked = await dialog(
    `<b>Проверь и сохрани</b>
     <div class="grid2"><div><label class="f">Счёт</label><select class="in" data-tacc>${accs.map(a => `<option ${a.name === start.account ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select></div>
     <div><label class="f">Дата</label><input class="in" type="date" data-tdate value="${today()}"></div></div>
     ${good.map((r, i) => `<div style="text-align:left;margin-top:8px"><b>${esc(r.comment)}</b> · ${money(r.amount)}<select class="in" data-tcat="${i}"><option value="-1">категория…</option>${pairs.map((p, k) => `<option value="${k}" ${k === r.k ? 'selected' : ''}>${esc(p.cat + ' · ' + p.sub)}</option>`).join('')}</select></div>`).join('')}
     ${bad.length ? `<div class="warn" style="margin-top:8px">Без суммы, не сохранятся: ${esc(bad.map(r => r.line).join('; '))}</div>` : ''}`,
    [{ t: 'Сохранить', v: el => {
      const cats = [...el.querySelectorAll('[data-tcat]')].map(s => +s.value);
      if (cats.some(k => k < 0)) { el.querySelector('[data-derr]').textContent = '⚠ Выбери категорию у каждой траты'; return undefined; }
      return { cats, account: el.querySelector('[data-tacc]').value, date: el.querySelector('[data-tdate]').value };
    } }, { t: 'Отмена', v: null, light: true }]);
  if (!picked) return;
  const now = Date.now();
  const ops = good.map((r, i) => ({ id: uid(), type: 'Расход', date: picked.date, amount: r.amount, account: picked.account, ...pairs[picked.cats[i]], comment: r.comment, person: '', to: '', amountTo: 0, rate: 0, createdAt: now + i, updatedAt: now + i, device: DEVICE, deleted: false }));
  for (const o of ops) { const e = validate(o); if (e) return toast('⚠ ' + e); }
  for (const o of ops) { S.ops.push(o); await DB.put(o); }
  Sync.soon(); S.draft = null; S.month = mkey(picked.date);
  toast(`Сохранено трат: ${ops.length} на ${money(ops.reduce((s, o) => s + o.amount, 0))}`);
  setTab('history');
}
