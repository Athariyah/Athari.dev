import { reducedMotion } from '../lib/motion.js';

const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';
const SLIDE_MS = 560;
const ROLL_MS = 420;

/** Замораживаем элемент там, где его застала анимация, и снимаем её */
function freeze(el) {
  for (const anim of el.getAnimations()) {
    try {
      anim.commitStyles();
    } catch {
      /* элемент мог быть скрыт */
    }
    anim.cancel();
  }
}

/**
 * Галерея кейса: три кадра, цикл в обе стороны.
 * Индекс — единственный источник правды: изображение, подпись и счётчик
 * обновляются синхронно в одном вызове, поэтому быстрые нажатия их не рассинхронизируют.
 */
export function initGallery(root) {
  const frames = JSON.parse(root.querySelector('[data-gallery-frames]').textContent);
  const stage = root.querySelector('.gallery__stage');
  const numBox = root.querySelector('.gallery__num');
  const label = root.querySelector('.gallery__label');
  const live = root.querySelector('[data-gallery-live]');
  const buttons = root.querySelectorAll('[data-dir]');
  const total = frames.length;
  const reduce = reducedMotion();
  let index = 0;
  let liveTimer = 0;

  // Все кадры, включая скрытые при первом открытии, загружаются сразу
  frames.forEach((frame) => {
    const img = new Image();
    img.decoding = 'async';
    img.src = frame.src;
  });

  const currentSlide = () => stage.querySelector('.gallery__slide.is-current');

  // Пока кадр грузится (медленная сеть) — видна подпись «Загрузка…», при ошибке — понятное сообщение
  // вместо значка битой картинки. Индекс, подпись и счётчик при этом остаются синхронными.
  const watchLoading = (slide, img) => {
    if (img.complete && img.naturalWidth > 0) return;
    const status = document.createElement('span');
    status.className = 'gallery__status mono';
    status.setAttribute('aria-hidden', 'true');
    const setState = (state, text) => {
      slide.classList.remove('is-loading', 'is-error');
      if (state) slide.classList.add(state);
      status.textContent = text;
    };
    if (img.complete) setState('is-error', 'Скриншот не загрузился');
    else setState('is-loading', 'Загрузка…');
    slide.append(status);
    img.addEventListener('load', () => {
      setState(null, '');
      status.remove();
    });
    img.addEventListener('error', () => setState('is-error', 'Скриншот не загрузился'));
  };

  const makeSlide = (frame) => {
    const slide = document.createElement('div');
    slide.className = 'gallery__slide is-current';
    const img = document.createElement('img');
    img.className = 'gallery__img';
    img.src = frame.src;
    img.width = frame.width;
    img.height = frame.height;
    img.alt = frame.alt;
    img.draggable = false;
    slide.append(img);
    watchLoading(slide, img);
    return slide;
  };

  // Первый кадр уже в разметке — следим и за ним
  const initialSlide = stage.querySelector('.gallery__slide');
  if (initialSlide) watchLoading(initialSlide, initialSlide.querySelector('.gallery__img'));

  // --- Изображение: вперёд — новый кадр справа, назад — слева ---
  const swapImage = (dir) => {
    stage.querySelectorAll('.gallery__slide.is-leaving').forEach((s) => s.remove());
    const leaving = currentSlide();
    const entering = makeSlide(frames[index]);

    if (leaving) {
      freeze(leaving);
      leaving.classList.remove('is-current');
      leaving.classList.add('is-leaving');
      leaving.setAttribute('aria-hidden', 'true');
    }
    stage.append(entering);

    if (reduce || !leaving) {
      leaving?.remove();
      return;
    }

    leaving
      .animate([{ transform: `translateX(${-dir * 30}%)`, opacity: 0 }], {
        duration: SLIDE_MS,
        easing: EASE,
        fill: 'forwards',
      })
      .finished.then(() => leaving.remove())
      .catch(() => {});

    entering.animate([{ transform: `translateX(${dir * 100}%)` }, { transform: 'translateX(0)' }], {
      duration: SLIDE_MS,
      easing: EASE,
    });
  };

  // --- Счётчик: цифра перекатывается вертикально по направлению ---
  const rollNumber = (dir) => {
    [...numBox.children].slice(0, -1).forEach((s) => s.remove());
    const prev = numBox.lastElementChild;
    const span = document.createElement('span');
    span.textContent = String(index + 1);
    numBox.append(span);

    if (reduce || !prev) {
      prev?.remove();
      return;
    }
    freeze(prev);
    prev
      .animate([{ transform: `translateY(${-dir * 110}%)` }], { duration: ROLL_MS, easing: EASE, fill: 'forwards' })
      .finished.then(() => prev.remove())
      .catch(() => {});
    span.animate([{ transform: `translateY(${dir * 110}%)` }, { transform: 'translateY(0)' }], {
      duration: ROLL_MS,
      easing: EASE,
    });
  };

  // --- Подпись меняется вместе с кадром ---
  const updateLabel = (dir) => {
    label.textContent = frames[index].caption;
    if (reduce) return;
    label.getAnimations().forEach((a) => a.cancel());
    label.animate(
      [
        { opacity: 0, transform: `translateX(${dir * 16}px)` },
        { opacity: 1, transform: 'translateX(0)' },
      ],
      { duration: SLIDE_MS * 0.8, easing: EASE },
    );
  };

  const announce = () => {
    clearTimeout(liveTimer);
    liveTimer = setTimeout(() => {
      live.textContent = `Кадр ${index + 1} из ${total}: ${frames[index].caption}`;
    }, 260);
  };

  // Активный свайп (объявлен здесь, чтобы любое переключение могло его сбросить)
  let drag = null;

  const go = (dir) => {
    // Кнопка или стрелка во время свайпа отменяют жест: его pointerup не переключит кадр второй раз
    drag = null;
    index = (index + dir + total) % total;
    root.dataset.index = String(index);
    swapImage(dir);
    rollNumber(dir);
    updateLabel(dir);
    announce();
  };

  // --- Кнопки: мышь, касание и клавиатура (нативные <button>) ---
  buttons.forEach((btn) => {
    btn.addEventListener('click', () => {
      go(Number(btn.dataset.dir));
      btn.classList.remove('is-hit');
      void btn.offsetWidth;
      btn.classList.add('is-hit');
    });
    btn.addEventListener('animationend', () => btn.classList.remove('is-hit'));
  });

  root.addEventListener('keydown', (e) => {
    if (e.key === 'ArrowRight' || e.key === 'ArrowLeft') {
      e.preventDefault();
      go(e.key === 'ArrowRight' ? 1 : -1);
    }
  });

  // --- Свайп на сенсорных экранах; вертикальная прокрутка остаётся за браузером ---
  const springBack = (slide, fromPx) => {
    slide.style.transform = '';
    if (reduce || !fromPx) return;
    slide.animate([{ transform: `translateX(${fromPx}px)` }, { transform: 'translateX(0)' }], {
      duration: 320,
      easing: EASE,
    });
  };

  stage.addEventListener('pointerdown', (e) => {
    if (e.pointerType === 'mouse' || !e.isPrimary) return;
    drag = { id: e.pointerId, x: e.clientX, y: e.clientY, dx: 0, axis: null, slide: null };
  });

  stage.addEventListener('pointermove', (e) => {
    if (!drag || e.pointerId !== drag.id) return;
    const dx = e.clientX - drag.x;
    const dy = e.clientY - drag.y;
    if (!drag.axis) {
      if (Math.abs(dx) < 10 && Math.abs(dy) < 10) return;
      drag.axis = Math.abs(dx) > Math.abs(dy) * 1.2 ? 'x' : 'y';
      if (drag.axis === 'y') {
        drag = null;
        return;
      }
      drag.slide = currentSlide();
      if (drag.slide) freeze(drag.slide);
    }
    drag.dx = dx;
    if (drag.slide && !reduce) drag.slide.style.transform = `translateX(${(dx * 0.35).toFixed(1)}px)`;
  });

  const endDrag = (e, cancelled) => {
    if (!drag || e.pointerId !== drag.id) return;
    const { dx, axis, slide } = drag;
    drag = null;
    if (axis !== 'x' || !slide) return;
    const threshold = Math.max(48, stage.clientWidth * 0.16);
    if (!cancelled && Math.abs(dx) >= threshold) {
      go(dx < 0 ? 1 : -1);
    } else {
      springBack(slide, dx * 0.35);
    }
  };

  stage.addEventListener('pointerup', (e) => endDrag(e, false));
  stage.addEventListener('pointercancel', (e) => endDrag(e, true));

  return { go, get index() { return index; } };
}
