(function () {
  "use strict";

  // Mobile navigation
  var toggle = document.querySelector(".nav-toggle");
  var nav = document.getElementById("site-nav");
  if (toggle && nav) {
    toggle.addEventListener("click", function () {
      var open = toggle.getAttribute("aria-expanded") === "true";
      toggle.setAttribute("aria-expanded", String(!open));
      nav.classList.toggle("open", !open);
    });
  }

  // Shrink header after scrolling (class only changes when crossing the threshold)
  var header = document.querySelector(".site-header");
  if (header) {
    var scrolled = null;
    // Hysteresis: shrink after 64px, expand only near the top. The gap is larger than the
    // 32px the header loses, so scroll anchoring can't bounce it between states (no flicker).
    var update = function () {
      var y = window.scrollY;
      var s = scrolled ? y > 8 : y > 64;
      if (s !== scrolled) { scrolled = s; header.classList.toggle("is-scrolled", s); }
    };
    window.addEventListener("scroll", update, { passive: true });
    update();
  }

  // Reveal on scroll
  var els = document.querySelectorAll(".reveal");
  if ("IntersectionObserver" in window) {
    var io = new IntersectionObserver(function (entries) {
      entries.forEach(function (e) {
        if (e.isIntersecting) { e.target.classList.add("in"); io.unobserve(e.target); }
      });
    }, { rootMargin: "0px 0px -8% 0px" });
    els.forEach(function (el) { io.observe(el); });
  } else {
    els.forEach(function (el) { el.classList.add("in"); });
  }

  // Marquee pause/play (WCAG 2.2.2)
  document.querySelectorAll("[data-marquee-toggle]").forEach(function (btn) {
    var marquee = btn.closest(".marquee");
    btn.addEventListener("click", function () {
      btn.setAttribute("aria-pressed", String(marquee.classList.toggle("is-paused")));
    });
  });

  // Industries page: smart search (synonyms, prefixes, plurals and small typos)
  var searchForm = document.querySelector("[data-industry-search]");
  var grid = document.querySelector("[data-industry-grid]");
  if (searchForm && grid) {
    var input = searchForm.querySelector("input");
    var count = searchForm.querySelector(".industry-count");
    var empty = document.querySelector("[data-industry-empty]");
    var other = document.querySelector("[data-industry-other]");
    var STOP = { a: 1, an: 1, and: 1, the: 1, for: 1, of: 1, my: 1, i: 1, im: 1, am: 1, own: 1, run: 1, business: 1, company: 1, services: 1, service: 1, website: 1, websites: 1, site: 1, in: 1 };

    var norm = function (s) {
      return (s || "").toLowerCase().normalize("NFD").replace(/[̀-ͯ]/g, "")
        .replace(/&/g, " and ").replace(/['’]/g, "").replace(/[^a-z0-9]+/g, " ").trim();
    };
    // Crude stemmer so "plumbing", "plumber" and "plumbers" meet in the middle.
    var stem = function (w) {
      if (w.length <= 3) return w;
      return w.replace(/(ies)$/, "y").replace(/(ing|ers|er|es|s)$/, "") || w;
    };
    var words = function (s) {
      return norm(s).split(" ").filter(function (w) { return w && !STOP[w]; });
    };
    // Levenshtein distance, bailing out early once it exceeds max.
    var dist = function (a, b, max) {
      if (Math.abs(a.length - b.length) > max) return max + 1;
      var prev = [], cur, i, j;
      for (j = 0; j <= b.length; j++) prev[j] = j;
      for (i = 1; i <= a.length; i++) {
        cur = [i]; var rowMin = i;
        for (j = 1; j <= b.length; j++) {
          cur[j] = Math.min(prev[j] + 1, cur[j - 1] + 1, prev[j - 1] + (a[i - 1] === b[j - 1] ? 0 : 1));
          if (cur[j] < rowMin) rowMin = cur[j];
        }
        if (rowMin > max) return max + 1;
        prev = cur;
      }
      return prev[b.length];
    };
    // How well one query word matches one indexed word (0 = no match).
    var wordScore = function (q, w) {
      if (q === w) return 1;
      var qs = stem(q), ws = stem(w);
      if (qs === ws) return 0.95;
      if (q.length >= 2 && w.indexOf(q) === 0) return 0.85;         // prefix while typing
      if (qs.length >= 3 && ws.indexOf(qs) === 0) return 0.8;
      if (q.length >= 4 && w.indexOf(q) > 0) return 0.6;             // inside a compound word
      if (q.length >= 5 && w.length >= 4) {                          // forgive typos
        var max = q.length >= 8 ? 2 : 1;
        var d = dist(q, w, max);
        if (d <= max) return 0.7 - d * 0.1;
      }
      return 0;
    };

    var cards = Array.prototype.slice.call(grid.querySelectorAll(".card")).map(function (el, i) {
      var name = el.getAttribute("data-name") || "";
      var keys = (el.getAttribute("data-keywords") || "").split("|").filter(Boolean);
      return {
        el: el, i: i,
        nameN: norm(name), name: words(name),
        keysN: keys.map(norm), keys: words(keys.join(" "))
      };
    });

    var scoreCard = function (c, qn, qw) {
      // Whole-phrase hits count most ("dog groomer", "real estate").
      if (c.nameN.indexOf(qn) === 0) return 100;
      if ((" " + c.nameN).indexOf(" " + qn) > -1) return 90;      // starts a word in the name
      for (var k = 0; k < c.keysN.length; k++) if (c.keysN[k] === qn) return 85;
      for (k = 0; k < c.keysN.length; k++) if ((" " + c.keysN[k]).indexOf(" " + qn) > -1) return 70;
      // Otherwise every query word has to match somewhere; the weakest word sets the score.
      var total = 0;
      for (var q = 0; q < qw.length; q++) {
        var best = 0, groups = [[c.name, 60], [c.keys, 50]];
        for (var g = 0; g < groups.length; g++) {
          for (var w = 0; w < groups[g][0].length; w++) {
            var s = wordScore(qw[q], groups[g][0][w]) * groups[g][1];
            if (s > best) best = s;
          }
        }
        if (!best) return 0;
        total += best;
      }
      return total / qw.length;
    };

    var run = function () {
      var raw = input.value;
      var qn = norm(raw), qw = words(raw);
      var shown = 0;
      if (!qn) {
        cards.forEach(function (c) { c.el.hidden = false; c.el.style.order = ""; });
        count.textContent = "";
        if (empty) empty.hidden = true;
        if (other) other.hidden = false;
        return;
      }
      if (!qw.length) qw = qn.split(" ");
      cards.map(function (c) { return { c: c, s: scoreCard(c, qn, qw) }; })
        .sort(function (a, b) { return b.s - a.s || a.c.i - b.c.i; })
        .forEach(function (r, rank) {
          var match = r.s >= 15;
          r.c.el.hidden = !match;
          r.c.el.style.order = match ? rank : "";
          if (match) shown++;
        });
      count.textContent = shown
        ? shown + (shown === 1 ? " industry matches" : " industries match") + " “" + raw.trim() + "”"
        : "No industries match “" + raw.trim() + "”";
      if (empty) empty.hidden = shown > 0;
      if (other) other.hidden = shown === 0;
    };

    input.addEventListener("input", run);
    input.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { input.value = ""; run(); }
      if (e.key === "Enter") {
        e.preventDefault();
        var first = cards.filter(function (c) { return !c.el.hidden; })
          .sort(function (a, b) { return (+a.el.style.order || 0) - (+b.el.style.order || 0); })[0];
        if (first && input.value.trim()) first.el.click();
      }
    });
    var initial = new URLSearchParams(window.location.search).get("q");
    if (initial) { input.value = initial; }
    run();
  }

  // Prefill the lead form state dropdown from a ?state= query param.
  // Forms submit as plain HTML POSTs; no submit handling here (keeps Formspree's CAPTCHA working).
  var params = new URLSearchParams(window.location.search);
  function prefill(select, value) {
    if (!select || !value) return;
    for (var i = 0; i < select.options.length; i++) {
      if (select.options[i].text.toLowerCase() === value.toLowerCase() || select.options[i].value.toLowerCase() === value.toLowerCase()) {
        select.selectedIndex = i; return;
      }
    }
  }
  function prefillAll() {
    document.querySelectorAll("[data-lead-form]").forEach(function (form) {
      prefill(form.querySelector("[name=state]"), params.get("state"));
    });
  }
  prefillAll();

  // Clear forms when arriving via the back/forward button (e.g. "Go back" from Formspree),
  // whether the page comes from the bfcache (persisted) or the browser restores field values.
  window.addEventListener("pageshow", function (event) {
    var nav = performance.getEntriesByType && performance.getEntriesByType("navigation")[0];
    if (event.persisted || (nav && nav.type === "back_forward")) {
      document.querySelectorAll("form").forEach(function (form) { form.reset(); });
      prefillAll();
    }
  });
})();
