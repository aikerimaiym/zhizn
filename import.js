'use strict';
/* Жизнь — импорт банковских выписок (PDF): Kaspi Gold, Банк ЦентрКредит, Halyk.
   Файл читается прямо на устройстве (pdf.js), никуда не отправляется. Сначала — предпросмотр: тип, категория, дубли;
   в учёт попадает только то, что человек отметил. Каждая операция получает importKey — повторный импорт той же строки невозможен. */

const PDFJS = 'https://cdnjs.cloudflare.com/ajax/libs/pdf.js/3.11.174/';
function loadPdfJs() {
  return new Promise((res, rej) => {
    if (window.pdfjsLib) return res();
    const s = document.createElement('script'); s.src = PDFJS + 'pdf.min.js';
    s.onload = () => { pdfjsLib.GlobalWorkerOptions.workerSrc = PDFJS + 'pdf.worker.min.js'; res(); };
    s.onerror = () => rej(new Error('нет интернета — модуль чтения PDF не загрузился'));
    document.head.appendChild(s);
  });
}
async function pdfText(file) {
  await loadPdfJs();
  const doc = await pdfjsLib.getDocument({ data: await file.arrayBuffer() }).promise;
  let t = '';
  for (let i = 1; i <= doc.numPages; i++) { const c = await (await doc.getPage(i)).getTextContent(); t += c.items.map(it => it.str + (it.hasEOL ? '\n' : '\u0001')).join('') + '\n'; }
  return t;
}
const flat = t => t.replace(/[\u0001\n\f]+/g, ' ').replace(/\s+/g, ' ');
const numKZ = s => parseFloat(String(s).replace(/\s/g, '').replace(',', '.'));
const isoDMY = (d, m, y) => `${y.length === 2 ? '20' + y : y}-${m}-${d}`;

