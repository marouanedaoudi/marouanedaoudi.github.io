---
title: 'Propagation de contraintes discrètes et backtracking sur graphes grilles planaires'
date: 2026-03-31
lastmod: "2026-12-31"
weight: 5
tier: "archive"
period: "2026"
description: "Package R personnel implémentant la propagation locale de contraintes par point fixe, la recherche par backtracking à slack minimal, la validation de cycle unique par BFS et une application Shiny."
summary: 'Propagation de contraintes, backtracking à slack minimal et validation topologique de cycle unique par BFS en R/Shiny.'
cardLatexSummary: 'Solveur exact de satisfaction de contraintes sur arêtes de grille planaire $e \in \{-1, 0, +1\}^E$ combinant propagation locale par point fixe, branchement à slack minimal, élagage des sous-boucles prématurées et validation globale par parcours en largeur (BFS).'
authorsNote: 'Marouane Daoudi · Package R personnel & interface Shiny (slitherlink-shiny)'
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Algorithmique discrète & ingénierie R · 2026"
abstract: |
  Slitherlink est un problème NP-complet de satisfaction de contraintes sur graphe grille planaire consistant à identifier un unique cycle élémentaire fermé $C \subseteq E$ sur un réseau $n \times m$ respectant des indices d’incidence $c_{ij} \in \{0,1,2,3\}$. Les contraintes locales de degré ($\deg_C(v) \in \{0, 2\}$) ne permettant pas de distinguer une courbe de Jordan unique d’une union disjointe de cycles, nous concevons en R (`slitherlink-shiny`) un solveur exact couplant propagation locale par point fixe, retour sur trace guidé par le slack minimal et élagage topologique par parcours en largeur (BFS), accompagné d’un compteur d’unicité (`count_solutions`) et d’une interface Shiny.
tags: ["R", "Shiny", "Satisfaction de contraintes", "Backtracking"]
math: true
figures: ["slitherlink"]
code: "https://github.com/marouanedaoudi/slitherlink-shiny"
docs: "https://marouanedaoudi.github.io/slitherlink-shiny/"
projectType: "Algorithmique discrète & package R"
preview: "slitherlink"
---

## 1. Modélisation sur graphe grille et contrainte globale de connexité

Soit $G = (V, E)$ le graphe grille planaire d’un pavage $n \times m$, comportant $|V| = (n+1)(m+1)$ sommets et $|E| = (n+1)m + n(m+1)$ segments unitaires répartis entre arêtes horizontales $H \in \{-1, 0, +1\}^{(n+1)\times m}$ et verticales $V_{\mathrm{edge}} \in \{-1, 0, +1\}^{n\times (m+1)}$ (`+1` tracée, `-1` exclue, `0` libre). Étant donné des indices partiels $c_{ij} \in \{0,1,2,3\}$ sur $\mathcal{C} \subseteq [n]\times [m]$, une affectation valide $x \in \{-1, +1\}^E$ de sous-ensemble actif $E_+(x) = \{e \in E : x_e = +1\}$ doit vérifier conjointement :

$$
\begin{aligned}
\text{(Incidence cellule)} \quad & \sum_{e \in \partial(i,j)} \mathbf{1}_{\{x_e = +1\}} = c_{ij} && \forall (i,j) \in \mathcal{C}, \\
\text{(2-régularité)} \quad & \deg_{E_+(x)}(v) \in \{0, 2\} && \forall v \in V, \\
\text{(Cycle de Jordan unique)} \quad & G_+(x) = \big(V_+(x), E_+(x)\big) \text{ est non vide et connexe.}
\end{aligned}
$$

Les équations locales d’incidence et de degré $0$ ou $2$ caractérisent les *unions disjointes de cycles* ; l’exclusion des sous-boucles déconnectées requiert une vérification globale par parcours en largeur (BFS).{{< sidenote id="slitherlink-topology" n="1" >}}Dans [`R/validation.R`](https://github.com/marouanedaoudi/slitherlink-shiny/blob/a64660ef4eecb22d16721c3a4b8065c041c140ea/R/validation.R#L56), le validateur contrôle $E_+(x) \neq \varnothing$, vérifie $\deg_{E_+}(v) = 2$ sur $V_+$ et parcourt $G_+(x)$ par BFS pour certifier $|V_{\mathrm{visités}}| = |V_+|$.{{< /sidenote >}}

## 2. Propagation par point fixe et branchement à slack minimal

Pour toute cellule $(i,j) \in \mathcal{C}$ ayant $d_{ij}$ côtés tracés et $u_{ij}$ côtés libres, et tout sommet $v \in V$ ayant $d_v$ arêtes tracées et $u_v$ arêtes libres, quatre règles de déduction exactes sont itérées jusqu’au point fixe :
1. **Saturation de cellule ($d_{ij} = c_{ij}$) :** exclure (`-1`) les $u_{ij}$ côtés encore libres.
2. **Nécessité de cellule ($d_{ij} + u_{ij} = c_{ij}$) :** tracer (`+1`) les $u_{ij}$ côtés libres.
3. **Plafond de degré ($d_v = 2$) :** exclure (`-1`) les autres arêtes incidentes à $v$.
4. **Prolongation forcée ($d_v = 1$ et $u_v = 1$) :** tracer (`+1`) l’unique arête libre incidente à $v$.

{{< algorithm title="Propagation par point fixe et backtracking (R/solver.R)" n="1" input="Matrice d’indices $c_{ij}$ et affectation partielle $x \in \{-1, 0, +1\}^E$." output="Premier cycle valide $x^\star \in \{-1, +1\}^E$, ou $\varnothing$." >}}
1. Appliquer cycliquement les règles cellules (1–2) et sommets (3–4) jusqu’à stationnarité ou contradiction ($d_{ij} > c_{ij}$, $d_{ij} + u_{ij} < c_{ij}$, $d_v > 2$ ou composante fermée de degré 2 contenant strictement moins de $|E_+(x)|$ arêtes).
2. En cas de contradiction, élaguer et renvoyer $\varnothing$ ; si tous les indices et la connexité BFS sont satisfaits, renvoyer $x$.
3. Choisir une arête libre $e^\star$ minimisant le slack $s_{ij} = u_{ij} - (c_{ij} - d_{ij}) \ge 0$.
4. Explorer récursivement $x[e^\star \leftarrow +1]$ ; en cas d’échec, restaurer l’état et explorer $x[e^\star \leftarrow -1]$.
{{< /algorithm >}}

## 3. Trace interactive du solveur

La Figure 1 exécute dans le navigateur le portage exact de `R/solver.R` sur les grilles du package (`medium_4x4` illustre le branchement et le retour sur trace avant fermeture du cycle solution).

{{< explorable "slitherlink" >}}

## 4. Garantie d’unicité et architecture du package

Tandis que `solve_grid()` s’arrête dès la première boucle valide, le générateur aléatoire de grilles invoque un énumérateur borné `count_solutions(grid, max = 2)` qui poursuit l’exploration après une première solution et s’interrompt dès la découverte d’un second cycle distinct, certifiant ainsi l’unicité ($|\mathcal{X}_{\mathrm{valide}}| = 1$) sans parcourir tout l’arbre combinatoire. L’ensemble du code R, la documentation `pkgdown` et l’application Shiny sont publiés dans [`slitherlink-shiny`](https://github.com/marouanedaoudi/slitherlink-shiny/tree/a64660ef4eecb22d16721c3a4b8065c041c140ea) (commit `a64660ef`).
