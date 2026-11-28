import { initHeroIntro } from './home/hero.js';
import { initParallax } from './home/parallax.js';
import { initNav } from './home/nav.js';
import { initReveals } from './home/reveal.js';

/** Запоминаем, где на экране была выбранная карточка — чтобы вернуть прокрутку при возврате */
function initCards() {
  document.querySelectorAll('.card').forEach((card) => {
    const slug = card.dataset.project;
    card.querySelectorAll('a[href^="/projects/"]').forEach((link) => {
      link.addEventListener('click', (e) => {
        if (e.button !== 0 || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
        try {
          sessionStorage.setItem(
            'athari:origin',
            JSON.stringify({ slug, offset: Math.round(card.getBoundingClientRect().top) }),
          );
        } catch {
          /* приватный режим */
        }
      });
    });
  });
}

/** Короткий отклик кнопки «Смотреть работы» на нажатие (мышь, касание, клавиатура) */
function initButtonFeedback() {
  document.querySelectorAll('.btn').forEach((btn) => {
    const pulse = () => {
      btn.classList.remove('is-pressed');
      void btn.offsetWidth; // перезапуск анимации
      btn.classList.add('is-pressed');
    };
    btn.addEventListener('pointerdown', pulse);
    btn.addEventListener('keydown', (e) => {
      if (e.key === 'Enter' || e.key === ' ') pulse();
    });
    btn.addEventListener('animationend', (e) => {
      if (e.animationName === 'btn-text') btn.classList.remove('is-pressed');
    });
  });
}

initNav();
initCards();
initButtonFeedback();
initReveals();
// Раскрытия подключены — страховка в <head> больше не нужна
window.__athariReady = true;
initHeroIntro().then(initParallax);
