(function (global) {
  "use strict";
  const norm = (v) => Math.sqrt(v.reduce((sum, value) => sum + value * value, 0));
  const dot = (a, b) => a.reduce((sum, value, index) => sum + value * b[index], 0);

  function projectL1(v, radius) {
    if (!Number.isFinite(radius) || radius < 0 || !v.every(Number.isFinite)) {
      throw new RangeError("Finite vector and nonnegative radius required.");
    }
    if (radius === 0) return v.map(() => 0);
    const magnitudes = v.map(Math.abs);
    if (magnitudes.reduce((sum, value) => sum + value, 0) <= radius) return v.slice();
    const sorted = magnitudes.slice().sort((a, b) => b - a);
    let cumulative = 0, threshold = 0;
    sorted.forEach((value, index) => {
      cumulative += value;
      const candidate = (cumulative - radius) / (index + 1);
      if (value > candidate) threshold = candidate;
    });
    return v.map((value, index) => Math.sign(value) * Math.max(magnitudes[index] - threshold, 0));
  }

  function loss(X, y, beta) {
    return 0.5 * X.reduce((sum, row, index) => sum + (dot(row, beta) - y[index]) ** 2, 0);
  }

  // Exact analytical KKT solution for f(b1,b2) = 0.5*(b1-2)^2 + 4.5*(b2-1)^2 s.t. |b1|+|b2| <= tau
  function exactKkt2D(tau) {
    if (tau <= 0) return [0, 0];
    if (tau >= 3) return [2, 1];
    if (tau <= 7 / 9) return [0, tau];
    return [(9 * tau - 7) / 10, (7 + tau) / 10];
  }

  function solveTrace({ X, y, radius, method = "pgd", maxIter = 160, tol = 0, L = 9 }) {
    if (!Number.isFinite(L) || L <= 0 || !["pgd", "fista"].includes(method)) {
      throw new RangeError("Positive L and a supported method required.");
    }
    let beta = X[0].map(() => 0), z = beta.slice(), theta = 1;
    const trace = [{
      iteration: 0, beta: beta.slice(), z: z.slice(), trial: null,
      evaluationPoint: null, theta, loss: loss(X, y, beta), nonzeros: 0, relChange: null
    }];
    for (let k = 0; k < maxIter; k += 1) {
      const evaluationPoint = (method === "fista" ? z : beta).slice();
      const residual = X.map((row, index) => dot(row, evaluationPoint) - y[index]);
      const gradient = beta.map((_, j) => X.reduce((sum, row, i) => sum + row[j] * residual[i], 0));
      const trial = evaluationPoint.map((value, j) => value - gradient[j] / L);
      const next = projectL1(trial, radius);
      const relChange = norm(next.map((value, j) => value - beta[j])) / (norm(beta) + 1e-10);
      if (method === "fista") {
        const nextTheta = 0.5 * (1 + Math.sqrt(1 + 4 * theta ** 2));
        z = next.map((value, j) => value + ((theta - 1) / nextTheta) * (value - beta[j]));
        theta = nextTheta;
      } else {
        z = next.slice();
      }
      beta = next;
      trace.push({
        iteration: k + 1, beta: beta.slice(), z: z.slice(), trial,
        evaluationPoint, theta, loss: loss(X, y, beta),
        nonzeros: beta.filter((value) => Math.abs(value) > 1e-8).length, relChange
      });
      if (relChange < tol) break;
    }
    return trace;
  }

  const api = { projectL1, loss, solveTrace, exactKkt2D };
  if (typeof module !== "undefined" && module.exports) module.exports = api;
  global.PGDResearch = api;
  if (typeof document === "undefined") return;

  const NS = "http://www.w3.org/2000/svg";
  const fmt = (value, digits = 4) => Number(value).toFixed(digits);
  function el(tag, attrs = {}, text) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([key, value]) => node.setAttribute(key, String(value)));
    if (text !== undefined) node.textContent = text;
    return node;
  }

  function mount(container, data) {
    const fr = container.dataset.language === "fr";
    const t = (en, french) => (fr ? french : en);
    const pick = (name) => container.querySelector(`[data-pgd-${name}]`);
    const playBtn = pick("play");
    const radiusControl = pick("radius");
    const iterationControl = pick("iteration");
    const methodControl = pick("method");
    const benchmarkControl = pick("benchmark-iteration");
    const geometrySvg = pick("geometry");
    const convergenceSvg = pick("convergence");
    const presets = Array.from(container.querySelectorAll("[data-pgd-preset]"));

    const pedagogical = data.pedagogical;
    const benchmark = data.benchmark;
    const maxBenchmark = Math.max(benchmark.solvers.pgd.iterations, benchmark.solvers.fista.iterations);
    const max2D = 120;
    benchmarkControl.max = String(maxBenchmark);
    iterationControl.max = String(max2D);
    radiusControl.value = Number(pedagogical.radiusDefault || 2).toFixed(2);

    let cachedRadius = null;
    let traces = null;
    let playing = false;
    let rafId = 0;
    let lastTick = 0;

    function syncPresetButtons(r) {
      presets.forEach((btn) => {
        btn.classList.toggle("is-active", Math.abs(Number(btn.dataset.pgdPreset) - r) < 0.025);
      });
    }

    function polyPath(pts, sx, sy) {
      return pts.map((p, i) => `${i ? "L" : "M"}${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ");
    }

    function drawGeometry() {
      const radius = Number(radiusControl.value);
      const k = Number(iterationControl.value);
      syncPresetButtons(radius);
      if (radius !== cachedRadius) {
        traces = {
          pgd: solveTrace({ ...pedagogical, radius, maxIter: max2D, method: "pgd" }),
          fista: solveTrace({ ...pedagogical, radius, maxIter: max2D, method: "fista" })
        };
        cachedRadius = radius;
      }
      pick("radius-value").textContent = radius.toFixed(2);
      pick("iteration-value").textContent = String(k);

      const W = 520, H = 410;
      geometrySvg.replaceChildren();
      geometrySvg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const pad = { l: 48, r: 22, t: 24, b: 44 };
      const side = Math.min(W - pad.l - pad.r, H - pad.t - pad.b);
      const left = pad.l + ((W - pad.l - pad.r) - side) / 2;
      const top = pad.t;
      const extent = Math.max(2.75, radius * 1.16);
      const sx = (v) => left + ((v + extent) / (2 * extent)) * side;
      const sy = (v) => top + ((extent - v) / (2 * extent)) * side;

      const defs = el("defs");
      const clipId = "pgd-geo-clip";
      const clip = el("clipPath", { id: clipId });
      clip.append(el("rect", { x: left, y: top, width: side, height: side }));
      defs.append(clip);
      geometrySvg.append(defs);

      // Frame & coordinate grid
      geometrySvg.append(el("rect", { x: left, y: top, width: side, height: side, fill: "none", stroke: "var(--line)" }));
      const gridStep = extent > 3.2 ? 1.5 : 1.0;
      for (let g = -3; g <= 3; g += gridStep) {
        if (Math.abs(g) > extent) continue;
        geometrySvg.append(
          el("line", { x1: sx(g), x2: sx(g), y1: top, y2: top + side, class: Math.abs(g) < 1e-6 ? "axis" : "grid-rule" }),
          el("line", { x1: left, x2: left + side, y1: sy(g), y2: sy(g), class: Math.abs(g) < 1e-6 ? "axis" : "grid-rule" }),
          el("text", { x: sx(g), y: top + side + 17, class: "tick-label", "text-anchor": "middle" }, Number(g.toFixed(1)).toString())
        );
        if (Math.abs(g) > 1e-6) {
          geometrySvg.append(el("text", { x: left - 8, y: sy(g) + 4, class: "tick-label", "text-anchor": "end" }, Number(g.toFixed(1)).toString()));
        }
      }
      geometrySvg.append(
        el("text", { x: left + side, y: top + side + 35, class: "tick-label", "text-anchor": "end" }, "β₁"),
        el("text", { x: left - 10, y: top + 10, class: "tick-label", "text-anchor": "end" }, "β₂")
      );

      const marks = el("g", { "clip-path": `url(#${clipId})` });
      geometrySvg.append(marks);

      // Quadratic iso-contours of f(b) = 0.5*(b1-2)^2 + 4.5*(b2-1)^2
      [0.2, 0.65, 1.5, 3.2, 6.0, 10.0].forEach((lvl) => {
        const pts = Array.from({ length: 101 }, (_, i) => {
          const th = (i / 100) * 2 * Math.PI;
          return [2 + Math.sqrt(2 * lvl) * Math.cos(th), 1 + (Math.sqrt(2 * lvl) / 3) * Math.sin(th)];
        });
        marks.append(el("path", { d: polyPath(pts, sx, sy), fill: "none", stroke: "var(--muted)", "stroke-width": "0.9", "stroke-opacity": "0.35", "stroke-dasharray": "3 3" }));
      });

      // Shaded L1 ball diamond ||beta||_1 <= tau
      const diamond = [[radius, 0], [0, radius], [-radius, 0], [0, -radius], [radius, 0]];
      marks.append(el("path", {
        d: polyPath(diamond, sx, sy),
        fill: "var(--accent-2-soft)",
        stroke: "var(--accent-2)",
        "stroke-width": "1.6"
      }));
      // Sparse diamond vertices
      [[radius, 0], [0, radius], [-radius, 0], [0, -radius]].forEach((vtx) => {
        marks.append(el("circle", { cx: sx(vtx[0]), cy: sy(vtx[1]), r: "2.6", fill: "var(--accent-2)" }));
      });

      // Unconstrained OLS minimum (2, 1)
      marks.append(el("circle", { cx: sx(2), cy: sy(1), r: "4.2", fill: "var(--plot-bg)", stroke: "var(--ink)", "stroke-width": "1.6" }));
      marks.append(el("text", { x: sx(2) + 7, y: sy(1) + 4, class: "tick-label" }, "β̂_OLS"));

      // Exact KKT constrained minimum beta*(tau)
      const bStar = exactKkt2D(radius);
      marks.append(el("circle", { cx: sx(bStar[0]), cy: sy(bStar[1]), r: "5.2", fill: "none", stroke: "var(--accent-3)", "stroke-width": "1.8" }));
      marks.append(el("circle", { cx: sx(bStar[0]), cy: sy(bStar[1]), r: "2.2", fill: "var(--accent-3)" }));

      // PGD & FISTA trajectories up to iteration k
      const pgdSlice = traces.pgd.slice(0, k + 1);
      const fistaSlice = traces.fista.slice(0, k + 1);

      marks.append(el("path", { d: polyPath(pgdSlice.map((s) => s.beta), sx, sy), class: "series", "stroke-width": "2.1" }));
      marks.append(el("path", { d: polyPath(fistaSlice.map((s) => s.beta), sx, sy), class: "series-accent", "stroke-width": "2.3" }));

      // Intermediate iterate breadcrumbs
      pgdSlice.forEach((s, idx) => {
        if (idx > 0 && idx < k && idx % 3 === 0) {
          marks.append(el("circle", { cx: sx(s.beta[0]), cy: sy(s.beta[1]), r: "1.8", fill: "var(--accent-2)", "fill-opacity": "0.65" }));
        }
      });
      fistaSlice.forEach((s, idx) => {
        if (idx > 0 && idx < k && idx % 2 === 0) {
          marks.append(el("circle", { cx: sx(s.beta[0]), cy: sy(s.beta[1]), r: "1.9", fill: "var(--accent)", "fill-opacity": "0.7" }));
        }
      });

      // Step decomposition: evaluationPoint -> unprojected q_k -> projected beta_k
      const stepMode = methodControl.value;
      if (stepMode !== "none" && k > 0) {
        const st = traces[stepMode][k];
        if (st && st.trial) {
          marks.append(
            el("line", {
              x1: sx(st.evaluationPoint[0]), y1: sy(st.evaluationPoint[1]),
              x2: sx(st.trial[0]), y2: sy(st.trial[1]),
              stroke: "var(--muted)", "stroke-width": "1.4", "stroke-dasharray": "3 3"
            }),
            el("line", {
              x1: sx(st.trial[0]), y1: sy(st.trial[1]),
              x2: sx(st.beta[0]), y2: sy(st.beta[1]),
              stroke: "var(--accent-3)", "stroke-width": "1.9"
            }),
            el("circle", { cx: sx(st.trial[0]), cy: sy(st.trial[1]), r: "3.6", fill: "var(--plot-bg)", stroke: "var(--accent-3)", "stroke-width": "1.6" }),
            el("text", { x: sx(st.trial[0]) + 6, y: sy(st.trial[1]) - 6, class: "tick-label" }, "qₖ")
          );
        }
      }

      // Current iterate heads
      const pgdCur = pgdSlice[pgdSlice.length - 1];
      const fistaCur = fistaSlice[fistaSlice.length - 1];
      marks.append(
        el("circle", { cx: sx(pgdCur.beta[0]), cy: sy(pgdCur.beta[1]), r: "4.3", fill: "var(--accent-2)", stroke: "var(--plot-bg)", "stroke-width": "1.3" }),
        el("circle", { cx: sx(fistaCur.beta[0]), cy: sy(fistaCur.beta[1]), r: "4.6", fill: "var(--accent)", stroke: "var(--plot-bg)", "stroke-width": "1.3" })
      );

      // Legend overlay at top-left of plot
      const leg = el("g");
      leg.append(
        el("line", { x1: left + 10, x2: left + 26, y1: top + 14, y2: top + 14, class: "series-accent" }),
        el("text", { x: left + 31, y: top + 18, class: "tick-label" }, "FISTA"),
        el("line", { x1: left + 78, x2: left + 94, y1: top + 14, y2: top + 14, class: "series" }),
        el("text", { x: left + 99, y: top + 18, class: "tick-label" }, "PGD"),
        el("circle", { cx: left + 143, cy: top + 14, r: "3.6", fill: "none", stroke: "var(--accent-3)", "stroke-width": "1.6" }),
        el("text", { x: left + 151, y: top + 18, class: "tick-label" }, "β*(τ)")
      );
      geometrySvg.append(leg);

      const fStar = loss(pedagogical.X, pedagogical.y, bStar);
      const sparseNote = radius <= 7 / 9 + 1e-6
        ? t("sparse vertex solution (β₁* = 0)", "solution parcimonieuse sur sommet (β₁* = 0)")
        : radius >= 3
          ? t("interior OLS solution", "solution MCO intérieure")
          : t("active L1 face (β₁* + β₂* = τ)", "face L1 active (β₁* + β₂* = τ)");

      pick("geometry-readout").textContent =
        `2D (k = ${k}, τ = ${radius.toFixed(2)}) — β*(τ) = (${fmt(bStar[0], 3)}, ${fmt(bStar[1], 3)}) [${sparseNote}, f* = ${fmt(fStar, 4)}] · ` +
        `PGD: f = ${fmt(pgdCur.loss, 4)} · FISTA: f = ${fmt(fistaCur.loss, 4)}.`;

      pick("geometry-values").replaceChildren(...[["PGD", pgdCur], ["FISTA", fistaCur]].map(([name, cur]) => {
        const tr = document.createElement("tr");
        const l1 = Math.abs(cur.beta[0]) + Math.abs(cur.beta[1]);
        [name, k, fmt(cur.beta[0], 5), fmt(cur.beta[1], 5), fmt(l1, 5), fmt(cur.loss, 6)].forEach((val) => {
          const td = document.createElement("td");
          td.textContent = String(val);
          tr.append(td);
        });
        return tr;
      }));
    }

    function drawConvergence() {
      const selected = Number(benchmarkControl.value);
      pick("benchmark-value").textContent = String(selected);

      const W = 520, H = 410;
      convergenceSvg.replaceChildren();
      convergenceSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);

      const m = { l: 58, r: 22, t: 24, b: 44 };
      const pw = W - m.l - m.r;
      const ph = H - m.t - m.b;
      const bottom = m.t + ph;
      const floor = 1e-12;
      const ref = benchmark.reference.value;
      const upper = 2; // 10^2 down to 10^-12

      const sx = (kVal) => m.l + ((kVal - 1) / (maxBenchmark - 1)) * pw;
      const sy = (val) => {
        const lg = Math.max(-12, Math.min(upper, Math.log10(Math.max(floor, val))));
        return m.t + ((upper - lg) / (upper + 12)) * ph;
      };

      convergenceSvg.append(el("rect", { x: m.l, y: m.t, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));

      // Horizontal log gridlines
      [2, 0, -2, -4, -6, -8, -10, -12].forEach((p) => {
        const yPos = sy(10 ** p);
        convergenceSvg.append(
          el("line", { x1: m.l, x2: m.l + pw, y1: yPos, y2: yPos, class: "grid-rule" }),
          el("text", { x: m.l - 7, y: yPos + 4, class: "tick-label", "text-anchor": "end" }, p === -12 ? "≤10⁻¹²" : `10^${p}`)
        );
      });
      // Vertical iteration gridlines
      [1, 250, 500, 750, 1000, maxBenchmark].forEach((kTick) => {
        const xPos = sx(kTick);
        convergenceSvg.append(
          el("line", { x1: xPos, x2: xPos, y1: m.t, y2: bottom, class: "grid-rule" }),
          el("text", { x: xPos, y: bottom + 17, class: "tick-label", "text-anchor": "middle" }, String(kTick))
        );
      });

      convergenceSvg.append(
        el("text", { x: m.l + pw, y: bottom + 35, class: "tick-label", "text-anchor": "end" }, t("Iteration K", "Itération K"))
      );

      const pgdPts = benchmark.solvers.pgd.losses.map((v, i) => [i + 1, Math.max(floor, v - ref)]);
      const fistaPts = benchmark.solvers.fista.losses.map((v, i) => [i + 1, Math.max(floor, v - ref)]);

      // Shaded acceleration gain polygon between PGD and FISTA up to FISTA's horizon
      const commonLen = Math.min(pgdPts.length, fistaPts.length);
      const areaD =
        pgdPts.slice(0, commonLen).map((p, i) => `${i === 0 ? "M" : "L"}${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ") +
        " " +
        fistaPts.slice(0, commonLen).reverse().map((p) => `L${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ") +
        " Z";
      convergenceSvg.append(el("path", { d: areaD, fill: "var(--accent-soft)", stroke: "none" }));

      // Theoretical reference envelopes C/K and C/K^2
      const c0 = pgdPts[19][1] * 20;
      const c1 = fistaPts[19][1] * 400;
      const refO1 = Array.from({ length: 50 }, (_, i) => {
        const kVal = 20 + (i / 49) * (maxBenchmark - 20);
        return [kVal, c0 / kVal];
      });
      const refO2 = Array.from({ length: 50 }, (_, i) => {
        const kVal = 20 + (i / 49) * 800;
        return [kVal, c1 / (kVal * kVal)];
      });
      convergenceSvg.append(
        el("path", { d: polyPath(refO1, sx, sy), class: "reference", "stroke-opacity": "0.55" }),
        el("path", { d: polyPath(refO2, sx, sy), class: "reference", "stroke-opacity": "0.55" }),
        el("text", { x: sx(960), y: sy(c0 / 960) - 6, class: "tick-label" }, "∝ 1/K"),
        el("text", { x: sx(460), y: sy(c1 / (460 * 460)) - 6, class: "tick-label" }, "∝ 1/K²")
      );

      // Solver curves
      convergenceSvg.append(
        el("path", { d: polyPath(pgdPts, sx, sy), class: "series", "stroke-width": "2.1" }),
        el("path", { d: polyPath(fistaPts, sx, sy), class: "series-accent", "stroke-width": "2.3" })
      );

      // Interactive cursor line at K = selected
      const curX = sx(selected);
      convergenceSvg.append(el("line", { x1: curX, x2: curX, y1: m.t, y2: bottom, class: "reference", "stroke-opacity": "0.9" }));

      const rows = ["pgd", "fista"].map((method) => {
        const res = benchmark.solvers[method];
        const kIdx = Math.min(selected, res.iterations);
        const gap = Math.max(0, res.losses[kIdx - 1] - ref);
        convergenceSvg.append(el("circle", {
          cx: sx(kIdx),
          cy: sy(Math.max(floor, gap)),
          r: "4.2",
          fill: method === "fista" ? "var(--accent)" : "var(--accent-2)",
          stroke: "var(--plot-bg)",
          "stroke-width": "1.3"
        }));
        return {
          method: method.toUpperCase(),
          k: kIdx,
          loss: res.losses[kIdx - 1],
          gap,
          nnz: res.nonzeros[kIdx - 1],
          total: res.iterations
        };
      });

      // Top-right legend
      convergenceSvg.append(
        el("line", { x1: m.l + pw - 138, x2: m.l + pw - 120, y1: m.t + 16, y2: m.t + 16, class: "series" }),
        el("text", { x: m.l + pw - 115, y: m.t + 20, class: "tick-label" }, "PGD (1250)"),
        el("line", { x1: m.l + pw - 138, x2: m.l + pw - 120, y1: m.t + 32, y2: m.t + 32, class: "series-accent" }),
        el("text", { x: m.l + pw - 115, y: m.t + 36, class: "tick-label" }, "FISTA (1137)")
      );

      pick("benchmark-readout").textContent =
        `Benchmark p = 200 (K = ${selected}) — ` +
        rows.map((r) => `${r.method}: f − f_ref = ${r.gap.toExponential(2)}, ‖β_K‖₀ = ${r.nnz}`).join(" · ") + ".";

      pick("benchmark-values").replaceChildren(...rows.map((r) => {
        const tr = document.createElement("tr");
        [r.method, r.k, r.loss.toFixed(8), r.gap.toExponential(3), `${r.nnz} / ${benchmark.p}`, `${r.total} steps`].forEach((v) => {
          const td = document.createElement("td");
          td.textContent = String(v);
          tr.append(td);
        });
        return tr;
      }));

      convergenceSvg.onclick = (event) => {
        const bounds = convergenceSvg.getBoundingClientRect();
        const coord = ((event.clientX - bounds.left) / bounds.width) * W;
        const kNew = Math.max(1, Math.min(maxBenchmark, Math.round(1 + ((coord - m.l) / pw) * (maxBenchmark - 1))));
        benchmarkControl.value = String(kNew);
        drawConvergence();
      };
    }

    function setPlaying(next) {
      playing = next;
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.textContent = playing ? t("❚❚ Pause", "❚❚ Pause") : t("▶ Animate", "▶ Animer");
      if (playing) {
        if (Number(iterationControl.value) >= max2D) {
          iterationControl.value = "0";
          benchmarkControl.value = "1";
        }
        lastTick = performance.now();
        rafId = requestAnimationFrame(stepAnim);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function stepAnim(now) {
      if (!playing) return;
      if (now - lastTick >= 65) {
        lastTick = now;
        const nextK = Number(iterationControl.value) + 1;
        if (nextK > max2D) {
          setPlaying(false);
          return;
        }
        iterationControl.value = String(nextK);
        benchmarkControl.value = String(Math.max(1, Math.min(maxBenchmark, Math.round((nextK / max2D) * maxBenchmark))));
        drawGeometry();
        drawConvergence();
      }
      rafId = requestAnimationFrame(stepAnim);
    }

    playBtn.addEventListener("click", () => setPlaying(!playing));
    presets.forEach((btn) => {
      btn.addEventListener("click", () => {
        radiusControl.value = btn.dataset.pgdPreset;
        drawGeometry();
      });
    });
    [radiusControl, iterationControl, methodControl].forEach((ctrl) =>
      ctrl.addEventListener("input", () => { if (ctrl === iterationControl && playing) setPlaying(false); drawGeometry(); })
    );
    benchmarkControl.addEventListener("input", () => { if (playing) setPlaying(false); drawConvergence(); });

    pick("benchmark-parameters").textContent =
      `Benchmark configuration: n = ${benchmark.n}, p = ${benchmark.p}, true sparsity s = ${benchmark.trueSparsity}, σ = ${benchmark.noiseStd}, seed = ${benchmark.seed}, Lasso α = ${benchmark.alpha}, τ = ${benchmark.radius.toFixed(6)}, η = 1/L, tol = ${benchmark.tol}, f_ref = ${benchmark.reference.value.toFixed(8)}.`;

    drawGeometry();
    drawConvergence();
  }

  function start() {
    document.querySelectorAll("[data-pgd-figure]").forEach((container) => {
      const inline = container.querySelector("[data-pgd-payload]");
      if (inline && inline.textContent.trim()) {
        try {
          mount(container, JSON.parse(inline.textContent));
          return;
        } catch (_) {}
      }
      fetch(container.dataset.source)
        .then((r) => { if (!r.ok) throw new Error("Data unavailable"); return r.json(); })
        .then((data) => mount(container, data))
        .catch(() => {
          const status = container.querySelector("[data-pgd-status]");
          if (status) {
            status.hidden = false;
            status.textContent = container.dataset.language === "fr"
              ? "Données interactives indisponibles."
              : "Interactive figure data unavailable.";
          }
        });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})(typeof globalThis !== "undefined" ? globalThis : this);
