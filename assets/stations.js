/* Chicago's L stations on a map: riders walking in, by kind of day and month */
(function () {
  "use strict";
  var box = document.querySelector(".lsm"); if (!box || !window.fetch) return;
  var DAYS = ["weekday", "Saturday", "Sunday or holiday"], NS = "http://www.w3.org/2000/svg";
  var day = 0, mon = 0, close = false, sel = [], D, circles = [], names = [];
  var $ = function (q) { return box.querySelector(q); }, $$ = function (q) { return [].slice.call(box.querySelectorAll(q)); };
  var map = $(".lsm-map"), list = $(".lsm-list"), say = $(".lsm-say"), go = $(".lsm-go"), clr = $(".lsm-clear"), out = $(".lsm-mon output"), svg;
  function num(n) { return Math.round(n).toLocaleString("en-US"); }
  function val(s) { if (mon) return s.d[mon - 1][day]; var t = 0; s.d.forEach(function (d) { t += d[day]; }); return t / s.d.length; }
  function label(s) { return s.n + " (" + (/lines$/.test(s.l) ? s.l.split(/,| &/)[0] + " and more" : s.l) + ")"; }
  function monthName(i) { var p = D.m[i].split("-"); return new Date(+p[0], +p[1] - 1, 15).toLocaleDateString("en-US", { month: "long", year: "numeric" }); }
  function el(n, a) { var e = document.createElementNS(NS, n); for (var k in a) e.setAttribute(k, a[k]); return e; }
  function path(f, z) { var s = "M"; for (var i = 0; i < f.length; i += 2) s += (i ? "L" : "") + f[i] + " " + f[i + 1]; return s + (z ? "Z" : ""); }
  function view() {
    var r = map.clientWidth / Math.max(1, map.clientHeight), x = 0, y = 0, w = D.w, h = D.h, b = D.loop;
    if (close) { h = b[3]; w = h * r; x = b[0] + b[2] / 2 - w / 2; y = b[1]; if (w < b[2]) { w = b[2]; h = w / r; x = b[0]; y = b[1] + b[3] / 2 - h / 2; } }
    else if (w / h < r) { w = h * r; x = (D.w - w) / 2; } else { h = w / r; y = (D.h - h) / 2; }
    return [x, y, w, h];
  }
  function draw() {
    if (!map.clientWidth || !map.clientHeight) return;
    var v = view(), unit = v[2] / Math.max(1, map.clientWidth), top = D.s.slice().sort(function (a, b) { return val(b) - val(a); }).slice(0, 10), max = val(top[0]);
    svg.setAttribute("viewBox", v.join(" "));
    D.s.forEach(function (s, i) {
      circles[i].setAttribute("r", (Math.max(3, Math.sqrt(val(s) / 13000) * (close ? 24 : 17)) * unit).toFixed(2));
      circles[i].setAttribute("class", sel.indexOf(i) > -1 ? "on" : "");
      circles[i].firstChild.textContent = s.n + ", " + s.l + ": " + num(val(s)) + " riders on an average " + DAYS[day];
    });
    names.forEach(function (n) { n.remove(); }); names = [];
    var put = [], want = sel.map(function (i) { return D.s[i]; }).concat(top.filter(function (s) { return sel.indexOf(D.s.indexOf(s)) < 0; }));
    want.forEach(function (s) {
      var px = (s.x - v[0]) / unit, py = (s.y - v[1]) / unit; if (px < 4 || py < 60 || px > map.clientWidth - 4 || py > map.clientHeight - 8) return;
      var e = document.createElement("span"); e.className = "nm"; e.textContent = s.n; e.style.left = px + "px"; e.style.top = py + "px"; map.appendChild(e);
      var w = e.offsetWidth, g = +circles[D.s.indexOf(s)].getAttribute("r") / unit + 4, L = [px + g, px + g + w], R = [px - g - w, px - g], pick = null;
      [L, R].forEach(function (c, k) { if (pick !== null || c[0] < 3 || c[1] > map.clientWidth - 3) return; if (!put.some(function (o) { return Math.abs(o[2] - py) < 15 && c[0] < o[1] + 4 && c[1] > o[0] - 4; })) { pick = k; put.push([c[0], c[1], py]); } });
      if (pick === null) { e.remove(); return; }
      e.style.left = (pick ? R[0] : L[0]) + "px"; names.push(e);
    });
    list.textContent = "";
    top.forEach(function (s) {
      var i = D.s.indexOf(s), li = document.createElement("li"), b = document.createElement("button"), t = document.createElement("b"), l = document.createElement("i"), n = document.createElement("span"), h = document.createElement("small");
      b.type = "button"; b.setAttribute("data-i", i); b.setAttribute("aria-pressed", sel.indexOf(i) > -1); b.style.setProperty("--w", (val(s) / max * 100).toFixed(1) + "%");
      t.textContent = s.n + " "; l.textContent = s.l; t.appendChild(l); n.textContent = num(val(s)); h.textContent = s.h; b.appendChild(t); b.appendChild(n); b.appendChild(h); li.appendChild(b); list.appendChild(li);
    });
    out.textContent = mon ? monthName(mon - 1) : "Whole year"; tell();
  }
  function tell() {
    say.textContent = ""; clr.hidden = !sel.length;
    var b = document.createElement("b"), w = (mon ? "in " + monthName(mon - 1) : "over the year");
    if (!sel.length) { say.appendChild(document.createTextNode("Tap up to six stations, on the map or in the list, and we\u2019ll plan the streets outside them.")); go.setAttribute("data-book", "Chicago L stations"); return; }
    var t = 0; sel.forEach(function (i) { t += val(D.s[i]); }); b.textContent = num(t) + " riders"; say.appendChild(b);
    say.appendChild(document.createTextNode(" walk in on an average " + DAYS[day] + " " + w + ": " + sel.map(function (i) { return label(D.s[i]); }).join(", ") + ". Riders are not ad impressions."));
    go.setAttribute("data-book", "Chicago L stations, " + DAYS[day] + ": " + sel.map(function (i) { return label(D.s[i]); }).join(", "));
  }
  function pick(i) { var k = sel.indexOf(i); if (k > -1) sel.splice(k, 1); else { if (sel.length > 5) sel.shift(); sel.push(i); } }
  function press(q, at, v) { $$(q).forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute(at) === String(v)); }); }
  fetch("assets/stations/chicago.json").then(function (r) { return r.json(); }).then(function (d) {
    D = d; map.textContent = ""; svg = el("svg", { role: "group", "aria-label": "Map of Chicago L stations, sized by riders", preserveAspectRatio: "none" });
    D.land.forEach(function (f) { svg.appendChild(el("path", { "class": "land", d: path(f, 1) })); });
    D.line.forEach(function (f) { svg.appendChild(el("path", { "class": "rail", d: path(f) })); });
    D.s.forEach(function (s, i) { var c = el("circle", { cx: s.x, cy: s.y, r: 5, "data-i": i }); c.appendChild(el("title", {})); circles.push(c); svg.appendChild(c); });
    map.appendChild(svg);
    var vw = document.createElement("div"); vw.className = "lsm-view"; vw.setAttribute("role", "group"); vw.setAttribute("aria-label", "Map view");
    ["City", "The Loop"].forEach(function (t, k) { var b = document.createElement("button"); b.type = "button"; b.textContent = t; b.setAttribute("data-close", k); b.setAttribute("aria-pressed", !k); vw.appendChild(b); }); map.appendChild(vw);
    box.addEventListener("click", function (e) {
      var t = e.target.closest("[data-day],[data-close],[data-i],.lsm-clear"); if (!t) return;
      if (t.hasAttribute("data-day")) { day = +t.getAttribute("data-day"); press("[data-day]", "data-day", day); }
      else if (t.hasAttribute("data-close")) { close = t.getAttribute("data-close") === "1"; press("[data-close]", "data-close", +close); }
      else if (t.hasAttribute("data-i")) { var i = +t.getAttribute("data-i"), li = t.tagName === "BUTTON"; pick(i); draw(); if (li) { var f = list.querySelector('[data-i="' + i + '"]'); if (f) f.focus({ preventScroll: true }); } return; }
      else sel = [];
      draw();
    });
    $(".lsm-mon input").addEventListener("input", function () { mon = +this.value; this.setAttribute("aria-valuetext", mon ? monthName(mon - 1) : "Whole year"); draw(); });
    var w = 0; if (window.ResizeObserver) new ResizeObserver(function () { if (Math.abs(map.clientWidth - w) > 1) { w = map.clientWidth; draw(); } }).observe(map); else draw();
  }).catch(function () { map.hidden = true; });
})();
