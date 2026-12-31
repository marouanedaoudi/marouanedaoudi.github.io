/* Derived from recip_score, copyright (c) 2025 akram3409 (MIT License). */
(function () {
  "use strict";
  var thresholds = {
    energy: [335, 670, 1005, 1340, 1675, 2010, 2345, 2680, 3015, 3350],
    sugar: [4.5, 9, 13.5, 18, 22.5, 27, 31.5, 36, 40.5, 45],
    fat: [1, 2, 3, 4, 5, 6, 7, 8, 9, 10],
    salt: [0.09, 0.18, 0.27, 0.36, 0.45, 0.54, 0.63, 0.72, 0.81, 0.90],
    fiber: [0.9, 1.9, 2.8, 3.7, 4.7],
    protein: [1.6, 3.2, 4.8, 6.4, 8]
  };
  function points(value, limits) { return limits.filter(function (limit) { return value >= limit; }).length; }
  function score(values, weight) {
    var p = {};
    Object.keys(thresholds).forEach(function (key) { p[key] = points(values[key], thresholds[key]); });
    var a = p.energy + p.sugar + p.fat + p.salt, proteinUsed = a < 11;
    var c = p.fiber + (proteinUsed ? p.protein : 0), total = a - c;
    return {
      points: p, a: a, c: c, proteinUsed: proteinUsed, total: total,
      grade: weight <= 0.1 ? "?" : total <= -1 ? "A" : total <= 2 ? "B" : total <= 10 ? "C" : total <= 18 ? "D" : "E"
    };
  }
  function calculate(example) {
    var absolute = { weight: 0, energy: 0, sugar: 0, fat: 0, salt: 0, fiber: 0, protein: 0 };
    var rows = example.ingredients.map(function (ingredient) {
      var weight = ingredient.quantity * ingredient.gramsPerUnit;
      var row = {
        name: ingredient.name, reference: ingredient.reference, weight: weight,
        energy: (ingredient.energy_kcal * weight) / 100, sugar: (ingredient.sugar_g * weight) / 100,
        fat: (ingredient.fat_g * weight) / 100, fiber: (ingredient.fiber_g * weight) / 100,
        protein: (ingredient.protein_g * weight) / 100, salt: (((ingredient.sodium_mg * 2.5) / 1000) * weight) / 100
      };
      Object.keys(absolute).forEach(function (key) { absolute[key] += row[key]; });
      return row;
    });
    var values = {};
    Object.keys(thresholds).forEach(function (key) { values[key] = absolute.weight > 0.1 ? (absolute[key] / absolute.weight) * 100 : 0; });
    var storedKeys = { energy: "Energy_kcal", sugar: "Sugar_g", fat: "Fat_g", fiber: "Fiber_g", protein: "Protein_g", salt: "Salt_g" };
    var rounded = {};
    Object.keys(storedKeys).forEach(function (key) { rounded[key] = example.stored[storedKeys[key]]; });
    return { rows: rows, absolute: absolute, values: values, result: score(values, absolute.weight), rounded: rounded, roundedResult: score(rounded, example.stored.Total_Weight_g) };
  }

  if (typeof module !== "undefined" && module.exports) module.exports = { thresholds: thresholds, points: points, score: score, calculate: calculate };
  if (typeof document === "undefined") return;

  document.querySelectorAll('[data-figure="recip"]').forEach(function (figure) {
    var fr = document.documentElement.lang === "fr";
    var controls = figure.querySelector(".figure-controls"), select = figure.querySelector("select");
    var next = figure.querySelector("[data-next]"), previous = figure.querySelector("[data-previous]"), reset = figure.querySelector("[data-reset]");
    var status = figure.querySelector("[data-step-status]"), details = figure.querySelector("[data-recip-details]"), svg = figure.querySelector("svg");
    var examples, stage = 3; // Default to Stage 4 (full visual breakdown + table) on initial view!

    var labels = fr
      ? { energy: "Énergie (kcal)", sugar: "Sucres (g)", fat: "Lipides totaux (g)", salt: "Sel (g)", fiber: "Fibres (g)", protein: "Protéines (g)" }
      : { energy: "Energy (kcal)", sugar: "Sugars (g)", fat: "Total fat (g)", salt: "Salt (g)", fiber: "Fibre (g)", protein: "Protein (g)" };
    var stages = fr
      ? ["Correspondances ingrédients USDA et masses", "Contributions nutritionnelles absolues", "Normalisation pour 100 g de recette", "Points par composante et lettre finale"]
      : ["Matched USDA ingredient references & masses", "Absolute recipe nutrient contributions", "Per-100 g normalization", "Component threshold points & final grade"];

    function fmt(n) { return n.toLocaleString(fr ? "fr-FR" : "en-US", { maximumFractionDigits: 2 }); }
    function el(tag, text) { var e = document.createElement(tag); if (text !== undefined) e.textContent = text; return e; }
    function buildTable(headings, rows) {
      var t = el("table"), head = el("thead"), tr = el("tr");
      headings.forEach(function (h) { var th = el("th", h); th.scope = "col"; tr.appendChild(th); });
      head.appendChild(tr); t.appendChild(head);
      var body = el("tbody");
      rows.forEach(function (row) { var r = el("tr"); row.forEach(function (v) { r.appendChild(el("td", v)); }); body.appendChild(r); });
      t.appendChild(body);
      return t;
    }
    function svgEl(tag, attrs, text) {
      var e = document.createElementNS("http://www.w3.org/2000/svg", tag);
      Object.keys(attrs).forEach(function (k) { e.setAttribute(k, attrs[k]); });
      if (text !== undefined) e.textContent = text;
      return e;
    }

    function render() {
      var example = examples[Number(select.value)], calc = calculate(example), keys = Object.keys(thresholds);
      details.replaceChildren();
      svg.toggleAttribute("hidden", stage !== 3);

      if (stage === 0) {
        details.appendChild(buildTable(
          fr ? ["Ingrédient", "Entrée USDA associée", "Masse (g)"] : ["Ingredient", "Matched USDA reference", "Mass (g)"],
          calc.rows.map(function (row) { return [row.name, row.reference, fmt(row.weight)]; })
        ));
      } else if (stage === 1) {
        details.appendChild(buildTable(
          fr ? ["Ingrédient", "Masse (g)", "Énergie (kcal)", "Lipides (g)", "Sel (g)"] : ["Ingredient", "Mass (g)", "Energy (kcal)", "Fat (g)", "Salt (g)"],
          calc.rows.map(function (row) { return [row.name, fmt(row.weight), fmt(row.energy), fmt(row.fat), fmt(row.salt)]; })
        ));
      } else if (stage === 2) {
        details.appendChild(buildTable(
          fr ? ["Nutriment", "Total recette", "Normalisé pour 100 g"] : ["Nutrient", "Recipe total", "Normalized per 100 g"],
          keys.map(function (key) { return [labels[key], fmt(calc.absolute[key]), fmt(calc.values[key])]; })
        ));
      } else {
        var result = calc.result;
        svg.setAttribute("viewBox", "0 0 540 215");
        svg.replaceChildren();
        keys.forEach(function (key, i) {
          var y = 26 + i * 31, p = result.points[key], start = 158, unit = 32;
          var isFav = key === "fiber" || key === "protein";
          var excluded = key === "protein" && !result.proteinUsed;
          svg.appendChild(svgEl("text", { x: start - 10, y: y + 4, "text-anchor": "end", class: "tick-label" }, labels[key]));
          svg.appendChild(svgEl("rect", {
            x: start, y: y - 7, width: Math.max(4, p * unit), height: 14, rx: 3,
            fill: excluded ? "var(--muted)" : isFav ? "var(--accent-3)" : "var(--accent)",
            "fill-opacity": excluded ? "0.35" : "0.85"
          }));
          svg.appendChild(svgEl("text", { x: start + 8 + p * unit, y: y + 4, class: "direct-label" },
            (isFav ? "−" : "+") + String(p) + (excluded ? (fr ? " (exclu car A ≥ 11)" : " (excluded, A ≥ 11)") : "")
          ));
        });

        details.appendChild(buildTable(
          fr ? ["Composante", "Pour 100 g", "Seuils franchis", "Points"] : ["Component", "Per 100 g", "Thresholds crossed", "Points"],
          keys.map(function (key) {
            return [
              labels[key],
              fmt(calc.values[key]),
              thresholds[key].filter(function (th) { return calc.values[key] >= th; }).length + " / " + thresholds[key].length,
              String(calc.result.points[key]) + (key === "protein" && !calc.result.proteinUsed ? (fr ? " (plafonné)" : " (capped)") : "")
            ];
          })
        ));
      }

      var r = calc.result;
      status.textContent =
        (fr ? "Étape " : "Stage ") + (stage + 1) + " / 4 — " + stages[stage] + " · " + example.title +
        " (A = " + r.a + ", C = " + r.c + ", S = A − C = " + r.total + " ⇒ Grade " + r.grade + ").";
      previous.disabled = stage === 0;
      next.disabled = stage === 3;
    }

    function initData(data) {
      examples = data.examples;
      select.replaceChildren();
      examples.forEach(function (item, i) {
        var option = el("option", item.title);
        option.value = String(i);
        select.appendChild(option);
      });
      controls.hidden = false;
      render();
    }

    next.addEventListener("click", function () { stage = Math.min(3, stage + 1); render(); });
    previous.addEventListener("click", function () { stage = Math.max(0, stage - 1); render(); });
    reset.addEventListener("click", function () { stage = 0; render(); });
    select.addEventListener("change", render);

    var inline = figure.querySelector("[data-recip-payload]");
    if (inline && inline.textContent.trim()) {
      try { initData(JSON.parse(inline.textContent)); return; } catch (_) {}
    }
    fetch(figure.dataset.source)
      .then(function (r) { if (!r.ok) throw new Error("Failed"); return r.json(); })
      .then(initData)
      .catch(function () {});
  });
})();
