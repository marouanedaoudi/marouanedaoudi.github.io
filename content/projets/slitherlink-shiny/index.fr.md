---
title: "Résoudre le Slitherlink en R"
summary: "J’ai écrit un solveur de Slitherlink en R. L’interface Shiny permet de suivre le raisonnement du solveur, y compris les choix qu’il doit ensuite défaire."
description: "J’ai écrit un solveur de Slitherlink en R. L’interface Shiny permet de suivre le raisonnement du solveur, y compris les choix qu’il doit ensuite défaire."
abstract: "Une grille peut respecter tous les chiffres et contenir deux boucles. C’est le cas qui oblige à vérifier la connexité en plus des règles locales."
date: 2026-03-31
lastmod: "2026-12-31"
weight: 5
tier: "archive"
period: "2026"
paperAuthors: "Marouane Daoudi"
paperContext: "Université de Montpellier · Algorithmique discrète & ingénierie R · 2026"
tags: ["R", "Shiny", "Satisfaction de contraintes", "Backtracking"]
math: true
figures: ["slitherlink"]
code: "https://github.com/marouanedaoudi/slitherlink-shiny"
docs: "https://marouanedaoudi.github.io/slitherlink-shiny/"
projectType: "Algorithmique en R"
preview: "slitherlink"
---

## 1. Les coups forcés

Une case porte le chiffre 3. Deux côtés sont tracés et un troisième est barré. On peut tracer le dernier sans chercher à deviner où passera la boucle.

Plus généralement, si la case porte l’indice $c$, avec $d$ côtés tracés et $u$ encore libres, il faut que

$$d\le c\le d+u.$$

Si $d=c$, on barre les côtés libres. Si $d+u=c$, on les trace tous. Aux sommets, on raisonne de même en imposant un degré final de zéro ou deux. Chaque coup peut en entraîner d’autres sur les cases voisines. Le solveur reprend ces règles jusqu’à ce qu’elles ne changent plus la grille.

{{< explorable "slitherlink" >}}

## 2. Quand il faut choisir

Sur `medium_4x4`, les règles locales finissent par laisser plusieurs possibilités. Pour choisir une arête, je donne la priorité aux cases où la marge $u-(c-d)$ est la plus petite. Le solveur essaie de tracer l’arête. Si cette branche échoue, il revient sur sa décision et la barre.

## 3. Une seule boucle

{{< plate "euler" >}}
Sur le dessin de Königsberg, comptez les ponts qui touchent l’île A. Il y en a cinq. Les trois autres régions en ont chacune trois. [En 1736, Euler](https://algs4.cs.princeton.edu/lectures/keynote/41UndirectedGraphs.pdf#page=68) étudie la possibilité de franchir chaque pont une seule fois.

À chaque arrivée correspond un départ, sauf éventuellement aux deux extrémités du parcours. Seules deux régions au plus peuvent donc avoir un degré impair. Ici, les quatre l’ont.
{{< /plate >}}

Au Slitherlink, on choisit les arêtes. Imposer un degré de zéro ou deux à chaque sommet garantit que les arêtes tracées forment des cycles disjoints. Dessinez deux carrés séparés et la règle est satisfaite. Dans [le validateur](https://github.com/marouanedaoudi/slitherlink-shiny/blob/a64660ef4eecb22d16721c3a4b8065c041c140ea/R/validation.R#L56), je pars donc d’une arête tracée et vérifie par un parcours en largeur que je peux atteindre toutes les autres. Une grille sans arête est rejetée.

`solve_grid()` s’arrête à la première solution. Pour vérifier l’unicité, j’utilise `count_solutions(grid, max = 2)`. Une seconde solution suffit à conclure. Pour affirmer que la première est unique, en revanche, il faut épuiser la recherche.
