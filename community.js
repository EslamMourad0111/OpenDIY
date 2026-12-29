(() => {
  const root = document.documentElement;
  const langBtn = document.getElementById('langSwitch');
  const themeBtn = document.getElementById('themeSwitch');
  const menuBtn = document.getElementById('menu');
  const nav = document.getElementById('nav');
  const get = (key, fallback) => {
    try {
      const name = key === 'opendiyLang' ? 'diyLanguage' : 'diyTheme';
      return JSON.parse(localStorage.getItem(name)) || localStorage.getItem(key) || fallback;
    } catch { return fallback; }
  };
  const set = (key, value) => {
    try {
      localStorage.setItem(key, value);
      localStorage.setItem(key === 'opendiyLang' ? 'diyLanguage' : 'diyTheme', JSON.stringify(value));
    } catch {}
  };

  const queryLang = new URLSearchParams(location.search).get('lang');
  let arabic = (queryLang ? queryLang !== 'en' : get('opendiyLang', 'ar') !== 'en');
  if (queryLang === 'ar' || queryLang === 'en') set('opendiyLang', queryLang);

  const applyLanguage = () => {
    root.lang = arabic ? 'ar' : 'en';
    root.dir = arabic ? 'rtl' : 'ltr';

    document.querySelectorAll('[data-ar][data-en]:not(title):not(meta)').forEach(el => {
      el.textContent = el.dataset[arabic ? 'ar' : 'en'];
    });

    const title = document.querySelector('title');
    if (title && title.dataset.ar) title.textContent = title.dataset[arabic ? 'ar' : 'en'];
    const desc = document.querySelector('meta[name="description"]');
    if (desc && desc.dataset.ar) desc.content = desc.dataset[arabic ? 'ar' : 'en'];

    const label = arabic ? 'Switch to English' : 'التبديل إلى العربية';
    langBtn.lang = arabic ? 'en' : 'ar';
    langBtn.title = label;
    langBtn.setAttribute('aria-label', label);
    langBtn.innerHTML = `<img src="assets/flags/${arabic ? 'us' : 'sa'}.svg" alt="" width="20" height="15">${arabic ? 'EN' : 'AR'}`;

    menuBtn.setAttribute('aria-label', arabic ? 'القائمة' : 'Menu');
    applyThemeLabel();
    const frame = document.querySelector('#waitlistForm iframe');
    if (frame) frame.title = arabic ? 'نموذج قائمة انتظار مجتمع OpenDIY' : 'OpenDIY community waitlist form';
  };

  const light = () => root.dataset.theme === 'light';

  const applyThemeLabel = () => {
    if (!themeBtn) return;
    themeBtn.setAttribute('aria-pressed', String(light()));
    themeBtn.setAttribute('aria-label', arabic ? 'تبديل المظهر' : 'Toggle color theme');
    const span = themeBtn.querySelector('span');
    if (span) span.textContent = light()
      ? (arabic ? 'المظهر الداكن' : 'Dark mode')
      : (arabic ? 'المظهر الفاتح' : 'Light mode');
  };

  const applyTheme = value => {
    if (value === 'light') root.dataset.theme = 'light';
    else delete root.dataset.theme;
    set('opendiyTheme', value);
    applyThemeLabel();
  };

  const renderForm = () => {
    const slot = document.getElementById('waitlistForm');
    const external = document.getElementById('formExternal');
    if (!slot) return;
    const url = (slot.dataset.formUrl || '').trim();
    const valid = /^https:\/\/docs\.google\.com\/forms\//i.test(url);
    if (!valid) return;
    slot.innerHTML = '';
    const frame = document.createElement('iframe');
    frame.src = url;
    frame.title = arabic ? 'نموذج قائمة انتظار مجتمع OpenDIY' : 'OpenDIY community waitlist form';
    frame.loading = 'lazy';
    frame.allowFullscreen = true;
    slot.appendChild(frame);
    if (external) {
      external.href = url.split("?")[0];
      external.hidden = false;
    }
  };

  langBtn.addEventListener('click', () => {
    arabic = !arabic;
    set('opendiyLang', arabic ? 'ar' : 'en');
    applyLanguage();
  });

  if (themeBtn) {
    themeBtn.addEventListener('click', () => applyTheme(light() ? 'dark' : 'light'));
  }

  const closeMenu = () => {
    nav.classList.remove('open');
    menuBtn.setAttribute('aria-expanded', 'false');
  };
  menuBtn.addEventListener('click', () => {
    const open = !nav.classList.contains('open');
    nav.classList.toggle('open', open);
    menuBtn.setAttribute('aria-expanded', String(open));
  });
  nav.addEventListener('click', e => {
    if (e.target.closest('a')) closeMenu();
  });
  document.addEventListener('keydown', e => {
    if (e.key === 'Escape') closeMenu();
  });

  applyTheme(get('opendiyTheme', 'dark'));
  applyLanguage();
  renderForm();
})();

