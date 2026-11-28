/** Общие помощники движения */

export const reducedMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches;

export const finePointer = () => window.matchMedia('(hover: hover) and (pointer: fine)').matches;

export const isDesktop = () => window.matchMedia('(min-width: 900px)').matches;

export const raf = () => new Promise((resolve) => requestAnimationFrame(resolve));

export const wait = (ms) => new Promise((resolve) => setTimeout(resolve, ms));

/** Ждём нужные начертания, но не дольше limit мс — вступление не должно «висеть» */
export function fontsReady(limit = 350) {
  if (!document.fonts || !document.fonts.load) return Promise.resolve();
  const loads = Promise.all([
    document.fonts.load('900 1em "Roboto Condensed"', 'ДИЗАЙН И РАЗРАБОТКА'),
    document.fonts.load('500 1em "IBM Plex Mono"', 'ИСЛАМ ИСМАИЛОВ'),
  ]).catch(() => {});
  return Promise.race([loads, wait(limit)]);
}

/** Одноразовое наблюдение за входом элемента в область просмотра */
export function onceVisible(el, callback, { threshold = 0.2, rootMargin = '0px 0px -8% 0px' } = {}) {
  if (!('IntersectionObserver' in window)) {
    callback(el);
    return () => {};
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (entry.isIntersecting) {
          io.disconnect();
          callback(el);
        }
      }
    },
    { threshold, rootMargin },
  );
  io.observe(el);
  return () => io.disconnect();
}
