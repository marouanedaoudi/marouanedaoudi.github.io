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
      // Update f (exact row scaling)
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
      // Update g (exact col scaling), then measure row-marginal L1 violation!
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

  function mount(container, data, idx) {
    const fr = container.dataset.language === "fr";
    const t = (en, french) => (fr ? french : en);
    const regInput = container.querySelector("[data-ot-reg]");
    const regVal = container.querySelector("[data-ot-reg-val]");
    const timeInput = container.querySelector("[data-ot-time]");
    const timeVal = container.querySelector("[data-ot-time-val]");
    const showLpInput = container.querySelector("[data-ot-show-lp]");
    const planSvg = container.querySelector("[data-ot-plan-svg]");
    const convSvg = container.querySelector("[data-ot-conv-svg]");
    const planReadout = container.querySelector("[data-ot-plan-readout]");
    const convReadout = container.querySelector("[data-ot-conv-readout]");
    const tableBody = container.querySelector("[data-ot-plan-table]");
    const status = container.querySelector("[data-ot-status]");

    const { x, y, a, b, C, P_exact, w2_squared_exact, n, m } = data;
    let exactEntropy = 0, exactActive = 0;
    for (let i = 0; i < n; i++) {
      for (let j = 0; j < m; j++) {
        const p = P_exact[i][j];
        if (p > 1e-15) exactEntropy -= p * Math.log(p);
        if (p > 1e-3) exactActive++;
      }
    }

    const refLow = solveSinkhornLog(C, a, b, 0.06, 120);
    const refHigh = solveSinkhornLog(C, a, b, 1.20, 120);
    let cachedEps = null, currentSol = null;

    const allX = [...x.map((p) => p[0]), ...y.map((p) => p[0])];
    const allY = [...x.map((p) => p[1]), ...y.map((p) => p[1])];
    const xMin = Math.min(...allX) - 0.45, xMax = Math.max(...allX) + 0.45;
    const yMin = Math.min(...allY) - 0.45, yMax = Math.max(...allY) + 0.45;

    function render() {
      const eps = Number(regInput.value);
      const tau = Number(timeInput.value);
      regVal.textContent = eps.toFixed(2);
      timeVal.textContent = tau.toFixed(2);

      if (eps !== cachedEps) {
        currentSol = solveSinkhornLog(C, a, b, eps, 120);
        cachedEps = eps;
      }

      // ── Figure 1: 2D Coupling Plan & McCann Displacement ──
      const W = Math.max(300, Math.round(planSvg.getBoundingClientRect().width || 600));
      const H = Math.max(260, Math.min(410, Math.round(W * 0.64)));
      planSvg.replaceChildren();
      planSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const pad = { l: 48, r: 24, t: 22, b: 38 };
      const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;
      const sx = (v) => pad.l + ((v - xMin) / (xMax - xMin)) * pw;
      const sy = (v) => pad.t + ((yMax - v) / (yMax - yMin)) * ph;

      planSvg.append(el("path", { d: `M${pad.l},${pad.t}V${pad.t + ph}H${pad.l + pw}`, class: "axis" }));
      [-2, 0, 2, 4].filter((v) => v >= xMin && v <= xMax).forEach((v) => {
        planSvg.append(el("text", { x: sx(v), y: pad.t + ph + 18, class: "tick-label", "text-anchor": "middle" }, String(v)));
      });
      [-2, 0, 2, 4].filter((v) => v >= yMin && v <= yMax).forEach((v) => {
        planSvg.append(el("text", { x: pad.l - 8, y: sy(v) + 4, class: "tick-label", "text-anchor": "end" }, String(v)));
      });

      // Entropic coupling rays
      const maxP = 0.1;
      for (let i = 0; i < n; i++) {
        for (let j = 0; j < m; j++) {
          const pij = currentSol.P[i][j];
          if (pij < 0.002) continue;
          const ratio = Math.min(1, pij / maxP);
          planSvg.append(el("line", {
            x1: sx(x[i][0]).toFixed(2), y1: sy(x[i][1]).toFixed(2),
            x2: sx(y[j][0]).toFixed(2), y2: sy(y[j][1]).toFixed(2),
            stroke: ratio > 0.45 ? "var(--accent)" : "var(--muted)",
            "stroke-width": (0.6 + 2.4 * ratio).toFixed(2),
            "stroke-opacity": (0.14 + 0.76 * ratio).toFixed(2)
          }));
        }
      }

      // Exact LP overlay
      if (showLpInput.checked) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < m; j++) {
            if (P_exact[i][j] > 1e-6) {
              planSvg.append(el("line", {
                x1: sx(x[i][0]).toFixed(2), y1: sy(x[i][1]).toFixed(2),
                x2: sx(y[j][0]).toFixed(2), y2: sy(y[j][1]).toFixed(2),
                stroke: "var(--ink)",
                "stroke-width": "1.2",
                "stroke-dasharray": "4 3",
                "stroke-opacity": "0.75"
              }));
            }
          }
        }
      }

      // Displaced McCann particles when tau > 0
      if (tau > 0 && tau < 1) {
        for (let i = 0; i < n; i++) {
          for (let j = 0; j < m; j++) {
            const pij = currentSol.P[i][j];
            if (pij < 0.006) continue;
            const px = (1 - tau) * x[i][0] + tau * y[j][0];
            const py = (1 - tau) * x[i][1] + tau * y[j][1];
            planSvg.append(el("circle", {
              cx: sx(px).toFixed(2), cy: sy(py).toFixed(2),
              r: (1.6 + Math.sqrt(pij / 0.1) * 2.6).toFixed(2),
              fill: "var(--secondary-signal)",
              "fill-opacity": "0.85"
            }));
          }
        }
      }

      // Source and target nodes
      x.forEach((pt) => {
        planSvg.append(el("circle", { cx: sx(pt[0]).toFixed(2), cy: sy(pt[1]).toFixed(2), r: "4.2", fill: "var(--paper)", stroke: "var(--ink)", "stroke-width": "1.8" }));
      });
      y.forEach((pt) => {
        planSvg.append(el("circle", { cx: sx(pt[0]).toFixed(2), cy: sy(pt[1]).toFixed(2), r: "4.2", fill: "var(--accent)" }));
      });

      planSvg.append(
        el("text", { x: pad.l + 10, y: pad.t + 14, class: "tick-label" }, t("○ Source μ (n = 10)", "○ Source μ (n = 10)")),
        el("text", { x: pad.l + pw - 6, y: pad.t + 14, class: "tick-label", "text-anchor": "end" }, t("● Target ν (m = 10)", "● Cible ν (m = 10)"))
      );

      const gap = Math.max(0, currentSol.cost - w2_squared_exact);
      planReadout.textContent = `${t("Exact LP", "PL exact")} W₂² = ${w2_squared_exact.toFixed(6)} · Sinkhorn(ε = ${eps.toFixed(2)}) ⟨C, π_ε⟩ = ${currentSol.cost.toFixed(6)} · Δ = +${gap.toFixed(6)} · H(π_ε) = ${currentSol.entropy.toFixed(3)} (${t("active pairs", "couples actifs")} : ${currentSol.active}/100).`;

      tableBody.replaceChildren(
        ...[
          [t("Exact LP (linprog / POT)", "PL exact (linprog / POT)"), w2_squared_exact.toFixed(8), "0.00000000", exactEntropy.toFixed(4), "< 1e−15", `${exactActive} / 100`],
          [`Sinkhorn (ε = ${eps.toFixed(2)})`, currentSol.cost.toFixed(8), `+${gap.toFixed(8)}`, currentSol.entropy.toFixed(4), currentSol.marginalError.toExponential(2), `${currentSol.active} / 100`]
        ].map((cells) => {
          const tr = document.createElement("tr");
          cells.forEach((c) => { const td = document.createElement("td"); td.textContent = c; tr.append(td); });
          return tr;
        })
      );

      // ── Figure 2: Sinkhorn Contraction Curve ──
      const cW = Math.max(300, Math.round(convSvg.getBoundingClientRect().width || 600));
      const cH = Math.max(220, Math.min(310, Math.round(cW * 0.48)));
      convSvg.replaceChildren();
      convSvg.setAttribute("viewBox", `0 0 ${cW} ${cH}`);
      const cm = { l: 56, r: 78, t: 22, b: 38 };
      const cpw = cW - cm.l - cm.r, cph = cH - cm.t - cm.b;
      const maxK = currentSol.errors.length;
      const cx = (k) => cm.l + ((k - 1) / (maxK - 1)) * cpw;
      const cy = (val) => {
        const lg = Math.max(-16, Math.min(0, Math.log10(Math.max(1e-16, val))));
        return cm.t + ((0 - lg) / 16) * cph;
      };

      convSvg.append(el("path", { d: `M${cm.l},${cm.t}V${cm.t + cph}H${cm.l + cpw}`, class: "axis" }));
      [1, 30, 60, 90, 120].forEach((k) => {
        convSvg.append(el("text", { x: cx(k), y: cm.t + cph + 18, class: "tick-label", "text-anchor": "middle" }, String(k)));
      });
      [0, -4, -8, -12, -16].forEach((p) => {
        convSvg.append(el("text", { x: cm.l - 7, y: cy(10 ** p) + 4, class: "tick-label", "text-anchor": "end" }, p === -16 ? "≤1e−16" : `1e${p}`));
      });
      convSvg.append(
        el("text", { x: cm.l, y: 14, class: "tick-label" }, "‖π_ε⁽ᵏ⁾ 1 − a‖₁"),
        el("text", { x: cm.l + cpw, y: cm.t + cph + 33, class: "tick-label", "text-anchor": "end" }, t("Sinkhorn iteration k", "itération de Sinkhorn k"))
      );

      const yLowEnd = cy(refLow.errors[maxK - 1]) + 4;
      const yHighEnd = cy(refHigh.errors[maxK - 1]) + 4;
      let yCurEnd = cy(currentSol.errors[maxK - 1]) + 4;
      if (Math.abs(yCurEnd - yLowEnd) < 13) yCurEnd = yLowEnd + 14;
      if (Math.abs(yCurEnd - yHighEnd) < 13) yCurEnd = yHighEnd - 14;
      const curves = [
        { sol: refLow, cls: "series", dash: "4 3", label: "ε=0.06", ly: yLowEnd },
        { sol: refHigh, cls: "series-secondary", dash: null, label: "ε=1.20", ly: yHighEnd },
        { sol: currentSol, cls: "series-accent", dash: null, label: `ε=${eps.toFixed(2)}`, ly: yCurEnd }
      ];
      curves.forEach(({ sol, cls, dash, label: lbl, ly }) => {
        const d = sol.errors.map((e, i) => `${i === 0 ? "M" : "L"}${cx(i + 1).toFixed(2)},${cy(e).toFixed(2)}`).join(" ");
        const attrs = { d, class: cls };
        if (dash) attrs["stroke-dasharray"] = dash;
        convSvg.append(el("path", attrs));
        convSvg.append(el("text", { x: cm.l + cpw + 8, y: ly, class: "tick-label" }, lbl));
      });

      const hit1e12 = currentSol.errors.findIndex((e) => e <= 1e-12);
      convReadout.textContent = hit1e12 >= 0
        ? t(`At ε = ${eps.toFixed(2)}, marginal L1 error falls below 10⁻¹² at iteration k = ${hit1e12 + 1}.`, `Pour ε = ${eps.toFixed(2)}, l’erreur marginale L1 passe sous 10⁻¹² dès l’itération k = ${hit1e12 + 1}.`)
        : t(`At ε = ${eps.toFixed(2)}, marginal L1 error after 120 iterations is ${currentSol.marginalError.toExponential(2)}.`, `Pour ε = ${eps.toFixed(2)}, l’erreur marginale L1 après 120 itérations vaut ${currentSol.marginalError.toExponential(2)}.`);
    }

    status.hidden = true;
    [regInput, timeInput, showLpInput].forEach((ctrl) => ctrl.addEventListener("input", render));
    render();
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(render).observe(container);
  }

  function start() {
    document.querySelectorAll("[data-ot-figure]").forEach((container, idx) => {
      const inline = container.querySelector("[data-ot-payload]");
      if (inline && inline.textContent.trim()) {
        try {
          mount(container, JSON.parse(inline.textContent), idx);
          return;
        } catch (_) {}
      }
      fetch(container.dataset.source)
        .then((r) => { if (!r.ok) throw new Error("Failed"); return r.json(); })
        .then((data) => mount(container, data, idx))
        .catch(() => {
          const st = container.querySelector("[data-ot-status]");
          if (st) st.textContent = container.dataset.language === "fr"
            ? "Données interactives indisponibles."
            : "Interactive figure data unavailable.";
        });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
