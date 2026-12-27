/* Event route planner (assets/planner.css): pick a day and an hour, see which streets the event has closed and where an LED
   truck can work, with the visitor's own words on its screen. Everything it knows is in the page's #plan-data block.
   Closure hours are a planning estimate: a set time before the first start until a set time after the last one.
   Optional: prefs + type (a different plan for each kind of day), rows (opening hours drawn above the truck), gates on a street that
   loops one way, note (a line about the day), chip (where the event is when it's off the map), view (camera limits),
   sets (one venue, many events: pick the event, then the day, then either possible start time), ko (a countdown to the start),
   beats (what happens next), keep (shapes the camera never loses), heldSay (the words before a street with limits), quiet (what to say when nothing is open), rows[].at (a place
   the camera takes in while that row is open). A link with data-fill="3-4-5" puts those days in the plan. */
(function () {
  "use strict";
  var el = document.querySelector("[data-plan]"), raw = document.getElementById("plan-data"); if (!el || !raw) return;
  var C = JSON.parse(raw.textContent), $ = function (s) { return el.querySelector(s); }, $$ = function (s) { return [].slice.call(el.querySelectorAll(s)); };
  var T0 = 420, T1 = 1440, calm = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
  var svg = $(".pl-map svg"), map = $(".pl-map"), mk = $(".pl-mk"), rng = $(".pl-range"), play = $(".pl-play"), days = $$(".pl-d"), plan = {}, E = C.sets, evs = $$(".pl-ev"), parts = $$(".pl-part"), kicks = $$(".pl-kick button"), set = 0, part = 0, late = 0, day = C.start[0], now = C.start[1], timer = 0, touched = false, ad = "", tone = 0, zoneNow = null, view = null;
  function clock(m) { m = m % 1440; var h = Math.floor(m / 60), q = m % 60; return (h % 12 || 12) + (q ? ":" + (q < 10 ? "0" : "") + q : "") + (h < 12 ? " am" : " pm"); }
  function put(s, t) { var n = $(s); if (n && n.textContent !== t) n.textContent = t; }

  /* what's closed, and where that leaves the truck */
  function windows(d) {
    var w = {};
    C.par.forEach(function (p) { if (p[0] !== d || !p[4]) return; var r = C.routes[p[4]], o = w[p[4]] || (w[p[4]] = { a: 1e9, b: 0, s: 1e9, n: [] }); o.a = Math.min(o.a, p[1] - r.before); o.s = Math.min(o.s, p[1]); o.b = Math.max(o.b, p[1] + (C.late && C.late[d] || r.after)); o.n.push(p); });
    (C.hold || []).forEach(function (h) { if (h[0] !== d) return; var o = w[h[1]] || (w[h[1]] = { a: 1e9, b: 0, s: 1e9, n: [] }); o.h = [h[2], h[3]]; });   // streets shut to cars with no parade on them
    return w;
  }
  var why = "";
  function pick(d, m, w) {
    var list = C.dayPref[d]; why = ""; if (!list) (C.prefs ? C.prefs[C.type[d]] : C.pref).some(function (p) { if (m >= p[0] && m < p[1]) { list = p[2]; why = p[3] || ""; return true; } });
    return (list || []).filter(function (z) { return !C.zones[z].block.some(function (r) { return w[r] && m >= w[r].a && m < w[r].b; }); })[0] || "";
  }
  window.AOTCPlan = { zone: function (d, m) { return pick(d, m, windows(d)); }, windows: windows };   // the page's own table is checked against this

  /* the camera: frames the streets that are closed right now, and the truck */
  var box = {}, seenKey = null;
  function bounds(id) { var r; if (!box[id]) { r = document.getElementById(id).getBBox(); box[id] = [r.x, r.y, r.x + r.width, r.y + r.height]; } return box[id]; }
  function frame(ids) {
    var W = map.clientWidth || 800, H = map.clientHeight || 500, small = W < 560, b = [1e9, 1e9, -1e9, -1e9], V = C.view || { min: [1900, 1150], pad: [170, 180] }, pad = V.pad[small ? 1 : 0], x, y, vw, vh;
    ids.forEach(function (id) { var r = bounds(id); b = [Math.min(b[0], r[0]), Math.min(b[1], r[1]), Math.max(b[2], r[2]), Math.max(b[3], r[3])]; });
    if (b[0] > b[2]) b = [1500, 700, 2700, 1700]; if (small) b[2] += pad * .6;
    vw = Math.min(C.size[0], Math.max(b[2] - b[0] + 2 * pad, (V.px ? (b[3] - b[1]) / (1 - (V.px[0] + V.px[1]) / H) : b[3] - b[1] + 2.3 * pad) * W / H, V.min[small ? 1 : 0])); vh = vw * H / W;
    x = Math.max(0, Math.min(C.size[0] - vw, (b[0] + b[2]) / 2 - vw / 2)); y = vh > C.size[1] ? (C.size[1] - vh) / 2 : V.px ? b[1] - V.px[0] * vh / H - (vh - (V.px[0] + V.px[1]) * vh / H - b[3] + b[1]) / 2 : Math.max(0, Math.min(C.size[1] - vh, (b[1] + b[3]) / 2 - vh / 2 - (small || V.px ? 0 : vh * .03)));
    return [x, y, vw, vh];
  }
  var scene = [];
  function setView(v) { view = v; svg.setAttribute("viewBox", v.map(function (n) { return n.toFixed(1); }).join(" ")); var u = v[2] / (map.clientWidth || 800); $(".pl-lbs").style.fontSize = (u * (map.clientWidth < 560 ? 10.5 : 12)).toFixed(2) + "px"; var f = C.far || [4.6, 6]; el.setAttribute("data-far", u > f[1] ? "2" : u > f[0] ? "1" : "0"); }
  var fly = 0;
  function go(v) {
    cancelAnimationFrame(fly); if (!view || calm) return setView(v);
    var a = view, t = performance.now(); (function s(n) { var k = Math.min(1, (n - t) / 900), e = 1 - Math.pow(1 - k, 3); setView(a.map(function (p, i) { return p + (v[i] - p) * e; })); if (k < 1) fly = requestAnimationFrame(s); })(t);
  }

  /* the truck, driving its street up and back */
  var road = null, len = 0, at = 0, last = 0, onScreen = false, gate = -1, stops = null;
  function gates() {   // how far along the loop each gate is
    if (stops) return stops; var p = [], i, n = 240; for (i = 0; i < n; i++) p.push(road.getPointAtLength(len * i / n));
    return stops = C.gates.map(function (g) { var b = 0, m = 1e9; p.forEach(function (q, i) { var k = (q.x - g[2]) * (q.x - g[2]) + (q.y - g[3]) * (q.y - g[3]); if (k < m) { m = k; b = i; } }); return len * b / n; });
  }
  function passing() { var s = gates(), i, g = 0, m = 1e9, k; for (i = 0; i < s.length; i++) { k = (at % len - s[i] + len) % len; if (k < m) { m = k; g = i; } } if (g === gate) return; gate = g; $$(".pl-gt").forEach(function (n, i) { n.classList.toggle("on", i === g); }); put(".pl-chip", C.gates[g][0] + ": " + C.gates[g][1]); }
  function drive(t) {
    if (onScreen && road) {
      var dt = Math.min(60, t - last); last = t; at += calm ? 0 : dt * .045; var one = C.zones[zoneNow].loop, k = len ? at % (one ? len : 2 * len) : 0, p = road.getPointAtLength(k > len ? 2 * len - k : k); if (one && C.gates) passing();
      var px = (p.x - view[0]) / view[2] * map.clientWidth, half = 72, sx = Math.max(half - px, Math.min(0, map.clientWidth - half - px)); mk.style.setProperty("--sx", (px > 0 && px < map.clientWidth ? sx : 0).toFixed(0) + "px");   // keep the ad inside the map
      mk.style.transform = "translate(" + px.toFixed(1) + "px," + ((p.y - view[1]) / view[3] * map.clientHeight).toFixed(1) + "px)";
    }
    if (onScreen) requestAnimationFrame(drive);
  }

  /* the ad on the screens */
  function fit(box) { var s = box.firstElementChild, a = 8, b = box.clientHeight || 60, m, top = b - 2 * parseFloat(getComputedStyle(box).paddingTop); while (b - a > 1) { m = (a + b) / 2; s.style.fontSize = m + "px"; if (s.scrollHeight <= top && s.scrollWidth <= s.clientWidth) a = m; else b = m; } s.style.fontSize = a + "px"; }
  function words() {
    var typed = $(".pl-ad").value.trim(); if (typed) return typed;
    var p = C.ads[ad || C.adStart]; return p[now < 720 ? 0 : now < 1080 ? 1 : 2];
  }
  function screens() { var t = words(), b = $(".pl-scr"); if (b.firstElementChild.textContent !== t) { b.firstElementChild.textContent = t; mk.querySelector("b").textContent = t; fit(b); } }

  /* the day at a glance: a bar for every closed route, and the truck's own row */
  function line(n, u, c) { return '<div class="pl-row ' + c + '"><span>' + n + "</span><i>" + u + "</i></div>"; }
  function gantt(d) {
    var w = windows(d), g = $(".pl-gantt"), full = Math.max(120, g.clientWidth - (map.clientWidth < 560 ? 70 : 92)), pc = function (m) { return (Math.max(T0, Math.min(T1, m)) - T0) / (T1 - T0) * 100; }, by = {}, h = "";
    var seen = {}, under = ""; (C.rows || []).forEach(function (r) { var o = r.by[d]; if (!o) return; var u = '<u' + (r.k ? ' class="k-' + r.k + '"' : "") + ' style="left:' + pc(o[0]) + "%;width:" + (pc(o[1]) - pc(o[0])) + '%"></u>'; if (r.end) under += line(r.n, u, "bx"); else seen[r.n] = (seen[r.n] || "") + u; });   // rows with one name share a line
    Object.keys(seen).forEach(function (n) { h += line(n, seen[n], "ev"); });
    Object.keys(w).forEach(function (k) { var n = C.routes[k].area; by[n] = by[n] || []; by[n].push(w[k]); });
    Object.keys(by).forEach(function (n) { h += '<div class="pl-row"><span>' + n + "</span><i>" + by[n].map(function (o) { return (o.n.length ? [[o.a, o.b]] : []).concat(o.h ? [o.h] : []).map(function (q) { return '<u style="left:' + pc(q[0]) + "%;width:" + (pc(q[1]) - pc(q[0])) + '%"></u>'; }).join(""); }).join("") + "</i></div>"; });
    var seg = [], m, z; for (m = T0; m < T1; m += 15) { z = pick(d, m, w); if (seg.length && seg[seg.length - 1][0] === z) seg[seg.length - 1][2] = m + 15; else seg.push([z, m, m + 15]); }
    h += '<div class="pl-row t"><span>Truck</span><i>' + seg.map(function (s) { return s[0] ? '<u style="left:' + pc(s[1]) + "%;width:" + (pc(s[2]) - pc(s[1])) + '%">' + ((pc(s[2]) - pc(s[1])) / 100 * full > 7 * C.zones[s[0]].short.length + 12 ? "<em>" + C.zones[s[0]].short + "</em>" : "") + "</u>" : ""; }).join("") + "</i></div>";
    g.innerHTML = h + under; el.style.setProperty("--rows", Object.keys(by).length + 1);
  }

  function hour() {
    var w = windows(day), shut = [], roll = [], held = [], ids = [], z = pick(day, now, w);
    Object.keys(C.routes).forEach(function (k) {
      var o = w[k], v = o && now >= o.a && now < o.b, s = v || (o && o.h && now >= o.h[0] && now < o.h[1]), r = v && now >= o.s; $("#r-" + k).classList.toggle("shut", !!s); var b = $("#b-" + k); if (b) b.classList.toggle("on", !!r);
      if (s) { ids.push("r-" + k); var n = C.routes[k]; if (r) { var live = o.n.filter(function (p) { return p[1] <= now; }); roll.push(live[live.length - 1][2] + " (" + n.area + ")"); } else if (!v) held.push(n.held); else shut.push(n.area + ", ahead of " + o.n[0][2]); }
    });
    var c = clock(now).split(" "); put(".pl-t b", c[0]); put(".pl-t i", now >= 1440 ? "am" : c[1]); put(".pl-t span", C.days[day][2]);
    var off = C.par.filter(function (p) { return p[0] === day && !p[4]; }).map(function (p) { return p[3] + " " + (p[5] || clock(p[1])); });
    var open = (C.rows || []).map(function (r) { var o = r.by[day]; var on = !!o && now >= o[0] && now < o[1]; if (r.k) el.classList.toggle("now-" + r.k, on); if (on && r.at) ids.push(r.at); return !o || !r.say ? "" : now < o[0] ? r.say[0].replace("{}", clock(o[0])) : now < o[1] ? r.say[1].replace("{}", clock(o[1])) : r.say[2]; }).filter(Boolean).join(" ");
    put(".pl-shut dd", (roll.length || shut.length || held.length ? (roll.length ? "Rolling: " + roll.join(", ") + ". " : "") + (shut.length ? "Clearing: " + shut.join("; ") + ". " : "") + (held.length ? (C.heldSay || "Shut to cars: ") + held.join(", ") + ". " : "") : C.rows ? "" : "No parade closures on this map at this hour.") + open || C.quiet || "");
    var next = C.beats && (C.beats[day] || []).filter(function (b) { return b[0] >= now; })[0], ko = C.ko && C.ko[day];
    if (ko) put(".pl-chip", typeof ko === "string" ? ko : now < ko[0] ? span(ko[0] - now) + " to " + ko[2] : now < ko[1] ? ko[3] : ko[4]);
    put(".pl-off", next ? (next[0] === now ? "Now: " : "Next, at " + clock(next[0]) + ": ") + next[1] : C.note ? C.note[day] : off.length ? "Also today, off this map: " + off.join(", ") + "." : "");
    if (z !== zoneNow) {
      zoneNow = z; $$(".pl-z").forEach(function (n) { n.classList.toggle("on", n.id === "z-" + z); }); mk.hidden = !z;
      if (z) { road = $("#z-" + z); len = road.getTotalLength(); at = C.zones[z].loop ? 0 : calm ? len / 2 : len * .3; gate = -1; put(".pl-go h3", C.zones[z].n); put(".pl-go p", C.zones[z].s); if (!ko && C.zones[z].chip) put(".pl-chip", C.zones[z].chip); } else { road = null; put(".pl-go h3", C.rest ? C.rest[0] : "Rest hour"); put(".pl-go p", C.rest ? C.rest[1] : "Every street on the plan is closed or boxed in."); put(".pl-who", ""); }
    }
    if (z) { ids.push("z-" + z); var who = why || C.zones[z].w; if (typeof who !== "string") who = who.filter(function (q) { return now < q[0]; })[0][1]; put(".pl-who", who); }
    ids = ids.concat(C.keep || []); if (ids.join() !== seenKey) { seenKey = ids.join(); scene = ids; go(frame(ids)); }
    rng.value = now; rng.setAttribute("aria-valuetext", clock(now)); el.style.setProperty("--at", ((now - T0) / (T1 - T0)).toFixed(4)); screens();
  }
  function span(m) { var h = Math.floor(m / 60), q = m % 60; return (h ? h + (h > 1 ? " hours" : " hour") : "") + (h && q ? " " : "") + (q ? q + " min" : ""); }
  function press(list, on) { list.forEach(function (b, i) { b.setAttribute("aria-pressed", i === on ? "true" : "false"); }); }
  /* one venue, many events: which event, which of its days, and which start time this day number stands for */
  function whole() { var s = E[set]; return s.d.map(function (d, i) { return late && s.k && s.k[0] === i ? s.k[1] : d; }); }
  function where(d) {
    E.some(function (s, i) { var p = s.d.indexOf(d), k = s.k; if (k && k[1] === d) { p = k[0]; late = 1; } else if (k && p === k[0]) late = 0; if (p < 0) return false; set = i; part = p; return true; });
    var s = E[set]; press(evs, set); press(parts, part); press(kicks, late); parts.forEach(function (b, i) { b.textContent = C.days[s.d[i]][1]; });
    $(".pl-kick").hidden = !(s.k && s.k[0] === part);
  }
  function setDay(d) {
    day = d; if (E) where(d); else press(days, d);
    var b = E ? evs[set] : days[d], s = b.parentNode; if (s.scrollWidth > s.clientWidth) s.scrollTo({ left: b.offsetLeft - s.clientWidth / 2 + b.offsetWidth / 2, behavior: calm ? "auto" : "smooth" });
    gantt(d); hour(); tray();
  }
  function say() { put(".pl-say", clock(now) + ", " + C.days[day][2] + ". " + $(".pl-shut dd").textContent + " Truck: " + $(".pl-go h3").textContent + "."); }
  function stop() { clearInterval(timer); timer = 0; play.setAttribute("aria-pressed", "false"); put(".pl-play span", "Play"); }
  function start(from) { if (from != null) now = from; else if (now >= T1) now = T0; play.setAttribute("aria-pressed", "true"); put(".pl-play span", "Pause"); clearInterval(timer); timer = setInterval(function () { now += 15; hour(); if (now >= T1) stop(); }, 360); }
  function mine() { touched = true; if (timer) stop(); }

  /* the plan: days picked, what that costs at the national guide price, and one button to send it */
  function short(i) { return C.days[i][1]; }
  function order(a, b) { return C.days[a][0] < C.days[b][0] ? -1 : C.days[a][0] > C.days[b][0] ? 1 : a - b; }
  function keepDay(d) { var n = {}, twin = -1; if (E) E.forEach(function (s) { var k = s.k; if (k && s.d[k[0]] === d) twin = k[1]; if (k && k[1] === d) twin = s.d[k[0]]; }); Object.keys(plan).forEach(function (x) { if (+x !== twin) n[x] = 1; }); n[d] = 1; plan = n; }   // a day is in the plan once, at one start time
  function dropDay(d) { var n = {}; Object.keys(plan).forEach(function (x) { if (+x !== d) n[x] = 1; }); plan = n; }
  function tray() {
    var k = Object.keys(plan).map(Number).sort(order), n = k.length, add = $(".pl-add"), send = $(".pl-send"), money = function (v) { return "$" + v.toLocaleString("en-US"); };
    days.forEach(function (b, i) { b.classList.toggle("in", !!plan[i]); });
    if (E) { evs.forEach(function (b, i) { b.classList.toggle("in", k.some(function (d) { return E[i].d.indexOf(d) >= 0 || (E[i].k && E[i].k[1] === d); })); }); whole().forEach(function (d, i) { parts[i].classList.toggle("in", !!plan[d]); }); var all = $(".pl-all"); if (all) all.hidden = whole().every(function (d) { return plan[d]; }); }
    add.setAttribute("aria-pressed", plan[day] ? "true" : "false"); add.textContent = plan[day] ? "✓ " + short(day) + " is in your plan" : "Add " + short(day) + " to my plan";
    put(".pl-sum b", n ? n + (n > 1 ? " days: " : " day: ") + k.map(short).join(", ") : "Your plan is empty");
    put(".pl-sum span", n ? money(n * C.price[0]) + " to " + money(n * C.price[1]) + " at the national guide price" : "Add a day to see what it would cost");
    send.disabled = !n; send.setAttribute("data-dates", k.map(short).join(", ") + (n ? ", 2027" : ""));
  }
  function brief() {
    var f = document.querySelector("#bk [name=Brief]"); if (!f || (f.value && f.value !== f.getAttribute("data-pre"))) return;
    var t = Object.keys(plan).map(Number).sort(order).map(function (d) { var w = windows(d), s = []; for (var m = T0; m < T1; m += 60) { var z = pick(d, m, w); if (z && s.indexOf(C.zones[z].short) < 0) s.push(C.zones[z].short); } return short(d) + (C.tag && C.tag[d] ? " (" + C.tag[d] + ")" : "") + ": " + s.join(", "); }).join("\n");
    t += "\nOn the screen: " + words(); f.value = t; f.setAttribute("data-pre", t); f.rows = 5;
  }

  if (E) {
    evs.forEach(function (b, i) { b.addEventListener("click", function () { mine(); set = i; setDay(whole()[E[i].p]); say(); }); });
    parts.forEach(function (b, i) { b.addEventListener("click", function () { mine(); setDay(whole()[i]); say(); }); });
    kicks.forEach(function (b, i) { b.addEventListener("click", function () { var had = plan[day]; mine(); late = i; var d = whole()[part]; if (had) keepDay(d); setDay(d); say(); }); });
    if ($(".pl-all")) $(".pl-all").addEventListener("click", function () { mine(); whole().forEach(keepDay); tray(); $(".pl-send").focus(); });
  } else days.forEach(function (b, i) { b.addEventListener("click", function () { mine(); setDay(i); say(); }); });
  rng.addEventListener("input", function () { mine(); now = +rng.value; hour(); }); rng.addEventListener("change", say);
  play.addEventListener("click", function () { touched = true; if (timer) { stop(); say(); } else start(); });
  $(".pl-ad").addEventListener("input", screens);
  $$(".pl-ch").forEach(function (b) { b.addEventListener("click", function () { ad = b.getAttribute("data-ad"); $(".pl-ad").value = ""; $$(".pl-ch").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); screens(); }); });
  $$(".pl-sw button").forEach(function (b) { b.addEventListener("click", function () { el.setAttribute("data-tone", b.getAttribute("data-tone")); $$(".pl-sw button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); }); });
  $(".pl-add").addEventListener("click", function () { mine(); if (plan[day]) dropDay(day); else keepDay(day); tray(); });
  $(".pl-send").addEventListener("click", function () { setTimeout(brief, 30); });
  $(".pl-link").addEventListener("click", function () { var u = location.href.split("#")[0] + "#map-" + C.days[day][0] + "-" + now + (E && E[set].k && E[set].k[1] === day ? "-late" : ""), b = this; function ok() { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy a link to this view"; }, 1800); } if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { location.hash = u.split("#")[1]; }); else location.hash = u.split("#")[1]; });
  document.addEventListener("click", function (e) { var a = e.target.closest && e.target.closest("[data-goto]"); if (!a) return; var p = a.getAttribute("data-goto").split("-"); mine(); now = +p[1]; setDay(+p[0]); });

  document.addEventListener("click", function (e) {   // load a ready-made set of days
    var a = e.target.closest && e.target.closest("[data-fill]"), k; if (!a) return; k = a.getAttribute("data-fill").split("-").map(Number); mine(); plan = {}; k.forEach(keepDay); setDay(k[0]); say();
  });

  document.addEventListener("click", function (e) {   // put the truck at one gate
    var a = e.target.closest && e.target.closest("[data-gate]"), m; if (!a) return; mine();
    if (!C.zones[zoneNow] || !C.zones[zoneNow].loop) { for (m = 600; m < T1; m += 15) if ((C.zones[pick(day, m, windows(day))] || {}).loop) { now = m; break; } hour(); }
    at = gates()[+a.getAttribute("data-gate")]; gate = -1;
  });

  /* open on a shared link, on the real day and hour during the event, or on the busiest day */
  var h = /^#map-(\d{4}-\d\d-\d\d)-(\d+)(-late)?$/.exec(location.hash);
  function find(d) { for (var i = 0; i < C.days.length; i++) if (C.days[i][0] === d) return i; return -1; }
  if (h && find(h[1]) >= 0) { day = find(h[1]); if (h[3] && E) E.forEach(function (s) { if (s.k && s.d[s.k[0]] === day) day = s.k[1]; }); now = Math.max(T0, Math.min(T1, Math.round(h[2] / 15) * 15)); touched = true; var there = function () { $(".pl-days").scrollIntoView(); }; setTimeout(there, 60); window.addEventListener("load", function () { setTimeout(there, 60); }); }
  else try { var f = {}; new Intl.DateTimeFormat("en-CA", { timeZone: C.tz, year: "numeric", month: "2-digit", day: "2-digit", hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).formatToParts(new Date()).forEach(function (p) { f[p.type] = p.value; }); var i = find(f.year + "-" + f.month + "-" + f.day); if (i >= 0) { day = i; now = Math.max(T0, Math.round((+f.hour * 60 + +f.minute) / 15) * 15); touched = true; el.classList.add("live"); } } catch (e) {}
  el.classList.add("on"); setDay(day); if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fit($(".pl-scr")); });
  window.AOTCPlan.state = function () { return [day, now, set, part, late]; };
  var rs = 0; window.addEventListener("resize", function () { clearTimeout(rs); rs = setTimeout(function () { cancelAnimationFrame(fly); setView(frame(scene)); gantt(day); fit($(".pl-scr")); }, 120); });
  if ("IntersectionObserver" in window) {
    new IntersectionObserver(function (e) { var v = e[e.length - 1].isIntersecting; el.classList.toggle("seen", v); if (v && !onScreen) { onScreen = true; last = performance.now(); requestAnimationFrame(drive); } else if (!v) { onScreen = false; if (timer) stop(); } }).observe(map);
    var demo = new IntersectionObserver(function (e) { if (e[e.length - 1].intersectionRatio < .6) return; demo.disconnect(); if (!touched && !calm) start(C.demo || T0); }, { threshold: [.6] }); demo.observe(map);
  } else { onScreen = true; requestAnimationFrame(drive); }
})();
