/* Cost-per-thousand guide: check a quote against the published ranges. Nothing typed here leaves the page. */
(function () {
  "use strict";
  var box = document.querySelector(".cq"); if (!box) return;
  var f = box.querySelector("form"), say = box.querySelector(".cq-say"), mark = box.querySelector(".cq-m"), tag = mark.querySelector("em"), rows = [].slice.call(box.querySelectorAll(".cq-c li"));
  var ASK = { tv: "Ask what the price includes: which shows, how narrow the targeting is, and whether fees are in it.", web: "Ask how many impressions were actually on screen, and how fake traffic is taken out.", road: "Ask how the audience was estimated, and how many of those people live in your market.", air: "Ask for the time slots, the ad length and how the audience was measured." };
  function num(k) { var v = parseFloat(f[k].value.replace(/[^\d.]/g, "")); return isFinite(v) && v > 0 ? v : 0; }
  function money(v) { return "$" + (v < 20 && v % 1 ? v.toFixed(2) : Math.round(v).toLocaleString("en-US")); }
  function whole(v) { return Math.round(v).toLocaleString("en-US"); }
  function show(from) {
    var price = num("price"), n = num("views"), c = num("cpm");
    if (from === "cpm") { if (c && n) f.price.value = whole(price = c * n / 1000); } else if (from && (!price || !n)) { c = 0; f.cpm.value = ""; } else if (price && n) { c = price / n * 1000; f.cpm.value = c < 100 ? String(+c.toFixed(2)) : whole(c); }
    var r = rows[f.kind.selectedIndex], a = +r.dataset.a, b = +r.dataset.b, name = r.dataset.n;
    rows.forEach(function (x) { x.classList.toggle("on", x === r); });
    if (!c || !n) { say.innerHTML = "<b>Type a price and a number of impressions.</b> You'll see the CPM and where it sits."; mark.hidden = true; return; }
    var where = c > b * 1.005 ? "above" : c < a * .995 ? "below" : "inside", span = money(a) + " to " + money(b);
    say.innerHTML = "<b>" + money(c) + " is " + where + " " + (r.className.indexOf("us") >= 0 ? "AOTC's planning range" : "the published range") + " for " + name + ", " + span + ".</b> " + (where === "above" ? "At " + money(b) + ", the top of that range, " + whole(n) + " impressions would cost " + money(b * n / 1000) + ". " : where === "below" ? "A low number isn't always a bargain. " : "That's a normal price. ") + ASK[r.dataset.k];
    mark.hidden = false; var p = Math.min(c, 50) / 50; mark.style.setProperty("--p", p); mark.classList.toggle("l", p > .7); tag.textContent = (c > 50 ? "Your quote: " + money(c) + ", off the chart" : "Your quote: " + money(c));
  }
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  f.addEventListener("input", function (e) { show(e.target.name); });
  ["price", "views"].forEach(function (k) { f[k].addEventListener("blur", function () { var v = num(k); if (v) f[k].value = whole(v); }); });
  box.classList.add("js"); show();
})();
