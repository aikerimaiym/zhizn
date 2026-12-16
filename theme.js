'use strict';
/* Жизнь — тема оформления. Подключается в <head>, чтобы экран не мигал при открытии.
   Выбор: 'soft' | 'clear' | 'evening' | 'auto' (как в системе). Хранится в localStorage и в профиле (cfg.theme). */
const THEMES = {
  clear: { name: 'Светлая', bg: '#F7F8FC', card: '#FFFFFF', accent: '#6255E7', a: '#ECEBFD', b: '#EEF0F6' },
  soft: { name: 'Мягкий баланс', bg: '#FBF6EC', card: '#FFFFFF', accent: '#7A5AAE', a: '#FBE5DA', b: '#E1EEF9' },
  evening: { name: 'Тёмная', bg: '#14151C', card: '#1D1F29', accent: '#9D92FF', a: '#2B2A45', b: '#262936' },
};
const darkQuery = window.matchMedia('(prefers-color-scheme: dark)');
const themeChoice = () => { try { return localStorage.getItem('zhizn-theme') || 'clear'; } catch (e) { return 'clear'; } };
function applyTheme(choice = themeChoice()) {
  const id = choice === 'auto' ? (darkQuery.matches ? 'evening' : 'clear') : (THEMES[choice] ? choice : 'clear');
  document.documentElement.dataset.theme = id;
  const meta = document.querySelector('meta[name="theme-color"]'); if (meta) meta.content = THEMES[id].bg;
}
function setTheme(choice) {
  try { localStorage.setItem('zhizn-theme', choice); } catch (e) {}
  applyTheme(choice);
}
applyTheme();
darkQuery.addEventListener('change', () => applyTheme());