// ---------- Разбор по банкам: строки {date, amount (± в валюте счёта), kind, desc, counter, fee} ----------
const BANKS = {
  kaspi: { name: 'Kaspi Gold', test: t => /Kaspi Gold/.test(t),
    parse(t) {
      const f = flat(t), out = [];
      const re = /(\d{2})\.(\d{2})\.(\d{2}) ([+-]) ?(\d{1,3}(?: \d{3})*,\d{2}) ₸ (Покупка|Пополнение|Перевод на свой|Перевод|Снятие|Разное|Платеж|Платёж) (.*?)(?= \d{2}\.\d{2}\.\d{2} [+-] ?\d| - Сумма заблок| Раздел «Краткое| АО «Kaspi Bank»|$)/g;
      let m;
      while ((m = re.exec(f))) {
        const amt = numKZ(m[5]) * (m[4] === '-' ? -1 : 1), op = m[6], desc = m[7].replace(/\s*счет\s*$/i, '').trim();
        const kind = op === 'Покупка' ? (amt < 0 ? 'buy' : 'refund') : op === 'Перевод на свой' ? 'self' : op === 'Пополнение' ? 'in' : op === 'Снятие' ? 'cash' : 'out';
        out.push({ date: isoDMY(m[1], m[2], m[3]), amount: amt, kind, desc, counter: kind === 'in' || kind === 'out' ? desc : '' });
      }
      const cl = [...f.matchAll(/Доступно на (\d{2})\.(\d{2})\.(\d{2}) ([+-]) ?(\d{1,3}(?: \d{3})*,\d{2}) ₸/g)].pop();
      return { rows: out, closing: cl ? { date: isoDMY(cl[1], cl[2], cl[3]), amount: numKZ(cl[5]) * (cl[4] === '-' ? -1 : 1) } : null };
    } },
  bcc: { name: 'Банк ЦентрКредит', test: t => /ЦентрКредит|ЦЕНТРКРЕДИТ|bcc\.kz/.test(t),
    parse(t) {
      const f = flat(t.replace(/(\.\d)\u0001?\n(\d)/g, '$1$2')), out = [];
      const re = /(\d{4}-\d{2}-\d{2}) (\d{4}-\d{2}-\d{2}) (.+?) (-?\d{1,3}(?: \d{3})*\.\d{2}) ([A-Z]{3}) (-?\d{1,3}(?: \d{3})*\.\d{2}) KZT (-?\d{1,3}(?: \d{3})*\.\d{2}) KZT (-?\d{1,3}(?: \d{3})*\.\d{2}) KZT/g;
      let m;
      while ((m = re.exec(f))) {
        const amt = numKZ(m[6]), desc = m[3].replace(/ИИН \S+|счет KZ\S+|\b\d{5,}\b/g, '').replace(/\s+/g, ' ').trim();
        const kind = /^Пополнение|^Поступление|^Зачисление/i.test(desc) ? 'in' : /^Перевод/i.test(desc) ? 'out' : amt < 0 ? 'buy' : 'refund';
        out.push({ date: m[1], amount: amt, kind, desc, counter: (desc.match(/Плательщик:\s*(.+)$/) || [])[1] || '', fee: Math.abs(numKZ(m[7])) || 0, cashback: numKZ(m[8]) || 0 });
      }
      const cl = f.match(/Текущий остаток: ?(-?\d[\d ]*\.\d{2})/);
      return { rows: out, closing: cl ? { amount: numKZ(cl[1]) } : null };
    } },
  halyk: { name: 'Halyk', test: t => /Народный Банк|halykbank/i.test(t),
    parse(t) {
      const f = flat(t), out = [];
      const re = /(\d{2})\.(\d{2})\.(\d{4}) \d{2}\.\d{2}\.\d{4} (.+?) (-?\d{1,3}(?: \d{3})*,\d{2}) ([A-Z]{3}) (-?\d{1,3}(?: \d{3})*,\d{2}) (-?\d{1,3}(?: \d{3})*,\d{2}) (-?\d{1,3}(?: \d{3})*,\d{2}) \S+/g;
      let m;
      while ((m = re.exec(f))) {
        const amt = r2(numKZ(m[7]) + numKZ(m[8])), desc = m[4].replace(/^Операция оплаты у коммерсанта\s*/i, '').replace(/^Поступление на карту\s*/i, '').trim();
        const raw = m[4];
        const kind = /оплаты у коммерсанта/i.test(raw) ? 'buy' : /Поступление на карту/i.test(raw) ? (/[A-Z*]{4}/.test(desc) ? 'refund' : 'in') : /Перевод/i.test(raw) ? (amt < 0 ? 'out' : 'in') : /Снятие|наличн/i.test(raw) ? 'cash' : amt < 0 ? 'buy' : 'in';
        out.push({ date: isoDMY(m[1], m[2], m[3]), amount: amt, kind, desc, counter: '', fee: Math.abs(numKZ(m[9])) || 0 });
      }
      const cl = f.match(/Исходящий остаток: ?(-?\d[\d ]*,\d{2})/);
      return { rows: out, closing: cl ? { amount: numKZ(cl[1]) } : null };
    } },
};

