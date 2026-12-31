/* V2 numerical rules and archived JJ discoveries. Exact deterministic calculations. */
const BanditNumerics = (() => {
  const stats = (values, n) => {
    let mean = 0, variance = 0;
    for (let i = 0; i < n; i += 1) {
      const x = values[i % values.length];
      variance += (x - mean) ** 2;
      mean = (mean * i + x) / (i + 1);
    }
    return { n, mean, variance };
  };
  const phi = (s, alpha, rho) => s.n === 0 ? Infinity :
    Math.sqrt(2 * (s.variance + rho) * Math.max(0, Math.log(Math.sqrt((s.variance + rho) / rho) / alpha))) / s.n;
  const pvalue = (s, baseline, rho) => {
    const gap = s.mean - baseline;
    if (s.n === 0 || gap <= 0) return 1;
    const logP = 0.5 * Math.log((s.variance + rho) / rho) - (gap ** 2 * s.n ** 2) / (2 * (s.variance + rho));
    return Math.max(1e-300, Math.min(1, Math.exp(logP)));
  };
  const bh = (arms, baseline, delta, rho) => {
    const sorted = arms.map((s, id) => ({ id, p: pvalue(s, baseline, rho) })).sort((a, b) => a.p - b.p || a.id - b.id);
    let k = 0;
    for (let rank = sorted.length; rank > 0; rank -= 1) {
      if (sorted[rank - 1].p <= (delta * rank) / sorted.length) { k = rank; break; }
    }
    return { k, retained: sorted.slice(0, k).map((row) => row.id), sorted, denominator: arms.length };
  };
  const twoSample = (arms, control, delta, rho) => {
    const denominator = arms.length + 1;
    for (let k = denominator; k > 0; k -= 1) {
      const alpha = (delta * k) / denominator / 2;
      const retained = arms
        .map((s, id) => ({ id, lower: s.mean - control.mean - phi(s, alpha, rho) - phi(control, alpha, rho) }))
        .filter((row) => row.lower >= 0)
        .map((row) => row.id);
      if (retained.length >= k) return { k, retained, denominator };
    }
    return { k: 0, retained: [], denominator };
  };
  const count = (events, budget) => events.reduce((n, event) => n + Number(event.step <= budget), 0);
  return Object.freeze({ stats, phi, pvalue, bh, twoSample, count });
})();

