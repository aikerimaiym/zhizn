'use strict';
/* Жизнь — тема оформления. Подключается в <head>, чтобы экран не мигал при открытии.
   Выбор: 'clear' | 'soft' | 'mint' | 'evening' | 'auto' (как в системе). Хранится в localStorage и в профиле (cfg.theme). */
const THEMES = {
  clear: { name: 'Светлая', bg: '#F7F8FC', card: '#FFFFFF', accent: '#6255E7', a: '#ECEBFD', b: '#DDE0EC' },
  soft: { name: 'Персиковая', bg: '#FFE9DC', card: '#FFF9F5', accent: '#A34A22', a: '#FFD3BC', b: '#F6C1C9' },
  mint: { name: 'Мятная', bg: '#DCEFE6', card: '#F8FDFB', accent: '#0F6B58', a: '#BFE3D3', b: '#C9E4EE' },
  evening: { name: 'Тёмная', bg: '#14151C', card: '#1D1F29', accent: '#9D92FF', a: '#2B2A45', b: '#262936' },
  vivid: { name: 'Радуга', vivid: true, bg: '#FFD9EC', paint: 'linear-gradient(135deg,#FFD36E,#FF8FC4 45%,#8FB8FF)', card: '#FFF1B8', accent: '#7B2FF7', a: '#B8F2D8', b: '#C7D6FF' },
  neon: { name: 'Неон', vivid: true, bg: '#1A0B38', paint: 'linear-gradient(135deg,#1A0B38,#4A0E6B 55%,#063B5C)', card: '#2D1457', accent: '#FF5FD2', a: '#0E4F5C', b: '#5C1450' },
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
