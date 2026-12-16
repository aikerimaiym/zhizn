'use strict';
/* Жизнь — новый вид: «Главная», меню профиля и раздел «Оформление». */

// ---------- Главная ----------
function homeHtml(m, x) {
  const { ps, total, sav, inc, help, exp, bud, warns, b } = x;
  const t = today();
  const pays = allPayments().length ? payCalendar(dAdd(t, -45), dAdd(t, 14)).filter(r => r.p.kind === 'out' && (r.status === 'overdue' || (r.due >= t && r.status !== 'paid' && r.status !== 'skipped'))).slice(0, 3) : [];
  const ratio = bud.plan ? bud.fact / bud.plan : 0, left = bud.plan - bud.fact;
  const head = (title, key, label = 'Все') => `<div class="sech"><h3>${title}</h3>${key ? `<button class="link" data-home="${key}">${label} ›</button>` : ''}</div>`;
  const gl = goals().some(g => !g.archived) ? goalsSummary(pocketState(mkey(t))).infos.filter(i => !i.done).slice(0, 3) : [];
  const last = live().filter(o => !isPocketOp(o)).sort((a, z) => (z.date + z.createdAt).localeCompare(a.date + a.createdAt));
  const seen = new Set(), recent = last.filter(o => !o.groupId || (!seen.has(o.groupId) && seen.add(o.groupId))).slice(0, 4);
  return `${maturityHtml()}${monthCloseHtml()}
  <div class="home">
  <section class="balance">
    <div class="l">Всего на счетах</div><div class="big">${money(total)}</div>
    <button class="freeline" data-why=""><span>Можно потратить</span><b class="${ps.free < 0 ? 'neg' : ''}">${money(ps.free)}</b><i>расчёт ›</i></button>
    <div class="base">накопления ${money(sav)} · в резерве ${money(ps.inPockets)}</div>
    <div class="flow"><div><span>Поступления</span><b class="pos">+${money(inc + help)}</b>${help ? `<em>из них помощь ${money(help)}</em>` : ''}</div><div><span>Расходы</span><b class="neg">−${money(exp)}</b></div></div>
    <div class="accstrip">${S.cfg.accounts.filter(a => !a.closed || r2(b[a.name])).map(a => `<button data-home="acc"><span>${esc(a.name)}</span><b>${fmt(b[a.name], accCur(a))}</b></button>`).join('')}</div>
  </section>
  ${warns.some(w => w[0] === 'warn') ? `<section class="wide">${warnsHtml(warns.filter(w => w[0] === 'warn'))}</section>` : ''}
  ${live().length ? '' : '<section class="sec wide"><b>Пока нет операций</b><div class="sub">Запиши первую трату или доход.</div><button class="btn" data-home="add">Добавить операцию</button></section>'}
  <section class="sec">${head('Движение денег', 'an', 'Аналитика')}${homeChart(m)}</section>
  <section class="sec">${head('Бюджет', 'budget', 'План')}
    ${bud.plan ? `<div class="bignum">${money(bud.fact)} <span class="of">из ${money(bud.plan)}</span></div>
    <div class="bar ${ratio > 1 ? 'over' : ratio > .8 ? 'warn' : ''}" role="img" aria-label="Потрачено ${Math.round(ratio * 100)}% плана"><i style="width:${Math.min(100, ratio * 100)}%"></i></div>
    <div class="sub ${left < 0 ? 'neg' : ''}">${left >= 0 ? 'Осталось ' + money(left) : 'Перерасход ' + money(-left)} · ${Math.round(ratio * 100)}%</div>` : '<div class="sub">План на месяц не задан.</div><button class="link" data-home="cat">Задать план ›</button>'}
  </section>
  <section class="sec">${head('Цели', 'goals')}${gl.length ? gl.map(i => `<button class="goalmini" data-goal="${i.g.id}"><span><b>${esc(i.g.name)}</b><em>${Math.round(i.pct * 100)}%</em></span><div class="bar"><i style="width:${i.pct * 100}%"></i></div><small>${money(i.saved)} из ${money(i.target)}</small></button>`).join('') : '<div class="sub">Целей пока нет.</div><button class="link" data-home="goals">Добавить цель ›</button>'}</section>
  <section class="sec">${head('Ближайшие платежи', 'pay')}
    ${pays.length ? pays.map(r => `<div class="row"><div class="grow"><div class="t">${esc(r.p.name)}</div><div class="sub ${r.status === 'overdue' ? 'neg' : ''}">${r.status === 'overdue' ? 'просрочен · ' : ''}${dHuman(r.due)} · ${money(r.left)}</div></div><button class="btn small light" data-homepay="${r.p.id}|${r.due}">Оплатить</button></div>`).join('')
    : `<div class="sub">${allPayments().length ? 'В ближайшие две недели платить нечего.' : 'Добавь связь, абонемент или рассрочку, чтобы видеть сроки.'}</div>`}
  </section>
  <section class="sec wide">${head('Последние операции', 'ops')}${recent.length ? `<div class="ops">${recent.map(opRow).join('')}</div>` : '<div class="sub">Пока пусто.</div>'}</section>
  ${warns.some(w => w[0] === 'info') ? `<section class="wide">${warnsHtml(warns.filter(w => w[0] === 'info'))}</section>` : ''}
  </div>`;
}
function homeChart(M) {
  vizTipInit();
  const n = S.homeN || 6, from = mStart(mshift(M, -(n - 1))), bm = byMonth(from < S.cfg.startDate ? mStart(mkey(S.cfg.startDate)) : from, mEnd(M));
  return `<div class="periods">${[3, 6, 12].map(k => `<button class="${k === n ? 'on' : ''}" data-homen="${k}">${k} мес</button>`).join('')}</div>`
    + barChart(bm.map(x => mShort(x.M)), [{ name: 'Поступления', color: 'var(--greenInk)', vals: bm.map(x => r2(x.inc + x.help)) }, { name: 'Расходы', color: 'var(--red)', vals: bm.map(x => x.exp) }], null, { tipTitle: bm.map(x => mlabel(x.M)), aria: 'Поступления и расходы по месяцам' });
}
function bindHome() {
  const go = { budget: () => { S.btab = 'plan'; setTab('budget'); }, pay: () => goTo('pay'), acc: () => goTo('acc'), cat: () => goTo('cat'), an: () => setTab('analytics'), ops: () => setTab('history'), goals: () => setTab('goals'),
    add: quickAdd };
  document.querySelectorAll('[data-home]').forEach(el => el.onclick = () => go[el.dataset.home]());
  document.querySelectorAll('[data-homepay]').forEach(el => el.onclick = () => { const [id, due] = el.dataset.homepay.split('|'); payNow(id, due); });
  document.querySelectorAll('[data-homen]').forEach(el => el.onclick = () => { S.homeN = +el.dataset.homen; const y = scrollY; render(); scrollTo(0, y); });
  document.querySelectorAll('[data-goal]').forEach(el => el.onclick = () => { setTab('goals'); goalDetails(el.dataset.goal); });
  bindOpRows($('#view'));
}
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-why], [role="button"][data-go]')) { e.preventDefault(); e.target.click(); } });

