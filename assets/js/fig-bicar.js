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
    "Intercept only": { en: "0. Intercept", fr: "0. Constante" },
    "INCL_LAB_serum_lactate": { en: "1. + Serum lactate", fr: "1. + Lactate" },
    "INCL_IMV": { en: "2. + Invasive vent.", fr: "2. + Vent. invasive" },
    "ATCD_Alcohol_abuse": { en: "3. + Alcohol abuse", fr: "3. + Alcool" },
    "SOFA_respiratory_H0": { en: "4. + Resp. SOFA", fr: "4. + SOFA resp." },
    "ATCD_Chronic_hypertension": { en: "5. + Hypertension", fr: "5. + HTA chronique" },
    "INCL_AKIN": { en: "6. + Acute kidney inj.", fr: "6. + AKIN ≥ 2" },
    "INCL_SEPSIS_YN": { en: "7. + Sepsis", fr: "7. + Sepsis" },
    "ATCD_Crespiratory_insufficiency": { en: "8. + Resp. insuff.", fr: "8. + Insuff. resp." },
    "SOFA_haematologic_H0": { en: "9. + Haematol. SOFA", fr: "9. + SOFA hémato." }
  };

  function mount(container, data) {
    const fr = container.dataset.language === "fr";
    const t = (en, french) => (fr ? french : en);
    const thInput = container.querySelector("[data-bicar-threshold]");
    const thOut = container.querySelector("[data-bicar-threshold-val]");
    const modelSelect = container.querySelector("[data-bicar-model]");
    const rocSvg = container.querySelector("[data-bicar-roc-svg]");
    const aicSvg = container.querySelector("[data-bicar-aic-svg]");
    const rocReadout = container.querySelector("[data-bicar-roc-readout]");
    const tableBody = container.querySelector("[data-bicar-table]");
    const status = container.querySelector("[data-bicar-status]");

    const order = ["aic_fwd", "full", "ridge_fwd", "plsda", "rf", "lasso"];

    function renderAic() {
      const W = Math.max(300, Math.round(aicSvg.getBoundingClientRect().width || 600));
      const H = 276;
      aicSvg.replaceChildren();
      aicSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const m = { l: 156, r: 48, t: 20, b: 36 };
      const pw = W - m.l - m.r, ph = H - m.t - m.b;
      const steps = data.aic_forward_steps;
      const minA = 428, maxA = 468;
      const x = (aic) => m.l + ((aic - minA) / (maxA - minA)) * pw;
      const y = (idx) => m.t + (idx / (steps.length - 1)) * ph;

      aicSvg.append(el("path", { d: `M${m.l},${m.t}V${m.t + ph}H${m.l + pw}`, class: "axis" }));
      [430, 440, 450, 460].forEach((val) => {
        aicSvg.append(
          el("line", { x1: x(val), y1: m.t, x2: x(val), y2: m.t + ph, class: "reference", "stroke-opacity": "0.35" }),
          el("text", { x: x(val), y: m.t + ph + 18, class: "tick-label", "text-anchor": "middle" }, String(val))
        );
      });
      aicSvg.append(el("text", { x: m.l + pw, y: m.t + ph + 32, class: "tick-label", "text-anchor": "end" }, "AIC = −2 log L + 2k"));

      const d = steps.map((s, idx) => `${idx === 0 ? "M" : "L"}${x(s.aic).toFixed(2)},${y(idx).toFixed(2)}`).join(" ");
      aicSvg.append(el("path", { d, class: "series-accent" }));

      steps.forEach((s, idx) => {
        const cx = x(s.aic), cy = y(idx);
        const lbl = (TERM_LABELS[s.term] || {})[fr ? "fr" : "en"] || s.term;
        aicSvg.append(
          el("circle", { cx: cx.toFixed(2), cy: cy.toFixed(2), r: idx === steps.length - 1 ? "4" : "2.8", fill: idx === steps.length - 1 ? "var(--accent)" : "var(--ink)" }),
          el("text", { x: m.l - 8, y: cy + 4, class: "tick-label", "text-anchor": "end" }, lbl),
          el("text", { x: cx + 7, y: cy + 4, class: "tick-label" }, s.aic.toFixed(2))
        );
      });
    }

    function renderRoc() {
      const th = Number(thInput.value);
      thOut.textContent = th.toFixed(2);
      const activeKey = modelSelect.value;

      let thIdx = 0, bestDiff = Infinity;
      data.thresholds.forEach((v, i) => {
        const diff = Math.abs(v - th);
        if (diff < bestDiff) { bestDiff = diff; thIdx = i; }
      });

      const W = Math.max(300, Math.round(rocSvg.getBoundingClientRect().width || 600));
      const H = Math.max(260, Math.min(360, Math.round(W * 0.58)));
      rocSvg.replaceChildren();
      rocSvg.setAttribute("viewBox", `0 0 ${W} ${H}`);
      const m = { l: 52, r: 28, t: 20, b: 40 };
      const pw = W - m.l - m.r, ph = H - m.t - m.b;
      const sx = (fpr) => m.l + fpr * pw;
      const sy = (tpr) => m.t + (1 - tpr) * ph;

      rocSvg.append(
        el("path", { d: `M${m.l},${m.t}V${m.t + ph}H${m.l + pw}`, class: "axis" }),
        el("line", { x1: m.l, y1: m.t + ph, x2: m.l + pw, y2: m.t, class: "reference" })
      );
      [0, 0.25, 0.5, 0.75, 1].forEach((v) => {
        rocSvg.append(
          el("text", { x: sx(v), y: m.t + ph + 18, class: "tick-label", "text-anchor": "middle" }, v.toFixed(2)),
          el("text", { x: m.l - 7, y: sy(v) + 4, class: "tick-label", "text-anchor": "end" }, v.toFixed(2))
        );
      });
      rocSvg.append(
        el("text", { x: m.l, y: 13, class: "tick-label" }, t("True positive rate (Recall)", "Taux de vrais positifs (Rappel)")),
        el("text", { x: m.l + pw, y: m.t + ph + 34, class: "tick-label", "text-anchor": "end" }, t("False positive rate (1 − Specificity)", "Taux de faux positifs (1 − Spécificité)"))
      );

      // Background models first, highlighted model last
      [...order.filter((k) => k !== activeKey), activeKey].forEach((key) => {
        const mod = data.models[key];
        const isFocus = key === activeKey;
        const d = mod.roc.map((p, i) => `${i === 0 ? "M" : "L"}${sx(p[0]).toFixed(2)},${sy(p[1]).toFixed(2)}`).join(" ");
        rocSvg.append(el("path", {
          d,
          class: isFocus ? "series-accent" : "series",
          "stroke-opacity": isFocus ? "1" : "0.42",
          ...(key === "lasso" && !isFocus ? { "stroke-dasharray": "4 3" } : {})
        }));

        const sw = mod.sweep[thIdx];
        const tp = sw[4], fp = sw[5], tn = sw[6], fn = sw[7];
        const fpr = fp / (fp + tn), tpr = tp / (tp + fn);
        rocSvg.append(el("circle", {
          cx: sx(fpr).toFixed(2),
          cy: sy(tpr).toFixed(2),
          r: isFocus ? "4.6" : "2.6",
          fill: isFocus ? "var(--accent)" : "var(--muted)",
          "fill-opacity": isFocus ? "1" : "0.6"
        }));
      });

      const fMod = data.models[activeKey];
      const fSw = fMod.sweep[thIdx];
      rocReadout.textContent = `${fMod[fr ? "fr" : "en"]} · τ = ${data.thresholds[thIdx].toFixed(2)} · AUC = ${fMod.auc.toFixed(3)} [${fMod.ci_auc[0].toFixed(2)}–${fMod.ci_auc[1].toFixed(2)}] · Accuracy = ${fSw[0].toFixed(3)} · ${t("Recall", "Rappel")} = ${fSw[2].toFixed(3)} (${fSw[4]}/${data.n_events}) · ${t("Precision", "Précision")} = ${fSw[1].toFixed(3)}.`;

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

    status.hidden = true;
    thInput.addEventListener("input", renderRoc);
    modelSelect.addEventListener("input", renderRoc);
    renderRoc();
    renderAic();
    if (typeof ResizeObserver !== "undefined") new ResizeObserver(() => { renderRoc(); renderAic(); }).observe(container);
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
          if (st) st.textContent = container.dataset.language === "fr"
            ? "Données interactives indisponibles."
            : "Interactive figure data unavailable.";
        });
    });
  }

  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", start, { once: true });
  else start();
})();