// ---------- Категория по описанию: сначала то, как она уже записывала такой магазин, потом общие правила ----------
const CAT_RULES = [
  [/openai|chatgpt|claude|anthropic|midjourney|gemini/i, 'Подписки и связь', 'ИИ-сервисы'],
  [/spotify|youtube|netflix|apple\.com|ivi|kinopoisk|яндекс плюс|yandex plus/i, 'Подписки и связь', 'Музыка и видео'],
  [/tele2|beeline|kcell|activ|altel|izi/i, 'Подписки и связь', 'Мобильная связь'],
  [/yandex\.?eda|wolt|glovo|chocofood|delivery club/i, 'Питание', 'Доставка еды'],
  [/magnum|small|galmart|anvar|arbuz|ramstore|metro cash|супермаркет|маркет/i, 'Питание', 'Продукты'],
  [/coffee|кофе|starbucks|cafe|кафе|bakery|пекарн|ресторан|kfc|burger|mcdonald|додо|pizza/i, 'Питание', 'Кафе и рестораны'],
  [/yandex\.?go|yandex\.?taxi|indrive|uber|такси/i, 'Транспорт', 'Такси'],
  [/onay|автобус|bus/i, 'Транспорт', 'Общественный транспорт'],
  [/helios|sinooil|qazaq oil|gazprom|азс|kmg|кмг|petrol/i, 'Автомобиль', 'Бензин'],
  [/аптек|europharma|biosfera|pharm/i, 'Здоровье', 'Лекарства'],
];
function guessCat(desc) {
  const key = (desc || '').trim().toLowerCase();
  const prev = live().filter(o => o.type === 'Расход' && !o.refund && (o.comment || '').trim().toLowerCase() === key && o.cat).sort((a, b) => b.createdAt - a.createdAt)[0];
  if (prev) return { cat: prev.cat, sub: prev.sub, src: 'как раньше' };
  for (const [re, cat, sub] of CAT_RULES) { const c = S.cfg.exp.find(x => x.cat === cat); if (re.test(desc) && c && c.subs.some(s => s.name === sub)) return { cat, sub, src: 'по названию' }; }
  return { cat: '', sub: '', src: '' };
}
function guessInc(desc) {
  const key = (desc || '').trim().toLowerCase();
  const prev = live().filter(o => o.type === 'Доход' && (o.comment || '').trim().toLowerCase() === key).sort((a, b) => b.createdAt - a.createdAt)[0];
  return prev ? { cat: prev.cat, sub: prev.sub } : null;
}

// ---------- Предложение операции для строки ----------
const IMP_TYPES = ['Расход', 'Возврат покупки', 'Доход', 'Помощь', 'Перевод между счетами', 'Заём выдан', 'Заём получен', 'Мне вернули долг', 'Я вернула долг', 'Пропустить'];
function suggest(r, acc, bank) {
  const me = (S.cfg.importMe || '').trim().toLowerCase(), meHit = me && (r.desc || '').toLowerCase().includes(me);
  const other = n => (S.cfg.importMap || {})[n] || '';
  const fromBank = /centercredit|центркредит/i.test(r.desc) ? other('bcc') : /народн|halyk/i.test(r.desc) ? other('halyk') : /kaspi/i.test(r.desc) ? other('kaspi') : '';
  const x = { type: 'Расход', cat: '', sub: '', person: '', from: acc, to: '', note: '' };
  if (r.kind === 'buy' || r.kind === 'cash') Object.assign(x, r.kind === 'cash' ? { type: 'Перевод между счетами', to: (openAccs().find(a => /налич/i.test(a.name)) || {}).name || '' } : guessCat(r.desc));
  else if (r.kind === 'refund') Object.assign(x, { type: 'Возврат покупки' }, guessCat(r.desc));
  else if (r.kind === 'self') { x.type = 'Перевод между счетами'; x.to = (openAccs().find(a => a.name !== acc && r.desc.toLowerCase().includes(a.name.toLowerCase().replace(/^kaspi\s*/i, ''))) || openAccs().find(a => a.name !== acc && a.savings) || {}).name || ''; }
  else if (r.kind === 'in') {
    if (meHit) { x.type = 'Перевод между счетами'; x.from = fromBank; x.to = acc; x.note = 'свой перевод'; }
    else { const inc = guessInc(r.desc); if (inc) Object.assign(x, { type: 'Доход' }, inc);
      else if (/^по номеру|другого банка|с карты/i.test(r.desc)) { x.type = 'Помощь'; x.person = ''; x.note = 'перевод с карты другого банка — выбери, от кого или что это'; }
      else { x.type = 'Помощь'; x.person = matchPerson(r.counter || r.desc); } }
  } else if (r.kind === 'out') {
    if (meHit) { x.type = 'Перевод между счетами'; x.to = fromBank; x.note = 'свой перевод'; }
    else { x.type = 'Расход'; x.person = ''; Object.assign(x, guessCat(r.desc)); x.note = 'перевод человеку — выбери, что это'; }
  }
  void bank; return x;
}
function matchPerson(name) {
  const n = (name || '').toLowerCase().replace(/[.,]/g, ' ').trim(), first = n.split(/\s+/)[0];
  const p = S.cfg.people.find(p => n.includes(p.name.toLowerCase()) || (first && p.name.toLowerCase().startsWith(first)));
  return p ? p.name : (name || '').replace(/[.,]+$/, '').trim();
}
// Похожая операция уже есть в учёте (вводила вручную или импортировала другую выписку)
function findDup(r, x, acc) {
  const amt = Math.abs(r.amount), near = o => Math.abs(dDiff(o.date, r.date)) <= 1;
  return live().find(o => !isPocketOp(o) && near(o) && (
    o.importKey === impKey(r, acc) ||
    (Math.abs(o.amount) === amt && (o.account === acc || o.to === acc) && (
      (r.amount < 0 && (o.account === acc) && TYPE[o.type] && TYPE[o.type].sign < 0 && !o.refund) ||
      (r.amount > 0 && ((o.to === acc && TYPE[o.type] && TYPE[o.type].to) || (o.account === acc && ((TYPE[o.type] && TYPE[o.type].sign > 0 && !TYPE[o.type].to) || o.refund))))
    ))));
}
const impKey = (r, acc) => `${acc}|${r.date}|${r.amount}|${(r.desc || '').slice(0, 40)}`;

