'use strict';
/* Жизнь — понятность и надёжность: «почему такая сумма», восстановление удалённого и история правок,
   закрытие месяца, предупреждение о синхронизации, пароль на файл в облаке, операции по расписанию. */

const dShort = s => (s || '').split('-').reverse().join('.');

// ---------- «Почему такая сумма» ----------
function whyRows(rows) {
  return `<table class="t">${rows.map(([l, v]) => `<tr><td style="text-align:left">${esc(l)}</td><td style="white-space:nowrap">${v < 0 ? '−' : '+'}${money(Math.abs(v))}</td></tr>`).join('') || '<tr><td class="muted">Движений не было</td></tr>'}</table>`;
}
function explain(name) {
  const M = S.month, ps = pocketState(M);
  if (!name) {
    const t = totals(balances(M));
    const rows = [['Деньги на обычных счетах', t.free], ...ps.list.filter(p => !p.linkSavings && p.bal).map(p => [(p.bal < 0 ? 'Минус кармана «' : 'В кармане «') + (p.label || p.name) + '»', -p.bal])];
    return dialog(`<b>Почему «Свободно» ${money(ps.free)}</b><div class="muted">Деньги на счетах минус всё, что лежит в карманах.</div>${whyRows(rows)}`, [{ t: 'Понятно', v: true }]);
  }
  const p = ps.st[name], rows = [], flex = p.kind === 'flexible';
  let before = 0;
  for (const o of live().slice().sort((a, b) => a.date.localeCompare(b.date))) {
    if (o.date < S.cfg.startDate || mkey(o.date) > M || validate(o)) continue;
    let v = 0, label = '';
    if (isPocketOp(o)) {
      if (o.to === name) { v = o.amount; label = `${dShort(o.date)} из «${pLabel(o.from)}»`; }
      else if (o.from === name) { v = -o.amount; label = `${dShort(o.date)} в «${pLabel(o.to)}»`; }
    } else if (o.type === 'Расход' && pocketOfCat(o.cat) === name) { v = -opBase(o); label = `${dShort(o.date)} ${o.comment || o.sub}`; }
    if (!v) continue;
    if (mkey(o.date) === M) rows.push([label, v]); else if (!flex) before = r2(before + v);
  }
  if (before) rows.unshift(['Осталось с прошлых месяцев', before]);
  if (p.auto) rows.push(['Добавлено из «Свободно» (перерасход)', p.auto]);
  return dialog(`<b>${esc(p.label || p.name)}: ${money(p.bal)}</b><div class="muted">${flex ? 'Гибкий карман считается только за выбранный месяц.' : 'Всё, что пришло и ушло.'}</div>${whyRows(rows)}`, [{ t: 'Понятно', v: true }]);
}
document.addEventListener('click', e => { const el = e.target.closest('[data-why]'); if (el) explain(el.dataset.why); });

