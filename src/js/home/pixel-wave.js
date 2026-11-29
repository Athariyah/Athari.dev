/**
 * Пиксельная волна над обложкой первого экрана.
 *
 * Холст повторяет сетку рельефа из Figma (52 × 40 ячеек и на десктопе, и на мобильном)
 * и сначала полностью закрывает обложку чернильным цветом. Затем ячейки по диагонали
 * вспыхивают лаймом и гаснут, открывая настоящий SVG-рельеф и фотографию под собой.
 * Сам рельеф не перерисовывается — холст только закрывает и подсвечивает.
 */

const GRIDS = {
  // viewBox SVG, шаг сетки и размер ячейки — из экспортированных векторов
  desktop: { vbW: 654, vbH: 682, pitchX: 12.578, pitchY: 17.05, cellW: 11.93, cellH: 16.4 },
  mobile: { vbW: 390, vbH: 292, pitchX: 7.5, pitchY: 7.3, cellW: 6.85, cellH: 6.65 },
};

const INK = '#091306';
const ACID = '#7EF221';
const ACID_LIGHT = '#A0FA67';

// Детерминированный «шум» для ступенчатого края волны
const noise = (c, r) => {
  const s = Math.sin(c * 127.1 + r * 311.7) * 43758.5453;
  return s - Math.floor(s);
};

export function createPixelWave(art, { desktop }) {
  const grid = desktop ? GRIDS.desktop : GRIDS.mobile;
  const canvas = document.createElement('canvas');
  canvas.className = 'hero__wave';
  canvas.setAttribute('aria-hidden', 'true');
  art.append(canvas);

  const ctx = canvas.getContext('2d');
  const cols = Math.ceil(grid.vbW / grid.pitchX);
  const rows = Math.ceil(grid.vbH / grid.pitchY);

  let width = 0;
  let height = 0;
  let sx = 1;
  let sy = 1;

  const size = () => {
    const rect = art.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = rect.width;
    height = rect.height;
    canvas.width = Math.round(width * dpr);
    canvas.height = Math.round(height * dpr);
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    sx = width / grid.vbW;
    sy = height / grid.vbH;
  };

  const cover = () => {
    ctx.fillStyle = INK;
    ctx.fillRect(0, 0, width, height);
  };

  size();
  cover();

  /**
   * Запуск волны. duration — от первой вспышки до последней погасшей ячейки.
   * Возвращает Promise, который разрешается, когда холст убран.
   */
  const play = (duration = 720) =>
    new Promise((resolve) => {
      const flash = 170; // жизнь одной ячейки
      const diagonals = cols + rows - 2;
      const jitterSpan = 3; // ступенчатость края, в «диагоналях»
      const step = (duration - flash) / (diagonals + jitterSpan);
      const start = performance.now();

      // Порядок: диагональ от верхнего левого угла (рядом с заголовком) к нижнему правому
      const cells = [];
      for (let r = 0; r < rows; r++) {
        for (let c = 0; c < cols; c++) {
          const n = noise(c, r);
          cells.push({
            x: c * grid.pitchX * sx,
            y: r * grid.pitchY * sy,
            t: (c + r + n * jitterSpan) * step,
            light: n > 0.72,
          });
        }
      }
      const pw = grid.pitchX * sx + 0.6;
      const ph = grid.pitchY * sy + 0.6;
      const cw = grid.cellW * sx;
      const ch = grid.cellH * sy;

      const frame = (now) => {
        const t = now - start;
        ctx.clearRect(0, 0, width, height);
        let alive = false;
        for (const cell of cells) {
          const p = (t - cell.t) / flash;
          if (p < 0) {
            ctx.globalAlpha = 1;
            ctx.fillStyle = INK;
            ctx.fillRect(cell.x, cell.y, pw, ph);
            alive = true;
          } else if (p < 1) {
            // Вспышка в три ступени: ярко → приглушённо → прозрачно
            ctx.globalAlpha = p < 0.45 ? 1 : p < 0.75 ? 0.5 : 0.18;
            ctx.fillStyle = cell.light ? ACID_LIGHT : ACID;
            ctx.fillRect(cell.x, cell.y, cw, ch);
            alive = true;
          }
        }
        ctx.globalAlpha = 1;
        if (alive) {
          requestAnimationFrame(frame);
        } else {
          canvas.remove();
          resolve();
        }
      };
      requestAnimationFrame(frame);
    });

  const destroy = () => canvas.remove();

  return { play, destroy, resize: () => (size(), cover()) };
}
