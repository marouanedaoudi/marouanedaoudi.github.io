---
title: "BICAR-ICU et le choix du seuil de classification"
short: "Six modèles sur 399 observations"
summary: "Nous avons comparé six modèles de prédiction de la pneumonie à 28 jours. J’ai vérifié les mesures et examiné le classement des patients décédés avant cette échéance."
description: "Nous avons comparé six modèles de prédiction de la pneumonie à 28 jours. J’ai vérifié les mesures et examiné le classement des patients décédés avant cette échéance."
abstract: "Au seuil de 0,50, le Lasso classe correctement 294 observations sur 399. Pourtant, sur les 106 pneumonies enregistrées, il n’en détecte que deux."
date: "2026-12-09"
lastmod: "2026-12-31"
weight: 4
period: "2026"
paperAuthors: "Marouane Daoudi, Chams-Eddine Bouaziz, Lucas Dupuy"
paperContext: "Université de Montpellier · Encadrement : Maïlis Amico & Élodie Brunel-Piccinini · 2026"
tags: ["Apprentissage statistique", "GLM pénalisés", "Validation croisée", "Python"]
projectType: "Apprentissage statistique"
code: "https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction"
poster: "/uploads/bicar-poster.pdf"
math: true
figures: ["bicar"]
preview: "bicar"
---

## 1. Un point de comparaison sans covariable

Parmi les 399 observations retenues pour notre étude, 106 comportent une pneumonie enregistrée à J28 ou avant. Prédire zéro pour tout le monde donne déjà $293/399=73{,}4\,\%$ de bonnes réponses. Au seuil de $0{,}50$, le Lasso en donne une de plus. Il détecte deux événements et produit un faux positif.

{{< equations >}}
$$\operatorname{Acc}(\tau)=\frac{\mathrm{TP}(\tau)+\mathrm{TN}(\tau)}{399},$$
$$\operatorname{TPR}(\tau)=\frac{\mathrm{TP}(\tau)}{106}.$$
{{< /equations >}}

En baissant le seuil à $0{,}27$, on classe 134 observations supplémentaires comme positives. Pour les retrouver, soustrayez les effectifs de la première ligne à ceux de la seconde.

| Seuil | Vrais positifs | Faux positifs | Rappel | Précision |
|---:|---:|---:|---:|---:|
| 0,50 | 2 | 1 | 2/106 | 2/3 |
| 0,27 | 42 | 95 | 42/106 | 42/137 |

Parmi ces 134 observations, 40 correspondent à une pneumonie enregistrée. Les 94 autres expliquent pourquoi la précision baisse alors que le rappel augmente.

La vue *Courbe ROC* pose une autre question. Si on tire au hasard un cas et un non-cas, lequel reçoit le score le plus élevé ? L’[interprétation de Hanley et McNeil (1982)](https://pubmed.ncbi.nlm.nih.gov/7063747/) donne à l’AUC le sens d’une proportion de paires bien ordonnées, avec un demi-point par égalité. Modifier le seuil déplace le point sur la courbe sans changer l’ordre des scores.

## 2. Que mesure la validation croisée ?

Nous avons utilisé 37 covariables après codage, disponibles à l’inclusion. Chacun des cinq plis externes a servi de jeu de test. Sur chaque jeu d’entraînement, nous avons repris la standardisation et la sélection par AIC. Cinq plis internes ont servi au réglage des hyperparamètres. Sélectionner les variables une seule fois sur les 399 observations aurait fait intervenir les réponses du jeu de test.

Les six AUC hors échantillon vont de 0,569 à 0,603. La régression logistique avec sélection pas à pas donne la plus élevée (0,603), avec un intervalle bootstrap de [0,54 , 0,66]. Le rééchantillonnage des prédictions appariées garde les modèles ajustés fixes. Il laisse de côté la variabilité liée à un nouvel entraînement.

{{< explorable "bicar" >}}

## 3. Mes vérifications sur les données

Avant l’exclusion d’une observation, j’ai vérifié la cohérence interne de 400 mesures à l’aide de la relation de Henderson–Hasselbalch.

$$
\mathrm{pH}_{\rm calc}\approx 6.1+\log_{10}
 \frac{[\mathrm{HCO}_3^-]}{0.03\,P_{\rm aCO_2}}.
$$

Pour 111 observations, l’écart absolu dépassait 0,10. C’est un signal à vérifier. Le calcul seul ne permet ni d’identifier la mesure en cause ni d’expliquer l’AUC observée.

Une seconde difficulté concerne la réponse. Un décès précoce sans infection enregistrée et 28 jours de suivi sans infection donnent tous deux $Y=0$. Pour étudier le délai avant infection, je conserverais les temps d’événement et traiterais le décès comme un risque concurrent.

J’ai structuré le dépôt, audité les données, veillé à leur confidentialité et préparé la synthèse en anglais et le poster. Les figures utilisent uniquement des résultats agrégés.

## Références

- **Dépôt et Poster :** [`marouanedaoudi/logit-bicar-pneumo-prediction`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/tree/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4) (commit `34c52a9`), [`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md) et [poster scientifique M2 (PDF)](/uploads/bicar-poster.pdf).
- **Samir Jaber et al.** (2018), *Sodium bicarbonate therapy for patients with severe metabolic acidaemia in the intensive care unit (BICAR-ICU): a multicentre, open-label, randomised controlled, phase 3 trial*, The Lancet, 392(10141), pp. 31–40.
- **Jason P. Fine et Robert J. Gray** (1999), *A Proportional Hazards Model for the Subdistribution of a Competing Risk*, Journal of the American Statistical Association, 94(446), pp. 496–509.
