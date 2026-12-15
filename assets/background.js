const formulaRows = [
  ['ŷ = β₀+β₁x', 'P(A | B)', 'MAE = Σ |eᵢ| / n', 'R² = 1 − SSE/SST'],
  ['E[Y | X]', 'RMSE = √MSE', 'z = (x − μ) / σ', 'y = f(x) + ε'],
  ['θ ← θ − η∇L', 'σ²', 'F₁ = 2PR / (P + R)'],
  ['σ / √n', 'x̄ ± 1.96 SE', 'Cov(X,Y)', 'E[X] = Σ x p(x)'],
  ['0.05', '∇L', '0.95', 'p̂ = k / n'],
];

function placeFormulas(context, canvas, content, width, height) {
  const columns = width <= 600 ? 2 : width <= 860 ? 3 : 4;
  const inset = Math.min(64, Math.max(15, width * .045));
  const preferredSize = Math.min(39, Math.max(22, width * .027));
  const font = (size) => `600 ${size}px "DejaVu Sans Mono", Consolas, ui-monospace, monospace`;
  const padding = getComputedStyle(content);
  const top = parseFloat(padding.paddingTop);
  const bottom = parseFloat(padding.paddingBottom);
  const canvasBounds = canvas.getBoundingClientRect();
  const reservedRight = Math.max(inset, canvasBounds.right - content.getBoundingClientRect().right + 148);
  const copyBottom = content.querySelector('.hero-copy').getBoundingClientRect().bottom;
  const panelTop = document.getElementById('evidence-panel').getBoundingClientRect().top;
  const middle = panelTop - copyBottom >= 38 ? (panelTop + copyBottom) / 2 - canvasBounds.top : null;
  const rows = [top * .27, top * .73, middle, height - bottom * .74, height - bottom * .29];

  return formulaRows.flatMap((labels, row) => {
    if (rows[row] === null) return [];
    const rightInset = row === rows.length - 1 ? reservedRight : inset;
    const cellWidth = (width - inset - rightInset) / columns;
    const drift = Math.min(26, cellWidth * .07);
    return labels.slice(0, columns).map((label, column) => {
      context.font = font(preferredSize);
      const textWidth = context.measureText(label).width;
      const size = Math.min(preferredSize, preferredSize * (cellWidth - drift * 2 - 12) / textWidth);
      return { label, x: inset + (column + .5) * cellWidth, y: rows[row], font: font(size), drift };
    });
  });
}

export function startBackground() {
  const canvas = document.getElementById('hero-motion');
  const context = canvas?.getContext('2d');
  const control = document.getElementById('motion-toggle');
  const content = document.querySelector('.hero-inner');
  if (!context || !control || !content) return;

  const key = 'bediako-portfolio-pause-background';
  const reduced = matchMedia('(prefers-reduced-motion: reduce)');
  let paused = false;
  let visible = true;
  let frame = 0;
  let width = 0;
  let height = 0;
  let formulas = [];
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

    context.save();
    context.textAlign = 'center';
    context.textBaseline = 'middle';
    for (const [index, formula] of formulas.entries()) {
      const phase = speed * .95 + index * 1.25;
      context.font = formula.font;
      context.fillStyle = light ? '#345b7d' : index % 2 ? '#b5c9ff' : '#a9e2e6';
      context.globalAlpha = .51 + .1 * Math.sin(phase);
      context.fillText(formula.label, formula.x + formula.drift * Math.sin(phase), formula.y + 6 * Math.cos(phase * .73));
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
    formulas = placeFormulas(context, canvas, content, width, height);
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
