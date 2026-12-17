'use strict';
/* Жизнь — проще для чтения: режим «Только финансы», короткая форма «+» (редкое — под «Ещё»). */

const financeOnly = () => !!(S.cfg && S.cfg.financeOnly);

// в режиме «Только финансы» разделы игры недоступны
function applyMode() {
  if (financeOnly() && (S.tab === 'plan' || LIFE_TABS.includes(S.tab))) S.tab = 'overview';
}
const modeHtml = () => `<div class="card" style="padding:10px 12px"><label class="f" style="margin:0;font-size:15px;color:var(--ink)"><input type="checkbox" id="finOnly" ${financeOnly() ? 'checked' : ''}> <b>Только финансы</b></label>
  <div class="muted">Скрывает в меню профиля «Мой день», «Расписание» и игру. Данные не удаляются.</div>
  <label class="f">Обращение ко мне</label><select class="in" id="addrSel">${[['f', 'В женском роде'], ['m', 'В мужском роде'], ['n', 'Нейтрально']].map(([k, l]) => `<option value="${k}" ${addressForm() === k ? 'selected' : ''}>${l}</option>`).join('')}</select>
  <div style="margin-top:8px"><a href="privacy.html">Политика конфиденциальности</a></div></div>`;
document.addEventListener('change', async e => {
  if (e.target.id === 'addrSel') { S.cfg.address = e.target.value; await saveCfg(); setTab('more'); return; }
  if (e.target.id !== 'finOnly') return;
  S.cfg.financeOnly = e.target.checked; await saveCfg(); applyMode(); setTab('more');
});

// форма «+»: сразу сумма, «где или что», категория и счёт; остальное — под «Ещё»
function simplifyAdd(d) {
  const view = $('#view'), err = $('#err'); if (!err) return;
  const col = catColors();
  view.querySelectorAll('.tile[data-cat]').forEach(el => el.insertAdjacentHTML('afterbegin', `<span style="color:${col[el.dataset.cat] || 'var(--accent)'}">${icon(catIcon(el.dataset.cat))}</span>`));
  const box = document.createElement('details'); box.className = 'card morebox';
  box.innerHTML = `<summary>Ещё: валюта, чек, долги, фото</summary>`;
  box.open = !!(S.moreOpen || d.cur || d.split || d.cashback || d.photo || d.shop);
  const move = el => { if (el) box.appendChild(el); };
  const extra = $('#forShop') || $('#textEntry') || view.querySelector('[data-qdebt]'); move(extra && extra.closest('.quick'));
  const cur = view.querySelector('.currow');
  if (cur) { const next = []; let n = cur.nextElementSibling; while (d.cur && n && (n.classList.contains('grid2') || n.classList.contains('muted'))) { next.push(n); n = n.nextElementSibling; } move(cur); next.forEach(move); }
  move(view.querySelector('.splitbox') || ($('#splitCat') && $('#splitCat').parentElement));
  const cb = $('#cashback'); if (cb) { move(cb.previousElementSibling); move(cb); }
  move($('#photoFile') && $('#photoFile').closest('label').parentElement);
  move($('#favAdd') && $('#favAdd').closest('label'));
  if (box.children.length < 2) return;
  err.parentElement.insertBefore(box, err);
  box.addEventListener('toggle', () => { S.moreOpen = box.open; });
}
