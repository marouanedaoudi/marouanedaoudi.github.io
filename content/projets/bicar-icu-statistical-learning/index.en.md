---
title: 'Nested Statistical Learning and Competing-Risk Auditing on Clinical Trial Data'
date: "2026-12-09"
lastmod: "2026-12-31"
weight: 4
period: "2026"
description: "Leakage-free nested 5-fold cross-validation benchmarking MLE, stepwise AIC, Ridge, LASSO, PLS-DA, and Random Forest on 399 BICAR-ICU admission profiles, paired with physico-chemical data auditing."
summary: 'Leakage-free nested $5\times 5$ cross-validation of six statistical learning models, class-imbalance threshold analysis, and competing-risk data auditing.'
cardLatexSummary: 'Leakage-free nested $5\times 5$ cross-validation across six model families ($n = 399$, $p = 37$) demonstrating that a $9$-predictor AIC logistic model ($\mathrm{AUC} = 0.603$) matches penalized and ensemble learners while exposing the $\tau = 0.50$ accuracy paradox under $26.6\%$ prevalence.'
authorsNote: 'Marouane Daoudi, Chams-Eddine Bouaziz & Lucas Dupuy · M2 Statistical Learning'
paperAuthors: "Marouane Daoudi, Chams-Eddine Bouaziz, Lucas Dupuy"
paperContext: "Université de Montpellier · Supervised by Maïlis Amico & Élodie Brunel-Piccinini · 2026"
abstract: |
  Evaluating variable-selection and penalized-likelihood estimators on noisy, moderately sized clinical cohorts ($n = 399$, $p = 37$ encoded admission covariates from the multicenter **BICAR-ICU** trial) readily produces optimistic bias whenever scaling, greedy subset selection, or hyperparameter tuning leak across validation folds. We design a strictly leakage-free nested $5\times 5$ stratified cross-validation and $1\,000$-resample paired bootstrap protocol benchmarking unpenalized MLE, bidirectional stepwise AIC, $\ell_2$-Ridge, $\ell_1$-LASSO, PLS-DA, and Random Forests for 28-day hospital-acquired pneumonia prediction (prevalence $\pi = 26.6\%$). Out-of-fold discrimination clusters around $\mathrm{AUC} \in [0.569, 0.603]$, where the parsimonious $9$-term AIC model ($\mathrm{AUC} = 0.603$) matches complex learners while $\ell_1$ shrinkage exposes a severe $\tau = 0.50$ accuracy paradox ($73.7\%$ accuracy at $1.9\%$ recall). A physico-chemical Henderson–Hasselbalch audit and competing-risk mortality analysis explain this predictive ceiling.
tags: ["Statistical Learning", "Penalized GLMs", "Cross-Validation", "Python"]
projectType: "Statistical Learning & Model Selection"
code: "https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction"
poster: "/uploads/bicar-poster.pdf"
math: true
figures: ["bicar"]
preview: "bicar"
---

## 1. Statistical Formulation & Temporal Leakage Prevention

Given admission covariates $X \in \mathbb{R}^p$ measured strictly at intensive-care inclusion ($T_0$, including randomized treatment assignment) and binary 28-day outcome $Y \in \{0, 1\}$ (hospital-acquired pneumonia within 28 days in the **BICAR-ICU** severe metabolic acidaemia cohort, $\mathrm{pH} \le 7.20$), we aim to estimate the conditional probability $\pi(x) = \mathbb{P}(Y = 1 \mid X = x)$ and test whether $\ell_1/\ell_2$ regularization, latent projections, or tree ensembles improve out-of-sample risk over parsimonious Generalized Linear Models.

From $400$ randomized records, $n = 399$ complete admission profiles are retained ($1$ record excluded for non-physiological $\mathrm{PaO_2/FiO_2} = 0$), comprising $n_1 = 106$ events ($\hat{\pi} = 26.6\%$) and $n_0 = 293$ non-events ($73.4\%$). Two structural safeguards govern the $p = 37$ design matrix ($35$ baseline variables):
1. **Causal $T_0$ truncation:** All post-inclusion longitudinal trajectories (Day 1–28 SOFA scores, ventilator-free days, renal replacement therapy, survival dates) are stripped prior to feature engineering to eliminate post-treatment conditioning and target leakage.
2. **Label-blind geometric screening:** Singular-value Factor Analysis of Mixed Data (FAMD) inspects continuous standardized biomarkers and frequency-weighted categorical blocks prior to accessing $Y$.

