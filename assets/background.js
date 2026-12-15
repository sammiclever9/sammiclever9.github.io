export function startBackground() {
  const canvas = document.getElementById('hero-motion');
  const context = canvas?.getContext('2d');
  const control = document.getElementById('motion-toggle');
  if (!context || !control) return;

  const key = 'bediako-portfolio-pause-background';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let visible = true;
  let frame = 0;
  let width = 0;
  let height = 0;
  try { paused = localStorage.getItem(key) === 'yes'; } catch { /* Apply only to this visit. */ }

  const draw = (time) => {
    const light = document.documentElement.dataset.theme === 'light';
    context.clearRect(0, 0, width, height);
    const speed = time / 3300;
    for (let line = 0; line < 4; line += 1) {
      const baseline = height * (0.55 + line * .08);
      const gradient = context.createLinearGradient(0, 0, Math.max(width, 1), 0);
      gradient.addColorStop(0, 'transparent');
      gradient.addColorStop(.35, 'transparent');
      gradient.addColorStop(.72, light ? '#2d80a935' : '#74edd94a');
      gradient.addColorStop(1, light ? '#456ac636' : '#92adff42');
      context.strokeStyle = gradient;
      context.lineWidth = line % 2 ? 1.05 : 1.4;
      context.beginPath();
      for (let x = 0; x <= width + 10; x += 10) {
        const y = baseline + Math.sin(x / 95 + speed + line * .61) * (23 + line * 6)
          + Math.sin(x / 245 - speed * .62 + line) * 25;
        if (x === 0) context.moveTo(x, y);
        else context.lineTo(x, y);
      }
      context.stroke();
      const tip = width * (.68 + .20 * Math.sin(speed * .37 + line * 1.2));
      const y = baseline + Math.sin(tip / 95 + speed + line * .61) * (23 + line * 6)
        + Math.sin(tip / 245 - speed * .62 + line) * 25;
      context.fillStyle = light ? '#287e92a0' : '#adf4eaab';
      context.beginPath();
      context.arc(tip, y, 2.15, 0, Math.PI * 2);
      context.fill();
    }
  };

  const canMove = () => !paused && !reduced.matches && visible && !document.hidden;
  const tick = (time) => {
    frame = 0;
    if (!canMove()) return;
    draw(time);
    frame = requestAnimationFrame(tick);
  };
  const sync = () => {
    control.hidden = reduced.matches;
    control.querySelector('#motion-label').textContent = paused ? 'Play background' : 'Pause background';
    control.dataset.paused = String(paused);
    if (canMove()) {
      if (!frame) frame = requestAnimationFrame(tick);
    } else {
      cancelAnimationFrame(frame);
      frame = 0;
      if (visible && width) draw(0);
    }
  };
  const size = () => {
    width = canvas.clientWidth;
    height = canvas.clientHeight;
    const scale = Math.min(window.devicePixelRatio || 1, 2);
    canvas.width = Math.round(width * scale);
    canvas.height = Math.round(height * scale);
    context.setTransform(scale, 0, 0, scale, 0, 0);
    draw(0);
    sync();
  };
  control.addEventListener('click', () => {
    paused = !paused;
    try { localStorage.setItem(key, paused ? 'yes' : 'no'); } catch { /* Apply only to this visit. */ }
    sync();
  });
  reduced.addEventListener('change', sync);
  document.addEventListener('visibilitychange', sync);
  new ResizeObserver(size).observe(canvas);
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(canvas);
  new MutationObserver(() => { if (width) draw(0); }).observe(document.documentElement, { attributes: true, attributeFilter: ['data-theme'] });
  size();
}
