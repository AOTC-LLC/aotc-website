/* "Rent it or buy it?": what a year of truck days costs each way, and where the two lines cross. Every number can be changed. */
(function () {
  "use strict";
  var box = document.querySelector(".rvb"); if (!box) return;
  var $ = function (s) { return box.querySelector(s); }, F = {}, chips = [].slice.call(box.querySelectorAll(".rvb-ch button"));
  [].forEach.call(box.querySelectorAll("input"), function (i) { F[i.dataset.k] = i; });
  function num(n) { return String(Math.round(n)).replace(/\B(?=(\d{3})+$)/g, ","); }
  function usd(n) { return "$" + num(n); }
  function near(n) { return usd(Math.round(n / 100) * 100); }
  function show() {
    var v = {}, k; for (k in F) v[k] = +F[k].value;
    var T = { days: v.days + (v.days === 1 ? " day" : " days"), rent: usd(v.rent), price: usd(v.price), years: v.years + " years", resale: v.resale + "%", fixed: usd(v.fixed), run: usd(v.run) };
    for (k in T) { F[k].parentNode.querySelector("b").textContent = T[k]; F[k].setAttribute("aria-valuetext", T[k]); }
    chips.forEach(function (c) { c.setAttribute("aria-pressed", +c.dataset.d === v.days ? "true" : "false"); });
    var base = v.price * (1 - v.resale / 100) / v.years + v.fixed, R = v.days * v.rent, O = base + v.days * v.run, be = v.rent > v.run ? base / (v.rent - v.run) : Infinity, small = $(".rvb-g").clientWidth < 520;
    var W = small ? 340 : 640, H = small ? 300 : 330, L = 52, B = 34, X = Math.max(60, Math.min(260, Math.ceil(Math.max(v.days * 1.25, Math.min(be, 200) * 1.5) / 20) * 20)), Y = Math.max(X * v.rent, base + X * v.run), st = [10, 20, 25, 50, 100, 200, 250, 500].map(function (s) { return s * 1000; }).filter(function (s) { return Y / s <= 5; })[0] || 1e6; Y = Math.ceil(Y / st) * st;
    var x = function (d) { return L + d / X * (W - L - 8); }, y = function (c) { return 12 + (1 - c / Y) * (H - B - 12); }, s = "", c, d, dx = X <= 60 ? 10 : X <= 120 ? 20 : 50;
    for (c = 0; c <= Y; c += st) s += '<line class="gr" x1="' + L + '" x2="' + (W - 8) + '" y1="' + y(c) + '" y2="' + y(c) + '"/><text x="' + (L - 8) + '" y="' + (y(c) + 5) + '" text-anchor="end">' + (c >= 1e6 ? "$" + c / 1e6 + "M" : c ? "$" + num(c / 1000) + "K" : "$0") + "</text>";
    for (d = 0; d <= X; d += dx) s += '<text x="' + x(d) + '" y="' + (H - 10) + '" text-anchor="middle">' + d + "</text>";
    if (be < X) s += '<path class="wr" d="M' + x(0) + " " + y(0) + "L" + x(be) + " " + y(be * v.rent) + "L" + x(0) + " " + y(base) + 'z"/>';
    s += '<path class="o" d="M' + x(0) + " " + y(base) + "L" + x(X) + " " + y(base + X * v.run) + '"/><path class="r" d="M' + x(0) + " " + y(0) + "L" + x(X) + " " + y(X * v.rent) + '"/>';
    s += '<text class="lr" x="' + (W - 12) + '" y="' + (y(X * v.rent) + (X * v.rent > base + X * v.run ? 26 : -12)) + '" text-anchor="end">' + (X * v.rent > base + X * v.run ? "" : "Rent") + '</text>';
    if (X * v.rent > base + X * v.run) { d = X * .8; s += '<text class="lr" x="' + (x(d) - 12) + '" y="' + (y(d * v.rent) - 4) + '" text-anchor="end">Rent</text>'; }
    s += '<text class="lo" x="' + (W - 10) + '" y="' + (y(base + X * v.run) + 24) + '" text-anchor="end">Own</text>';
    if (be < X) s += '<line class="bl" x1="' + x(be) + '" x2="' + x(be) + '" y1="' + (y(be * v.rent) + 8) + '" y2="' + y(0) + '"/><circle cx="' + x(be) + '" cy="' + y(be * v.rent) + '" r="7" fill="none" stroke="#fff" stroke-width="2"/><text class="be" x="' + (x(be) + 8) + '" y="' + (y(0) - 12) + '">Even at ' + Math.ceil(be) + " days</text>";
    s += '<line class="me" x1="' + x(v.days) + '" x2="' + x(v.days) + '" y1="12" y2="' + y(0) + '"/><circle class="po" cx="' + x(v.days) + '" cy="' + y(O) + '" r="6"/><circle class="pr" cx="' + x(v.days) + '" cy="' + y(R) + '" r="6"/>';
    var g = $(".rvb-g svg"); g.setAttribute("viewBox", "0 0 " + W + " " + H); g.innerHTML = s; g.setAttribute("aria-label", "Cost a year by number of days. At " + T.days + ", renting is about " + near(R) + " and owning about " + near(O) + ".");
    var diff = Math.abs(O - R), h = diff < Math.max(R, O) * .05 ? "It\u2019s about even." : R < O ? "Rent it. You\u2019d keep about " + near(diff) + " a year." : "Owning starts to pay.";
    $(".rvb-out p").innerHTML = "<b>" + h + "</b> " + (v.days === 1 ? "One day" : v.days + " days") + " of renting costs about " + near(R) + ". Owning costs about " + near(O) + " for the same year. " + (be < 366 ? "The two meet at about " + Math.ceil(be) + " days a year with these numbers." : "With these numbers, owning never catches up within a year.") + (R < O ? "" : " Then ask who drives it, where it parks and what happens the week it\u2019s in the shop. One truck is also in one city at a time.");
    $(".rvb-out [data-book]").dataset.book = "LED screen truck rental, about " + T.days + " a year";
  }
  box.addEventListener("input", show);
  chips.forEach(function (c) { c.addEventListener("click", function () { F.days.value = c.dataset.d; show(); }); });
  var w = innerWidth; addEventListener("resize", function () { if (innerWidth !== w) { w = innerWidth; show(); } });
  box.classList.add("js"); show();
})();