## 2. Penalized Likelihood Estimators & Nested 5×5 Protocol

With linear predictor $\eta_{\beta_0,\beta}(x) = \beta_0 + x^\top \beta$ and canonical logit link $\sigma(u) = (1 + e^{-u})^{-1}$, the empirical negative log-likelihood is

$$
\ell_n(\beta_0, \beta) = -\sum_{i=1}^n \Big[y_i \log \sigma\!\big(\eta_{\beta_0,\beta}(x_i)\big) + (1 - y_i)\log\!\big(1 - \sigma(\eta_{\beta_0,\beta}(x_i))\big)\Big].
$$

We benchmark six estimator families under a unified validation pipeline:
- **Unpenalized MLE** ($\min_{\beta_0,\beta} \ell_n(\beta_0,\beta)$ across all $p = 37$ terms via IRLS Newton–Raphson);
- **Bidirectional Stepwise AIC** ($\min_{S \subseteq [p]} 2\ell_n(\hat{\beta}_0^{(S)}, \hat{\beta}^{(S)}) + 2|S|$, grouping multi-level categorical dummy blocks atomically);
- **Ridge-AIC ($\ell_2$)** ($\min_{\beta_0,\beta_S} \ell_n(\beta_0,\beta_S) + \frac{\lambda}{2}\|\beta_S\|_2^2$ on the fold-selected AIC support);
- **LASSO ($\ell_1$)** ($\min_{\beta_0,\beta} \ell_n(\beta_0,\beta) + \lambda\|\beta\|_1$ across all $37$ terms via SAGA);
- **PLS Discriminant Analysis (PLS-DA)** (supervised partial least-squares latent components fed into logistic classification);
- **Random Forest** ($100$ unpruned CART trees with out-of-fold permutation importance and SHAP decomposition).

{{< statement kind="proposition" title="Post-selection optimism & nested out-of-fold risk estimation" >}}
Performing stepwise variable selection $\hat{S}(X, y)$ on the full sample $(X, y)$ prior to $K$-fold cross-validation leaks test labels $y_{\mathcal{F}_k}$ into the active covariate set $\hat{S}$, biasing cross-validated AUC upward and invalidating nominal Wald $p$-values. Unbiased model-pipeline comparison requires nesting standardization, greedy subset search $\hat{S}(\mathcal{T}_k)$, and inner hyperparameter tuning $\hat{\lambda}(\mathcal{T}_k)$ strictly inside each outer training fold $\mathcal{T}_k = [n] \setminus \mathcal{F}_k$.
{{< /statement >}}

{{< algorithm n="1" title="Stratified Nested $5\times 5$ Cross-Validation & Paired Bootstrap" input="Design $(X, y) \in \mathbb{R}^{399\times 37} \times \{0,1\}^{399}$, outer stratified partition $\mathcal{F}_1,\dots,\mathcal{F}_5$ (`seed = 42`)." output="Out-of-fold risk predictions $\hat{p}^{\mathrm{oof}} \in [0,1]^{399}$ and paired 95% bootstrap CIs." >}}
1. For each outer fold $k \in \{1,\dots,5\}$, set training indices $\mathcal{T}_k = [399] \setminus \mathcal{F}_k$ and fit `StandardScaler` exclusively on $X_{\mathcal{T}_k}$.
2. Execute stepwise AIC subset selection from scratch on $(X_{\mathcal{T}_k}, y_{\mathcal{T}_k})$ without accessing $\mathcal{F}_k$.
3. Tune $\lambda \in \{10^{-2}, \dots, 10^3\}$ (Ridge, LASSO) and latent dimension $d_{\mathrm{PLS}}$ via an inner $5$-fold stratified CV on $\mathcal{T}_k$ (`seed = 43`) minimizing out-of-fold log-loss.
4. Refit all six tuned model families on $\mathcal{T}_k$ and store out-of-fold probabilities $\hat{p}_i^{\mathrm{oof}}$ for $i \in \mathcal{F}_k$.
5. Evaluate global ROC/AUC and $1\,000$ patient-paired bootstrap resamples on $(\hat{p}^{\mathrm{oof}}, y)$.
{{< /algorithm >}}

## 3. Interactive Laboratory: Out-of-Fold ROC, Threshold Paradox & AIC Trajectory

