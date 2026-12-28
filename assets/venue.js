/* Chicago venue guide, "Pick your opening night": what else is on that night, from the same calendar the Chicago page uses,
   the nearest clear nights, and the opening plan with real dates. Nothing picked here leaves the page unless the visitor books. */
(function () {
  "use strict";
  var box = document.querySelector(".vop"); if (!box || !window.fetch) return;
  var BASE = ((document.currentScript && document.currentScript.src) || "assets/").replace(/[^\/]*$/, "");
  var inp = box.querySelector("input"), out = box.querySelector(".vop-o"), book = box.querySelector(".pc-btn"), times = [].slice.call(box.querySelectorAll("time[data-from]"));
  var END = box.getAttribute("data-end"), BIG = { games: 1, music: 1, parades: 1, races: 1 }, DAY = 864e5, all = [];
  var WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  times.forEach(function (n) { n.setAttribute("data-label", n.textContent); });
  function utc(s) { var p = s.split("-"); return Date.UTC(+p[0], p[1] - 1, +p[2]); }
  function iso(t) { return new Date(t).toISOString().slice(0, 10); }
  function md(t) { var d = new Date(t); return MO[d.getUTCMonth()] + " " + d.getUTCDate(); }
  function wd(t) { return WD[new Date(t).getUTCDay()]; }
  function yr(t) { return new Date(t).getUTCFullYear(); }
  function range(a, b) { var A = new Date(a), B = new Date(b), y = yr(a) !== yr(b) ? ", " + yr(a) : ""; return md(a) + y + " – " + (A.getUTCMonth() === B.getUTCMonth() ? B.getUTCDate() : md(b)) + ", " + yr(b); }
  function on(t) { var s = iso(t), r = { big: [], also: [] }; all.forEach(function (e) { if (e.group === "political" || e.start > s || (e.end || e.start) < s || e.city.indexOf("Chicago") !== 0) return; r[BIG[e.group] ? "big" : "also"].push(e); }); return r; }
  function el(tag, text, kid) { var n = document.createElement(tag); if (text) n.textContent = text; if (kid) n.appendChild(kid); return n; }
  function today() { var d = new Date(); return Date.UTC(d.getFullYear(), d.getMonth(), d.getDate()); }
  function show() {
    if (!inp.value) return;
    var t = utc(inp.value), last = utc(END), r, ul, q, i, near = [];
    out.textContent = "";
    if (!(t > today())) { times.forEach(function (n) { n.textContent = n.getAttribute("data-label"); }); book.removeAttribute("data-dates"); book.setAttribute("data-book", "Chicago venue opening"); out.appendChild(el("h3", "That date has passed.")); out.appendChild(el("p", "Pick a night that's still ahead.")); return; }
    if (t > last) { out.appendChild(el("h3", wd(t) + ", " + md(t) + ", " + yr(t))); out.appendChild(el("p", "Our Chicago calendar is filled in through " + md(last) + ", " + yr(last) + ". Send us this date and we'll check it for you.")); }
    else {
      r = on(t);
      out.appendChild(el("h3", wd(t) + ", " + md(t) + ": " + (r.big.length ? (r.big.length === 1 ? "one crowd" : r.big.length + " crowds") + " to plan around." : "a clear night.")));
      if (!r.big.length) out.appendChild(el("p", "No game, concert or festival in the city on our calendar."));
      ul = el("ul"); r.big.forEach(function (e) { ul.appendChild(el("li", e.name, el("small", e.venue))); }); if (r.big.length) out.appendChild(ul);
      if (r.also.length) out.appendChild(el("p", "Also in town: " + r.also.map(function (e) { return e.name + " (" + e.venue + ")"; }).join("; ") + "."));
      if (r.big.length) {
        for (i = 1; i <= 28 && near.length < 3; i++) [t - i * DAY, t + i * DAY].forEach(function (x) { var w = new Date(x).getUTCDay(); if (near.length < 3 && x > today() + 13 * DAY && x <= last && w >= 3 && !on(x).big.length) near.push(x); });
        if (near.length) { near.sort(function (a, b) { return a - b; }); out.appendChild(el("p", "Nearest clear nights, Wednesday to Saturday:")); q = el("div"); q.className = "vop-q"; near.forEach(function (x) { var b = el("button", wd(x).slice(0, 3) + ", " + md(x)); b.type = "button"; b.addEventListener("click", function () { inp.value = iso(x); show(); inp.focus({ preventScroll: true }); }); q.appendChild(b); }); out.appendChild(q); }
      }
    }
    times.forEach(function (n) { var a = t + n.getAttribute("data-from") * DAY, b = t + n.getAttribute("data-to") * DAY; n.textContent = t > today() && a <= today() ? "Start now" : a === b ? wd(a) + ", " + md(a) + ", " + yr(a) : range(a, b); });
    book.setAttribute("data-dates", range(t - 3 * DAY, t)); book.setAttribute("data-book", "Chicago venue opening, " + md(t) + ", " + yr(t));
  }
  fetch(BASE + "events/chicago.json").then(function (r) { if (!r.ok) throw 0; return r.json(); }).then(function (d) {
    all = d; var t = today() + 56 * DAY; while (new Date(t).getUTCDay() !== 5) t += DAY;
    inp.min = iso(today() + DAY); inp.value = iso(Math.min(t, utc(END))); inp.addEventListener("change", show); box.classList.add("js"); show();
  }).catch(function () {});
})();
