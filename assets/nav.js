/* The navigation bar (assets/nav.css): Services, Markets and Contact open on hover or click; under 1280px the whole
   list folds into one menu where those three open as accordions. Escape and a click outside close everything. */
(function () {
  "use strict";
  var bar = document.querySelector("[data-sn]"); if (!bar) return;
  var small = window.matchMedia("(max-width: 1279px)"), hover = window.matchMedia("(hover: hover) and (pointer: fine)");
  var dds = Array.prototype.slice.call(bar.querySelectorAll(".sn-dd")), burger = bar.querySelector(".sn-burger"), t = 0;
  function set(dd, on) { dd.classList.toggle("open", on); dd.querySelector(".sn-a").setAttribute("aria-expanded", on ? "true" : "false"); }
  function closeAll(except) { dds.forEach(function (d) { if (d !== except) set(d, false); }); }
  dds.forEach(function (dd) {
    dd.querySelector(".sn-a").addEventListener("click", function (e) {
      e.stopPropagation(); var on = !dd.classList.contains("open"); if (!small.matches) closeAll(dd); set(dd, on);
    });
    dd.addEventListener("mouseenter", function () { if (small.matches || !hover.matches) return; clearTimeout(t); closeAll(dd); set(dd, true); });
    dd.addEventListener("mouseleave", function () { if (small.matches || !hover.matches) return; t = setTimeout(function () { set(dd, false); }, 180); });
  });
  function menu(on) {
    bar.classList.toggle("open", on); burger.setAttribute("aria-expanded", on ? "true" : "false");
    burger.setAttribute("aria-label", on ? "Close the menu" : "Open the menu"); document.documentElement.classList.toggle("sn-lock", on);
    if (!on) closeAll();
  }
  burger.addEventListener("click", function () { menu(!bar.classList.contains("open")); });
  document.addEventListener("click", function (e) { if (!small.matches && !bar.contains(e.target)) closeAll(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var o = bar.querySelector(".sn-dd.open"); closeAll(); if (o) o.querySelector(".sn-a").focus();
    if (bar.classList.contains("open")) { menu(false); burger.focus(); }
  });
  // following a link, or opening the booking form or the Golden Ticket, closes the menu
  bar.addEventListener("click", function (e) { if (e.target.closest("a[href], [data-book], [data-gt-open]")) { closeAll(); if (bar.classList.contains("open")) menu(false); } });
  (small.addEventListener ? small.addEventListener.bind(small, "change") : small.addListener.bind(small))(function () { menu(false); });
  // the panel photos load when the visitor reaches for the menu, or once the page has settled
  var got = false;
  function photos() {
    if (got) return; got = true;
    Array.prototype.forEach.call(bar.querySelectorAll("img[data-src]"), function (im) { im.src = im.getAttribute("data-src"); im.removeAttribute("data-src"); });
  }
  ["pointerover", "focusin", "touchstart"].forEach(function (ev) { bar.addEventListener(ev, photos, { passive: true, once: true }); });
  addEventListener("load", function () { setTimeout(function () { (window.requestIdleCallback || function (f) { f(); })(photos); }, 2500); });
  // the bright segment of the light tube: under the current page at rest, gliding under whatever the pointer is on
  var glide = bar.querySelector(".sn-glide");
  function light(el) {
    if (!glide) return;
    var at = el || bar.querySelector(".sn-a[aria-current]");
    if (!at || small.matches) { glide.classList.remove("on"); return; }
    var r = at.getBoundingClientRect(), o = bar.getBoundingClientRect(), pad = 10;
    glide.style.setProperty("--x", (r.left - o.left + pad) + "px"); glide.style.setProperty("--w", Math.max(8, r.width - pad * 2) + "px"); glide.classList.add("on");
    glide.classList.toggle("g", !!at.closest(".sn-calc")); glide.classList.toggle("b", !!at.closest(".sn-pp"));
  }
  Array.prototype.forEach.call(bar.querySelectorAll(".sn-list > li > .sn-a"), function (a) { a.addEventListener("pointerenter", function () { light(a); }); a.addEventListener("focus", function () { light(a); }); });
  bar.querySelector(".sn-list").addEventListener("pointerleave", function () { setTimeout(function () { var o = bar.querySelector(".sn-dd.open > .sn-a"); light(o); }, 200); });
  addEventListener("resize", function () { light(bar.querySelector(".sn-dd.open > .sn-a")); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { light(); }); else light();
  // money falls through the Price Calculator's part of the bar: place, start, speed, size, strength; the last few join in on hover
  var calc = bar.querySelector(".sn-calc");
  if (calc) {
    var rain = document.createElement("span"); rain.className = "sn-rain"; rain.setAttribute("aria-hidden", "true");
    [[3, .2, 3.6, 1, .95], [18, 2.5, 4.6, .7, .6], [33, 3.2, 3.9, .92, .85], [47, 1.3, 4.9, .66, .55], [60, 2.6, 3.5, 1.04, .95], [73, .5, 4.4, .74, .7], [86, 1.7, 3.8, .9, .9], [11, 3, 3.6, .84, 1, 1], [40, .9, 3.1, 1.08, 1, 1], [55, 2.1, 3.3, .96, 1, 1], [80, .3, 2.9, 1.12, 1, 1]].forEach(function (n, k) {
      var i = document.createElement("i"), s = i.style; if (n[5]) i.className = "x";
      s.setProperty("--l", n[0] + "%"); s.setProperty("--d", -n[1] + "s"); s.setProperty("--t", n[2] + "s"); s.setProperty("--s", n[3]); s.setProperty("--o", n[4]); s.setProperty("--y", 6 + (k * 23) % 58 + "px"); if (n[5]) s.removeProperty("--o"); rain.appendChild(i);
    });
    calc.insertBefore(rain, calc.firstChild);
  }
  // the Golden Ticket: the printed ticket (assets/nav/golden-ticket.webp), drawn slice by slice so it ripples like a flag held at its stub end
  (function () {
    var gt = bar.querySelector(".sn-gt"), small2 = gt && gt.querySelector("small"); if (!gt || !small2 || !window.HTMLCanvasElement) return;
    var cv = document.createElement("canvas"), g = cv.getContext("2d"), art = new Image(), flat = document.createElement("canvas"), f = flat.getContext("2d"), W, H, D, gust = 0, last = 0, still = matchMedia("(prefers-reduced-motion: reduce)");
    if (!g || !f) return; cv.className = "sn-gt-cv"; cv.setAttribute("aria-hidden", "true");
    // the ticket laid flat, with whatever its small line says right now
    function print() {
      D = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); W = Math.round(gt.offsetWidth * D); H = Math.round(gt.offsetHeight * D); if (!W) return;
      cv.width = W + 16 * D; cv.height = H + 24 * D; flat.width = W; flat.height = H; f.imageSmoothingQuality = "high"; f.drawImage(art, 0, 0, W, H);
      var px = H * .192, t = small2.textContent.trim().toUpperCase(), max = W * .565; f.fillStyle = "#ffe9a8"; f.textAlign = "center"; f.textBaseline = "middle";
      do { f.font = "700 " + px + "px Barlow, sans-serif"; if ("letterSpacing" in f) f.letterSpacing = (px * .05).toFixed(1) + "px"; px *= .95; } while (f.measureText(t).width > max && px > 6);
      f.fillText(t, W * .604, H * .732);
    }
    function wave(ms) {
      var s = still.matches ? 1.9 : ms / 1000, x, n = 2, amp, y, slope, k = 5.4 / W, lift = (1 + gust * .8) * D, ox = 8 * D, oy = 12 * D;
      g.clearRect(0, 0, cv.width, cv.height);
      for (x = 0; x < W; x += n) {
        amp = lift * (.35 + 2.15 * x / W); y = amp * (Math.sin(x * k * 1.55 - s * 2.5) + .34 * Math.sin(x * k * 3.1 - s * 3.7 + 1));
        g.drawImage(flat, x, 0, n, H, ox + x, oy + y, n + .6, H);
      }
      // light: slopes facing up catch it, slopes facing down lose it
      g.globalCompositeOperation = "source-atop";
      for (x = 0; x < W; x += n) {
        slope = Math.cos(x * k * 1.55 - s * 2.5) + .7 * Math.cos(x * k * 3.1 - s * 3.7 + 1); amp = .35 + .65 * x / W;
        g.fillStyle = slope < 0 ? "rgba(255,250,222," + (-slope * .3 * amp).toFixed(3) + ")" : "rgba(48,28,0," + (slope * .3 * amp).toFixed(3) + ")"; g.fillRect(ox + x, 0, n, cv.height);
      }
      g.globalCompositeOperation = "source-over";
    }
    function run(ms) {
      requestAnimationFrame(run); if (still.matches || document.hidden || ms - last < 32) return;
      last = ms; gust += ((gt.matches(":hover") ? 1 : 0) - gust) * .06; wave(ms);
    }
    art.onload = function () {
      function go() { print(); wave(0); gt.appendChild(cv); gt.classList.add("art"); requestAnimationFrame(run); }
      if (document.fonts && document.fonts.load) document.fonts.load("700 12px Barlow").then(go, go); else go();
      new MutationObserver(function () { print(); wave(last); }).observe(small2, { childList: true, characterData: true, subtree: true });
      addEventListener("resize", function () { print(); wave(last); });
    };
    var here = document.querySelector('script[src*="assets/nav.js"]'); art.src = (here ? here.src.replace(/nav\.js.*$/, "") : "assets/") + "nav/golden-ticket.webp";
  })();
  var was = null;
  function onScroll() { var s = window.scrollY > 8; if (s !== was) { was = s; bar.classList.toggle("scrolled", s); } }
  addEventListener("scroll", onScroll, { passive: true }); onScroll();
})();
