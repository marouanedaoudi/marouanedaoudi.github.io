---
title: 'Bandits adaptatifs et tests multiples séquentiels avec contrôle du FDR'
date: "2026-04-01"
lastmod: "2026-12-31"
weight: 3
period: "2025–2026"
description: "Tests multiples séquentiels avec contrôle du FDR sous échantillonnage adaptatif UCB : suites de confiance par mélange gaussien, e-processus par paris séquentiels, Successive Rejects et traces archivées."
summary: 'Tests multiples séquentiels avec contrôle du FDR via suites de confiance Normal-Mixture, $e$-processus et allocation adaptative UCB.'
cardLatexSummary: 'Tests multiples séquentiels garantissant $\operatorname{FDR}(t) \le \delta$ sous échantillonnage adaptatif UCB : suites de confiance Normal-Mixture $\phi_i(\alpha)$, $p$-valeurs analytiques, bornes bi-échantillon à contrôle incertain et $e$-processus par paris.'
authorsNote: 'Marouane Daoudi, Ines Bahraoui & Chams-Eddine Bouaziz · Projet de recherche M1 encadré'
paperAuthors: "Marouane Daoudi, Ines Bahraoui, Chams-Eddine Bouaziz"
paperContext: "Université de Montpellier · Encadrement : Adrien Nguyen-Huu & Luka Boisgibault · 2025–2026"
abstract: |
  Comment allouer séquentiellement un budget d’observation entre $m$ traitements candidats afin d’identifier au plus vite l’ensemble des bras surpassant un seuil de référence $\mu_0$, tout en contrôlant le taux de fausses découvertes $\operatorname{FDR}(t) \le \delta$ à tout instant d’arrêt ? Dans le cadre de Jamieson & Jain (NeurIPS 2018), nous découplons la politique d’échantillonnage adaptatif de la procédure d’inférence multiple et comparons quatre architectures combinant sélection UCB ou élimination par phases avec bornes LIL, suites de confiance par mélange gaussien (`V2`), $e$-processus de paris séquentiels (`V3`) et seuillage progressif de Benjamini–Hochberg. Sur $330$ réplications Monte Carlo ($m = 12$) ainsi que quatre archives de mégastudies comportementales (`EFFORT`, `EXERCISE`, `PENN`, `WALMART`), l’allocation adaptative accélère fortement la détection tout en maintenant un $\operatorname{FDR}$ empirique $\le 0{,}022$ au niveau nominal $\delta = 0{,}05$.
tags: ["Bandits", "Inférence séquentielle", "Tests multiples", "Python"]
projectType: "Inférence statistique séquentielle"
code: "https://github.com/Chams22/bandit_approach_simulation"
report: "/uploads/bandit.pdf"
math: true
figures: ["bandit"]
preview: "bandit"
---

## 1. Formulation séquentielle et découplage échantillonnage / inférence

On considère $m$ bras de traitement de moyennes inconnues $\mu_1, \dots, \mu_m \in \mathbb{R}$ comparés à un niveau de référence $\mu_0$ (connu a priori ou estimé en ligne via un bras contrôle $c$). En partitionnant $[m]$ entre hypothèses nulles vraies $\mathcal{H}_0 = \{i \in [m] : \mu_i \le \mu_0\}$ et signaux positifs $\mathcal{H}_1 = \{i \in [m] : \mu_i > \mu_0\}$, un algorithme séquentiel choisit à chaque pas $t \ge 1$ un bras $I_t \in [m]$ et met à jour un ensemble croissant de découvertes $S_t \subseteq [m]$ visant à maximiser la puissance moyenne $\operatorname{TPR}(t)$ sous contrainte de contrôle du taux de fausses découvertes :

$$
\operatorname{FDR}(t) := \mathbb{E}\!\left[\frac{|S_t \cap \mathcal{H}_0|}{|S_t| \vee 1}\right] \le \delta,
\qquad
\operatorname{TPR}(t) := \mathbb{E}\!\left[\frac{|S_t \cap \mathcal{H}_1|}{|\mathcal{H}_1|}\right] \quad (\mathcal{H}_1 \neq \varnothing).
$$

Contrairement à la minimisation du regret cumulé — qui concentre les tirages sur l’unique meilleur bras $\arg\max_i \mu_i$ —, l’identification multiple redirige immédiatement le budget hors des bras déjà certifiés dans $S_t$ vers les candidats indécis proches de la frontière $\mu_0$. Quatre architectures sont implémentées et confrontées :

