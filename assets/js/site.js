(function () {
  "use strict";
  var fr = document.body.dataset.lang === "fr";
  var theme = document.querySelector("[data-theme-toggle]");
  if (theme) {
    theme.hidden = false;
    var label = theme.querySelector("[data-theme-label]");
    function setThemeState() {
      var dark = document.documentElement.dataset.theme === "dark";
      theme.setAttribute("aria-pressed", String(dark));
      var themeColor = document.querySelector('meta[name="theme-color"]');
      if (themeColor) themeColor.content = getComputedStyle(document.documentElement).getPropertyValue("--paper").trim();
      if (label) label.textContent = dark ? (fr ? "Papier" : "Paper") : (fr ? "Sombre" : "Dark");
      theme.setAttribute("aria-label", dark ? (fr ? "Passer au thème papier clair" : "Switch to light paper theme") : (fr ? "Passer au thème sombre" : "Switch to dark theme"));
    }
    setThemeState();
    theme.addEventListener("click", function () {
      var next = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
      document.documentElement.dataset.theme = next;
      try { localStorage.setItem("md-theme", next); } catch (e) {}
      setThemeState();
      window.dispatchEvent(new CustomEvent("md-theme-change", { detail: { theme: next } }));
    });
  }

  var print = document.querySelector("[data-print]");
  if (print) { print.hidden = false; print.addEventListener("click", function () { window.print(); }); }

  function renderAllMath(root) {
    if (typeof window.renderMathInElement !== "function") return;
    window.renderMathInElement(root || document.body, {
      delimiters: [
        { left: "$$", right: "$$", display: true },
        { left: "\\[", right: "\\]", display: true },
        { left: "$", right: "$", display: false },
        { left: "\\(", right: "\\)", display: false }
      ],
      ignoredTags: ["script", "noscript", "style", "textarea", "pre", "code"],
      throwOnError: false,
      trust: false,
      strict: "ignore",
      macros: { "\\_": "_" }
    });
  }
  window.renderSiteMath = renderAllMath;
  renderAllMath(document.body);

  function normalize(text) { return String(text).normalize("NFD").replace(/[\u0300-\u036f]/g, "").toLowerCase(); }
  var noteQuery = document.getElementById("note-query");
  if (noteQuery) {
    noteQuery.closest(".note-filter").hidden = false;
    var notes = Array.from(document.querySelectorAll("[data-note]"));
    var noteCount = document.getElementById("note-count");
    function filterNotes() {
      var tokens = normalize(noteQuery.value).trim().split(/\s+/).filter(Boolean);
      var count = 0;
      notes.forEach(function (note) {
        note.hidden = !tokens.every(function (word) { return normalize(note.dataset.note).includes(word); });
        if (!note.hidden) count++;
      });
      noteCount.textContent = count ? count + (count === 1 ? " note" : " notes") : (fr ? "Aucune note correspondante." : "No matching notes.");
    }
    noteQuery.addEventListener("input", filterNotes);
    filterNotes();
  }

  var dialog = document.getElementById("site-search");
  var open = document.querySelector("[data-search-open]");
  if (!dialog || !open || typeof dialog.showModal !== "function") return;
  open.hidden = false;
  var input = document.getElementById("search-input");
  var results = document.getElementById("search-results");
  var status = document.getElementById("search-status");
  var index = null;
  var pending = null;
  var lastFocus = null;
  function renderResults() {
    if (!index) return;
    var tokens = normalize(input.value).trim().split(/\s+/).filter(Boolean);
    results.replaceChildren();
    if (!tokens.length) { status.textContent = fr ? "Recherchez un article, un théorème ou un concept." : "Search articles, theorems or concepts."; return; }
    var matches = index.map(function (page) {
      var title = normalize(page.title);
      var text = normalize(page.title + " " + page.description + " " + page.text);
      var match = tokens.every(function (word) { return text.includes(word); });
      var score = tokens.reduce(function (sum, word) { return sum + (title.includes(word) ? 10 : 1); }, 0);
      return { page: page, match: match, score: score };
    }).filter(function (item) { return item.match; }).sort(function (a, b) { return b.score - a.score; });
    status.textContent = matches.length ? (fr ? matches.length + (matches.length === 1 ? " résultat" : " résultats") : matches.length + (matches.length === 1 ? " result" : " results")) : (fr ? "Aucun résultat." : "No results.");
    matches.slice(0, 15).forEach(function (item) {
      var li = document.createElement("li");
      var link = document.createElement("a");
      link.href = item.page.url;
      link.textContent = item.page.title;
      li.appendChild(link);
      var description = document.createElement("p");
      description.textContent = item.page.description;
      li.appendChild(description);
      results.appendChild(li);
    });
  }
  function openSearch() {
    if (dialog.open) return;
    lastFocus = document.activeElement;
    dialog.showModal();
    input.focus();
    if (index) { renderResults(); return; }
    status.textContent = fr ? "Chargement…" : "Loading…";
    if (!pending) {
      pending = fetch(document.body.dataset.searchUrl).then(function (response) {
        if (!response.ok) throw new Error("Search unavailable");
        return response.json();
      }).then(function (data) { index = data; }).catch(function () {
        pending = null;
        status.textContent = fr ? "Recherche indisponible." : "Search unavailable.";
      });
    }
    pending.then(renderResults);
  }
  open.addEventListener("click", openSearch);
  input.addEventListener("input", renderResults);
  document.querySelector("[data-search-close]").addEventListener("click", function () { dialog.close(); });
  dialog.addEventListener("close", function () { if (lastFocus) lastFocus.focus(); });
  dialog.addEventListener("click", function (event) {
    if (event.target === dialog) {
      var r = dialog.getBoundingClientRect();
      if (event.clientX < r.left || event.clientX > r.right || event.clientY < r.top || event.clientY > r.bottom) dialog.close();
    }
  });
  document.addEventListener("keydown", function (event) {
    var typing = /INPUT|TEXTAREA|SELECT/.test(event.target.tagName) || event.target.isContentEditable;
    if (event.key === "/" && !typing && !event.ctrlKey && !event.metaKey && !event.altKey) {
      event.preventDefault();
      openSearch();
    }
  });
})();

// Map a pointer in SVG coordinates to the same control used by keyboard users.
// Client rectangles alone do not account for viewBox scaling or letterboxing.
window.scrubPlot = function (svg, range, valueAt) {
  let active;
  svg.classList.add('scrubbable');
  function move(event) {
    if (active !== event.pointerId) return;
    const point = new DOMPoint(event.clientX, event.clientY).matrixTransform(svg.getScreenCTM().inverse());
    const previous = range.value;
    range.value = valueAt(point.x, point.y);
    if (previous !== range.value || event.type === 'pointerdown') {
      range.dispatchEvent(new Event('input', {bubbles: true}));
    }
  }
  svg.addEventListener('pointerdown', event => {
    if (!event.isPrimary || event.button !== 0) return;
    active = event.pointerId;
    svg.setPointerCapture(active);
    move(event);
  });
  svg.addEventListener('pointermove', move);
  svg.addEventListener('lostpointercapture', () => { active = undefined; });
};
