---
title: "Statistical Learning & Nested Model Selection under Competing Risks"
date: "2026-12-09"
lastmod: "2026-12-31"
weight: 4
period: "2026"
description: "Leakage-free nested 5-fold cross-validation, stepwise AIC, Ridge/LASSO GLMs, PLS-DA and Random Forest on 399 baseline profiles from the BICAR-ICU trial, with data-consistency and competing-risk auditing."
summary: "Rigorous benchmark of six statistical learning models under nested cross-validation, paired bootstrap and data-quality auditing."
tags: ["Statistical learning", "Penalized GLMs", "Cross-validation", "Python"]
projectType: "M2 statistical learning project"
code: "https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction"
poster: "/uploads/bicar-poster.pdf"
methods: "MLE & stepwise-AIC logistic regression, Ridge/LASSO penalized likelihood, PLS-DA, Random Forest, FAMD, nested 5-fold CV & paired bootstrap."
contribution: "Team project (with C.-E. Bouaziz & L. Dupuy). Personal role: repository setup, quantitative data-consistency audit, privacy documentation, English synthesis and poster."
outcome: "Parsimonious 9-term AIC logistic model (OOF AUC = 0.603) matches penalized and nonlinear models (0.569–0.602); exposed accuracy illusion under 26.6% prevalence."
limitation: "Modest baseline signal (AUC ≈ 0.60), noisy/inconsistent clinical records, and competing-risk bias from early mortality coded as non-event (Y = 0)."
math: true
figures: ["bicar"]
preview: "bicar"
---

With Chams-Eddine Bouaziz and Lucas Dupuy (M2 Statistics and Data Science, University of Montpellier, 2026). Supervised by Maïlis Amico and Élodie Brunel-Piccinini.

## 1. Problem formulation and leakage prevention

Given baseline covariates $X \in \mathbb{R}^p$ recorded strictly at intensive-care admission (including randomized treatment arm) and a binary 28-day outcome $Y \in \{0, 1\}$ (hospital-acquired pneumonia within 28 days in the **BICAR-ICU** trial cohort of severe metabolic acidaemia, $\mathrm{pH} \le 7.20$), the statistical objective is to estimate the conditional risk $\pi(x) = \mathbb{P}(Y = 1 \mid X = x)$ and test whether nonlinear or high-dimensional learners outperform parsimonious parametric models.

Out of $400$ trial records, $n = 399$ complete cases are retained for supervised modeling ($1$ record excluded due to a non-physiological $\mathrm{PaO_2/FiO_2} = 0$), with $106$ positive events ($26.6\%$) and $293$ non-events ($73.4\%$). Two methodological precautions structure the design matrix ($p = 37$ encoded terms from $35$ baseline variables):

1. **Strict temporal boundary:** all Day 1–Day 28 follow-up columns (renal replacement therapy, daily SOFA updates, vital-status dates) are stripped prior to modeling so post-admission trajectories cannot leak outcome information.
2. **Unsupervised geometry prior to fitting:** an SVD-based Factor Analysis of Mixed Data (FAMD) inspects continuous standardized variables and frequency-weighted categorical indicators before any label $Y$ is touched.

## 2. Six model families under one nested validation protocol

For linear predictors $\eta_\beta(x) = \beta_0 + x^\top \beta$ with logistic link $\sigma(u) = (1 + e^{-u})^{-1}$, the negative log-likelihood is

$$
\ell(\beta_0, \beta) = -\sum_{i=1}^n \Big[y_i \log \sigma(\eta_\beta(x_i)) + (1 - y_i)\log\big(1 - \sigma(\eta_\beta(x_i))\big)\Big].
$$

Six estimators are benchmarked:
- **Full MLE Logistic Regression** ($37$ standardized terms, unpenalized IRLS Newton–Raphson);
- **Stepwise AIC Logistic Regression** ($\operatorname{AIC} = 2\ell(\hat\beta_0, \hat\beta) + 2k$, tested in both forward and backward directions with categorical dummy blocks grouped together);
- **Ridge Logistic Regression** ($\ell_2$ penalty $\frac{\lambda}{2}\|\beta\|_2^2$ fitted on the AIC-selected subset);
- **LASSO Logistic Regression** ($\ell_1$ penalty $\lambda\|\beta\|_1$ via SAGA across all $37$ terms);
- **PLS Discriminant Analysis (PLS-DA)** (supervised PLS projection followed by logistic classification);
- **Random Forest** ($100$ unpruned classification trees, permutation importance and SHAP analysis).{{< sidenote id="bicar-postselection" n="1" >}}Full-cohort Wald confidence intervals and $p$-values reported after stepwise AIC selection are descriptive post-selection quantities: they are not corrected for the greedy search over candidate subsets. Predictive generalization must therefore be judged exclusively from the nested out-of-fold predictions.{{< /sidenote >}}