// ---------- Меню профиля ----------
async function profileMenu() {
  const items = [['more', 'Настройки и оформление'], ['tools', 'Инструменты'], ['capital', 'Долги и активы'], ['report', 'Отчёт'], ['import', 'Импорт выписки']];
  if (!financeOnly()) items.push(['today', 'Мой день'], ['plan', 'Расписание'], ['char', 'Персонаж']);
  const v = await dialog('<b style="font-size:17px">Меню</b>', [...items.map(([v2, t]) => ({ t, v: v2, light: true })), { t: 'Закрыть', v: '' }]);
  if (!v) return;
  if (v === 'tools' || v === 'capital') { S.btab = v; return setTab('budget'); }
  setTab(v);
}

// ---------- Настройки → Оформление ----------
function appearanceHtml() {
  const cur = themeChoice();
  const thumb = (id, label, th) => `<button class="thumb ${cur === id ? 'on' : ''}" data-theme-pick="${id}" aria-pressed="${cur === id}">
    <span class="pv" style="background:${th.paint || th.bg}"><i style="background:${th.card}"><em style="background:${th.accent}"></em></i><i style="background:${th.card}"><em style="background:${th.a}"></em><em style="background:${th.b}"></em></i><u style="background:${th.accent}"></u></span>
    <span class="tn">${cur === id ? '✓ ' : ''}${label}</span></button>`;
  const group = (title, vivid) => `<div class="tgroup">${title}</div><div class="thumbs">${Object.entries(THEMES).filter(([, th]) => !!th.vivid === vivid).map(([id, th]) => thumb(id, th.name, th)).join('')}</div>`;
  return `<div class="card pad" id="secTheme"><h3>Оформление</h3>${group('Спокойные', false)}${group('Буйство красок', true)}<label class="f autotheme"><input type="checkbox" id="themeAuto" ${cur === 'auto' ? 'checked' : ''}> Как в системе: светлая днём, тёмная при тёмном режиме телефона</label></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-theme-pick]'); if (!b) return;
  setTheme(b.dataset.themePick); S.cfg.theme = b.dataset.themePick; await saveCfg();
  const box = $('#secTheme'); if (box) box.outerHTML = appearanceHtml();
});
document.addEventListener('change', async e => {
  if (e.target.id !== 'themeAuto') return;
  const v = e.target.checked ? 'auto' : document.documentElement.dataset.theme;
  setTheme(v); S.cfg.theme = v; await saveCfg(); $('#secTheme').outerHTML = appearanceHtml();
});
// тема из профиля (после синхронизации или восстановления копии)
function themeFromProfile() { if (S.cfg && S.cfg.theme && S.cfg.theme !== themeChoice()) setTheme(S.cfg.theme); }
document.addEventListener('DOMContentLoaded', () => { const b = $('#profileBtn'); if (b) b.onclick = profileMenu; });

// пока открыта клавиатура телефона, нижнее меню не занимает место
const typingField = el => el && el.matches && el.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=date])');
document.addEventListener('focusin', e => { if (typingField(e.target) && innerWidth < 900) document.body.classList.add('typing'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!typingField(document.activeElement)) document.body.classList.remove('typing'); }, 80));
