# Athari.dev

Сайт-портфолио Ислама Исмаилова: главная страница и два кейса — ScoreKeeper и Foresail.
Сверстан по утверждённому MVP в Figma, без фреймворков: HTML, CSS и немного JavaScript, сборка — Vite.

## Запуск

Нужен Node.js 20.19+ или 22.12+ (требование Vite 8).

```bash
npm install
npm run dev       # разработка: http://localhost:5173
npm run build     # продакшн-сборка в dist/
npm run preview   # проверка собранной версии: http://localhost:4173
```

## Страницы

| Адрес                   | Файл                        |
| ----------------------- | --------------------------- |
| `/`                     | `index.html`                |
| `/projects/scorekeeper` | `projects/scorekeeper.html` |
| `/projects/foresail`    | `projects/foresail.html`    |

Кейсы — отдельные HTML-файлы, поэтому прямые ссылки и обновление страницы работают без серверной маршрутизации.

## Публикация

- **Только корень домена.** Все пути абсолютные (`/img/…`, `/projects/…`), поэтому сайт должен открываться
  с корня домена: `https://athari.dev/`, а не `https://<user>.github.io/Athari.dev/`.
  Для GitHub Pages подключите свой домен.
- **Чистые адреса кейсов.** Vite, Netlify, Cloudflare Pages и GitHub Pages сами отдают `/projects/<slug>` из `<slug>.html`.
  Для Vercel это включает `vercel.json` (`cleanUrls`). Для nginx нужна строка `try_files $uri $uri.html $uri/ =404;`.
- **Превью в соцсетях.** Open Graph требует абсолютный адрес картинки. Передайте адрес сайта при сборке,
  иначе `og:image` останется относительным (сборка об этом предупредит):

  ```bash
  SITE_URL=https://athari.dev npm run build
  ```

## Структура

```
index.html                 главная
projects/*.html            кейсы
public/img/hero/           фото монитора (WebP/JPEG) и пиксельный рельеф (SVG) из Figma
public/img/projects/       скриншоты галерей в порядке показа
src/styles/base.css        палитра, шрифты, утилиты, межстраничные переходы
src/styles/home.css        главная и её анимации
src/styles/case.css        кейс и галерея
src/js/home/               вступление, пиксельная волна, параллакс, навигация, раскрытия
src/js/case/gallery.js     галерея: кнопки, клавиатура, свайп
src/fonts/                 стрелки ← → ↗ из IBM Plex Mono (OFL)
```

## Как устроено

- Размеры заданы в единицах макета: `calc(N * var(--u))`, где `N` — пиксели из Figma.
  Десктопный макет 1440 масштабируется от 900 до 1920 px, мобильный 390 — до 899 px.
- Шрифты — Roboto Condensed Black, Inter Regular и IBM Plex Mono Medium с кириллицей (пакеты `@fontsource`).
  В веб-подмножествах Plex Mono нет стрелок, поэтому они вынесены в отдельный файл на 1.8 КБ.
- Переход «обложка → галерея» сделан на межстраничных View Transitions. Там, где их нет, страница кейса просто плавно появляется.
- Если в системе включено «уменьшить движение», анимации и переходы отключаются, а весь контент виден сразу.
