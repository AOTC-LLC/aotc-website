/* Trade show page: which cities have a casino, a cruise port and a convention center, how far apart they are, and one truck's day between them. */
(function () {
  "use strict";
  var box = document.querySelector(".nby"); if (!box) return;
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return [].slice.call(box.querySelectorAll(s)); };
  var C = JSON.parse($(".nby-data").textContent), KEYS = ["cru", "con", "cas"], on = { cru: 1, con: 1, cas: 1 }, cur = 0, stop = 0, list = [], turn = 0, timers = [], still = matchMedia("(prefers-reduced-motion:reduce)").matches;
  var K = {
    cru: { n: "Cruise port", a: "a cruise port", w: "Morning", s: "Last lunch on land", t: "On sailing days, one ship\u2019s passengers head home as the next group arrives with bags." },
    con: { n: "Convention center", a: "a convention center", w: "Midday", s: "Booth 4417: see it live", t: "Badges come out for lunch, then again when the show floor closes." },
    cas: { n: "Casino", a: "a casino", w: "Night", s: "Doors at 8. Walk over.", t: "Dinner, shows and late arrivals keep the streets nearby busy after dark." }
  };
  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function and(a) { return a.length < 2 ? a.join("") : a.slice(0, -1).join(", ") + (a.length > 2 ? "," : "") + " and " + a[a.length - 1]; }
  function keys() { return KEYS.filter(function (k) { return on[k]; }); }
  function gap(c, a, b) { return c.d[a + b] !== undefined ? c.d[a + b] : c.d[b + a]; }
  function mi(x) { return x >= 9.95 ? String(Math.round(x)) : x.toFixed(1); }
  function pairs(k) { var o = []; k.forEach(function (a, i) { k.slice(i + 1).forEach(function (b) { o.push([a, b]); }); }); return o; }
  function far(c, k) { return Math.max.apply(0, [0].concat(pairs(k).map(function (p) { return gap(c, p[0], p[1]); }))); }
  function advice(c, k, f) {
    if (k.length < 2) return ""; if (f <= 2.05) return "Close enough for one truck to work " + (k.length > 2 ? "all three" : "both") + " in a day.";
    if (f <= 8) return "One truck can split a day between them. Leave time for the drive.";
    if (k.length < 3) return "Far enough apart to give each one its own day.";
    var near = pairs(k).sort(function (p, q) { return gap(c, p[0], p[1]) - gap(c, q[0], q[1]); })[0], out = k.filter(function (x) { return near.indexOf(x) < 0; })[0];
    return "The " + K[out].n.toLowerCase() + " is the far one. Give it a separate day.";
  }
  function go(i, quiet) {
    var k = keys(), c = list[cur], q = k[i], n = KEYS.indexOf(q); turn += (i - stop) || (quiet ? 0 : 1); stop = i;
    $(".nby-w").style.transform = "translateX(" + -100 * n + "%)"; box.style.setProperty("--rx", -turn * 288 + "px"); box.style.setProperty("--ro", turn * 900 + "deg");
    all(".sk").forEach(function (e, x) { e.classList.toggle("on", x === n); }); $(".nby-tr p").textContent = K[q].s;
    all(".nby-t button").forEach(function (b, x) { b.setAttribute("aria-current", x === i); });
    $(".nby-d").innerHTML = "<b>" + esc(c[q][0]) + "</b>" + (c[q][1] ? ", " + esc(c[q][1]) : "") + ". " + esc(K[q].t);
  }
  function tour() { timers.forEach(clearTimeout); timers = []; if (still) return; keys().forEach(function (k, i) { if (i) timers.push(setTimeout(function () { go(i); }, i * 3600)); }); }
  function city(i, run) {
    cur = i; var c = list[i], k = keys(), f = far(c, k), b = $(".nby-o [data-book]"), names = k.map(function (x) { return K[x].n.toLowerCase(); });
    all(".nby-l button").forEach(function (e, x) { e.setAttribute("aria-current", x === i); }); $(".nby-c select").value = i;
    $(".nby-h h3").textContent = c.n; $(".nby-h p").textContent = k.length < 2 ? K[k[0]].n + " in this market." : (k.length > 2 ? "All three" : "Both") + " within about " + mi(f) + (mi(f) === "1.0" ? " mile. " : " miles. ") + advice(c, k, f);
    $(".nby-t").innerHTML = k.map(function (x, n) { return (n ? "<span>" + mi(gap(c, k[n - 1], x)) + " mi</span>" : "") + '<button type="button">' + K[x].n + "<small>" + K[x].w + "</small></button>"; }).join("");
    all(".nby-t button").forEach(function (e, n) { e.addEventListener("click", function () { timers.forEach(clearTimeout); go(n); }); });
    $(".nby-o p").innerHTML = "Send the dates and what you\u2019re promoting. AOTC confirms the route and availability. Or read more on <a href=\"" + c.u + '-mobile-billboards.html">mobile billboards in ' + esc(c.n.replace("\u2013Virginia Beach", " and Virginia Beach")) + "</a>.";
    b.dataset.book = c.n + ": " + and(names); go(0, true); if (run) tour();
  }
  function build(keep) {
    var k = keys(), max; list = C.filter(function (c) { return k.every(function (x) { return c[x]; }); });
    list.sort(function (a, b) { return k.length > 1 ? far(a, k) - far(b, k) : a.n < b.n ? -1 : 1; }); max = far(list[list.length - 1], k) || 1;
    $(".nby-l").innerHTML = list.map(function (c) { var f = far(c, k); return '<button type="button"><b>' + esc(c.n) + "</b>" + (k.length > 1 ? "<u>" + mi(f) + ' mi apart</u><i style="width:' + Math.max(2, 86 * f / max).toFixed(1) + '%"></i>' : "") + "</button>"; }).join("");
    $(".nby-c select").innerHTML = list.map(function (c, i) { return '<option value="' + i + '">' + esc(c.n) + (k.length > 1 ? " (" + mi(far(c, k)) + " mi apart)" : "") + "</option>"; }).join("");
    $(".nby-c label").textContent = list.length + " cities with " + and(k.map(function (x) { return K[x].a; }));
    all(".nby-l button").forEach(function (b, i) { b.addEventListener("click", function () { city(i, true); }); });
    var i = Math.max(0, list.map(function (c) { return c.n; }).indexOf(keep)); stop = 0; city(i, false);
  }
  all(".nby-p button").forEach(function (b) {
    b.addEventListener("click", function () { var k = b.dataset.k; if (on[k] && keys().length < 2) return; timers.forEach(clearTimeout); on[k] = on[k] ? 0 : 1; b.setAttribute("aria-pressed", !!on[k]); build(list[cur].n); });
  });
  $(".nby-c select").addEventListener("change", function () { city(+this.value, true); });
  box.classList.add("js"); build("New Orleans");
  if (window.IntersectionObserver && !still) { var o = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { o.disconnect(); tour(); } }, { threshold: .6 }); o.observe($(".nby-v")); }
})();
