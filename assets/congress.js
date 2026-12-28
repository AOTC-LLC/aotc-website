/* Washington, DC, "When is Congress in town?": pick an audience, drive the truck through 2027, tap a day. */
(function () {
  "use strict";
  var box = document.querySelector(".cg"); if (!box) return;
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
  var D = JSON.parse($(".cg-data").textContent), Y = 2027, N = 365, MS = 864e5, T0 = Date.UTC(Y, 0, 1);
  var MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches, tabs = all(".cg-who button"), R = $("input"), sc = $(".cg-sc"), yr = $(".cg-yr"), line = $(".cg-line"), truck = $(".cg-truck"), wheels = all(".cg-truck i"), play = $(".cg-play"), go = $(".cg-go"), grid = $(".cg-g"), day = $(".cg-day");
  function no(s) { return Math.round((Date.UTC(Y, +s.slice(0, 2) - 1, +s.slice(2)) - T0) / MS); }
  function dt(i) { return new Date(T0 + i * MS); }
  function md(i) { var d = dt(i); return MN[d.getUTCMonth()] + " " + d.getUTCDate(); }
  function span(a, b) { var x = dt(a), y = dt(b); return a === b ? md(a) : md(a) + " \u2013 " + (x.getUTCMonth() === y.getUTCMonth() ? y.getUTCDate() : md(b)); }
  var Q = [], i, k, who = 0, T = 0, to = 0, on = false, seen = false, began = false, touched = false, last = 0, shown = -1, month = -1;
  for (i = 0; i < N; i++) { k = dt(i).getUTCDay(); Q.push({ w: k, h: 0, s: k > 0 && k < 6 ? 1 : 0, f: 0, l: 0, g: [], v: [] }); }
  D.h.forEach(function (r) { var a = no(r[0]), b = no(r[1]); for (var j = a; j <= b; j++) { Q[j].h = 1; Q[j].f = j === a; Q[j].l = j === b && b > a; } });
  D.s.forEach(function (r) { for (var j = no(r[0]); j <= no(r[1]); j++) Q[j].s = 0; });
  Q[2].s = 1; // both chambers convene on Sunday, January 3
  ["g", "v"].forEach(function (c) { D[c].forEach(function (e) { e.a = no(e[0]); e.b = no(e[1]); for (var j = e.a; j <= e.b; j++) Q[j][c].push(e); }); });
  function level(q) {
    if (who === 0) return q.h && q.s ? 3 : q.h || q.s ? 2 : 1;
    if (who === 1) return q.g.length ? (q.h && q.s ? 3 : 2) : 1;
    return q.v.length ? 3 : q.w % 6 === 0 ? 2 : 1;
  }
  function paint() {
    var d = ["", "", "", ""], H = [0, 12, 46, 100]; Q.forEach(function (q, j) { var n = level(q); q.n = n; d[n] += "M" + (j + .08).toFixed(2) + "," + (100 - H[n]) + "h.84V100h-.84z"; });
    for (var n = 1; n < 4; n++) $(".cg-yr .l" + n).setAttribute("d", d[n]);
    all(".cg-key").forEach(function (p, j) { p.hidden = j !== who; }); all(".cg-say").forEach(function (p, j) { p.hidden = j !== who; }); month = -1; shown = -1;
  }
  function cal(m) {
    month = m; $(".cg-mo b").textContent = MN[m] + " " + Y; all(".cg-mo button").forEach(function (b, j) { b.disabled = j ? m === 11 : m === 0; });
    all(".cg-g button,.cg-g u").forEach(function (b) { b.parentNode.removeChild(b); });
    var a = Math.round((Date.UTC(Y, m, 1) - T0) / MS), z = m === 11 ? N : Math.round((Date.UTC(Y, m + 1, 1) - T0) / MS), j, b;
    for (j = 0; j < Q[a].w; j++) grid.appendChild(document.createElement("u"));
    for (j = a; j < z; j++) { b = document.createElement("button"); b.type = "button"; b.textContent = j - a + 1; b.className = "l" + Q[j].n + (Q[j].g.length ? " g" : ""); b.value = j; b.setAttribute("aria-label", WD[Q[j].w] + ", " + md(j) + ": " + state(Q[j])[0]); grid.appendChild(b); }
  }
  function state(q) { return q.h && q.s ? ["Both chambers", "House votes, Senate in"] : q.h ? ["House only", "The Senate is away"] : q.s ? ["Senate only", "No House votes planned"] : q.w % 6 === 0 ? ["Weekend", "No votes planned"] : ["Congress is out", "Neither chamber is scheduled"]; }
  function plan(q) {
    if (who === 2 && q.v.length) return "Plan the streets people walk in on, and leave the closed blocks to the event.";
    if (q.w % 6 === 0) return q.h ? "The new Congress is sworn in. Families and press fill the Hill for one Sunday." : "The Hill is quiet at weekends. The Wharf, Navy Yard and 14th Street have the crowd.";
    if (q.h && q.s) return (q.f ? "The first voting day of a week usually starts late, so plan the afternoon and evening." : q.l ? "On the last voting day, members usually leave by afternoon. Plan an early start." : "A full day on the Hill. Plan Union Station for the morning arrivals and K Street for lunch.") + (q.g.length ? " Add the meeting hotels around 5 pm." : "");
    if (q.h || q.s) return (q.h ? "A day for a message aimed at House members and their staff." : "A day for a message aimed at senators and their staff.") + (q.g.length ? " The visiting groups are here too." : "");
    return q.g.length ? "Congress is away but the visitors aren't. Plan the meeting hotels, not the Hill." : "Skip the Hill this week. K Street, the agencies and visitor events still have people.";
  }
  function li(e) { var x = document.createElement("li"), b = document.createElement("b"); b.textContent = e[2]; x.appendChild(b); x.appendChild(document.createTextNode(" " + span(e.a, e.b) + (e[3] ? ". " + e[3] : ""))); return x; }
  function show(j) {
    var q = Q[j], d = dt(j), m = d.getUTCMonth(), s = state(q), n = 0, ul = $(".cg-in"), old;
    if (m !== month) cal(m);
    if ((old = $(".cg-g [aria-pressed]"))) old.removeAttribute("aria-pressed"); if ((old = $('.cg-g button[value="' + j + '"]'))) old.setAttribute("aria-pressed", "true");
    Q.forEach(function (p, x) { if (p.h && p.s && dt(x).getUTCMonth() === m) n++; });
    $(".cg-d b").textContent = MN[m].slice(0, 3) + " " + d.getUTCDate(); $(".cg-d span").textContent = WD[q.w]; $(".cg-w b").textContent = s[0]; $(".cg-w span").textContent = s[1]; $(".cg-m b").textContent = n; $(".cg-m span").textContent = (n === 1 ? "day" : "days") + " together in " + MN[m];
    $(".cg-scr").textContent = MN[m].slice(0, 3).toUpperCase() + " " + d.getUTCDate(); sc.style.setProperty("--l", q.h && q.s ? 1 : q.h || q.s ? .5 : 0);
    $(".cg-day h3").textContent = WD[q.w] + ", " + md(j); $(".cg-ho").textContent = q.h ? "voting day" : "no votes planned"; $(".cg-se").textContent = q.s ? "scheduled in" : q.w % 6 === 0 ? "weekend" : "away";
    ul.textContent = ""; q.g.concat(q.v).forEach(function (e) { ul.appendChild(li(e)); }); ul.hidden = !ul.firstChild; $(".cg-plan").textContent = plan(q);
    var e = who === 2 ? q.v.filter(function (e) { return e.b - e.a < 5; })[0] : null, a = e ? e.a : j + (q.w === 0 ? 1 : q.w === 6 ? 2 : 1 - q.w), b = e ? e.b : Math.min(N - 1, a + 4); a = Math.max(0, a);
    go.textContent = e ? "Get a quote for these dates" : "Get a quote for this week"; go.setAttribute("data-dates", span(a, b) + ", " + Y); go.setAttribute("data-book", "Washington, DC: " + (e ? e[2] : "week of " + md(a) + ", " + Y));
    R.value = j; R.setAttribute("aria-valuetext", WD[q.w] + ", " + md(j) + ": " + s[0]);
  }
  function put() {
    var j = Math.max(0, Math.min(N - 1, Math.floor(T))), x = T / N * yr.clientWidth, w = sc.clientWidth, t = truck.offsetWidth, X = Math.max(4, Math.min(w - t - 4, yr.offsetLeft + x - t * .317));
    if (j !== shown) { shown = j; show(j); }
    line.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)"; truck.style.transform = "translate3d(" + X.toFixed(1) + "px,0,0)"; wheels.forEach(function (o) { o.style.transform = "rotate(" + (X / (t * .0556)).toFixed(3) + "rad)"; });
  }
  function stop() { on = false; to = null; play.classList.remove("on"); play.setAttribute("aria-label", "Drive through the year"); day.setAttribute("aria-live", "polite"); }
  function drive(end) { on = true; to = end; last = performance.now(); play.classList.add("on"); play.setAttribute("aria-label", "Pause"); day.setAttribute("aria-live", "off"); requestAnimationFrame(tick); }
  function head(j) { if (still) { stop(); T = j + .5; put(); } else if (!on) drive(j + .5); else to = j + .5; }
  function tick(now) {
    if (!on) return; if (!seen) { if (to !== null) { T = to; put(); } return stop(); } var s = Math.min(.05, (now - last) / 1000), g = to === null ? N - .5 - T : to - T; last = now;
    if (to === null) T += s * 11; else T += Math.abs(g) < .3 ? g : g * Math.min(1, s * 3.2) + (g > 0 ? 1 : -1) * s * 3;
    if (Math.abs(g) < .3 || (to === null && T >= N - .5)) { T = Math.min(T, N - .5); put(); return stop(); }
    put(); requestAnimationFrame(tick);
  }
  function best() { var now = new Date(), t = Math.floor((Date.UTC(now.getFullYear(), now.getMonth(), now.getDate()) - T0) / MS), j, b = no(D.b[who]); if (t <= b) return b; for (j = t; j < N; j++) if (Q[j].n === 3) return j; return b; }
  tabs.forEach(function (b, n) { b.addEventListener("click", function () { touched = true; who = n; tabs.forEach(function (c, j) { c.setAttribute("aria-pressed", j === n ? "true" : "false"); }); paint(); put(); head(best()); }); });
  R.addEventListener("input", function () { touched = true; stop(); T = +R.value + .5; put(); });
  play.addEventListener("click", function () { touched = true; if (on) return stop(); if (T >= N - 1) T = 0; drive(null); });
  grid.addEventListener("click", function (e) { var b = e.target.closest("button"); if (!b) return; touched = true; stop(); T = +b.value + .5; put(); });
  all(".cg-mo button").forEach(function (b, n) { b.addEventListener("click", function () { touched = true; stop(); var m = month + (n ? 1 : -1); T = Math.round((Date.UTC(Y, m, 1) - T0) / MS) + .5; put(); }); });
  addEventListener("resize", put);
  paint(); T = best() + .5; put();
  if ("IntersectionObserver" in window) new IntersectionObserver(function (z) { var r = z[z.length - 1]; seen = r.isIntersecting; if (r.intersectionRatio > .45 && !began && !touched && !still) { began = true; var b = best(); T = Math.max(0, b - 52); put(); drive(b + .5); } }, { threshold: [.1, .5] }).observe(sc);
  else seen = true;
})();
