import { finePointer, reducedMotion } from '../lib/motion.js';

/**
 * Лёгкий параллакс обложки для точного указателя.
 * Фото смещается до 8 px, пиксельный фон — до 4 px в обратную сторону.
 * Двигаются только слои внутри обложки, геометрия страницы не меняется.
 */
export function initParallax() {
  const art = document.querySelector('[data-art]');
  if (!art || reducedMotion() || !finePointer()) return;

  const photo = art.querySelector('[data-layer="photo"]');
  const relief = art.querySelector('[data-layer="relief"]');
  const PHOTO_MAX = 8;
  const RELIEF_MAX = 4;

  let tx = 0;
  let ty = 0;
  let tz = 0; // 0..1 — «включённость» эффекта, нужна для лёгкого масштаба фона
  let x = 0;
  let y = 0;
  let z = 0;
  let frame = 0;

  const render = () => {
    x += (tx - x) * 0.1;
    y += (ty - y) * 0.1;
    z += (tz - z) * 0.1;
    // фон чуть увеличивается, чтобы при сдвиге не открывались края
    const s = 1 + z * ((RELIEF_MAX * 2 + 2) / Math.max(art.clientWidth, 1));
    photo.style.transform = `translate3d(${(x * PHOTO_MAX).toFixed(2)}px, ${(y * PHOTO_MAX).toFixed(2)}px, 0)`;
    relief.style.transform = `translate3d(${(-x * RELIEF_MAX).toFixed(2)}px, ${(-y * RELIEF_MAX).toFixed(2)}px, 0) scale(${s.toFixed(4)})`;
    const settled = Math.abs(tx - x) < 0.001 && Math.abs(ty - y) < 0.001 && Math.abs(tz - z) < 0.001;
    frame = settled ? 0 : requestAnimationFrame(render);
    if (settled && tz === 0) {
      photo.style.transform = '';
      relief.style.transform = '';
    }
  };

  const kick = () => {
    if (!frame) frame = requestAnimationFrame(render);
  };

  art.addEventListener('pointermove', (event) => {
    if (event.pointerType !== 'mouse') return;
    const rect = art.getBoundingClientRect();
    tx = ((event.clientX - rect.left) / rect.width - 0.5) * 2;
    ty = ((event.clientY - rect.top) / rect.height - 0.5) * 2;
    tz = 1;
    kick();
  });

  art.addEventListener('pointerleave', () => {
    tx = 0;
    ty = 0;
    tz = 0;
    kick();
  });
}