// ---------- Экран импорта ----------
function renderImport() {
  const I = S.imp || (S.imp = {});
  const accSel = (id, sel, cls) => `<select class="in ${cls || ''}" ${id}><option value="">—</option>${openAccs().map(a => `<option ${a.name === sel ? 'selected' : ''}>${esc(a.name)}</option>`).join('')}</select>`;
  let body = '';
  if (!I.rows) {
    body = `<div class="card" style="padding:10px 12px"><b>Выписка банка (PDF)</b>
      <div class="muted" style="margin:4px 0 8px">Сейчас понимает: <b>Kaspi Gold</b>, <b>Банк ЦентрКредит</b>, <b>Halyk</b>. Файл читается прямо на этом устройстве и никуда не отправляется (нужен интернет только чтобы загрузить модуль чтения PDF).</div>
      <label class="f">Как банк пишет твоё имя в переводах (чтобы узнать переводы между своими счетами)</label><input class="in" id="impMe" value="${esc(S.cfg.importMe || '')}" placeholder="например: Айгерим М.">
      <label class="btn" style="cursor:pointer;text-align:center">📄 Выбрать PDF-выписку<input type="file" id="impFile" accept="application/pdf,.pdf" hidden></label>
      <div class="err" id="impErr"></div></div>`;
  } else {
    const rows = I.rows, sel = rows.filter(x => x.on), bad = sel.filter(x => impErr(x));
    const catOpt = s => S.cfg.exp.map(c => `<option ${c.cat === s ? 'selected' : ''}>${esc(c.cat)}</option>`).join('');
    const subOpt = (c, s) => ((S.cfg.exp.find(x => x.cat === c) || {}).subs || []).map(x => `<option ${x.name === s ? 'selected' : ''}>${esc(x.name)}</option>`).join('');
    const incOpt = s => S.cfg.inc.map(c => `<option ${c.cat === s ? 'selected' : ''}>${esc(c.cat)}</option>`).join('');
    const isubOpt = (c, s) => ((S.cfg.inc.find(x => x.cat === c) || {}).subs || []).map(x => `<option ${x === s ? 'selected' : ''}>${esc(x)}</option>`).join('');
    const pplOpt = s => [...new Set([...S.cfg.people.map(p => p.name), s].filter(Boolean))].map(n => `<option ${n === s ? 'selected' : ''}>${esc(n)}</option>`).join('');
    body = `<div class="card" style="padding:10px 12px"><div class="mrow"><b>🏦 ${esc(BANKS[I.bank].name)}</b><span class="sub">${rows.length} операций</span></div>
      <label class="f">В какой счёт приложения</label>${accSel('id="impAcc"', I.acc)}
      ${I.closing ? `<div class="sub" style="margin-top:6px">Остаток по выписке${I.closing.date ? ' на ' + dRu2(I.closing.date) : ''}: <b>${money(I.closing.amount)}</b> · в приложении сейчас: <b>${I.acc ? fmt(balances()[I.acc], accCur(accByName(I.acc))) : '—'}</b></div>` : ''}
      <div class="seg" style="margin-top:8px"><button class="chip" id="impAll">Отметить все новые</button><button class="chip" id="impNone">Снять все</button></div></div>
    <div class="card">${rows.map((x, i) => { const e = impErr(x), T = x.type;
      return `<div class="improw ${x.dup ? 'dup' : ''} ${x.on && e ? 'need' : ''}"><div class="mrow"><label style="min-width:0;display:flex;gap:6px;align-items:flex-start"><input type="checkbox" data-ion="${i}" ${x.on ? 'checked' : ''}><span style="min-width:0"><span class="sub">${dRu2(x.r.date).slice(0, 5)}</span> ${esc(x.r.desc || '—')}</span></label><b class="${x.r.amount < 0 ? 'neg' : 'pos'}" style="white-space:nowrap">${x.r.amount < 0 ? '−' : '+'}${money(Math.abs(x.r.amount))}</b></div>
        ${x.dup ? `<div class="sub">⚠ похоже, уже есть в учёте: ${esc(x.dup)}</div>` : ''}${x.note ? `<div class="sub">ℹ ${esc(x.note)}</div>` : ''}${x.r.fee ? `<div class="sub">+ комиссия ${money(x.r.fee)} (запишется отдельно)</div>` : ''}
        ${x.on ? `<div class="impf"><select class="in" data-itype="${i}">${IMP_TYPES.map(t => `<option ${t === T ? 'selected' : ''}>${t}</option>`).join('')}</select>
          ${T === 'Расход' || T === 'Возврат покупки' ? `<select class="in" data-icat="${i}"><option value="">категория</option>${catOpt(x.cat)}</select><select class="in" data-isub="${i}"><option value="">подкатегория</option>${subOpt(x.cat, x.sub)}</select>` : ''}
          ${T === 'Доход' ? `<select class="in" data-icat="${i}"><option value="">категория</option>${incOpt(x.cat)}</select><select class="in" data-isub="${i}"><option value="">подкатегория</option>${isubOpt(x.cat, x.sub)}</select>` : ''}
          ${['Помощь', 'Заём выдан', 'Заём получен', 'Мне вернули долг', 'Я вернула долг'].includes(T) ? `<select class="in" data-iper="${i}"><option value="">человек</option>${pplOpt(x.person)}</select>` : ''}
          ${T === 'Перевод между счетами' ? (x.r.amount < 0 ? `<span class="sub">куда:</span>${accSel(`data-ito="${i}"`, x.to)}` : `<span class="sub">откуда:</span>${accSel(`data-ifrom="${i}"`, x.from)}`) : ''}</div>
          ${e ? `<div class="sub neg">⚠ ${esc(e)}</div>` : ''}` : ''}</div>`; }).join('')}</div>
    <div class="err" id="impErr2"></div>
    <button class="btn" id="impGo" ${!sel.length || bad.length || !I.acc ? 'disabled' : ''}>Внести ${sel.length} операций${bad.length ? ` (сначала поправь ${bad.length})` : ''}</button>
    <button class="btn light" id="impBack">Выбрать другой файл</button>`;
  }
  $('#view').innerHTML = `<button class="ghost" id="impHome" style="font-size:15px;padding:4px 0">‹ Ещё</button><h2 style="margin-top:2px">📥 Импорт выписки</h2>${body}`;
  bindImport();
}
function impErr(x) {
  if (!S.imp.acc) return 'выбери счёт';
  if (x.type === 'Пропустить') return '';
  if ((x.type === 'Расход' || x.type === 'Возврат покупки' || x.type === 'Доход') && (!x.cat || !x.sub)) return 'выбери категорию и подкатегорию';
  if (['Помощь', 'Заём выдан', 'Заём получен', 'Мне вернули долг', 'Я вернула долг'].includes(x.type) && !x.person) return 'выбери человека';
  if (x.type === 'Перевод между счетами') { const o = x.r.amount < 0 ? x.to : x.from; if (!o || o === S.imp.acc) return x.r.amount < 0 ? 'выбери, на какой счёт' : 'выбери, с какого счёта'; }
  const T = TYPE[x.type]; if (T && !T.to && x.type !== 'Возврат покупки' && x.type !== 'Пропустить' && (T.sign > 0) !== (x.r.amount > 0)) return x.r.amount > 0 ? 'это поступление — выбери тип прихода' : 'это списание — выбери тип расхода';
  if (x.type === 'Возврат покупки' && x.r.amount < 0) return 'возврат — это поступление денег';
  return '';
}
function buildRows() {
  const I = S.imp;
  I.rows = I.parsed.map(r => { const x = suggest(r, I.acc, I.bank); const dup = I.acc ? findDup(r, x, I.acc) : null; return { r, ...x, on: !dup, dup: dup ? `${dRu2(dup.date)} ${dup.type}${dup.comment ? ' · ' + dup.comment : ''}` : '' }; });
}
function bindImport() {
  const I = S.imp, re = () => { const y = scrollY; renderImport(); scrollTo(0, y); };
  $('#impHome').onclick = () => { S.imp = null; setTab('more'); };
  if ($('#impMe')) $('#impMe').onchange = e => { S.cfg.importMe = e.target.value.trim(); saveCfg(); };
  if ($('#impFile')) $('#impFile').onchange = async e => {
    const f = e.target.files[0]; if (!f) return;
    $('#impErr').textContent = 'Читаю выписку…';
    try {
      const t = await pdfText(f), bank = Object.keys(BANKS).find(k => BANKS[k].test(t));
      if (!bank) throw new Error('не узнала банк. Сейчас поддерживаются Kaspi Gold, Банк ЦентрКредит и Halyk');
      const res = BANKS[bank].parse(t);
      if (!res.rows.length) throw new Error('не нашла операций в выписке — формат мог измениться. Пришли образец Claude');
      Object.assign(I, { bank, parsed: res.rows, closing: res.closing, acc: (S.cfg.importMap || {})[bank] || '' });
      buildRows(); renderImport();
    } catch (err) { $('#impErr').textContent = '⚠ ' + err.message; }
  };
  if (!I.rows) return;
  $('#impBack').onclick = () => { S.imp = null; renderImport(); };
  $('#impAcc').onchange = async e => { I.acc = e.target.value; S.cfg.importMap = { ...(S.cfg.importMap || {}), [I.bank]: I.acc }; await saveCfg(); buildRows(); re(); };
  $('#impAll').onclick = () => { I.rows.forEach(x => { x.on = !x.dup && x.type !== 'Пропустить'; }); re(); };
  $('#impNone').onclick = () => { I.rows.forEach(x => { x.on = false; }); re(); };
  document.querySelectorAll('[data-ion]').forEach(el => el.onchange = () => { I.rows[+el.dataset.ion].on = el.checked; re(); });
  document.querySelectorAll('[data-itype]').forEach(el => el.onchange = () => { const x = I.rows[+el.dataset.itype]; x.type = el.value; x.cat = ''; x.sub = '';
    if (x.type === 'Расход' || x.type === 'Возврат покупки') Object.assign(x, guessCat(x.r.desc)); if (x.type === 'Доход') Object.assign(x, guessInc(x.r.desc) || {});
    if (['Помощь', 'Заём выдан', 'Заём получен', 'Мне вернули долг', 'Я вернула долг'].includes(x.type) && !x.person) x.person = matchPerson(x.r.counter || x.r.desc);
    if (x.type === 'Пропустить') x.on = false; re(); });
  document.querySelectorAll('[data-icat]').forEach(el => el.onchange = () => { const x = I.rows[+el.dataset.icat]; x.cat = el.value; x.sub = ''; re(); });
  document.querySelectorAll('[data-isub]').forEach(el => el.onchange = () => { I.rows[+el.dataset.isub].sub = el.value; re(); });
  document.querySelectorAll('[data-iper]').forEach(el => el.onchange = () => { I.rows[+el.dataset.iper].person = el.value; re(); });
  document.querySelectorAll('[data-ito]').forEach(el => el.onchange = () => { I.rows[+el.dataset.ito].to = el.value; re(); });
  document.querySelectorAll('[data-ifrom]').forEach(el => el.onchange = () => { I.rows[+el.dataset.ifrom].from = el.value; re(); });
  $('#impGo').onclick = async () => {
    const btn = $('#impGo'); if (btn.disabled) return; btn.disabled = true;
    const sel = I.rows.filter(x => x.on && x.type !== 'Пропустить'), now = Date.now(), ops = [], newPeople = [];
    for (const [k, x] of sel.entries()) {
      const r = x.r, amt = Math.abs(r.amount), base = { id: uid(), date: r.date, comment: (r.desc || '').slice(0, 80), cat: '', sub: '', person: '', to: '', amountTo: 0, rate: 0, payId: '', importKey: impKey(r, I.acc), source: 'import:' + I.bank, createdAt: now + k, updatedAt: now + k, device: DEVICE, deleted: false };
      let op;
      if (x.type === 'Возврат покупки') op = { ...base, type: 'Расход', refund: true, amount: -amt, account: I.acc, cat: x.cat, sub: x.sub };
      else if (x.type === 'Перевод между счетами') op = r.amount < 0 ? { ...base, type: x.type, amount: amt, account: I.acc, to: x.to } : { ...base, type: x.type, amount: amt, account: x.from, to: I.acc };
      else op = { ...base, type: x.type, amount: amt, account: I.acc, cat: TYPE[x.type].grp ? x.cat : '', sub: TYPE[x.type].grp ? x.sub : '', person: TYPE[x.type].person ? x.person : '' };
      if (op.person && !S.cfg.people.some(p => p.name === op.person) && !newPeople.includes(op.person)) newPeople.push(op.person);
      ops.push(op);
      if (r.fee) ops.push({ ...base, id: uid(), importKey: base.importKey + '|fee', type: 'Расход', amount: r.fee, account: I.acc, cat: 'Финансы', sub: 'Комиссии банка', comment: 'комиссия банка' });
    }
    if (newPeople.length) { S.cfg.people.push(...newPeople.map(n => ({ name: n, role: 'Другое' }))); await saveCfg(); }
    for (const o of ops) { const e = validate(o); if (e) { $('#impErr2').textContent = `⚠ ${dRu2(o.date)} ${o.comment}: ${e}`; btn.disabled = false; return; } }
    for (const o of ops) { if (live().some(x => x.importKey === o.importKey)) continue; S.ops.push(o); await DB.put(o); }
    Sync.soon();
    toast(`📥 Внесено ${ops.length} операций${newPeople.length ? ` · новые люди: ${newPeople.join(', ')}` : ''}`);
    const closing = I.closing, acc = I.acc; S.imp = null;
    if (closing && Math.abs(r2(balances()[acc]) - r2(closing.amount)) > 0.009) toast(`Внесено. Остаток по выписке ${money(closing.amount)}, в приложении ${money(balances()[acc])} — проверь сверкой («Настройки → Счета»)`);
    S.hf = { per: 'all', from: '', to: '', type: '', cat: '', acc, person: '' }; setTab('history');
  };
}
