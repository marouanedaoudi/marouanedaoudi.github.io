---
title: "Apprentissage statistique & sélection imbriquée de modèles sous risques compétitifs"
date: "2026-12-09"
lastmod: "2026-12-31"
weight: 4
period: "2026"
description: "Validation croisée stratifiée imbriquée à 5 plis sans fuite d’information, sélection AIC, régressions logistiques Ridge/LASSO, AD-PLS et forêt aléatoire sur 399 profils d’admission (essai BICAR-ICU), avec audit de cohérence et analyse des risques compétitifs."
summary: "Comparaison rigoureuse de six modèles d’apprentissage statistique sous validation imbriquée, bootstrap apparié et audit de qualité des données."
tags: ["Apprentissage statistique", "GLM pénalisés", "Validation croisée", "Python"]
projectType: "Projet M2 d’apprentissage statistique"
code: "https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction"
poster: "/uploads/bicar-poster.pdf"
methods: "Logistique EMV & AIC progressif, vraisemblance pénalisée Ridge/LASSO, AD-PLS, forêt aléatoire, AFDM, validation imbriquée 5×5 & bootstrap apparié."
contribution: "Projet en trinôme (avec C.-E. Bouaziz & L. Dupuy). Rôle personnel : architecture du dépôt, audit quantitatif de cohérence des données, gestion de la confidentialité, synthèse scientifique et poster."
outcome: "Une logistique parcimonieuse à 9 termes (AUC hors plis = 0,603) égale les modèles pénalisés et non linéaires (0,569–0,602) ; mise en évidence du piège de l’accuracy à prévalence 26,6 %."
limitation: "Signal prédictif modeste à l’admission (AUC ≈ 0,60), incohérences physico-chimiques dans les relevés et biais de risque compétitif lié aux décès précoces codés Y = 0."
math: true
figures: ["bicar"]
preview: "bicar"
---

Avec Chams-Eddine Bouaziz et Lucas Dupuy (M2 Statistique et science des données, Université de Montpellier, 2026). Encadrement : Maïlis Amico et Élodie Brunel-Piccinini.

## 1. Formulation statistique et prévention des fuites d’information

À partir d’un vecteur de covariables $X \in \mathbb{R}^p$ mesurées exclusivement à l’admission en réanimation (incluant le bras de traitement randomisé) et d’une réponse binaire à 28 jours $Y \in \{0, 1\}$ (survenue d’une pneumonie nosocomiale dans la cohorte **BICAR-ICU** de patients en acidémie métabolique sévère, $\mathrm{pH} \le 7{,}20$), l’objectif est d’estimer la probabilité conditionnelle $\pi(x) = \mathbb{P}(Y = 1 \mid X = x)$ et d’évaluer si des méthodes pénalisées ou non linéaires surpassent un modèle linéaire généralisé parcimonieux.

Sur $400$ dossiers, $n = 399$ cas complets sont analysés en apprentissage supervisé ($1$ exclusion pour rapport $\mathrm{PaO_2/FiO_2} = 0$ physiologiquement impossible), avec $106$ événements ($26{,}6\,\%$) contre $293$ non-cas ($73{,}4\,\%$). La construction de la matrice de design ($p = 37$ termes issus de $35$ variables d’inclusion) repose sur deux garde-fous :

1. **Frontière temporelle stricte :** toutes les mesures de suivi recueillies entre J1 et J28 (épuration extrarénale, scores SOFA à J7, dates d’état vital) sont écartées en amont afin d’interdire toute fuite temporelle de la cible.
2. **Exploration géométrique non supervisée :** une Analyse Factorielle des Données Mixtes (AFDM) par décomposition en valeurs singulières décrit la structure conjointe des variables quantitatives réduites et des indicatrices pondérées avant tout ajustement supervisé.

## 2. Six familles de modèles sous un protocole unique de validation imbriquée

Pour un prédicteur linéaire $\eta_\beta(x) = \beta_0 + x^\top \beta$ muni du lien logistique $\sigma(u) = (1 + e^{-u})^{-1}$, l’opposé de la log-vraisemblance s’écrit

$$
\ell(\beta_0, \beta) = -\sum_{i=1}^n \Big[y_i \log \sigma(\eta_\beta(x_i)) + (1 - y_i)\log\big(1 - \sigma(\eta_\beta(x_i))\big)\Big].
$$

Six estimateurs sont comparés :
- **Régression logistique complète par EMV** ($37$ termes standardisés, algorithme IRLS de Newton–Raphson sans pénalité) ;
- **Régression logistique à sélection AIC progressive** ($\operatorname{AIC} = 2\ell(\hat\beta_0, \hat\beta) + 2k$, ascendante et descendante, en traitant les indicatrices catégorielles par blocs indivisibles) ;
- **Régression logistique Ridge** (pénalité $\ell_2$ $\frac{\lambda}{2}\|\beta\|_2^2$ sur les variables retenues par AIC) ;
- **Régression logistique LASSO** (pénalité $\ell_1$ $\lambda\|\beta\|_1$ par solveur SAGA sur les $37$ termes) ;
- **Analyse discriminante PLS (AD-PLS)** (projection PLS supervisée suivie d’une classification logistique) ;
- **Forêt aléatoire** ($100$ arbres de classification, importance par permutation et valeurs de Shapley).{{< sidenote id="bicar-postselection" n="1" >}}Les intervalles de confiance de Wald et p-valeurs calculés sur la cohorte complète après sélection AIC sont des quantités descriptives post-sélection : ils ne corrigent pas la recherche gloutonne sur l’espace des modèles. La capacité prédictive réelle s’évalue exclusivement sur les prédictions hors plis $\hat{p}^{\mathrm{oof}}$.{{< /sidenote >}}