Figure 1 pairs the six out-of-fold ROC curves with the live classification-threshold tradeoff across $\tau \in [0.05, 0.75]$. Selecting **$\ell_1$-Penalized LASSO** or **Stepwise AIC** and toggling between $\tau = 0.50$ (naive rule) and $\tau = 0.27 \approx \hat{\pi}$ (prevalence-calibrated rule) immediately exposes the class-imbalance accuracy trap.

{{< explorable "bicar" >}}

## 4. Empirical Findings, Physico-Chemical Data Audit & Attribution

1. **Parsimony matches nonlinear complexity:** Nested out-of-fold AUCs span $[0.569, 0.603]$, with paired bootstrap differences showing no statistically significant gain of penalized or tree-ensemble learners over the $9$-term Stepwise AIC model ($\mathrm{AUC} = 0.603$, $95\%\ \mathrm{CI}\ [0.54, 0.66]$). On the full sample, forward selection ($\mathrm{AIC}: 463.96 \to 431.88$) and backward elimination ($472.93 \to 431.88$) converge to the **exact same $9$ predictors** (led by serum lactate and invasive mechanical ventilation), while the randomized **sodium bicarbonate** treatment arm ($\mathrm{OR} = 0.75$ $[0.43, 1.30]$) is excluded by every selection path.
2. **The $\tau = 0.50$ accuracy paradox:** Under $\hat{\pi} = 0.266$, the trivial constant predictor $\hat{y} \equiv 0$ achieves $73.4\%$ accuracy at $0\%$ recall. Strong inner-CV $\ell_1$ regularization ($\hat{\lambda} = 10$) shrinks predicted probabilities toward the prior $\hat{\pi} < 0.50$, giving LASSO the highest raw accuracy at $\tau = 0.50$ ($73.7\%$) while missing **$104$ of $106$** pneumonia events ($\text{recall} = 1.9\%$). Lowering $\tau$ toward the empirical base rate $\hat{\pi} \approx 0.27$ restores sensitivity above $60\%$.
3. **Why baseline discrimination saturates near $\mathrm{AUC} \approx 0.60$ ([`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md)):**
   - *Physico-chemical measurement noise:* Recomputing arterial $\mathrm{pH}$ from $[\mathrm{HCO}_3^-]$ and $\mathrm{PaCO}_2$ via the Henderson–Hasselbalch equation $\mathrm{pH} \approx 6.1 + \log_{10}\!\big([\mathrm{HCO}_3^-]/(0.03\,\mathrm{PaCO}_2)\big)$ reveals $111/400$ entries deviating by more than $0.10$ pH units (up to $\pm 0.28$), alongside $14$ non-positive lactate values and SOFA subscore inconsistencies.
   - *Competing risk of early ICU mortality:* Patients dying within 48–72 hours cannot develop later nosocomial pneumonia yet are collapsed into $Y = 0$ by static binary classification; rigorous longitudinal treatment requires a **competing-risks survival model** (cause-specific Cox hazards or Fine–Gray subdistribution hazards).

**Team & personal contributions (`logit-bicar-pneumo-prediction`, commit `34c52a9`):** The modeling study was designed jointly with Chams-Eddine Bouaziz (who authored the primary Python execution pipeline `data_analysis.py` / `data_preparation.py`) and Lucas Dupuy. My personal commits established the repository architecture, clinical data-privacy safeguards (ensuring zero patient-level records are published—only aggregated cross-validation curves appear here), the quantitative physico-chemical & competing-risk audit (`data_audit.md`), the English scientific monograph (`README.md`), and the final research poster ([PDF](/uploads/bicar-poster.pdf)).

## References

- **Repository & Poster:** [`marouanedaoudi/logit-bicar-pneumo-prediction`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/tree/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4) (commit `34c52a9`), [`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md), and [M2 scientific poster (PDF)](/uploads/bicar-poster.pdf).
- **Samir Jaber et al.** (2018), *Sodium bicarbonate therapy for patients with severe metabolic acidaemia in the intensive care unit (BICAR-ICU): a multicentre, open-label, randomised controlled, phase 3 trial*, The Lancet, 392(10141), pp. 31–40.
- **Jason P. Fine and Robert J. Gray** (1999), *A Proportional Hazards Model for the Subdistribution of a Competing Risk*, Journal of the American Statistical Association, 94(446), pp. 496–509.
