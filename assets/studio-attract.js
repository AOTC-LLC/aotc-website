/* AOTC Display Studio: the opening act.
   Until a visitor adds a design, the truck runs a short reel of clean sample ads and ends on "Your ad here."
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
  var HEAD = '700 100px "AOTC Head", Georgia, serif', TEXT = '600 100px "AOTC Text", Arial, sans-serif';

  /* ---------- drawing ---------- */
  var fits = {};
  function type(c, txt, cx, cy, maxW, maxH, col, f) {   // one centred line, as large as the box allows
    f = f || HEAD; var key = f + txt + "|" + (maxW | 0) + "|" + (maxH | 0), s = fits[key];
    if (!s) { c.font = f; s = fits[key] = Math.min(maxW / c.measureText(txt).width * 100, maxH / .92); }
    c.font = f.replace("100px", s + "px"); c.textAlign = "center"; c.textBaseline = "alphabetic"; c.fillStyle = col; c.fillText(txt, cx, cy + s * .27);
  }
  if (document.fonts && document.fonts.load) Promise.all([document.fonts.load(HEAD), document.fonts.load(TEXT)]).then(function () { fits = {}; }, function () {});
  if (document.fonts && document.fonts.addEventListener) document.fonts.addEventListener("loadingdone", function () { fits = {}; });
  function ease(p) { p = Math.max(0, Math.min(1, p)); return 1 - Math.pow(1 - p, 3); }

  /* a sample ad: one headline, one line under it, two colours */
  var INK = "#0e1013", RED = "#e00518", WHITE = "#ffffff";
  function ad(bg, fg, big, small, d) {
    return { d: d || 2.8, bg: bg, f: function (c, w, h, key, t) {
      var front = key === "front", k = ease(t / .7), rise = (1 - k) * h * .1; c.fillStyle = bg; c.fillRect(0, 0, w, h);
      c.globalAlpha = k; if (front) { type(c, big.replace("|", " "), w / 2, h / 2 + rise, w * .82, h * .62, fg); c.globalAlpha = 1; return; }
      var n = (key === "rear" ? big.replace("|", " ").split(" ") : big.split("|")), row = h * (n.length > 1 ? .64 : .56) / n.length, mid = n.length > 1 ? .4 : .43;
      n.forEach(function (x, i) { type(c, x, w / 2, h * mid + rise + (i - (n.length - 1) / 2) * row, w * .84, row * 1.04, fg); });
      c.globalAlpha = ease((t - .25) / .7); type(c, small, w / 2, h * .85, w * .7, h * .085, fg, TEXT); c.globalAlpha = 1;
    } };
  }
  var HERE = ad(RED, WHITE, "Your ad|here.", "Both sides. Rear. Front.", 3.4);
  var ACTS = [ad(WHITE, INK, "Your brand|here.", "On every side of the truck", 3.2), ad(RED, WHITE, "Now open.", "Your restaurant"), ad(INK, WHITE, "Tonight.", "Your show"), ad(WHITE, RED, "Game day.", "Your sports bar"), ad(INK, WHITE, "This weekend.", "Your store"), HERE];
  var TOTAL = ACTS.reduce(function (a, x) { return a + x.d; }, 0), WIPE = .45;
  function act(t) { t = ((t % TOTAL) + TOTAL) % TOTAL; for (var i = 0; i < ACTS.length; i++) { if (t < ACTS[i].d) return { i: i, t: t }; t -= ACTS[i].d; } return { i: 0, t: 0 }; }
  var pointAt = 0;
  function show(canvas, key) {
    var c = canvas.getContext("2d"), w = canvas.width, h = canvas.height, now = performance.now(), a = still ? { i: 5, t: 3 } : act((now - t0) / 1000);
    if (point) {
      if (key !== point) { c.fillStyle = "#000"; c.fillRect(0, 0, w, h); return; }
      c.save(); ad(WHITE, INK, key === "side" ? "Sides." : key === "rear" ? "Rear." : "Front.", key === "side" ? "Your ad, on both sides" : "Your ad, right here").f(c, w, h, key, still ? 9 : (now - pointAt) / 1000);
      c.restore(); return;
    }
    c.save(); ACTS[a.i].f(c, w, h, key, a.t); c.restore();
    if (!still && a.t < WIPE) {   // the last ad moves up and out
      var p = ease(a.t / WIPE), prev = ACTS[(a.i + ACTS.length - 1) % ACTS.length];
      c.save(); c.translate(0, -h * p); c.beginPath(); c.rect(0, 0, w, h); c.clip(); prev.f(c, w, h, key, prev.d); c.restore();
    }
  }
  function named() {
    var s = A.newSlide("opening"); s.tpl = "quick"; s.brand = ""; s.headline = quick; s.sub = "Looks good up here."; s.cta = "Your truck. Your name."; s.layout = "center"; s.motion = "pulse";
    s.bg = { type: "gradient", c1: "#e00518", c2: "#b00012", angle: 135 }; s.accent = "#ffffff"; return s;
  }

  /* ---------- step in while there is no design, step out when there is ---------- */
  var render = A.render;
  A.render = function (canvas, key, slides, t, o) { if (slides === REEL) { show(canvas, key); return { slide: 0, info: {} }; }
    var m = slides && slides[0]; if (m && m.kind === "media" && m.slots && !m.slots[key] && !m.slots.side) {   // a rear or front ad on its own: the empty screens keep inviting
      var c = canvas.getContext("2d"); c.save(); HERE.f(c, canvas.width, canvas.height, key, 3); c.restore(); return { slide: 0, info: {} };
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
    // the still picture of the truck holds the stage until the live scene has drawn over it
    var post = stage.querySelector(".sa-post"); if (post) setTimeout(function () { post.remove(); }, 5000);
    var get = o.getSlides, hold = o.getHold, api;
    o.getSlides = function () { var l = get(); if (!mode(l)) return l; return quick ? [slide()] : REEL; };
    o.getHold = function () { return isIdle(get()) && !quick ? null : hold ? hold() : null; };
    api = view = mount.call(A, stage, o); return api;
  };
  var made = null, madeFor = null;
  function slide() { if (madeFor !== quick) { made = named(); madeFor = quick; } return made; }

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
  /* under the truck on a wide screen, where there is room; after the upload buttons everywhere else */
  var under = $(".st-stick"), wide = window.matchMedia && matchMedia("(min-width:901px)");
  function seat() { (under && wide && wide.matches ? under : pane).appendChild(q); }
  seat(); if (under && wide && wide.addEventListener) wide.addEventListener("change", seat);
  var name = $("input", q);
  name.addEventListener("input", function () { quick = name.value.trim(); if (!quick) t0 = performance.now(); });
  q.addEventListener("submit", function (e) {
    e.preventDefault(); if (!quick) return name.focus();
    var b = $("#fBrand"), h = $("#fHead"), tab = $("#tabCreate"); if (!b || !h || !tab) return;
    b.value = quick; b.dispatchEvent(new Event("input", { bubbles: true })); h.value = quick; h.dispatchEvent(new Event("input", { bubbles: true }));
    quick = ""; name.value = ""; tab.click(); h.focus(); h.select();
  });

  /* Side, rear and front each have a card. Pointing at one shows it on the truck; picking one (or dropping a file on it)
     turns the truck until that screen can be seen, so nobody uploads to a screen they can't see. */
  function reveal(k) {
    if (view) view.show(k);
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
