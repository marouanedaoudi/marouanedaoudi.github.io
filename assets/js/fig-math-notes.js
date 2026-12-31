(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const fr = document.body.dataset.lang === "fr";
  const t = (en, french) => (fr ? french : en);

  function S(tag, attrs = {}, text) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  // Abramowitz–Stegun 7.1.26: |err| < 7.5e-8
  function normalCdf(x) {
    if (x === 0) return 0.5;
    const z = Math.abs(x) / Math.SQRT2;
    const u = 1 / (1 + 0.3275911 * z);
    const erf = 1 - (((((1.061405429 * u - 1.453152027) * u + 1.421413741) * u - 0.284496736) * u + 0.254829592) * u) * Math.exp(-z * z);
    return 0.5 * (1 + (x < 0 ? -erf : erf));
  }

  function twoSidedNormalTail(x) {
    if (x <= 0) return 1;
    if (x < 4) return 2 * normalCdf(-x);
    let den = x;
    for (let j = 100; j >= 1; j--) den = x + j / den;
    return (2 * Math.exp((-x * x) / 2)) / (Math.sqrt(2 * Math.PI) * den);
  }

  function samples(a, b, fn, count = 180) {
    return Array.from({ length: count + 1 }, (_, i) => {
      const xv = a + ((b - a) * i) / count;
      return [xv, fn(xv)];
    });
  }

  function createPlot(host, opts) {
    const W = opts.width || 480, H = opts.height || 260;
    const l = 50, r = 20, top = 26, b = 40;
    const pw = W - l - r, ph = H - top - b;
    const svg = S("svg", { viewBox: `0 0 ${W} ${H}`, role: "img", "aria-label": opts.title });
    const sx = (v) => l + ((v - opts.x[0]) / (opts.x[1] - opts.x[0])) * pw;
    const sy = (v) => H - b - ((v - opts.y[0]) / (opts.y[1] - opts.y[0])) * ph;

    svg.append(S("rect", { x: l, y: top, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));
    (opts.xt || []).forEach((v) => {
      svg.append(
        S("line", { x1: sx(v), x2: sx(v), y1: top, y2: H - b, class: "grid-rule" }),
        S("text", { x: sx(v), y: H - b + 17, "text-anchor": "middle", class: "tick-label" }, String(v))
      );
    });
    (opts.yt || []).forEach((v) => {
      svg.append(
        S("line", { x1: l, x2: W - r, y1: sy(v), y2: sy(v), class: "grid-rule" }),
        S("text", { x: l - 7, y: sy(v) + 4, "text-anchor": "end", class: "tick-label" }, String(v))
      );
    });
    svg.append(
      S("text", { x: l, y: 16, class: "direct-label" }, opts.title),
      S("text", { x: W - r, y: H - 6, "text-anchor": "end", class: "tick-label" }, opts.xlabel || "x")
    );

    function path(pts, cls, extra = {}) {
      const d = pts.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ");
      const node = S("path", { d, class: cls, ...extra });
      svg.append(node);
      return node;
    }
    function ribbon(ptsA, ptsB, fill = "var(--accent-soft)") {
      const d =
        ptsA.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ") +
        " " +
        ptsB.slice().reverse().map((p) => `L${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ") +
        " Z";
      svg.append(S("path", { d, fill, stroke: "none" }));
    }
    function dot(pt, open, color = "var(--accent)") {
      svg.append(S("circle", {
        cx: sx(pt[0]).toFixed(2),
        cy: sy(pt[1]).toFixed(2),
        r: "4.0",
        fill: open ? "var(--plot-bg)" : color,
        stroke: color,
        "stroke-width": "1.8"
      }));
    }
    function note(xPx, yPx, txt) {
      svg.append(S("text", { x: xPx, y: yPx, class: "tick-label" }, txt));
    }

    host.append(svg);
    return { svg, sx, sy, path, ribbon, dot, note, l, top, pw, ph };
  }

  document.querySelectorAll("[data-math-figure]").forEach((figure) => {
    const kind = figure.dataset.mathFigure;
    const host = figure.querySelector("[data-math-chart]");
    const readout = figure.querySelector("[data-math-readout]");
    const playBtn = figure.querySelector("[data-math-play]");
    const stepCtrl = figure.querySelector("[data-step]");
    const stepOut = figure.querySelector("[data-step-value]");
    const massCtrl = figure.querySelector("[data-mass]");
    const massOut = figure.querySelector("[data-mass-value]");
    const epsCtrl = figure.querySelector("[data-eps]");
    const epsOut = figure.querySelector("[data-eps-value]");

    const panels = figure.querySelectorAll('button[data-panel]');
    panels.forEach(button => button.addEventListener('click', () => {
      panels.forEach(tab => tab.setAttribute('aria-pressed', tab === button));
      host.dataset.panel = button.dataset.panel;
    }));

    let playing = false, rafId = 0, lastTs = 0;

    function decimal(value, digits) {
      const fixed = value.toFixed(digits);
      return fr ? fixed.replace(".", "{,}") : fixed;
    }

    function formula(text) {
      readout.textContent = "$" + text + "$";
      window.renderSiteMath(readout);
    }

    function render() {
      host.replaceChildren();
      const n = stepCtrl ? Number(stepCtrl.value) : 0;
      if (stepOut) stepOut.textContent = String(n);

      if (kind === "gaussian") {
        const sigma = Number(figure.querySelector("[data-limit]").value);
        const sn = sigma + 1 / Math.sqrt(n);

        const p1 = createPlot(host, {
          title: t("CDFs Fₙ(x), F(x)", "Fonctions de répartition Fₙ(x), F(x)"),
          x: [-4, 4], y: [0, 1.04], xt: [-4, -2, 0, 2, 4], yt: [0, 0.5, 1]
        });
        const fnPts = samples(-4, 4, (x) => normalCdf(x / sn));
        const limPts = samples(-4, 4, (x) => (sigma === 0 ? (x < 0 ? 0 : 1) : normalCdf(x / sigma)));
        p1.ribbon(fnPts, limPts);
        if (sigma === 0) {
          p1.path([[-4, 0], [0, 0]], "series", { "stroke-dasharray": "5 3" });
          p1.path([[0, 1], [4, 1]], "series", { "stroke-dasharray": "5 3" });
          p1.dot([0, 0], true, "var(--accent-2)");
          p1.dot([0, 1], false, "var(--accent-2)");
        } else {
          p1.path(limPts, "series", { "stroke-dasharray": "5 3" });
        }
        p1.path(fnPts, "series-accent");
        p1.note(p1.l + 10, p1.top + 18, t("Solid Fₙ, dashed limit F", "Fₙ en trait plein, limite en tirets"));

        const p2 = createPlot(host, {
          title: t("Characteristic functions φₙ(t) → φ(t)", "Fonctions caractéristiques φₙ(t) → φ(t)"),
          x: [-4, 4], y: [0, 1.06], xt: [-4, -2, 0, 2, 4], yt: [0, 0.5, 1], xlabel: "t"
        });
        const phiLim = samples(-4, 4, (u) => Math.exp((-sigma * sigma * u * u) / 2));
        const phiN = samples(-4, 4, (u) => Math.exp((-sn * sn * u * u) / 2));
        p2.ribbon(phiN, phiLim, "var(--accent-2-soft)");
        p2.path(phiLim, "series", { "stroke-dasharray": "5 3" });
        p2.path(phiN, "series-accent");

        formula(String.raw`\sigma_n=\sigma+\frac{1}{\sqrt{n}} \approx ${decimal(sn, 3)}` +
          (sigma === 0 ? String.raw`\qquad F_n(0)=\tfrac12\ne F(0)=1` : ""));
      } else if (kind === "cdf") {
        const w = Number(massCtrl.value);
        massOut.textContent = w.toFixed(2);
        const f = (x) => (1 - w) * Math.min(1, Math.max(0, (x + 2) / 4)) + (x >= 0 ? w : 0);

        const p1 = createPlot(host, {
          title: "F(x) = (1 − w) F_U(x) + w 1{x ≥ 0}",
          x: [-3, 3], y: [0, 1.05], xt: [-2, -1, 0, 1, 2], yt: [0, 0.5, 1]
        });
        p1.path([[-3, 0], [-2, 0], [0, (1 - w) / 2]], "series-accent");
        p1.path([[0, (1 + w) / 2], [2, 1], [3, 1]], "series-accent");
        if (w > 0) {
          p1.path([[0, (1 - w) / 2], [0, (1 + w) / 2]], "series", { "stroke-dasharray": "4 3" });
          p1.dot([0, (1 - w) / 2], true, "var(--accent)");
        }
        p1.dot([0, f(0)], false, "var(--accent)");

        const p2 = createPlot(host, {
          title: t("Shrinking interval mass F(0) − F(−h) as h ↓ 0", "Masse F(0) − F(−h) lorsque h ↓ 0"),
          x: [0, 2], y: [0, 1.05], xt: [0, 0.5, 1, 1.5, 2], yt: [0, 0.5, 1], xlabel: "h"
        });
        const hPts = samples(0.001, 2, (h) => f(0) - f(-h));
        p2.ribbon(hPts, [[0, w], [2, w]]);
        p2.path([[0, w], [2, w]], "series", { "stroke-dasharray": "5 3" });
        p2.path(hPts, "series-accent");
        p2.dot([0, w], false, "var(--accent-2)");

        formula(String.raw`F(0)-F(0^-)=${decimal(f(0), 2)}-${decimal((1-w)/2, 2)}=${decimal(w, 2)}`);
      } else if (kind === "slutsky") {
        const eps = Number(epsCtrl.value);
        epsOut.textContent = eps.toFixed(2);
        const tailBound = twoSidedNormalTail(n * eps);

        const p1 = createPlot(host, {
          title: t("Distribution of Xₙ + Yₙ and bounds", "Loi de Xₙ + Yₙ et encadrement"),
          x: [-3.5, 3.5], y: [0, 1.05], xt: [-3, -1.5, 0, 1.5, 3], yt: [0, 0.5, 1]
        });
        const loPts = samples(-3.5, 3.5, (x) => Math.max(0, normalCdf(x - eps) - tailBound));
        const hiPts = samples(-3.5, 3.5, (x) => Math.min(1, normalCdf(x + eps) + tailBound));
        const limPts = samples(-3.5, 3.5, normalCdf);
        const sumPts = samples(-3.5, 3.5, (x) => normalCdf(x / (1 + 1 / n)));
        p1.ribbon(loPts, hiPts, "var(--accent-2-soft)");
        p1.path(limPts, "series", { "stroke-dasharray": "5 3" });
        p1.path(sumPts, "series-accent");

        const p2 = createPlot(host, {
          title: t("log₁₀ P(|Yₙ| > ε), clipped at −12", "log₁₀ P(|Yₙ| > ε), plancher à −12"),
          x: [1, 40], y: [-12, 0], xt: [1, 10, 20, 30, 40], yt: [0, -4, -8, -12], xlabel: "n"
        });
        const tailCurve = Array.from({ length: 40 }, (_, idx) => {
          const k = idx + 1;
          return [k, Math.max(-12, Math.log10(Math.max(1e-12, twoSidedNormalTail(k * eps))))];
        });
        p2.path(tailCurve, "series-accent");
        p2.dot([n, Math.max(-12, Math.log10(Math.max(1e-12, tailBound)))], false, "var(--accent)");


        const [mantissa, power] = tailBound.toExponential(2).split("e");
        formula(String.raw`\mathbb P(|Y_n|>\varepsilon)\approx ${decimal(Number(mantissa),2)}\times 10^{${Number(power)}}`);
      } else if (kind === "series") {
        let total = 0, changed = 0;
        const base = [], perturbed = [];
        for (let i = 1; i <= 60; i++) {
          total += (i % 2 ? 1 : -1) / i;
          if (i === 2) changed += 0.6;
          if (i === n) changed -= 0.2;
          base.push([i, total]);
          perturbed.push([i, total + changed]);
        }
        const p = createPlot(host, {
          width: 510, height: 235,
          title: t("Partial sums before and after the two changes", "Sommes partielles avant et après les deux modifications"),
          x: [1, 60], y: [0, 1.65], xt: [1, 15, 30, 45, 60], yt: [0, 0.5, 1.0, 1.5], xlabel: "M"
        });
        p.ribbon(base, perturbed);
        p.path([[1, Math.log(2)], [60, Math.log(2)]], "reference");
        p.path([[1, Math.log(2) + 0.4], [60, Math.log(2) + 0.4]], "reference");
        p.path(base, "series");
        p.path(perturbed, "series-accent");

        readout.textContent = t(
          "Add 0.6 to term 2 and subtract 0.2 from term " + n + ". From index " + n + " onward the sums differ by 0.4. The new limit is ln(2) + 0.4.",
          "On ajoute 0,6 au terme 2 et on retranche 0,2 au terme " + n + ". Dès le rang " + n + ", les sommes diffèrent de 0,4. La nouvelle limite est ln(2) + 0,4.");
      } else {
        const q = Number(figure.querySelector("[data-power]").value);
        const probUnion = (m) => 1 - (q === 1 ? (n - 1) / m : ((n - 1) * (m + 1)) / (n * m));
        const unionBound = (m) => {
          let s = 0;
          for (let k = n; k <= m; k++) s += q === 1 ? 1 / k : 1 / (k * k);
          return Math.min(1, s);
        };
        const p = createPlot(host, {
          width: 510, height: 235,
          title: t("Independent events · probability and upper bound", "Événements indépendants · probabilité et majorant"),
          x: [n, 160], y: [0, 1.15], xt: [n, 50, 100, 160], yt: [0, 0.5, 1.0], xlabel: "M"
        });
        const exactPts = Array.from({length: 161 - n}, (_, i) => [n+i, probUnion(n+i)]);
        const boundPts = Array.from({ length: 160 - n + 1 }, (_, idx) => [n + idx, unionBound(n + idx)]);
        p.ribbon(exactPts, boundPts, "var(--accent-2-soft)");
        p.path(boundPts, "series", { "stroke-dasharray": "5 3" });
        p.path(exactPts, "series-accent");
        const asymp = q === 1 ? 1 : 1 / n;
        p.path([[n, asymp], [160, asymp]], "reference");

        const expression = q === 2
          ? "1-\\frac{(N-1)(M+1)}{NM} \\to \\frac{1}{N}"
          : "1-\\frac{N-1}{M} \\to 1";
        readout.textContent = "$N=" + n + "$ · $\\mathbb P(\\bigcup_{k=N}^M A_k)=" + expression + "$";
        window.renderSiteMath(readout);

      }
    }

    function setPlaying(nextState) {
      playing = nextState;
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.textContent = playing ? "❚❚ Pause" : t("▶ Animate", "▶ Animer");
      if (playing) {
        lastTs = performance.now();
        rafId = requestAnimationFrame(stepAnim);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    let direction = 1;
    function stepAnim(now) {
      if (!playing) return;
      const target = stepCtrl || massCtrl;
      const duration = kind === "gaussian" ? 6200 : 5200;
      const delay = duration * Number(target.step || 1) / (Number(target.max) - Number(target.min));
      if (now - lastTs >= delay) {
        lastTs = now;
        const step = Number(target.step || 1);
        const min = Number(target.min), max = Number(target.max);
        const current = Number(target.value);
        if (current >= max) direction = -1;
        if (current <= min) direction = 1;
        const nextVal = current + direction * step;
        target.value = String(Number(nextVal.toFixed(2)));
        render();
      }
      rafId = requestAnimationFrame(stepAnim);
    }

    playBtn.addEventListener("click", () => setPlaying(!playing));
    figure.querySelectorAll("input,select").forEach((ctrl) => {
      ctrl.addEventListener("input", () => { if (playing) setPlaying(false); render(); });
      ctrl.addEventListener("change", render);
    });
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting && playing) setPlaying(false);
    }).observe(figure);
    render();
  });
})();
