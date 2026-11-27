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

  // Prefill lead form dropdowns from ?state=&industry= query params.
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
      prefill(form.querySelector("[name=industry]"), params.get("industry"));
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
