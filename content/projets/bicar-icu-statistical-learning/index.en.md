---
title: "BICAR-ICU and the choice of a classification threshold"
short: "Six models on 399 observations"
summary: "We compared six models for predicting pneumonia by day 28. I checked the measurements and examined how we classified patients who died before then."
description: "We compared six models for predicting pneumonia by day 28. I checked the measurements and examined how we classified patients who died before then."
abstract: "At a threshold of 0.50, the Lasso gets 294 of 399 predictions right. Yet it detects only two of the 106 recorded cases of pneumonia."
date: "2026-12-09"
lastmod: "2026-12-31"
weight: 4
period: "2026"
paperAuthors: "Marouane Daoudi, Chams-Eddine Bouaziz, Lucas Dupuy"
paperContext: "Université de Montpellier · Supervised by Maïlis Amico & Élodie Brunel-Piccinini · 2026"
tags: ["Statistical Learning", "Penalized GLMs", "Cross-Validation", "Python"]
projectType: "Statistical learning"
code: "https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction"
poster: "/uploads/bicar-poster.pdf"
math: true
figures: ["bicar"]
preview: "bicar"
---

## 1. A baseline with no covariates

Of the 399 observations retained for our study, 106 had a recorded pneumonia by day 28. Predicting zero for everyone already gives $293/399=73.4\%$ accuracy. At a threshold of $0.50$, the Lasso gets just one more prediction right. It detects two events and produces one false positive.

{{< equations >}}
$$\operatorname{Acc}(\tau)=\frac{\mathrm{TP}(\tau)+\mathrm{TN}(\tau)}{399},$$
$$\operatorname{TPR}(\tau)=\frac{\mathrm{TP}(\tau)}{106}.$$
{{< /equations >}}

Lowering the threshold to $0.27$ flags 134 additional observations. Subtract the counts in the first row from those in the second.

| Threshold | True positives | False positives | Recall | Precision |
|---:|---:|---:|---:|---:|
| 0.50 | 2 | 1 | 2/106 | 2/3 |
| 0.27 | 42 | 95 | 42/106 | 42/137 |

Of those 134 additional observations, 40 had recorded pneumonia. The other 94 explain why precision falls as recall rises.

The *ROC curve* view asks a different question. Pick a case and a non-case at random. Which gets the higher score? Following [Hanley and McNeil (1982)](https://pubmed.ncbi.nlm.nih.gov/7063747/), we can read AUC as the fraction of correctly ordered pairs, giving half credit for ties. Changing the threshold moves the point along the curve without changing the order of the scores.

## 2. What the folds estimate

We used 37 encoded covariates available at inclusion. Five outer folds supplied held-out predictions. Within each training set, we repeated scaling and AIC selection and used five inner folds for tuning. Selecting variables once on all 399 outcomes would let the test labels influence the fitted model.

The six out-of-fold AUCs range from 0.569 to 0.603. The stepwise logistic model has the largest point estimate (0.603), with a bootstrap interval of [0.54, 0.66]. Resampling the paired predictions holds the fitted models fixed. It leaves out the variability from training them again on a new sample.

{{< explorable "bicar" >}}

## 3. What I checked in the data

Before the exclusion of one record, I checked the internal consistency of 400 measurements using the Henderson–Hasselbalch relation.

$$
\mathrm{pH}_{\rm calc}\approx 6.1+\log_{10}
 \frac{[\mathrm{HCO}_3^-]}{0.03\,P_{\rm aCO_2}}.
$$

In 111 records the absolute discrepancy exceeded 0.10. This flags a consistency issue. The calculation alone cannot identify which measurement is responsible or explain the observed AUC.

A second issue concerns the outcome. An early death without a recorded infection and 28 days of follow-up without infection both give $Y=0$. To study time to infection, I would keep the event times and treat death as a competing event.

I organized the repository, audited the data, handled confidentiality and prepared the English write-up and poster. The figures use aggregate results only.

## References

- **Repository & Poster:** [`marouanedaoudi/logit-bicar-pneumo-prediction`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/tree/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4) (commit `34c52a9`), [`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md), and [M2 scientific poster (PDF)](/uploads/bicar-poster.pdf).
- **Samir Jaber et al.** (2018), *Sodium bicarbonate therapy for patients with severe metabolic acidaemia in the intensive care unit (BICAR-ICU): a multicentre, open-label, randomised controlled, phase 3 trial*, The Lancet, 392(10141), pp. 31–40.
- **Jason P. Fine and Robert J. Gray** (1999), *A Proportional Hazards Model for the Subdistribution of a Competing Risk*, Journal of the American Statistical Association, 94(446), pp. 496–509.
