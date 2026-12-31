(function () {
  'use strict';
  const article = document.querySelector('.research-article');
  if (!article) return;
  const body = article.querySelector('.article-body');
  const contents = article.querySelector('.contents');
  document.addEventListener('click', event => {
    if (!contents.contains(event.target) || event.target.closest('a')) contents.open = false;
  });
  document.addEventListener('keydown', event => {
    if (event.key === 'Escape' && contents.open) {
      contents.open = false;
      contents.querySelector('summary').focus();
    }
  });

  body.querySelectorAll('.margin-note').forEach(note => {
    const ref = document.getElementById(note.dataset.anchor);
    if (!ref) return;
    if (ref.previousElementSibling?.tagName === 'P') ref.previousElementSibling.appendChild(ref);
    ref.querySelector('a').addEventListener('click', () => { note.querySelector('details').open = true; });
  });
  function fitMath() {
    const formulas = body.querySelectorAll('.katex:not(.katex-display .katex)');
    formulas.forEach(el => el.classList.remove('katex-overflow'));
    const long = Array.from(formulas).filter(el => el.getBoundingClientRect().width > body.clientWidth);
    long.forEach(el => el.classList.add('katex-overflow'));
  }
  window.addEventListener('resize', fitMath);
  document.fonts.ready.then(fitMath);
  body.addEventListener('toggle', fitMath, true);

  for (const figure of article.querySelectorAll('.experiment')) {
    const buttons = figure.querySelectorAll('[data-switch]');
    const views = figure.querySelectorAll('[data-view]');
    function stopPlayback() {
      figure.querySelector('.fig-play-btn[aria-pressed="true"]')?.click();
    }
    function select(key) {
      stopPlayback();
      buttons.forEach(btn => btn.setAttribute('aria-pressed', btn.dataset.switch === key));
      views.forEach(view => { view.hidden = !view.dataset.view.split(' ').includes(key); });
    }
    function followAnchor() {
      const target = document.getElementById(location.hash.slice(1));
      const view = target?.closest('[data-view]');
      if (view && figure.contains(view)) {
        select(view.dataset.view.split(' ')[0]);
        figure.scrollIntoView();
      }
    }
    buttons.forEach(btn => btn.addEventListener('click', () => select(btn.dataset.switch)));
    select(buttons[0].dataset.switch);
    followAnchor();
    window.addEventListener('hashchange', followAnchor);
    // Re-select the same deep link even when the reader switched views in between.
    body.addEventListener('click', event => {
      const link = event.target.closest('a');
      if (link?.hash && link.hash === location.hash) {
        const target = document.getElementById(link.hash.slice(1));
        if (target && figure.contains(target)) {
          event.preventDefault();
          followAnchor();
        }
      }
    });
    new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) stopPlayback();
    }).observe(figure);
  }
})();
