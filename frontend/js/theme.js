// Shared Day/Night theme toggle using crisp SVG icons
import { icon } from './icons.js';

export function initTheme(buttonId = 'theme-toggle') {
  try {
    document.body.classList.toggle('dark', localStorage.getItem('ucn-theme') === 'dark');
  } catch { /* ignore */ }

  const btn = document.getElementById(buttonId);
  if (!btn) return;

  const paint = () => {
    const isDark = document.body.classList.contains('dark');
    while (btn.firstChild) btn.removeChild(btn.firstChild);
    btn.append(icon(isDark ? 'sun' : 'moon'));
    btn.setAttribute('aria-label', isDark ? 'Switch to light mode' : 'Switch to dark mode');
    btn.setAttribute('title', isDark ? 'Light mode' : 'Dark mode');
  };

  paint();
  btn.addEventListener('click', () => {
    document.body.classList.toggle('dark');
    try {
      localStorage.setItem('ucn-theme', document.body.classList.contains('dark') ? 'dark' : 'light');
    } catch { /* ignore */ }
    paint();
  });
}

export function initScrollReveal() {
  const nodes = document.querySelectorAll('.reveal');
  if (!nodes.length || !('IntersectionObserver' in window)) {
    nodes.forEach((n) => n.classList.add('visible'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          entry.target.classList.add('visible');
          io.unobserve(entry.target);
        }
      }
    },
    { threshold: 0.08 }
  );
  nodes.forEach((n) => io.observe(n));
}