| Architecture | Politique d’allocation sur $[m] \setminus S_{t-1}$ | Inférence séquentielle anytime & décision BH |
|---|---|---|
| **JJ** (Référence) | Indice UCB à rayon empirique de type LIL | Inversion numérique de la frontière LIL $\implies p_{i,t}$ puis BH($\delta$) |
| **V2** (Normal-Mixture) | Indice UCB $\hat{\mu}_{i,n_i} + \phi(n_i, \delta/m, V_i, \rho)$ | $p$-valeur analytique Normal-Mixture (ou borne bi-échantillon `VAR`) + BH($\delta$) |
| **V3** ($e$-Processus) | Indice UCB à rayon Normal-Mixture | Richesse de pari prévisible $\mathcal{K}_{i,t}$ ($p_{i,t} = 1 / \sup_{s\le t}\mathcal{K}_{i,s}$) + BH($\delta$) |
| **SR** (Élimination) | Élimination cyclique par phases (Successive Rejects) | $p$-valeurs Normal-Mixture soumises à la règle BH($\delta$) |

## 2. Suites de confiance par mélange gaussien et régime bi-échantillon (`V2`)

Pour un bras $i$ observé $s = n_i(t)$ fois, de moyenne empirique $\hat{\mu}_{i,s}$ et d’accumulateur prédictif $V_{i,s} = \sum_{r=1}^s (X_{i,r} - \hat{\mu}_{i,r-1})^2$ ($\hat{\mu}_{i,0} = 0$), le mélange gaussien conjugué d’échelle $\rho > 0$ (Howard et al., 2021) fournit une frontière uniforme en temps explicite :

{{< statement kind="proposition" title="Rayon de confiance Normal-Mixture et $p$-valeur séquentielle analytique (V2)" >}}
Pour tout paramètre d’échelle $\rho > 0$ et tout niveau $\alpha \in (0,1)$, le rayon de confiance empirique par mélange gaussien s’écrit

$$
\phi(s, \alpha, V_s, \rho) = \frac{1}{s}\sqrt{2(V_s + \rho)\log\!\left(\frac{\sqrt{(V_s + \rho)/\rho}}{\alpha}\right)}.
$$

L’inversion exacte de la condition $\hat{\mu}_{i,s} - \mu_0 \ge \phi(s, \alpha, V_{i,s}, \rho)$ sur l’écart positif $d_{i,s} = (\hat{\mu}_{i,s} - \mu_0)_+$ fournit la $p$-valeur séquentielle fermée

$$
p_{i,s} = \min\!\left\{1,\ \sqrt{\frac{V_{i,s} + \rho}{\rho}}\,\exp\!\left(-\frac{s^2 d_{i,s}^2}{2(V_{i,s} + \rho)}\right)\right\} \quad (\text{avec } p_{i,s} = 1 \text{ dès que } d_{i,s} \le 0).
$$
{{< /statement >}}

Après tri $p_{(1)} \le \dots \le p_{(m)}$ à l’étape $t$, la procédure progressive (*step-up*) de Benjamini–Hochberg retient le plus grand préfixe $k^\star = \max\{1 \le k \le m : p_{(k)} \le \delta k / m\}$ et met à jour $S_t = S_{t-1} \cup \{(1), \dots, (k^\star)\}$.{{< sidenote id="bandit-two-sample" n="1" >}}Lorsque la moyenne du contrôle $\mu_c$ est estimée en ligne (régime `VAR`), `V2` additionne les incertitudes des deux échantillons via $\hat{\mu}_i - \hat{\mu}_c - \phi_i(\alpha_k/2) - \phi_c(\alpha_k/2) \ge 0$ au niveau $\alpha_k = \delta k / (m + 1)$ et rééchantillonne adaptativement le bras contrôle dès que son rayon domine celui des candidats actifs.{{< /sidenote >}}

{{< algorithm n="1" title="Échantillonnage adaptatif UCB et test BH Normal-Mixture (V2)" input="Tirages d’initialisation par bras, référence $\mu_0$, niveau cible $\delta \in (0,1)$." output="Suite croissante d’ensembles de découvertes $(S_t)_{t \ge 1}$." >}}
1. Initialiser $(n_i, \hat{\mu}_i, V_i)_{i=1}^m$ et calibrer $\rho = \operatorname{médiane}_{i : n_i \ge 2}\!\big(V_i / (n_i - 1)\big)$.
2. À chaque pas $t$, tirer parmi les bras non découverts $I_t \in \arg\max_{i \notin S_{t-1}} \big[\hat{\mu}_{i,n_i} + \phi(n_i, \delta/m, V_i, \rho)\big]$.
3. Observer $X_{I_t, n_{I_t}+1}$ et mettre à jour $(n_{I_t}, \hat{\mu}_{I_t}, V_{I_t})$ en temps $\mathcal{O}(1)$.
4. Calculer les $p$-valeurs via la Proposition 1, trier $p_{(1)} \le \dots \le p_{(m)}$, évaluer $k^\star = \max\{k : p_{(k)} \le \delta k / m\}$ et poser $S_t \leftarrow S_{t-1} \cup \{(1), \dots, (k^\star)\}$.
{{< /algorithm >}}

