/* Grand opening page, "See your opening on the truck": the visitor's own store name, date, corner and offer on the side and rear
   screens, one message for each of the ten days. The truck is a render of ours with see-through screens (t360/l/46.webp): the ads are
   drawn first, bent into place, then the truck goes on top. Nothing typed here leaves the page unless the visitor books. */
(function () {
  "use strict";
  var box = document.querySelector(".go"); if (!box) return;
  var BASE = ((document.currentScript && document.currentScript.src) || "assets/").replace(/[^\/]*$/, "");
  var $ = function (s) { return box.querySelector(s); }, all = function (s) { return Array.prototype.slice.call(box.querySelectorAll(s)); };
  var cv = $("canvas"), g = cv.getContext("2d"), f = $("form"), days = all(".go-days button"), play = $(".go-play"), say = $(".go-say"), tip = $(".go-tip"), book = $(".go-book"), note = $(".go-dates");
  var still = matchMedia("(prefers-reduced-motion:reduce)").matches, W = 1280, H = 768, day = 1, touched = false, timer = 0, plan = [], truck = new Image(), ready = false;
  var AT = { side: [[.3552, .1921], [.6789, .1969], [.6768, .6587], [.3566, .586]], rear: [[.7249, .197], [.9099, .1944], [.9056, .62], [.7224, .6605]] }, SIZE = { side: [1920, 1029], rear: [1080, 1014] };
  var WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var HEAD = '700 100px "AOTC Head",Georgia,serif', TEXT = '700 100px "AOTC Text",system-ui,sans-serif', INK = "#0e1013";

  var NOTES = ["", "The main roads into your two or three mile area, at commuting hours. A name, a day and a corner is enough.",
    "The same main roads again. Someone who drives to work the same way meets the same date twice.",
    "Past the grocery stores your customers already use. Now add the one offer.",
    "Around the schools and gyms nearby, with the offer in front.",
    "A last pass by the shops, and the count on the rear screen is down to two.",
    "The same streets, morning and evening only. Say “tomorrow” and the hour: one reason to set an alarm.",
    "Out front as the doors open if there’s room, then a loop of a few blocks. Directions beat slogans once people are close.",
    "The widest loop of the campaign, around lunch and dinner. The date comes off and “now open” goes on.",
    "The same wide loop once more, for everyone who drove past and meant to stop.",
    "The blocks that sent the fewest customers. The line is gone, so say what people still don’t know: your hours."];

  /* ───────── dates ───────── */
  function add(d, n) { return new Date(d.getFullYear(), d.getMonth(), d.getDate() + n); }
  function iso(d) { return d.getFullYear() + "-" + ("0" + (d.getMonth() + 1)).slice(-2) + "-" + ("0" + d.getDate()).slice(-2); }
  function opening() { var p = /^(\d{4})-(\d\d)-(\d\d)$/.exec(f.date.value); return p ? new Date(+p[1], p[2] - 1, +p[3]) : first; }
  function dates(o) {      // six days before, the day, the next two weekend days, then five days later
    var l = [null], i, d = o; for (i = 6; i >= 0; i--) l.push(add(o, -i));
    while (l.length < 10) { d = add(d, 1); if (d.getDay() % 6 === 0) l.push(d); }
    l.push(add(d, 5)); return l;
  }
  function span(l) {       // "January 16 – 24 & 29, 2027"
    var runs = [], out = "", mon = -1;
    l.forEach(function (d) { var r = runs[runs.length - 1]; if (r && iso(add(r[1], 1)) === iso(d)) r[1] = d; else runs.push([d, d]); });
    function put(d, next) { out += (d.getMonth() === mon ? "" : MO[d.getMonth()] + " ") + d.getDate() + (!next || next.getFullYear() !== d.getFullYear() ? ", " + d.getFullYear() : ""); mon = d.getMonth(); }
    runs.forEach(function (r, i) { var n = runs[i + 1]; if (i) out += n ? ", " : " & "; if (r[0] !== r[1]) { put(r[0], r[1]); out += " – "; } put(r[1], n && n[0]); });
    return out;
  }
  function hour(h) { h = +h; return h === 12 ? "noon" : h === 24 ? "midnight" : (h - 1) % 12 + 1 + (h < 12 ? " am" : " pm"); }
  function val(k, d) { return f[k].value.replace(/\s+/g, " ").trim() || d; }

  /* ───────── the words for each day: [small, big, small] ───────── */
  function words(n) {
    var o = plan[7], wd = WD[o.getDay()], nm = val("name", "Your store"), at = val("corner", "Your street"), offer = val("offer", ""), am = hour(f.open.value), pm = hour(f.close.value), till = pm.replace(" pm", "");
    var side = [null, [nm, "Opens " + wd, at], ["Opening " + wd, nm, at], offer ? [nm, offer, wd + ", " + am] : [at, wd + ", " + am, nm], offer ? [wd + ", " + am, offer, at] : [nm, "Opens " + wd, am], offer ? ["This " + wd, offer, nm] : ["This " + wd, nm, at],
      ["Tomorrow, " + am, offer || nm, at], [nm, "Open now", at], [nm, "Now open", "Till " + till + " tonight"], ["Open today", nm, at], [nm, "Been in yet?", am + " to " + pm]][n];
    var rear = n < 6 ? ["", String(7 - n), "days to go"] : [["Tomorrow", am, "Doors open"], ["Turn at", at, "Open now"], ["Open till", pm, "tonight"], ["", "Now open", at], ["Open till", pm, "today"]][n - 6];
    return { side: side, rear: rear };
  }

  /* ───────── colour: the text is always the stronger of white and near-black ───────── */
  function lum(c) { var p = [1, 3, 5].map(function (i) { var v = parseInt(c.substr(i, 2), 16) / 255; return v <= .03928 ? v / 12.92 : Math.pow((v + .055) / 1.055, 2.4); }); return .2126 * p[0] + .7152 * p[1] + .0722 * p[2]; }
  function on(c) { var l = lum(c); return 1.05 / (l + .05) >= (l + .05) / (lum(INK) + .05) ? "#ffffff" : INK; }
  function look(n) {       // the two screens are a pair: one in the brand colour, one plain
    var c = f.colour.value === "own" ? f.own.value : f.colour.value, dark = 1.05 / (lum(c) + .05) >= 3 ? c : INK, solid = [c, on(c), on(c)], plain = ["#ffffff", INK, dark];
    return n === 3 || n === 5 || n === 9 ? { side: plain, rear: solid } : { side: solid, rear: plain };
  }

  /* ───────── drawing one flat screen ───────── */
  function split(w, k) {   // every way to break the words into k lines
    if (k === 1) return [[w.join(" ")]]; var out = []; for (var i = 1; i <= w.length - k + 1; i++) split(w.slice(i), k - 1).forEach(function (r) { out.push([w.slice(0, i).join(" ")].concat(r)); }); return out;
  }
  function fit(x, t, font, w, h, most) {
    var best = { z: 0, l: [], w: 1e9 }, a = t.split(" "); x.font = font;   // the biggest size wins; at the same size, the evener break, or the one at a comma
    for (var k = 1; k <= Math.min(most, a.length); k++) split(a, k).forEach(function (l) { var long = Math.max.apply(0, l.map(function (s) { return x.measureText(s).width; })), z = Math.min(100 * w / long, h / (k * 1.02)); if (l.length > 1 && /,$/.test(l[0])) long *= .8; if (z > best.z * 1.02 || (z > best.z * .98 && long < best.w)) best = { z: z, l: l, w: long }; });
    return best;
  }
  function flat(k, t, c, n) {
    var s = SIZE[k], w = s[0], h = s[1], q = document.createElement("canvas"), x = q.getContext("2d"), pad = w * (k === "side" ? .06 : .075), iw = w - pad * 2;
    q.width = w; q.height = h; x.fillStyle = c[0]; x.fillRect(0, 0, w, h); x.textAlign = "center"; x.textBaseline = "alphabetic";
    if (n === 7) { x.strokeStyle = c[1]; x.lineWidth = w * .018; x.strokeRect(w * .022, w * .022, w - w * .044, h - w * .044); }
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

  function paint() {
    if (!ready) return; var t = words(day), c = look(day);
    g.clearRect(0, 0, W, H); g.fillStyle = "#07080a"; g.fillRect(0, 0, W, H);
    bend(flat("side", t.side, c.side, day), AT.side); bend(flat("rear", t.rear, c.rear, day), AT.rear);
    g.drawImage(truck, 0, 0, W, H); glow(640, 640, 330, c.side[0], .5); glow(1060, 660, 210, c.rear[0], .34);
  }
  function show(n, quiet) {
    day = n; var t = words(n), d = plan[n], count = t.side.join(" ").replace(/&/g, " ").split(/\s+/).filter(Boolean).length;
    days.forEach(function (b, i) { b.setAttribute("aria-pressed", String(i + 1 === n)); });
    say.innerHTML = "<b>" + (n === 7 ? "Opening day" : "Day " + n) + ", " + WD[d.getDay()] + ", " + MO[d.getMonth()] + " " + d.getDate() + ".</b> " + NOTES[n];
    tip.textContent = count > 8 ? count + " words on the side screen. Seven is easier to read from a moving car, so try a shorter offer or street." : count + " words on the side screen: quick enough to read in passing.";
    tip.classList.toggle("long", count > 8);
    cv.setAttribute("aria-label", "The AOTC LED billboard truck. Side screen: " + t.side.filter(Boolean).join(", ") + ". Rear screen: " + t.rear.filter(Boolean).join(" ") + ".");
    paint(); if (!quiet && !still) { cv.classList.remove("cut"); void cv.offsetWidth; cv.classList.add("cut"); }
  }
  function update(quiet) {
    plan = dates(opening()); var three = f.run.value === "3", l = (three ? [plan[6], plan[7], plan[8]] : plan.slice(1)).filter(function (d) { return iso(d) >= iso(today); }), s = span(l), some = l.length > 1 ? "these " + l.length + " days" : "this day";
    days.forEach(function (b, i) { var d = plan[i + 1]; b.querySelector("small").textContent = i === 6 ? "Opens" : WD[d.getDay()].slice(0, 3); b.querySelector("b").textContent = MO[d.getMonth()].slice(0, 3) + " " + d.getDate(); b.setAttribute("aria-label", (i === 6 ? "Opening day, " : "Day " + (i + 1) + ", ") + WD[d.getDay()] + " " + MO[d.getMonth()] + " " + d.getDate()); b.classList.toggle("off", l.indexOf(d) < 0); });
    note.textContent = s; book.setAttribute("data-dates", s); book.setAttribute("data-book", "Grand opening: " + val("name", "new store") + (f.corner.value.trim() ? ", " + val("corner", "") : "")); book.textContent = "Ask about " + some;
    show(day, quiet);
  }

  /* ───────── playing through the days ───────── */
  function stop() { clearInterval(timer); timer = 0; play.classList.remove("on"); play.setAttribute("aria-label", "Play the ten days"); }
  function run() { stop(); if (day === 10) show(1); timer = setInterval(function () { if (day >= 10) return stop(); show(day + 1); }, 2400); play.classList.add("on"); play.setAttribute("aria-label", "Pause"); }
  function held() { touched = true; stop(); }

  var today = new Date(), first = add(today, 21); while (first.getDay() !== 5) first = add(first, 1);
  f.date.min = iso(add(today, 1)); f.date.value = iso(first);
  f.addEventListener("submit", function (e) { e.preventDefault(); });
  f.addEventListener("input", function (e) { held(); if (e.target.name === "own") f.colour.value = "own"; if (e.target.name === "date" && !e.target.value) return; update(true); });
  f.addEventListener("change", function () { update(true); });
  f.addEventListener("focusin", function () { if (timer) held(); });
  f.offer.addEventListener("focus", function () { if (day < 3 || day > 6) show(3); });
  days.forEach(function (b, i) { b.addEventListener("click", function () { held(); show(i + 1); }); });
  play.addEventListener("click", function () { touched = true; if (timer) stop(); else run(); });
  $(".go-save").addEventListener("click", function () {
    held(); cv.toBlob(function (b) { var a = document.createElement("a"); a.href = URL.createObjectURL(b); a.download = (val("name", "grand-opening").toLowerCase().replace(/['’]/g, "").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "grand-opening") + "-day-" + day + ".png"; document.body.appendChild(a); a.click(); a.remove(); setTimeout(function () { URL.revokeObjectURL(a.href); }, 4000); }, "image/png");
  });
  box.classList.add("js"); update(true);

  function load() {
    var type = document.fonts && document.fonts.load ? Promise.all([document.fonts.load(HEAD), document.fonts.load(TEXT)]).catch(function () {}) : Promise.resolve();
    truck.onload = function () { type.then(function () { ready = true; box.classList.add("ready"); paint(); }); }; truck.src = BASE + "t360/l/46.webp";
  }
  if ("IntersectionObserver" in window) {
    var near = new IntersectionObserver(function (e) { if (e[0].isIntersecting) { near.disconnect(); load(); } }, { rootMargin: "700px" }); near.observe(box);
    new IntersectionObserver(function (e) { if (e[0].isIntersecting) { if (!touched && !still && !timer && day === 1) run(); } else if (timer) stop(); }, { threshold: .6 }).observe(cv);
  } else load();
})();
