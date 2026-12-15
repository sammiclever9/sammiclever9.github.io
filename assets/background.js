const wideFormulas = [
  ['ŷ = β₀ + β₁x', .08, .09],
  ['P(A | B)', .32, .12],
  ['MAE = Σ |eᵢ| / n', .58, .07],
  ['R² = 1 − SSE/SST', .81, .13],
  ['σ²', .025, .69],
  ['0.05', .14, .88],
  ['z = (x − μ) / σ', .39, .91],
  ['E[Y | X]', .65, .88],
  ['√MSE', .87, .84],
];

const compactFormulas = [
  ['ŷ = β₀ + β₁x', .09, .028],
  ['P(A | B)', .63, .034],
  ['0.05', .16, .928],
  ['E[Y | X]', .60, .946],
  ['MAE = Σ |eᵢ| / n', .12, .971],
];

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

    const compact = width <= 860;
    const formulas = compact ? compactFormulas : wideFormulas;
    context.save();
    context.font = `500 ${compact ? 12 : 15}px "DejaVu Sans Mono", ui-monospace, monospace`;
    context.textBaseline = 'middle';
    context.fillStyle = light ? '#345b7d' : '#9cd5e3';
    for (const [index, [label, left, top]] of formulas.entries()) {
      const phase = speed * .68 + index * 1.25;
      const drift = (compact ? 9 : 24) * Math.sin(phase);
      const rightEdge = width - context.measureText(label).width - 10;
      const x = Math.max(10, Math.min(rightEdge, left * width + drift));
      const y = top * height + 7 * Math.cos(phase * .73);
      context.globalAlpha = .46 + .12 * Math.sin(phase);
      context.fillText(label, x, y);
    }
    context.restore();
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
