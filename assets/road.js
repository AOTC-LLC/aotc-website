/* The road between the close and the footer (assets/road.css): one truck for every company in "Trusted by" and "As seen on".
   Side-on trucks, each with its own logo on its side screen. The clients drive in two lanes, the news outlets in the third.
   Built once the road is near the screen, and running only while it's on screen. */
(function () {
  "use strict";
  var road = document.querySelector("[data-road]"); if (!road) return;
  var DIR = ((document.currentScript && document.currentScript.src) || "").replace(/assets\/[^\/]*$/, "") + "assets/road/";   // wherever the site is hosted
  function part(k) { return (road.getAttribute("data-" + k) || "").split("|"); }
  function read(k) { var bg = part(k + "-bgs"), fit = part(k + "-fits"); return part(k).filter(Boolean).map(function (src, i) { return { src: src, bg: bg[i] || "#000", fit: fit[i] === "fill" ? "fill" : "pad" }; }); }
  function lane(cls, logos, left) {
    var el = document.createElement("div"); el.className = "cv-lane " + cls; el.style.setProperty("--n", logos.length);
    logos.forEach(function (o, i) {
      var t = document.createElement("div"); t.className = "cv-t" + (left ? " flip" : ""); t.style.setProperty("--i", i); t.style.setProperty("--c", o.bg);
      t.innerHTML = '<i class="cv-shade"></i><i class="cv-spill"></i><img class="cv-truck" src="' + DIR + (left ? "truck-side-left.webp" : "truck-side-right.webp") + '" alt="" width="640" height="286" decoding="async"><div class="cv-scr ' + o.fit + '"><img alt="" decoding="async"></div>' +
        '<img class="cv-wheel f" src="' + DIR + 'rim-front.webp" alt="" width="120" height="120" decoding="async"><img class="cv-wheel r" src="' + DIR + 'rim-rear.webp" alt="" width="120" height="120" decoding="async">';
      var im = t.querySelector(".cv-scr img");
      im.onload = function () { var r = im.naturalWidth / im.naturalHeight / 1.79; if (o.fit === "fill" && (r > 1.14 || r < .88)) im.parentNode.className = "cv-scr whole"; };   // never crop a logo
      im.src = o.src; el.appendChild(t);
    });
    road.appendChild(el);
  }
  var built = false;
  function build() {
    if (built) return; built = true; var c = read("near"), a = [], b = [];
    c.forEach(function (o, i) { (i % 2 ? b : a).push(o); });
    lane("cv-far", read("far"), false); lane("cv-mid", b, true); lane("cv-near", a, false);
  }
  if (!("IntersectionObserver" in window)) { build(); road.classList.add("on"); return; }
  new IntersectionObserver(function (es) { if (es[es.length - 1].isIntersecting) build(); }, { rootMargin: "600px" }).observe(road);
  new IntersectionObserver(function (es) { road.classList.toggle("on", es[es.length - 1].isIntersecting); }).observe(road);
})();
