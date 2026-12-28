/* Los Angeles page, "Pick a date. See where LA is going.": the event calendar by day, each crowd on a map and on a clock,
   and whether one truck can reach two of them. The dates come from assets/events/los-angeles.json, so they stay current with the calendar. */
(function () {
  "use strict";
  var box = document.querySelector(".la"); if (!box || !window.fetch) return;
  var $ = function (s) { return box.querySelector(s); }, D = JSON.parse($(".la-data").textContent), NS = "http://www.w3.org/2000/svg";
  var MO = "January February March April May June July August September October November December".split(" "), WD = "Sunday Monday Tuesday Wednesday Thursday Friday Saturday".split(" ");
  var LEN = { Basketball: 140, Hockey: 150, Baseball: 160, Soccer: 115, Football: 190 }, T0 = 540, T1 = 1440;
  var svg = $("svg"), layer = $(".la-m"), truck = $(".la-tk"), still = matchMedia("(prefers-reduced-motion:reduce)").matches, days = {}, first, last, cur, mon, run = 0;
  function iso(y, m, d) { return y + "-" + ("0" + (m + 1)).slice(-2) + "-" + ("0" + d).slice(-2); }
  function date(s) { var p = s.split("-"); return new Date(+p[0], p[1] - 1, +p[2]); }
  function key(d) { return iso(d.getFullYear(), d.getMonth(), d.getDate()); }
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function clock(m) { m = Math.round(m / 5) * 5; var h = Math.floor(m / 60) % 24, n = m % 60; return ((h + 11) % 12 + 1) + (n ? ":" + ("0" + n).slice(-2) : "") + (h < 12 ? " am" : " pm"); }
  function span(a, b) { var x = clock(a), y = clock(b); return (x.slice(-2) === y.slice(-2) ? x.slice(0, -3) : x) + " to " + y; }
  function num(n) { return String(n).replace(/\B(?=(\d{3})+$)/g, ","); }
  /* "October 1, 2 & 5, 2027" and "April 9–11 & 16–18, 2027" name their own days; anything else runs from start to end */
  function dates(e) {
    var o = [], m = /&/.test(e.when) && e.when.match(/([A-Z][a-z]+) ([\d–, &]+), (\d{4})/), i = m ? MO.indexOf(m[1]) : -1, a, b;
    if (i >= 0) { m[2].split(/, | & /).forEach(function (s) { a = s.split("–"); for (b = +a[0]; b <= +(a[1] || a[0]); b++) o.push(iso(+m[3], i, b)); }); return o; }
    for (a = date(e.start), b = date(e.end); a <= b && o.length < 40; a.setDate(a.getDate() + 1)) o.push(key(a)); return o;
  }
  function crowd(e) { var h = e.group === "games" && / at (.+)$/.exec(e.name); return h ? h[1].replace(/^(Los Angeles|LA|Anaheim) /, "") + " fans" : "the " + e.name.replace(/^The /, "").replace(/ \(.*/, "") + " crowd"; }
  function miles(a, b) { var r = Math.PI / 180, x = (b[1] - a[1]) * r * Math.cos((a[0] + b[0]) / 2 * r), y = (b[0] - a[0]) * r; return Math.sqrt(x * x + y * y) * 3958.8; }
  function read(L) {
    L.forEach(function (e) {
      var t = /(\d{1,2}):(\d\d) (AM|PM)/.exec(e.when), v = D.v[e.venue], s = t ? (t[1] % 12 + (t[3] === "PM" ? 12 : 0)) * 60 + +t[2] : 0, n = s ? s + (LEN[e.kind] || 180) : 0;
      var x = { n: e.name.replace(/^[A-Z]{3,4}: /, ""), k: e.kind, c: crowd(e), v: e.venue, p: v, city: e.city, s: s, e: n, game: e.group === "games" };
      if (v && miles(v, D.c) > 45) return; // Coachella and the like are on the calendar, not on an LA route
      dates(e).forEach(function (d) { (days[d] = days[d] || []).push(x); });
    });
  }
  /* two stops for one truck: 15 miles apart at most, at least 40 minutes with each crowd, slow city driving between them, a shift of six and a half hours or less */
  function plan(L) {
    var W = [], best = null;
    L.forEach(function (x) { if (!x.s || !x.p) return; W.push({ x: x, a: x.s - 90, b: x.s, w: "arrive" }, { x: x, a: x.e - 5, b: x.e + 45, w: "leave" }); });
    W.forEach(function (p) { W.forEach(function (q) {
      if (p === q || p.x === q.x) return; var d = miles(p.x.p, q.x.p), t = p.x.v === q.x.v ? 0 : Math.ceil((10 + d * 1.35 * 4) / 5) * 5, go = Math.min(p.b, q.b - 40 - t), on = Math.max(q.a, go + t), a = go - p.a, b = q.b - on, s;
      if (d > 15 || a < 40 || b < 40 || q.b - p.a > 390) return; s = a + b - (q.b - p.a) * .12 + ((p.x.p[2] || 0) + (q.x.p[2] || 0)) / 4000 - d * 1.5;
      if (!best || s > best.s) best = { s: s, p: p, q: q, d: d, t: t, go: go, on: on };
    }); }); return best;
  }
  function month() {
    var y = +mon.slice(0, 4), m = +mon.slice(5) - 1, h = "", n = new Date(y, m + 1, 0).getDate(), i, k, c;
    $(".la-mo b").textContent = MO[m] + " " + y; "S M T W T F S".split(" ").forEach(function (d) { h += '<span aria-hidden="true">' + d + "</span>"; });
    for (i = 0; i < new Date(y, m, 1).getDay(); i++) h += "<span></span>";
    for (i = 1; i <= n; i++) { k = iso(y, m, i); c = (days[k] || []).length; h += '<button type="button" data-d="' + k + '" data-n="' + Math.min(3, c) + '" aria-pressed="' + (k === cur) + '"' + (k < first ? " disabled" : "") + ' aria-label="' + MO[m] + " " + i + ", " + (c ? c + (c > 1 ? " crowds" : " crowd") : "no big crowd") + '">' + i + "</button>"; }
    $(".la-g").innerHTML = h; var B = box.querySelectorAll(".la-mo button"); B[0].disabled = mon <= first.slice(0, 7); B[1].disabled = mon >= last.slice(0, 7);
  }
  function el(n, a, t) { var e = document.createElementNS(NS, n), k; for (k in a) e.setAttribute(k, a[k]); if (t) e.textContent = t; return e; }
  function px() { var m = $(".la-map"); return 1 / Math.min(Math.max(1, m.clientWidth) / D.w[2], Math.max(1, m.clientHeight) / D.w[3]); }
  function xy(p) { return [(p[1] + 118.535) * .82884 * 14624.7, (34.12 - p[0]) * 14624.7]; }
  function map(L, P) {
    var u = px(), S = [], seen = {}, n = 0, i, j, k, a, b, d, w, off = $(".la-off"); svg.style.fontSize = 15 * u + "px"; layer.textContent = ""; off.innerHTML = ""; cancelAnimationFrame(run); truck.hidden = true;
    L.forEach(function (x) {
      if (seen[x.v]) { x.i = seen[x.v]; return; } x.i = seen[x.v] = ++n; if (!x.p) return; var q = xy(x.p);
      if (q[0] < 60 || q[0] > 3940 || q[1] < D.w[1] + 40 || q[1] > D.w[1] + D.w[3] - 40) { var o = document.createElement("span"), f = miles(D.c, x.p); o.innerHTML = "<b>" + x.i + "</b>" + esc(x.p[3] || x.city.split(",")[0]) + ", " + Math.round(f) + " miles from downtown"; off.appendChild(o); return; }
      S.push({ x: q[0], y: q[1], tx: q[0], ty: q[1], r: (13 + Math.min(11, (x.p[2] || 9000) / 7000)) * u, i: x.i, v: x.v, name: x.p[3] || x.v });
    });
    for (k = 0; k < 60; k++) for (i = 0; i < S.length; i++) for (j = i + 1; j < S.length; j++) { a = S[i]; b = S[j]; d = Math.hypot(b.x - a.x, b.y - a.y) || 1; w = a.r + b.r + 5 * u - d; if (w > 0) { var ux = d > 1 ? (b.x - a.x) / d : 1, uy = d > 1 ? (b.y - a.y) / d : 0; a.x -= ux * w / 2; a.y -= uy * w / 2; b.x += ux * w / 2; b.y += uy * w / 2; } }
    S.forEach(function (s) { if (Math.hypot(s.x - s.tx, s.y - s.ty) > s.r) layer.appendChild(el("line", { "class": "tie", x1: s.x, y1: s.y, x2: s.tx, y2: s.ty })); });
    var A = P && S.filter(function (s) { return s.v === P.p.x.v; })[0], B = P && S.filter(function (s) { return s.v === P.q.x.v; })[0], leg = null;
    if (A && B && A !== B) { d = Math.hypot(B.x - A.x, B.y - A.y); leg = el("path", { "class": "leg", d: "M" + A.x + " " + A.y + "Q" + ((A.x + B.x) / 2 + (B.y - A.y) * .16) + " " + ((A.y + B.y) / 2 - (B.x - A.x) * .16) + " " + B.x + " " + B.y }); layer.appendChild(leg); }
    // names go wherever they don't cover another marker or name; a district label steps aside for a marker
    var R = S.map(function (s) { return [s.x - s.r, s.y - s.r, s.x + s.r, s.y + s.r]; }), wide = $(".la-map").clientWidth > 640;
    function hit(b, me) { return R.some(function (r, k) { return k !== me && b[0] < r[2] && b[2] > r[0] && b[1] < r[3] && b[3] > r[1]; }); }
    S.forEach(function (s, k) {
      var g = el("g", { "class": "m", transform: "translate(" + s.x + " " + s.y + ")" }), w = s.name.length * 9.2 * u, h = 11 * u, gap = s.r + 7 * u;
      g.appendChild(el("circle", { "class": "r", r: s.r })); g.appendChild(el("circle", { r: s.r })); g.appendChild(el("text", { dy: ".36em" }, String(s.i)));
      if (wide) {
        var O = [["start", gap, 0, 0], ["end", -gap, 0, -w], ["middle", 0, -gap - 8 * u, -w / 2], ["middle", 0, gap + 8 * u, -w / 2]].filter(function (o) { var x = s.x + o[1] + o[3], y = s.y + o[2]; o[4] = [x, y - h, x + w, y + h]; return o[4][2] < 4000 && !hit(o[4], k); })[0];
        if (O) { R.push(O[4]); g.appendChild(el("text", { "class": "nm", dy: ".34em", x: O[1], y: O[2], style: "text-anchor:" + O[0] }, s.name)); }
      }
      layer.appendChild(g);
    });
    [].forEach.call(svg.querySelectorAll("text[data-l]"), function (e) { var w = e.textContent.length * 4.4 * u, x = +e.getAttribute("x"), y = +e.getAttribute("y") - 5 * u; e.style.display = hit([x - w, y - 10 * u, x + w, y + 10 * u], -1) ? "none" : ""; });
    if (leg) drive(leg, B.x < A.x);
  }
  function drive(leg, back) {
    var len = leg.getTotalLength(), t0 = 0, m = svg.getScreenCTM(), o = $(".la-map").getBoundingClientRect(); truck.className = "la-tk" + (back ? " back" : ""); truck.hidden = false;
    function put(f) { var p = leg.getPointAtLength(len * f), q = svg.getScreenCTM(); o = $(".la-map").getBoundingClientRect(); truck.style.transform = "translate(" + (p.x * q.a + q.e - o.left).toFixed(1) + "px," + (p.y * q.d + q.f - o.top).toFixed(1) + "px)"; }
    if (still) return put(.5);
    function step(t) { t0 = t0 || t; var k = ((t - t0) / 5200) % 1.3, f = Math.min(1, k); put(f * f * (3 - 2 * f)); run = requestAnimationFrame(step); } run = requestAnimationFrame(step);
  }
  function pc(m) { return Math.max(0, Math.min(100, (m - T0) / (T1 - T0) * 100)); }
  function bar(a, b, c, t) { var x = pc(a), y = pc(b); return "<i" + (c ? ' class="' + c + '"' : "") + ' style="left:' + x.toFixed(2) + "%;width:" + Math.max(.4, y - x).toFixed(2) + '%">' + (t || "") + "</i>"; }
  function show(k) {
    cur = k; var d = date(k), L = (days[k] || []).slice().sort(function (a, b) { return ((b.p || [])[2] || 0) - ((a.p || [])[2] || 0); }), P = plan(L), nice = WD[d.getDay()] + ", " + MO[d.getMonth()] + " " + d.getDate(), long = MO[d.getMonth()] + " " + d.getDate() + ", " + d.getFullYear();
    if (k.slice(0, 7) !== mon) mon = k.slice(0, 7); month(); map(L, P);
    $(".la-day h3").textContent = nice + (L.length ? ": " + (L.length === 1 ? "one crowd" : L.length + " crowds") : "");
    var h = L.map(function (x) {
      var seats = x.p && x.p[2] ? (x.game || x.p[2] < 60000 ? "up to " : "") + num(x.p[2]) + " seats" : "";
      return '<div class="la-r"><div class="la-w"><b>' + x.i + "</b><div><strong>" + esc(x.n) + "</strong><small>" + esc(x.p && x.p[3] || x.v) + (seats ? ", " + seats : "") + "</small></div></div>" +
        '<div class="la-tl">' + (x.s ? bar(x.s - 90, x.s) + bar(x.s, x.e, "in") + bar(x.e, x.e + 45) : '<i class="all"></i><em>' + (x.game || /Concert|Wrestling|Football/.test(x.k) ? "Start time not announced yet" : "Hours on the event\u2019s own site") + "</em>") + (x.s ? '<span class="sr">Arriving about ' + span(x.s - 90, x.s) + ", leaving about " + span(x.e, x.e + 45) + "</span>" : "") + "</div></div>";
    }).join("");
    if (P) h += '<div class="la-r tk"><div class="la-w"><b aria-hidden="true">&#10003;</b><div><strong>One truck, two crowds</strong><small>' + span(P.p.a, P.q.b) + '</small></div></div><div class="la-tl">' + bar(P.p.a, P.q.b, "in") + bar(P.p.a, P.go, "", "<b>" + P.p.x.i + "</b>") + bar(P.on, P.q.b, "", "<b>" + P.q.x.i + "</b>") + "</div></div>";
    $(".la-rows").innerHTML = h; $(".la-ax").hidden = $(".la-key").hidden = !L.some(function (x) { return x.s; });
    var say, nm = function (x) { return esc(x.p && x.p[3] || x.v); }, big = L[0], at = function (w) { return w.w; };
    if (P) say = "<b>One truck can reach " + (L.length > 2 ? "two of these crowds" : "both crowds") + ".</b> Work the streets around " + nm(P.p.x) + " from " + span(P.p.a, P.go) + " as " + esc(P.p.x.c) + " " + at(P.p) + (P.p.x.v === P.q.x.v ? ", then stay for " + esc(P.q.x.c) + ", who " + at(P.q) + " from " + span(P.on, P.q.b) + "." : ". Then head to " + nm(P.q.x) + " from " + span(P.on, P.q.b) + " as " + esc(P.q.x.c) + " " + at(P.q) + ". They\u2019re about " + (P.d < 1.5 ? "a mile" : Math.round(P.d) + " miles") + " apart, and this allows about " + P.t + " minutes to cross.");
    else if (!L.length) say = "<b>No big crowd in LA or Orange County on our calendar.</b> A quiet day suits a neighborhood route: downtown offices in the morning, Hollywood and The Grove in the afternoon, Koreatown and the Arts District at night.";
    else if (L.length > 1 && L.filter(function (x) { return x.s; }).length > 1) say = "<b>Pick one side of town.</b> These crowds are too far apart, or on the street at the same time, for one truck to do both well. The biggest venue is " + nm(big) + (big.p && big.p[2] ? ", up to " + num(big.p[2]) + " seats" : "") + ".";
    else if (L.some(function (x) { return x.s; })) { var o = L.filter(function (x) { return x.s; })[0]; say = "<b>Work " + nm(o) + " twice.</b> " + o.c.charAt(0).toUpperCase() + esc(o.c.slice(1)) + " arrive from about " + span(o.s - 90, o.s) + " and leave from about " + span(o.e, o.e + 45) + ". Fill the hours between with the restaurant streets nearby."; }
    else say = "<b>Plan around " + nm(big) + ".</b> The hours aren\u2019t on our calendar yet. Send us the date and we\u2019ll build the route when they\u2019re out.";
    $(".la-out p").innerHTML = say + " AOTC confirms the route and availability for your date.";
    var b = $(".la-out [data-book]"); b.dataset.book = "Los Angeles, " + nice + (P ? ": " + [P.p.x, P.q.x].map(function (x) { return x.p[3] || x.v; }).filter(function (v, i, a) { return a.indexOf(v) === i; }).join(" + ") : L.length ? ": " + (big.p && big.p[3] || big.v) : ""); b.dataset.dates = long; b.firstChild.nodeValue = "Ask about " + MO[d.getMonth()] + " " + d.getDate() + " ";
  }
  box.addEventListener("click", function (e) {
    var b = e.target.closest("[data-d]"), m = e.target.closest(".la-mo button"); if (b) { show(b.dataset.d); var f = box.querySelector('[data-d="' + cur + '"]'); if (f) f.focus({ preventScroll: true }); }
    if (m) { var y = +mon.slice(0, 4), n = +mon.slice(5) - 1 + (m.dataset.go === "1" ? 1 : -1); mon = iso(y + Math.floor(n / 12), (n + 12) % 12, 1).slice(0, 7); month(); }
  });
  document.addEventListener("click", function (e) { var b = e.target.closest(".la-t [data-day]"); if (b && days[b.dataset.day]) { show(b.dataset.day); box.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); } });
  fetch("assets/events/los-angeles.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (L) {
    read(L); first = new Intl.DateTimeFormat("en-CA", { timeZone: "America/Los_Angeles", year: "numeric", month: "2-digit", day: "2-digit" }).format(new Date());
    var K = Object.keys(days).filter(function (k) { return k >= first; }).sort(); if (!K.length) return; last = K[K.length - 1]; box.classList.add("js");
    [].forEach.call(document.querySelectorAll(".la-t tr[data-d]"), function (r) { if (r.dataset.d < first) r.hidden = true; var h = r.querySelector("th"); h.innerHTML = '<button type="button" data-day="' + r.dataset.d + '">' + h.innerHTML + "</button>"; });
    var go = K.filter(function (k) { return plan(days[k]); })[0] || K[0]; mon = ""; show(go);
    var w = 0; addEventListener("resize", function () { var n = $(".la-map").clientWidth; if (n !== w) { w = n; show(cur); } });
  }).catch(function () {});
})();
