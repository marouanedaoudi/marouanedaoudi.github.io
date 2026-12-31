---
title: "Échantillonnage adaptatif et tests multiples"
short: "Plusieurs traitements, un témoin commun"
summary: "Nous avons comparé quatre règles de tirage et de test. Je me suis occupé en particulier du cas où il faut estimer la moyenne du témoin."
description: "Nous avons comparé quatre règles de tirage et de test. Je me suis occupé en particulier du cas où il faut estimer la moyenne du témoin."
abstract: "Quand plusieurs traitements partagent un témoin, un tirage du témoin renseigne sur tous les écarts à la fois. À quel moment vaut-il mieux l’observer à nouveau plutôt que de tirer un bras de traitement ?"
date: "2026-04-01"
lastmod: "2026-12-31"
weight: 3
period: "2025–2026"
paperAuthors: "Marouane Daoudi, Ines Bahraoui, Chams-Eddine Bouaziz"
paperContext: "Université de Montpellier · Encadrement : Adrien Nguyen-Huu & Luka Boisgibault · 2025–2026"
tags: ["Bandits", "Inférence séquentielle", "Tests multiples", "Python"]
projectType: "Statistique séquentielle"
code: "https://github.com/Chams22/bandit_approach_simulation"
report: "/uploads/bandit.pdf"
math: true
figures: ["bandit"]
preview: "bandit"
---

## 1. Quel bras tirer ensuite ?

Supposons que trois traitements aient chacun été observés dix fois, et le témoin deux fois. Pour des échantillons indépendants de variance unitaire et des effectifs fixés, la variance de chaque différence de moyennes vaut

$$
\operatorname{Var}(\bar X_i-\bar X_0)=\frac{1}{n_i}+\frac{1}{n_0}.
$$

Un tirage supplémentaire du témoin réduit **les trois variances** de $1/2-1/3=1/6$ chacune. Un tirage sur le premier traitement réduit une seule variance de $1/10-1/11=1/110$. Ce calcul à effectifs fixes explique pourquoi j’ai ajouté une règle de tirage du témoin.

On cherche tous les bras dont la moyenne dépasse $\mu_0$. À budget fixé, chaque tirage sur un bras déjà identifié laisse un tirage de moins pour les cas proches du seuil. On sépare donc deux décisions. Une borne supérieure de confiance guide le prochain tirage. Une règle de tests multiples détermine quels bras rejoignent l’ensemble des découvertes $S_t$.

Posons $H_0=\{i:\mu_i\le\mu_0\}$ et $H_1=\{i:\mu_i>\mu_0\}$. En simulation, on connaît les deux ensembles et on peut estimer

{{< equations >}}
$$\operatorname{FDR}(t)=\mathbb E\left[\frac{|S_t\cap H_0|}{\max(1,|S_t|)}\right],$$
$$\operatorname{TPR}(t)=\mathbb E\left[\frac{|S_t\cap H_1|}{|H_1|}\right]\quad(|H_1|>0).$$
{{< /equations >}}



## 2. Inverser la borne

Dans la deuxième version (V2), j’ai remplacé une recherche de racine par une formule. Après $s$ observations d’un bras, posons $d=(\bar X_s-\mu_0)_+$ et $V_s=\sum_{r=1}^s(X_r-\bar X_{r-1})^2$, avec $\bar X_0=0$. Fixons $\rho>0$. En élevant au carré la borne du mélange gaussien, on peut isoler son niveau

$$
\begin{aligned}
 A&=V_s+\rho,\\
 s^2d^2 &\ge 2A\log\!\left(\frac{\sqrt{A/\rho}}{\alpha}\right),\\
 p_s&=\min\!\left(1,\sqrt{A/\rho}\,e^{-s^2d^2/(2A)}\right).
\end{aligned}
$$

On trie les $m$ scores et on prend le plus grand rang $k$ tel que $p_{(k)}\le\delta k/m$. Si aucun rang ne convient, on n’ajoute rien. Sinon, la règle de Benjamini–Hochberg retient les $k$ premiers bras.

Un détail de la [règle de Benjamini et Hochberg (1995)](https://doi.org/10.1111/j.2517-6161.1995.tb02031.x) est facile à manquer. Pour trois scores $(0{,}018\,;\,0{,}025\,;\,0{,}20)$ et $\delta=0{,}05$, le premier dépasse son seuil $0{,}0167$. Le deuxième passe sous $0{,}0333$. Le troisième échoue. On retient donc les deux premiers. S’arrêter au premier échec aurait écarté les trois.

L’inversion est algébrique. Pour justifier la validité à tout temps d’arrêt, il faudrait aussi justifier l’emploi de la variance empirique et l’estimation de $\rho$ sur les premiers tirages. Le partage d’un bras témoin crée une dépendance entre tests. Le cumul des rejets successifs demande lui aussi un argument de contrôle du FDR.

## 3. Relire une trajectoire

Dans l’archive EFFORT à référence fixe, le tirage adaptatif atteint 59 découvertes au pas 1 950. Le tirage uniforme y arrive au pas 22 301. Ces nombres décrivent une seule trajectoire. La vue *Décision* montre le calcul du seuil sur un exemple distinct.

{{< explorable "bandit" >}}

## 4. Ce que montrent les simulations

Nous avons simulé 330 trajectoires avec douze bras gaussiens, dont huit de moyenne positive, un écart type de $0{,}5$ et dix tirages initiaux par bras. À l’horizon $T=800$ et au niveau nominal $\delta=0{,}05$, V3 présente à la fois la puissance et le taux de fausses découvertes observés les plus élevés.

| Méthode | Tirages | TPR | FDR |
|---|---|---:|---:|
| JJ | LIL-UCB | 0.770 | 0.002 |
| V2 | UCB | 0.831 | 0.005 |
| V3 | UCB | 0.857 | 0.022 |
| SR | Successive Rejects | 0.706 | 0.002 |

J’ai aussi implémenté la comparaison à deux échantillons et la règle de tirage du témoin, corrigé les mises de V3 pour que chacune ne dépende que des observations passées et testé Successive Rejects. Je referais la comparaison de V2 au tirage uniforme à $\rho$ identique. La version adaptative l’estime par la médiane des variances initiales, la version uniforme conserve la valeur fournie.

## Références

- **Kevin Jamieson et Lalit Jain** (2018), [*A Bandit Approach to Multiple Testing with False Discovery Control*](https://arxiv.org/abs/1809.02235), Advances in Neural Information Processing Systems (NeurIPS), 31.
- **Steven R. Howard, Aaditya Ramdas, Jon McAuliffe et Jasjeet Sekhon** (2021), *Time-uniform, nonparametric, nonasymptotic confidence sequences*, The Annals of Statistics, 49(2), pp. 1055–1080.
- **Dépôt et rapport complet :** [`Chams22/bandit_approach_simulation`](https://github.com/Chams22/bandit_approach_simulation/tree/bdff6ab960ac0bbab47daa2f1aa5389400b7994f/backend) (commit `bdff6ab`) et [rapport de recherche M1 (PDF)](/uploads/bandit.pdf).
