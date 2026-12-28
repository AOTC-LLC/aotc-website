/* California page, "Move through 2027, week by week": which region has the crowds in any week, from the same calendars as the city pages,
   and whether one truck should stay in one region or split the week between two. */
(function () {
  "use strict";
  var box = document.querySelector(".cal"); if (!box || !window.fetch) return;
  var $ = function (s) { return box.querySelector(s); }, D = JSON.parse($(".cal-data").textContent), R = D.r, NS = "http://www.w3.org/2000/svg", DAY = 864e5;
  var MO = "January February March April May June July August September October November December".split(" "), SKIP = new RegExp(D.skip), TOP = new RegExp(D.top), W = [], cur = 0, timer = 0, touched = false, still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  function t(s) { return Date.parse(s + "T12:00:00Z"); }
  function md(x, m) { var d = new Date(x); return (m === d.getUTCMonth() ? "" : MO[d.getUTCMonth()] + " ") + d.getUTCDate(); }
  function name(x) { return md(x) + " \u2013 " + md(x + 6 * DAY, new Date(x).getUTCMonth()); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function and(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + " and " + a[a.length - 1]; }
  function dates(e) {
    var o = [], m = /&/.test(e.when) && e.when.match(/([A-Z][a-z]+) ([\d–, &]+), (\d{4})/), i = m ? MO.indexOf(m[1]) : -1, a, b;
    if (i >= 0) { m[2].split(/, | & /).forEach(function (s) { a = s.split("–"); for (b = +a[0]; b <= +(a[1] || a[0]); b++) o.push(Date.UTC(+m[3], i, b, 12)); }); return o; }
    for (a = t(e.start), b = t(e.end); a <= b && o.length < 40; a += DAY) o.push(a); return o;
  }
  function read(lists) {
    var now = new Date(), x = Date.UTC(now.getFullYear(), now.getMonth(), now.getDate(), 12), end = t(D.end), seen = {}; x -= (new Date(x).getUTCDay() + 6) % 7 * DAY;
    for (; x <= end; x += 7 * DAY) W.push({ x: x, r: R.map(function () { return { d: {}, big: [], team: [] }; }) });
    lists.forEach(function (L) { L.forEach(function (e) {
      if (/^Select/.test(e.when) || e.group === "political" || SKIP.test(e.name)) return; // no exact days, or not a big crowd
      var k = e.name + e.start, i = -1, h = e.group === "games" && / at (.+)$/.exec(e.name); if (seen[k]) return; seen[k] = 1; R.forEach(function (r, n) { if (r.c.indexOf(e.city.split(",")[0]) >= 0) i = n; }); if (i < 0) return;
      dates(e).forEach(function (d) { var w = W[Math.floor((d - W[0].x) / (7 * DAY))]; if (!w || d < W[0].x) return; var q = w.r[i], v; q.d[Math.round((d - w.x) / DAY)] = 1; v = h ? h[1].replace(/^(Los Angeles|LA|Anaheim|San Diego|San Francisco|San Jose|Golden State|Sacramento) (?=\S)/, "") : e.name.replace(/^[A-Z]{3,4}: /, "").replace(/ \(.*/, ""); var l = h ? q.team : q.big; if (l.indexOf(v) < 0) l.push(v); });
    }); });
  }
  function n(q) { return Object.keys(q.d).length; }
  /* one region for the week, or two when that puts the truck near a crowd on more days: the drive between them is overnight */
  function plan(w) {
    var best = null; w.r.forEach(function (q, i) { var s = n(q); if (s && (!best || s > best.s)) best = { a: i, s: s }; }); if (!best) return null;
    D.p.forEach(function (p) { [[p[0], p[1]], [p[1], p[0]]].forEach(function (o) {
      var A = w.r[o[0]].d, B = w.r[o[1]].d, k, d, s; for (k = 3; k <= 5; k++) { for (s = 0, d = 0; d < 7; d++) s += (d < k ? A : B)[d] ? 1 : 0; if (s > best.s) best = { a: o[0], b: o[1], k: k, s: s, m: p[2] }; }
    }); }); return best;
  }
  function el(k, a, s) { var e = document.createElementNS(NS, k), i; for (i in a) e.setAttribute(i, a[i]); if (s) e.textContent = s; return e; }
  function lvl(c) { return c > 4 ? 3 : c > 2 ? 2 : c ? 1 : 0; }
  function build() {
    var g = $(".cal-g"), h = "", cols = "var(--l) repeat(" + W.length + ",minmax(0,1fr))"; box.style.setProperty("--l", innerWidth > 760 ? "112px" : "34px");
    R.forEach(function (r, i) { h += '<div style="grid-template-columns:' + cols + '"><u>' + (innerWidth > 760 ? r.m || r.n : r.s) + "</u>" + W.map(function (w) { return '<i class="d' + lvl(n(w.r[i])) + '"></i>'; }).join("") + "</div>"; });
    g.innerHTML = h + '<b class="cal-cur"></b>'; var m = -1, o = ""; W.forEach(function (w, i) { var k = new Date(w.x + 4 * DAY).getUTCMonth(); if (k !== m && i < W.length - 1) { m = k; o += '<span data-i="' + i + '">' + MO[k].slice(0, 3) + "</span>"; } }); $(".cal-m").innerHTML = o;
    var s = $(".cal-bar input"); s.max = W.length - 1; place();
  }
  function cell(i) { var c = $(".cal-g div").children[i + 1]; return [c.offsetLeft, c.offsetWidth]; }
  function place() {
    var c = cell(cur), e = $(".cal-cur"), a = cell(0), z = cell(W.length - 1), s = $(".cal-bar input"), last = -99; e.style.left = c[0] - 2 + "px"; e.style.width = c[1] + 4 + "px";
    [].forEach.call(box.querySelectorAll(".cal-m span"), function (q) { var x = cell(+q.dataset.i)[0]; q.style.left = x + "px"; q.style.visibility = x - last < 34 ? "hidden" : ""; if (x - last >= 34) last = x; }); s.style.marginLeft = a[0] - 8 + "px"; s.style.width = z[0] + z[1] - a[0] + 16 + "px";
  }
  function show(i) {
    cur = Math.max(0, Math.min(W.length - 1, i)); var w = W[cur], P = plan(w), g = $(".cal-c"); g.textContent = "";
    if (P && P.b !== undefined) { var a = R[P.a], b = R[P.b]; g.appendChild(el("path", { "class": "leg", d: "M" + a.x + " " + a.y + "Q" + ((a.x + b.x) / 2 + 46) + " " + ((a.y + b.y) / 2 - 20) + " " + b.x + " " + b.y })); }
    R.forEach(function (r, k) { var c = n(w.r[k]), on = P && (k === P.a || k === P.b), q = el("g", { "class": "n" + lvl(c) + (on ? " on" : "") }); q.appendChild(el("circle", { cx: r.x, cy: r.y, r: 22 + c * 2.6 })); q.appendChild(el("text", { x: r.x, y: r.y + 12 }, String(c))); q.appendChild(el("text", { "class": "nm", x: r.x + r.l[0], y: r.y + r.l[1], style: "text-anchor:" + r.l[2] }, r.m || r.n)); g.appendChild(q); });
    $(".cal-h h3").textContent = name(w.x) + (new Date(w.x + 6 * DAY).getUTCFullYear() === 2026 ? ", 2026" : ""); var B = box.querySelectorAll(".cal-h button"); B[0].disabled = !cur; B[1].disabled = cur === W.length - 1;
    $(".cal-l").innerHTML = R.map(function (r, k) { var q = w.r[k], c = n(q), s = q.big.map(function (v, z) { return [TOP.test(v) ? 0 : 1, z, v]; }).sort(function (a, b) { return a[0] - b[0] || a[1] - b[1]; }).slice(0, 3).map(function (v) { return esc(v[2]); }); if (q.team.length) s.push(esc(and(q.team.slice(0, 4))) + " at home"); return '<div class="cal-r' + (c ? "" : " no") + '"><strong>' + r.n + "</strong><b>" + c + (c === 1 ? " day" : " days") + "</b><span>" + (c ? s.join(", ") : "Nothing big on our calendar yet") + "</span></div>"; }).join("");
    var s = $(".cal-bar input"), T, THE = function (r) { return (/Area|area/.test(r.n) ? "the " : "") + r.n; }, CAP = function (s) { return s.charAt(0).toUpperCase() + s.slice(1); }, A = P && THE(R[P.a]), N = P && P.b !== undefined ? THE(R[P.b]) : "", d = function (q) { return MO[new Date(q).getUTCMonth()] + " " + new Date(q).getUTCDate(); }; s.value = cur; s.setAttribute("aria-valuetext", "Week of " + d(w.x));
    if (!P) T = "<b>A quiet week.</b> Nothing big is on our calendar yet, so plan around your own customers: commuters in the morning, shopping streets in the afternoon, restaurants at night.";
    else if (N) T = "<b>" + CAP(A) + ", then " + N + ".</b> Work " + A + " from " + d(w.x) + " to " + d(w.x + (P.k - 1) * DAY).replace(MO[new Date(w.x).getUTCMonth()] + " ", "") + ", drive about " + P.m + " miles, and finish the week in " + N + ". That puts one truck near a big crowd on " + P.s + " of 7 days. Staying in one region gives fewer.";
    else T = "<b>Stay in " + A + " this week.</b> " + (P.s === 7 ? "There\u2019s a big crowd there every day" : "It has a big crowd on " + P.s + " of 7 days") + ", and no two-region trip on this map does better.";
    $(".cal-out p").innerHTML = T + " AOTC confirms the route and availability for your dates."; var b2 = $(".cal-out [data-book]"); b2.dataset.book = "California, week of " + d(w.x) + (P ? ": " + R[P.a].n + (N ? " + " + R[P.b].n : "") : ""); b2.dataset.dates = name(w.x) + ", " + new Date(w.x + 6 * DAY).getUTCFullYear();
    place();
  }
  function stop() { touched = true; clearInterval(timer); }
  function at(e) { var r = $(".cal-g").getBoundingClientRect(), a = cell(0), z = cell(W.length - 1); return Math.max(0, Math.min(W.length - 1, Math.floor((e.clientX - r.left - a[0]) / (z[0] + z[1] - a[0]) * W.length))); }
  function start() {
    build(); show(W.reduce(function (b, w, i) { return w.x <= t(D.go) ? i : b; }, 0)); box.classList.add("js"); build(); show(cur);
    $(".cal-bar input").addEventListener("input", function () { stop(); show(+this.value); }); var g = $(".cal-g"), down = false;
    g.addEventListener("pointerdown", function (e) { down = true; stop(); show(at(e)); }); g.addEventListener("pointermove", function (e) { if (down) show(at(e)); }); addEventListener("pointerup", function () { down = false; }); addEventListener("pointercancel", function () { down = false; });
    box.addEventListener("click", function (e) { var b = e.target.closest(".cal-h button"); if (b) { stop(); show(cur + (+b.dataset.go)); } });
    var wd = innerWidth; addEventListener("resize", function () { if (innerWidth !== wd) { wd = innerWidth; build(); show(cur); } });
    if (!still && window.IntersectionObserver) new IntersectionObserver(function (e) { clearInterval(timer); if (!touched && e[0].isIntersecting) timer = setInterval(function () { show(cur === W.length - 1 ? 0 : cur + 1); }, 2600); }, { threshold: .45 }).observe($(".cal-top"));
  }
  function load() { Promise.all(D.f.map(function (f) { return fetch("assets/events/" + f + ".json").then(function (r) { if (!r.ok) throw 0; return r.json(); }); })).then(function (L) { read(L); if (W.length > 1) start(); }).catch(function () {}); }
  load();
})();
