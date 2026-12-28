/* Washington, DC: pick a place, see how many of the District's large ad signs stand near it, and put a truck there.
   Every place is a button: data-p = left|top in % of the map, data-n = signs within about half a mile, data-w = its name in a sentence, data-s = the line to read. */
(function () {
  "use strict";
  var root = document.querySelector(".sg"); if (!root) return;
  var $ = function (s) { return root.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(root.querySelectorAll(s)); };
  var map = $(".sg-map"), box = $(".sg-in"), btns = all(".sg-pl button"), sel = $(".sg-sel select"), pins = all(".sg-p"), up = pins.filter(function (p) { return !p.classList.contains("no"); }), truck = $(".sg-truck"), dot = $(".sg-dot"), ring = $("circle"), line = $("line"), tip = $(".sg-tip"), whole = $(".sg-all"), go = $(".sg-go"), RATIO = 1295 / 2000, now = 0, near = false, tags = [];
  function pos(e) { return [parseFloat(e.style.left), parseFloat(e.style.top)]; }
  function at(b) { return b.getAttribute("data-p").split("|").map(Number); }
  /* the place names on the map do the same as the buttons */
  btns.forEach(function (b, i) { var p = at(b), t = document.createElement("button"); t.type = "button"; t.className = "sg-l"; t.tabIndex = -1; t.textContent = b.firstChild.textContent.trim(); t.style.left = p[0] + "%"; t.style.top = p[1] + "%"; if (p[2] || p[3]) t.style.margin = (p[3] || 0) + "px 0 0 " + (p[2] || 0) + "px"; t.addEventListener("click", function () { near = true; pick(i, 1); }); if (+b.getAttribute("data-n") > 3) t.hidden = true; box.appendChild(t); tags.push(t); });
  function frame(glide) {
    var w = map.clientWidth, h = map.clientHeight; if (!w) return; var fit = Math.max(1, h / (w * RATIO)), z = near ? Math.max(fit * 1.35, w < 600 ? 2.4 : 1.75) : fit, W = w * z, H = W * RATIO, p = at(btns[now]);
    var fx = near ? p[0] : w < 600 ? 45 : 50, fy = near ? p[1] : 50; box.classList.toggle("go", !!glide); box.style.width = W + "px"; box.style.left = Math.min(0, Math.max(w - W, w / 2 - W * fx / 100)) + "px"; box.style.top = Math.min(0, Math.max(h - H, h / 2 - H * fy / 100)) + "px"; whole.hidden = !near;
  }
  function pick(i, glide) {
    now = i; var b = btns[i], p = at(b), n = +b.getAttribute("data-n"), name = b.getAttribute("data-w"), best = null, bd = 1e9;
    btns.forEach(function (x, j) { x.setAttribute("aria-pressed", j === i); tags[j].classList.toggle("on", j === i); }); sel.selectedIndex = i;
    up.forEach(function (q) { var a = pos(q), d = Math.hypot(a[0] - p[0], (a[1] - p[1]) * RATIO); if (d < bd) { bd = d; best = a; } });
    [["x1", p[0] * 20], ["y1", p[1] * 12.95], ["x2", best[0] * 20], ["y2", best[1] * 12.95]].forEach(function (a) { line.setAttribute(a[0], a[1]); }); ring.setAttribute("cx", p[0] * 20); ring.setAttribute("cy", p[1] * 12.95);
    [truck, dot].forEach(function (e) { e.style.left = p[0] + "%"; e.style.top = p[1] + "%"; }); truck.hidden = n > 0; dot.hidden = n < 1;
    if (glide) { truck.classList.remove("in"); void truck.offsetWidth; truck.classList.add("in"); }
    $(".sg-n b").textContent = n; $(".sg-n span").textContent = (n === 1 ? "sign" : "signs") + " within about half a mile of " + name; $(".sg-say").textContent = b.getAttribute("data-s");
    go.setAttribute("data-book", "Washington, DC: billboard truck near " + name); tip.hidden = true; frame(glide);
  }
  btns.forEach(function (b, i) { b.addEventListener("click", function () { near = true; pick(i, 1); }); });
  sel.addEventListener("change", function () { near = true; pick(sel.selectedIndex, 1); });
  whole.addEventListener("click", function () { near = false; frame(1); });
  function show(p) { var a = p.getBoundingClientRect(), m = map.getBoundingClientRect(); tip.innerHTML = "<span></span><small></small>"; tip.firstChild.textContent = p.getAttribute("data-a"); tip.lastChild.textContent = p.getAttribute("data-f"); tip.hidden = false; tip.style.left = Math.max(6, Math.min(m.width - tip.offsetWidth - 6, a.left - m.left + a.width / 2 - tip.offsetWidth / 2)) + "px"; var y = a.top - m.top - tip.offsetHeight - 8; tip.style.top = (y < 6 ? a.bottom - m.top + 12 : y) + "px"; }
  pins.forEach(function (p) { p.addEventListener("pointerenter", function () { show(p); }); p.addEventListener("pointerleave", function (e) { if (e.pointerType !== "touch") tip.hidden = true; }); p.addEventListener("click", function () { show(p); }); });
  if ("ResizeObserver" in window) new ResizeObserver(function () { frame(0); }).observe(map); else addEventListener("resize", function () { frame(0); });
  root.classList.add("live"); pick(0, 0);
})();
