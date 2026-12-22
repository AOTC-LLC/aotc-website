/* AOTC Display Studio: the opening act.
   Until a visitor adds a design, the truck puts on a show: eyes that follow the pointer, bold sample ads, "Your ad here".
   Clicking the truck opens the file picker, a file can be dropped anywhere on the studio, and typing a business name puts
   it on the truck at once. Load it AFTER studio-scene.js and BEFORE studio.js. It changes nothing in those files: it wraps
   mountScene and render, and steps aside as soon as there is a design. */
(function () {
  "use strict";
  var A = window.AOTCStudio, root = document.querySelector("#studio");
  if (!root || !A || !A.mountScene || !A.render) return;
  var $ = function (s, r) { return (r || document).querySelector(s); };
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  var REEL = [{ dur: 6, reel: true }], idle = null, quick = "", t0 = 0, view = null, point = null;
  var F = '"Barlow Condensed", Impact, "Arial Narrow", sans-serif';

  /* ---------- where the visitor is looking ---------- */
  var aim = { x: 0, y: .1, tx: 0, ty: .1, at: -1e9 };
  function look(e) {
    var st = $("#stStage"); if (!st) return; var r = st.getBoundingClientRect();
    aim.tx = Math.max(-1, Math.min(1, (e.clientX - r.left - r.width * .5) / (r.width * .6)));
    aim.ty = Math.max(-1, Math.min(1, (e.clientY - r.top - r.height * .5) / (r.height * .6))); aim.at = performance.now();
  }
  addEventListener("pointermove", look, { passive: true }); addEventListener("pointerdown", look, { passive: true });

  /* ---------- drawing ---------- */
  var fits = {};
  function type(c, txt, cx, cy, maxW, maxH, col, k) {
    var key = txt + "|" + (maxW | 0) + "|" + (maxH | 0), s = fits[key];
    if (!s) { c.font = "900 100px " + F; s = fits[key] = Math.min(maxW / c.measureText(txt).width * 100, maxH / .72); }
    c.font = "900 " + s * (k || 1) + "px " + F; c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = col;
    c.fillText(txt, cx, cy + s * (k || 1) * .35);
  }
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { fits = {}; });
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { fits = {}; });
  function out(p) { p = Math.max(0, Math.min(1, p)); return 1 + 2.2 * Math.pow(p - 1, 3) + 1.2 * Math.pow(p - 1, 2); }   // lands with a small overshoot
  function band(c, w, h, bg, fg, txt, share) { var b = h * (share || .2); c.fillStyle = bg; c.fillRect(0, h - b, w, b + 1); type(c, txt, w / 2, h - b / 2, w * .9, b * .52, fg); return h - b; }

  function eye(c, x, y, rx, ry, lid) {
    c.save(); c.translate(x, y);
    c.beginPath(); c.ellipse(0, 0, rx, Math.max(ry * lid, ry * .04), 0, 0, 7); c.fillStyle = "#fff"; c.fill(); c.lineWidth = rx * .13; c.strokeStyle = "#0b0b0b"; c.stroke(); c.clip();
    var px = aim.x * rx * .46, py = aim.y * ry * .42, pr = rx * .5;
    c.beginPath(); c.arc(px, py, pr, 0, 7); c.fillStyle = "#e1000f"; c.fill();
    c.beginPath(); c.arc(px, py, pr * .66, 0, 7); c.fillStyle = "#0b0b0b"; c.fill();
    c.beginPath(); c.arc(px - pr * .26, py - pr * .3, pr * .2, 0, 7); c.fillStyle = "#fff"; c.fill(); c.restore();
  }
  function lid(t) { var b = [1.3, 2.9, 3.1]; for (var i = 0; i < b.length; i++) { var d = Math.abs(t - b[i]); if (d < .09) return d / .09; } return Math.min(1, t / .22); }

  var ACTS = [
    { d: 4.4, f: function (c, w, h, key, t) {
      c.fillStyle = "#ffd400"; c.fillRect(0, 0, w, h); var l = still ? 1 : lid(t);
      if (key === "front") { eye(c, w * .29, h * .5, w * .19, h * .38, l); eye(c, w * .71, h * .5, w * .19, h * .38, l); return; }
      var y = band(c, w, h, "#0b0b0b", "#ffd400", key === "rear" ? "LOOK AT ME" : t < 2.1 ? "HEY. YES, YOU." : "THIS SCREEN IS YOURS", .25);
      var rx = Math.min(w * .2, y * .43); eye(c, w * .27, y * .5, rx, y * .4, l); eye(c, w * .73, y * .5, rx, y * .4, l);
    } },
    { d: 1.9, f: function (c, w, h, key, t) {
      c.fillStyle = "#ff3d14"; c.fillRect(0, 0, w, h); c.fillStyle = "#ff6a1f";
      for (var i = 0; i < 12; i++) { var a = t * .35 + i * Math.PI / 6; c.beginPath(); c.moveTo(w / 2, h * .42); c.arc(w / 2, h * .42, w, a, a + Math.PI / 12); c.fill(); }
      var y = band(c, w, h, "#fff", "#0b0b0b", "YOUR RESTAURANT"); type(c, "NOW OPEN", w / 2, y / 2, w * .88, y * .7, "#fff", out(t / .35)); } },
    { d: 1.9, f: function (c, w, h, key, t) {
      c.fillStyle = "#1238ff"; c.fillRect(0, 0, w, h); c.fillStyle = "#2f52ff"; var s = h * .22, o = (t * s * 1.6) % (s * 2);
      for (var x = -h - s * 2 + o; x < w + s; x += s * 2) { c.beginPath(); c.moveTo(x, h); c.lineTo(x + s, h); c.lineTo(x + s + h, 0); c.lineTo(x + h, 0); c.fill(); }
      var y = band(c, w, h, "#ffd400", "#0b0b0b", "YOUR SPORTS BAR"), p = Math.min(1, t / .3); type(c, "GAME DAY", w / 2 + (1 - out(p)) * -w, y / 2, w * .88, y * .7, "#fff"); } },
    { d: 1.9, f: function (c, w, h, key, t) {
      c.fillStyle = "#c6ff00"; c.fillRect(0, 0, w, h);
      var y = band(c, w, h, "#0b0b0b", "#c6ff00", "YOUR STORE"); type(c, "50% OFF", w / 2, y / 2, w * .86, y * .78, "#0b0b0b", out(t / .3) * (1 + .03 * Math.sin(t * 7))); } },
    { d: 1.9, f: function (c, w, h, key, t) {
      c.fillStyle = "#14001f"; c.fillRect(0, 0, w, h); c.lineWidth = h * .07;
      for (var i = 0; i < 6; i++) { var r = ((t * .35 + i / 6) % 1) * w * .75; c.strokeStyle = "rgba(255,30,140," + (1 - r / (w * .75)) * .85 + ")"; c.beginPath(); c.arc(w / 2, h * .42, r, 0, 7); c.stroke(); }
      var y = band(c, w, h, "#ff1e8c", "#fff", "YOUR SHOW"); type(c, "TONIGHT", w / 2, y / 2, w * .88, y * .7, "#fff", out(t / .35)); } },
    { d: 3.6, f: function (c, w, h, key, t) {
      c.fillStyle = "#e1000f"; c.fillRect(0, 0, w, h); var m = h * .06, L = h * .09;
      c.strokeStyle = "#fff"; c.lineWidth = h * .022; c.setLineDash([L, L * .65]); c.lineDashOffset = -t * L * 1.4; c.strokeRect(m, m, w - m * 2, h - m * 2); c.setLineDash([]);
      if (key === "front") return type(c, "YOUR AD HERE", w / 2, h / 2, w * .8, h * .6, "#fff");
      type(c, "YOUR AD", w / 2, h * .32, w * .78, h * .36, "#fff", out(t / .35)); type(c, "HERE", w / 2, h * .7, w * .78, h * .36, "#ffd400", out((t - .12) / .35)); } }
  ];
  var TOTAL = ACTS.reduce(function (a, x) { return a + x.d; }, 0), WIPE = .2;
  function act(t) { t = ((t % TOTAL) + TOTAL) % TOTAL; for (var i = 0; i < ACTS.length; i++) { if (t < ACTS[i].d) return { i: i, t: t }; t -= ACTS[i].d; } return { i: 0, t: 0 }; }
  var pointAt = 0;
  function show(canvas, key) {
    var c = canvas.getContext("2d"), w = canvas.width, h = canvas.height, now = performance.now(), a = still ? { i: 5, t: 3 } : act((now - t0) / 1000);
    if (key === "side") {   // ease the eyes toward the pointer; with no pointer (a phone) they look around by themselves
      if (now - aim.at > 2600) { aim.tx = Math.sin(now / 900) * .85; aim.ty = .15 + Math.sin(now / 1300) * .35; }
      aim.x += (aim.tx - aim.x) * .14; aim.y += (aim.ty - aim.y) * .14;
    }
    if (point) {
      if (key !== point) { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); return; }
      var pt = still ? 9 : (now - pointAt) / 1000, y; c.save(); c.fillStyle = "#ffd400"; c.fillRect(0, 0, w, h);
      if (key === "front") type(c, "FRONT", w / 2, h / 2, w * .84, h * .74, "#0b0b0b", out(pt / .3));
      else { y = band(c, w, h, "#e1000f", "#fff", key === "side" ? "YOUR AD, BOTH SIDES" : "YOUR AD, RIGHT HERE", .24); type(c, key === "side" ? "SIDES" : "REAR", w / 2, y / 2, w * .84, y * .76, "#0b0b0b", out(pt / .3)); }
      c.restore(); return;
    }
    c.save(); ACTS[a.i].f(c, w, h, key, a.t); c.restore();
    if (!still && a.t < WIPE) {   // the last picture slides off
      var p = a.t / WIPE, prev = ACTS[(a.i + ACTS.length - 1) % ACTS.length];
      c.save(); c.beginPath(); c.rect(w * p, 0, w, h); c.clip(); prev.f(c, w, h, key, prev.d); c.restore();
      c.fillStyle = "#fff"; c.fillRect(w * p - w * .012, 0, w * .024, h);
    }
  }
  function named() {
    var s = A.newSlide("opening"); s.tpl = "quick"; s.brand = ""; s.headline = quick; s.sub = "Looks good up here."; s.cta = "Your truck. Your name."; s.layout = "center"; s.motion = "pulse";
    s.bg = { type: "gradient", c1: "#e1000f", c2: "#4a0005", angle: 135 }; s.accent = "#ffd400"; return s;
  }

  /* ---------- step in while there is no design, step out when there is ---------- */
  var render = A.render;
  A.render = function (canvas, key, slides, t, o) { if (slides === REEL) { show(canvas, key); return { slide: 0, info: {} }; }
    var m = slides && slides[0]; if (m && m.kind === "media" && m.slots && !m.slots[key] && !m.slots.side) {   // a rear or front ad on its own: the empty screens keep inviting
      var c = canvas.getContext("2d"); c.save(); ACTS[5].f(c, canvas.width, canvas.height, key, 3); c.restore(); return { slide: 0, info: {} };
    }
    return render.call(A, canvas, key, slides, t, o); };
  function isIdle(l) { return !!(l && l[0] && l[0].kind !== "media" && l[0].tpl === "aotc"); }
  function mode(l) {
    var now = isIdle(l); if (now === idle) return now;
    var before = idle; idle = now; root.classList.toggle("sa-idle", now); if (now) { t0 = performance.now(); point = null; }
    var media = l && l[0] && l[0].kind === "media"; root.classList.toggle("sa-has", !!media);
    if (before && media) { root.classList.remove("sa-lit"); void root.offsetWidth; root.classList.add("sa-lit"); setTimeout(function () { root.classList.remove("sa-lit"); }, 1500);
      var st = $("#stStage"), r = st.getBoundingClientRect(); if (r.top < 60 || r.top > innerHeight * .5) scrollBy({ top: r.top - 100, behavior: still ? "auto" : "smooth" }); }
    return now;
  }
  var mount = A.mountScene;
  A.mountScene = function (stage, o) {
    // the still photo of the truck holds the stage until the live scene has drawn over it
    var post = stage.querySelector(".sa-post"); if (post) setTimeout(function () { post.remove(); }, 5000);
    var get = o.getSlides, hold = o.getHold, onScene = o.onScene, api;
    o.getSlides = function () { var l = get(); if (!mode(l)) return l; return quick ? [slide()] : REEL; };
    o.getHold = function () { return isIdle(get()) && !quick ? null : hold ? hold() : null; };
    o.onScene = function (s) { if (onScene) onScene(s); if (api) flat(api); };
    if (!/[?&]scene=/.test(location.search)) o.scene = "downtown-day";   // always open on the photo with the biggest screens
    api = view = mount.call(A, stage, o); flat(api); return api;
  };
  var made = null, madeFor = null;
  function slide() { if (madeFor !== quick) { made = named(); madeFor = quick; } return made; }

  /* A browser with no WebGL showed a truck with black screens. Lay the screens on with CSS perspective instead. */
  var noGL = (function () { try { return !document.createElement("canvas").getContext("webgl"); } catch (e) { return true; } })();
  function flat(api) {
    if (!noGL || !A.homography) return;
    requestAnimationFrame(function () {
      var ws = api.stage.querySelectorAll(".sc-world"), w = ws[ws.length - 1]; if (!w) return;
      Object.keys(api.masters).forEach(function (k) {
        var m = api.masters[k], s = api.scene.screens[k]; if (!s) { m.remove(); return; }
        var H = A.homography([[0, 0], [m.width, 0], [m.width, m.height], [0, m.height]], s.quad);
        m.style.cssText = "position:absolute;left:0;top:0;max-width:none;height:auto;transform-origin:0 0;transform:matrix3d(" + [H[0], H[3], 0, H[6], H[1], H[4], 0, H[7], 0, 0, 1, 0, H[2], H[5], 0, 1].join(",") + ")";
        w.insertBefore(m, w.querySelector(".sc-occlude"));
      });
    });
  }

  /* ---------- the page around the truck ---------- */
  var stage = $("#stStage"), input = $('.st-slot[data-slot="side"] input[type=file]'), pane = $("#paneUpload");
  if (!stage || !input || !pane) return;
  function pick() { input.click(); }
  var cta = document.createElement("button"); cta.type = "button"; cta.className = "sa-cta"; cta.innerHTML = "<span>Upload your ad</span><i aria-hidden=\"true\">&uarr;</i>";
  stage.appendChild(cta); cta.addEventListener("click", function (e) { e.stopPropagation(); pick(); });
  stage.addEventListener("click", function (e) { if (idle && !e.target.closest("button")) pick(); });

  var done = document.createElement("div"); done.className = "sa-done"; done.innerHTML = "<b>That&rsquo;s your ad.</b><button type=\"button\" class=\"sa-more\"></button><button type=\"button\" class=\"sa-quote\">Get a quote</button>";
  stage.appendChild(done); $(".sa-quote", done).addEventListener("click", function () { var b = $("#exSend"); if (b) b.click(); });

  var q = document.createElement("form"); q.className = "sa-name"; q.innerHTML = '<label for="saName">No design? Type your business name</label><div><input type="text" id="saName" maxlength="28" autocomplete="organization" placeholder="Your business"><button type="submit">Build it</button></div>';
  pane.appendChild(q); var name = $("input", q);
  name.addEventListener("input", function () { quick = name.value.trim(); if (!quick) t0 = performance.now(); });
  q.addEventListener("submit", function (e) {
    e.preventDefault(); if (!quick) return name.focus();
    var b = $("#fBrand"), h = $("#fHead"), tab = $("#tabCreate"); if (!b || !h || !tab) return;
    b.value = quick; b.dispatchEvent(new Event("input", { bubbles: true })); h.value = quick; h.dispatchEvent(new Event("input", { bubbles: true }));
    quick = ""; name.value = ""; tab.click(); h.focus(); h.select();
  });

  /* Side, rear and front each have a card. Pointing at one shows it on the truck; picking one (or dropping a file on it)
     first moves to a photo where that screen can be seen, so nobody uploads to a screen they can't see. */
  function reveal(k) {
    if (!view || !view.scene || view.scene.screens[k]) return;
    var s = (A.SCENES || []).filter(function (x) { return x.screens[k]; })[0]; if (s) view.setScene(s.id);
  }
  function aimAt(k) { if (point !== k) { point = k; pointAt = performance.now(); } }
  Array.prototype.forEach.call(root.querySelectorAll(".st-slot"), function (el) {
    var k = el.getAttribute("data-slot"), drop = $("[data-drop]", el), wait; if (!drop) return;
    function on() { clearTimeout(wait); wait = setTimeout(function () { reveal(k); aimAt(k); }, 130); }
    function leave() { clearTimeout(wait); if (point === k) { point = null; t0 = performance.now(); } }
    drop.addEventListener("pointerenter", function (e) { if (e.pointerType === "mouse") on(); }); drop.addEventListener("pointerleave", leave);
    drop.addEventListener("focus", function () { if (drop.matches(":focus-visible")) on(); }); drop.addEventListener("blur", leave);
    drop.addEventListener("click", function () { reveal(k); }, true);
    drop.addEventListener("dragenter", on); drop.addEventListener("dragleave", leave);
    drop.addEventListener("drop", function () { reveal(k); leave(); }, true);
    $("input[type=file]", el).addEventListener("change", function () { reveal(k); }, true);
  });

  /* the guide: sides, then rear, then front, then send. It always knows the next screen to ask for. */
  var ORDER = ["side", "rear", "front"], SAY = {
    side: ["Start with the sides.", "One photo, video or logo fills the whole truck."],
    sideLate: ["Now light up the sides.", "They're the biggest screens on the truck."],
    rear: ["Looking good. Now the rear.", "Upload a rear ad, or keep the same one."],
    front: ["One left: the front.", "Upload a front ad, or keep the same one."],
    done: ["Your truck is ready.", "Send it and we'll call to plan your route."]
  }, more = $(".sa-more", done), nextUp = "";
  function slot(k) { return root.querySelector('.st-slot[data-slot="' + k + '"]'); }
  function guide() {
    var empty = ORDER.filter(function (k) { return !slot(k).classList.contains("filled"); }), k = empty[0] || "done";
    var words = SAY[k === "side" && empty.length < 3 ? "sideLate" : k], ask = $(".sa-ask", pane), say = $(".sa-say", pane); nextUp = k;
    more.hidden = k === "done"; more.textContent = "Add " + (k === "side" ? "a side" : k === "rear" ? "a rear" : "a front") + " ad";
    ORDER.forEach(function (x) { slot(x).classList.toggle("sa-next", x === k); });
    if (ask && ask.textContent === words[0]) return; if (ask) ask.textContent = words[0]; if (say) say.textContent = words[1];
  }
  more.addEventListener("click", function () { var el = nextUp !== "done" && slot(nextUp); if (el) $("[data-drop]", el).click(); });
  if (window.MutationObserver) ORDER.forEach(function (k) { new MutationObserver(guide).observe(slot(k), { attributes: true, attributeFilter: ["class"] }); });
  guide();

  /* a file can land anywhere on the studio, not only on the small box */
  function files(e) { return e.dataTransfer && Array.prototype.indexOf.call(e.dataTransfer.types || [], "Files") > -1; }
  var off;
  root.addEventListener("dragover", function (e) { if (!files(e)) return; e.preventDefault(); root.classList.add("sa-drag"); clearTimeout(off); off = setTimeout(function () { root.classList.remove("sa-drag"); }, 220); });
  root.addEventListener("drop", function (e) {
    root.classList.remove("sa-drag"); if (!files(e) || e.defaultPrevented) return; e.preventDefault();
    var up = $("#tabUpload"); if (up && up.getAttribute("aria-selected") !== "true") up.click();
    try { input.files = e.dataTransfer.files; input.dispatchEvent(new Event("change", { bubbles: true })); } catch (x) {}
  });
})();
