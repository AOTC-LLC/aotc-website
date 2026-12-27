/* A small AOTC truck you can turn all the way round. The pictures are renders of a 3D model measured from our own photos,
   every 4 degrees from the front (0) to the rear (180); the other half turn is the same pictures mirrored.
   The screens in the pictures are see-through: the ads sit behind them, bent into place with the corner points in spin/q.json.
   AOTCSpin(stage) → { show(side, rear), look(angle), stop() } */
(function (g) {
  "use strict";
  var DIR = ((document.currentScript && document.currentScript.src) || "assets/").replace(/[^/]*$/, "") + "spin/", N = 46, STEP = 4;
  var SIZE = { side: [640, 343], rear: [364, 343] };

  // the 3D bend that puts a flat w x h box on four points
  function bend(w, h, p) {
    var x0 = p[0][0], y0 = p[0][1], x1 = p[1][0], y1 = p[1][1], x2 = p[2][0], y2 = p[2][1], x3 = p[3][0], y3 = p[3][1];
    var dx1 = x1 - x2, dx2 = x3 - x2, sx = x0 - x1 + x2 - x3, dy1 = y1 - y2, dy2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = dx1 * dy2 - dx2 * dy1; if (!d) return "none";
    var a = (sx * dy2 - dx2 * sy) / d, b = (dx1 * sy - sx * dy1) / d;
    var m = [(x1 - x0 + a * x1) / w, (y1 - y0 + a * y1) / w, 0, a / w, (x3 - x0 + b * x3) / h, (y3 - y0 + b * y3) / h, 0, b / h, 0, 0, 1, 0, x0, y0, 0, 1];
    return "matrix3d(" + m.map(function (v) { return Math.abs(v) < 1e-9 ? 0 : +v.toFixed(8); }).join(",") + ")";
  }

  g.AOTCSpin = function (el) {
    var cv = el.querySelector("canvas"), cx = cv.getContext("2d"), box = { side: el.querySelector(".sp-side"), rear: el.querySelector(".sp-rear") }, Q = null, im = [], ang = 230, aim = null, vel = 0, drag = null, touched = false, on = false, raf = 0, last = 0, W = 0, H = 0, loaded = false;
    var still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    ["side", "rear"].forEach(function (k) { box[k].style.width = SIZE[k][0] + "px"; box[k].style.height = SIZE[k][1] + "px"; });
    function norm(a) { return ((a % 360) + 360) % 360; }
    function near(i) { for (var d = 0; d < N; d++) { if (im[i - d] && im[i - d].ok) return i - d; if (im[i + d] && im[i + d].ok) return i + d; } return -1; }
    function paint() {
      if (!Q || !W) return;
      var a = norm(ang), flip = a > 180, i = near(Math.round((flip ? 360 - a : a) / STEP)); if (i < 0) return; var q = Q.f[i];
      cx.setTransform(1, 0, 0, 1, 0, 0); cx.clearRect(0, 0, cv.width, cv.height); if (flip) cx.setTransform(-1, 0, 0, 1, cv.width, 0); cx.drawImage(im[i], 0, 0, cv.width, cv.height);
      ["side", "rear"].forEach(function (k) {
        var e = box[k], p = q[k]; if (!p) { e.style.visibility = "hidden"; return; }
        p = p.map(function (c) { return [(flip ? 1 - c[0] : c[0]) * W, c[1] * H]; }); if (flip) p = [p[1], p[0], p[3], p[2]];
        e.style.visibility = "visible"; e.style.transform = bend(SIZE[k][0], SIZE[k][1], p); e.style.setProperty("--l", q[k + "L"]);
      });
      el.setAttribute("aria-valuenow", Math.round(a)); el.setAttribute("aria-valuetext", a < 25 || a > 335 ? "Front" : a > 155 && a < 205 ? "Rear" : a < 180 ? "Driver's side" : "Passenger side");
    }
    function size() { var r = el.getBoundingClientRect(); if (!r.width) return; W = r.width; H = r.height; var d = Math.min(2, g.devicePixelRatio || 1); cv.width = Math.round(W * d); cv.height = Math.round(H * d); paint(); }
    function tick(t) {
      raf = 0; if (!on) return; var dt = Math.min(50, t - (last || t)); last = t;
      if (aim !== null) { var d = ((aim - ang + 540) % 360) - 180; ang += d * Math.min(1, dt / 220); if (Math.abs(d) < .6) { ang = aim; aim = null; } }
      else if (!drag && Math.abs(vel) > .004) { ang += vel * dt; vel *= Math.pow(.995, dt); }
      else if (!drag && !touched && !still) ang -= dt * .013;      // a slow turn until someone takes hold of it
      paint(); if (aim !== null || drag || Math.abs(vel) > .004 || (!touched && !still)) go(); else last = 0;
    }
    function go() { if (!raf && on) raf = requestAnimationFrame(tick); }
    function load() {
      if (loaded) return; loaded = true;
      fetch(DIR + "q.json").then(function (r) { return r.json(); }).then(function (j) {
        Q = j; var first = Math.round((360 - ang) / STEP), order = [first]; [8, 4, 2, 1].forEach(function (s) { for (var i = 0; i < N; i += s) if (order.indexOf(i) < 0) order.push(i); });
        var n = 0; (function next() { if (n >= order.length) return; var i = order[n++], m = new Image(); m.onload = function () { m.ok = 1; el.classList.add("ready"); paint(); go(); next(); }; m.onerror = next; im[i] = m; m.src = DIR + (i < 10 ? "0" : "") + i + ".webp"; if (n === 1 || n % 3) return; next(); })();
      }, function () {});
    }
    el.addEventListener("pointerdown", function (e) { if (e.button) return; drag = { x: e.clientX, a: ang, t: performance.now(), v: 0 }; touched = true; aim = null; vel = 0; el.classList.add("held", "used"); try { el.setPointerCapture(e.pointerId); } catch (x) {} go(); });
    el.addEventListener("pointermove", function (e) { if (!drag) return; var now = performance.now(), to = drag.a - (e.clientX - drag.x) / W * 300, dt = now - drag.t; if (dt > 0) drag.v = .7 * drag.v + .3 * (to - ang) / dt; drag.t = now; ang = to; go(); });
    function drop() { if (!drag) return; vel = performance.now() - drag.t < 90 && !still ? Math.max(-.5, Math.min(.5, drag.v)) : 0; drag = null; el.classList.remove("held"); go(); }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { el.addEventListener(n, drop); });
    el.addEventListener("keydown", function (e) { var s = { ArrowLeft: 12, ArrowRight: -12, ArrowDown: 12, ArrowUp: -12 }[e.key], h = { Home: 0, End: 180 }[e.key]; if (s == null && h == null) return; e.preventDefault(); touched = true; vel = 0; el.classList.add("used"); look(h != null ? h : (aim === null ? ang : aim) + s); });
    function look(a) { touched = true; vel = 0; if (still || !on) { ang = a; aim = null; paint(); } else { aim = norm(a); ang = norm(ang); go(); } }
    if ("ResizeObserver" in g) new ResizeObserver(size).observe(el); else g.addEventListener("resize", size); size();
    if ("IntersectionObserver" in g) { new IntersectionObserver(function (e) { if (e[0].isIntersecting) load(); }, { rootMargin: "500px" }).observe(el); new IntersectionObserver(function (e) { on = e[0].isIntersecting; last = 0; go(); }).observe(el); } else { on = true; load(); }
    return { box: box, look: look, size: SIZE, angle: function () { return norm(ang); } };
  };
})(window);
