/* cost planner: a city, a real calendar with that city's events, days booked as a rotational slot or an exclusive route, and the starting price */
(function () {
  "use strict";
  var el = document.querySelector("[data-cost]"), src = document.getElementById("cost-data"); if (!el || !src) return;
  var D = JSON.parse(src.textContent), $ = function (s) { return el.querySelector(s); }, $$ = function (s) { return [].slice.call(el.querySelectorAll(s)); };
  var MN = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"], WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  var RATE = { s: D.price[0], x: D.price[1] }, NAME = { s: "Rotational slot", x: "Exclusive route" }, GR = { games: 1, races: 2, music: 3, shows: 4, parades: 5, political: 6 }, END = "2027-12-31";
  var slug = function (t) { return (t[0] + "-" + t[1]).toLowerCase().replace(/['.]/g, "").replace(/[^a-z0-9]+/g, "-"); };
  var town = D.towns.filter(function (t) { return slug(t) === "chicago-il"; })[0], plan = {}, mode = "s", example = true, seen = {}, by = {}, long = [], day = "", mon, words = "";
  var p2 = function (n) { return (n < 10 ? "0" : "") + n; }, iso = function (y, m, d) { return y + "-" + p2(m + 1) + "-" + p2(d); }, money = function (v) { return "$" + Math.round(v).toLocaleString("en-US"); };
  var n0 = new Date(), TODAY = iso(n0.getFullYear(), n0.getMonth(), n0.getDate());
  function dt(s) { var a = s.split("-"); return new Date(Date.UTC(+a[0], a[1] - 1, +a[2])); }
  function add(s, n) { var d = dt(s); d.setUTCDate(d.getUTCDate() + n); return iso(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()); }
  function nice(s, full) { var d = dt(s), w = WD[d.getUTCDay()], m = MN[d.getUTCMonth()]; return full ? w + ", " + m + " " + d.getUTCDate() : w.slice(0, 3) + ", " + m.slice(0, 3) + " " + d.getUTCDate(); }
  function put(s, t) { var n = $(s); if (n && n.textContent !== t) n.textContent = t; }
  function mk(tag, cls, txt) { var n = document.createElement(tag); if (cls) n.className = cls; if (txt != null) n.textContent = txt; return n; }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function chosen(k) { return Object.keys(plan).filter(function (d) { return !k || plan[d] === k; }).sort(); }
  function total() { return chosen("s").length * RATE.s + chosen("x").length * RATE.x; }
  function market() { return D.markets[town[3]] || null; }

  /* events */
  function load(done) {
    var m = market(), t = town; by = {}; long = [];
    if (!m) return done();
    function use(list) { if (t !== town) return; list.forEach(function (e) { var n = (dt(e.end) - dt(e.start)) / 864e5; if (n > 5) { long.push(e); return; } for (var i = 0; i <= n; i++) { var k = add(e.start, i); (by[k] = by[k] || []).push(e); } }); Object.keys(by).forEach(function (k) { by[k].sort(function (a, b) { return (b.f || 0) - (a.f || 0) || (GR[a.group] || 9) - (GR[b.group] || 9); }); }); done(); }
    if (seen[m[0]]) return use(seen[m[0]]);
    el.classList.add("wait");
    fetch("assets/events/" + m[0] + ".json").then(function (r) { return r.json(); }).then(function (j) { seen[m[0]] = j; el.classList.remove("wait"); use(j); }, function () { el.classList.remove("wait"); if (t === town) done(); });
  }
  function count(k) { return (by[k] || []).length; }
  function free(k) { return k > TODAY && k <= END; }
  function monthDays() { var n = new Date(Date.UTC(mon[0], mon[1] + 1, 0)).getUTCDate(), o = []; for (var i = 1; i <= n; i++) o.push(iso(mon[0], mon[1], i)); return o; }
  function busiest(n) { return monthDays().filter(free).sort(function (a, b) { return count(b) - count(a) || (dt(b).getUTCDay() % 6 === 0) - (dt(a).getUTCDay() % 6 === 0) || (a < b ? -1 : 1); }).slice(0, n).sort(); }
  function sample() { plan = {}; if (!market()) { var f = monthDays().filter(free).filter(function (d) { return dt(d).getUTCDay() > 3; }).slice(-3); f.forEach(function (d) { plan[d] = "s"; }); if (f.length) plan[f[f.length - 1]] = "x"; } else { var b = busiest(3), top = b.slice().sort(function (a, c) { return count(c) - count(a); })[0]; b.forEach(function (d) { plan[d] = d === top ? "x" : "s"; }); } day = chosen("x")[0] || chosen()[0] || ""; }

  /* the month */
  var grid = $(".cp-g"), cells = [];
  function draw(focus) {
    var first = new Date(Date.UTC(mon[0], mon[1], 1)).getUTCDay(), list = monthDays(), top = Math.max.apply(null, [1].concat(list.map(count)));
    put(".cp-mh h3", MN[mon[1]] + " " + mon[0]); grid.textContent = ""; cells = [];
    for (var i = 0; i < 42; i++) {
      var k = list[i - first]; if (!k) { grid.appendChild(mk("span", "cp-x")); continue; }
      var b = mk("button", "cp-c"), n = count(k); b.type = "button"; b.dataset.d = k; b.disabled = !free(k); b.appendChild(mk("b", "", dt(k).getUTCDate()));
      if (n) { var bar = mk("i"); bar.style.setProperty("--n", (n / top).toFixed(2)); b.appendChild(bar); b.appendChild(mk("em", "", n)); }
      b.appendChild(mk("u")); grid.appendChild(b); cells.push(b);
    }
    $(".cp-prev").disabled = iso(mon[0], mon[1], 1) <= TODAY; $(".cp-next").disabled = mon[0] === 2027 && mon[1] === 11;
    mark(); if (focus) { var c = cells.filter(function (x) { return x.dataset.d === focus; })[0]; if (c) c.focus(); }
  }
  function mark() {
    cells.forEach(function (b) { var k = b.dataset.d, t = plan[k], n = count(k); b.classList.toggle("s", t === "s"); b.classList.toggle("x", t === "x"); b.classList.toggle("now", k === day); b.setAttribute("aria-pressed", t ? "true" : "false"); b.lastChild.textContent = t ? money(RATE[t]) : ""; b.tabIndex = k === day || (!day && b === cells[0]) ? 0 : -1; b.setAttribute("aria-label", nice(k, 1) + (market() ? ", " + (n ? plural(n, "event") : "no events listed") : "") + (t ? ", " + NAME[t].toLowerCase() : "")); });
    if (!cells.some(function (b) { return b.tabIndex === 0; })) { var f = cells.filter(function (b) { return !b.disabled; })[0]; if (f) f.tabIndex = 0; }
  }

  /* what's on that day */
  function when(e, k) { var n = Math.round((dt(e.end) - dt(e.start)) / 864e5) + 1, h = /(\d{1,2}):(\d\d) ([AP])M/.exec(e.when || ""), t = n > 1 ? "day " + (Math.round((dt(k) - dt(e.start)) / 864e5) + 1) + " of " + n : h ? h[1] + (h[2] === "00" ? "" : ":" + h[2]) + " " + h[3].toLowerCase() + "m" : ""; return t + (/expected/.test(e.when || "") ? (t ? ", " : "") + "date expected" : ""); }
  function detail() {
    var box = $(".cp-day ul"), m = market(), l = by[day] || [], pg = town[4] ? town[4] + "-mobile-billboards.html" : ""; box.textContent = "";
    put(".cp-day h4", day ? nice(day, 1) : "Tap a day");
    put(".cp-day h4 + p", !m ? "We don't have an event calendar for " + town[0] + " yet." : !day ? "You'll see what's on around " + m[1] + "." : l.length ? plural(l.length, "event") + " in and around " + m[1] : "Nothing big on our " + m[1] + " list. A quiet day can be easier to book.");
    l.slice(0, 5).forEach(function (e) { var li = mk("li"), w = when(e, day); li.appendChild(mk("b", "", e.name)); li.appendChild(mk("span", "", e.venue + (w ? " · " + w : ""))); box.appendChild(li); });
    if (m && day && l.length < 4) {   // a quiet day: what comes next around there
      var had = l.slice(), left = 5 - l.length, first = true; for (var i = 1; i < 46 && left > 0; i++) { var k = add(day, i); (by[k] || []).forEach(function (e) { if (left < 1 || had.indexOf(e) >= 0) return; had.push(e); left--; if (first) { first = false; box.appendChild(mk("li", "nx", "Next up")); } var li = mk("li"); li.appendChild(mk("b", "", e.name)); li.appendChild(mk("span", "", nice(k) + " · " + e.venue)); box.appendChild(li); }); }
    }
    var a = $(".cp-more"), more = m && l.length > 5, u = m && m[2] ? m[2] + "#events" : pg; a.hidden = !u; if (u) { a.href = u; a.textContent = more ? "See the rest on the " + m[1] + " calendar" : m ? "See the full " + m[1] + " calendar" : "See " + town[0] + "'s 2027 dates"; }
  }

  /* the big billboards near this town: its own reading, or its market's */
  var bk = "avg";
  function bigs() { var b = D.big && (D.big[town[4]] || D.big[town[3]] || D.big[slug([town[0], ""]).replace(/-$/, "")]); return b ? { n: b[0], big: [b[1], b[2]], dig: b[3] ? [b[3], b[4]] : null } : null; }
  function days(r, k, w) { var a = Math.floor(r[0] / RATE[k]), z = Math.floor(r[1] / RATE[k]); return z < 1 ? "" : (a === z ? z : a < 1 ? "up to " + z : a + " to " + z) + " " + w + (z === 1 ? "" : "s"); }

  /* the receipt, the billboard next to it, and the break-even */
  function sum() {
    var t = total(), n = chosen().length, l = $(".rc-l"), ev = chosen().filter(count).length, name = town[0] + ", " + town[1], board = town[2];
    put(".rc-c", name); $(".rc-x").hidden = !example; l.textContent = "";
    ["s", "x"].forEach(function (k) { var d = chosen(k); if (!d.length) return; var h = mk("li", "rc-h"); h.appendChild(mk("b", "", NAME[k])); h.appendChild(mk("span", "", d.length + " × " + money(RATE[k]))); l.appendChild(h); d.slice(0, d.length > 7 ? 6 : 7).forEach(function (x) { var i = mk("li"); i.appendChild(mk("span", "", nice(x) + (x > "2027" ? "" : ", 2026"))); i.appendChild(mk("span", "", money(RATE[k]))); l.appendChild(i); }); if (d.length > 7) { var i = mk("li"); i.appendChild(mk("span", "", "and " + (d.length - 6) + " more days")); i.appendChild(mk("span", "", money((d.length - 6) * RATE[k]))); l.appendChild(i); } });
    if (!n) { var z = mk("li", "rc-0", "No days yet. Tap the calendar."); l.appendChild(z); }
    put(".rc-t span", n ? plural(n, "day") : "Total"); put(".rc-t b", n ? "from " + money(t) : "$0");
    put(".rc-n", ev && market() ? (ev === n ? (n === 1 ? "That's an event day" : "All " + n + " are event days") : ev === 1 ? "One is an event day" : ev + " are event days") + ", when trucks are in demand and the price can be higher." : "A starting price, not a quote.");
    var send = $(".cp-send"); send.disabled = !n; send.setAttribute("data-book", "Cost planner: " + name); send.setAttribute("data-dates", chosen().map(function (d) { return nice(d).replace(",", ""); }).join(", ") + (n ? ", " + chosen()[n - 1].slice(0, 4) : ""));
    put(".vs-p", n ? "from " + money(t) : "$0"); put(".vs-w", n ? "for " + plural(n, "day") + " in " + town[0] : "Tap your days above"); 
    var g = bigs(), r = g && g[bk], sel = $(".vs-sel"); sel.hidden = !g; $('.vs-sel [data-k="dig"]').hidden = !(g && g.dig);
    $$(".vs-sel button").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.k === (r ? bk : "avg") ? "true" : "false"); });
    $(".vs").classList.toggle("bg", !!r); $(".vs").classList.toggle("dg", !!r && bk === "dig");
    put(".vs-bn", !r ? "Average billboard" : bk === "dig" ? "Big digital billboard" : "Big highway billboard"); put(".vs-q", r ? money(r[0]) + " to " + money(r[1]) : money(board)); put(".vs-z", "for four weeks " + (r ? "near " + g.n : "in " + town[0]));
    var xs = chosen("x").length, ss = chosen("s").length; $(".vs").classList.toggle("x", xs && !ss ? true : ss && !xs ? false : mode === "x"); put(".vs-fl", n ? plural(n, "day") + (n > 1 ? ", the ones you pick" : ", the one you pick") : "Only the days you want");
    var sd = Math.floor(board / RATE.s), xd = Math.floor(board / RATE.x);
    put(".bd-s", r ? "Four weeks on one " + (bk === "dig" ? "big digital billboard" : "big highway billboard") + " near " + g.n + " costs as much as " + days(r, "s", "slot day") + (days(r, "x", "exclusive day") ? ", or " + days(r, "x", "exclusive day") : "") + ", at our starting prices." : (sd > 2 ? "The price of that one billboard would start " + plural(sd, "slot day") + (xd ? " or " + plural(xd, "exclusive day") : "") + " on the truck, with three displays going where the people are." : "Billboards cost less in " + town[0] + " because they stay on one road. Your truck days put three displays in front of the crowd you pick.") + (D.note[slug(town)] ? " " + D.note[slug(town)] : "") + (g ? " A big highway billboard near " + g.n + " typically runs " + money(g.big[0]) + " to " + money(g.big[1]) + "." : ""));
    put(".bd-w", r ? "That's the typical range within 10 miles for the 14 × 48 ft class, from" : "The billboard price is the local average in"); put(".bd-u", r ? "Alluvit Media's calculator" : "Alluvit Media's index");
    $(".bd-u").href = r ? "https://www.alluvitmedia.com/billboard-calculator.php" : "https://www.alluvitmedia.com/billboard-advertising/" + town[1].toLowerCase() + "/" + (town[5] || slug([town[0], ""]).replace(/-$/, "")) + ".php";
    var v = +$(".be-v").value || 0; if (v < 1) { put(".be-n", "?"); put(".be-t", "Type the price of one sale above"); put(".be-m", ""); $$(".be-x button").forEach(function (b) { b.setAttribute("aria-pressed", "false"); }); return; }
    var c = Math.ceil(t / v), pd = Math.ceil(c / (n || 1)); put(".be-n", n ? c.toLocaleString("en-US") : "0"); put(".be-t", (c === 1 && n ? "sale" : "sales") + " at " + money(v) + (c === 1 && n ? " covers" : " cover") + (n ? " your " + plural(n, "truck day") : " your truck days"));
    put(".be-m", !n ? "Pick your days first." : (n > 1 && c > n ? "That's about " + pd.toLocaleString("en-US") + " a day. " : "") + "It counts sales against the starting price of " + money(t) + ", before your own costs.");
    $$(".be-x button").forEach(function (b) { b.setAttribute("aria-pressed", +b.dataset.v === v ? "true" : "false"); });
  }
  function truck() {
    el.classList.toggle("only", mode === "x"); put(".tl-t", mode === "x" ? "Every second is yours." : "Your ad shows for 10 seconds of every minute.");
    put(".tl-p", mode === "x" ? "An exclusive route runs only your brand, on a route planned only for you." : "That's a full loop of six brands. None of them competes with you."); turn();
  }
  /* the small truck: turn it, and put a picture, a video or words on its sides and rear */
  var step = 0, six = $$(".tl-b i"), stage = $(".spin"), spin = window.AOTCSpin && stage ? window.AOTCSpin(stage) : null, ads = {}, shown = "";
  function fit(s) { var b = s.parentNode, a = 12, z = 170, m, h = b.clientHeight * .86; while (z - a > 1) { m = (a + z) / 2; s.style.fontSize = m + "px"; if (s.scrollHeight <= h && s.scrollWidth <= s.clientWidth) a = m; else z = m; } s.style.fontSize = a + "px"; }
  function fill(mine, text) {   // what both screens show right now
    var key = [mine, text, ads.side && ads.side.url, ads.rear && ads.rear.url].join("|"); if (!spin || key === shown) return; shown = key;
    ["side", "rear"].forEach(function (k) {
      var c = spin.box[k].firstElementChild, a = mine && (ads[k] || (!words && (ads.side || ads.rear))), old = c.querySelector("video"); if (a && c.dataset.u === a.url) return; if (old) old.pause(); c.textContent = ""; c.dataset.u = a ? a.url : "";
      if (!a) { var s = mk("span", "", text); c.appendChild(s); fit(s); return; }
      var m = mk(a.video ? "video" : "img"); if (a.video) { m.muted = m.loop = m.autoplay = m.playsInline = true; m.setAttribute("muted", ""); } else m.alt = ""; m.addEventListener(a.video ? "loadedmetadata" : "load", function () { var r = (m.videoWidth || m.naturalWidth) / (m.videoHeight || m.naturalHeight) / (k === "side" ? 1.866 : 1.061); if (r > .8 && r < 1.25) m.className = "cov"; }); m.src = a.url; c.appendChild(m); if (a.video) { var p = m.play(); if (p && p.catch) p.catch(function () {}); }
    });
  }
  $$(".sp-f input").forEach(function (i) { i.addEventListener("change", function () {
    var f = i.files && i.files[0], l = i.parentNode, k = l.dataset.k, th = l.querySelector(".sp-th"), v; if (!f) return; if (!/^(image|video)\//.test(f.type)) { l.querySelector("span").textContent = "That file isn't a photo or video"; return; }
    if (ads[k]) URL.revokeObjectURL(ads[k].url); v = /^video/.test(f.type); ads[k] = { url: URL.createObjectURL(f), video: v }; l.classList.add("has"); l.querySelector("span").textContent = "Change it"; th.textContent = ""; var m = mk(v ? "video" : "img"); if (v) { m.muted = true; m.preload = "metadata"; } else m.alt = ""; m.src = ads[k].url; th.appendChild(m);
    step = 0; shown = ""; turn(); if (spin) spin.look(k === "side" ? 262 : 196);
  }); });
  function turn() { var mine = mode === "x" || step === 0; six.forEach(function (i, n) { i.className = (mode === "x" || !n ? "me" : "") + (n === step ? " on" : ""); }); el.classList.toggle("other", !mine); fill(mine, mine ? words || "Your ad here" : "Brand " + (step + 1)); }

  function all(focus) { draw(focus); detail(); sum(); }
  function tap(k, keep) { if (example) { example = false; if (!keep) plan = {}; } day = k; if (plan[k] === mode) delete plan[k]; else plan[k] = mode; mark(); detail(); sum(); say(); }
  function say() { var n = chosen().length; put(".cp-say", (day ? nice(day, 1) + (plan[day] ? ", " + NAME[plan[day]].toLowerCase() : ", not in your plan") + ". " : "") + (n ? plural(n, "day") + ", from " + money(total()) + "." : "No days yet.")); }

  grid.addEventListener("click", function (e) { var b = e.target.closest(".cp-c"); if (b && !b.disabled) tap(b.dataset.d); });
  grid.addEventListener("keydown", function (e) {
    var b = e.target.closest(".cp-c"), s = { ArrowLeft: -1, ArrowRight: 1, ArrowUp: -7, ArrowDown: 7 }[e.key]; if (!b || !s) return; e.preventDefault();
    var k = add(b.dataset.d, s); if (!free(k)) return; var y = +k.slice(0, 4), m = +k.slice(5, 7) - 1; day = k; if (y !== mon[0] || m !== mon[1]) { mon = [y, m]; draw(k); } else { mark(); cells[+k.slice(8) - 1].focus(); } detail();
  });
  function go(n) { var m = mon[1] + n; mon = [mon[0] + Math.floor(m / 12), (m + 12) % 12]; if (example) { sample(); } all(); }
  $(".cp-prev").addEventListener("click", function () { go(-1); }); $(".cp-next").addEventListener("click", function () { go(1); });
  $$(".vs-sel button").forEach(function (b) { b.addEventListener("click", function () { bk = b.dataset.k; sum(); }); });
  $$(".cp-mode button").forEach(function (b) { b.addEventListener("click", function () { mode = b.dataset.m; $$(".cp-mode button").forEach(function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); }); step = 0; if (example) Object.keys(plan).forEach(function (k) { plan[k] = mode; }); mark(); sum(); truck(); }); });
  $$(".cp-q button").forEach(function (b) { b.addEventListener("click", function () {
    var q = b.dataset.q, d = monthDays().filter(free), w = function (x) { return dt(x).getUTCDay(); }; example = false;
    if (q === "clear") plan = {}; else {
      if (q === "busy") d = busiest(3); if (q === "we") d = d.filter(function (x) { return w(x) > 4; });
      if (q === "wk") { var mo = d.filter(function (x) { return w(x) === 1; })[0]; d = mo ? [0, 1, 2, 3, 4].map(function (i) { return add(mo, i); }).filter(free) : d.slice(0, 5); }
      monthDays().forEach(function (x) { delete plan[x]; }); d.forEach(function (x) { plan[x] = mode; }); day = d[0] || day;
    } mark(); detail(); sum(); say(); }); });
  $(".be-v").addEventListener("input", sum);
  $(".tl-in").addEventListener("input", function () { words = this.value.trim(); step = 0; turn(); });
  $$(".be-x button").forEach(function (b) { b.addEventListener("click", function () { $(".be-v").value = b.dataset.v; sum(); }); });

  /* city or town */
  var inp = $("#cpCity"), box = $("#cpList"), at = -1, hits = [];
  function key(s) { return s.toLowerCase().replace(/\bsaint\b/g, "st").replace(/\bmount\b/g, "mt").replace(/[^a-z0-9 ]/g, ""); }
  function show(q) {
    var k = key(q).trim(); hits = D.towns.map(function (t) { var n = key(t[0]), f = key(t[0] + " " + t[1]); return [t, !k ? (t[4] ? 1 : 9) : n === k || f === k ? 0 : n.indexOf(k) === 0 || f.indexOf(k) === 0 ? (t[4] ? 1 : 2) : f.indexOf(" " + k) > 0 ? 3 : 9]; }).filter(function (h) { return h[1] < 9; }).sort(function (a, b) { return a[1] - b[1]; }).slice(0, k ? 8 : 90).map(function (h) { return h[0]; });
    box.textContent = ""; at = -1; hits.forEach(function (t, i) { var li = mk("li", "", t[0] + ", " + t[1]); li.id = "cpo" + i; li.setAttribute("role", "option"); li.setAttribute("aria-selected", "false"); li.addEventListener("mousedown", function (e) { e.preventDefault(); set(t); }); box.appendChild(li); });
    if (!hits.length) { var no = mk("li", "no", "Not on our price list yet. Try the nearest bigger city, or text (773) 708-1400."); no.setAttribute("role", "option"); no.setAttribute("aria-disabled", "true"); box.appendChild(no); }
    box.hidden = false; inp.setAttribute("aria-expanded", "true");
  }
  function hide() { box.hidden = true; inp.setAttribute("aria-expanded", "false"); inp.removeAttribute("aria-activedescendant"); inp.value = town[0] + ", " + town[1]; }
  function set(t) { town = t; hide(); load(function () { if (example) sample(); all(); }); put(".cp-say", town[0] + ", " + town[1]); }
  inp.addEventListener("focus", function () { inp.select(); show(""); }); inp.addEventListener("click", function () { if (box.hidden) show(""); }); inp.addEventListener("input", function () { show(inp.value); }); inp.addEventListener("blur", hide);
  inp.addEventListener("keydown", function (e) {
    if (e.key === "Escape") { hide(); return; } if (e.key === "Enter") { e.preventDefault(); var t = hits[at < 0 ? 0 : at]; if (!box.hidden && t) { set(t); } return; }
    if (e.key !== "ArrowDown" && e.key !== "ArrowUp") return; e.preventDefault(); if (box.hidden) show(""); if (!hits.length) return;
    at = (at + (e.key === "ArrowDown" ? 1 : -1) + hits.length) % hits.length; [].forEach.call(box.children, function (li, i) { li.setAttribute("aria-selected", i === at ? "true" : "false"); if (i === at) li.scrollIntoView({ block: "nearest" }); }); inp.setAttribute("aria-activedescendant", "cpo" + at);
  });

  /* links that open a plan, and the note that goes with a booking */
  function link() { var s = chosen("s"), x = chosen("x"); return "#plan=" + slug(town) + (example ? "" : (s.length ? "&s=" + s.join(",") : "") + (x.length ? "&x=" + x.join(",") : "")); }
  function read() {
    var h = /^#plan=([a-z0-9-]+)(.*)$/.exec(location.hash); if (!h) return false; var t = D.towns.filter(function (x) { return slug(x) === h[1]; })[0]; if (!t) return false; town = t;
    var got = {}; ["s", "x"].forEach(function (k) { var m = new RegExp("&" + k + "=([\\d,-]+)").exec(h[2]); if (m) m[1].split(",").forEach(function (d) { if (/^202[67]-\d\d-\d\d$/.test(d) && free(d)) got[d] = k; }); });
    var g = Object.keys(got).sort(); if (g.length) { plan = got; example = false; day = g[0]; mon = [+day.slice(0, 4), +day.slice(5, 7) - 1]; } return true;
  }
  $(".cp-link").addEventListener("click", function () { var b = this, u = location.href.split("#")[0] + link(); function ok() { b.textContent = "Link copied"; setTimeout(function () { b.textContent = "Copy a link to this plan"; }, 1800); } if (navigator.clipboard) navigator.clipboard.writeText(u).then(ok, function () { location.hash = link(); }); else location.hash = link(); });
  $(".cp-send").addEventListener("click", function () { setTimeout(function () {
    var f = document.querySelector("#bk [name=Brief]"), c = document.querySelector("#bk [name=City]"), t = ["s", "x"].map(function (k) { var d = chosen(k); return d.length ? NAME[k] + ": " + d.map(function (x) { return nice(x) + (by[x] ? " (" + by[x][0].name + ")" : ""); }).join(", ") : ""; }).filter(Boolean).join("\n") + "\nStarting price shown: from " + money(total()) + (words ? "\nOn the screen: " + words : "");
    if (c && (!c.value || c.value === c.getAttribute("data-pre"))) { c.value = town[0] + ", " + town[1]; c.setAttribute("data-pre", c.value); }
    if (f && (!f.value || f.value === f.getAttribute("data-pre"))) { f.value = t; f.setAttribute("data-pre", t); f.rows = 5; }
  }, 30); });
  window.addEventListener("hashchange", function () { if (read()) { open(); el.scrollIntoView(); } });
  function open() { inp.value = town[0] + ", " + town[1]; load(function () { if (example) sample(); all(); }); }

  var nx = dt(add(TODAY, 12)); mon = [Math.min(nx.getUTCFullYear(), 2027), nx.getUTCFullYear() > 2027 ? 11 : nx.getUTCMonth()];
  var linked = read(); inp.value = town[0] + ", " + town[1]; sample0(); truck(); el.classList.add("on");
  function sample0() { if (example) { sample(); } all(); if (linked) { open(); requestAnimationFrame(function () { el.scrollIntoView(); }); return; } if (!("IntersectionObserver" in window)) return open(); var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); open(); } }, { rootMargin: "600px" }); o.observe(el); }
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches && "IntersectionObserver" in window) { var tm = 0, held = 0; new IntersectionObserver(function (e) { clearInterval(tm); if (e[0].isIntersecting) tm = setInterval(function () { if (step === 0 && (words || ads.side || ads.rear) && ++held < 6) return; held = 0; step = (step + 1) % 6; turn(); }, 1000); }).observe(stage); }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { shown = ""; $$(".sp-c").forEach(function (c) { c.dataset.u = "-"; }); turn(); });
  window.AOTCCost = { state: function () { return { town: slug(town), plan: JSON.parse(JSON.stringify(plan)), total: total(), day: day, month: mon.join("-"), example: example, events: Object.keys(by).length }; } };
})();

/* the city price list: sort it, and open the rest */
(function () {
  "use strict";
  var t = document.querySelector(".bct"), s = document.querySelector(".bc-sort"), a = document.querySelector(".bc-all"); if (!t || !s || !a) return;
  var body = t.tBodies[0], rows = [].slice.call(body.rows), LIMIT = 20;
  function val(r) { return +r.cells[1].textContent.replace(/\D/g, ""); }
  function lay() { rows.forEach(function (r, i) { r.className = i < LIMIT ? "" : "m"; body.appendChild(r); }); }
  t.classList.remove("all"); s.hidden = a.hidden = false;
  a.addEventListener("click", function () { var first = body.querySelector("tr.m a"); t.classList.add("all"); a.hidden = true; if (first) first.focus({ preventScroll: true }); });
  s.addEventListener("click", function (e) {
    var b = e.target.closest("button"); if (!b) return; [].forEach.call(s.children, function (x) { x.setAttribute("aria-pressed", x === b ? "true" : "false"); });
    var k = b.getAttribute("data-s"); rows.sort(function (x, y) { return k === "az" ? x.cells[0].textContent.localeCompare(y.cells[0].textContent) : k === "lo" ? val(x) - val(y) : val(y) - val(x); }); lay();
  });
})();