## 3. Laboratoire interactif : traces de mégastudies archivées et mécanique `V2`

La Figure 1 reconstruit exactement les fonctions en escalier de découvertes cumulées à partir des exécutions archivées du dépôt (`EFFORT`, `EXERCISE`, `PENN`, `WALMART`) sous référence connue et sous contrôle rééchantillonné (`VAR`). La Figure 2 expose conjointement les intervalles de confiance simultanés et le franchissement de la rampe de Benjamini–Hochberg $\delta k / m$.

{{< explorable "bandit" >}}

## 4. Résultats empiriques, hypothèses théoriques et contributions personnelles

Dans le protocole synthétique contrôlé ([rapport §5.1](/uploads/bandit.pdf#page=18) : $m = 12$ bras gaussiens dont $|\mathcal{H}_1| = 8$ et $|\mathcal{H}_0| = 4$, $\mu_0 = 0$, $\sigma = 0{,}5$, $\delta = 0{,}05$, horizon $T = 800$, $10$ tirages initiaux par bras, moyenné sur $330$ simulations), les quatre variantes respectent strictement le seuil nominal de FDR tandis que `V2` et `V3` atteignent la meilleure puissance :

| Variante | Politique d’allocation | Famille d’inférence | $\operatorname{TPR}(T)$ empirique | $\operatorname{FDR}(T)$ empirique ($\delta = 0{,}05$) |
|---|---|---|---:|---:|
| **JJ** | UCB LIL | Inversion numérique LIL + BH | $0.770$ | $0.002$ |
| **V2** | UCB Normal-Mixture | Formule analytique Normal-Mixture + BH | $0.831$ | $0.005$ |
| **V3** | UCB Normal-Mixture | $e$-processus de pari prévisible + BH | **$0.857$** | $0.022$ |
| **SR** | Successive Rejects | Formule analytique Normal-Mixture + BH | $0.706$ | $0.002$ |

Sur l’archive réelle `EFFORT` ($59$ bras identifiés à référence figée), l’allocation adaptative UCB découvre l’intégralité des $59$ bras dès le pas **$1\,950$** contre **$22\,301$** en allocation uniforme cyclique. Deux points méthodologiques encadrent l’interprétation théorique :
- **Sous-gaussianité et dépendance induite par le contrôle partagé :** La validité non asymptotique de la Proposition 1 repose sur un comportement sous-gaussien vis-à-vis du proxy de variance ; en mode bi-échantillon `VAR`, le partage d’un même bras contrôle $\hat{\mu}_c$ induit en outre une dépendance positive entre les statistiques de test.
- **Symétrie de calibration de $\rho$ :** Dans le code archivé (`bdff6ab`), la classe adaptative calibre automatiquement $\rho$ par la médiane initiale tandis que `UniformAlgo` conserve la valeur fournie ; isoler l’effet pur de l’allocation requiert de fixer $\rho$ à l’identique entre les deux politiques.

**Contributions personnelles vérifiées (historique `git` de `bandit_approach_simulation`) :** Au sein de notre trinôme, j’ai personnellement conçu et implémenté les suites de confiance Normal-Mixture, la $p$-valeur analytique et l’auto-calibration médiane de $\rho$ (`adaptative_algorithm_v2.py`), l’extension bi-échantillon à contrôle incertain et sa règle de tirage du contrôle (`VAR`), la correction de $\mathcal{F}_{t-1}$-prévisibilité des $e$-processus bi-échantillon (`V3`), la variante `Successive Rejects` (`SR`) ainsi que les expériences de sensibilité à la proportion de bras positifs.

## Références

- **Kevin Jamieson et Lalit Jain** (2018), [*A Bandit Approach to Multiple Testing with False Discovery Control*](https://arxiv.org/abs/1809.02235), Advances in Neural Information Processing Systems (NeurIPS), 31.
- **Steven R. Howard, Aaditya Ramdas, Jon McAuliffe et Jasjeet Sekhon** (2021), *Time-uniform, nonparametric, nonasymptotic confidence sequences*, The Annals of Statistics, 49(2), pp. 1055–1080.
- **Dépôt et rapport complet :** [`Chams22/bandit_approach_simulation`](https://github.com/Chams22/bandit_approach_simulation/tree/bdff6ab960ac0bbab47daa2f1aa5389400b7994f/backend) (commit `bdff6ab`) et [rapport de recherche M1 (PDF)](/uploads/bandit.pdf).
