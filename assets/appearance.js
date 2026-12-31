(() => {
  const root = document.documentElement;
  const modeKey = 'bediako-portfolio-theme';
  const paletteKey = 'bediako-portfolio-palette';
  const read = (key) => { try { return localStorage.getItem(key); } catch { return null; } };
  const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* This visit only. */ } };
  const validMode = (value) => value === 'light' ? 'light' : 'dark';
  const validPalette = (value) => value === 'original' ? 'original' : 'monochrome';
  const chrome = {
    monochrome: { dark: '#111111', light: '#fafafa' },
    original: { dark: '#0b1220', light: '#f7f9fd' }
  };
  const draw = (mode, palette) => {
    root.dataset.theme = mode;
    root.dataset.palette = palette;
    document.querySelector('meta[name="theme-color"]')?.setAttribute('content', chrome[palette][mode]);
  };
  // Run before CSS so a saved choice is used on the very first paint.
  draw(validMode(read(modeKey)), validPalette(read(paletteKey)));

  document.addEventListener('DOMContentLoaded', () => {
    const toggle = document.querySelector('[data-theme-toggle]');
    const picker = document.querySelector('[data-palette-select]');
    const sync = () => {
      if (toggle) {
        const label = root.dataset.theme === 'dark' ? 'Light mode' : 'Dark mode';
        toggle.querySelector('[data-theme-label]').textContent = label;
        toggle.setAttribute('aria-label', 'Switch to ' + label.toLowerCase());
        toggle.hidden = false;
      }
      if (picker) {
        picker.value = root.dataset.palette;
        picker.closest('label').hidden = false;
      }
    };
    sync();
    toggle?.addEventListener('click', () => {
      const mode = root.dataset.theme === 'dark' ? 'light' : 'dark';
      draw(mode, root.dataset.palette);
      save(modeKey, mode);
      sync();
    });
    picker?.addEventListener('change', () => {
      const palette = validPalette(picker.value);
      draw(root.dataset.theme, palette);
      save(paletteKey, palette);
      sync();
    });
    window.addEventListener('storage', ({ key }) => {
      if (key === null || key === modeKey || key === paletteKey) {
        draw(validMode(read(modeKey)), validPalette(read(paletteKey)));
        sync();
      }
    });
  });
})();
