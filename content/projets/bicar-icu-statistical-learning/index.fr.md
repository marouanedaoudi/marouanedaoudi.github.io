---
title: 'Apprentissage statistique imbriqué et audit de risques compétitifs sur données cliniques'
date: "2026-12-09"
lastmod: "2026-12-31"
weight: 4
period: "2026"
description: "Validation croisée stratifiée imbriquée 5x5 sans fuite d’information comparant EMV, sélection AIC, Ridge, LASSO, AD-PLS et forêt aléatoire sur 399 profils d’admission BICAR-ICU, avec audit physico-chimique."
summary: 'Validation croisée imbriquée $5\times 5$ sans fuite de six familles de modèles, analyse du seuil sous déséquilibre et audit de risques compétitifs.'
cardLatexSummary: 'Validation croisée imbriquée $5\times 5$ sans fuite sur six familles de modèles ($n = 399$, $p = 37$) montrant qu’un modèle logistique parcimonieux à $9$ termes ($\mathrm{AUC} = 0{,}603$) égale les méthodes pénalisées et non linéaires tout en exposant le paradoxe de l’accuracy à $\tau = 0{,}50$ sous prévalence $26{,}6\,\%$.'
authorsNote: 'Marouane Daoudi, Chams-Eddine Bouaziz & Lucas Dupuy · Apprentissage statistique M2'
paperAuthors: "Marouane Daoudi, Chams-Eddine Bouaziz, Lucas Dupuy"
paperContext: "Université de Montpellier · Encadrement : Maïlis Amico & Élodie Brunel-Piccinini · 2026"
abstract: |
  L’évaluation d’estimateurs à sélection de variables ou vraisemblance pénalisée sur des cohortes cliniques bruitées de taille modérée ($n = 399$, $p = 37$ covariables d’admission issues de l’essai multicentrique **BICAR-ICU**) engendre un biais d’optimisme dès que la standardisation, la sélection gloutonne ou le réglage d’hyperparamètres fuient entre plis de validation. Nous concevons un protocole de validation croisée stratifiée imbriquée $5\times 5$ strictement sans fuite, assorti d’un bootstrap apparié à $1\,000$ rééchantillonnages, comparant régression logistique EMV complète, sélection AIC bidirectionnelle, Ridge ($\ell_2$), LASSO ($\ell_1$), AD-PLS et forêts aléatoires pour prédire la pneumopathie nosocomiale à $28$ jours (prévalence $\pi = 26{,}6\,\%$). Les AUC hors plis se concentrent dans $[0{,}569, 0{,}603]$, où le modèle parcimonieux AIC à $9$ variables ($\mathrm{AUC} = 0{,}603$) égale les modèles complexes tandis que la pénalisation $\ell_1$ révèle l’effondrement du rappel ($1{,}9\,\%$) au seuil naïf $\tau = 0{,}50$. Un audit physico-chimique de Henderson–Hasselbalch et l’analyse du risque compétitif de décès précoce expliquent ce plafond prédictif.
tags: ["Apprentissage statistique", "GLM pénalisés", "Validation croisée", "Python"]
projectType: "Apprentissage statistique & sélection de modèles"
code: "https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction"
poster: "/uploads/bicar-poster.pdf"
math: true
figures: ["bicar"]
preview: "bicar"
---

## 1. Formulation statistique et prévention des fuites temporelles

À partir des covariables $X \in \mathbb{R}^p$ mesurées strictement à l’admission en réanimation ($T_0$, incluant le bras de traitement randomisé) et de la réponse binaire $Y \in \{0, 1\}$ (survenue d’une pneumopathie acquise sous $28$ jours dans la cohorte **BICAR-ICU** d’acidémie métabolique sévère, $\mathrm{pH} \le 7{,}20$), l’objectif est d’estimer le risque conditionnel $\pi(x) = \mathbb{P}(Y = 1 \mid X = x)$ et de tester si la régularisation $\ell_1/\ell_2$, la réduction de dimension supervisée ou les ensembles d’arbres surpassent un modèle linéaire généralisé parcimonieux.

Sur $400$ dossiers randomisés, $n = 399$ profils complets sont retenus ($1$ exclusion pour rapport non physiologique $\mathrm{PaO_2/FiO_2} = 0$), réunissant $n_1 = 106$ événements ($\hat{\pi} = 26{,}6\,\%$) et $n_0 = 293$ non-événements ($73{,}4\,\%$). Deux garde-fous structurent la matrice de design ($p = 37$ termes encodant $35$ variables d’inclusion) :
1. **Troncature causale à $T_0$ :** Toutes les variables longitudinales post-inclusion (scores SOFA J1–J28, épuration extrarénale, durées de ventilation, dates de décès) sont exclues en amont afin d’interdire toute fuite d’information du suivi vers la prédiction initiale.
2. **Exploration géométrique non supervisée préalable :** Une analyse factorielle des données mixtes (AFDM / FAMD par décomposition en valeurs singulières) inspecte la géométrie des biomarqueurs continus et des indicatrices pondérées avant tout accès au vecteur cible $Y$.

