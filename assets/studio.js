/* AOTC Display Studio — editor.
   Tab 1 (default): upload a design per screen (side, back, front) — image or video.
   Tab 2: create a simple design from scratch. Nothing leaves the device until Send. */
(function () {
  "use strict";
  var A = window.AOTCStudio, $ = function (s, r) { return (r || document).querySelector(s); }, $$ = function (s, r) { return Array.prototype.slice.call((r || document).querySelectorAll(s)); };
  var root = $("#studio"); if (!root || !A || !A.mountScene) return;

  var SLOTS = ["side", "rear", "front"], LABEL = { side: "side screens", rear: "back screen", front: "front screen" };
  var RATIO = {}; SLOTS.forEach(function (k) { RATIO[k] = A.SCREENS[k].ft[0] / A.SCREENS[k].ft[1]; });
  var CKEY = "aotc_studio_create";
  var state = {
    tab: "upload",
    slots: { side: null, rear: null, front: null },        // { src, video, name, size, file, w, h, bg, fit }
    create: { brand: "", headline: "", sub: "", cta: "", logoSrc: null, color: "#0b0b0b" }
  };
  try { var saved = JSON.parse(localStorage.getItem(CKEY) || "null"); if (saved) Object.keys(state.create).forEach(function (k) { if (saved[k] != null) state.create[k] = saved[k]; }); } catch (e) {}
  var saveT;
  function save() {
    clearTimeout(saveT);
    saveT = setTimeout(function () {
      try { localStorage.setItem(CKEY, JSON.stringify(state.create)); }
      catch (e) { try { localStorage.setItem(CKEY, JSON.stringify(Object.assign({}, state.create, { logoSrc: null }))); } catch (e2) {} }
    }, 250);
  }

  /* ───────── What's on the truck ───────── */
  var PLACEHOLDER = (function () {
    var s = A.newSlide("aotc");
    s.brand = "AOTC"; s.headline = "Your design here"; s.sub = "Upload it to see it on the truck"; s.cta = "";
    s.bg = { type: "solid", c1: "#121212", c2: "#121212", angle: 0 }; s.pattern = "grid"; s.text = "#ffffff"; s.accent = "#d9000d"; s.motion = "none"; s.layout = "center";
    return s;
  })();
  function shade(hex, f) { var n = parseInt(hex.slice(1), 16), r = n >> 16, g = (n >> 8) & 255, b = n & 255; return "#" + [r, g, b].map(function (v) { return Math.round(v * f).toString(16).padStart(2, "0"); }).join(""); }
  function createSlide() {
    var c = state.create, s = A.newSlide("opening"), col = c.color || "#0b0b0b";
    s.tpl = "custom"; s.font = "condensed"; s.layout = "stack"; s.pattern = "none"; s.motion = "slide";
    s.bg = { type: "gradient", c1: col, c2: shade(col, 0.35), angle: 135 };
    s.text = A.onColor(col); s.accent = A.contrast("#ffb100", col) >= 1.8 ? "#ffb100" : "#d9000d";
    s.brand = c.brand || "Your business"; s.headline = c.headline || "Your headline here"; s.sub = c.sub || ""; s.cta = c.cta || "Your call to action";
    s.logoSrc = c.logoSrc || null;
    return s;
  }
  function mediaSlide() {
    var any = SLOTS.some(function (k) { return state.slots[k]; });
    if (!any) return PLACEHOLDER;
    var slots = {};
    SLOTS.forEach(function (k) { var r = state.slots[k]; slots[k] = r ? { src: r.src, video: r.video, fit: r.fit, bg: r.bg } : null; });
    return { kind: "media", dur: 6, slots: slots, placeholder: PLACEHOLDER };
  }
  var current = PLACEHOLDER;
  function rebuild() { current = state.tab === "upload" ? mediaSlide() : createSlide(); }

  /* ───────── The truck, all the way round ───────── */
  var startScene = "corner", m = /[?&]scene=([\w-]+)/.exec(location.search); if (m) startScene = m[1];
  var strip = $("#scStrip");
  var stage = A.mountScene($("#stStage"), {
    getSlides: function () { return [current]; },
    getHold: function () { return 0; },
    scene: startScene,
    onScene: syncScene
  });
  if (strip) A.SCENES.forEach(function (s) {
    var b = document.createElement("button"); b.type = "button"; b.className = "sc-thumb"; b.dataset.scene = s.id;
    b.innerHTML = '<img alt="" loading="lazy"><b></b><small></small>';
    $("img", b).src = s.thumb; $("b", b).textContent = s.name; $("small", b).textContent = s.sub;
    b.addEventListener("click", function () { stage.setScene(s.id); });
    strip.appendChild(b);
  });
  function syncScene(s) {
    $("#scName").textContent = s.name; $("#scSub").textContent = s.sub;
    var vis = Object.keys(s.screens), names = { side: "Side", rear: "Rear", front: "Front" };
    $("#scShows").textContent = "In view: " + ["side", "rear", "front"].filter(function (k) { return vis.indexOf(k) > -1; }).map(function (k) { return names[k]; }).join(" + ");
    $$(".st-slot").forEach(function (el) { el.classList.toggle("unseen", vis.indexOf(el.dataset.slot) < 0); });
    $$(".sc-thumb").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.scene === s.id); });
    var on = $('.sc-thumb[data-scene="' + s.id + '"]');
    if (on && strip && strip.scrollWidth > strip.clientWidth) strip.scrollTo({ left: on.offsetLeft - strip.clientWidth / 2 + on.clientWidth / 2, behavior: "smooth" });
  }
  syncScene(stage.scene);
  function step(d) { stage.turn(d); }
  if ($("#scPrev")) { $("#scPrev").addEventListener("click", function () { step(-1); }); $("#scNext").addEventListener("click", function () { step(1); }); }
  /* the homepage says "360" with a turntable: marks on the ground that travel round with the truck */
  (function () {
    var ring = $("#scRing"), box = $("#stStage"); if (!ring || !stage.angle) return;
    var marks = ring.querySelector(".r-m"), big = ring.querySelector(".r-b"), was = null, on = false;
    function draw() {
      var a = stage.angle(), W = box.clientWidth, H = W * .6, key = a.toFixed(1) + "|" + W; if (key === was || !W) return; was = key;
      ring.setAttribute("viewBox", "0 0 " + W + " " + H); ring.style.height = H + "px";
      var cx = W * .5, cy = H * .72, rx = W * .455, ry = H * .2, m = "", b = "";
      for (var k = 0; k < 60; k++) {
        var t = (k * 6 + a) * Math.PI / 180, y = Math.sin(t), x = Math.cos(t); if (y < .06) continue;
        var l = k % 5 ? 1.035 : 1.075, d = "M" + (cx + rx * x).toFixed(1) + " " + (cy + ry * y).toFixed(1) + "L" + (cx + rx * l * x).toFixed(1) + " " + (cy + ry * l * y).toFixed(1);
        if (k % 5) m += d; else b += d;
      }
      marks.setAttribute("d", m); big.setAttribute("d", b);
    }
    function tick() { if (!on) return; draw(); requestAnimationFrame(tick); }
    if ("IntersectionObserver" in window) new IntersectionObserver(function (e) { var v = e[e.length - 1].isIntersecting; if (v && !on) { on = true; tick(); } else if (!v) on = false; }).observe(box); else { on = true; tick(); }
  })();
  document.addEventListener("keydown", function (e) {
    if (/input|textarea|select/i.test(document.activeElement.tagName) || $("#stModal").classList.contains("on")) return;
    var r = root.getBoundingClientRect(); if (r.bottom < 0 || r.top > innerHeight) return;   // only while the Studio is on screen
    if (e.key === "ArrowRight") step(1); if (e.key === "ArrowLeft") step(-1);
  });

  /* ───────── Tabs ───────── */
  function setTab(t) {
    state.tab = t;
    $("#tabUpload").setAttribute("aria-selected", t === "upload"); $("#tabCreate").setAttribute("aria-selected", t === "create");
    $("#paneUpload").classList.toggle("on", t === "upload"); $("#paneCreate").classList.toggle("on", t === "create");
    changed();
  }
  $("#tabUpload").addEventListener("click", function () { setTab("upload"); });
  $("#tabCreate").addEventListener("click", function () { setTab("create"); });

  /* ───────── Upload: one file per screen ───────── */
  function fmtSize(n) { return n > 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.round(n / 1024) + " KB"; }
  function edgeColor(el) {
    try {
      var c = document.createElement("canvas"); c.width = c.height = 16; var x = c.getContext("2d"); x.drawImage(el, 0, 0, 16, 16);
      var d = x.getImageData(0, 0, 16, 16).data, r = 0, g = 0, b = 0, n = 0;
      for (var i = 0; i < 16; i++) for (var j = 0; j < 16; j++) if (i === 0 || j === 0 || i === 15 || j === 15) { var k = (j * 16 + i) * 4; r += d[k]; g += d[k + 1]; b += d[k + 2]; n++; }
      return "#" + [r, g, b].map(function (v) { return Math.round(v / n).toString(16).padStart(2, "0"); }).join("");
    } catch (e) { return "#000000"; }
  }
  function takeFile(file, slot) {
    if (!file) return;
    var isVideo = /^video\//.test(file.type) || /\.(mp4|m4v|mov|webm)$/i.test(file.name), isImage = /^image\//.test(file.type);
    if (!isVideo && !isImage) return toast("Please upload an image (JPG, PNG) or a video (MP4)");
    var url = URL.createObjectURL(file), rec = { src: url, video: isVideo, name: file.name, size: file.size, file: file, bg: "#000000", fit: "fill" };
    function done(note) {
      var old = state.slots[slot]; if (old) URL.revokeObjectURL(old.src);
      state.slots[slot] = rec; changed();
      stage.show(slot);   // turn the truck to the screen that just changed
      toast(note || "Your " + LABEL[slot] + " design is on the truck");
    }
    if (isVideo) {
      /* iPhones won't load a video's picture until it plays, so play it (muted) and take the size from its metadata.
         A video this browser can't show (an iPhone HEVC clip in some desktop browsers) is still kept and sent to AOTC. */
      var v = document.createElement("video"), fin = false;
      v.muted = true; v.defaultMuted = true; v.setAttribute("muted", ""); v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
      var settle = function (ok) {
        if (fin) return; fin = true;
        if (ok && v.videoWidth) { rec.w = v.videoWidth; rec.h = v.videoHeight; rec.bg = edgeColor(v); }
        else { rec.noPreview = true; rec.w = 1920; rec.h = 1080; }
        try { v.pause(); } catch (e) {}
        done(rec.noPreview ? "Added. This browser can't preview that video, but it will still be sent to AOTC." : null);
      };
      v.onloadedmetadata = function () { var p = v.play(); if (p && p.catch) p.catch(function () {}); setTimeout(function () { settle(true); }, 1500); };
      v.onloadeddata = function () { setTimeout(function () { settle(true); }, 80); };
      v.onerror = function () { settle(false); };
      setTimeout(function () { settle(v.readyState >= 1); }, 8000);
      v.src = url; v.load();
    } else {
      var img = new Image();
      img.onload = function () { rec.w = img.naturalWidth; rec.h = img.naturalHeight; rec.bg = edgeColor(img); done(); };
      img.onerror = function () { URL.revokeObjectURL(url); toast("Couldn't read that image. Try a JPG or PNG."); };
      img.src = url;
    }
  }
  $$(".st-slot").forEach(function (el) {
    var slot = el.dataset.slot, drop = $("[data-drop]", el), input = $("input[type=file]", el), row = $(".st-file", el);
    function open() { input.click(); }
    drop.addEventListener("click", open);
    drop.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(); } });
    input.addEventListener("change", function () { takeFile(input.files[0], slot); input.value = ""; });
    [drop, row].forEach(function (z) {
      ["dragover", "dragenter"].forEach(function (ev) { z.addEventListener(ev, function (e) { e.preventDefault(); z.classList.add("over"); }); });
      ["dragleave", "drop"].forEach(function (ev) { z.addEventListener(ev, function () { z.classList.remove("over"); }); });
      z.addEventListener("drop", function (e) { e.preventDefault(); takeFile(e.dataTransfer.files[0], slot); });
    });
    row.addEventListener("click", function (e) {
      var b = e.target.closest("[data-act]"); if (!b) return;
      var r = state.slots[slot];
      if (b.dataset.act === "replace") open();
      if (b.dataset.act === "remove" && r) { URL.revokeObjectURL(r.src); state.slots[slot] = null; changed(); }
      if (b.dataset.act === "fill" && r) { r.fit = "fill"; changed(); }
      if (b.dataset.act === "fit" && r) { r.fit = "fit"; changed(); }
    });
  });
  // dropping a file on the truck sets the side design
  var st = $("#stStage");
  ["dragover", "dragenter"].forEach(function (ev) { st.addEventListener(ev, function (e) { e.preventDefault(); st.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (ev) { st.addEventListener(ev, function () { st.classList.remove("over"); }); });
  st.addEventListener("drop", function (e) { e.preventDefault(); if (state.tab !== "upload") setTab("upload"); takeFile(e.dataTransfer.files[0], "side"); });

  function renderSlot(el) {
    var slot = el.dataset.slot, r = state.slots[slot], drop = $("[data-drop]", el), row = $(".st-file", el), hint = $(".st-hint", el);
    drop.hidden = !!r; row.hidden = !r; el.classList.toggle("filled", !!r);
    if (!r) { row.innerHTML = ""; hint.textContent = ""; return; }
    if (row.dataset.src !== r.src) {
      row.dataset.src = r.src;
      row.innerHTML = '<div class="slot"></div><div class="meta"><b></b><small></small></div>' +
        '<div class="st-file-ctl"><div class="st-fit" role="group" aria-label="Fit"><button type="button" data-act="fill">Fill screen</button><button type="button" data-act="fit">Show all</button></div>' +
        '<button type="button" class="st-mini" data-act="replace">Replace</button><button type="button" class="st-mini" data-act="remove" aria-label="Remove file">Remove</button></div>';
      var t = document.createElement(r.video ? "video" : "img"); t.src = r.src;
      if (r.video) { t.muted = true; t.loop = true; t.autoplay = true; t.playsInline = true; } else t.alt = "";
      $(".slot", row).appendChild(t); $(".slot", row).style.aspectRatio = RATIO[slot];
      $("b", row).textContent = r.name;
      $("small", row).textContent = (r.video ? "Video · " : "Image · ") + (r.w ? r.w + " × " + r.h + " · " : "") + fmtSize(r.size);
    }
    $$("[data-act=fill],[data-act=fit]", row).forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.act === r.fit); });
    if (r.noPreview) { hint.textContent = "This browser can't preview this video, so the truck stays dark. It will still be sent to AOTC in full."; return; }
    var ratio = r.w / r.h, target = RATIO[slot], off = Math.abs(Math.log(ratio / target));
    if (off < 0.06) hint.textContent = "Perfect fit for the " + LABEL[slot] + ".";
    else if (r.fit === "fill") hint.textContent = "A little " + (ratio > target ? "wider" : "taller") + " than the " + LABEL[slot] + ", so the " + (ratio > target ? "sides are" : "top and bottom are") + " trimmed. Choose Fit to show all of it.";
    else hint.textContent = "Showing all of it; the extra space uses a colour from your design's edge.";
  }

  /* ───────── Create ───────── */
  $$("[data-bind]", root).forEach(function (el) {
    el.addEventListener("input", function () { state.create[el.dataset.bind] = el.value; changed(); });
  });
  function readImage(file, cb) {
    if (!file || !/^image\//.test(file.type)) return toast("Please choose an image file");
    var r = new FileReader();
    r.onload = function () {
      var img = new Image();
      img.onload = function () {
        var k = Math.min(1, 900 / Math.max(img.naturalWidth, img.naturalHeight));
        if (k >= 1) return cb(r.result);
        var c = document.createElement("canvas"); c.width = Math.round(img.naturalWidth * k); c.height = Math.round(img.naturalHeight * k);
        c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); cb(c.toDataURL("image/png"));
      };
      img.src = r.result;
    };
    r.readAsDataURL(file);
  }
  var dropLogo = $("#dropLogo"), upLogo = $("#upLogo");
  function setLogo(u) { state.create.logoSrc = u; changed(); }
  dropLogo.addEventListener("click", function (e) { if (!e.target.closest(".x")) upLogo.click(); });
  dropLogo.addEventListener("keydown", function (e) { if (e.key === "Enter" || e.key === " ") { e.preventDefault(); upLogo.click(); } });
  upLogo.addEventListener("change", function () { if (upLogo.files[0]) readImage(upLogo.files[0], setLogo); upLogo.value = ""; });
  ["dragover", "dragenter"].forEach(function (ev) { dropLogo.addEventListener(ev, function (e) { e.preventDefault(); dropLogo.classList.add("over"); }); });
  ["dragleave", "drop"].forEach(function (ev) { dropLogo.addEventListener(ev, function () { dropLogo.classList.remove("over"); }); });
  dropLogo.addEventListener("drop", function (e) { e.preventDefault(); var f = e.dataTransfer.files[0]; if (f) readImage(f, setLogo); });
  $(".x", dropLogo).addEventListener("click", function (e) { e.stopPropagation(); setLogo(null); });
  var COLORS = ["#0b0b0b", "#d9000d", "#0b2a7a", "#7b1fa2", "#0e5e3a", "#ff7a18", "#f4efe6"], colBox = $("#stColors");
  COLORS.forEach(function (c) {
    var b = document.createElement("button"); b.type = "button"; b.className = "st-sw"; b.style.background = c; b.dataset.c = c; b.setAttribute("aria-label", "Background " + c);
    b.addEventListener("click", function () { state.create.color = c; changed(); }); colBox.appendChild(b);
  });
  var pick = document.createElement("label"); pick.className = "st-sw st-pick"; pick.title = "Custom color";
  pick.innerHTML = '<input type="color" aria-label="Custom background color">'; colBox.appendChild(pick);
  $("input", pick).addEventListener("input", function (e) { state.create.color = e.target.value; changed(); });

  /* ───────── Sync ───────── */
  function sync() {
    var c = state.create;
    $$(".st-slot").forEach(renderSlot);
    $$("[data-bind]", root).forEach(function (el) { if (document.activeElement !== el) el.value = c[el.dataset.bind] || ""; });
    $$(".st-sw[data-c]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.c.toLowerCase() === String(c.color).toLowerCase()); });
    var slot = $(".slot-img", dropLogo);
    slot.innerHTML = c.logoSrc ? '<img alt="">' : '<div class="ph">+</div>'; if (c.logoSrc) $("img", slot).src = c.logoSrc;
    $("b", dropLogo).textContent = c.logoSrc ? "Logo added" : "Add your logo";
    $("small", dropLogo).textContent = c.logoSrc ? "Click or drop to replace" : "PNG or JPG · optional";
    $(".x", dropLogo).style.display = c.logoSrc ? "" : "none";
  }
  function changed() { rebuild(); sync(); save(); announce(); }
  /* Let the rest of the page show the visitor's design (the "You're next" spot in the client wall) */
  var annT;
  function announce() {
    clearTimeout(annT);
    annT = setTimeout(function () {
      var has = state.tab === "upload" ? SLOTS.some(function (k) { return state.slots[k]; }) : !!(state.create.headline || state.create.brand);
      window.dispatchEvent(new CustomEvent("aotc-studio-change", { detail: { has: has, draw: function (c) { A.render(c, "side", [current], 0, { slideIndex: 0, freezeAt: 99 }); } } }));
    }, 250);
  }

  /* ───────── Download & send ───────── */
  function name() { return state.tab === "upload" ? (state.slots.side ? state.slots.side.name.replace(/\.[^.]+$/, "") : "") : state.create.brand; }
  function slug() { return (name() || "aotc-display").toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "") || "aotc-display"; }
  function ready() {
    if (state.tab === "upload" && !SLOTS.some(function (k) { return state.slots[k]; })) {
      toast("Upload your design first"); var d = $('.st-slot[data-slot="side"] [data-drop]'); d.classList.add("nudge"); d.focus(); setTimeout(function () { d.classList.remove("nudge"); }, 900); return false;
    }
    if (state.tab === "create" && !state.create.headline) { toast("Add a headline first"); $("#fHead").focus(); return false; }
    return true;
  }
  $("#exPhoto").addEventListener("click", function () {
    if (!ready()) return;
    var b = this; b.disabled = true; b.textContent = "Making the picture…";
    stage.export().then(function (c) {
      var a = document.createElement("a"); a.download = slug() + "-truck-" + Math.round(stage.angle()) + ".jpg"; a.href = c.toDataURL("image/jpeg", 0.92);
      document.body.appendChild(a); a.click(); a.remove(); toast("Picture saved");
    }).catch(function () { toast("Couldn't make the picture. Please try again."); })
      .then(function () { b.disabled = false; b.textContent = "Download picture"; });
  });

  /* Send: the client's files (their design for each screen and any extra photos or videos) go to AOTC's Google Drive first
     (assets/upload.js, through window.AOTC in assets/site.js). Then the AOTC web app emails info@ with everything IN the
     email: the design on the truck from every side, each screen's design (for one made here), the client's photos shown
     and their files attached (a still and the Drive link for a video too big for email). If that email can't go, the
     FormSubmit email goes instead, with Drive links to the files and the view on screen. */
  var MAX_SEND = 300 * 1048576;
  var more = $("#sdMore"), moreBox = $(".st-more"), moreList = $("#sdMoreList");
  if (more) more.addEventListener("change", function () {
    var l = Array.prototype.slice.call(more.files || []);
    moreBox.classList.toggle("has", !!l.length);
    moreList.textContent = l.length ? l.length + " file" + (l.length > 1 ? "s" : "") + ": " + l.map(function (x) { return x.name + " (" + fmtSize(x.size) + ")"; }).join(", ") : "Logos, product shots, other versions of your ad";
  });
  /* the design on the truck from every side (the view on screen first), and for a design made here each screen at its real size */
  function examples() {
    var t = stage.time(), src = {}, out = [];
    SLOTS.forEach(function (k) { var d = A.SCREENS[k].exp, c = document.createElement("canvas"); c.width = d[0]; c.height = d[1]; A.render(c, k, [current], t, { slideIndex: 0, freezeAt: 99 }); src[k] = c; });
    var scenes = [stage.scene].concat(A.SCENES.filter(function (s) { return s !== stage.scene && s.id !== "far-side"; }));
    return scenes.reduce(function (chain, s) {
      return chain.then(function () { return A.exportScene(s, src); }).then(function (c) {
        var k = Math.min(1, 1600 / c.width), o = c;
        if (k < 1) { o = document.createElement("canvas"); o.width = Math.round(c.width * k); o.height = Math.round(c.height * k); o.getContext("2d").drawImage(c, 0, 0, o.width, o.height); }
        out.push({ label: "On the truck: " + s.name + " (" + s.sub + ")", name: slug() + "-" + s.id + ".jpg", data: o.toDataURL("image/jpeg", 0.86), main: s === stage.scene });
      }, function () {});
    }, Promise.resolve()).then(function () {
      if (state.tab === "create") SLOTS.forEach(function (k) { out.push({ label: "Design: " + LABEL[k] + " (" + A.SCREENS[k].exp.join(" x ") + ")", name: slug() + "-" + k + "-screen.png", data: src[k].toDataURL("image/png"), main: k === "side" }); });
      return out;
    });
  }
  function blobOf(dataUrl) { return fetch(dataUrl).then(function (r) { return r.blob(); }); }
  var modal = $("#stModal"), sheet = $(".st-sheet", modal), photo = null;
  $("#exSend").addEventListener("click", function () {
    if (!ready()) return;
    photo = null; $("#stPreview").removeAttribute("src");
    var big = state.tab === "upload" && SLOTS.some(function (k) { var r = state.slots[k]; return r && r.size > MAX_SEND; });
    $("#sendNote").textContent = big ? "One of your files is over 300 MB, so we'll send the preview and ask you for the original." : "No payment. Same-day follow-up. Your files are sent in full.";
    sheet.classList.remove("sent"); modal.classList.add("on"); setTimeout(function () { $("#sdName").focus(); }, 50);
    stage.export().then(function (c) { photo = c.toDataURL("image/jpeg", 0.88); $("#stPreview").src = photo; }).catch(function () {});
  });
  $$("[data-close]", modal).forEach(function (b) { b.addEventListener("click", function () { modal.classList.remove("on"); }); });
  modal.addEventListener("click", function (e) { if (e.target === modal) modal.classList.remove("on"); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") modal.classList.remove("on"); });
  $("#stSendForm").addEventListener("submit", function (e) {
    e.preventDefault();
    var f = e.target, btn = $("button[type=submit]", f), fd = new FormData(f);
    if (!fd.get("name") || !fd.get("contact") || fd.get("_honey")) return;   // _honey: the hidden field only a bot fills in
    btn.disabled = true; btn.textContent = "Getting your pictures ready…";
    var who = String(fd.get("name")).trim(), contact = String(fd.get("contact")).trim(), kind = state.tab === "upload" ? "Display Studio — uploaded design" : "Display Studio — created design";
    var extra = fd.getAll("more").filter(function (x) { return x && x.size; }); fd.delete("more");
    fd.delete("_honey");
    fd.append("_subject", "[AOTC] Display Studio design — " + who);
    fd.append("_template", "table"); fd.append("_captcha", "false");
    fd.append("Submission Type", kind);
    fd.append("View on screen", stage.scene.name + " (" + stage.scene.sub + ")");
    fd.append("Page URL", location.href);
    var files = [], sent = [], pics = [], missed = 0;   // files: { label, blob, name } for Drive; sent: what reached Drive
    if (state.tab === "upload") {
      SLOTS.forEach(function (k) {
        var r = state.slots[k];
        if (!r) { fd.append("File: " + LABEL[k], k === "side" ? "(none)" : "(uses the side design)"); return; }
        fd.append("Fit: " + LABEL[k], r.fit === "fill" ? "Fill the screen" : "Show all of it");
        if (r.size <= MAX_SEND) files.push({ label: "Their design: " + LABEL[k], blob: r.file, name: r.file.name });
        else fd.append("File: " + LABEL[k], r.name + " (" + fmtSize(r.size) + "), over 300 MB, not sent: ask the client for it");
      });
    } else {
      var c = state.create;
      fd.append("Design", [c.brand, c.headline, c.sub, c.cta].filter(Boolean).join(" | "));
    }
    extra.forEach(function (x, i) {
      if (x.size <= MAX_SEND) files.push({ label: "Extra file " + (i + 1) + " from the client", blob: x, name: x.name });
      else fd.append("Extra file " + (i + 1), x.name + " (" + fmtSize(x.size) + "), over 300 MB, not sent: ask the client for it");
    });
    var U = null;
    function formSubmit() {   // the fallback: FormSubmit can't carry files, so this location's photo and the screen design go to Drive too
      return pics.filter(function (p) { return p.main; }).reduce(function (chain, p) {
        return chain.then(function () { return blobOf(p.data); }).then(function (b) { return U(b, { name: p.name, who: who, form: kind }); })
          .then(function (u) { fd.append("File: " + p.label, u.url); }, function () {});
      }, Promise.resolve()).then(function () {
        return fetch("https://formsubmit.co/ajax/info@adsofthecentury.net", { method: "POST", headers: { Accept: "application/json" }, body: fd });
      }).then(function (r) { return r.json().catch(function () { return {}; }).then(function (j) { if (!r.ok || String(j.success) === "false") throw 0; }); });   // FormSubmit can answer 200 without sending
    }
    (window.AOTC && window.AOTC.uploader ? window.AOTC.uploader() : Promise.reject(new Error("the uploader didn't load")))
      .then(function (u) { U = u; return examples(); })
      .then(function (ex) {
        pics = ex;
        // one file at a time, so the button can say how far along it is
        return files.reduce(function (chain, x, i) {
          return chain.then(function () {
            return U(x.blob, { name: x.name, who: who, form: kind, progress: function (p) { btn.textContent = "Uploading " + (files.length > 1 ? (i + 1) + " of " + files.length + " · " : "") + Math.round(p * 100) + "%"; } })
              .then(function (u) { fd.append("File: " + x.label, u.name + " (" + fmtSize(u.size) + "), in AOTC's Google Drive: " + u.url); sent.push({ rid: u.rid, label: x.label, blob: x.blob }); });
          }).catch(function (err) {
            missed++; fd.append("File: " + x.label, x.name + " (" + fmtSize(x.blob.size) + ") did NOT upload (" + (err && err.message || "error") + "). Ask the client to text or email it.");
          });
        }, Promise.resolve());
      })
      .then(function () {
        btn.textContent = "Sending…";
        var NAMES = { name: "Name", contact: "Phone or email", dates: "When they want to run" }, rows = [];
        fd.forEach(function (v, k) { if (!/^_/.test(k) && !/^File: /.test(k) && String(v).trim()) rows.push([NAMES[k] || k, String(v)]); });
        if (missed) fd.forEach(function (v, k) { if (/^File: /.test(k) && /did NOT upload/.test(v)) rows.push([k, String(v)]); });
        return Promise.all(sent.map(function (s) { return U.poster(s.blob); })).then(function (stills) {
          return U.mail({ subject: fd.get("_subject"), replyTo: /@/.test(contact) ? contact : "", fields: rows,
            files: sent.map(function (s, i) { return { rid: s.rid, label: s.label, poster: stills[i] }; }),
            images: pics.map(function (p) { return { label: p.label, name: p.name, data: p.data }; }) });
        }).catch(function () { return formSubmit(); });
      })
      .then(function () {
        sheet.classList.add("sent"); if (more) { more.value = ""; more.dispatchEvent(new Event("change")); }
        if (missed) toast("Sent, but " + (missed > 1 ? "some files" : "a file") + " didn't upload. Text (773) 708-1400 and we'll get it.");
      })
      .catch(function () { toast("Couldn't send. Text (773) 708-1400 instead."); })
      .then(function () { btn.disabled = false; btn.innerHTML = "Send to AOTC &rarr;"; });
  });

  var toastEl = document.createElement("div"); toastEl.className = "st-toast"; toastEl.setAttribute("role", "status"); document.body.appendChild(toastEl);
  var toT;
  function toast(msg) { toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toT); toT = setTimeout(function () { toastEl.classList.remove("on"); }, 2800); }

  changed();
})();
