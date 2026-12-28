/* City pages, "Which corner, at what hour?": pick a day, drag the clock, and the truck drives to the busiest station. */
(function () {
  "use strict";
  var box = document.querySelector(".hx"); if (!box) return;
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
  var N = JSON.parse($(".hx-data").textContent), days = all(".hx-days button"), cols = all(".hx-c"), R = $("input"), play = $(".hx-play"), truck = $(".hx-truck"), road = $(".hx-road"), wheels = all(".fl-w"), go = $(".hx-go");
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches, day = 1, hour = 8, timer = 0, touched = false, x = null, goal = 0, raf = 0, last = 0;
  var name = cols.map(function (c) { return c.querySelector("b").textContent; }), bars = all(".hx-day i");
  function hr(h) { return h === 12 ? "noon" : h === 24 ? "midnight" : (h - 1) % 12 + 1 + (h < 12 ? " am" : " pm"); }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }
  function best(h, n) { var b = 0; N[day].slice(0, n || 99).forEach(function (s, i) { if (s[h - 6] > N[day][b][h - 6]) b = i; }); return b; }
  function plan() {   // stay in the city, and stay put unless another corner is at least a quarter busier
    var out = [], h, b, c; for (h = 6; h < 24; h++) { b = best(h, 6); if (!out.length && N[day][b][h - 6] < 100) continue; c = out.length ? out[out.length - 1].b : b; if (N[day][b][h - 6] < N[day][c][h - 6] * 1.25) b = c; if (out.length && out[out.length - 1].b === b) out[out.length - 1].to = h + 1; else out.push({ b: b, from: h, to: h + 1 }); }
    return out.map(function (s) { return hr(s.from) + " to " + hr(s.to) + " " + name[s.b]; });
  }
  function drive(now) {
    var dt = Math.min(.05, (now - last) / 1000), d = goal - x; last = now; x += d * (1 - Math.exp(-dt * 4.2)); if (Math.abs(d) < .4) x = goal; put(); raf = x === goal ? 0 : requestAnimationFrame(drive);
  }
  function put() { var t = truck.offsetWidth; truck.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)"; wheels.forEach(function (w) { w.style.transform = "rotate(" + (x / (t * .05278)).toFixed(3) + "rad)"; }); }
  function show() {
    var b = best(hour), n = N[day][b][hour - 6], row = innerWidth <= 760;
    cols.forEach(function (c, i) { var v = N[day][i][hour - 6]; c.style.setProperty("--p", (n ? v / n : 0).toFixed(4)); c.classList.toggle("top", n >= 100 && i === b); c.querySelector("small").textContent = num(v); });
    $(".hx-now").textContent = hr(hour); bars.forEach(function (b, i) { b.classList.toggle("on", i === hour - 6); }); R.value = hour; R.setAttribute("aria-valuetext", hr(hour)); $(".hx-scr").textContent = num(n);
    $(".hx-say").textContent = days[day].textContent + ", " + hr(hour) + " to " + hr(hour + 1) + (n < 100 ? ": almost nobody is out yet. Start later." : ": be near " + name[b] + ". About " + num(n) + " people come out in that hour, close to " + cols[b].dataset.w + ".");
    var p = plan(); $(".hx-plan").textContent = "A simple city route for the day: " + p.join(", ") + "."; go.dataset.book = "San Francisco by the hour, " + days[day].textContent + ": " + p.join(", ");
    var t = truck.offsetWidth, W = road.clientWidth, r = cols[b].getBoundingClientRect(), q = road.getBoundingClientRect(), m = r.left - q.left + r.width / 2, back = truck.classList.contains("l");
    // the cab points the way the truck drives
    if (!still && x !== null && (row || Math.abs(m - x - t * (back ? .68 : .32)) > t * .4)) { back = row ? (W - t) * (hour - 6) / 17 < x - 2 : m < x + t / 2; truck.classList.toggle("l", back); }
    goal = row ? (W - t) * (hour - 6) / 17 : Math.max(4, Math.min(W - t - 4, m - t * (back ? .68 : .32)));
    if (x === null || still) { x = goal; put(); } else if (!raf) { last = performance.now(); raf = requestAnimationFrame(drive); }
  }
  function curve() { var t = bars.map(function (b, i) { return N[day].reduce(function (s, a) { return s + a[i]; }, 0); }), m = Math.max.apply(null, t); bars.forEach(function (b, i) { b.style.height = (100 * t[i] / m).toFixed(1) + "%"; }); }
  function halt() { clearInterval(timer); timer = 0; play.classList.remove("on"); play.setAttribute("aria-label", "Play the day"); }
  function run() { halt(); play.classList.add("on"); play.setAttribute("aria-label", "Pause"); timer = setInterval(function () { if (document.hidden) return; if (hour >= 23) { if (touched) { halt(); return; } hour = 5; } hour++; show(); }, 1500); }
  days.forEach(function (d, i) { d.addEventListener("click", function () { touched = true; days[day].setAttribute("aria-pressed", "false"); day = i; d.setAttribute("aria-pressed", "true"); curve(); show(); }); });
  R.addEventListener("input", function () { touched = true; halt(); hour = +R.value; show(); });
  play.addEventListener("click", function () { touched = true; if (timer) { halt(); return; } if (hour >= 23) hour = 5; run(); });
  addEventListener("resize", show); curve(); show();
  if (!still && "IntersectionObserver" in window) new IntersectionObserver(function (e) { var on = e[e.length - 1].isIntersecting; if (!on && timer) halt(); else if (on && !touched && !timer) run(); }, { threshold: .45 }).observe($(".hx-stage"));
})();
