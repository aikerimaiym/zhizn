'use strict';
/* Жизнь — общие элементы нового интерфейса (значки, нижняя панель, «+») и экран «Операции». */

// ---------- Контурные значки ----------
const ICONS = {
  home: '<path d="M3 11 12 4l9 7"/><path d="M5 10v10h14V10"/>', food: '<path d="M7 3v8M4 3v4a3 3 0 0 0 6 0V3M7 11v10M17 3c-2 2-3 5-3 8h3v10"/>',
  bus: '<rect x="5" y="4" width="14" height="13" rx="3"/><path d="M5 11h14M8 20v-3M16 20v-3"/>', car: '<path d="M5 16v-4l2-5h10l2 5v4M4 12h16v5H4zM7 19v-2M17 19v-2"/>',
  heart: '<path d="M12 20s-8-5-8-11a4 4 0 0 1 8-1 4 4 0 0 1 8 1c0 6-8 11-8 11z"/>', sport: '<path d="M4 9v6M7 7v10M17 7v10M20 9v6M7 12h10"/>',
  drop: '<path d="M12 3s6 7 6 11a6 6 0 0 1-12 0c0-4 6-11 6-11z"/>', shirt: '<path d="M8 4 3 7l2 4 2-1v10h10V10l2 1 2-4-5-3a4 4 0 0 1-8 0z"/>',
  book: '<path d="M4 5c3-1 6 0 8 2 2-2 5-3 8-2v13c-3-1-6 0-8 2-2-2-5-3-8-2z"/><path d="M12 7v13"/>', camera: '<rect x="3" y="7" width="18" height="13" rx="3"/><circle cx="12" cy="13.5" r="3.5"/><path d="M8 7l1.5-3h5L16 7"/>',
  phone: '<rect x="7" y="3" width="10" height="18" rx="2"/><path d="M11 18h2"/>', ticket: '<path d="M3 7h18v4a2 2 0 0 0 0 4v3H3v-3a2 2 0 0 0 0-4z"/><path d="M14 7v11"/>',
  plane: '<path d="M21 4 3 11l7 3 3 7z"/>', gift: '<rect x="4" y="10" width="16" height="10" rx="1"/><path d="M3 7h18v3H3zM12 7v13M12 7C9 2 5 5 9 7M12 7c3-5 7-2 3 0"/>',
  people: '<circle cx="9" cy="8" r="3"/><path d="M3 20c0-4 3-6 6-6s6 2 6 6M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6"/>', tag: '<path d="M4 4h7l9 9-7 7-9-9z"/><circle cx="8.5" cy="8.5" r="1"/>',
  in: '<path d="M12 4v13M6 12l6 6 6-6M5 21h14"/>', out: '<path d="M12 20V7M6 12l6-6 6 6M5 3h14"/>', swap: '<path d="M4 8h14l-4-4M20 16H6l4 4"/>',
  filter: '<path d="M4 6h16M7 12h10M10 18h4"/>', search: '<circle cx="11" cy="11" r="6"/><path d="m20 20-4.5-4.5"/>', plus: '<path d="M12 5v14M5 12h14"/>',
  target: '<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3.5"/>', wallet: '<path d="M4 7h15a1 1 0 0 1 1 1v11H4a1 1 0 0 1-1-1V6a2 2 0 0 1 2-2h11"/><path d="M16 13h.01"/>',
};
const icon = n => `<svg class="ico" viewBox="0 0 24 24" aria-hidden="true">${ICONS[n] || ICONS.tag}</svg>`;
const CAT_ICON = [[/жиль|быт|аренд/i, 'home'], [/пита|еда|продукт|кафе/i, 'food'], [/транспорт|такси/i, 'bus'], [/авто/i, 'car'], [/здоров|лекар/i, 'heart'], [/спорт/i, 'sport'], [/красот|уход/i, 'drop'], [/одежд|обув/i, 'shirt'], [/образов|учеб/i, 'book'], [/блог/i, 'camera'], [/подписк|связ/i, 'phone'], [/развлеч|отдых/i, 'ticket'], [/путешеств/i, 'plane'], [/подар|праздн/i, 'gift'], [/семь/i, 'people']];
const catIcon = cat => (CAT_ICON.find(([r]) => r.test(cat || '')) || [0, 'tag'])[1];