// ---------- Удалённое и история правок ----------
function deletedHtml() {
  const list = S.ops.filter(o => o.deleted && !o.replaced && !isPocketOp(o)).sort((a, b) => b.updatedAt - a.updatedAt);
  const seen = new Set(), rows = [];
  for (const o of list) { if (o.groupId) { if (seen.has(o.groupId)) continue; seen.add(o.groupId); } rows.push(o); if (rows.length >= 30) break; }
  if (!rows.length) return '';
  return `<details class="card" style="padding:4px 12px"><summary class="muted" style="font-weight:600">🗑 Удалённые (${rows.length})</summary>${rows.map(o => `<div class="row"><div style="flex:1;min-width:0"><div class="t">${esc(o.comment || o.sub || o.person || o.type)}</div><div class="sub">${dShort(o.date)} · ${esc(o.type)} · ${esc(o.account)}${o.groupId ? ' · чек из частей' : ''}</div></div><span>${fmt(Math.abs(o.amount), curOf(o.account))} <button class="btn small light" data-restore="${o.id}" style="margin:0;padding:4px 8px">Вернуть</button></span></div>`).join('')}</details>`;
}
async function restoreOp(id) {
  const o = S.ops.find(x => x.id === id); if (!o) return;
  // чек возвращается целиком, но только те части, что удалены вместе (не старые версии после правки)
  const ids = o.groupId ? S.ops.filter(x => x.groupId === o.groupId && x.deleted && x.updatedAt === o.updatedAt).map(x => x.id) : [id];
  const now = Date.now();
  for (const k of ids) { const i = S.ops.findIndex(x => x.id === k); S.ops[i] = { ...S.ops[i], deleted: false, updatedAt: now, device: DEVICE }; await DB.put(S.ops[i]); }
  Sync.soon(); toast('Операция восстановлена ✓'); render();
}
document.addEventListener('click', e => { const el = e.target.closest('[data-restore]'); if (el) restoreOp(el.dataset.restore); });
const HIST_KEYS = ['date', 'type', 'amount', 'account', 'to', 'cat', 'sub', 'person', 'comment'];
// прежняя версия операции — в op.history (последние 10)
function keepHistory(prev, op) {
  if (!prev) return;
  if (HIST_KEYS.every(k => String(prev[k] || '') === String(op[k] || ''))) { op.history = prev.history; return; }
  op.history = [...(prev.history || []), { at: Date.now(), ...Object.fromEntries(HIST_KEYS.map(k => [k, prev[k]])) }].slice(-10);
}
function editHistoryHtml() {
  const o = S.edit && S.ops.find(x => x.id === S.edit);
  if (!o || !o.history || !o.history.length) return '';
  return `<details class="card" style="padding:4px 12px"><summary class="muted" style="font-weight:600">История изменений (${o.history.length})</summary>${o.history.slice().reverse().map(h => `<div class="row" style="display:block"><div class="sub">до правки ${new Date(h.at).toLocaleString('ru-RU', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' })}</div>${esc([dShort(h.date), h.type, fmt(Math.abs(h.amount), curOf(h.account)), h.account, h.cat, h.sub, h.person, h.comment].filter(Boolean).join(' · '))}</div>`).join('')}</details>`;
}

// ---------- Закрытие месяца: снимок контрольных цифр ----------
const monthSums = M => ({ inc: r2(sumType('Доход', M)), help: r2(sumType('Помощь', M)), exp: r2(sumType('Расход', M)), total: r2(totals(balances(M)).total) });
function monthCloseHtml() {
  const M = S.month; if (M >= mkey(today()) || !live().some(o => mkey(o.date) === M)) return '';
  const snap = (S.cfg.closed || {})[M], now = monthSums(M);
  if (!snap) return `<div class="info">${mlabel(M)} закончился. <button class="btn small" data-close="${M}" style="margin:6px 0 0">Закрыть месяц</button><div class="muted">Приложение запомнит итоги и предупредит, если прошлое изменится.</div></div>`;
  const names = { inc: 'Доход', help: 'Помощь', exp: 'Расход' };   // остаток считается по текущим курсам — по нему не сравниваем
  const diff = Object.keys(names).filter(k => Math.abs(snap[k] - now[k]) >= 1);
  if (!diff.length) return `<div class="ok">🔒 ${mlabel(M)} закрыт ${dShort(snap.at)}: расход ${money(snap.exp)}, остаток ${money(snap.total)}</div>`;
  return `<div class="warn">⚠ Пересчитано после закрытия: ${diff.map(k => `${names[k]} был ${money(snap[k])}, стал ${money(now[k])}`).join('; ')}. <button class="btn small light" data-close="${M}" style="margin:6px 0 0">Принять новые цифры</button></div>`;
}
document.addEventListener('click', async e => {
  const el = e.target.closest('[data-close]'); if (!el) return;
  const M = el.dataset.close; S.cfg.closed = { ...(S.cfg.closed || {}), [M]: { at: today(), ...monthSums(M) } };
  await saveCfg(); toast('🔒 Месяц закрыт'); render(); finAward().catch(() => {});
});

// ---------- Синхронизация: предупреждение ----------
function syncWarn() {
  if (!live().length) return null;
  if (!Sync.enabled()) return ['warn', '⚠ Синхронизация выключена — данные только на этом устройстве. «Настройки → Данные»', 'sync'];
  const st = Sync.state();
  if (st.last && Date.now() - st.last > 3 * 864e5) return ['warn', `⚠ Нет синхронизации с ${new Date(st.last).toLocaleDateString('ru-RU')} — нажми ☁ вверху`, 'sync'];
  return null;
}

// ---------- Пароль на файл в облаке (AES-GCM, ключ из пароля через PBKDF2) ----------
const Vault = {
  key: 'zhizn-vault',
  get() { try { return localStorage.getItem(this.key) || ''; } catch (e) { return ''; } },
  set(p) { try { p ? localStorage.setItem(this.key, p) : localStorage.removeItem(this.key); } catch (e) {} },
  b64: u => { let s = ''; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); return btoa(s); },
  un64: s => Uint8Array.from(atob(s), c => c.charCodeAt(0)),
  async derive(pass, salt) {
    const base = await crypto.subtle.importKey('raw', new TextEncoder().encode(pass), 'PBKDF2', false, ['deriveKey']);
    return crypto.subtle.deriveKey({ name: 'PBKDF2', salt, iterations: 250000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']);
  },
  async seal(text, pass) {
    const salt = crypto.getRandomValues(new Uint8Array(16)), iv = crypto.getRandomValues(new Uint8Array(12));
    const data = await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await this.derive(pass, salt), new TextEncoder().encode(text));
    // другое имя app: старая версия приложения не примет такой файл и не перезапишет его открытым
    return JSON.stringify({ app: 'zhizn-enc', v: 1, salt: this.b64(salt), iv: this.b64(iv), data: this.b64(new Uint8Array(data)) });
  },
  async open(file, pass) {
    const out = await crypto.subtle.decrypt({ name: 'AES-GCM', iv: this.un64(file.iv) }, await this.derive(pass, this.un64(file.salt)), this.un64(file.data));
    return JSON.parse(new TextDecoder().decode(out));
  },
  // файл из облака → обычные данные; без верного пароля — ошибка, и ничего не перезаписывается
  async read(file, interactive) {
    if (!file || file.app !== 'zhizn-enc') return file;
    let pass = this.get();
    if (!pass && interactive) pass = await askText('Файл на Google Диске защищён паролем. Введи пароль:');
    if (!pass) throw new Error('нужен пароль на файл — нажми ☁ вверху');
    try { const d = await this.open(file, pass); this.set(pass); return d; }
    catch (e) { this.set(''); throw new Error('неверный пароль на файл'); }
  },
  async setup() {
    const p1 = await askText('Придумай пароль на файл в Google Диске (от 6 знаков).\n\nЗабытый пароль восстановить нельзя: файл в облаке не откроется. Данные на устройстве при этом останутся.\nНа других устройствах введи тот же пароль.');
    if (p1 === null) return;
    if (p1.length < 6) return toast('⚠ Пароль короче 6 знаков');
    if (await askText('Повтори пароль:') !== p1) return toast('⚠ Пароли не совпали');
    this.set(p1); toast('Пароль установлен — файл зашифруется при синхронизации'); Sync.soon(); render();
  },
};
function vaultHtml() {
  if (!Sync.enabled()) return '';
  return `<div style="margin-top:6px">${Vault.get() ? '🔐 Файл в облаке защищён паролем <button class="btn small light" id="vaultOff">Убрать пароль</button>' : '<button class="btn small light" id="vaultOn">🔐 Пароль на файл в облаке</button>'}</div>`;
}
document.addEventListener('click', async e => {
  if (e.target.closest('#vaultOn')) Vault.setup();
  if (e.target.closest('#vaultOff') && await ask('Убрать пароль? Файл в Google Диске сохранится открытым. Убери пароль и на других устройствах, иначе они зашифруют его снова.', 'Убрать')) {
    // сначала скачиваем изменения со старым паролем, потом сохраняем открытым
    try { await Sync.run(true); Vault.set(''); await Sync.run(true); toast('Пароль убран'); } catch (err) { toast('⚠ ' + err.message); }
    render();
  }
});

// ---------- Операции по расписанию ----------
// Платёж с галочкой «вносить самой» записывается в свой день. id = платёж + дата, поэтому второй раз
// (и на другом устройстве) не появится, а удалённая запись не вернётся.
async function autoPayments() {
  const t = today(); let n = 0;
  for (const p of payments()) {
    if (!p.autoAdd || p.active === false) continue;
    const from = p.autoFrom > S.cfg.startDate ? p.autoFrom : S.cfg.startDate;
    const acc = accByName(p.account); if (!acc || acc.closed || accCur(acc) !== baseCur()) continue;
    for (const due of payDates(p, from, t)) {
      const id = `auto:${p.id}:${due}`;
      // уже оплачено вручную: отмечена оплата этого платежа или траты той же категории покрывают сумму
      const manual = payMatches(p, due);
      if (S.ops.some(o => o.id === id) || manual.some(o => o.payId === p.id) || manual.reduce((s, o) => s + opBase(o), 0) >= p.amount * 0.99) continue;
      const stamp = dParse(due).getTime();   // старая метка: правки и удаление с другого устройства всегда новее
      const op = { id, type: p.kind === 'out' ? 'Расход' : (p.person ? 'Помощь' : 'Доход'), date: due, amount: p.amount, account: p.account, cat: p.person ? '' : p.cat, sub: p.person ? '' : p.sub, person: p.person || '', to: '', amountTo: 0, rate: 0, payId: p.id, comment: p.name + ' (по расписанию)', createdAt: stamp, updatedAt: stamp, device: DEVICE, deleted: false };
      if (validate(op)) continue;
      S.ops.push(op); await DB.put(op); n++;
    }
  }
  if (n) { Sync.soon(); toast(`По расписанию внесено операций: ${n} — проверь в «Истории»`); if (S.tab !== 'add') render(); }
}
