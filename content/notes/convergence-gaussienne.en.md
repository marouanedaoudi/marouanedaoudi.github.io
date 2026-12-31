---
title: "Weak and Lp Convergence of Centered Gaussian Sequences"
latexTitle: 'Weak and $L^p$ Convergence of Centered Gaussian Sequences'
date: 2025-02-14
tags: ["Gaussian", "Weak Convergence", "Uniform Integrability"]
math: true
summary: 'Closure of centered Gaussian laws $X_n \sim \mathcal{N}(0, \sigma_n^2)$ under weak convergence via $\varphi_{X_n}(t) = e^{-\sigma_n^2 t^2 / 2}$, and upgrade from $\xrightarrow{\mathbb{P}}$ to $L^p$ ($1 \le p < \infty$).'
description: "Weak and Lp convergence of centered Gaussian sequences via characteristic functions and higher-moment uniform integrability."
abstract: 'We prove that the family of centered Gaussian laws $\{\mathcal{N}(0, \sigma^2) : \sigma \ge 0\}$ (including the Dirac mass $\delta_0$) is closed under weak convergence by inverting characteristic functions $\varphi_{X_n}(t) = \exp(-\sigma_n^2 t^2/2)$ near the origin, and show via uniform integrability of higher Gaussian moments that convergence in probability upgrades automatically to convergence in $L^p$ for all $1 \le p < \infty$.'
paperContext: "Université de Montpellier · Characteristic Functions & Uniform Integrability"
lastmod: "2026-12-31"
subject: "Weak convergence"
figures: ["math-notes"]
mathFigure: "gaussian"
---

{{< statement kind="proposition" id="statement" >}}
Let $X_n\sim\mathcal N(0,\sigma_n^2)$ and suppose that $X_n$ converges in law to $X$.

1. Prove that $\sigma_n^2$ converges to a finite limit $\sigma^2$ and that $X\sim\mathcal N(0,\sigma^2)$, allowing the degenerate case $\sigma=0$.
2. If $X_n\to X$ in probability, prove convergence in $L^p$ for every finite $p\geq1$.
{{< /statement >}}

## Illustration

{{< explorable "math-notes" >}}

{{< proof-start >}}

## Convergence of the variances

The characteristic function of a centered Gaussian is

$$
\varphi_{X_n}(t)=\exp\!\left(-\frac{\sigma_n^2t^2}{2}\right).
$$


Convergence in law implies $\varphi_{X_n}(t)\to\varphi_X(t)$ for every $t\in\mathbb R$. In particular, $\varphi_X$ is real and nonnegative. Since $\varphi_X(0)=1$ and $\varphi_X$ is continuous at zero, we can choose $t_0\neq0$ sufficiently small that $\varphi_X(t_0)>0$.

{{< sidenote id="gaussian-1" n="1" >}}
A single $t_0\ne0$ with $\varphi_X(t_0)>0$ identifies the variance limit. Taking logarithms where the limit is zero would not establish a finite variance.
{{< /sidenote >}}

We can therefore take logarithms at this fixed $t_0$:

$$
\sigma_n^2=-\frac{2}{t_0^2}\log\varphi_{X_n}(t_0)
\longrightarrow
-\frac{2}{t_0^2}\log\varphi_X(t_0)=:\sigma^2<\infty.
$$


The limit is nonnegative. For every $t$, it follows that

$$
\varphi_X(t)=\lim_n\exp\!\left(-\frac{\sigma_n^2t^2}{2}\right)
=\exp\!\left(-\frac{\sigma^2t^2}{2}\right).
$$


Uniqueness of characteristic functions gives $X\sim\mathcal N(0,\sigma^2)$. If $\sigma=0$, then $X=0$ almost surely.

## From convergence in probability to Lᵖ

Fix $1\leq p<\infty$ and choose $q>p$. If $Z\sim\mathcal N(0,1)$, then $c_q:=\mathbb E|Z|^q<\infty$. The convergence of $\sigma_n^2$ implies $M:=\sup_n\sigma_n<\infty$, and hence

$$
\sup_n\mathbb E|X_n|^q=c_q\sup_n\sigma_n^q\leq c_qM^q<\infty.
$$


The limit $X$ is Gaussian as well, so $\mathbb E|X|^q<\infty$. Using
$|x-y|^q\leq2^{q-1}(|x|^q+|y|^q)$ gives

$$
\sup_n\mathbb E|X_n-X|^q<\infty.
$$


Thus the sequence $|X_n-X|^p$ is uniformly integrable. Since $X_n-X\to0$ in probability, the uniform-integrability criterion yields

{{< sidenote id="gaussian-2" n="2" >}}
The moment bound at order $q>p$ gives, for $K>0$, $\mathbb E[|X_n-X|^p\mathbf1_{|X_n-X|^p>K}]\le C K^{1-q/p}$. This upper bound vanishes uniformly in $n$.
{{< /sidenote >}}

$$
\mathbb E|X_n-X|^p\longrightarrow0.
$$


This proves $L^p$ convergence for every finite $p\geq1$. No independence assumption between the variables is needed.

{{< proof-end >}}
