'use strict';
/* Жизнь — новый вид: «Главная», меню профиля и раздел «Оформление». */

// ---------- Главная ----------
function homeHtml(m, x) {
  const { ps, total, sav, inc, help, exp, bud, warns, b } = x;
  const regular = totals(balances(m)).free;
  const t = today();
  const pays = allPayments().length ? payCalendar(dAdd(t, -45), dAdd(t, 14)).filter(r => r.p.kind === 'out' && (r.status === 'overdue' || (r.due >= t && r.status !== 'paid' && r.status !== 'skipped'))).slice(0, 4) : [];
  const ratio = bud.plan ? bud.fact / bud.plan : 0, left = bud.plan - bud.fact;
  const sum = (l, v, extra = '') => `<div class="sumcell"><div class="l">${l}</div><div class="v">${money(v)}</div>${extra}</div>`;
  return `${maturityHtml()}${monthCloseHtml()}
  <div class="home">
  <section class="hero" data-why="" role="button" tabindex="0">
    <div class="l">Свободно после резервов</div>
    <div class="big ${ps.free < 0 ? 'neg' : ''}">${money(ps.free)}</div>
    <div class="s">Показать расчёт ›</div>
  </section>
  <section class="sumrow">${sum('На обычных счетах', regular)}${sum('В резерве', ps.inPockets)}${sum('Накопления', sav)}</section>
  <section class="card pad">
    <div class="sech"><h3>Расходы и план</h3><button class="link" data-home="budget">План ›</button></div>
    <div class="bignum">${money(exp)}${bud.plan ? ` <span class="of">из ${money(bud.plan)}</span>` : ''}</div>
    ${bud.plan ? `<div class="bar ${ratio > 1 ? 'over' : ratio > .8 ? 'warn' : ''}" role="img" aria-label="Потрачено ${Math.round(ratio * 100)}% плана"><i style="width:${Math.min(100, ratio * 100)}%"></i></div>
    <div class="sub ${left < 0 ? 'neg' : ''}">${left >= 0 ? 'Осталось по плану ' + money(left) : '⚠ Перерасход ' + money(-left)} · ${Math.round(ratio * 100)}%</div>` : '<div class="sub">План на месяц не задан. <button class="link" data-home="cat">Задать ›</button></div>'}
    <div class="inout"><span>Доход <b class="pos">${money(inc)}</b></span><span>Помощь <b>${money(help)}</b></span></div>
  </section>
  <section class="card pad">
    <div class="sech"><h3>Ближайшие платежи</h3><button class="link" data-home="pay">Все ›</button></div>
    ${pays.length ? pays.map(r => `<div class="row"><div class="grow"><div class="t">${esc(r.p.name)}</div><div class="sub ${r.status === 'overdue' ? 'neg' : ''}">${r.status === 'overdue' ? '⚠ просрочен · ' : ''}${dHuman(r.due)} · ${money(r.left)}</div></div><button class="btn small" data-homepay="${r.p.id}|${r.due}">Оплатить</button></div>`).join('')
    : `<div class="sub">${allPayments().length ? 'В ближайшие две недели платить нечего.' : 'Добавь абонемент, связь или рассрочку, чтобы видеть сроки.'}</div>`}
  </section>
  ${live().length ? '' : '<section class="card pad wide"><b>Пока нет операций</b><div class="sub">Запиши первую трату или доход.</div><button class="btn" data-home="add">+ Добавить операцию</button></section>'}
  <section class="wide">${warns.some(w => w[0] !== 'ok') ? warnsHtml(warns) : ''}</section>
  <details class="card pad" data-homefold="acc"><summary><h3>Мои счета</h3><b>${money(total)}</b></summary>
    ${S.cfg.accounts.filter(a => !a.closed || r2(b[a.name])).map(a => accRow(a, b[a.name])).join('')}
    ${debts().length || assets().length ? `<div class="row"><span>Чистый капитал</span><b>${money(capital().net)}</b></div>` : ''}
    <div class="links"><button class="link" data-home="acc">Настроить счета ›</button><button class="link" data-home="cap">Долги и активы ›</button></div>
  </details>
  <details class="card pad" data-homefold="chart"><summary><h3>График расходов</h3><b>6 мес</b></summary>${homeChart(m)}<button class="link" data-home="an">Вся аналитика ›</button></details>
  </div>`;
}
function homeChart(M) {
  vizTipInit();
  const from = mStart(mshift(M, -5)), bm = byMonth(from < S.cfg.startDate ? mStart(mkey(S.cfg.startDate)) : from, mEnd(M));
  return barChart(bm.map(x => mShort(x.M)), [{ name: 'Расходы', color: 'var(--c1)', vals: bm.map(x => x.exp) }], null, { tipTitle: bm.map(x => mlabel(x.M)), aria: 'Расходы по месяцам' })
    + `<table class="t tsm"><tr><th>Месяц</th><th>Расходы</th></tr>${bm.map(x => `<tr><td>${mlabel(x.M)}</td><td>${money(x.exp)}</td></tr>`).join('')}</table>`;
}
function bindHome() {
  const go = { budget: () => { S.btab = 'plan'; setTab('budget'); }, pay: () => goTo('pay'), acc: () => goTo('acc'), cat: () => goTo('cat'), cap: () => goTo('cap'), an: () => setTab('analytics'),
    add: () => { S.edit = null; S.draft = null; S.backTab = 'overview'; setTab('add'); } };
  document.querySelectorAll('[data-home]').forEach(el => el.onclick = () => go[el.dataset.home]());
  document.querySelectorAll('[data-homepay]').forEach(el => el.onclick = () => { const [id, due] = el.dataset.homepay.split('|'); payNow(id, due); });
  const open = S.homeOpen || (S.homeOpen = {});
  document.querySelectorAll('[data-homefold]').forEach(d => { d.open = !!open[d.dataset.homefold]; d.addEventListener('toggle', () => { open[d.dataset.homefold] = d.open; }); });
}
document.addEventListener('keydown', e => { if ((e.key === 'Enter' || e.key === ' ') && e.target.matches && e.target.matches('[role="button"][data-why], [role="button"][data-go]')) { e.preventDefault(); e.target.click(); } });

