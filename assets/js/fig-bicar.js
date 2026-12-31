(function () {
  "use strict";
  const NS = "http://www.w3.org/2000/svg";
  const el = (tag, attrs = {}, text) => {
    const node = document.createElementNS(NS, tag);
    for (const [k, v] of Object.entries(attrs)) node.setAttribute(k, String(v));
    if (text !== undefined) node.textContent = text;
    return node;
  };

  const TERM_LABELS = {
    "Intercept only": { en: "0. Intercept only", fr: "0. Constante seule" },
    "INCL_LAB_serum_lactate": { en: "1. + Serum lactate", fr: "1. + Lactate sérique" },
    "INCL_IMV": { en: "2. + Invasive mech. vent.", fr: "2. + Ventilation invasive" },
    "ATCD_Alcohol_abuse": { en: "3. + Alcohol abuse", fr: "3. + Antécédent alcool" },
    "SOFA_respiratory_H0": { en: "4. + Respiratory SOFA", fr: "4. + SOFA respiratoire" },
    "ATCD_Chronic_hypertension": { en: "5. + Chronic hypertension", fr: "5. + HTA chronique" },
    "INCL_AKIN": { en: "6. + AKIN stage ≥ 2", fr: "6. + Stade AKIN ≥ 2" },
    "INCL_SEPSIS_YN": { en: "7. + Baseline sepsis", fr: "7. + Sepsis à l’inclusion" },
    "ATCD_Crespiratory_insufficiency": { en: "8. + Chronic resp. insuff.", fr: "8. + Insuff. resp. chronique" },
    "SOFA_haematologic_H0": { en: "9. + Haematologic SOFA", fr: "9. + SOFA hématologique" }
  };

  function mount(container, data) {
    const fr = container.dataset.language === "fr";
    const t = (en, french) => (fr ? french : en);
    const thInput = container.querySelector("[data-bicar-threshold]");
    const thOut = container.querySelector("[data-bicar-threshold-val]");
    const modelSelect = container.querySelector("[data-bicar-model]");
    const rocSvg = container.querySelector("[data-bicar-roc-svg]");
    const sweepSvg = container.querySelector("[data-bicar-sweep-svg]");
    const aicSvg = container.querySelector("[data-bicar-aic-svg]");
    const rocReadout = container.querySelector("[data-bicar-roc-readout]");
    const tableBody = container.querySelector("[data-bicar-table]");
    const presets = Array.from(container.querySelectorAll("[data-bicar-preset]"));

    const order = ["aic_fwd", "ridge_fwd", "full", "plsda", "rf", "lasso"];

    function syncPresets(th) {
      presets.forEach((btn) => {
        btn.classList.toggle("is-active", Math.abs(Number(btn.dataset.bicarPreset) - th) < 0.012);
      });
    }

    function renderAic() {
      const W = 760, H = 285;
      aicSvg.replaceChildren();
      aicSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const m = { l: 178, r: 62, t: 20, b: 38 };
      const pw = W - m.l - m.r, ph = H - m.t - m.b;
      const steps = data.aic_forward_steps;
      const minA = 428, maxA = 468;
      const sx = (aic) => m.l + ((aic - minA) / (maxA - minA)) * pw;
      const sy = (idx) => m.t + (idx / (steps.length - 1)) * ph;

      aicSvg.append(el("rect", { x: m.l, y: m.t, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));
      [430, 440, 450, 460].forEach((val) => {
        aicSvg.append(
          el("line", { x1: sx(val), y1: m.t, x2: sx(val), y2: m.t + ph, class: "grid-rule" }),
          el("text", { x: sx(val), y: m.t + ph + 18, class: "tick-label", "text-anchor": "middle" }, String(val))
        );
      });
      steps.forEach((_, idx) => {
        aicSvg.append(el("line", { x1: m.l, x2: m.l + pw, y1: sy(idx), y2: sy(idx), class: "grid-rule" }));
      });
      aicSvg.append(el("text", { x: m.l + pw, y: m.t + ph + 33, class: "tick-label", "text-anchor": "end" }, "AIC = −2 log L + 2k"));

      // Shaded reduction profile relative to null intercept AIC (463.96)
      const nullX = sx(steps[0].aic);
      const areaD =
        `M${nullX.toFixed(2)},${sy(0).toFixed(2)} ` +
        steps.map((s, idx) => `L${sx(s.aic).toFixed(2)},${sy(idx).toFixed(2)}`).join(" ") +
        ` L${nullX.toFixed(2)},${sy(steps.length - 1).toFixed(2)} Z`;
      aicSvg.append(el("path", { d: areaD, fill: "var(--accent-soft)", stroke: "none" }));

      const d = steps.map((s, idx) => `${idx === 0 ? "M" : "L"}${sx(s.aic).toFixed(2)},${sy(idx).toFixed(2)}`).join(" ");
      aicSvg.append(el("path", { d, class: "series-accent", "stroke-width": "2.3" }));

      steps.forEach((s, idx) => {
        const cx = sx(s.aic), cy = sy(idx);
        const lbl = (TERM_LABELS[s.term] || {})[fr ? "fr" : "en"] || s.term;
        const isFinal = idx === steps.length - 1;
        aicSvg.append(
          el("circle", {
            cx: cx.toFixed(2), cy: cy.toFixed(2),
            r: isFinal ? "4.6" : "3.2",
            fill: isFinal ? "var(--accent)" : "var(--accent-2)",
            stroke: "var(--plot-bg)", "stroke-width": "1.2"
          }),
          el("text", { x: m.l - 10, y: cy + 4, class: isFinal ? "direct-label" : "tick-label", "text-anchor": "end" }, lbl),
          el("text", { x: cx + 8, y: cy + 4, class: "tick-label" }, s.aic.toFixed(2))
        );
      });
    }

    function renderRocAndSweep() {
      const th = Number(thInput.value);
      thOut.textContent = th.toFixed(2);
      syncPresets(th);
      const activeKey = modelSelect.value;

      let thIdx = 0, bestDiff = Infinity;
      data.thresholds.forEach((v, i) => {
        const diff = Math.abs(v - th);
        if (diff < bestDiff) { bestDiff = diff; thIdx = i; }
      });

      const W = 480, H = 370;
      const m = { l: 50, r: 20, t: 22, b: 42 };
      const pw = W - m.l - m.r, ph = H - m.t - m.b;

      // ── Panel (a): Out-of-Fold ROC Curves ──
      rocSvg.replaceChildren();
      rocSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const rx = (fpr) => m.l + fpr * pw;
      const ry = (tpr) => m.t + (1 - tpr) * ph;

      rocSvg.append(el("rect", { x: m.l, y: m.t, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
        rocSvg.append(
          el("line", { x1: rx(v), x2: rx(v), y1: m.t, y2: m.t + ph, class: "grid-rule" }),
          el("line", { x1: m.l, x2: m.l + pw, y1: ry(v), y2: ry(v), class: "grid-rule" }),
          el("text", { x: rx(v), y: m.t + ph + 17, class: "tick-label", "text-anchor": "middle" }, v.toFixed(2)),
          el("text", { x: m.l - 7, y: ry(v) + 4, class: "tick-label", "text-anchor": "end" }, v.toFixed(2))
        );
      });
      rocSvg.append(
        el("line", { x1: m.l, y1: m.t + ph, x2: m.l + pw, y2: m.t, class: "reference" }),
        el("text", { x: m.l + pw, y: m.t + ph + 35, class: "tick-label", "text-anchor": "end" }, t("False positive rate (FPR)", "Taux de faux positifs (FPR)"))
      );

      // Shaded AUC under active model
      const fMod = data.models[activeKey];
      const aucPoly =
        `M${rx(0).toFixed(2)},${ry(0).toFixed(2)} ` +
        fMod.roc.map((p) => `L${rx(p[0]).toFixed(2)},${ry(p[1]).toFixed(2)}`).join(" ") +
        ` L${rx(1).toFixed(2)},${ry(0).toFixed(2)} Z`;
      rocSvg.append(el("path", { d: aucPoly, fill: "var(--accent-soft)", stroke: "none" }));

      [...order.filter((k) => k !== activeKey), activeKey].forEach((key) => {
        const mod = data.models[key];
        const isFocus = key === activeKey;
        const d = mod.roc.map((p, i) => `${i === 0 ? "M" : "L"}${rx(p[0]).toFixed(2)},${ry(p[1]).toFixed(2)}`).join(" ");
        rocSvg.append(el("path", {
          d,
          class: isFocus ? "series-accent" : "series",
          "stroke-opacity": isFocus ? "1" : "0.36",
          "stroke-width": isFocus ? "2.5" : "1.5",
          ...(key === "lasso" && !isFocus ? { "stroke-dasharray": "4 3" } : {})
        }));

        const sw = mod.sweep[thIdx];
        const tp = sw[4], fp = sw[5], tn = sw[6], fn = sw[7];
        const fpr = fp / (fp + tn), tpr = tp / (tp + fn);
        if (isFocus) {
          rocSvg.append(
            el("line", { x1: rx(fpr), x2: rx(fpr), y1: ry(tpr), y2: m.t + ph, class: "reference", "stroke-opacity": "0.7" }),
            el("line", { x1: m.l, x2: rx(fpr), y1: ry(tpr), y2: ry(tpr), class: "reference", "stroke-opacity": "0.7" })
          );
        }
        rocSvg.append(el("circle", {
          cx: rx(fpr).toFixed(2),
          cy: ry(tpr).toFixed(2),
          r: isFocus ? "5.0" : "2.6",
          fill: isFocus ? "var(--accent)" : "var(--accent-2)",
          "fill-opacity": isFocus ? "1" : "0.55",
          ...(isFocus ? { stroke: "var(--plot-bg)", "stroke-width": "1.3" } : {})
        }));
      });

      rocSvg.append(
        el("text", { x: m.l + pw - 8, y: m.t + ph - 12, class: "direct-label", "text-anchor": "end" }, `AUC = ${fMod.auc.toFixed(3)}`)
      );

      // ── Panel (b): Threshold Tradeoff Curves Across tau in [0.05, 0.75] ──
      sweepSvg.replaceChildren();
      sweepSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const thMin = data.thresholds[0], thMax = data.thresholds[data.thresholds.length - 1];
      const tx = (tau) => m.l + ((tau - thMin) / (thMax - thMin)) * pw;
      const ty = (val) => m.t + (1 - val) * ph;

      sweepSvg.append(el("rect", { x: m.l, y: m.t, width: pw, height: ph, fill: "none", stroke: "var(--line)" }));
      [0.1, 0.25, 0.4, 0.5, 0.65].forEach((tauTick) => {
        sweepSvg.append(
          el("line", { x1: tx(tauTick), x2: tx(tauTick), y1: m.t, y2: m.t + ph, class: "grid-rule" }),
          el("text", { x: tx(tauTick), y: m.t + ph + 17, class: "tick-label", "text-anchor": "middle" }, tauTick.toFixed(2))
        );
      });
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
        sweepSvg.append(
          el("line", { x1: m.l, x2: m.l + pw, y1: ty(v), y2: ty(v), class: "grid-rule" }),
          el("text", { x: m.l - 7, y: ty(v) + 4, class: "tick-label", "text-anchor": "end" }, v.toFixed(2))
        );
      });

      // Majority-class baseline 0.734
      sweepSvg.append(
        el("line", { x1: m.l, x2: m.l + pw, y1: ty(0.7343), y2: ty(0.7343), class: "reference" }),
        el("text", { x: m.l + pw - 6, y: ty(0.7343) - 6, class: "tick-label", "text-anchor": "end" }, t("Majority baseline (0.734)", "Majorité nulle (0.734)")),
        el("text", { x: m.l + pw, y: m.t + ph + 35, class: "tick-label", "text-anchor": "end" }, t("Decision threshold τ", "Seuil de décision τ"))
      );

      const curvePath = (colIdx) =>
        data.thresholds.map((tauVal, i) => `${i === 0 ? "M" : "L"}${tx(tauVal).toFixed(2)},${ty(fMod.sweep[i][colIdx]).toFixed(2)}`).join(" ");

      // 0: Accuracy, 1: Precision, 2: Recall, 3: F1
      sweepSvg.append(
        el("path", { d: curvePath(0), fill: "none", stroke: "var(--muted)", "stroke-width": "1.8", "stroke-dasharray": "4 3" }),
        el("path", { d: curvePath(1), class: "series", "stroke-width": "2.0" }),
        el("path", { d: curvePath(3), class: "series-secondary", "stroke-width": "2.0" }),
        el("path", { d: curvePath(2), class: "series-accent", "stroke-width": "2.5" })
      );

      // Interactive vertical threshold cursor
      const curTau = data.thresholds[thIdx];
      const fSw = fMod.sweep[thIdx];
      sweepSvg.append(
        el("line", { x1: tx(curTau), x2: tx(curTau), y1: m.t, y2: m.t + ph, class: "reference", "stroke-opacity": "0.95" }),
        el("circle", { cx: tx(curTau), cy: ty(fSw[2]), r: "4.6", fill: "var(--accent)", stroke: "var(--plot-bg)", "stroke-width": "1.2" }),
        el("circle", { cx: tx(curTau), cy: ty(fSw[1]), r: "4.0", fill: "var(--accent-2)", stroke: "var(--plot-bg)", "stroke-width": "1.2" }),
        el("circle", { cx: tx(curTau), cy: ty(fSw[3]), r: "4.0", fill: "var(--accent-3)", stroke: "var(--plot-bg)", "stroke-width": "1.2" }),
        el("circle", { cx: tx(curTau), cy: ty(fSw[0]), r: "3.6", fill: "var(--muted)" })
      );

      // Legend inside Panel (b)
      sweepSvg.append(
        el("line", { x1: m.l + 10, x2: m.l + 26, y1: m.t + 14, y2: m.t + 14, class: "series-accent" }),
        el("text", { x: m.l + 31, y: m.t + 18, class: "tick-label" }, t("Recall", "Rappel")),
        el("line", { x1: m.l + 84, x2: m.l + 100, y1: m.t + 14, y2: m.t + 14, class: "series" }),
        el("text", { x: m.l + 105, y: m.t + 18, class: "tick-label" }, t("Precision", "Précision")),
        el("line", { x1: m.l + 174, x2: m.l + 190, y1: m.t + 14, y2: m.t + 14, class: "series-secondary" }),
        el("text", { x: m.l + 195, y: m.t + 18, class: "tick-label" }, "F1"),
        el("line", { x1: m.l + 224, x2: m.l + 240, y1: m.t + 14, y2: m.t + 14, stroke: "var(--muted)", "stroke-width": "1.8", "stroke-dasharray": "4 3" }),
        el("text", { x: m.l + 245, y: m.t + 18, class: "tick-label" }, "Accuracy")
      );

      sweepSvg.onclick = (event) => {
        const box = sweepSvg.getBoundingClientRect();
        const xClick = ((event.clientX - box.left) / box.width) * W;
        const newTau = Math.max(thMin, Math.min(thMax, thMin + ((xClick - m.l) / pw) * (thMax - thMin)));
        thInput.value = newTau.toFixed(2);
        renderRocAndSweep();
      };

      rocReadout.textContent =
        `${fMod[fr ? "fr" : "en"]} (τ = ${curTau.toFixed(2)}) — ` +
        `AUC = ${fMod.auc.toFixed(3)} [${fMod.ci_auc[0].toFixed(2)}–${fMod.ci_auc[1].toFixed(2)}] · ` +
        `Accuracy = ${fSw[0].toFixed(3)} · ${t("Recall", "Rappel")} = ${fSw[2].toFixed(3)} (${fSw[4]}/${data.n_events}) · ` +
        `${t("Precision", "Précision")} = ${fSw[1].toFixed(3)} · F1 = ${fSw[3].toFixed(3)}.`;

      tableBody.replaceChildren(
        ...order.map((key) => {
          const mod = data.models[key];
          const sw = mod.sweep[thIdx];
          const tr = document.createElement("tr");
          if (key === activeKey) tr.style.fontWeight = "600";
          const cells = [
            mod[fr ? "fr" : "en"],
            `${mod.auc.toFixed(3)} [${mod.ci_auc[0].toFixed(2)}–${mod.ci_auc[1].toFixed(2)}]`,
            sw[0].toFixed(3),
            sw[1].toFixed(3),
            sw[2].toFixed(3),
            sw[3].toFixed(3),
            `${sw[4]} / ${sw[5]} / ${sw[6]} / ${sw[7]}`
          ];
          cells.forEach((c) => { const td = document.createElement("td"); td.textContent = c; tr.append(td); });
          return tr;
        })
      );
    }

    presets.forEach((btn) => {
      btn.addEventListener("click", () => {
        thInput.value = btn.dataset.bicarPreset;
        renderRocAndSweep();
      });
    });
    thInput.addEventListener("input", renderRocAndSweep);
    modelSelect.addEventListener("input", renderRocAndSweep);
    renderRocAndSweep();
    renderAic();
  }

  function start() {
    document.querySelectorAll("[data-bicar-figure]").forEach((container) => {
      const inline = container.querySelector("[data-bicar-payload]");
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
          const st = container.querySelector("[data-bicar-status]");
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
