---
title: 'Reproducible Audit of a Nutritional Data-Matching and Scoring Pipeline'
date: 2024-02-10
lastmod: "2026-12-31"
weight: 6
tier: "archive"
period: "2024–2025"
description: "Undergraduate Python software engineering project joining recipe datasets with USDA FoodData Central, featuring pytest data-pipeline tests, set-intersection search, and an audit of threshold scoring."
summary: 'Data-matching pipeline joining recipe ingredients to USDA FoodData Central with `pytest` validation and threshold sensitivity analysis.'
cardLatexSummary: 'End-to-end Python/Flask data pipeline joining parsed recipe ingredients to USDA FoodData Central via lexical rank keys, per-$100\,\mathrm{g}$ barycentric aggregation $v_{100} = \sum_i w_i v_i / \sum_i w_i$, set-intersection search, and `pytest` verification.'
authorsNote: 'Akram El Mahzoum, Marouane Daoudi, Chams-Eddine Bouaziz & Moussa Diagne · L3 software project'
paperAuthors: "Akram El Mahzoum, Marouane Daoudi, Chams-Eddine Bouaziz, Moussa Diagne"
paperContext: "Université de Montpellier · Undergraduate Software Engineering Project · 2024–2025"
abstract: |
  `Recip Score` is a four-student undergraduate Python/Flask software project joining unstructured recipe ingredient lists to USDA FoodData Central reference tables to compute mass-weighted nutritional profiles per $100\,\mathrm{g}$ and expose set-intersection recipe search. Rather than treating the historical codebase as an oracle, this note audits the exact end-to-end numerical pipeline—from lexical tuple ranking and barycentric nutrient aggregation to step-function threshold discretization and CSV rounding sensitivity—while documenting my personal engineering contributions (`pytest` data-loading test suite, ingredient-intersection search endpoint, Sphinx documentation, and Flask views).
tags: ["Python", "Data Pipeline", "Software Engineering", "pytest"]
math: true
figures: ["recip"]
code: "https://github.com/akram3409/recip_score"
projectType: "Software Engineering Archive"
preview: "recip"
---

## 1. Entity Matching & Barycentric Nutrient Aggregation

Joining free-text recipe ingredients to [USDA FoodData Central](https://fdc.nal.usda.gov/download-datasets) descriptions requires mapping each normalized token sequence $q$ to a candidate reference description $d \in \mathcal{D}$. In [`backend/database_joint.py`](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/backend/database_joint.py#L238), candidates sharing at least one token with $q$ are ranked lexicographically by earliest match position, mean match position, and overlap cardinality:

$$
k(q, d) = \big(\min I(q,d),\ \operatorname{mean} I(q,d),\ -|I(q,d)|\big),
$$

where $I(q,d)$ denotes the matched token indices in $d$. Given matched per-$100\,\mathrm{g}$ nutrient vectors $v_i \in \mathbb{R}_+^6$ and converted ingredient masses $w_i = q_i u_i \ge 0$ (`quantity_num` $\times$ `grams_per_unit`, with sodium converted to salt via $2.5 \times 10^{-3}$), the normalized $100\,\mathrm{g}$ recipe profile is the mass barycenter

$$
v_{100} = \frac{1}{W}\sum_{i=1}^K w_i v_i,
\qquad
W = \sum_{i=1}^K w_i > 0.1\,\mathrm{g}.
$$

## 2. Discretized Step-Function Scoring & Implementation Audit

{{< algorithm title="Implemented Step-Function Score (backend/nutriscore_calculation.py)" n="1" input="Normalized vector $v_{100} \in \mathbb{R}_+^6$ and total recipe mass $W$." output="Composite integer $S = A - C$ and discrete grade $\in \{\mathrm{A},\mathrm{B},\mathrm{C},\mathrm{D},\mathrm{E},?\}$." >}}
1. If $W \le 0.1\,\mathrm{g}$, return undetermined grade `?`.
2. Evaluate unfavorable step counts $p_m = \sum_{r=1}^{10} \mathbf{1}_{\{v_{100,m} \ge \tau_{m,r}\}}$ across energy, sugars, fat, and salt; form $A = p_{\mathrm{energy}} + p_{\mathrm{sugar}} + p_{\mathrm{fat}} + p_{\mathrm{salt}}$.
3. Evaluate favorable counts $p_{\mathrm{fiber}}, p_{\mathrm{protein}} \in \{0,\dots,5\}$ (with fruit/vegetable share fixed to $0$); apply the $A \ge 11$ protein cap $C = p_{\mathrm{fiber}} + \mathbf{1}_{\{A < 11\}}\,p_{\mathrm{protein}}$.
4. Map $S = A - C$ to `A` ($S \le -1$), `B` ($0 \le S \le 2$), `C` ($3 \le S \le 10$), `D` ($11 \le S \le 18$), or `E` ($S \ge 19$).
{{< /algorithm >}}

Figure 1 traces three actual recipes from the repository’s cleaned CSV tables through all four computational stages:

{{< explorable "recip" >}}

Auditing the historical source code (`commit 555fd16f`) highlights three concrete data-engineering lessons:
1. **Unit & column semantics:** The official Nutri-Score energy thresholds ($335, 670, \dots, 3350\,\mathrm{kJ}$) were applied directly to the `Energy_kcal` column, and total lipid mass (`Fat_g`) was substituted for saturated fatty acids. The interactive trace faithfully reproduces the repository’s exact code rather than silently altering historical outputs.
2. **Discontinuity under CSV rounding:** Because $\mathbf{1}_{\{v \ge \tau\}}$ is discontinuous at every threshold $\tau$, exporting $v_{100}$ rounded to $10^{-2}$ before re-evaluating thresholds can shift boundary grades by one letter.
3. **Personal contributions (`git` history):** Within our four-student team, I authored the `pytest` data-loading validation suite, the exact set-intersection ingredient search endpoint $\bigcap_{g \in Q} \mathcal{R}(g)$ in [`app.py`](https://github.com/akram3409/recip_score/blob/555fd16f85f032bfe999311d2bb26f5a57f88f35/app.py#L226), Sphinx technical documentation, and Flask frontend templates.
