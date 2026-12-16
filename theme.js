'use strict';
/* Жизнь — тема оформления. Подключается в <head>, чтобы экран не мигал при открытии.
   Выбор: 'soft' | 'clear' | 'evening' | 'auto' (как в системе). Хранится в localStorage и в профиле (cfg.theme). */
const THEMES = {
  soft: { name: 'Мягкий баланс', bg: '#FBF6EC', card: '#FFFFFF', accent: '#7A5AAE', a: '#FBE5DA', b: '#E1EEF9' },
  clear: { name: 'Ясный капитал', bg: '#F4F5F7', card: '#FFFFFF', accent: '#4A55B5', a: '#E8EAF8', b: '#EAF0FA' },
  evening: { name: 'Вечерний баланс', bg: '#1B1825', card: '#25212F', accent: '#B9A0E8', a: '#3A2C33', b: '#25303F' },
};
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const themeChoice = () => { try { return localStorage.getItem('zhizn-theme') || 'soft'; } catch (e) { return 'soft'; } };
function applyTheme(choice = themeChoice()) {
  const id = choice === 'auto' ? (darkQuery.matches ? 'evening' : 'soft') : (THEMES[choice] ? choice : 'soft');
  document.documentElement.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = THEMES[id].bg;
}
function setTheme(choice) {
  try { localStorage.setItem('zhizn-theme', choice); } catch (e) {}
  applyTheme(choice);
}
applyTheme();
darkQuery.addEventListener('change', () => applyTheme());
