/* Homepage: the "As seen on" screens glide past, and the client fleet drives by.
   Drag, swipe, use the arrow keys or scroll the page: the trucks roll exactly as far as you move them, the wheels turn that
   far, and the exhaust smokes with the throttle. Left alone, the fleet cruises. Runs only while it is on screen. */
(function () {
  "use strict";
  var w = document.querySelector(".wall"); if (!w) return;
  var $ = function (s) { return w.querySelector(s); }, all = function (s, r) { return Array.prototype.slice.call((r || w).querySelectorAll(s)); };
  if (!("IntersectionObserver" in window) || matchMedia("(prefers-reduced-motion:reduce)").matches) { w.classList.add("lit"); return; }
  w.classList.add("js");

  /* ---------- as seen on ---------- */
  (function () {
    var box = $(".seen"), list = $(".tvs"), stop = $(".seen-head .fl-stop"), one = all(".tv"), tvs = one.slice(), W = 0, P = 0, step = 0, x = 0, v = 0, parked = false, held = false, going = 0, last = 0, raf = 0, id = null, at = 0, lit = null;
    function size() {
      var f = step ? x / step : 0; W = box.clientWidth; P = one[0].offsetWidth; step = P * .87; x = f * step;
      while (tvs.length * step < W + P * 2.2) one.forEach(function (t) { t = t.cloneNode(true); t.setAttribute("aria-hidden", "true"); t.classList.remove("on"); list.appendChild(t); tvs.push(t); });   // enough screens to fill a wide window
    }
    function place() {
      var loop = tvs.length * step, near = 1e9, mid = null;
      tvs.forEach(function (t, i) {
        var d = ((i * step + x + loop / 2) % loop + loop) % loop - loop / 2, q = d / (step * .9), g = Math.exp(-q * q), e = Math.sqrt(1 - Math.exp(-q * q * (1.2732 + .147 * q * q) / (1 + .147 * q * q)));   // e keeps the gaps even while the middle one grows
        t.style.transform = "translate3d(" + (d + P * .16 * (q < 0 ? -e : e)).toFixed(2) + "px,0,0) scale(" + (.8 + .2 * g).toFixed(4) + ")"; t.style.setProperty("--dim", (.1 * (1 - g)).toFixed(3));
        if (Math.abs(d) < near) { near = Math.abs(d); mid = t; }
      });
      if (mid !== lit && near < step * .3) { if (lit) lit.classList.remove("on"); lit = mid; lit.classList.add("on"); }
    }
    function glide(now) {
      raf = requestAnimationFrame(glide); var dt = Math.min(.05, (now - last) / 1000); last = now; if (dt <= 0) return;
      if (held) { var d = going; going = 0; x += d; v += (d / dt - v) * Math.min(1, dt * 14); } else { v += ((parked ? 0 : P * .3) - v) * (1 - Math.exp(-dt / .8)); x += v * dt; }
      place();
    }
    box.addEventListener("pointerdown", function (e) { if (e.button) return; id = e.pointerId; at = e.clientX; going = 0; held = true; box.classList.add("held"); try { box.setPointerCapture(id); } catch (x) {} });
    box.addEventListener("pointermove", function (e) { if (e.pointerId !== id) return; going += (e.clientX - at) * .86; at = e.clientX; });
    function drop(e) { if (e.pointerId !== id) return; id = null; held = false; box.classList.remove("held"); v = Math.max(-P * 7, Math.min(P * 7, v)); }
    box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop); box.addEventListener("dragstart", function (e) { e.preventDefault(); });
    box.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); v = Math.max(-P * 6, Math.min(P * 6, v - e.deltaX * 5)); }, { passive: false });
    box.addEventListener("keydown", function (e) { var k = e.key === "ArrowRight" ? -1 : e.key === "ArrowLeft" ? 1 : 0; if (!k || e.target !== box) return; e.preventDefault(); v = k * step * 1.6; });
    stop.addEventListener("click", function () { parked = !parked; stop.classList.toggle("off", parked); stop.setAttribute("aria-label", parked ? "Start the screens" : "Stop the screens"); });
    size(); place(); addEventListener("resize", function () { size(); place(); });
    new IntersectionObserver(function (e) { var on = e[e.length - 1].isIntersecting; cancelAnimationFrame(raf); raf = 0; if (!on) return; w.classList.add("lit"); size(); last = performance.now(); raf = requestAnimationFrame(glide); }, { threshold: .2 }).observe(box);
  })();

  /* ---------- the fleet ---------- */
  var box = $(".fleet"), stop = $(".fl-head .fl-stop"), cv = $(".fl-smoke"), g = cv.getContext("2d"), rigs = all(".rig").map(function (el) { return { el: el, wh: all(".fl-w", el), on: false, x: 0 }; });
  var W = 0, H = 0, T = 0, step = 0, lead = 0, dpr = 1, x = 0, v = 0, cruise = 0, parked = false, held = false, going = 0, last = 0, raf = 0, began = 0, puffs = [], was = 0;
  function size() {
    var f = step ? x / step : 0; W = box.clientWidth; H = box.clientHeight; T = parseFloat(getComputedStyle(rigs[0].el).width) || box.clientHeight / .735; if (!(T > 50)) T = H / .735;
    step = T * 1.13; x = f * step; lead = W < 700 ? W * .045 : Math.max(24, (W - 1320) / 2); cruise = T * .15;
    dpr = Math.min(1.5, window.devicePixelRatio || 1); cv.width = Math.round(W * dpr); cv.height = Math.round(H * dpr);
  }

  /* soft smoke, drawn once: many faint blots make one uneven puff */
  var sheet = [0, 1, 2, 3].map(function (n) {
    var c = document.createElement("canvas"), k = c.getContext("2d"), i, a, r, q, s = n * 7.3 + 1; c.width = c.height = 128;
    function rnd() { s = Math.sin(s * 127.1 + 311.7) * 43758.5453; s -= Math.floor(s); return s; }
    for (i = 0; i < 34; i++) { a = rnd() * 6.283; r = Math.sqrt(rnd()) * 34; q = 10 + rnd() * 18; var X = 64 + Math.cos(a) * r, Y = 64 + Math.sin(a) * r, d = k.createRadialGradient(X, Y, 0, X, Y, q); d.addColorStop(0, "rgba(206,213,222,.17)"); d.addColorStop(1, "rgba(206,213,222,0)"); k.fillStyle = d; k.fillRect(0, 0, 128, 128); }
    return c;
  });
  function puff(px, py, push) {
    if (puffs.length > (W < 700 ? 90 : 230)) return;
    puffs.push({ x: px, y: py, vx: T * (.05 + Math.random() * .07) - v * .16, vy: -T * (.012 + Math.random() * .035), s: T * .022, e: T * (.10 + Math.random() * .11 + push * .05), a: .30 + push * .2, r: Math.random() * 6.283, w: (Math.random() - .5) * .9, t: 0, d: 1.5 + Math.random() * 1.4, n: Math.random() * 4 | 0 });
  }
  function smoke(dt, moved, push) {
    g.setTransform(dpr, 0, 0, dpr, 0, 0); g.clearRect(0, 0, W, H);
    var top = H - T * .062 - T * .45, rate = 7 + push * 30, i, p, k, z;
    rigs.forEach(function (r) {
      if (!r.on) return; var px = r.x + T * .987; if (px < -40 || px > W + 60) return;
      r.due = (r.due || 0) + rate * dt; while (r.due >= 1) { r.due--; puff(px + Math.random() * moved, top + T * .45 * .835, push); }
    });
    for (i = puffs.length - 1; i >= 0; i--) {
      p = puffs[i]; p.t += dt; k = p.t / p.d; if (k >= 1) { puffs.splice(i, 1); continue; }
      p.vx *= 1 - dt * 1.3; p.vy -= T * .012 * dt; p.x += p.vx * dt; p.y += p.vy * dt; z = p.s + (p.e - p.s) * (1 - Math.pow(1 - k, 2)); if (p.y > H - T * .07 - z * .3) p.y = H - T * .07 - z * .3;
      g.globalAlpha = p.a * Math.min(1, k * 9) * Math.pow(1 - k, 1.5); g.save(); g.translate(p.x, p.y); g.rotate(p.r + p.w * p.t); g.drawImage(sheet[p.n], -z, -z, z * 2, z * 2); g.restore();
    }
    g.globalAlpha = 1;
  }

  function place() {
    var loop = step * rigs.length, turn = "rotate(" + (-x / (T * .05278)).toFixed(4) + "rad)";   // the wheels roll, they never slide
    rigs.forEach(function (r, i) {
      var p = ((i * step - x + lead + step * 1.5) % loop + loop) % loop - step * 1.5, on = p < W + step; r.x = p;
      if (on !== r.on) { r.on = on; r.el.classList.toggle("in", on); }
      if (on) { r.el.style.transform = "translate3d(" + p.toFixed(2) + "px,0,0)"; r.wh[0].style.transform = r.wh[1].style.transform = turn; }
    });
  }
  function drive(now) {
    raf = requestAnimationFrame(drive); var dt = Math.min(.05, (now - last) / 1000), from = x; last = now; if (dt <= 0) return;
    if (held) { var d = going; going = 0; x += d; v += (d / dt - v) * Math.min(1, dt * 14); }
    else { var goal = parked || now - began < 1500 ? 0 : cruise; v += (goal - v) * (1 - Math.exp(-dt / (Math.abs(v) > cruise * 1.5 ? .75 : 1.1))); x += v * dt; }
    place(); var fast = Math.min(1, Math.abs(v) / (T * 1.5)), pull = Math.min(1, Math.max(0, (Math.abs(v) - was) / dt) / (T * 2.2)); was = Math.abs(v);
    smoke(dt, x - from, parked && !held && fast < .02 ? 0 : Math.max(fast, pull * .8));
  }

  /* ---------- hands on ---------- */
  var id = null, at = 0;
  box.addEventListener("pointerdown", function (e) { if (e.button) return; id = e.pointerId; at = e.clientX; going = 0; held = true; box.classList.add("held"); try { box.setPointerCapture(id); } catch (x) {} });
  box.addEventListener("pointermove", function (e) { if (e.pointerId !== id) return; going += at - e.clientX; at = e.clientX; });
  function drop(e) { if (e.pointerId !== id) return; id = null; held = false; box.classList.remove("held"); v = Math.max(-T * 5, Math.min(T * 5, v)); }
  box.addEventListener("pointerup", drop); box.addEventListener("pointercancel", drop); box.addEventListener("dragstart", function (e) { e.preventDefault(); });
  box.addEventListener("wheel", function (e) { if (Math.abs(e.deltaX) <= Math.abs(e.deltaY)) return; e.preventDefault(); v = Math.max(-T * 4, Math.min(T * 4, v + e.deltaX * 5)); }, { passive: false });
  box.addEventListener("keydown", function (e) { var k = e.key === "ArrowRight" ? 1 : e.key === "ArrowLeft" ? -1 : 0; if (!k || e.target !== box) return; e.preventDefault(); v = k * step * 1.25; });
  stop.addEventListener("click", function () { parked = !parked; stop.classList.toggle("off", parked); stop.setAttribute("aria-label", parked ? "Start the trucks" : "Stop the trucks"); });
  var sy = scrollY; addEventListener("scroll", function () { var d = scrollY - sy; sy = scrollY; if (raf && !held && !parked && Math.abs(d) < 400) v = Math.max(-T * 2, Math.min(T * 2.4, v + d * 1.5)); }, { passive: true });

  size(); place(); addEventListener("resize", function () { size(); place(); });
  new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) { box.classList.add("near"); this.disconnect && this.disconnect(); } }.bind({}), { rootMargin: "700px 0px" }).observe(box);
  new IntersectionObserver(function (e) {
    var on = e[e.length - 1].isIntersecting; cancelAnimationFrame(raf); raf = 0; if (!on) return;
    size(); place(); last = performance.now(); if (!began) began = last; sy = scrollY; raf = requestAnimationFrame(drive);
  }, { threshold: .05 }).observe(box);
})();
