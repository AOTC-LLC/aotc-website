/* Types of billboard trucks: how much of a sign people can read as it goes by. The strip shows the exact stretch where the
   side faces the viewer at 45 degrees or better (twice the distance), and the truck crosses it in real time.
   Without this file the table under it still answers the question. Nothing typed here leaves the page. */
(function () {
  "use strict";
  var box = document.querySelector(".pb"); if (!box) return;
  var $ = function (q) { return box.querySelector(q); }, f = $("form"), svg = $("svg"), rig = $(".rig"), man = $(".man"), big = $(".pb-big"), p = $(".pb-big p"), out = $(".pb-n"), book = $("[data-book]"), W = 960, G = 262;
  /* sign width and height in feet; AOTC's LED side is its real size, the others are examples */
  var T = { led: { n: "LED billboard truck", w: 11.76, h: 6.3, c: 12.6 }, still: { n: "static billboard truck", w: 14, h: 7, c: 12.6 }, van: { n: "billboard van", w: 7, h: 4, c: 8.4 }, bike: { n: "ad bike", w: 4, h: 5, c: 6 } };
  var cv = document.createElement("canvas").getContext("2d"), fam = getComputedStyle(p).fontFamily, raf = 0, calm = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches, st = {};
  /* the biggest lettering that fits: try 1 to 5 lines */
  function fit(words, w, h) {
    cv.font = "800 100px " + fam; var best = { s: 0, l: [words] }, sp = cv.measureText(" ").width, ws = words.map(function (x) { return cv.measureText(x).width; });
    for (var n = 1; n <= Math.min(5, words.length); n++) {
      var lo = Math.max.apply(null, ws), hi = ws.reduce(function (a, b) { return a + b + sp; }, 0), k, l;
      var wrap = function (m) { var r = [[]], x = 0; words.forEach(function (o, i) { if (r[r.length - 1].length && x + sp + ws[i] > m) { r.push([]); x = 0; } x += (r[r.length - 1].length ? sp : 0) + ws[i]; r[r.length - 1].push(o); }); return r; };
      for (k = 0; k < 18; k++) { var mid = (lo + hi) / 2; if (wrap(mid).length > n) lo = mid; else hi = mid; }
      l = wrap(hi + .5); var s = Math.min(w * .9 / hi * 100, h * .86 / l.length / 1.08); if (s > best.s) best = { s: s, l: l };
    }
    return best;
  }
  function one(x, w) { return x + " " + w + (x === 1 ? "" : "s"); }
  function light(k) { [].forEach.call(p.querySelectorAll("span"), function (s, i) { s.classList.toggle("on", i < k); }); }
  function place(x) { rig.setAttribute("transform", "translate(" + x.toFixed(1) + " " + G + ") scale(" + st.k + ")"); }
  function run() {
    cancelAnimationFrame(raf); var mid = W / 2, t0 = 0; if (!st.v || calm) { place(mid); light(st.read); return; }
    var px = st.v * st.k, lead = 13 * st.k, wait = lead / px; light(0);
    raf = requestAnimationFrame(function go(now) {
      if (!t0) t0 = now; var t = (now - t0) / 1000, x = -lead + px * t; if (x > W + lead) { place(mid); light(st.read); return; }
      place(x); light(Math.max(0, Math.min(st.read, Math.floor((t - wait) / .5)))); raf = requestAnimationFrame(go);
    });
  }
  function show(e) {
    var ty = f.truck.value, c = T[ty], d = +f.far.value, mph = +f.speed.value, night = f.light.value === "night", words = (f.msg.value.trim() || "Grand opening Saturday").replace(/\s+/g, " ").split(" "), n = words.length;
    var a = fit(words, c.w, c.h), inch = a.s * .72 * 12, ok = Math.round(inch * 10 / 5) * 5, sec = mph ? 2 * d / (mph * 5280 / 3600) : 0, time = mph ? Math.floor(sec / .5 + .02) : 999, dark = night && ty !== "led", small = d > ok;
    st = { k: W / (2 * d), v: mph * 5280 / 3600, read: dark || small ? 0 : Math.min(n, time) };
    box.classList.toggle("night", night); [].forEach.call(rig.children, function (g) { g.style.display = g.getAttribute("data-t") === ty ? "" : "none"; });
    var g = rig.querySelector('[data-t="' + ty + '"]'), old = g.querySelectorAll("text"), cy = +g.getAttribute("data-y"), i; for (i = 0; i < old.length; i++) g.removeChild(old[i]);
    a.l.forEach(function (l, j) { var t = document.createElementNS("http://www.w3.org/2000/svg", "text"); t.setAttribute("font-size", a.s.toFixed(3)); t.setAttribute("font-family", fam); t.setAttribute("x", g.getAttribute("data-x")); t.setAttribute("y", (cy + (j - (a.l.length - 1) / 2) * a.s * 1.08 + a.s * .35).toFixed(3)); t.textContent = l.join(" "); g.appendChild(t); });
    man.setAttribute("transform", "translate(" + W * .86 + " " + (G - 2) + ") scale(" + st.k + ")");
    big.className = "pb-big" + (ty === "led" ? " led" : dark ? " dark" : ""); big.style.aspectRatio = c.w + "/" + c.h; big.style.maxWidth = ty === "bike" ? "300px" : "";
    p.style.fontSize = (a.s / c.w * 100).toFixed(2) + "cqw"; p.innerHTML = ""; a.l.forEach(function (l) { var r = document.createElement("div"); l.forEach(function (o, j) { if (j) r.appendChild(document.createTextNode(" ")); var s = document.createElement("span"); s.textContent = o; r.appendChild(s); }); p.appendChild(r); });
    var head, say;
    if (dark) { head = "Hard to read after dark"; say = "A printed sign needs its own lights at night. Ask whether they’re included, or use a screen."; }
    else if (small) { head = "Too small from " + d + " feet"; say = "With " + one(n, "word") + " on a sign this size, the letters suit people up to about " + ok + " feet away. Use fewer words, a bigger sign or a closer street."; }
    else if (!mph) { head = "Time to read all of it"; say = "The sign is standing still, so people have as long as the light is red. This is where a second screen, a phone number or a QR code can work."; }
    else if (n <= time) { head = "They can read all " + one(n, "word").replace("all 1 word", "of it"); say = time - n > 1 ? "There’s time to spare. Use it for a bigger logo before you add more words." : "It just fits. Keep it this short."; if (n === 1) head = "They can read it"; }
    else { head = "Time for " + one(time, "word") + " of " + n; say = ty === "led" ? "Split it in two. An LED truck can show the first half on one screen, then the rest." : "Cut it to " + one(time, "word") + ", or run it where traffic slows down."; }
    out.querySelector(".big").textContent = head; out.querySelector(".say").textContent = say;
    var dd = out.querySelectorAll("dd"); dd[0].textContent = mph ? sec.toFixed(1) + " seconds" : "The whole red light"; dd[1].textContent = mph ? one(time, "word") : "All of them"; dd[2].textContent = "About " + Math.round(inch) + " inches, good to " + ok + " feet";
    out.querySelector(".go").hidden = !mph || calm; book.setAttribute("data-book", "Truck type: " + c.n);
    run();
  }
  f.addEventListener("input", show); f.addEventListener("change", show); f.addEventListener("submit", function (e) { e.preventDefault(); });
  out.querySelector(".go").addEventListener("click", run);
  box.classList.add("js"); show(); var seen = false;
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(show);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (r, o) { if (r[0].isIntersecting && !seen) { seen = true; o.disconnect(); run(); } }, { threshold: .4 }).observe(svg);
})();
