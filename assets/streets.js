/* The busiest-streets map (city pages). <div class="stm" data-streets="miami" data-city="Miami"> holds the canvas, a list of street
   buttons and the total. assets/streets/<city>.json: land and small streets, and every counted street with its vehicles per day. */
(function () {
  "use strict";
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  Array.prototype.forEach.call(document.querySelectorAll("[data-streets]"), function (root) {
    var $ = function (s) { return root.querySelector(s); }, city = root.getAttribute("data-city"), box = $(".stm-map"), cv = document.createElement("canvas"), tip = $(".stm-tip"), sum = $(".stm-sum b"), say = $(".stm-say"), cta = $(".stm-go"), clear = $(".stm-clear");
    var D = null, on = (root.getAttribute("data-on") || "").split("|").filter(Boolean), hot = null, base = null, cars = [], k = 1, dpr = 1, seen = false, last = 0, x = cv.getContext("2d"), btns = root.querySelectorAll("[data-st]"), sets = root.querySelectorAll("[data-set]");
    cv.setAttribute("aria-hidden", "true"); box.insertBefore(cv, box.firstChild);
    function num(n) { return n.toLocaleString("en-US"); }
    function street(n) { return D && D.s.filter(function (s) { return s.n === n; })[0]; }
    function tone(a) { var t = Math.min(1, Math.sqrt(a / 90000)), c = [[58, 40, 14], [196, 128, 20], [255, 226, 92]], i = t < .55 ? 0 : 1, f = i ? (t - .55) / .45 : t / .55; return "rgb(" + [0, 1, 2].map(function (j) { return Math.round(c[i][j] + (c[i + 1][j] - c[i][j]) * f); }).join(",") + ")"; }
    function thick(a) { return .9 + 5.6 * Math.sqrt(Math.min(a, 200000) / 200000); }
    function trace(c, p) { c.beginPath(); c.moveTo(p[0], p[1]); for (var i = 2; i < p.length; i += 2) c.lineTo(p[i], p[i + 1]); }
    function size() {
      if (!D) return; var w = box.clientWidth; if (!w) return; dpr = Math.min(2, window.devicePixelRatio || 1); k = w * dpr / D.w; cv.width = Math.round(w * dpr); cv.height = Math.round(D.h * k); draw();
    }
    function draw() {
      base = document.createElement("canvas"); base.width = cv.width; base.height = cv.height; var c = base.getContext("2d"), phone = box.clientWidth < 520, z = phone ? 1.75 : 1.15; c.scale(k, k); c.lineJoin = c.lineCap = "round";
      c.fillStyle = "#041326"; c.fillRect(0, 0, D.w, D.h); c.fillStyle = c.strokeStyle = "#1a1d25"; c.lineWidth = 2; D.land.forEach(function (p) { trace(c, p); c.fill(); c.stroke(); }); if (D.water) { c.fillStyle = "#0a2038"; D.water.forEach(function (p) { trace(c, p); c.fill(); }); }
      c.strokeStyle = "rgba(255,255,255,.09)"; c.lineWidth = z; D.base.forEach(function (p) { trace(c, p); c.stroke(); });
      c.globalAlpha = on.length ? .42 : 1; D.s.slice().reverse().forEach(function (s) { s.p.forEach(function (q) { trace(c, q[1]); c.strokeStyle = tone(q[0]); c.lineWidth = thick(q[0]) * z; c.stroke(); }); }); c.globalAlpha = 1;
      on.forEach(function (n) { var s = street(n); if (!s) return; [["rgba(255,21,32,.35)", 15], ["#ff1520", 7], ["#fff", 2]].forEach(function (g) { c.strokeStyle = g[0]; c.lineWidth = g[1] * z; s.p.forEach(function (q) { trace(c, q[1]); c.stroke(); }); }); });
      c.textAlign = "center"; c.lineJoin = "round"; D.l.forEach(function (l) { c.font = "800 " + (phone ? 31 : 21) + 'px "Barlow Condensed",sans-serif'; c.lineWidth = 6; c.strokeStyle = "rgba(4,7,13,.85)"; var t = l[0].toUpperCase(); c.strokeText(t, l[1], l[2]); c.fillStyle = "#dfe3ea"; c.fillText(t, l[1], l[2]); });
      if (!phone) D.v.forEach(function (l) { c.fillStyle = "#fff"; c.beginPath(); c.arc(l[1], l[2], 4.5, 0, 7); c.fill(); c.font = '600 15px "Barlow",sans-serif'; c.textAlign = l[3] ? "right" : "left"; c.lineWidth = 5; var vx = l[1] + (l[3] ? -10 : 10); c.strokeText(l[0], vx, l[2] + 5); c.fillText(l[0], vx, l[2] + 5); });
      paint();
    }
    /* headlights: the more vehicles a street counts, the more lights on it */
    function fill() {
      cars = []; if (still) return; D.s.forEach(function (s) { s.p.forEach(function (q) {
        var p = q[1], d = [0], i; for (i = 2; i < p.length; i += 2) d.push(d[d.length - 1] + Math.hypot(p[i] - p[i - 2], p[i + 1] - p[i - 1]));
        var L = d[d.length - 1], n = L * q[0] / 2600000 * (box.clientWidth < 520 ? .55 : 1); n = Math.floor(n) + (Math.random() < n % 1 ? 1 : 0); for (i = 0; i < n; i++) cars.push({ p: p, d: d, L: L, at: Math.random() * L, v: (Math.random() < .5 ? -1 : 1) * (16 + Math.random() * 14), n: s.n }); }); });
    }
    function paint() {
      if (!base) return; x.setTransform(1, 0, 0, 1, 0, 0); x.drawImage(base, 0, 0); x.scale(k, k);
      if (hot) { x.lineCap = x.lineJoin = "round"; x.strokeStyle = "rgba(255,255,255,.9)"; x.lineWidth = 3; hot.p.forEach(function (q) { trace(x, q[1]); x.stroke(); }); }
      var r = box.clientWidth < 520 ? 3.4 : 2.1; cars.forEach(function (c) { if (on.length && on.indexOf(c.n) < 0) return; var i = 1; while (i < c.d.length - 1 && c.d[i] < c.at) i++; var f = (c.at - c.d[i - 1]) / ((c.d[i] - c.d[i - 1]) || 1), a = c.p[i * 2 - 2] + (c.p[i * 2] - c.p[i * 2 - 2]) * f, b = c.p[i * 2 - 1] + (c.p[i * 2 + 1] - c.p[i * 2 - 1]) * f; x.fillStyle = c.v > 0 ? "#fffbe8" : "#ff5a4d"; x.beginPath(); x.arc(a, b, r, 0, 7); x.fill(); });
    }
    function tick(t) { requestAnimationFrame(tick); if (!seen || !D || still) return; if (t - last < 33) return; var dt = Math.min(.1, (t - last) / 1000); last = t; cars.forEach(function (c) { c.at += c.v * dt; if (c.at > c.L) c.at -= c.L; if (c.at < 0) c.at += c.L; }); paint(); }

    function sync() {
      var t = 0; on.forEach(function (n) { var s = street(n), b = root.querySelector('[data-st="' + n + '"]'); t += s ? s.m : b ? +b.getAttribute("data-m") : 0; });
      Array.prototype.forEach.call(btns, function (b) { b.setAttribute("aria-pressed", on.indexOf(b.getAttribute("data-st")) > -1); });
      Array.prototype.forEach.call(sets, function (b) { var l = b.getAttribute("data-set").split("|"); b.setAttribute("aria-pressed", l.length === on.length && l.every(function (n) { return on.indexOf(n) > -1; })); });
      root.classList.toggle("has", !!on.length); sum.textContent = on.length ? num(t) : "0"; clear.hidden = !on.length;
      say.textContent = !on.length ? "Tap the streets you want, on the map or in the list." : on.join(", ") + ". Vehicles counted on an average " + (root.getAttribute("data-day") || "day") + " at each street's busiest point. A car that uses two of them counts twice.";
      cta.setAttribute("data-book", on.length ? city + " route: " + on.join(", ") : "Mobile billboards in " + city); if (D) draw();
    }
    function flip(n) { var i = on.indexOf(n); if (i < 0) on.push(n); else on.splice(i, 1); sync(); }
    Array.prototype.forEach.call(btns, function (b) { b.addEventListener("click", function () { flip(b.getAttribute("data-st")); }); b.addEventListener("pointerenter", function () { hot = street(b.getAttribute("data-st")); if (still) paint(); }); b.addEventListener("pointerleave", function () { hot = null; if (still) paint(); }); });
    Array.prototype.forEach.call(sets, function (b) { b.addEventListener("click", function () { on = b.getAttribute("aria-pressed") === "true" ? [] : b.getAttribute("data-set").split("|"); sync(); }); });
    clear.addEventListener("click", function () { on = []; sync(); });

    function at(e) {
      var r = cv.getBoundingClientRect(), s = D.w / r.width, px = (e.clientX - r.left) * s, py = (e.clientY - r.top) * s, best = null, bd = (e.pointerType === "touch" ? 20 : 11) * s;
      D.s.forEach(function (st) { st.p.forEach(function (q) { var p = q[1]; for (var i = 2; i < p.length; i += 2) { var ax = p[i - 2], ay = p[i - 1], dx = p[i] - ax, dy = p[i + 1] - ay, u = Math.max(0, Math.min(1, ((px - ax) * dx + (py - ay) * dy) / ((dx * dx + dy * dy) || 1))), d = Math.hypot(px - ax - dx * u, py - ay - dy * u) + (st.h ? 4 * s : 0); if (d < bd) { bd = d; best = { s: st, a: q[0], g: q[2] }; } } }); });
      return best;
    }
    cv.addEventListener("pointermove", function (e) { if (!D || e.pointerType === "touch") return; var b = at(e); hot = b && b.s; cv.style.cursor = b && !b.s.h ? "pointer" : "default"; if (still) paint(); show(b, e); });
    cv.addEventListener("pointerleave", function () { hot = null; tip.hidden = true; if (still) paint(); });
    cv.addEventListener("click", function (e) { if (!D) return; var b = at(e); if (!b) return; if (!b.s.h) flip(b.s.n); show(b, e); });
    function show(b, e) { if (!b) { tip.hidden = true; return; } var r = box.getBoundingClientRect(); tip.innerHTML = "<b></b><span></span>"; tip.firstChild.textContent = b.s.n; tip.lastChild.textContent = b.g ? "Nearest recent count: " + num(b.a) + " a day" : b.a ? num(b.a) + " vehicles " + (!b.s.h && D.day || "a day " + (!b.s.h && D.at || "here")) : "No count on this block"; tip.hidden = false; var w = tip.offsetWidth; tip.style.left = Math.max(6, Math.min(r.width - w - 6, e.clientX - r.left - w / 2)) + "px"; tip.style.top = Math.max(6, e.clientY - r.top - tip.offsetHeight - 16) + "px"; }

    function load() { if (D) return; fetch("assets/streets/" + root.getAttribute("data-streets") + ".json").then(function (r) { return r.json(); }).then(function (j) { D = j; box.style.aspectRatio = j.w + "/" + j.h; root.classList.add("live"); fill(); size(); if (document.fonts && document.fonts.ready) document.fonts.ready.then(draw); requestAnimationFrame(tick); }); }
    if ("IntersectionObserver" in window) { new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) load(); }, { rootMargin: "600px" }).observe(box); new IntersectionObserver(function (e) { seen = e[e.length - 1].isIntersecting; }).observe(box); } else { seen = true; load(); }
    if ("ResizeObserver" in window) new ResizeObserver(size).observe(box); else addEventListener("resize", size);
    /* laps of a loop: hours on the road, at 12 to 18 miles an hour with the lights */
    var lap = $(".stm-lap"); if (lap) { var hr = lap.querySelector("input"), mi = +lap.getAttribute("data-mi"), turn = function () { var h = +hr.value; lap.querySelector("output").textContent = "In " + h + " hours: about " + Math.floor(h * 12 / mi) + " to " + Math.floor(h * 18 / mi) + " passes"; }; hr.addEventListener("input", turn); turn(); }
    sync();
  });
})();
