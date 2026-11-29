/**
 * Навигация: тонкая линия переезжает под активный раздел.
 * «Обо мне» активен и для разделов «В работе» и «Сообщества».
 */
const SECTION_TO_NAV = {
  works: 'works',
  about: 'about',
  'in-work': 'about',
  communities: 'about',
  contacts: 'contacts',
};

export function initNav() {
  const nav = document.querySelector('.nav');
  const links = [...document.querySelectorAll('[data-nav]')];
  const line = nav?.querySelector('.nav__line');
  if (!nav || !line || !links.length) return;

  const box = line.parentElement;
  let active = null;
  let hovered = null;

  const place = (key) => {
    const link = links.find((l) => l.dataset.nav === key);
    if (!link) {
      line.style.setProperty('--o', '0');
      return;
    }
    const text = link.firstElementChild || link;
    const r = text.getBoundingClientRect();
    const b = box.getBoundingClientRect();
    line.style.setProperty('--x', `${r.left - b.left}px`);
    line.style.setProperty('--w', `${r.width}`);
    line.style.setProperty('--o', '1');
  };

  const update = () => place(hovered || active);

  const setActive = (key) => {
    if (key === active) return;
    active = key;
    links.forEach((l) => {
      if (l.dataset.nav === key) l.setAttribute('aria-current', 'location');
      else l.removeAttribute('aria-current');
    });
    update();
  };

  // Какая секция пересекает линию на 40% высоты окна
  const sections = Object.keys(SECTION_TO_NAV)
    .map((id) => document.getElementById(id))
    .filter(Boolean);
  const hero = document.getElementById('hero');

  const pick = () => {
    const probe = window.innerHeight * 0.4;
    let key = null;
    if (hero && hero.getBoundingClientRect().bottom > probe) key = null;
    else {
      for (const section of sections) {
        const r = section.getBoundingClientRect();
        if (r.top <= probe && r.bottom > probe) {
          key = SECTION_TO_NAV[section.id];
          break;
        }
      }
      // в самом низу страницы контакты могут не дотянуться до линии
      const atBottom = window.innerHeight + window.scrollY >= document.documentElement.scrollHeight - 4;
      if (atBottom) key = 'contacts';
    }
    setActive(key);
  };

  let ticking = false;
  const onScroll = () => {
    if (ticking) return;
    ticking = true;
    requestAnimationFrame(() => {
      ticking = false;
      pick();
    });
  };

  // Первое положение — без анимации
  nav.classList.add('is-instant');
  pick();
  update();
  requestAnimationFrame(() => requestAnimationFrame(() => nav.classList.remove('is-instant')));

  // После изменения макета (ресайз, загрузка шрифтов) заново выбираем раздел и двигаем линию
  const relayout = () => {
    nav.classList.add('is-instant');
    pick();
    update();
    requestAnimationFrame(() => nav.classList.remove('is-instant'));
  };

  window.addEventListener('scroll', onScroll, { passive: true });
  window.addEventListener('resize', relayout);
  document.fonts?.ready.then(relayout);

  // Наведение мышью — линия «примеряется» к пункту и возвращается к активному
  links.forEach((link) => {
    link.addEventListener('pointerenter', (e) => {
      if (e.pointerType !== 'mouse') return;
      hovered = link.dataset.nav;
      update();
    });
    link.addEventListener('focus', () => {
      if (link.matches(':focus-visible')) {
        hovered = link.dataset.nav;
        update();
      }
    });
    link.addEventListener('blur', () => {
      hovered = null;
      update();
    });
  });
  box.addEventListener('pointerleave', () => {
    hovered = null;
    update();
  });
}
