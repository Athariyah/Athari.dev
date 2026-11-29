import { initGallery } from './case/gallery.js';

document.querySelectorAll('[data-gallery]').forEach((el) => initGallery(el));

const plainClick = (e) => e.button === 0 && !e.metaKey && !e.ctrlKey && !e.shiftKey && !e.altKey;

/* «К работам»: главная вернёт прокрутку к карточке этого проекта */
document.querySelectorAll('[data-back]').forEach((link) => {
  link.addEventListener('click', (e) => {
    if (!plainClick(e)) return;
    try {
      sessionStorage.setItem('athari:return', JSON.stringify({ slug: link.dataset.back, t: Date.now() }));
    } catch {
      /* приватный режим */
    }
  });
});

/* Снимаем класс короткого появления, чтобы новые кадры галереи его не повторяли */
setTimeout(() => document.documentElement.classList.remove('is-entering'), 1400);