// ---------- Меню профиля ----------
async function profileMenu() {
  const items = [['more', '⚙ Настройки и оформление'], ['tools', '🧮 Инструменты'], ['capital', '🏛 Долги и активы'], ['report', '📄 Отчёт'], ['import', '📥 Импорт выписки']];
  if (!financeOnly()) items.push(['today', '☀ Мой день'], ['plan', '🗓 Расписание'], ['char', '✨ Персонаж']);
  const v = await dialog('<b style="font-size:17px">Меню</b>', [...items.map(([v2, t]) => ({ t, v: v2, light: true })), { t: 'Закрыть', v: '' }]);
  if (!v) return;
  if (v === 'tools' || v === 'capital') { S.btab = v; return setTab('budget'); }
  setTab(v);
}

// ---------- Настройки → Оформление ----------
function appearanceHtml() {
  const cur = themeChoice();
  const thumb = (id, label, th, extra = '') => `<button class="thumb ${cur === id ? 'on' : ''}" data-theme-pick="${id}" aria-pressed="${cur === id}">
    <span class="pv" style="background:${th.bg}">${extra}<i style="background:${th.card}"><em style="background:${th.accent}"></em></i><i style="background:${th.card}"><em style="background:${th.a}"></em><em style="background:${th.b}"></em></i><u style="background:${th.accent}"></u></span>
    <span class="tn">${cur === id ? '✓ ' : ''}${label}</span></button>`;
  return `<div class="card pad" id="secTheme"><h3>Оформление</h3><div class="thumbs">
    ${Object.entries(THEMES).map(([id, th]) => thumb(id, th.name, th)).join('')}
    ${thumb('auto', 'Как в системе', THEMES.soft, `<s style="background:${THEMES.evening.bg}"></s>`)}
  </div></div>`;
}
document.addEventListener('click', async e => {
  const b = e.target.closest('[data-theme-pick]'); if (!b) return;
  setTheme(b.dataset.themePick); S.cfg.theme = b.dataset.themePick; await saveCfg();
  const box = $('#secTheme'); if (box) box.outerHTML = appearanceHtml();
});
// тема из профиля (после синхронизации или восстановления копии)
function themeFromProfile() { if (S.cfg && S.cfg.theme && S.cfg.theme !== themeChoice()) setTheme(S.cfg.theme); }
document.addEventListener('DOMContentLoaded', () => { const b = $('#profileBtn'); if (b) b.onclick = profileMenu; });

// пока открыта клавиатура телефона, нижнее меню не занимает место
const typingField = el => el && el.matches && el.matches('textarea, input:not([type=checkbox]):not([type=radio]):not([type=file]):not([type=date])');
document.addEventListener('focusin', e => { if (typingField(e.target) && innerWidth < 900) document.body.classList.add('typing'); });
document.addEventListener('focusout', () => setTimeout(() => { if (!typingField(document.activeElement)) document.body.classList.remove('typing'); }, 80));