(() => {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, String(v)));
    if (text !== undefined) node.textContent = text;
    return node;
  };
  const fmtNum = (v) => (Math.abs(v) < 0.001 && v !== 0 ? v.toExponential(2) : Number(v.toFixed(4)).toString());

  function mount(figure, data) {
    const fr = figure.dataset.lang === "fr";
    const t = (en, french) => (fr ? french : en);
    const intFmt = new Intl.NumberFormat(fr ? "fr-FR" : "en-US");
    const find = (sel) => figure.querySelector(sel);

    const playBtn = find("[data-bandit-play]");
    const datasetControl = find("[data-dataset]");
    const modeControl = find("[data-reference]");
    const range = find("[data-budget]");
    const budgetOut = find("[data-budget-out]");
    const previous = find("[data-previous]");
    const next = find("[data-next]");
    const svg = find("[data-archive-chart]");
    const caption = find("[data-archive-caption]");
    const readout = find("[data-archive-readout]");
    const tbody = find("[data-archive-tbody]");

    let dataset = data.datasets[0];
    let mode = "fixed";
    let archive = dataset.modes.fixed;
    let budget = dataset.defaultBudget;
    let eventSteps = [];
    let playing = false, rafId = 0, lastTs = 0;

    const W = 760, H = 315;
    const pad = { l: 56, r: 26, t: 26, b: 44 };
    const pw = W - pad.l - pad.r, ph = H - pad.t - pad.b;

    function sx(step) { return pad.l + (step / Math.max(1, archive.maxStep)) * pw; }
    function sy(cnt) { return pad.t + ph - (cnt / Math.max(1, dataset.maxCount)) * ph; }

    function stepPath(curve) {
      let d = `M${sx(curve[0][0]).toFixed(2)},${sy(curve[0][1]).toFixed(2)}`;
      for (let i = 1; i < curve.length; i += 1) {
        d += ` H${sx(curve[i][0]).toFixed(2)} V${sy(curve[i][1]).toFixed(2)}`;
      }
      return `${d} H${(pad.l + pw).toFixed(2)}`;
    }

    function shadedLeadPath() {
      const steps = [...new Set([
        0,
        archive.maxStep,
        ...archive.adaptive.curve.map((p) => p[0]),
        ...archive.uniform.curve.map((p) => p[0])
      ])].sort((a, b) => a - b);

      const upper = [];
      const lower = [];
      steps.forEach((s, idx) => {
        const aCnt = BanditNumerics.count(archive.adaptive.events, s);
        const uCnt = BanditNumerics.count(archive.uniform.events, s);
        if (idx > 0) {
          const prevA = BanditNumerics.count(archive.adaptive.events, steps[idx - 1]);
          const prevU = BanditNumerics.count(archive.uniform.events, steps[idx - 1]);
          upper.push([sx(s), sy(prevA)]);
          lower.push([sx(s), sy(prevU)]);
        }
        upper.push([sx(s), sy(aCnt)]);
        lower.push([sx(s), sy(uCnt)]);
      });
      return (
        upper.map((p, i) => `${i === 0 ? "M" : "L"}${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ") +
        " " +
        lower.reverse().map((p) => `L${p[0].toFixed(2)},${p[1].toFixed(2)}`).join(" ") +
        " Z"
      );
    }

    function updateBudget(val) {
      budget = Math.max(0, Math.min(archive.maxStep, Math.round(Number(val) || 0)));
      range.value = String(budget);
      budgetOut.textContent = intFmt.format(budget);

      const a = BanditNumerics.count(archive.adaptive.events, budget);
      const u = BanditNumerics.count(archive.uniform.events, budget);
      const aTot = archive.adaptive.events.length;
      const uTot = archive.uniform.events.length;
      const diff = a - u;

      readout.textContent = t(
        `Step t = ${intFmt.format(budget)} / ${intFmt.format(archive.maxStep)} — Adaptive UCB: ${a} discoveries · Uniform: ${u} discoveries (lead: ${diff >= 0 ? "+" : ""}${diff}).`,
        `Pas t = ${intFmt.format(budget)} / ${intFmt.format(archive.maxStep)} — Adaptatif UCB : ${a} découvertes · Uniforme : ${u} découvertes (avance : ${diff >= 0 ? "+" : ""}${diff}).`
      );

      tbody.replaceChildren(
        ...[
          [t("Adaptive UCB + Anytime BH", "Adaptatif UCB + BH séquentiel"), String(a), String(aTot), `${diff >= 0 ? "+" : ""}${diff}`],
          [t("Uniform Round-Robin + Anytime BH", "Allocation uniforme + BH séquentiel"), String(u), String(uTot), "0 (baseline)"]
        ].map((cells, rIdx) => {
          const tr = document.createElement("tr");
          if (rIdx === 0) tr.style.fontWeight = "600";
          cells.forEach((c) => { const td = document.createElement("td"); td.textContent = c; tr.append(td); });
          return tr;
        })
      );

      previous.disabled = !eventSteps.some((s) => s < budget);
      next.disabled = !eventSteps.some((s) => s > budget);

      let cursorGroup = svg.querySelector("[data-cursor-group]");
      if (!cursorGroup) {
        cursorGroup = el("g", { "data-cursor-group": "" });
        svg.append(cursorGroup);
      }
      cursorGroup.replaceChildren(
        el("line", { x1: sx(budget), x2: sx(budget), y1: pad.t, y2: pad.t + ph, class: "reference" }),
        el("circle", { cx: sx(budget), cy: sy(a), r: "4.4", fill: "var(--accent)", stroke: "var(--plot-bg)", "stroke-width": "1.3" }),
        el("circle", { cx: sx(budget), cy: sy(u), r: "4.0", fill: "var(--accent-2)", stroke: "var(--plot-bg)", "stroke-width": "1.3" })
      );
    }

    function drawArchive(reset = true) {
      dataset = data.datasets.find((item) => item.id === datasetControl.value) || data.datasets[0];
      mode = modeControl.value;
      archive = dataset.modes[mode];
      eventSteps = [...new Set([
        0,
        ...archive.adaptive.events.map((e) => e.step),
        ...archive.uniform.events.map((e) => e.step)
      ])].sort((a, b) => a - b);

      range.max = String(archive.maxStep);
      svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      svg.replaceChildren();

      svg.append(el("rect", { x: pad.l, y: pad.t, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));

      for (let i = 0; i <= 5; i += 1) {
        const sVal = Math.round((archive.maxStep * i) / 5);
        const xPos = sx(sVal);
        svg.append(
          el("line", { x1: xPos, x2: xPos, y1: pad.t, y2: pad.t + ph, class: "grid-rule" }),
          el("text", { x: xPos, y: pad.t + ph + 18, class: "tick-label", "text-anchor": "middle" }, intFmt.format(sVal))
        );
      }
      for (let i = 0; i <= 4; i += 1) {
        const cVal = Math.round((dataset.maxCount * i) / 4);
        const yPos = sy(cVal);
        svg.append(
          el("line", { x1: pad.l, x2: pad.l + pw, y1: yPos, y2: yPos, class: "grid-rule" }),
          el("text", { x: pad.l - 8, y: yPos + 4, class: "tick-label", "text-anchor": "end" }, String(cVal))
        );
      }

      svg.append(
        el("text", { x: pad.l + pw, y: pad.t + ph + 36, class: "tick-label", "text-anchor": "end" }, t("Archived pull step t", "Pas d’échantillonnage archivé t")),
        el("path", { d: shadedLeadPath(), fill: "var(--accent-soft)", stroke: "none" }),
        el("path", { d: stepPath(archive.uniform.curve), class: "series", "stroke-dasharray": "5 3" }),
        el("path", { d: stepPath(archive.adaptive.curve), class: "series-accent" })
      );

      // Legend bottom-right inside plot (always unobstructed by monotonically rising discovery curves)
      const lx = pad.l + pw - 156, ly = pad.t + ph - 34;
      svg.append(
        el("line", { x1: lx, x2: lx + 20, y1: ly, y2: ly, class: "series-accent" }),
        el("text", { x: lx + 26, y: ly + 4, class: "tick-label" }, t("Adaptive UCB", "Adaptatif UCB")),
        el("line", { x1: lx, x2: lx + 20, y1: ly + 17, y2: ly + 17, class: "series", "stroke-dasharray": "5 3" }),
        el("text", { x: lx + 26, y: ly + 21, class: "tick-label" }, t("Uniform allocation", "Allocation uniforme"))
      );

      const modeLabel = mode === "fixed" ? t("Known baseline μ₀", "Référence connue μ₀") : t("Resampled control (VAR)", "Contrôle rééchantillonné (VAR)");
      caption.textContent = `${dataset.label} benchmark · Jamieson–Jain sequential regime · ${modeLabel} (horizon = ${intFmt.format(archive.maxStep)} pulls, m = ${dataset.maxCount} arms inspected).`;
      const source = find("[data-archive-source]");
      source.href = dataset.sources.discovery.url;
      source.textContent = `${dataset.sources.discovery.path}`;

      updateBudget(reset ? Math.min(archive.maxStep, mode === "fixed" ? dataset.defaultBudget : Math.round(archive.maxStep / 4)) : budget);
    }

    function setPlaying(nextState) {
      playing = nextState;
      playBtn.setAttribute("aria-pressed", String(playing));
      playBtn.textContent = playing ? t("❚❚ Pause", "❚❚ Pause") : t("▶ Replay", "▶ Rejouer");
      if (playing) {
        if (budget >= archive.maxStep) updateBudget(0);
        lastTs = performance.now();
        rafId = requestAnimationFrame(tickReplay);
      } else if (rafId) {
        cancelAnimationFrame(rafId);
        rafId = 0;
      }
    }

    function tickReplay(now) {
      if (!playing) return;
      const dt = Math.min(0.06, (now - lastTs) / 1000);
      lastTs = now;
      const inc = Math.max(1, Math.round(archive.maxStep * dt * 0.22));
      const nextB = budget + inc;
      if (nextB >= archive.maxStep) {
        updateBudget(archive.maxStep);
        setPlaying(false);
        return;
      }
      updateBudget(nextB);
      rafId = requestAnimationFrame(tickReplay);
    }

    playBtn.addEventListener("click", () => setPlaying(!playing));
    datasetControl.addEventListener("change", () => { if (playing) setPlaying(false); drawArchive(true); });
    modeControl.addEventListener("change", () => { if (playing) setPlaying(false); drawArchive(true); });
    range.addEventListener("input", () => { if (playing) setPlaying(false); updateBudget(range.value); });
    previous.addEventListener("click", () => {
      if (playing) setPlaying(false);
      updateBudget([...eventSteps].reverse().find((s) => s < budget) ?? 0);
    });
    next.addEventListener("click", () => {
      if (playing) setPlaying(false);
      updateBudget(eventSteps.find((s) => s > budget) ?? archive.maxStep);
    });
    svg.addEventListener("click", (event) => {
      if (playing) setPlaying(false);
      const box = svg.getBoundingClientRect();
      const xClick = ((event.clientX - box.left) / box.width) * W;
      updateBudget(((xClick - pad.l) / pw) * archive.maxStep);
    });

    // ── Figure 2: Anytime Confidence Sequences & BH Step-Up Plot ──
    const example = data.workedExample;
    const countInput = find("[data-example-count]");
    const deltaInput = find("[data-example-delta]");
    const controlInput = find("[data-example-control]");
    const intervalSVG = find("[data-example-chart]");
    const bhSVG = find("[data-bh-chart]");
    const bhPanelTitle = find("[data-bh-panel-title]");
    const table = find("[data-example-table]");

    function drawExample() {
      const n = Number(countInput.value);
      const delta = Number(deltaInput.value);
      find("[data-example-n]").textContent = String(n);
      find("[data-example-alpha]").textContent = delta.toFixed(2);

      const arms = example.arms.map((arm) => BanditNumerics.stats(arm.cycle, n));
      const control = BanditNumerics.stats(example.controlCycle, n);
      const online = controlInput.checked;
      const result = online
        ? BanditNumerics.twoSample(arms, control, delta, example.rho)
        : BanditNumerics.bh(arms, example.baseline, delta, example.rho);
      const alpha = (delta * Math.max(1, result.k)) / result.denominator;
      const reference = online ? control.mean : example.baseline;

      const intervals = arms.map((s) => {
        const radius = BanditNumerics.phi(s, online ? alpha / 2 : alpha, example.rho) +
          (online ? BanditNumerics.phi(control, alpha / 2, example.rho) : 0);
        return { gap: s.mean - reference, radius, lower: s.mean - reference - radius, upper: s.mean - reference + radius };
      });

      const span = Math.ceil(Math.max(0.55, ...intervals.map((iv) => Math.max(Math.abs(iv.lower), Math.abs(iv.upper)))) * 4) / 4;

      // Panel (a): Forest Plot
      const FW = 480, FH = 250;
      const fl = 74, frPad = 20, ft = 22, fb = 38;
      const fpw = FW - fl - frPad, fph = FH - ft - fb;
      const fx = (v) => fl + ((v + span) / (2 * span)) * fpw;

      intervalSVG.setAttribute("viewBox", `0 0 ${FW} ${FH}`);
      intervalSVG.replaceChildren();
      intervalSVG.append(
        el("rect", { x: fl, y: ft, width: fpw, height: fph, fill: "none", stroke: "var(--line)" }),
        // Shaded positive discovery half-plane [0, +span]
        el("rect", { x: fx(0), y: ft, width: fl + fpw - fx(0), height: fph, fill: "var(--accent-soft)" }),
        el("line", { x1: fx(0), x2: fx(0), y1: ft, y2: ft + fph, class: "reference" })
      );

      [-span, -span / 2, 0, span / 2, span].forEach((v) => {
        intervalSVG.append(
          el("line", { x1: fx(v), x2: fx(v), y1: ft, y2: ft + fph, class: "grid-rule" }),
          el("text", { x: fx(v), y: ft + fph + 17, class: "tick-label", "text-anchor": "middle" }, v.toFixed(2))
        );
      });
      intervalSVG.append(
        el("text", { x: fl + fpw, y: ft + fph + 33, class: "tick-label", "text-anchor": "end" }, online ? "μ̂_i − μ̂_ctrl" : "μ̂_i − μ₀")
      );

      intervals.forEach((iv, id) => {
        const yPos = ft + ((id + 0.5) / intervals.length) * fph;
        const isRet = result.retained.includes(id);
        const cls = isRet ? "series-accent" : "series";
        intervalSVG.append(
          el("text", { x: fl - 10, y: yPos + 4, class: "direct-label", "text-anchor": "end" }, example.arms[id].label),
          el("line", { x1: fx(iv.lower), x2: fx(iv.upper), y1: yPos, y2: yPos, class: cls, "stroke-width": isRet ? "2.6" : "2" }),
          el("line", { x1: fx(iv.lower), x2: fx(iv.lower), y1: yPos - 6, y2: yPos + 6, class: cls }),
          el("line", { x1: fx(iv.upper), x2: fx(iv.upper), y1: yPos - 6, y2: yPos + 6, class: cls }),
          el("circle", { cx: fx(iv.gap), cy: yPos, r: "4.2", fill: isRet ? "var(--accent)" : "var(--accent-2)", stroke: "var(--plot-bg)", "stroke-width": "1.2" })
        );
      });

      // Panel (b): BH Ordered p-values vs delta*k/m (or Two-Sample Lower Bounds)
      bhSVG.setAttribute("viewBox", `0 0 ${FW} ${FH}`);
      bhSVG.replaceChildren();
      const bl = 62, br = 22, bt = 22, bb = 38;
      const bpw = FW - bl - br, bph = FH - bt - bb;
      bhSVG.append(el("rect", { x: bl, y: bt, width: bpw, height: bph, fill: "none", stroke: "var(--line)" }));

      if (!online) {
        bhPanelTitle.textContent = t(
          "(b) Ordered Anytime p-values log₁₀ p_(k) vs. BH Ramp δk/m",
          "(b) p-valeurs ordonnées log₁₀ p_(k) vs rampe BH δk/m"
        );
        const mArms = arms.length;
        const minLog = -6;
        const bx = (rk) => bl + ((rk - 0.5) / mArms) * bpw;
        const by = (pVal) => {
          const lg = Math.max(minLog, Math.min(0, Math.log10(Math.max(1e-6, pVal))));
          return bt + ((0 - lg) / (0 - minLog)) * bph;
        };

        [0, -2, -4, -6].forEach((p) => {
          bhSVG.append(
            el("line", { x1: bl, x2: bl + bpw, y1: by(10 ** p), y2: by(10 ** p), class: "grid-rule" }),
            el("text", { x: bl - 8, y: by(10 ** p) + 4, class: "tick-label", "text-anchor": "end" }, p === -6 ? "≤10⁻⁶" : `10^${p}`)
          );
        });

        // BH ramp line delta * k / m
        const rampPts = Array.from({ length: mArms }, (_, idx) => {
          const rk = idx + 1;
          return `${idx === 0 ? "M" : "L"}${bx(rk).toFixed(2)},${by((delta * rk) / mArms).toFixed(2)}`;
        }).join(" ");
        bhSVG.append(el("path", { d: rampPts, class: "reference", "stroke-width": "1.6" }));

        result.sorted.forEach((row, idx) => {
          const rk = idx + 1;
          const isRet = rk <= result.k;
          bhSVG.append(
            el("text", { x: bx(rk), y: bt + bph + 17, class: "tick-label", "text-anchor": "middle" }, `k=${rk} (${example.arms[row.id].label})`),
            el("line", { x1: bx(rk), x2: bx(rk), y1: bt + bph, y2: by(row.p), stroke: isRet ? "var(--accent)" : "var(--accent-2)", "stroke-width": "2.2", "stroke-opacity": "0.55" }),
            el("circle", { cx: bx(rk), cy: by((delta * rk) / mArms), r: "3.2", fill: "var(--plot-bg)", stroke: "var(--muted)", "stroke-width": "1.4" }),
            el("circle", { cx: bx(rk), cy: by(row.p), r: "4.8", fill: isRet ? "var(--accent)" : "var(--accent-2)", stroke: "var(--plot-bg)", "stroke-width": "1.2" })
          );
        });
        bhSVG.append(
          el("text", { x: bl + 10, y: bt + 16, class: "tick-label" }, t("● p_(k) ≤ ○ δk/m ⇒ discovery", "● p_(k) ≤ ○ δk/m ⇒ découverte"))
        );
      } else {
        bhPanelTitle.textContent = t(
          "(b) Two-Sample Lower Bound L_i(α/2) vs. Zero Threshold",
          "(b) Borne inférieure bi-échantillon L_i(α/2) vs seuil zéro"
        );
        const bx = (idx) => bl + ((idx + 0.5) / arms.length) * bpw;
        const by = (v) => bt + ((span - Math.max(-span, Math.min(span, v))) / (2 * span)) * bph;
        [-span, 0, span].forEach((v) => {
          bhSVG.append(
            el("line", { x1: bl, x2: bl + bpw, y1: by(v), y2: by(v), class: v === 0 ? "reference" : "grid-rule" }),
            el("text", { x: bl - 8, y: by(v) + 4, class: "tick-label", "text-anchor": "end" }, v.toFixed(2))
          );
        });
        intervals.forEach((iv, id) => {
          const isRet = result.retained.includes(id);
          const yZero = by(0), yVal = by(iv.lower);
          bhSVG.append(
            el("text", { x: bx(id), y: bt + bph + 17, class: "tick-label", "text-anchor": "middle" }, example.arms[id].label),
            el("rect", {
              x: bx(id) - 18,
              y: Math.min(yZero, yVal),
              width: "36",
              height: Math.max(2, Math.abs(yVal - yZero)),
              rx: "3",
              fill: isRet ? "var(--accent)" : "var(--accent-2)",
              "fill-opacity": "0.78"
            })
          );
        });
      }

      // Summary table
      table.replaceChildren();
      const head = document.createElement("thead"), trH = document.createElement("tr");
      const cols = online
        ? [t("Arm", "Bras"), "μ̂_i − μ̂_ctrl", t("Lower bound L_i", "Borne inf. L_i"), t("BH decision", "Décision BH")]
        : [t("Order k · Arm", "Rang k · Bras"), "μ̂_i − μ₀", t("Anytime p_(k)", "p-valeur p_(k)"), "δk / m", t("BH decision", "Décision BH")];
      cols.forEach((c) => { const th = document.createElement("th"); th.textContent = c; trH.append(th); });
      head.append(trH);
      table.append(head);

      const body = document.createElement("tbody");
      const rows = online ? arms.map((_, id) => ({ id })) : result.sorted;
      rows.forEach((row, idx) => {
        const tr = document.createElement("tr");
        const isRet = result.retained.includes(row.id);
        if (isRet) tr.style.fontWeight = "600";
        const cells = online
          ? [example.arms[row.id].label, intervals[row.id].gap.toFixed(4), fmtNum(intervals[row.id].lower), isRet ? t("Rejected (H₁)", "Découvert (H₁)") : t("Retained (H₀)", "Non rejeté")]
          : [`${idx + 1} · ${example.arms[row.id].label}`, intervals[row.id].gap.toFixed(4), fmtNum(row.p), fmtNum((delta * (idx + 1)) / arms.length), isRet ? t("Rejected (H₁)", "Découvert (H₁)") : t("Retained (H₀)", "Non rejeté")];
        cells.forEach((val) => { const td = document.createElement("td"); td.textContent = val; tr.append(td); });
        body.append(tr);
      });
      table.append(body);

      const names = result.retained.map((id) => example.arms[id].label).join(", ") || t("none", "aucun");
      find("[data-example-readout]").textContent =
        `n = ${n} · δ = ${delta.toFixed(2)} · ρ = ${example.rho} · k* = ${result.k} · α_eff = ${fmtNum(alpha)} · ` +
        t(`Rejected arms: ${names}.`, `Bras découverts : ${names}.`);
      find("[data-example-note]").textContent = online
        ? t("Two-sample VAR mode: both treatment and control radii are summed at level α/2 with denominator m + 1 = 4 (exact V2 convention).", "Mode bi-échantillon VAR : les rayons du bras traité et du contrôle sont additionnés au niveau α/2 avec dénominateur m + 1 = 4 (convention exacte de V2).")
        : t("Known baseline μ₀ = 0.20: closed-form Normal-Mixture anytime p-values sorted against the Benjamini–Hochberg step-up line δk/m.", "Référence connue μ₀ = 0,20 : p-valeurs séquentielles analytiques triées face à la droite de Benjamini–Hochberg δk/m.");
    }

    [countInput, deltaInput, controlInput].forEach((ctrl) => ctrl.addEventListener("input", drawExample));
    drawArchive(true);
    drawExample();
  }

  function start() {
    document.querySelectorAll("[data-bandit-figure]").forEach((figure) => {
      const inline = figure.querySelector("[data-bandit-payload]");
      if (inline && inline.textContent.trim()) {
        try {
          mount(figure, JSON.parse(inline.textContent));
          return;
        } catch (_) {}
      }
      fetch(figure.dataset.source)
        .then((r) => { if (!r.ok) throw new Error("HTTP"); return r.json(); })
        .then((data) => mount(figure, data))
        .catch(() => {});
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
