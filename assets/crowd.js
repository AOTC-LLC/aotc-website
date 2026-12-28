/* City pages, "What time does the crowd hit the street?": pick an event, drag the clock, and watch the crowd and the truck. One figure is 10 people. */
(function () {
  "use strict";
  var box = document.querySelector(".cw"); if (!box) return;
  var $ = function (s) { return box.querySelector(s); }, D = JSON.parse($(".cw-data").textContent), tabs = Array.prototype.slice.call(box.querySelectorAll(".cw-ev button"));
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches, R = $("input"), ch = $(".cw-ch"), line = $(".cw-line"), win = $(".cw-win"), truck = $(".cw-truck"), wheels = Array.prototype.slice.call(box.querySelectorAll(".fl-w")), play = $(".cw-play"), go = $(".cw-go"), st = $(".cw-st"), cv = $("canvas"), g = cv.getContext("2d");
  var e = D[0], M = e.v.length, T = 0, on = false, seen = false, touched = false, last = 0, W = 0, H = 0, sign = 0, tx = -1, shown = "", P = [], hold = 0;
  for (var i = 0; i < 200; i++) P.push({ x: Math.random(), y: Math.random(), s: .7 + Math.random() * .6, f: Math.random() * 6 });
  P.sort(function (a, b) { return a.y - b.y; });
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ","); }
  function hr(k) { var m = 480 + k * 30, h = Math.floor(m / 60) % 24; return (h + 11) % 12 + 1 + ":" + (m % 60 ? "30" : "00") + (h < 12 ? " am" : " pm"); }
  function path(a, m) { var d = "M0,100"; a.forEach(function (n, i) { var y = (100 - 96 * n / m).toFixed(1); d += "L" + i + "," + y + "L" + (i + 1) + "," + y; }); return d + "L" + a.length + ",100Z"; }
  function size() { var r = devicePixelRatio || 1; W = cv.clientWidth; H = cv.clientHeight; sign = $(".cw-sign").offsetWidth; cv.width = W * r; cv.height = H * r; g.setTransform(r, 0, 0, r, 0, 0); }
  function pick(i) {
    e = D[i]; tabs.forEach(function (b, k) { b.setAttribute("aria-pressed", k === i ? "true" : "false"); });
    var m = Math.max.apply(null, e.v); $(".cw-ch .a").setAttribute("d", path(e.v, m)); $(".cw-ch .b").setAttribute("d", path(e.b, m)); $(".cw-ch .w").setAttribute("x", e.w);
    $(".cw-sign").textContent = e.s; $(".cw-say").innerHTML = "<strong></strong> <span></span>"; $(".cw-say strong").textContent = "Best two hours: " + (hr(e.w) + " to " + hr(e.w + 4)).replace(/:00/g, "") + "."; $(".cw-say span").textContent = e.t;
    go.dataset.book = "Boston, " + e.n + ": " + (hr(e.w) + " to " + hr(e.w + 4)).replace(/:00/g, ""); shown = ""; size(); label(); put(0);
  }
  function label() { var c = ch.clientWidth, x = e.w / M * c, w = win.offsetWidth; win.style.left = Math.max(0, x + w > c ? (e.w + 4) / M * c - w : x) + "px"; }
  function at(a) { return a[Math.min(M - 1, Math.floor(T))]; }
  function people(dt) {
    var r = e, n = Math.round(at(r.v) / 10), o = Math.min(n, Math.round(at(r.b) / 10)), w = W - sign, i, p, h, x, y, k, f = on || !still ? dt : 0; g.clearRect(0, 0, W, H);
    // figures 0..o are the ordinary crowd (grey); the rest came for the event (white). They fade in and out as the count moves.
    for (i = 0; i < P.length; i++) {
      p = P[i]; k = p.k === undefined ? (p.k = (i * 73) % 200) : p.k; p.a = still ? (k < n ? 1 : 0) : (p.a || 0) + ((k < n ? 1 : 0) - (p.a || 0)) * Math.min(1, dt * 5); if (p.a < .03) continue;
      p.x += f * p.s * 34 / Math.max(300, w); if (p.x > 1) p.x -= 1; p.f += f * p.s * 7; h = 17 + p.y * 9; x = p.x * (w + 20) - 10; y = 34 + p.y * (H - 40); 
      g.globalAlpha = p.a * (.5 + p.y * .5); g.fillStyle = g.strokeStyle = k < o ? "#6d7480" : "#f4f5f7"; g.lineCap = "round"; g.lineWidth = h * .1;
      g.beginPath(); g.arc(x, y - h * .89, h * .105, 0, 7); g.fill();
      g.beginPath(); g.lineWidth = h * .2; g.moveTo(x, y - h * .66); g.lineTo(x, y - h * .5); g.stroke();
      g.lineWidth = h * .1; var q = Math.sin(p.f) * h * .13; g.beginPath(); g.moveTo(x + q, y); g.lineTo(x, y - h * .42); g.lineTo(x - q, y); g.stroke();
    }
    g.globalAlpha = 1;
  }
  function put(dt) {
    var k = Math.min(M - 1, Math.floor(T)), v = e.v[k], b = e.b[k], x = T / M * ch.clientWidth, X = v / Math.max(1, b), t = truck.offsetWidth, s = X >= 10 ? Math.round(X) : Math.round(X * 10) / 10, key = k + e.n;
    line.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)"; X = Math.max(4, Math.min(W - t - 4, ch.offsetLeft + x - t * .317));
    truck.style.transform = "translate3d(" + X.toFixed(1) + "px,0,0)"; wheels.forEach(function (w) { w.style.transform = "rotate(" + (X / (t * .0556)).toFixed(3) + "rad)"; });
    if (key !== shown) { shown = key; $(".cw-t b").textContent = hr(k); $(".cw-n b").textContent = num(v); $(".cw-x b").textContent = s + "\u00d7"; $(".cw-scr").textContent = s + "\u00d7"; $(".cw-x span").textContent = "the usual " + num(b); R.value = k; R.setAttribute("aria-valuetext", hr(k) + ", " + num(v) + " people, " + s + " times the usual"); }
    people(dt);
  }
  function tick(now) {
    if (!seen) return; var dt = Math.min(.05, (now - last) / 1000), k = Math.min(M - 1, Math.floor(T)); last = now;
    if (on) { if (T >= M - .01) { hold += dt; if (hold > 1.4) { hold = 0; if (touched) stop(); else { T = 0; pick((D.indexOf(e) + 1) % D.length); T = Math.max(0, e.w - 7); } } } else T = Math.min(M - .01, T + dt * (k >= e.w && k < e.w + 4 ? .85 : 3.2)); }
    put(dt); requestAnimationFrame(tick);
  }
  function stop() { on = false; play.classList.remove("on"); play.setAttribute("aria-label", "Play the day"); }
  function start() { on = true; play.classList.add("on"); play.setAttribute("aria-label", "Pause"); }
  function peak() { return e.v.indexOf(Math.max.apply(null, e.v)); }
  tabs.forEach(function (b, i) { b.addEventListener("click", function () { touched = true; hold = 0; pick(i); if (still) { T = peak(); put(0); } else { T = Math.max(0, e.w - 5); start(); } }); });
  R.addEventListener("input", function () { touched = true; stop(); T = +R.value + .5; put(0); });
  play.addEventListener("click", function () { touched = true; if (on) return stop(); if (T >= M - .5) T = 0; start(); });
  addEventListener("resize", function () { size(); label(); put(0); });
  T = peak() + .5; pick(0);
  if ("IntersectionObserver" in window) new IntersectionObserver(function (z) { var v = z[z.length - 1].isIntersecting; if (v && !seen) { seen = true; last = performance.now(); if (!touched && !still) { T = Math.max(0, e.w - 6); start(); } if (!still) requestAnimationFrame(tick); } else if (!v) seen = false; }, { threshold: .3 }).observe(st);
})();
