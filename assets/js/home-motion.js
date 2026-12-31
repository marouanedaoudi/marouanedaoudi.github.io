(() => {
  "use strict";
  const svgNS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");
  const hover = window.matchMedia("(hover: hover) and (pointer: fine)");

  const el = (name, attrs = {}, text) => {
    const node = document.createElementNS(svgNS, name);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  // ── 1. Interactive Mathematical Signature: Log-domain Sinkhorn & McCann Displacement ──
  function initOTSignature() {
    const panel = document.querySelector("[data-ot-signature]");
    if (!panel) return;
    const fr = panel.dataset.lang === "fr";
    const svg = panel.querySelector("[data-ot-svg]");
    const tInput = panel.querySelector("[data-ot-t]");
    const epsInput = panel.querySelector("[data-ot-eps]");
    const tOut = panel.querySelector("[data-ot-t-val]");
    const epsOut = panel.querySelector("[data-ot-eps-val]");
    const readout = panel.querySelector("[data-ot-readout]");
    if (!svg || !tInput || !epsInput) return;

    // Discrete 1D measures on [0, 1] with bimodal source and shifted trimodal target
    const x = [0.11, 0.27, 0.48, 0.69, 0.87];
    const a = [0.16, 0.31, 0.17, 0.24, 0.12];
    const y = [0.22, 0.49, 0.71, 0.89];
    const b = [0.24, 0.34, 0.26, 0.16];
    const n = x.length, m = y.length;
    const C = Array.from({ length: n }, (_, i) =>
      Array.from({ length: m }, (_, j) => (x[i] - y[j]) ** 2)
    );

    // Log-domain Sinkhorn-Knopp for min_{P in Pi(a,b)} <C, P> + eps * sum P_ij (log P_ij - 1)
    function sinkhornLog(eps) {
      let f = new Array(n).fill(0);
      let g = new Array(m).fill(0);
      const logA = a.map(Math.log);
      const logB = b.map(Math.log);
      for (let iter = 0; iter < 120; iter++) {
        for (let i = 0; i < n; i++) {
          const vals = Array.from({ length: m }, (_, j) => (g[j] - C[i][j]) / eps);
          const mx = Math.max(...vals);
          const lse = mx + Math.log(vals.reduce((s, v) => s + Math.exp(v - mx), 0));
          f[i] = eps * (logA[i] - lse);
        }
        for (let j = 0; j < m; j++) {
          const vals = Array.from({ length: n }, (_, i) => (f[i] - C[i][j]) / eps);
          const mx = Math.max(...vals);
          const lse = mx + Math.log(vals.reduce((s, v) => s + Math.exp(v - mx), 0));
          g[j] = eps * (logB[j] - lse);
        }
      }
      const P = Array.from({ length: n }, (_, i) =>
        Array.from({ length: m }, (_, j) => Math.exp((f[i] + g[j] - C[i][j]) / eps))
      );
      let cost = 0, entropy = 0;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const pij = P[i][j];
          cost += C[i][j] * pij;
          if (pij > 1e-15) entropy -= pij * Math.log(pij);
        }
      }
      return { P, cost, entropy };
    }

    let cachedEps = null, cachedSol = null;

    function render() {
      const t = Number(tInput.value);
      const eps = Number(epsInput.value);
      tOut.textContent = t.toFixed(2);
      epsOut.textContent = eps.toFixed(3);

      if (eps !== cachedEps) {
        cachedSol = sinkhornLog(eps);
        cachedEps = eps;
      }
      const { P, cost, entropy } = cachedSol;

      const W = 420, left = 28, right = 392;
      const X = (u) => left + u * (right - left);
      const yTop = 52, yBot = 158, yCurveBase = 236;

      svg.replaceChildren();
      svg.append(
        el("title", { id: "ot-sig-svg-title" }, fr ? "Interpolation de déplacement de Wasserstein entre deux mesures discrètes" : "Wasserstein displacement interpolation between two discrete measures"),
        el("desc", { id: "ot-sig-svg-desc" }, fr ? "Couplage optimal régularisé et mesure interpolée mu_t." : "Regularized optimal coupling and interpolated measure mu_t.")
      );

      // Axes
      svg.append(
        el("line", { x1: left, y1: yTop, x2: right, y2: yTop, class: "axis" }),
        el("line", { x1: left, y1: yBot, x2: right, y2: yBot, class: "axis" }),
        el("line", { x1: left, y1: yCurveBase, x2: right, y2: yCurveBase, class: "axis" })
      );

      // Horizontal dashed time slice y(t) inside coupling band
      const yt = yTop + t * (yBot - yTop);
      svg.append(el("line", { x1: left, y1: yt.toFixed(1), x2: right, y2: yt.toFixed(1), class: "reference" }));

      // Coupling rays & displaced particles (1-t)x_i + t y_j
      const particles = [];
      let maxMass = 0;
      for (let i = 0; i < n; i++) for (let j = 0; j < m; j++) if (P[i][j] > maxMass) maxMass = P[i][j];

      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const mass = P[i][j];
          if (mass < 0.004) continue;
          const x0 = X(x[i]), x1 = X(y[j]);
          const xt = (1 - t) * x0 + t * x1;
          const dominant = mass >= maxMass * 0.52;
          svg.append(el("line", {
            x1: x0.toFixed(1), y1: yTop,
            x2: x1.toFixed(1), y2: yBot,
            stroke: dominant ? "var(--accent)" : "var(--muted)",
            "stroke-width": (0.7 + (mass / maxMass) * 2.4).toFixed(2),
            "stroke-opacity": (0.18 + 0.78 * (mass / maxMass)).toFixed(2)
          }));
          particles.push({ pos: (1 - t) * x[i] + t * y[j], xt, mass, dominant });
        }
      }

      // Draw displaced mass atoms on the time slice yt
      for (const p of particles) {
        svg.append(el("circle", {
          cx: p.xt.toFixed(1),
          cy: yt.toFixed(1),
          r: (1.5 + Math.sqrt(p.mass) * 6.5).toFixed(2),
          fill: p.dominant ? "var(--accent)" : "var(--ink)",
          "fill-opacity": p.dominant ? "0.9" : "0.55"
        }));
      }

      // Source atoms mu_0 (bars upwards + circles)
      for (let i = 0; i < n; i++) {
        const cx = X(x[i]), barH = a[i] * 76;
        svg.append(
          el("line", { x1: cx.toFixed(1), y1: yTop, x2: cx.toFixed(1), y2: (yTop - barH).toFixed(1), stroke: "var(--ink)", "stroke-width": "2.2" }),
          el("circle", { cx: cx.toFixed(1), cy: yTop, r: (2.6 + a[i] * 7).toFixed(1), fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": "1.6" })
        );
      }

      // Target atoms mu_1 (circles + subtle stem)
      for (let j = 0; j < m; j++) {
        const cx = X(y[j]);
        svg.append(
          el("circle", { cx: cx.toFixed(1), cy: yBot, r: (2.6 + b[j] * 7).toFixed(1), fill: "var(--accent)" })
        );
      }

      // Smooth kernel density visualization of mu_t on bottom track
      const gridN = 84, bandwidth = 0.048;
      const samples = [];
      let peak = 0;
      for (let k = 0; k <= gridN; k++) {
        const u = k / gridN;
        let dens = 0;
        for (const p of particles) {
          const z = (u - p.pos) / bandwidth;
          dens += p.mass * Math.exp(-0.5 * z * z);
        }
        if (dens > peak) peak = dens;
        samples.push({ u, dens });
      }
      const curvePts = samples.map(({ u, dens }, idx) => {
        const px = X(u).toFixed(1);
        const py = (yCurveBase - (dens / (peak || 1)) * 44).toFixed(1);
        return `${idx === 0 ? "M" : "L"}${px},${py}`;
      }).join(" ");
      const areaPts = `${curvePts} L${right},${yCurveBase} L${left},${yCurveBase} Z`;
      svg.append(
        el("path", { d: areaPts, fill: "var(--accent)", "fill-opacity": "0.12" }),
        el("path", { d: curvePts, class: "series-accent" })
      );

      // Labels
      svg.append(
        el("text", { x: left, y: 18, class: "tick-label" }, "μ₀ (t = 0)"),
        el("text", { x: right, y: 18, class: "tick-label", "text-anchor": "end" }, fr ? `couplage π_ε` : `coupling π_ε`),
        el("text", { x: left, y: yBot + 17, class: "tick-label" }, "μ₁ (t = 1)"),
        el("text", { x: right, y: yt - 5, class: "tick-label", "text-anchor": "end" }, `t = ${t.toFixed(2)}`),
        el("text", { x: left, y: yCurveBase + 16, class: "tick-label" }, fr ? "profil interpolé μₜ" : "interpolated profile μₜ")
      );

      readout.textContent = `⟨C, π_ε⟩ = ${cost.toFixed(4)} · H(π_ε) = ${entropy.toFixed(2)}`;
    }

    tInput.addEventListener("input", render);
    epsInput.addEventListener("input", render);
    render();
  }

  // ── 2. Subtle Preview Curve Highlight on Project Row Hover/Focus ──
  function initWorkRowTraces() {
    const rows = [...document.querySelectorAll(".work-row")];
    if (!rows.length || !Element.prototype.animate) return;
    const states = new Map();
    let nextMask = 0;

    function clearTrace(state) {
      if (!state.trace) return;
      const trace = state.trace;
      state.trace = null;
      for (const animation of trace.animations) animation.cancel();
      for (const element of trace.elements) element.remove();
    }

    function reveal(state) {
      const svg = state.row.querySelector(".work-preview svg");
      if (!svg || reduced.matches || document.hidden) return;
      const series = [...svg.querySelectorAll("path.series, path.series-accent")];
      const paths = series.length
        ? series
        : [...svg.querySelectorAll("path[stroke]")].filter(
            (p) => p.getAttribute("stroke") !== "none" && !p.classList.contains("reference")
          );
      if (!paths.length) return;

      const bounds = svg.viewBox.baseVal;
      const definitions = el("defs");
      const overlay = el("g", { "aria-hidden": "true", "pointer-events": "none" });
      const trace = { elements: [definitions, overlay], animations: [] };
      state.trace = trace;

      for (const [index, source] of paths.entries()) {
        let length;
        try { length = source.getTotalLength(); } catch { continue; }
        if (!Number.isFinite(length) || length <= 0) continue;
        const width = parseFloat(getComputedStyle(source).strokeWidth) || 1.5;
        const maskID = `home-trace-${++nextMask}`;
        const mask = el("mask", {
          id: maskID, maskUnits: "userSpaceOnUse",
          x: bounds.x - 8, y: bounds.y - 8,
          width: bounds.width + 16, height: bounds.height + 16
        });
        const sweep = el("path", {
          d: source.getAttribute("d"), fill: "none", stroke: "white",
          "stroke-width": (width + 1.4) * 2,
          "stroke-linecap": "round", "stroke-linejoin": "round",
          "stroke-dasharray": `${length} ${length}`, "stroke-dashoffset": length
        });
        mask.append(sweep);
        definitions.append(mask);

        const highlight = source.cloneNode(false);
        highlight.removeAttribute("id");
        highlight.removeAttribute("class");
        highlight.setAttribute("mask", `url(#${maskID})`);
        highlight.style.fill = "none";
        highlight.style.stroke = source.classList.contains("series") ? "var(--ink)" : "var(--accent)";
        highlight.style.strokeWidth = `${width + 0.65}`;
        highlight.style.strokeLinecap = "round";
        highlight.style.strokeLinejoin = "round";
        highlight.style.opacity = "0";
        overlay.append(highlight);

        const delay = index * 24;
        trace.animations.push(
          sweep.animate(
            [{ strokeDashoffset: length }, { strokeDashoffset: 0 }],
            { duration: 340, delay, fill: "both", easing: "cubic-bezier(.22,1,.36,1)" }
          ),
          highlight.animate(
            [{ opacity: 0.85 }, { opacity: 0.85, offset: 0.8 }, { opacity: 0 }],
            { duration: 420, delay, fill: "both", easing: "linear" }
          )
        );
      }

      svg.append(definitions, overlay);
      if (!trace.animations.length) { clearTrace(state); return; }
      Promise.all(trace.animations.map((a) => a.finished)).then(() => {
        if (state.trace === trace) clearTrace(state);
      }).catch(() => {});
    }

    function update(state) {
      const active = !reduced.matches && !document.hidden && (state.pointer || state.focus);
      if (active === state.active) return;
      state.active = active;
      state.row.classList.toggle("is-preview-active", active);
      if (active) reveal(state);
      else clearTrace(state);
    }

    for (const row of rows) {
      const state = { row, pointer: false, focus: false, active: false, trace: null };
      states.set(row, state);
      row.addEventListener("pointerenter", (e) => {
        if (!hover.matches || e.pointerType === "touch") return;
        state.pointer = true; update(state);
      });
      row.addEventListener("pointerleave", () => { state.pointer = false; update(state); });
      row.addEventListener("focusin", (e) => { state.focus = e.target.matches(":focus-visible"); update(state); });
      row.addEventListener("focusout", () => {
        queueMicrotask(() => {
          const focused = document.activeElement;
          state.focus = row.contains(focused) && focused.matches(":focus-visible");
          update(state);
        });
      });
    }

    function reset() {
      for (const state of states.values()) {
        state.pointer = false; state.focus = false; state.active = false;
        state.row.classList.remove("is-preview-active");
        clearTrace(state);
      }
    }
    reduced.addEventListener("change", reset);
    hover.addEventListener("change", reset);
    window.addEventListener("blur", reset);
    window.addEventListener("pagehide", reset);
    document.addEventListener("visibilitychange", () => { if (document.hidden) reset(); });
  }

  initOTSignature();
  initWorkRowTraces();
})();