## 2. Vraisemblance pénalisée et validation croisée imbriquée 5×5

Pour le prédicteur linéaire $\eta_{\beta_0,\beta}(x) = \beta_0 + x^\top \beta$ et le lien logistique canonique $\sigma(u) = (1 + e^{-u})^{-1}$, l’opposé de la log-vraisemblance empirique s’écrit

$$
\ell_n(\beta_0, \beta) = -\sum_{i=1}^n \Big[y_i \log \sigma\!\big(\eta_{\beta_0,\beta}(x_i)\big) + (1 - y_i)\log\!\big(1 - \sigma(\eta_{\beta_0,\beta}(x_i))\big)\Big].
$$

Six familles d’estimateurs sont évaluées dans un protocole unifié :
- **Logistique EMV complète** ($\min_{\beta_0,\beta} \ell_n(\beta_0,\beta)$ sur les $37$ termes par Newton–Raphson / IRLS) ;
- **Sélection progressive AIC bidirectionnelle** ($\min_{S \subseteq [p]} 2\ell_n(\hat{\beta}_0^{(S)}, \hat{\beta}^{(S)}) + 2|S|$, en groupant de façon atomique les modalités catégorielles) ;
- **Logistique Ridge sur support AIC ($\ell_2$)** ($\min_{\beta_0,\beta_S} \ell_n(\beta_0,\beta_S) + \frac{\lambda}{2}\|\beta_S\|_2^2$) ;
- **Logistique LASSO ($\ell_1$)** ($\min_{\beta_0,\beta} \ell_n(\beta_0,\beta) + \lambda\|\beta\|_1$ sur les $37$ termes via SAGA) ;
- **Analyse discriminante PLS (AD-PLS)** (projection supervisée PLS suivie d’une classification logistique) ;
- **Forêt aléatoire** ($100$ arbres CART non élagués, importance par permutation hors plis et valeurs SHAP).

{{< statement kind="proposition" title="Biais d’optimisme post-sélection et estimation imbriquée hors plis" >}}
Effectuer la sélection progressive de variables $\hat{S}(X, y)$ sur l’échantillon complet avant la validation croisée fait fuir les étiquettes test $y_{\mathcal{F}_k}$ dans le choix du support $\hat{S}$, biaisant positivement l’AUC estimée et invalidant les $p$-valeurs de Wald post-sélection. Une estimation sans biais du risque de généralisation exige d’imbriquer la standardisation, la recherche gloutonne $\hat{S}(\mathcal{T}_k)$ et l’optimisation interne de $\hat{\lambda}(\mathcal{T}_k)$ exclusivement à l’intérieur de chaque pli d’apprentissage externe $\mathcal{T}_k = [n] \setminus \mathcal{F}_k$.
{{< /statement >}}

{{< algorithm n="1" title="Validation croisée stratifiée imbriquée $5\times 5$ et bootstrap apparié" input="Données $(X, y) \in \mathbb{R}^{399\times 37} \times \{0,1\}^{399}$, partition externe stratifiée $\mathcal{F}_1,\dots,\mathcal{F}_5$ (`seed = 42`)." output="Prédictions hors plis $\hat{p}^{\mathrm{oof}} \in [0,1]^{399}$ et intervalles bootstrap appariés à $95\,\%$." >}}
1. Pour chaque pli externe $k \in \{1,\dots,5\}$, isoler $\mathcal{T}_k = [399] \setminus \mathcal{F}_k$ et ajuster `StandardScaler` uniquement sur $X_{\mathcal{T}_k}$.
2. Exécuter la sélection AIC de zéro sur $(X_{\mathcal{T}_k}, y_{\mathcal{T}_k})$ sans jamais consulter $\mathcal{F}_k$.
3. Régler $\lambda \in \{10^{-2}, \dots, 10^3\}$ (Ridge, LASSO) et le nombre de composantes PLS par validation croisée interne à $5$ plis stratifiés sur $\mathcal{T}_k$ (`seed = 43`) minimisant la log-perte.
4. Réajuster les six familles sur $\mathcal{T}_k$ et enregistrer les probabilités hors plis $\hat{p}_i^{\mathrm{oof}}$ pour $i \in \mathcal{F}_k$.
5. Calculer les courbes ROC/AUC globales et $1\,000$ rééchantillonnages bootstrap appariés par patient sur $(\hat{p}^{\mathrm{oof}}, y)$.
{{< /algorithm >}}

## 3. Laboratoire interactif : courbes ROC hors plis, compromis de seuil et trajectoire AIC

