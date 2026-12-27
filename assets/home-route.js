/* Homepage only. Three things:
   1. The street at the bottom of the window: a small AOTC truck drives as far along it as you've read, its screen names the
      section you're in (or shows your own ad, once you've made one in the studio), and a button names the next stop.
   2. The price skyline: one column a day from the real event calendar (assets/events/<market>.json); it hands the days to the calculator.
   3. The photo that follows the list of uses, and the proof panel that opens. */
(function () {
  "use strict";
  var d = document, still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var $ = function (s, r) { return (r || d).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || d).querySelectorAll(s)); };
  function el(tag, cls, txt) { var e = d.createElement(tag); if (cls) e.className = cls; if (txt != null) e.textContent = txt; return e; }

  /* ───────── the street ───────── */
  (function () {
    var stops = $$("[data-stop]").map(function (s) { var p = s.getAttribute("data-stop").split("|"); return { el: s, name: p[0], ask: p[1], top: 0 }; });
    if (stops.length < 3) return;
    var bar = el("div", "rb"), truck = el("div", "rb-t"), img = el("img"), scr = el("div", "rb-s"), txt = el("span"), go = el("button", "rb-go"), pre = el("span", "", "Next"), ask = el("b"), cv = null, own = false;
    img.src = "assets/road/truck-right.webp"; img.alt = ""; img.width = 640; img.height = 286;
    truck.setAttribute("aria-hidden", "true"); scr.appendChild(txt); truck.appendChild(img); truck.appendChild(scr);
    [["f", "rim-front.webp"], ["r", "rim-rear.webp"]].forEach(function (w) { var i = el("img", "rb-w " + w[0]); i.src = "assets/road/" + w[1]; i.alt = ""; truck.appendChild(i); });
    go.type = "button"; go.appendChild(pre); go.appendChild(ask); go.appendChild(el("i"));
    bar.appendChild(el("div", "rb-road")); bar.appendChild(truck); bar.appendChild(go); d.body.appendChild(bar);
    var ck = null, road = $("[data-road]"), at = -1, room = 0, tick = false, last = 0, first = 0;
    function measure() { stops.forEach(function (s) { s.top = s.el.getBoundingClientRect().top + scrollY; }); room = Math.max(0, go.offsetLeft - truck.offsetWidth - 24); last = stops[stops.length - 1].top; first = stops[1].top; }
    function draw() {
      tick = false; var y = scrollY, h = innerHeight, k = 0; ck = ck || d.getElementById("aotc-cookie");
      for (var i = 0; i < stops.length; i++) if (stops[i].top <= y + h * .45) k = i;
      var show = y > h * .55 && !(ck && ck.classList.contains("show")) && !(road && road.getBoundingClientRect().top < h);
      bar.classList.toggle("on", show);
      if (k !== at) { at = k; if (!own) txt.textContent = stops[k].name; var n = stops[k + 1]; go.hidden = !n; if (n) ask.textContent = n.ask; room = Math.max(0, (n ? go.offsetLeft : innerWidth) - truck.offsetWidth - 24); }
      var p = Math.min(1, Math.max(0, (y - first * .5) / Math.max(1, last - first * .5))), x = 12 + p * room;
      truck.style.transform = "translate3d(" + x.toFixed(1) + "px,0,0)"; if (!still) truck.style.setProperty("--x", (x * 5).toFixed(0));
    }
    function ask1() { if (!tick) { tick = true; requestAnimationFrame(draw); } }
    go.addEventListener("click", function () { var n = stops[at + 1]; if (!n) return; n.el.scrollIntoView({ behavior: still ? "auto" : "smooth", block: "start" }); });
    addEventListener("scroll", ask1, { passive: true });
    addEventListener("resize", function () { measure(); ask1(); });
    if (window.ResizeObserver) new ResizeObserver(function () { measure(); ask1(); }).observe(d.body);
    d.addEventListener("click", function () { setTimeout(ask1, 60); });   // the cookie notice was just answered
    addEventListener("aotc-studio-change", function (e) {
      own = !!(e.detail && e.detail.has);
      if (!own) { if (cv) cv.remove(); cv = null; at = -1; ask1(); return; }
      if (!cv) { cv = el("canvas"); cv.width = 480; cv.height = 258; scr.appendChild(cv); } txt.textContent = "";
      try { e.detail.draw(cv); } catch (x) { own = false; cv.remove(); cv = null; at = -1; ask1(); }
    });
    measure(); draw();
  })();

  /* ───────── the price skyline ───────── */
  (function () {
    var root = $("[data-pw]"); if (!root || !window.fetch) return;
    var sel = $("[data-pw-city]", root), box = $(".pw-days", root), sum = $(".pw-sum", root), list = $(".pw-ev", root), go = $(".pw-go", root), modes = $$(".pw-mode button", root);
    var N = 28, by = {}, days = [], on = {}, mode = "s", cache = {}, MO = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"], WD = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
    var key = function (t) { return t.getFullYear() + "-" + ("0" + (t.getMonth() + 1)).slice(-2) + "-" + ("0" + t.getDate()).slice(-2); }, day = function (k) { var p = k.split("-"); return new Date(+p[0], p[1] - 1, +p[2], 12); };
    var today = new Date(); today.setHours(12, 0, 0, 0);
    for (var i = 1; i <= N; i++) { var t = new Date(today); t.setDate(t.getDate() + i); days.push(key(t)); }
    function picked() { return days.filter(function (k) { return on[k]; }); }
    function said(ks) {   // "Jan 9 to 11" when the days touch, else "Jan 9, 14 and 20"
      var run = ks.every(function (k, j) { return !j || days.indexOf(k) === days.indexOf(ks[j - 1]) + 1; }), f = function (k, m) { var x = day(k); return (m ? MO[x.getMonth()] + " " : "") + x.getDate(); }, same = function (a, b) { return a.slice(0, 7) === b.slice(0, 7); };
      if (ks.length === 1) return WD[day(ks[0]).getDay()] + ", " + f(ks[0], 1);
      if (run) return f(ks[0], 1) + " to " + f(ks[ks.length - 1], !same(ks[0], ks[ks.length - 1]));
      var out = ks.map(function (k, j) { return f(k, !j || !same(k, ks[j - 1])); }); return out.slice(0, -1).join(", ") + " and " + out[out.length - 1];
    }
    function show() {
      var ks = picked(), o = sel.options[sel.selectedIndex], seen = {}, ev = [];
      $$("button", box).forEach(function (b) { b.setAttribute("aria-pressed", on[b.value] ? "true" : "false"); });
      ks.forEach(function (k) { (by[k] || []).forEach(function (e) { if (!seen[e.id]) { seen[e.id] = 1; ev.push([k, e]); } }); });
      var tot = ev.length; ev.sort(function (a, b) { return (b[1].f || 0) - (a[1].f || 0) || (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0); });
      sum.textContent = ks.length ? (ks.length + (ks.length === 1 ? " day" : " days") + " in " + o.text + ", " + said(ks) + ". " + (tot ? tot + (tot === 1 ? " event" : " events") + " on the calendar." : "Nothing on the calendar yet: a quieter day, all yours.")) : "Pick the days you want.";
      list.textContent = ""; ev.slice(0, 3).forEach(function (x) { var li = el("li"); li.appendChild(el("b", "", x[1].name)); li.appendChild(d.createTextNode(", " + WD[day(x[0]).getDay()] + ", " + MO[day(x[0]).getMonth()] + " " + day(x[0]).getDate() + (x[1].venue ? ", " + x[1].venue : ""))); list.appendChild(li); });
      go.href = "mobile-billboard-cost.html" + (ks.length ? "#plan=" + o.getAttribute("data-plan") + "&" + mode + "=" + ks.join(",") : "#planner");
    }
    function build() {
      var top = Math.max.apply(null, days.map(function (k) { return (by[k] || []).length; }).concat([1]));
      if (!box.firstChild) days.forEach(function (k, j) {
        var x = day(k), b = el("button", x.getDay() === 0 || x.getDay() === 6 ? "we" : ""), i = el("i"); b.type = "button"; b.value = k;
        if (!j || x.getDate() === 1) b.appendChild(el("em", "", MO[x.getMonth()])); i.appendChild(el("u")); b.appendChild(i); b.appendChild(el("b", "", x.getDate())); b.appendChild(el("small", "", WD[x.getDay()]));
        b.addEventListener("click", function () { on[k] = !on[k]; show(); }); box.appendChild(b);
      });
      $$("button", box).forEach(function (b) { var n = (by[b.value] || []).length, x = day(b.value); $("u", b).textContent = n || ""; b.setAttribute("aria-label", WD[x.getDay()] + ", " + MO[x.getMonth()] + " " + x.getDate() + ", " + n + (n === 1 ? " event" : " events")); $("i", b).style.setProperty("--v", Math.sqrt(n / top).toFixed(3)); });
    }
    function load() {
      var m = sel.value; if (!cache[m]) cache[m] = fetch("assets/events/" + m + ".json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; });
      cache[m].then(function (E) {
        if (sel.value !== m) return; by = {}; on = {};
        E.forEach(function (e) { if (/, expected$/.test(e.when || "")) return; var a = day(e.start), z = day(e.end || e.start), n = Math.round((z - a) / 864e5); if (n > 5) return; for (var j = 0; j <= n; j++) { var x = new Date(a); x.setDate(x.getDate() + j); (by[key(x)] = by[key(x)] || []).push(e); } });
        var best = -1, w = 2; for (var j = 2; j + 3 <= N; j++) { var s = 0; for (var q = 0; q < 3; q++) s += (by[days[j + q]] || []).length; if (s > best) { best = s; w = j; } }
        build(); for (j = 0; j < 3; j++) on[days[w + j]] = true; show();
        var sc = $(".pw-scroll", root), b = box.children[w]; if (sc.scrollWidth > sc.clientWidth + 4) sc.scrollLeft = Math.max(0, b.offsetLeft - 60);
      });
    }
    modes.forEach(function (b) { b.addEventListener("click", function () { mode = b.getAttribute("data-m"); modes.forEach(function (o) { o.setAttribute("aria-pressed", o === b ? "true" : "false"); }); show(); }); });
    sel.addEventListener("change", load); build();
    if ("IntersectionObserver" in window) { var io = new IntersectionObserver(function (es) { if (es.some(function (e) { return e.isIntersecting; })) { io.disconnect(); load(); } }, { rootMargin: "900px" }); io.observe(root); } else load();
  })();

  /* ───────── proof panels and the photo beside the uses ───────── */
  $$(".px li").forEach(function (li, i, all) { function open() { all.forEach(function (o) { o.classList.toggle("on", o === li); }); } li.addEventListener("mouseenter", open); li.addEventListener("focusin", open); });
  (function () {
    var fig = $(".sx-ph"), rows = $$(".sx-l a"); if (!fig || !rows.length) return; var im = $("img", fig), cap = $("figcaption", fig);
    function show(a) { if (a.classList.contains("on")) return; rows.forEach(function (r) { r.classList.toggle("on", r === a); }); im.classList.remove("sw"); void im.offsetWidth; im.src = "assets/gallery/" + a.getAttribute("data-ph") + "-760.jpg"; cap.textContent = a.getAttribute("data-cap"); im.classList.add("sw"); }
    rows.forEach(function (a) { a.addEventListener("mouseenter", function () { show(a); }); a.addEventListener("focus", function () { show(a); }); }); rows[0].classList.add("on");
  })();
})();
