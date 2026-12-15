(() => {
  const key = 'bediako-portfolio-theme';
  let theme = 'dark';
  try {
    if (localStorage.getItem(key) === 'light') theme = 'light';
  } catch { /* Default to dark when storage is unavailable. */ }
  document.documentElement.dataset.theme = theme;

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-theme-toggle]');
    if (!toggle) return;
    const setTheme = (next) => {
      theme = next;
      document.documentElement.dataset.theme = theme;
      const label = theme === 'dark' ? 'Light mode' : 'Dark mode';
      toggle.querySelector('[data-theme-label]').textContent = label;
      toggle.setAttribute('aria-label', `Switch to ${label.toLowerCase()}`);
      document.querySelector('meta[name="theme-color"]')?.setAttribute('content', theme === 'dark' ? '#0b1220' : '#f7f9fd');
    };
    setTheme(theme);
    toggle.hidden = false;
    toggle.addEventListener('click', () => {
      setTheme(theme === 'dark' ? 'light' : 'dark');
      try { localStorage.setItem(key, theme); } catch { /* Apply for this page. */ }
    });
  });
})();