{{< algorithm n="1" title="Leakage-free nested 5-fold cross-validation" input="Complete cases $(X, y) \in \mathbb{R}^{399\times 37} \times \{0,1\}^{399}$, outer folds $\mathcal{F}_1,\dots,\mathcal{F}_5$ (stratified, seed 42)." output="Out-of-fold probability vector $\hat{p}^{\mathrm{oof}} \in [0,1]^{399}$ for every model family." >}}
1. For each outer fold $k \in \{1,\dots,5\}$, isolate test indices $\mathcal{F}_k$ and training indices $\mathcal{T}_k = \{1,\dots,399\}\setminus\mathcal{F}_k$.
2. Fit `StandardScaler` exclusively on $X_{\mathcal{T}_k}$.
3. Re-run stepwise AIC variable selection inside $\mathcal{T}_k$ from scratch (test patients never influence variable selection).
4. For Ridge, LASSO and PLS-DA, tune $\lambda = 1/C \in \{10^{-2},\dots,10^3\}$ or number of PLS components via an inner 5-fold stratified CV on $\mathcal{T}_k$ (seed 43) minimizing mean log-loss.
5. Refit each selected/tuned estimator on $\mathcal{T}_k$ and record out-of-fold predictions $\hat{p}_i^{\mathrm{oof}}$ for $i \in \mathcal{F}_k$.
6. Compute global ROC/AUC and 1,000-resample paired patient bootstrap confidence intervals on $\hat{p}^{\mathrm{oof}}$.
{{< /algorithm >}}

## 3. Interactive laboratory: out-of-fold ROC, threshold tradeoff and AIC descent

{{< explorable "bicar" >}}

Three empirical lessons stand out for statistical machine learning:

1. **Parsimony matches complexity under high noise:** out-of-fold AUCs cluster tightly between $0.569$ and $0.603$. Paired bootstrap tests show no statistically significant advantage of penalized or ensemble learners over the 9-variable stepwise AIC logistic model ($\mathrm{AUC} = 0.603$, $[0.54, 0.66]$).
2. **Exact forward/backward AIC agreement:** on the full cohort, forward addition (from $\mathrm{AIC} = 463.96$) and backward elimination (from $\mathrm{AIC} = 472.93$) converge to the **exact same 9 predictors** ($\mathrm{AIC} = 431.88$). Serum lactate and invasive mechanical ventilation rank as the strongest predictors across AIC, LASSO and Random Forest permutation importance, whereas the randomized **sodium bicarbonate** arm ($\mathrm{OR} = 0.75$ $[0.43, 1.30]$) is never retained.
3. **Why raw accuracy is deceptive at $\tau = 0.50$:** because $73.4\%$ of patients are coded $Y = 0$, a trivial constant classifier already achieves $0.734$ accuracy. Strong $\ell_1$ shrinkage ($\lambda = 10$) pushes predicted probabilities toward the base rate, giving LASSO the highest accuracy ($0.737$) while detecting only **2 of 106** pneumonia cases ($\text{recall} = 1.9\%$).

## 4. Data-consistency audit, competing risks and division of roles

A dedicated quantitative audit ([`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md)) explains *why* predictive discrimination saturates around $\mathrm{AUC} \approx 0.60$:

- **Physiological & physico-chemical inconsistencies:** recomputing arterial pH via the Henderson–Hasselbalch relation $\mathrm{pH} \approx 6.1 + \log_{10}\!\big([\mathrm{HCO}_3^-]/(0.03\,\mathrm{PaCO}_2)\big)$ uncovers $111/400$ records deviating by more than $0.10$ pH units (up to $\pm 0.28$), alongside $14$ non-positive lactate values and discrepancies between composite SOFA subscores and raw biomarkers.
- **Competing risk of early ICU death:** patients who die within the first 48 hours cannot develop 28-day hospital-acquired pneumonia yet are coded $Y = 0$ in binary classification. Proper longitudinal modeling would require a **competing-risks survival framework** (Fine–Gray subdistribution hazard or cause-specific Cox model) rather than static binary classification.

**Personal contribution vs team work:** In this three-person M2 project, Chams-Eddine Bouaziz authored the primary Python execution script (`data_analysis.py` and `data_preparation.py`), while the statistical protocol was designed jointly with Lucas Dupuy. My personal commits focused on repository architecture, translating and structuring the quantitative data-consistency audit (`data_audit.md`), enforcing clinical-data confidentiality boundaries, and authoring the English scientific synthesis (`README.md`) and final research poster (`poster.pdf`, v8). Only aggregated model-level validation curves are exported to this website.

## Sources

- Repository [`logit-bicar-pneumo-prediction`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/tree/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4), pinned at commit `34c52a9`: [`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md), [`data_analysis.py`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_analysis.py), and [scientific poster (PDF, in French)](/uploads/bicar-poster.pdf).
