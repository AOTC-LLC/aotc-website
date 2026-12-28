/* City page, "Your name on the truck": the visitor's own name on the side and rear screens, with the message each street and hour needs.
   Drawing code shared in kind with opening.js. Nothing typed here leaves the page unless the visitor books. */
(function () {
  "use strict";
  var box = document.querySelector(".ldt"); if (!box) return;
  var BASE = ((document.currentScript && document.currentScript.src) || "assets/").replace(/[^\/]*$/, "");
  var cv = box.querySelector("canvas"), g = cv.getContext("2d"), inp = box.querySelector("input"), picks = [].slice.call(box.querySelectorAll("[data-side]")), book = box.querySelector(".pc-btn"), now = picks[0], truck = new Image(), W = 1280, H = 768, INK = "#0e1013";
  var HEAD = '700 100px "AOTC Head",Georgia,serif', TEXT = '700 100px "AOTC Text",system-ui,sans-serif';
  var AT = { side: [[.3552, .1921], [.6789, .1969], [.6768, .6587], [.3566, .586]], rear: [[.7249, .197], [.9099, .1944], [.9056, .62], [.7224, .6605]] }, SIZE = { side: [1920, 1029], rear: [1080, 1014] };
  function lum(c) { var p = [1, 3, 5].map(function (i) { var v = parseInt(c.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * p[0] + .7152 * p[1] + .0722 * p[2]; }
  function on(c) { var l = lum(c); return 1.05 / (l + .05) >= (l + .05) / (lum(INK) + .05) ? "#ffffff" : INK; }
  function split(w, k) {   // every way to break the words into k lines
    if (k === 1) return [[w.join(" ")]]; var out = []; for (var i = 1; i <= w.length - k + 1; i++) split(w.slice(i), k - 1).forEach(function (r) { out.push([w.slice(0, i).join(" ")].concat(r)); }); return out;
  }
  function fit(x, t, font, w, h, most) {
    var best = { z: 0, l: [], w: 1e9 }, a = t.split(" "); x.font = font;   // the biggest size wins; at the same size, the evener break, or the one at a comma
    for (var k = 1; k <= Math.min(most, a.length); k++) split(a, k).forEach(function (l) { var long = Math.max.apply(0, l.map(function (s) { return x.measureText(s).width; })), z = Math.min(100 * w / long, h / (k * 1.02)); if (l.length > 1 && /,$/.test(l[0])) long *= .8; if (z > best.z * 1.02 || (z > best.z * .98 && long < best.w)) best = { z: z, l: l, w: long }; });
    return best;
  }
  function flat(k, t, c) {
    var s = SIZE[k], w = s[0], h = s[1], q = document.createElement("canvas"), x = q.getContext("2d"), pad = w * (k === "side" ? .06 : .075), iw = w - pad * 2;
    q.width = w; q.height = h; x.fillStyle = c[0]; x.fillRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "alphabetic";
    var rows = [], number = /^\d+$/.test(t[1]), small = k === "side" ? .17 : .16;
    if (t[0]) rows.push([fit(x, t[0], TEXT, iw * .9, h * small, 1), TEXT, c[1]]);
    rows.push([fit(x, t[1], number ? TEXT : HEAD, iw, h * (number ? .72 : t[0] ? .5 : .58), k === "side" ? 2 : 3), number ? TEXT : HEAD, c[2], number ? .78 : 0]);
    if (t[2]) rows.push([fit(x, t[2], TEXT, iw * .9, h * small, 1), TEXT, c[1]]);
    var gap = h * .055, tall = rows.reduce(function (a, r) { return a + r[0].z * (r[3] || .98) * r[0].l.length; }, 0) + gap * (rows.length - 1), y = (h - tall) / 2;
    rows.forEach(function (r) { x.font = r[1].replace("100px", r[0].z + "px"); x.fillStyle = r[2]; r[0].l.forEach(function (s) { x.fillText(s, w / 2, y + r[0].z * (r[3] ? .73 : .78)); y += r[0].z * (r[3] || .98); }); y += gap; });
    return q;
  }
  function bend(q, p) {    // put a flat picture on four corners, one thin upright slice at a time
    var a = p.map(function (c) { return [c[0] * W, c[1] * H]; }), sx = a[0][0] - a[1][0] + a[2][0] - a[3][0], sy = a[0][1] - a[1][1] + a[2][1] - a[3][1], x1 = a[1][0] - a[2][0], x2 = a[3][0] - a[2][0], y1 = a[1][1] - a[2][1], y2 = a[3][1] - a[2][1], d = x1 * y2 - x2 * y1, m = (sx * y2 - x2 * sy) / d, n = (x1 * sy - sx * y1) / d;
    function to(u, v) { var z = 1 + m * u + n * v; return [(a[0][0] + (a[1][0] - a[0][0] + m * a[1][0]) * u + (a[3][0] - a[0][0] + n * a[3][0]) * v) / z, (a[0][1] + (a[1][1] - a[0][1] + m * a[1][1]) * u + (a[3][1] - a[0][1] + n * a[3][1]) * v) / z]; }
    var N = 120, w = q.width / N, h = q.height; g.imageSmoothingQuality = "high";
    for (var i = 0; i < N; i++) { var A = to(i / N, 0), B = to((i + 1) / N, 0), C = to(i / N, 1), more = i < N - 1 ? 1.6 : 1; g.setTransform((B[0] - A[0]) / w, (B[1] - A[1]) / w, (C[0] - A[0]) / h, (C[1] - A[1]) / h, A[0], A[1]); g.drawImage(q, i * w, 0, Math.min(w * more, q.width - i * w), h, 0, 0, Math.min(w * more, q.width - i * w), h); }
    g.setTransform(1, 0, 0, 1, 0, 0);
  }
  function glow(x, y, r, c, a) { var v = g.createRadialGradient(x, y, 0, x, y, r); v.addColorStop(0, c); v.addColorStop(1, c + "00"); g.save(); g.globalCompositeOperation = "screen"; g.globalAlpha = a; g.translate(0, y * .62); g.scale(1, .38); g.fillStyle = v; g.fillRect(x - r, y - r, r * 2, r * 2); g.restore(); }

  function words(k) { var n = inp.value.replace(/\s+/g, " ").trim() || inp.placeholder; return now.getAttribute("data-" + k).split("|").map(function (s) { return s.replace("*", n); }); }
  function paint() {
    if (!truck.naturalWidth) return; var c = now.getAttribute("data-c"), s = [c, on(c), on(c)], r = ["#ffffff", INK, 1.05 / (lum(c) + .05) >= 3 ? c : INK];
    g.clearRect(0, 0, W, H); g.fillStyle = "#07080a"; g.fillRect(0, 0, W, H);
    bend(flat("side", words("side"), s), AT.side); bend(flat("rear", words("rear"), r), AT.rear); g.drawImage(truck, 0, 0, W, H); glow(640, 640, 330, c, .5); glow(1060, 660, 210, "#ffffff", .2);
    cv.setAttribute("aria-label", "LED billboard truck. Side screen: " + words("side").join(", ") + ". Rear screen: " + words("rear").join(", ") + ".");
  }
  function pick(b) { now = b; picks.forEach(function (x) { x.setAttribute("aria-pressed", String(x === b)); }); book.setAttribute("data-book", box.getAttribute("data-label") + ": " + b.getAttribute("data-route")); paint(); }
  picks.forEach(function (b) { b.addEventListener("click", function () { pick(b); }); }); inp.addEventListener("input", paint);
  truck.onload = function () { box.classList.add("js"); pick(now); if (document.fonts && document.fonts.load) Promise.all([document.fonts.load(HEAD), document.fonts.load(TEXT)]).then(paint, paint); }; truck.src = BASE + "t360/l/46.webp";
})();