La Figure 1 associe les six courbes ROC hors plis au compromis sensibilité / précision / $F_1$ / accuracy pour $\tau \in [0{,}05, 0{,}75]$. En sélectionnant le **LASSO $\ell_1$** ou le modèle **Logistique AIC** et en basculant entre $\tau = 0{,}50$ (seuil naïf) et $\tau = 0{,}27 \approx \hat{\pi}$ (seuil aligné sur la prévalence), le piège de l’accuracy apparaît immédiatement.

{{< explorable "bicar" >}}

## 4. Résultats empiriques, audit physico-chimique et répartition des contributions

1. **La parcimonie égale les modèles complexes sous bruit élevé :** Les AUC hors plis se regroupent entre $0{,}569$ et $0{,}603$ ; les comparaisons par bootstrap apparié ne montrent aucun gain statistiquement significatif des méthodes pénalisées ou non linéaires face au modèle logistique AIC à $9$ termes ($\mathrm{AUC} = 0{,}603$, $\mathrm{IC}_{95\%}\ [0{,}54, 0{,}66]$). Sur la cohorte complète, la sélection ascendante ($\mathrm{AIC} : 463{,}96 \to 431{,}88$) et l’élimination descendante ($472{,}93 \to 431{,}88$) convergent vers **exactement les $9$ mêmes prédicteurs** (dominés par le lactate sérique et la ventilation invasive), tandis que le bras randomisé **bicarbonate de sodium** ($\mathrm{OR} = 0{,}75$ $[0{,}43, 1{,}30]$) n’est jamais retenu.
2. **Le paradoxe de l’accuracy à $\tau = 0{,}50$ :** Avec $73{,}4\,\%$ de non-événements, le classifieur trivial $\hat{y} \equiv 0$ atteint déjà $0{,}734$ d’accuracy pour un rappel nul. La forte régularisation $\ell_1$ choisie par log-perte interne ($\hat{\lambda} = 10$) contracte les probabilités prédites vers la prévalence $\hat{\pi} < 0{,}50$, conférant au LASSO la meilleure accuracy brute ($73{,}7\,\%$) alors qu’il rate **$104$ pneumopathies sur $106$** ($\text{rappel} = 1{,}9\,\%$). Abaisser $\tau$ vers $\hat{\pi} \approx 0{,}27$ restaure une sensibilité supérieure à $60\,\%$.
3. **Origine du plafond prédictif $\mathrm{AUC} \approx 0{,}60$ ([`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md)) :**
   - *Incohérences physico-chimiques :* Le recalcul du $\mathrm{pH}$ artériel par l’équation de Henderson–Hasselbalch $\mathrm{pH} \approx 6{,}1 + \log_{10}\!\big([\mathrm{HCO}_3^-]/(0{,}03\,\mathrm{PaCO}_2)\big)$ met en évidence $111/400$ dossiers s’écartant de plus de $0{,}10$ unité pH (jusqu’à $\pm 0{,}28$), ainsi que $14$ lactates non strictement positifs et des discordances de sous-scores SOFA.
   - *Risque compétitif de décès précoce :* Les patients décédant dans les $48$ premières heures ne peuvent développer une pneumopathie nosocomiale ultérieure mais sont codés $Y = 0$ en classification binaire statique ; une modélisation longitudinale rigoureuse appelle un **modèle de survie à risques compétitifs** (hasards spécifiques par cause ou modèle de sous-distribution de Fine–Gray).

**Répartition du travail (`logit-bicar-pneumo-prediction`, commit `34c52a9`) :** Le protocole statistique a été conçu conjointement avec Chams-Eddine Bouaziz (auteur des scripts Python principaux `data_analysis.py` / `data_preparation.py`) et Lucas Dupuy. Mes contributions personnelles dans l’historique Git ont porté sur l’architecture du dépôt, la mise en conformité stricte vis-à-vis de la confidentialité clinique (aucune donnée individuelle n’est publiée — seules les courbes agrégées hors plis alimentent ce site), l’audit quantitatif physico-chimique et de risques compétitifs (`data_audit.md`), la synthèse scientifique anglophone (`README.md`) et le poster de recherche final ([PDF](/uploads/bicar-poster.pdf)).

## Références

- **Dépôt et Poster :** [`marouanedaoudi/logit-bicar-pneumo-prediction`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/tree/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4) (commit `34c52a9`), [`data_audit.md`](https://github.com/marouanedaoudi/logit-bicar-pneumo-prediction/blob/34c52a9df6de467a1fbe67bdb87ba715ef8fbdd4/data_audit.md) et [poster scientifique M2 (PDF)](/uploads/bicar-poster.pdf).
- **Samir Jaber et al.** (2018), *Sodium bicarbonate therapy for patients with severe metabolic acidaemia in the intensive care unit (BICAR-ICU): a multicentre, open-label, randomised controlled, phase 3 trial*, The Lancet, 392(10141), pp. 31–40.
- **Jason P. Fine et Robert J. Gray** (1999), *A Proportional Hazards Model for the Subdistribution of a Competing Risk*, Journal of the American Statistical Association, 94(446), pp. 496–509.
