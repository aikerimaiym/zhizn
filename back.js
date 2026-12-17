'use strict';
/* Жизнь — кнопка «Назад» на телефоне: закрывает открытое окно или возвращает на предыдущий экран.
   С главной, когда возвращаться некуда, приложение закрывается как обычно. Подключается последним. */
(() => {
  const stack = [];          // предыдущие экраны
  let cur = null;            // экран, который сейчас открыт
  let have = 0;              // сколько записей мы добавили в историю браузера
  let waiting = false;       // ждём результата своего history.go()

  const snap = () => ({ tab: S.tab, btab: S.btab, charSeg: S.charSeg, planSeg: S.planSeg });
  const key = v => [v.tab, v.tab === 'budget' ? v.btab || 'plan' : '', v.tab === 'char' ? v.charSeg || '' : '', v.tab === 'plan' ? v.planSeg || '' : ''].join('|');
  const modals = () => [...document.querySelectorAll('body > .modal')];

  function track() {
    if (!S.tab || !$('#view').childElementCount) return;
    const next = snap();
    if (cur && key(cur) !== key(next)) {
      const top = stack[stack.length - 1];
      if (top && key(top) === key(next)) stack.pop();        // вернулись кнопкой в самом приложении
      else if (next.tab === 'overview') stack.length = 0;    // главная — начало пути
      else if (cur.tab !== 'add') stack.push(cur);           // на заполненную форму «назад» не ведём
      if (stack.length > 20) stack.shift();
    }
    cur = next;
  }
  // история браузера должна быть такой же глубины, как «экраны + окна»
  function sync() {
    if (waiting) return;
    track();
    const want = stack.length + modals().length;
    while (have < want) history.pushState({ zh: ++have }, '');
    if (have > want) { waiting = true; const n = have - want; have = want; history.go(-n); }
  }
  // «Назад» в окне = его «Отмена» / «Позже»
  function closeTop(el) {
    const later = el.querySelector('#imLater'); if (later) return later.click();
    if (el.id === 'sheet') return el.remove();
    const btns = el.querySelectorAll('[data-mb]'), last = btns[btns.length - 1];
    if (last && (btns.length === 1 || last.classList.contains('light'))) return last.click();
    el.remove();
  }
  addEventListener('popstate', () => {
    if (waiting) { waiting = false; return sync(); }
    if (!have) return;
    have--;
    const open = modals();
    if (open.length) closeTop(open[open.length - 1]);
    else {
      const v = stack.pop();
      if (v) {
        if (S.tab === 'add') { S.draft = null; S.edit = null; S.editGroup = null; S.autoHint = ''; S.backTab = null; }
        cur = v; S.btab = v.btab; S.charSeg = v.charSeg; S.planSeg = v.planSeg; setTab(v.tab);
      }
    }
    sync();
  });

  // после перезагрузки страницы убираем свои старые записи из истории
  if (history.state && history.state.zh) { waiting = true; history.go(-history.state.zh); }
  new MutationObserver(sync).observe(document.body, { childList: true });
  new MutationObserver(sync).observe($('#view'), { childList: true });
  sync();
})();
