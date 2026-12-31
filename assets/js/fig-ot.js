(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  function solveSinkhornLog(C, a, b, eps, maxIter = 120) {
    const n = a.length, m = b.length;
    const f = new Array(n).fill(0);
    const g = new Array(m).fill(0);
    const logA = a.map(Math.log);
    const logB = b.map(Math.log);
    const errors = [];

    for (let k = 0; k < maxIter; k++) {
      for (let i = 0; i < n; i++) {
        let mx = -Infinity;
        for (let j = 0; j < m; j++) {
          const val = (g[j] - C[i][j]) / eps;
          if (val > mx) mx = val;
        }
        let s = 0;
        for (let j = 0; j < m; j++) s += Math.exp((g[j] - C[i][j]) / eps - mx);
        f[i] = eps * (logA[i] - (mx + Math.log(s)));
      }
      for (let j = 0; j < m; j++) {
        let mx = -Infinity;
        for (let i = 0; i < n; i++) {
          const val = (f[i] - C[i][j]) / eps;
          if (val > mx) mx = val;
        }
        let s = 0;
        for (let i = 0; i < n; i++) s += Math.exp((f[i] - C[i][j]) / eps - mx);
        g[j] = eps * (logB[j] - (mx + Math.log(s)));
      }
      let errRow = 0;
      for (let i = 0; i < n; i++) {
        let rowSum = 0;
        for (let j = 0; j < m; j++) rowSum += Math.exp((f[i] + g[j] - C[i][j]) / eps);
        errRow += Math.abs(rowSum - a[i]);
      }
      errors.push(Math.max(1e-16, errRow));
    }

    const P = Array.from({ length: n }, (_, i) =>
      Array.from({ length: m }, (_, j) => Math.exp((f[i] + g[j] - C[i][j]) / eps))
    );
    let cost = 0, entropy = 0, active = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const p = P[i][j];
        cost += C[i][j] * p;
        if (p > 1e-15) entropy -= p * Math.log(p);
        if (p > 1e-3) active++;
      }
    }
    return { P, f, g, cost, entropy, active, marginalError: errors[errors.length - 1], errors };
  }

  function mount(container, data) {
    const fr = container.dataset.language === "fr";
    const t = (en, french) => (fr ? french : en);
    const playBtn = container.querySelector("[data-ot-play]");
    const regInput = container.querySelector("[data-ot-reg]");
    const regVal = container.querySelector("[data-ot-reg-val]");
    const timeInput = container.querySelector("[data-ot-time]");
    const timeVal = container.querySelector("[data-ot-time-val]");
    const coupling = container.querySelector("[data-ot-kind]");
    const hint = container.querySelector("[data-ot-hint]");
    const fixed = n => n.toFixed(2).replace(".", fr ? "," : ".");
    const showLpInput = container.querySelector("[data-ot-show-lp]");
    const planSvg = container.querySelector("[data-ot-plan-svg]");
    const matrixSvg = container.querySelector("[data-ot-matrix-svg]");
    const convSvg = container.querySelector("[data-ot-conv-svg]");
    const planReadout = container.querySelector("[data-ot-plan-readout]");
    const convReadout = container.querySelector("[data-ot-conv-readout]");
    const tableBody = container.querySelector("[data-ot-plan-table]");

    const { x, y, a, b, C, P_exact, w2_squared_exact, n, m } = data;
    let exactEntropy = 0, exactActive = 0;
    // Extract optimal Birkhoff permutation sigma*(i) so P* aligns along the heatmap main diagonal
    const permCols = Array.from({ length: n }, (_, i) => {
      let bestJ = i, bestVal = -1;
      for (let j = 0; j < m; j++) {
        const p = P_exact[i][j];
        if (p > bestVal) { bestVal = p; bestJ = j; }
        if (p > 1e-15) exactEntropy -= p * Math.log(p);
        if (p > 1e-3) exactActive++;
      }
      return bestJ;
    });

    const refLow = solveSinkhornLog(C, a, b, 0.06, 120);
    const refHigh = solveSinkhornLog(C, a, b, 1.20, 120);
    let cachedEps = null, currentSol = null;
    const particles = [];

    function moveParticles(tau) {
      for (const {node, trail, x0, y0, dx, dy} of particles) {
        node.setAttribute("cx", x0 + tau * dx);
        node.setAttribute("cy", y0 + tau * dy);
        trail.setAttribute("x2",x0 + tau*dx);
        trail.setAttribute("y2",y0 + tau*dy);
        node.setAttribute("visibility", tau > 0 && tau < 1 ? "visible" : "hidden");
      }

    }

    const allX = [...x.map((p) => p[0]), ...y.map((p) => p[0])];
    const allY = [...x.map((p) => p[1]), ...y.map((p) => p[1])];
    const xMin = Math.min(...allX) - 0.5, xMax = Math.max(...allX) + 0.5;
    const yMin = Math.min(...allY) - 0.5, yMax = Math.max(...allY) + 0.5;

    let playing = false, rafId = 0, phase = Math.acos(1 - 2 * Number(timeInput.value));
    let lastTs = 0;

    function renderSpatialAndMatrix() {
      const eps = Number(regInput.value);
      const tau = Number(timeInput.value);
      regVal.textContent = fixed(eps);
      timeVal.textContent = fixed(tau);

      const epsChanged = eps !== cachedEps;
      if (!epsChanged) return moveParticles(tau);
      particles.length = 0;
      currentSol = solveSinkhornLog(C, a, b, eps, 120);
      cachedEps = eps;

      // ── Panel (a): 2D Spatial Coupling & McCann Particles ──
      const W = 520, H = 400;
      planSvg.replaceChildren();
      planSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const pad = { l: 44, r: 20, t: 28, b: 38 };
      const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
      const sx = (v) => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
      const sy = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

      planSvg.append(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));
      [-2, -1, 0, 1, 2, 3, 4].forEach((v) => {
        if (v >= xMin && v <= xMax) {
          planSvg.append(
            el("line", { x1: sx(v), x2: sx(v), y1: pad.t, y2: pad.t + ph, class: "grid-rule" }),
            el("text", { x: sx(v), y: pad.t + ph + 17, class: "tick-label", "text-anchor": "middle" }, String(v))
          );
        }
        if (v >= yMin && v <= yMax) {
          planSvg.append(
            el("line", { x1: pad.l, x2: pad.l + pw, y1: sy(v), y2: sy(v), class: "grid-rule" }),
            el("text", { x: pad.l - 7, y: sy(v) + 4, class: "tick-label", "text-anchor": "end" }, String(v))
          );
        }
      });

      const exact = coupling.value === "exact";
      const plan = exact ? P_exact : currentSol.P;
      hint.textContent = exact ? t("10 pairs","10 couples") + " · W₂² ≈ " + w2_squared_exact.toFixed(4).replace(".",fr ? "," : ".")
        : "ε = " + fixed(eps) + t(" · adjust in Matrix"," · réglable dans Matrice");
      // Draw the full routes in fine ink and the distance covered in a stronger stroke.
      const maxP = 0.1;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const pij = plan[i][j];
          if (pij < 0.0018) continue;
          const ratio = Math.min(1, pij / maxP);
          planSvg.append(el("line", {
            x1: sx(x[i][0]).toFixed(2), y1: sy(x[i][1]).toFixed(2),
            x2: sx(y[j][0]).toFixed(2), y2: sy(y[j][1]).toFixed(2),
            stroke: "var(--line-strong)", "stroke-width": 1 + ratio,
            "stroke-opacity": .35 + .5 * ratio, "stroke-dasharray": "4 4"
          }));
        }
      }

      const trails = el("g");
      planSvg.append(trails);
      x.forEach((pt) => {
        planSvg.append(el("circle", {
          cx: sx(pt[0]).toFixed(2), cy: sy(pt[1]).toFixed(2), r: "4.8",
          fill: "var(--plot-bg)", stroke: "var(--accent-2)", "stroke-width": "2.2"
        }));
      });
      y.forEach((pt) => {
        planSvg.append(el("circle", {
          cx: sx(pt[0]).toFixed(2), cy: sy(pt[1]).toFixed(2), r: "4.8",
          fill: "var(--accent)", stroke: "var(--plot-bg)", "stroke-width": "1.2"
        }));
      });

      // Only the particle positions change during playback.
      plan.forEach((row, i) => row.forEach((mass, j) => {
        if (mass < 0.004) return;
        const x0 = sx(x[i][0]), y0 = sy(x[i][1]);
        const node = el("circle", {
          r: 1.8 + Math.sqrt(mass / 0.1) * 4.4,
          fill: "var(--accent-3)", "fill-opacity": 0.45 + 0.5 * Math.min(1, mass / 0.1),
          stroke: "var(--plot-bg)", "stroke-width": 0.8
        });
        const trail = el("line", { x1:x0, y1:y0, stroke:"var(--accent-2)",
          "stroke-width": .85 + 2.3*Math.sqrt(mass/.1), "stroke-opacity": .7 });
        trails.append(trail);
        particles.push({node, trail, x0, y0, dx: sx(y[j][0])-x0, dy: sy(y[j][1])-y0});
        planSvg.append(node);
      }));

      // Top bar legend
      planSvg.append(
        el("circle", { cx: pad.l + 8, cy: 14, r: "3.8", fill: "var(--plot-bg)", stroke: "var(--accent-2)", "stroke-width": "2" }),
        el("text", { x: pad.l + 17, y: 18, class: "tick-label" }, t("Start","Départ")),
        el("circle", { cx: pad.l + 80, cy: 14, r: "3.8", fill: "var(--accent)" }),
        el("text", { x: pad.l + 89, y: 18, class: "tick-label" }, t("End","Arrivée")),
        el("circle", { cx: pad.l + 152, cy: 14, r: "3.8", fill: "var(--accent-3)" }),
        el("text", { x: pad.l + 161, y: 18, class: "tick-label" }, t("In transit","En mouvement"))
      );


      moveParticles(tau);
      renderMatrix(eps);
      renderContraction(eps);
    }

    function renderMatrix(eps) {
      const MW = 430, MH = 400;
      matrixSvg.replaceChildren();
      matrixSvg.setAttribute("viewBox", `0 0 ${MW} ${MH}`);
      const side = 276;
      const ox = 64, oy = 32;
      const cell = side / n;

      const isLight = document.documentElement.dataset.theme === "light";
      const baseRgb = isLight ? [236, 226, 203] : [45, 44, 37];
      const hotRgb = isLight ? [107, 34, 20] : [255, 215, 164];
      const midRgb = isLight ? [192, 119, 70] : [174, 87, 52];

      function colorForMass(p) {
        const u = Math.pow(Math.max(0, Math.min(1, p / 0.1)), 0.65);
        let r, g, bCol;
        if (u < 0.45) {
          const w = u / 0.45;
          r = Math.round(baseRgb[0] + w * (midRgb[0] - baseRgb[0]));
          g = Math.round(baseRgb[1] + w * (midRgb[1] - baseRgb[1]));
          bCol = Math.round(baseRgb[2] + w * (midRgb[2] - baseRgb[2]));
        } else {
          const w = (u - 0.45) / 0.55;
          r = Math.round(midRgb[0] + w * (hotRgb[0] - midRgb[0]));
          g = Math.round(midRgb[1] + w * (hotRgb[1] - midRgb[1]));
          bCol = Math.round(midRgb[2] + w * (hotRgb[2] - midRgb[2]));
        }
        return `rgb(${r},${g},${bCol})`;
      }

      matrixSvg.append(
        el("text", { x: ox + side / 2, y: 17, class: "tick-label", "text-anchor": "middle" }, t("Target index σ*(i) (ordered by P*)", "Indice cible σ*(i) (ordonné selon P*)")),
        el("text", { x: 16, y: oy + side / 2, class: "tick-label", "text-anchor": "middle", transform: `rotate(-90 16 ${oy + side / 2})` }, t("Source atom i", "Atome source i"))
      );

      for (let i = 0; i < n; i++) {
        matrixSvg.append(el("text", { x: ox - 7, y: oy + i * cell + cell * 0.65, class: "tick-label", "text-anchor": "end" }, `x${i + 1}`));
        const jPerm = permCols[i];
        matrixSvg.append(el("text", { x: ox + i * cell + cell * 0.5, y: oy + side + 16, class: "tick-label", "text-anchor": "middle" }, `y${jPerm + 1}`));
        for (let col = 0; col < m; col++) {
          const j = permCols[col];
          const pij = currentSol.P[i][j];
          matrixSvg.append(el("rect", {
            x: (ox + col * cell + 0.8).toFixed(1),
            y: (oy + i * cell + 0.8).toFixed(1),
            width: (cell - 1.6).toFixed(1),
            height: (cell - 1.6).toFixed(1),
            rx: "2",
            fill: colorForMass(pij)
          }));
          if (showLpInput.checked && i === col) {
            matrixSvg.append(el("rect", {
              x: (ox + col * cell + 1.5).toFixed(1),
              y: (oy + i * cell + 1.5).toFixed(1),
              width: (cell - 3).toFixed(1),
              height: (cell - 3).toFixed(1),
              rx: "2",
              fill: "none",
              stroke: "var(--ink)",
              "stroke-width": "1.1",
              "stroke-opacity": "0.65",
              "stroke-dasharray": "2.5 2"
            }));
          }
        }
      }

      // Color scale bar underneath
      const barY = oy + side + 36, barH = 10;
      const steps = 28;
      for (let s = 0; s < steps; s++) {
        const pVal = (s / (steps - 1)) * 0.1;
        matrixSvg.append(el("rect", {
          x: (ox + (s / steps) * side).toFixed(1),
          y: barY,
          width: (side / steps + 0.6).toFixed(1),
          height: barH,
          fill: colorForMass(pVal)
        }));
      }
      matrixSvg.append(
        el("rect", { x: ox, y: barY, width: side, height: barH, fill: "none", stroke: "var(--line-strong)", "stroke-width": "0.8" }),
        el("text", { x: ox, y: barY + 23, class: "tick-label" }, "0"),
        el("text", { x: ox + side / 2, y: barY + 23, class: "tick-label", "text-anchor": "middle" }, t("mass π_ε(i, j)", "masse π_ε(i, j)")),
        el("text", { x: ox + side, y: barY + 23, class: "tick-label", "text-anchor": "end" }, "0.10 (1/n)")
      );

      const gap = currentSol.cost - w2_squared_exact;
      const signedGap = (gap >= 0 ? "+" : "") + gap.toFixed(6);
      const diagMass = Array.from({ length: n }, (_, i) => currentSol.P[i][permCols[i]]).reduce((acc, v) => acc + v, 0);
      const share = (diagMass * 100).toFixed(1);
      planReadout.textContent = t(`${share}% of mass on the diagonal`, `${share.replace(".", ",")} % de la masse sur la diagonale`);

      tableBody.replaceChildren(
        ...[
          [t("Exact LP (linprog / POT)", "PL exact (linprog / POT)"), w2_squared_exact.toFixed(6), "0.000000", exactEntropy.toFixed(4), "< 10⁻¹⁵", `${exactActive} / 100`],
          [`Sinkhorn (ε = ${eps.toFixed(2)})`, currentSol.cost.toFixed(6), `${signedGap}`, currentSol.entropy.toFixed(4), currentSol.marginalError.toExponential(2), `${currentSol.active} / 100`]
        ].map((cells) => {
          const tr = document.createElement("tr");
          cells.forEach((c) => { const td = document.createElement("td"); td.textContent = c; tr.append(td); });
          return tr;
        })
      );
    }

    function renderContraction(eps) {
      const cW = 520, cH = 350;
      convSvg.replaceChildren();
      convSvg.setAttribute("viewBox", `0 0 ${cW} ${cH}`);
      const cm = { l: 62, r: 92, t: 22, b: 40 };
      const cpw = cW - cm.l - cm.r, cph = cH - cm.t - cm.b;
      const maxK = currentSol.errors.length;
      const cx = (k) => cm.l + ((k - 1) / (maxK - 1)) * cpw;
      const cy = (val) => {
        const lg = Math.max(-16, Math.min(0, Math.log10(Math.max(1e-16, val))));
        return cm.t + ((0 - lg) / 16) * cph;
      };

      convSvg.append(el("rect", { x: cm.l, y: cm.t, width: cpw, height: cph, fill: "none", stroke: "var(--line)" }));
      [1, 20, 40, 60, 80, 100, 120].forEach((k) => {
        convSvg.append(
          el("line", { x1: cx(k), x2: cx(k), y1: cm.t, y2: cm.t + cph, class: "grid-rule" }),
          el("text", { x: cx(k), y: cm.t + cph + 18, class: "tick-label", "text-anchor": "middle" }, String(k))
        );
      });
      [0, -4, -8, -12, -16].forEach((p) => {
        convSvg.append(
          el("line", { x1: cm.l, x2: cm.l + cpw, y1: cy(10 ** p), y2: cy(10 ** p), class: "grid-rule" }),
          el("text", { x: cm.l - 8, y: cy(10 ** p) + 4, class: "tick-label", "text-anchor": "end" }, p === -16 ? "≤10⁻¹⁶" : "10" + String(p).split("").map(c => c === "-" ? "⁻" : "⁰¹²³⁴⁵⁶⁷⁸⁹"[Number(c)]).join(""))
        );
      });
      convSvg.append(
        el("text", { x: cm.l + cpw, y: cm.t + cph + 34, class: "tick-label", "text-anchor": "end" }, t("Iteration k", "Itération k"))
      );

      const yLowEnd = cy(refLow.errors[maxK - 1]) + 4;
      const yHighEnd = cy(refHigh.errors[maxK - 1]) + 4;
      let yCurEnd = cy(currentSol.errors[maxK - 1]) + 4;
      if (Math.abs(yCurEnd - yLowEnd) < 13) yCurEnd = yLowEnd + 14;
      if (Math.abs(yCurEnd - yHighEnd) < 13) yCurEnd = yHighEnd - 14;

      const curves = [
        { sol: refLow, cls: "series", dash: "5 3", label: "ε = 0.06", ly: yLowEnd },
        { sol: refHigh, cls: "series-secondary", dash: null, label: "ε = 1.20", ly: yHighEnd },
        { sol: currentSol, cls: "series-accent", dash: null, label: `ε = ${eps.toFixed(2)}`, ly: yCurEnd }
      ];
      curves.forEach(({ sol, cls, dash, label: lbl, ly }) => {
        const d = sol.errors.map((e, i) => `${i === 0 ? "M" : "L"}${cx(i + 1).toFixed(2)},${cy(e).toFixed(2)}`).join(" ");
        const attrs = { d, class: cls };
        if (dash) attrs["stroke-dasharray"] = dash;
        convSvg.append(el("path", attrs));
        convSvg.append(el("text", { x: cm.l + cpw + 8, y: ly, class: "tick-label" }, lbl));
      });

      convReadout.textContent = t("Error after 120 iterations", "Erreur après 120 itérations") +
        " · " + currentSol.marginalError.toExponential(2);
    }

    function setPlaying(next) {
      playing = next;
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.textContent = playing ? "Ⅱ Pause" : t("▷ Play", "▷ Animer");
      if (playing) {
        phase = Math.acos(Math.max(-1, Math.min(1, 1 - 2 * Number(timeInput.value))));
        lastTs = performance.now();
        rafId = requestAnimationFrame(tick);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function tick(now) {
      if (!playing) return;
      const dt = Math.min(0.05, (now - lastTs) / 1000);
      lastTs = now;
      phase += dt * 0.65;
      const tau = 0.5 * (1 - Math.cos(phase));
      timeInput.value = tau;
      renderSpatialAndMatrix();
      rafId = requestAnimationFrame(tick);
    }

    playBtn.addEventListener("click", () => setPlaying(!playing));
    window.scrubPlot(planSvg, timeInput, x => (x-44)/456);
    coupling.addEventListener("change", () => { cachedEps = null; renderSpatialAndMatrix(); });
    regInput.addEventListener("input", () => {
      coupling.value = "regularized";
      renderSpatialAndMatrix();
    });
    timeInput.addEventListener("input", () => { if (playing) setPlaying(false); renderSpatialAndMatrix(); });
    showLpInput.addEventListener("change", () => { cachedEps = null; renderSpatialAndMatrix(); });
    window.addEventListener("md-theme-change", () => { cachedEps = null; renderSpatialAndMatrix(); });

    renderSpatialAndMatrix();
  }

  function start() {
    document.querySelectorAll("[data-ot-figure]").forEach((container) => {
      const inline = container.querySelector("[data-ot-payload]");
      if (inline && inline.textContent.trim()) {
        try {
          mount(container, JSON.parse(inline.textContent));
          return;
        } catch (_) {}
      }
      fetch(container.dataset.source)
        .then((r) => { if (!r.ok) throw new Error("Failed"); return r.json(); })
        .then((data) => mount(container, data))
        .catch(() => {
          const st = container.querySelector("[data-ot-status]");
          if (st) {
            st.hidden = false;
            st.textContent = container.dataset.language === "fr"
              ? "Données interactives indisponibles."
              : "Interactive figure data unavailable.";
          }
        });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
