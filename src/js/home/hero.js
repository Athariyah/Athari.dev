import { createPixelWave } from './pixel-wave.js';
import { fontsReady, isDesktop, onceVisible, raf, wait } from '../lib/motion.js';

/**
 * Вступление первого экрана (вся композиция ≤ 900 мс):
 *   0–260 мс    подпись «Ислам Исмаилов» печатается моноширинными шагами
 *   140–700 мс  «ДИЗАЙН И» поднимается снизу внутри своей строки
 *   250–810 мс  «РАЗРАБОТКА» — следом
 *   90–830 мс   справа пиксельное поле загорается диагональной волной и открывает фото
 *   510–870 мс  плашки «Портфолио / 2026» и «Fig. 01» выезжают ступенями
 * На телефоне волна стартует, когда обложка попадает в область просмотра.
 * Ссылки и кнопка не скрываются и доступны с первой секунды.
 */
export async function initHeroIntro() {
  const root = document.documentElement;
  const art = document.querySelector('[data-art]');

  if (!root.classList.contains('intro') || !art) return;
  window.__athariIntro = true;

  const desktop = isDesktop();
  const wave = createPixelWave(art, { desktop });
  art.classList.add('art-armed');

  await fontsReady(350);
  // Отсчёт начинается с реального кадра: во фоновой вкладке вступление дождётся показа
  await raf();
  await raf();
  root.classList.add('intro-run');
  performance.mark?.('athari:intro-start');
  try {
    sessionStorage.setItem('athari:intro', '1');
  } catch {
    /* приватный режим */
  }

  const runArt = async () => {
    art.classList.add('art-run');
    await wave.play(740);
    art.classList.add('art-done');
    // плашки и фото дошагивают свои анимации, затем снимаем служебные классы
    const rest = art.getAnimations({ subtree: true }).map((a) => a.finished.catch(() => {}));
    await Promise.race([Promise.all(rest), wait(1500)]);
    art.classList.remove('art-armed', 'art-run');
    performance.mark?.('athari:intro-art-done');
  };

  const artDone = desktop
    ? wait(90).then(runArt)
    : new Promise((resolve) => {
        onceVisible(art, () => runArt().then(resolve), { threshold: 0.35, rootMargin: '0px' });
      });

  // Текстовая часть: ждём окончания CSS-анимаций подписи и строк
  await raf();
  const textAnims = [...document.querySelectorAll('.hero__name, .hero__title .line__in')]
    .flatMap((el) => el.getAnimations())
    .map((a) => a.finished.catch(() => {}));
  await Promise.race([Promise.all(textAnims), wait(2500)]);
  root.classList.remove('intro', 'intro-run');
  performance.mark?.('athari:intro-text-done');

  await artDone;
}
