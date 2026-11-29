import { reducedMotion } from '../lib/motion.js';

/**
 * Одноразовые раскрытия разделов при прокрутке.
 * Каждый [data-reveal] получает .is-in один раз; дальше контент остаётся видимым.
 * Рисунок движения для разделов описан в home.css; ступенчатую маску обложек
 * строим здесь, через clip-path, — без накладных слоёв и швов между ними.
 */
const DONE_AFTER = { card: 1250, contacts: 1700 };

const MASK = { cols: 8, steps: 5, colMs: 500, staggerMs: 48 };

/** Лестница: колонки обложки поднимаются снизу вверх ступенями, с отставанием слева направо */
function stepMask(cover, delayMs) {
  const total = MASK.colMs + MASK.staggerMs * (MASK.cols - 1);
  cover.style.clipPath = 'inset(100% 0 0 0)';
  return new Promise((resolve) => {
    let start = null;
    const frame = (now) => {
      if (start === null) start = now + delayMs;
      const t = now - start;
      if (t >= 0) {
        const points = ['0% 100%'];
        for (let i = 0; i < MASK.cols; i++) {
          const p = Math.min(1, Math.max(0, (t - i * MASK.staggerMs) / MASK.colMs));
          const stepped = Math.floor(p * MASK.steps + 1e-6) / MASK.steps;
          const y = ((1 - stepped) * 100).toFixed(2);
          points.push(`${(i / MASK.cols) * 100}% ${y}%`, `${((i + 1) / MASK.cols) * 100}% ${y}%`);
        }
        points.push('100% 100%');
        cover.style.clipPath = `polygon(${points.join(', ')})`;
      }
      if (t < total) requestAnimationFrame(frame);
      else {
        cover.style.clipPath = '';
        resolve();
      }
    };
    requestAnimationFrame(frame);
  });
}

export function initReveals() {
  const items = [...document.querySelectorAll('[data-reveal]')];
  if (!items.length) return;

  const show = (el, instant = false) => {
    if (el.classList.contains('is-in')) return;
    const isCard = el.classList.contains('card');
    if (instant) {
      el.classList.add('is-in', 'is-done');
      return;
    }
    const delay = parseFloat(getComputedStyle(el).getPropertyValue('--card-delay')) || 0;
    if (isCard) stepMask(el.querySelector('.card__cover'), delay);
    el.classList.add('is-in');
    const kind = isCard ? 'card' : el.classList.contains('contacts') ? 'contacts' : null;
    if (kind) setTimeout(() => el.classList.add('is-done'), DONE_AFTER[kind] + delay);
  };

  const root = document.documentElement;
  if (reducedMotion() || !root.classList.contains('motion')) {
    items.forEach((el) => show(el, true));
    return;
  }

  // Возврат из кейса: карточки на месте сразу (их обложка — цель перехода)
  if (root.classList.contains('is-returning') || root.classList.contains('vt-from-case')) {
    document.querySelectorAll('.card[data-reveal]').forEach((el) => show(el, true));
  }

  // Всё, что уже выше экрана (например, после восстановления прокрутки), показываем без анимации
  items.forEach((el) => {
    if (el.getBoundingClientRect().bottom < 0) show(el, true);
  });

  if (!('IntersectionObserver' in window)) {
    items.forEach((el) => show(el, true));
    return;
  }

  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        io.unobserve(entry.target);
        show(entry.target);
      }
    },
    { threshold: 0.18, rootMargin: `0px 0px ${Math.round(-window.innerHeight * 0.08)}px 0px` },
  );

  items.forEach((el) => {
    if (!el.classList.contains('is-in')) io.observe(el);
  });
}