{{< algorithm n="1" title="Validation croisée stratifiée imbriquée à 5 plis sans fuite" input="Cas complets $(X, y) \in \mathbb{R}^{399\times 37} \times \{0,1\}^{399}$, plis externes $\mathcal{F}_1,\dots,\mathcal{F}_5$ (stratifiés, graine 42)." output="Vecteur de probabilités hors plis $\hat{p}^{\mathrm{oof}} \in [0,1]^{399}$ pour chaque famille de modèles." >}}
1. Pour chaque pli externe $k \in \{1,\dots,5\}$, séparer le pli test $\mathcal{F}_k$ et l’échantillon d’entraînement $\mathcal{T}_k = \{1,\dots,399\}\setminus\mathcal{F}_k$.
2. Ajuster la standardisation (`StandardScaler`) uniquement sur $X_{\mathcal{T}_k}$.
3. Relancer intégralement la sélection progressive par AIC à l’intérieur de $\mathcal{T}_k$ (aucun patient de $\mathcal{F}_k$ n’intervient dans le choix du support).
4. Pour Ridge, LASSO et AD-PLS, régler $\lambda = 1/C \in \{10^{-2},\dots,10^3\}$ ou le nombre d’axes PLS par validation croisée interne à 5 plis stratifiés sur $\mathcal{T}_k$ (graine 43) minimisant la log-loss moyenne.
5. Réajuster chaque modèle sélectionné sur $\mathcal{T}_k$ et prédire les probabilités hors plis $\hat{p}_i^{\mathrm{oof}}$ sur $\mathcal{F}_k$.
6. Évaluer les courbes ROC/AUC globales et calculer les intervalles de confiance à 95 % par bootstrap apparié des patients (1 000 tirages).
{{< /algorithm >}}

## 3. Laboratoire interactif : courbes ROC hors plis, seuil de décision et trajectoire AIC

{{< explorable "bicar" >}}

Trois enseignements méthodologiques ressortent nettement :

1. **La parcimonie égale les modèles complexes en régime bruité :** les AUC hors plis se concentrent entre $0{,}569$ et $0{,}603$. Le bootstrap apparié ne montre aucun gain significatif des modèles pénalisés ou de la forêt aléatoire face à la régression logistique AIC à 9 variables ($\mathrm{AUC} = 0{,}603$, $[0{,}54\,;\,0{,}66]$).
2. **Convergence exacte des sélections ascendante et descendante :** sur l’échantillon complet, l’ajout progressif (depuis $\mathrm{AIC} = 463{,}96$) et le retrait progressif (depuis $\mathrm{AIC} = 472{,}93$) convergent vers **exactement les 9 mêmes prédicteurs** ($\mathrm{AIC} = 431{,}88$). Le lactate sérique et la ventilation mécanique invasive dominent à la fois dans l’AIC, le LASSO et l’importance par permutation de la forêt, tandis que le bras **bicarbonate de sodium** ($\mathrm{OR} = 0{,}75$ $[0{,}43\,;\,1{,}30]$) n’est jamais retenu.
3. **Le piège de l’accuracy au seuil $\tau = 0{,}50$ :** avec $73{,}4\,\%$ de non-cas, prédire systématiquement $Y = 0$ fournit déjà une accuracy de $0{,}734$. Une forte pénalisation $\ell_1$ ($\lambda = 10$) contracte les probabilités vers la prévalence : le LASSO affiche ainsi la meilleure accuracy ($0{,}737$) tout en ne détectant que **2 pneumonies sur 106** ($\text{rappel} = 1{,}9\,\%$).

## 4. Audit de cohérence des données, risques compétitifs et répartition du travail

Un audit quantitatif dédié ([`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md)) éclaire les raisons fondamentales de ce plafond à $\mathrm{AUC} \approx 0{,}60$ :

- **Incohérences physico-chimiques et cliniques :** le recalcul du pH artériel par l’équation de Henderson–Hasselbalch $\mathrm{pH} \approx 6{,}1 + \log_{10}\!\big([\mathrm{HCO}_3^-]/(0{,}03\,\mathrm{PaCO}_2)\big)$ révèle $111$ dossiers sur $400$ présentant un écart supérieur à $0{,}10$ unité pH (jusqu’à $\pm 0{,}28$), ainsi que $14$ valeurs de lactate négatives ou nulles et de fréquentes contradictions entre sous-scores SOFA et biomarqueurs bruts.
- **Biais de risque compétitif lié aux décès précoces :** un patient décédant dans les 48 premières heures ne peut développer une pneumonie nosocomiale ultérieure mais se trouve codé $Y = 0$, ce qui biaise la classification binaire statique. Une modélisation longitudinale adaptée relèverait d’une **analyse de survie à risques compétitifs** (modèle de Fine–Gray ou risques instantanés par cause).

**Contribution personnelle vs travail d’équipe :** Dans ce projet de M2 réalisé à trois, Chams-Eddine Bouaziz a écrit le script principal d’exécution Python (`data_analysis.py` et `data_preparation.py`), le protocole statistique ayant été défini conjointement avec Lucas Dupuy. Mes contributions personnelles ont porté sur l’initialisation et la structuration du dépôt, la traduction et la formalisation de l’audit de qualité des données (`data_audit.md`), le cadrage de confidentialité des fichiers sources, ainsi que la rédaction de la synthèse scientifique anglophone (`README.md`) et du poster final (`poster.pdf`, v8). Seules les courbes agrégées de validation croisée sont exportées sur ce site.

## Sources

- Dépôt [`logit-bicar-pneumo-prediction`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/tree/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4), fixé au commit `34c52a9` : [`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md), [`data_analysis.py`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_analysis.py) et [poster scientifique (PDF)](/uploads/bicar-poster.pdf).
