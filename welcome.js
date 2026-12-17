'use strict';
/* Жизнь — экран первого запуска. Виден только на устройстве без данных:
   нет операций, настройки стартовые (updatedAt = 0) и Google Диск не подключён. */
(() => {
  const view = $('#view');
  const obs = new MutationObserver(() => {
    if (!S.cfg || !view.childElementCount) return;
    obs.disconnect();
    if (S.cfg.updatedAt || S.ops.length || Sync.enabled() || localStorage.getItem('zhizn-welcome')) return;
    show();
  });
  obs.observe(view, { childList: true });

  function show() {
    const el = document.createElement('div'); el.id = 'welcome'; el.className = 'modal';
    el.innerHTML = `<div class="modal-box">
      <b style="font-size:19px">Добро пожаловать в «Жизнь»</b>
      <div class="muted" style="margin:6px 0">Два вопроса — и можно начинать. Всё меняется потом в настройках.</div>
      <label class="f" style="text-align:left">Как к тебе обращаться?</label>
      <select class="in" id="wAddr"><option value="f">В женском роде</option><option value="m">В мужском роде</option><option value="n">Нейтрально</option></select>
      <label class="f" style="text-align:left">Что будешь вести?</label>
      <select class="in" id="wMode"><option value="all">Финансы, планы и игру</option><option value="fin">Только финансы</option></select>
      <button class="btn" id="wGo">Начать</button>
      <button class="btn light" id="wSync">У меня уже есть данные — подключить Google Диск</button>
      <div class="muted" style="margin-top:6px"><a href="privacy.html">Политика конфиденциальности</a></div></div>`;
    document.body.appendChild(el);
    const done = () => { localStorage.setItem('zhizn-welcome', '1'); el.remove(); };
    el.querySelector('#wGo').onclick = async () => {
      S.cfg.address = el.querySelector('#wAddr').value;
      S.cfg.financeOnly = el.querySelector('#wMode').value === 'fin';
      await saveCfg(); done(); setTab('overview');
    };
    // настройки не сохраняем: иначе они перебили бы настоящие при синхронизации
    el.querySelector('#wSync').onclick = () => { done(); setTab('more'); };
  }
})();
