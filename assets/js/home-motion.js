(() => {
  "use strict";
  const figure = document.querySelector("[data-ot-signature]");
  if (!figure) return;
  const fr = document.documentElement.lang === "fr";
  const button = figure.querySelector("button");
  const surface = figure.querySelector("[data-surface]");
  const reduce = matchMedia("(prefers-reduced-motion: reduce)");
  const gaussian = (x, mean, sd) => Math.exp(-0.5 * ((x - mean) / sd) ** 2) / (sd * Math.sqrt(2 * Math.PI));
  const left = x => gaussian(x, -1.32, 0.62);
  const right = x => 0.57 * gaussian(x, 0.25, 0.51) + 0.43 * gaussian(x, 1.94, 0.43);
  const sample = (n, fn) => Array.from({length: n + 1}, (_, i) => fn(i / n));
  const xMin = -3.8, xMax = 3.8;


  // Invert the target CDF on a finer grid, once per pair of densities.
  function monge(source, target) {
    const grid = sample(4096, u => -6 + 12 * u);
    function cdf(density) {
      let sum = 0;
      const values = grid.map(x => sum += density(x));
      return values.map(v => v / sum);
    }
    const a = cdf(source), b = cdf(target);
    let j = 1;
    return grid.map((x, i) => {
      while (j < b.length - 1 && b[j] < a[i]) j++;
      const fraction = (a[i] - b[j - 1]) / (b[j] - b[j - 1] || 1);
      const y = grid[j - 1] + Math.max(0, fraction) * (grid[j] - grid[j - 1]);
      return [x, y, source(x), target(y)];
    }).filter(([x, y, a, b], i) => i % 6 === 0 && a > 1e-6 && b > 1e-6);
  }

  const project = (x, t, density = 0) => {
    const u = (x - xMin) / (xMax - xMin);
    return (27 + 380*u + 126*t).toFixed(2) + "," + (265 + 52*u - 145*t - 240*density).toFixed(2);
  };
  const map = monge(left, right);
  function curve(t) {
    // At matching quantiles, Q'_t = (1-t)/ρ₀ + t/ρ₁.
    const points = map.map(([x,y,r,s]) =>
      project((1-t)*x + t*y, t, 1 / ((1-t)/r + t/s)));
    return "M" + project(xMin,t) + "L" + points.join(" ") + " " + project(xMax,t);
  }

  function path(stroke, width, opacity) {
    const node = document.createElementNS("http://www.w3.org/2000/svg", "path");
    node.setAttribute("fill", "none");
    node.setAttribute("stroke", stroke);
    node.setAttribute("stroke-width", width);
    node.setAttribute("stroke-opacity", opacity);
    node.setAttribute("stroke-linejoin", "round");
    surface.append(node);
    return node;
  }

  // Draw the fixed sections once. Only the highlighted density moves.
  sample(30, u => {
    const t = 1 - u;
    const edge = t === 0 || t === 1;
    const ink = "color-mix(in srgb, var(--ridge-start), var(--ridge-end) " + t*100 + "%)";
    const line = path(ink, edge ? 2.2 : 1.12, edge ? 1 : .58);
    line.setAttribute("fill", "var(--paper)");
    line.setAttribute("fill-opacity", ".55");
    line.setAttribute("d", curve(t));
  });
  const slice = path("var(--accent-2)", 3.2, 1);
  slice.setAttribute("fill", "var(--accent-2)");
  slice.setAttribute("fill-opacity", ".1");

  let playing = !reduce.matches, visible = false, frame, last, phase = 1.38;
  function draw() {
    slice.setAttribute("d", curve((1 - Math.cos(phase))/2));
  }
  function tick(now) {
    phase += Math.min(60, now-last)*Math.PI/9600;
    last = now;
    draw();
    frame = requestAnimationFrame(tick);
  }
  function sync() {
    cancelAnimationFrame(frame);
    button.setAttribute("aria-label", playing
      ? (fr ? "Suspendre l’animation" : "Pause animation")
      : (fr ? "Animer la géodésique" : "Animate the geodesic"));
    if (playing && visible && !document.hidden) {
      last = performance.now();
      frame = requestAnimationFrame(tick);
    }
  }
  button.addEventListener("click", () => { playing = !playing; sync(); });
  reduce.addEventListener("change", () => { playing = !reduce.matches; sync(); });
  document.addEventListener("visibilitychange", sync);
  draw();
  new IntersectionObserver(([entry]) => { visible = entry.isIntersecting; sync(); }).observe(figure);
})();