// ---------- Нижняя панель ----------
function sheet(html, onOpen) {
  const old = $('#sheet'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'sheet'; el.className = 'modal sheet';
  el.innerHTML = `<div class="modal-box" role="dialog" aria-modal="true"><div class="grab"></div>${html}</div>`;
  const close = () => el.remove();
  el.addEventListener('click', e => { if (e.target === el || e.target.closest('[data-close]')) close(); });
  document.body.appendChild(el);
  if (onOpen) onOpen(el, close);
  return close;
}
document.addEventListener('keydown', e => { if (e.key === 'Escape' && $('#sheet')) $('#sheet').remove(); });

// ---------- «+»: быстрый выбор ----------
function startOp(type) {
  S.backTab = S.tab === 'add' ? null : S.tab; S.edit = null; S.editGroup = null;
  S.draft = { ...newDraft(), type }; setTab('add');
}
function quickAdd() {
  const main = [['Расход', 'out'], ['Доход', 'in'], ['Перевод между счетами', 'swap'], ['Помощь', 'gift']];
  const rest = TYPES.filter(t => !main.some(m => m[0] === t.t));
  const game = !financeOnly() && (S.tab === 'plan' || LIFE_TABS.includes(S.tab));
  sheet(`<b>Что добавить?</b><div class="quickgrid">${main.map(([t, i]) => `<button data-op="${esc(t)}">${icon(i)}<span>${t === 'Перевод между счетами' ? 'Перевод' : t}</span></button>`).join('')}</div>
    <details><summary>Другие операции</summary>${rest.map(t => `<button class="line" data-op="${esc(t.t)}">${esc(t.t)}</button>`).join('')}</details>
    ${game ? '<button class="line" data-life>Дело или трекер</button>' : ''}`, (el, close) => {
    el.querySelectorAll('[data-op]').forEach(b => b.onclick = () => { close(); startOp(b.dataset.op); });
    const l = el.querySelector('[data-life]'); if (l) l.onclick = () => { close(); plusMenu(); };
  });
}
// «+» прячется при прокрутке вниз, чтобы не закрывать записи
let lastY = 0;
addEventListener('scroll', () => {
  const y = scrollY, down = y > lastY + 4, up = y < lastY - 4, end = innerHeight + y >= document.documentElement.scrollHeight - 8;
  if (down && y > 60 && !end) document.body.classList.add('fabhide'); else if (up || end || y < 60) document.body.classList.remove('fabhide');
  lastY = y;
}, { passive: true });

// ---------- Отмена удаления ----------
function undoBar(text, ids) {
  const old = $('#undo'); if (old) old.remove();
  const el = document.createElement('div'); el.id = 'undo'; el.className = 'undo';
  el.innerHTML = `<span>${esc(text)}</span><button>Отменить</button>`;
  document.body.appendChild(el);
  const t = setTimeout(() => el.remove(), 8000);
  el.querySelector('button').onclick = async () => { clearTimeout(t); el.remove(); await restoreOp(ids[0]); };
}

// ---------- Операции ----------
const HF0 = () => ({ per: 'month', from: '', to: '', type: '', cat: '', acc: '', person: '', min: '', max: '' });
const hf = () => S.hf || (S.hf = HF0());
function opList() {
  const f = hf(), q = S.q.trim().toLowerCase();
  const inPer = o => f.per === 'all' ? true : f.per === 'range' ? (!f.from || o.date >= f.from) && (!f.to || o.date <= f.to) : mkey(o.date) === S.month;
  const min = f.min === '' ? null : num(f.min), max = f.max === '' ? null : num(f.max);
  return live().filter(o => !isPocketOp(o) && inPer(o) && (!f.type || o.type === f.type) && (!f.cat || o.cat === f.cat) && (!f.acc || o.account === f.acc || o.to === f.acc) && (!f.person || o.person === f.person))
    .filter(o => { const v = Math.abs(opBase(o)); return (min === null || v >= min) && (max === null || v <= max); })
    .filter(o => !q || [o.type, o.cat, o.sub, o.person, o.comment, o.account, o.to, String(o.amount)].join(' ').toLowerCase().includes(q))
    .sort((a, b) => (b.date + b.createdAt).localeCompare(a.date + a.createdAt));
}
// всё, что нужно для строки и подробностей; чек из нескольких частей — одна запись
function opView(o) {
  const T = TYPE[o.type], err = validate(o), grp = o.groupId ? live().filter(x => x.groupId === o.groupId) : null;
  const byAcc = grp && new Set(grp.map(x => x.account)).size > 1, c = curOf(o.account), sum = grp ? r2(grp.reduce((a, x) => a + x.amount, 0)) : o.amount;
  const kind = o.refund ? 'in' : !T || T.to ? 'move' : T.sign > 0 ? 'in' : 'out';
  const amount = T && T.fx ? `${fmt(o.amount, c)} → ${fmt(o.amountTo, curOf(o.to))}` : o.refund ? '+' + fmt(-o.amount, c) : (kind === 'move' ? '' : kind === 'in' ? '+' : '−') + fmt(sum, c);
  const short = grp ? (byAcc ? `${o.sub} · ${grp.length} счёта` : [...new Set(grp.map(x => x.sub || x.cat))].join(', ')) : T && T.grp ? o.sub : o.person || (T && T.to ? `${o.account} → ${o.to}` : o.type);
  const title = (o.comment || '').trim() || (grp && !byAcc ? 'Чек' : short);
  const acc = byAcc ? grp.map(x => x.account).join(' + ') : o.account;
  const note = [acc, title !== short ? short : '', o.type === 'Расход' || o.type === 'Доход' ? '' : o.refund ? 'возврат' : o.type === 'Перевод между счетами' ? 'перевод' : o.type.toLowerCase()].filter((x, i, a) => x && a.indexOf(x) === i && x !== title).join(' · ');
  const ic = o.type === 'Помощь' ? 'gift' : T && T.to ? 'swap' : o.type === 'Расход' || o.refund ? catIcon(o.cat) : kind === 'in' ? 'in' : 'out';
  const color = o.type === 'Расход' || o.refund ? catColors()[o.cat] || 'var(--muted)' : kind === 'in' ? 'var(--greenInk)' : 'var(--muted)';
  return { T, err, grp, byAcc, c, sum, kind, amount, short, title, note, ic, color };
}
function opRow(o) {
  const v = opView(o);
  return `<button class="op" data-opid="${o.id}"><span class="opic" style="color:${v.color}">${icon(v.ic)}</span>
    <span class="opmid"><span class="opt">${v.err ? '<b class="neg">Ошибка · </b>' : ''}${esc(v.title)}</span><span class="opn">${esc(v.note)}</span></span>
    <span class="opsum k-${v.kind}">${esc(v.amount)}</span></button>`;
}
// Строки карточки про возвраты: у траты — «Возвращено N из M», у возврата — «За трату …»
function refundInfoLines(o, line) {
  const c = curOf(o.account);
  if (o.refund) {
    const src = o.refundOf && S.ops.find(x => x.id === o.refundOf);
    return src ? line('За трату', `${src.date.split('-').reverse().slice(0, 2).join('.')} · ${src.comment || src.cat} · ${fmt(src.amount, curOf(src.account))}`) : '';
  }
  const back = o.type === 'Расход' ? refundedOf(o.id) : 0;
  return back > 0 ? line('Возвращено', `${fmt(back, c)} из ${fmt(o.amount, c)}${back >= o.amount ? ' · полностью' : ''}`) : '';
}
function bindOpRows(root = document) { root.querySelectorAll('[data-opid]').forEach(b => b.onclick = () => opDetails(b.dataset.opid)); }
function editOp(o) {
  S.opsScroll = scrollY; S.edit = o.id; S.editGroup = o.groupId || null; S.draft = o.groupId ? groupDraft(o.groupId) : { ...o }; S.autoHint = ''; setTab('add');
}
function opDetails(id) {
  const o = S.ops.find(x => x.id === id); if (!o) return;
  const v = opView(o), after = runningBalances(), rest = {};
  for (const x of (v.grp || [o]).slice().sort((a, y) => String(a.createdAt).localeCompare(String(y.createdAt)))) Object.assign(rest, after[x.id]);
  const d = new Date(o.date + 'T00:00').toLocaleDateString('ru-RU', { day: 'numeric', month: 'long', year: 'numeric' });
  const line = (l, x) => x ? `<div class="kv"><span>${l}</span><b>${esc(x)}</b></div>` : '';
  sheet(`<div class="dsum k-${v.kind}">${esc(v.amount)}</div><div class="dtitle">${esc(v.title)}</div>
    ${v.err ? `<div class="warn">Операция не входит в итоги: ${esc(v.err)}</div>` : ''}
    ${line('Тип', o.refund ? 'Возврат покупки' : o.type)}${line('Дата', d)}${line('Счёт', v.T && v.T.to ? `${o.account} → ${o.to}` : v.byAcc ? '' : o.account)}
    ${v.byAcc ? v.grp.map(x => line(x.account, fmt(x.amount, curOf(x.account)))).join('') : ''}
    ${v.grp && !v.byAcc ? v.grp.map(x => line(`${x.cat} · ${x.sub}`, fmt(x.amount, v.c))).join('') : line('Категория', o.cat ? [o.cat, o.sub].filter(Boolean).join(' · ') : '')}
    ${line('От кого / кому', o.person)}${line('Примечание', o.comment)}${refundInfoLines(o, line)}${o.origCur ? line('В валюте покупки', fmt(o.origAmount, o.origCur)) : ''}
    ${v.T && !v.T.to && v.c !== baseCur() ? line('В основной валюте', money(opBase(o))) : ''}
    ${Object.keys(rest).map(n => line('Остаток после' + (Object.keys(rest).length > 1 ? ' · ' + n : ''), fmt(rest[n], curOf(n)))).join('')}
    <button class="btn" data-edit>Изменить</button>${o.groupId ? '' : '<button class="btn light" data-repeat>Повторить сегодня</button>'}<button class="btn danger" data-remove>${o.groupId ? 'Удалить весь чек' : 'Удалить'}</button>`, (el, close) => {
    el.querySelector('[data-edit]').onclick = () => { close(); editOp(o); };
    const rep = el.querySelector('[data-repeat]'); if (rep) rep.onclick = () => { close(); S.backTab = S.tab; S.edit = null; S.editGroup = null; S.draft = fillFrom(o, true); S.autoHint = ''; setTab('add'); };
    el.querySelector('[data-remove]').onclick = async () => {
      close();
      const ids = o.groupId ? live().filter(x => x.groupId === o.groupId).map(x => x.id) : [o.id];
      await softDelete(ids); Sync.soon(); render(); undoBar(o.groupId ? 'Чек удалён' : 'Операция удалена', ids);
    };
  });
}

const chipsOf = f => [
  f.per === 'all' && ['per', 'Всё время'], f.per === 'range' && ['per', `${f.from ? dHuman(f.from) : '…'} — ${f.to ? dHuman(f.to) : '…'}`],
  f.type && ['type', f.type], f.acc && ['acc', f.acc], f.cat && ['cat', f.cat], f.person && ['person', f.person],
  f.min !== '' && ['min', 'от ' + money(num(f.min))], f.max !== '' && ['max', 'до ' + money(num(f.max))],
].filter(Boolean);
function opsBody() {
  const f = hf(), list = opList(), chips = chipsOf(f);
  let inS = 0, outS = 0;
  for (const o of list) { const T = TYPE[o.type]; if (validate(o) || !T || T.to) continue; if (T.sign > 0) inS += opBase(o); else outS += opBase(o); }
  let html = chips.length ? `<div class="fchips">${chips.map(([k, l]) => `<button data-unf="${k}" aria-label="Убрать фильтр ${esc(l)}">${esc(l)} ✕</button>`).join('')}<button class="reset" data-unf="all">Сбросить</button></div>` : '';
  html += `<div class="totals"><span>Пришло <b class="pos">+${money(inS)}</b></span><span>Ушло <b class="neg">−${money(outS)}</b></span></div>`;
  if (!list.length) return html + `<div class="empty">${chips.length || S.q ? 'Ничего не найдено. Измени поиск или сбрось фильтры.' : 'В этом месяце операций нет. Нажми «+», чтобы записать первую.'}</div>` + deletedHtml();
  let day = '';
  const seen = new Set();
  for (const o of list) {
    if (o.groupId) { if (seen.has(o.groupId)) continue; seen.add(o.groupId); }
    if (o.date !== day) { if (day) html += '</div>'; day = o.date; html += `<div class="day">${new Date(day + 'T00:00').toLocaleDateString('ru-RU', { weekday: 'short', day: 'numeric', month: 'long', ...(f.per !== 'month' ? { year: 'numeric' } : {}) })}</div><div class="ops">`; }
    html += opRow(o);
  }
  return html + '</div>' + deletedHtml();
}
function paintOps() {
  const box = $('#opsBody'); box.innerHTML = opsBody(); bindOpRows(box);
  box.querySelectorAll('[data-unf]').forEach(b => b.onclick = () => {
    const k = b.dataset.unf;
    if (k === 'all') S.hf = HF0(); else if (k === 'per') { hf().per = 'month'; hf().from = ''; hf().to = ''; } else hf()[k] = '';
    render();
  });
}
function renderHistory() {
  const n = chipsOf(hf()).length;
  $('#view').innerHTML = `<div class="searchrow"><label class="search">${icon('search')}<input id="q" placeholder="Поиск" aria-label="Поиск по операциям" value="${esc(S.q)}"></label>
    <button id="filterBtn" aria-label="Фильтры">${icon('filter')}${n ? `<i>${n}</i>` : ''}</button></div><div id="opsBody"></div>`;
  paintOps();
  $('#q').oninput = e => { S.q = e.target.value; paintOps(); };
  $('#filterBtn').onclick = filterSheet;
  if (S.opsScroll) { const y = S.opsScroll; S.opsScroll = 0; setTimeout(() => scrollTo(0, y), 30); }
}
function filterSheet() {
  const f = { ...hf() };
  const cats = [...new Set([...S.cfg.exp.map(c => c.cat), ...S.cfg.inc.map(c => c.cat)])];
  const sel = (k, l, opts) => `<label class="f">${l}</label><select class="in" data-f="${k}"><option value="">Все</option>${opts.map(v => `<option ${v === f[k] ? 'selected' : ''}>${esc(v)}</option>`).join('')}</select>`;
  sheet(`<b>Фильтры</b>
    <div class="grid2">${sel('type', 'Тип', TYPES.map(x => x.t))}</div>
    <div class="grid2"><div>${sel('acc', 'Счёт', S.cfg.accounts.map(a => a.name))}</div><div>${sel('cat', 'Категория', cats)}</div></div>
    ${sel('person', 'Человек', S.cfg.people.map(p => p.name))}
    <div class="grid2"><div><label class="f">Сумма от</label><input class="in" data-f="min" inputmode="decimal" value="${esc(f.min)}"></div><div><label class="f">Сумма до</label><input class="in" data-f="max" inputmode="decimal" value="${esc(f.max)}"></div></div>
    <label class="f">Период</label><select class="in" data-f="per">${[['month', 'Выбранный месяц'], ['range', 'Свои даты'], ['all', 'Всё время']].map(([k, l]) => `<option value="${k}" ${f.per === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
    <div class="grid2" data-dates><div><label class="f">С</label><input class="in" type="date" data-f="from" value="${f.from}"></div><div><label class="f">По</label><input class="in" type="date" data-f="to" value="${f.to}"></div></div>
    <button class="btn" data-apply>Показать</button><button class="btn light" data-clear>Сбросить</button>`, (el, close) => {
    const dates = () => { el.querySelector('[data-dates]').style.display = el.querySelector('[data-f="per"]').value === 'range' ? '' : 'none'; };
    dates(); el.querySelector('[data-f="per"]').onchange = dates;
    el.querySelector('[data-apply]').onclick = () => { el.querySelectorAll('[data-f]').forEach(x => { f[x.dataset.f] = x.value; }); S.hf = f; close(); render(); };
    el.querySelector('[data-clear]').onclick = () => { S.hf = HF0(); close(); render(); };
  });
}

// ---------- Аналитика: компактный выбор периода и фильтры снизу ----------
function anBar(a, r, cr) {
  const opt = (list, cur) => list.map(([k, l]) => `<option value="${k}" ${k === cur ? 'selected' : ''}>${l}</option>`).join('');
  const n = (a.cat ? 1 : 0) + (a.acc ? 1 : 0);
  return `<div class="anbar"><select class="in" id="anP" aria-label="Период">${opt(PRESETS, a.p)}</select>
    <select class="in" id="anC" aria-label="Сравнить с">${opt([['prev', 'к прошлому'], ['year', 'к году назад']], a.cmp)}</select>
    <button id="anF" class="iconbtn" aria-label="Фильтры">${icon('filter')}${n ? `<i>${n}</i>` : ''}</button></div>
    <div class="base">${dRu2(r.from)} — ${dRu2(r.to)} · сравнение с ${dRu2(cr.from)} — ${dRu2(cr.to)}${a.cat ? ' · ' + esc(a.cat) : ''}${a.acc ? ' · ' + esc(a.acc) : ''}</div>`;
}
function anFilters() {
  const a = anState(), r = anRange();
  const years = [...new Set([S.cfg.startDate.slice(0, 4), today().slice(0, 4), ...live().map(o => o.date.slice(0, 4))])].sort();
  const sel = (id, l, list, cur) => `<label class="f">${l}</label><select class="in" id="${id}"><option value="">Все</option>${list.map(x => `<option ${x === cur ? 'selected' : ''}>${esc(x)}</option>`).join('')}</select>`;
  sheet(`<b>Фильтры аналитики</b>${sel('fCat', 'Категория расходов', S.cfg.exp.map(c => c.cat), a.cat)}${sel('fAcc', 'Счёт', S.cfg.accounts.map(x => x.name), a.acc)}
    ${a.p === 'y' ? `<label class="f">Год</label><select class="in" id="fY">${years.map(y => `<option ${y === (a.y || today().slice(0, 4)) ? 'selected' : ''}>${y}</option>`).join('')}</select>` : ''}
    ${a.p === 'custom' ? `<div class="grid2"><div><label class="f">С</label><input class="in" type="date" id="fFrom" value="${r.from}"></div><div><label class="f">По</label><input class="in" type="date" id="fTo" value="${r.to}"></div></div>` : ''}
    <button class="btn" id="fOk">Показать</button><button class="btn light" id="fNo">Сбросить</button>`, (el, close) => {
    el.querySelector('#fOk').onclick = () => { a.cat = el.querySelector('#fCat').value; a.acc = el.querySelector('#fAcc').value; if (el.querySelector('#fY')) a.y = el.querySelector('#fY').value; if (el.querySelector('#fFrom')) { a.from = el.querySelector('#fFrom').value; a.to = el.querySelector('#fTo').value; } close(); render(); };
    el.querySelector('#fNo').onclick = () => { a.cat = ''; a.acc = ''; close(); render(); };
  });
}
function bindAnBar(a) {
  $('#anP').onchange = e => { a.p = e.target.value; render(); if (a.p === 'custom' || a.p === 'y') anFilters(); };
  $('#anC').onchange = e => { a.cmp = e.target.value; render(); };
  $('#anF').onclick = anFilters;
}
// расходы и поступления по каждому счёту за период
function accountsBlock(r) {
  const ops = opsIn(r.from, r.to), b = balances();
  const rows = S.cfg.accounts.filter(a => !a.closed).map(a => {
    const c = accCur(a), mine = ops.filter(o => o.account === a.name && TYPE[o.type] && !TYPE[o.type].to);
    const sum = f => r2(mine.filter(f).reduce((s, o) => s + opBase(o), 0));
    return { a, c, out: sum(o => o.type === 'Расход'), inc: sum(o => o.type === 'Доход' || o.type === 'Помощь'), bal: b[a.name] };
  });
  return `<h2 data-sum="${rows.length}">По счетам</h2><div class="card">${rows.map(x => `<div class="row"><div class="grow"><div class="t">${esc(x.a.name)}</div><div class="sub">пришло ${money(x.inc)} · расходы ${money(x.out)}</div></div><b>${fmt(x.bal, x.c)}</b></div>`).join('')}</div>`;
}

// ---------- План: бюджеты ----------
function renderPlanFact() {
  const M = S.month, b = budget(M), t = today(), cur = mkey(t), ps = pocketState(M);
  const daysLeft = M === cur ? dDiff(mEnd(M), t) + 1 : M > cur ? dDiff(mEnd(M), mStart(M)) + 1 : 0;
  const left = r2(b.plan - b.fact);
  const cal = allPayments().length ? payCalendar(mStart(M), mEnd(M)).filter(r => r.status !== 'paid' && r.status !== 'skipped') : [];
  const col = catColors();
  const catRow = c => {
    const ratio = c.plan ? c.fact / c.plan : (c.fact ? 1 : 0), rest = r2(c.plan - c.fact);
    return `<details class="catline" data-cl="${esc(c.cat)}" ${S.catOpen === c.cat ? 'open' : ''}><summary><span class="opic" style="color:${col[c.cat]}">${icon(catIcon(c.cat))}</span>
      <span class="opmid"><span class="cl-top"><span class="opt">${esc(c.cat)}</span><span class="opsum">${money(c.fact)}${c.plan ? `<em> / ${money(c.plan)}</em>` : ''}</span></span>
      <span class="bar ${c.plan && ratio > 1 ? 'over' : ratio > .8 && c.plan ? 'warn' : ''}"><i style="width:${c.plan ? Math.min(100, ratio * 100) : 0}%"></i></span>
      <span class="opn ${c.plan && rest < 0 ? 'neg' : ''}">${c.plan ? (rest >= 0 ? 'осталось ' + money(rest) : 'перерасход ' + money(-rest)) : 'план не задан'}</span></span></summary>
      <table class="t budt"><tr><th>Подкатегория</th><th>План</th><th>Факт</th><th>Остаток</th></tr>
      ${c.subs.map(x => `<tr><td>${esc(x.name)}</td><td><input class="mini" data-plan="${esc(c.cat)}|${esc(x.name)}" value="${x.plan || ''}" inputmode="numeric" placeholder="0" aria-label="План: ${esc(x.name)}"></td><td>${x.fact ? money(x.fact) : '–'}</td><td class="${x.diff < 0 ? 'neg' : ''}">${x.plan || x.fact ? money(x.diff) : '–'}</td></tr>`).join('')}</table></details>`;
  };
  const used = b.cats.filter(c => c.plan || c.fact).sort((x, y) => y.fact - x.fact), unused = b.cats.filter(c => !c.plan && !c.fact);
  const planned = (kind, title) => { const list = cal.filter(r => r.p.kind === kind); return list.length ? `<div class="kv"><span>${title}</span><b>${money(r2(list.reduce((x, r) => x + r.left, 0)))}</b></div>` : ''; };
  $('#view').innerHTML = budgetSeg() + `
  <section class="balance"><div class="l">${!b.plan ? 'Потрачено за месяц' : left >= 0 ? (daysLeft ? 'Можно потратить по плану до конца месяца' : 'Осталось от плана') : 'Перерасход плана'}</div>
    <div class="big ${left < 0 && b.plan ? 'neg' : ''}">${money(!b.plan ? b.fact : Math.abs(left))}</div>
    <div class="base">${b.plan ? `потрачено ${money(b.fact)} из ${money(b.plan)}${daysLeft && left > 0 ? ` · по ${money(Math.floor(left / daysLeft))} в день, дней: ${daysLeft}` : ''}` : 'План не задан: раскрой категорию и впиши сумму.'} · свободных денег ${money(ps.free)}</div></section>
  <section class="sec"><div class="sech"><h3>Категории</h3></div><div class="ops">${used.map(catRow).join('') || '<div class="empty">Пока нет расходов и плана.</div>'}</div>
    ${unused.length ? `<details class="morecats" ${S.moreCats ? 'open' : ''}><summary>Остальные категории (${unused.length})</summary><div class="ops">${unused.map(catRow).join('')}</div></details>` : ''}</section>
  <section class="sec"><div class="sech"><h3>Запланировано, ещё не проведено</h3><button class="link" data-goto="pay">Календарь ›</button></div>
    ${cal.length ? planned('out', 'Платежи') + planned('in', 'Поступления') + cal.slice(0, 4).map(r => `<div class="row"><div class="grow"><div class="t">${esc(r.p.name)}</div><div class="sub ${r.status === 'overdue' ? 'neg' : ''}">${r.status === 'overdue' ? 'просрочено · ' : ''}${dHuman(r.due)}</div></div><b class="${r.p.kind === 'in' ? 'pos' : ''}">${r.p.kind === 'in' ? '+' : '−'}${money(r.left)}</b></div>`).join('') : '<div class="sub">На этот месяц ничего не запланировано. Платежи и поступления добавляются в «Календаре».</div>'}</section>`;
  bindBudgetSeg();
  document.querySelectorAll('[data-goto]').forEach(x => x.onclick = () => { S.btab = x.dataset.goto; renderBudget(); });
  document.querySelectorAll('[data-cl]').forEach(x => x.addEventListener('toggle', () => { if (x.open) S.catOpen = x.dataset.cl; else if (S.catOpen === x.dataset.cl) S.catOpen = ''; }));
  const mc = document.querySelector('.morecats'); if (mc) mc.addEventListener('toggle', () => { S.moreCats = mc.open; });
  document.querySelectorAll('[data-plan]').forEach(inp => inp.addEventListener('change', async () => {
    const [cat, subName] = inp.dataset.plan.split('|'), v = num(inp.value);
    S.cfg.plans = S.cfg.plans.filter(p => !(p.month === S.month && p.cat === cat && p.sub === subName));
    if (v !== planFor(S.month, cat, subName)) S.cfg.plans.push({ month: S.month, cat, sub: subName, amount: v });
    await saveCfg(); toast(`План «${subName}» на ${mlabel(S.month)}: ${money(v)}`); const y = scrollY; renderBudget(); scrollTo(0, y);
  }));
}

// ---------- План: календарь месяца ----------
function payGrid(M) {
  const first = mStart(M), n = +mEnd(M).slice(8), shift = (new Date(first + 'T00:00').getDay() + 6) % 7, t = today();
  const by = {}; for (const r of allPayments().length ? payCalendar(first, mEnd(M)) : []) (by[r.due] = by[r.due] || []).push(r);
  let cells = ''.padEnd(0);
  for (let k = 0; k < shift; k++) cells += '<span></span>';
  for (let d = 1; d <= n; d++) {
    const date = M + '-' + String(d).padStart(2, '0'), rs = by[date] || [];
    const cls = [date === t ? 'today' : '', rs.length ? (rs.some(r => r.status === 'overdue') ? 'late' : rs.every(r => r.status === 'paid') ? 'done' : 'due') : ''].join(' ');
    cells += `<button class="${cls}" data-day="${date}" ${rs.length ? '' : 'disabled'} aria-label="${d}${rs.length ? ', платежей: ' + rs.length : ''}">${d}<i></i></button>`;
  }
  return `<div class="calgrid">${['пн', 'вт', 'ср', 'чт', 'пт', 'сб', 'вс'].map(x => `<b>${x}</b>`).join('')}${cells}</div>`;
}
function bindPayGrid() {
  document.querySelectorAll('[data-day]').forEach(b => b.onclick = () => {
    const d = b.dataset.day, rs = payCalendar(d, d);
    sheet(`<b>${dHuman(d)}</b>${rs.map(r => `<div class="row"><div class="grow"><div class="t">${esc(r.p.name)}</div><div class="sub">${PAY_ST[r.status][1]} · ${r.p.kind === 'in' ? '+' : '−'}${money(r.p.amount)}</div></div>${r.status !== 'paid' && r.status !== 'skipped' ? `<button class="btn small light" data-pn="${r.p.id}|${r.due}">Провести</button>` : ''}</div>`).join('')}<button class="btn light" data-close>Закрыть</button>`,
      (el, close) => el.querySelectorAll('[data-pn]').forEach(x => x.onclick = () => { close(); payNow(...x.dataset.pn.split('|')); }));
  });
}

// ---------- Цели ----------
function goalCard(i) {
  const g = i.g, dl = g.deadline ? 'до ' + g.deadline.split('-').reverse().join('.') : 'без срока';
  const state = i.done ? '<span class="pos">достигнута</span>' : i.late ? '<span class="neg">срок прошёл</span>' : g.deadline && !i.fresh && !i.onTrack ? '<span class="neg">отстаёт</span>' : '';
  return `<button class="goal" data-gopen="${g.id}"><span class="cl-top"><span class="opt">${esc(g.name)}</span><span class="opsum">${Math.round(i.pct * 100)}%</span></span>
    <span class="bar"><i style="width:${i.pct * 100}%;${i.done ? 'background:var(--greenInk)' : ''}"></i></span>
    <span class="cl-top opn"><span>${money(i.saved)} из ${money(i.target)}</span><span>${dl} ${state}</span></span></button>`;
}
function goalDetails(id) {
  const g = goals().find(x => x.id === id); if (!g) return;
  const i = goalInfo(g, pocketState(mkey(today()))), key = gKey(g);
  const moves = live().filter(o => isPocketOp(o) && (o.to === key || o.from === key)).sort((a, b) => b.createdAt - a.createdAt).slice(0, 20);
  const savAccs = S.cfg.accounts.filter(a => a.savings && !a.closed), shared = goals().filter(x => !x.archived && x.linkSavings).length > 1;
  const line = (l, v) => `<div class="kv"><span>${l}</span><b>${v}</b></div>`;
  sheet(`<div class="dsum">${money(i.saved)}</div><div class="dtitle">${esc(g.name)} · цель ${money(i.target)}</div>
    <div class="bar"><i style="width:${i.pct * 100}%"></i></div>
    ${line('Осталось накопить', money(i.rest))}${g.deadline ? line('Срок', g.deadline.split('-').reverse().join('.')) : ''}
    ${!i.done && g.deadline ? line('Нужно в месяц', money(i.need)) : ''}${i.pace > 0 ? line('Сейчас в месяц', money(i.pace)) : ''}
    ${g.linkSavings ? line('Где лежит', savAccs.map(a => esc(a.name)).join(', ') || 'нет накопительных счетов') : line('Где лежит', 'резерв внутри обычных счетов')}
    ${g.linkSavings && shared ? '<div class="warn">Несколько целей считают все накопления целиком — одна и та же сумма учтена в каждой из них.</div>' : ''}
    ${g.linkSavings ? '<div class="sub">Пополняется переводом на накопительный счёт.</div>' : `<div class="sech"><h3>История пополнений</h3></div>${moves.map(o => line(dHuman(o.date), (o.to === key ? '+' : '−') + money(o.amount))).join('') || '<div class="sub">Пополнений пока не было.</div>'}
    <button class="btn" data-ga>Пополнить</button><button class="btn light" data-gt>Забрать</button>`}<button class="btn light" data-ge>Изменить или удалить</button>`, (el, close) => {
    const on = (s, f) => { const x = el.querySelector(s); if (x) x.onclick = () => { close(); f(); }; };
    on('[data-ga]', () => goalMove(id, true)); on('[data-gt]', () => goalMove(id, false));
    on('[data-ge]', () => { S.goalEdit = id; renderGoals(); setTimeout(() => $('#gName').scrollIntoView({ block: 'center' }), 50); });
  });
}
document.addEventListener('click', e => { const g = e.target.closest('[data-gopen]'); if (g) goalDetails(g.dataset.gopen); });
