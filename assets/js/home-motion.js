(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const reduced = window.matchMedia("(prefers-reduced-motion: reduce)");

  const el = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const gauss = (x, mu, sig) => Math.exp(-0.5 * ((x - mu) / sig) ** 2) / (sig * Math.sqrt(2 * Math.PI));

  const PRESETS = {
    bimodal: {
      rho0: (x) => gauss(x, -1.65, 0.52),
      rho1: (x) => 0.56 * gauss(x, 0.85, 0.44) + 0.44 * gauss(x, 2.25, 0.38)
    },
    shift: {
      rho0: (x) => 0.5 * gauss(x, -2.0, 0.45) + 0.5 * gauss(x, -0.75, 0.48),
      rho1: (x) => gauss(x, 1.65, 0.36)
    },
    trimodal: {
      rho0: (x) => 0.62 * gauss(x, -1.8, 0.42) + 0.38 * gauss(x, -0.3, 0.40),
      rho1: (x) => 0.30 * gauss(x, 0.35, 0.36) + 0.70 * gauss(x, 1.95, 0.50)
    }
  };

  function precomputeTransport(presetKey) {
    const cfg = PRESETS[presetKey] || PRESETS.bimodal;
    const N = 320, xMin = -3.4, xMax = 3.6;
    const dx = (xMax - xMin) / N;
    const xs = Array.from({ length: N + 1 }, (_, i) => xMin + i * dx);
    let r0 = xs.map(cfg.rho0);
    let r1 = xs.map(cfg.rho1);
    const sum0 = r0.reduce((s, v) => s + v, 0) * dx;
    const sum1 = r1.reduce((s, v) => s + v, 0) * dx;
    r0 = r0.map((v) => v / sum0);
    r1 = r1.map((v) => v / sum1);

    // Build strictly increasing empirical CDFs F0, F1 on [xMin, xMax]
    const F0 = new Float64Array(N + 1);
    const F1 = new Float64Array(N + 1);
    for (let i = 1; i <= N; i++) {
      F0[i] = F0[i - 1] + 0.5 * (r0[i - 1] + r0[i]) * dx;
      F1[i] = F1[i - 1] + 0.5 * (r1[i - 1] + r1[i]) * dx;
    }
    for (let i = 0; i <= N; i++) {
      F0[i] /= F0[N];
      F1[i] /= F1[N];
    }

    function invCDF(F, q) {
      if (q <= 0) return xs[0];
      if (q >= 1) return xs[N];
      let lo = 0, hi = N;
      while (hi - lo > 1) {
        const mid = (lo + hi) >> 1;
        if (F[mid] < q) lo = mid;
        else hi = mid;
      }
      const span = Math.max(1e-12, F[hi] - F[lo]);
      return xs[lo] + ((q - F[lo]) / span) * dx;
    }

    // Fine quantile grid Q for exact 1D Wasserstein W2 geodesic F_{mu_t}^{-1}(q) = (1-t)F0^{-1}(q) + t F1^{-1}(q)
    const M = 260;
    const qs = Array.from({ length: M }, (_, k) => (k + 0.5) / M);
    const Q0 = qs.map((q) => invCDF(F0, q));
    const Q1 = qs.map((q) => invCDF(F1, q));
    let w2Sq = 0;
    for (let k = 0; k < M; k++) w2Sq += (Q0[k] - Q1[k]) ** 2 / M;
    const w2 = Math.sqrt(w2Sq);

    const streamQs = Array.from({ length: 15 }, (_, k) => 0.06 + (k / 14) * 0.88);
    const streamPairs = streamQs.map((q) => [invCDF(F0, q), invCDF(F1, q)]);

    const maxDens = Math.max(...r0, ...r1) * 1.18;
    return { xs, dx, xMin, xMax, r0, r1, Q0, Q1, M, w2, streamPairs, maxDens };
  }

  function initOTSignature() {
    const card = document.querySelector("[data-ot-signature]");
    if (!card) return;
    const fr = card.dataset.lang === "fr";
    const svg = card.querySelector("[data-ot-svg]");
    const playBtn = card.querySelector("[data-ot-play]");
    const tInput = card.querySelector("[data-ot-t]");
    const tOut = card.querySelector("[data-ot-t-val]");
    const presetSel = card.querySelector("[data-ot-preset]");
    const readout = card.querySelector("[data-ot-readout]");
    if (!svg || !tInput) return;

    let state = precomputeTransport(presetSel ? presetSel.value : "bimodal");
    let playing = !reduced.matches;
    let phase = Math.acos(1 - 2 * Number(tInput.value)) || 1.4;
    let lastTime = performance.now();
    let rafId = 0;

    // Build reusable SVG DOM layers once for smooth 60fps updates without GC churn!
    const W = 500, H = 262;
    const padL = 24, padR = 24;
    const yTop = 18, yAxis = 166;
    const yStreamTop = 188, yStreamBot = 246;
    const plotW = W - padL - padR;
    const plotH = yAxis - yTop;

    svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
    svg.replaceChildren();

    const defs = el("defs");
    const grad = el("linearGradient", { id: "ot-w2-fill", x1: "0", y1: "0", x2: "0", y2: "1" });
    grad.append(
      el("stop", { offset: "0%", "stop-color": "var(--accent)", "stop-opacity": "0.34" }),
      el("stop", { offset: "100%", "stop-color": "var(--accent)", "stop-opacity": "0.03" })
    );
    defs.append(grad);
    svg.append(defs);

    // Subtle horizontal grid lines
    const gridGroup = el("g");
    [0.33, 0.66, 1.0].forEach((frac) => {
      const yy = (yAxis - frac * plotH).toFixed(1);
      gridGroup.append(el("line", { x1: padL, y1: yy, x2: W - padR, y2: yy, class: "grid-rule" }));
    });
    svg.append(gridGroup);

    const pathMu0 = el("path", { fill: "none", stroke: "var(--muted)", "stroke-width": "1.15", "stroke-opacity": "0.42" });
    const pathMu1 = el("path", { fill: "none", stroke: "var(--muted)", "stroke-width": "1.15", "stroke-opacity": "0.42" });
    const pathL2 = el("path", { fill: "none", stroke: "var(--accent-2)", "stroke-width": "1.9", "stroke-dasharray": "5 4" });
    const areaW2 = el("path", { fill: "url(#ot-w2-fill)" });
    const pathW2 = el("path", { fill: "none", stroke: "var(--accent)", "stroke-width": "2.5", "stroke-linecap": "round" });
    const axisLine = el("line", { x1: padL, y1: yAxis, x2: W - padR, y2: yAxis, class: "axis" });

    const lblMu0 = el("text", { class: "tick-label" }, "μ₀");
    const lblMu1 = el("text", { class: "tick-label" }, "μ₁");

    // Streamlines section (Monge optimal rays x -> T*(x))
    const streamTopAxis = el("line", { x1: padL, y1: yStreamTop, x2: W - padR, y2: yStreamTop, class: "grid-rule" });
    const streamBotAxis = el("line", { x1: padL, y1: yStreamBot, x2: W - padR, y2: yStreamBot, class: "grid-rule" });
    const streamSlice = el("line", { x1: padL, x2: W - padR, stroke: "var(--accent)", "stroke-width": "1", "stroke-opacity": "0.35", "stroke-dasharray": "3 3" });
    const streamLinesGroup = el("g");
    const streamDotsGroup = el("g");
    const streamCaption = el("text", { x: padL + 2, y: yStreamTop - 5, class: "tick-label" },
      fr ? "Rayons optimaux de Monge x ↦ (1−t)x + t T*(x)" : "Optimal Monge rays x ↦ (1−t)x + t T*(x)"
    );

    svg.append(
      pathMu0, pathMu1, pathL2, areaW2, pathW2, axisLine,
      lblMu0, lblMu1,
      streamTopAxis, streamBotAxis, streamCaption, streamLinesGroup, streamSlice, streamDotsGroup
    );

    const sx = (x) => padL + ((x - state.xMin) / (state.xMax - state.xMin)) * plotW;
    const sy = (d) => yAxis - Math.min(1.12, d / state.maxDens) * plotH;

    function curveD(xs, ys) {
      let s = "";
      for (let i = 0; i < xs.length; i += 2) {
        s += `${i === 0 ? "M" : "L"}${sx(xs[i]).toFixed(1)},${sy(ys[i]).toFixed(1)}`;
      }
      const last = xs.length - 1;
      s += `L${sx(xs[last]).toFixed(1)},${sy(ys[last]).toFixed(1)}`;
      return s;
    }

    let streamDots = [];
    function rebuildPresetStatic() {
      pathMu0.setAttribute("d", curveD(state.xs, state.r0));
      pathMu1.setAttribute("d", curveD(state.xs, state.r1));

      let i0 = 0, i1 = 0;
      for (let i = 1; i < state.xs.length; i++) {
        if (state.r0[i] > state.r0[i0]) i0 = i;
        if (state.r1[i] > state.r1[i1]) i1 = i;
      }
      lblMu0.setAttribute("x", sx(state.xs[i0]).toFixed(1));
      lblMu0.setAttribute("y", Math.max(14, sy(state.r0[i0]) - 6).toFixed(1));
      lblMu0.setAttribute("text-anchor", "middle");
      lblMu1.setAttribute("x", sx(state.xs[i1]).toFixed(1));
      lblMu1.setAttribute("y", Math.max(14, sy(state.r1[i1]) - 6).toFixed(1));
      lblMu1.setAttribute("text-anchor", "middle");

      streamLinesGroup.replaceChildren();
      streamDotsGroup.replaceChildren();
      streamDots = [];
      for (const [x0, x1] of state.streamPairs) {
        const px0 = sx(x0), px1 = sx(x1);
        const midY = 0.5 * (yStreamTop + yStreamBot);
        streamLinesGroup.append(el("path", {
          d: `M${px0.toFixed(1)},${yStreamTop} C${px0.toFixed(1)},${midY} ${px1.toFixed(1)},${midY} ${px1.toFixed(1)},${yStreamBot}`,
          fill: "none",
          stroke: "var(--muted)",
          "stroke-width": "1.05",
          "stroke-opacity": "0.35"
        }));
        const dot = el("circle", { r: "2.5", fill: "var(--accent)" });
        streamDotsGroup.append(dot);
        streamDots.push(dot);
      }
    }

    // Kernel density reconstruction of exact pushforward mu_t from its M quantiles Q_t[k] = (1-t)Q0[k] + t Q1[k]
    function renderFrame(t) {
      tOut.textContent = t.toFixed(2);
      const { xs, r0, r1, Q0, Q1, M, w2, streamPairs } = state;

      // Exact endpoint snap + smooth Gaussian kernel estimation on quantiles in between
      let rt;
      if (t <= 0.002) {
        rt = r0;
      } else if (t >= 0.998) {
        rt = r1;
      } else {
        const bw = 0.17;
        const invBw = 1 / bw;
        const normFactor = 1 / (M * bw * Math.sqrt(2 * Math.PI));
        const Qt = new Float64Array(M);
        for (let k = 0; k < M; k++) Qt[k] = (1 - t) * Q0[k] + t * Q1[k];
        rt = new Array(xs.length);
        for (let i = 0; i < xs.length; i += 2) {
          const xv = xs[i];
          let acc = 0;
          for (let k = 0; k < M; k++) {
            const z = (xv - Qt[k]) * invBw;
            if (Math.abs(z) < 3.6) acc += Math.exp(-0.5 * z * z);
          }
          rt[i] = acc * normFactor;
        }
        for (let i = 1; i < xs.length; i += 2) {
          rt[i] = 0.5 * (rt[i - 1] + (rt[i + 1] ?? rt[i - 1]));
        }
      }

      const l2 = xs.map((_, i) => (1 - t) * r0[i] + t * r1[i]);
      const dW2 = curveD(xs, rt);
      pathW2.setAttribute("d", dW2);
      areaW2.setAttribute("d", `${dW2}L${(W - padR).toFixed(1)},${yAxis}L${padL},${yAxis}Z`);
      pathL2.setAttribute("d", curveD(xs, l2));

      // Update streamline particles along cubic Bezier at parameter t
      const u = 1 - t;
      const midY = 0.5 * (yStreamTop + yStreamBot);
      const curY = u ** 3 * yStreamTop + 3 * u ** 2 * t * midY + 3 * u * t ** 2 * midY + t ** 3 * yStreamBot;
      streamSlice.setAttribute("y1", curY.toFixed(1));
      streamSlice.setAttribute("y2", curY.toFixed(1));
      for (let k = 0; k < streamPairs.length; k++) {
        const px0 = sx(streamPairs[k][0]), px1 = sx(streamPairs[k][1]);
        const curX = u ** 3 * px0 + 3 * u ** 2 * t * px0 + 3 * u * t ** 2 * px1 + t ** 3 * px1;
        streamDots[k].setAttribute("cx", curX.toFixed(1));
        streamDots[k].setAttribute("cy", curY.toFixed(1));
      }

      if (readout && !readout.dataset.katexDone) {
        readout.textContent = fr
          ? `W₂(μ₀, μ₁) = ${w2.toFixed(2)}  ·  W₂(μ₀, μₜ) = ${(t * w2).toFixed(2)}`
          : `W₂(μ₀, μ₁) = ${w2.toFixed(2)}  ·  W₂(μ₀, μₜ) = ${(t * w2).toFixed(2)}`;
      } else if (readout) {
        readout.textContent = `W₂(μ₀, μ₁) = ${w2.toFixed(2)}  ·  W₂(μ₀, μₜ) = ${(t * w2).toFixed(2)}`;
      }
    }

    function setPlaying(next) {
      playing = next;
      if (playBtn) playBtn.textContent = playing ? "⏸" : "▶";
      if (playing && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (!playing && rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function tick(now) {
      rafId = 0;
      if (!playing || document.hidden) return;
      const dt = Math.min(0.06, (now - lastTime) / 1000);
      lastTime = now;
      phase += dt * 1.15;
      const t = 0.5 * (1 - Math.cos(phase));
      tInput.value = t.toFixed(3);
      renderFrame(t);
      rafId = requestAnimationFrame(tick);
    }

    if (playBtn) {
      playBtn.textContent = playing ? "⏸" : "▶";
      playBtn.addEventListener("click", () => setPlaying(!playing));
    }
    tInput.addEventListener("input", () => {
      if (playing) setPlaying(false);
      const t = Number(tInput.value);
      phase = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * t)));
      renderFrame(t);
    });
    if (presetSel) {
      presetSel.addEventListener("change", () => {
        state = precomputeTransport(presetSel.value);
        rebuildPresetStatic();
        renderFrame(Number(tInput.value));
      });
    }
    document.addEventListener("visibilitychange", () => {
      if (!document.hidden && playing && !rafId) {
        lastTime = performance.now();
        rafId = requestAnimationFrame(tick);
      }
    });

    readout.dataset.katexDone = "1";
    rebuildPresetStatic();
    renderFrame(Number(tInput.value));
    if (playing) rafId = requestAnimationFrame(tick);
  }

  initOTSignature();
})();
