/* The navigation bar (assets/nav.css): Services, Markets and Contact open on hover or click; under 1280px the whole
   list folds into one menu where those three open as accordions. Escape and a click outside close everything. */
(function () {
  "use strict";
  var bar = document.querySelector("[data-sn]"); if (!bar) return;
  var small = window.matchMedia("(max-width: 1279px)"), hover = window.matchMedia("(hover: hover) and (pointer: fine)");
  var dds = Array.prototype.slice.call(bar.querySelectorAll(".sn-dd")), burger = bar.querySelector(".sn-burger"), t = 0;
  function set(dd, on) { dd.classList.toggle("open", on); dd.querySelector(".sn-a").setAttribute("aria-expanded", on ? "true" : "false"); }
  function closeAll(except) { dds.forEach(function (d) { if (d !== except) set(d, false); }); }
  dds.forEach(function (dd) {
    dd.querySelector(".sn-a").addEventListener("click", function (e) {
      e.stopPropagation(); var on = !dd.classList.contains("open"); if (!small.matches) closeAll(dd); set(dd, on);
    });
    dd.addEventListener("mouseenter", function () { if (small.matches || !hover.matches) return; clearTimeout(t); closeAll(dd); set(dd, true); });
    dd.addEventListener("mouseleave", function () { if (small.matches || !hover.matches) return; t = setTimeout(function () { set(dd, false); }, 180); });
  });
  var wake = [], scrolled = -1e4;   // the two drawings in the bar: they stop while nobody can see them, and these start them again
  function rouse() { wake.forEach(function (f) { f(); }); }
  function ready(f) { if (document.readyState === "complete") f(); else addEventListener("load", f); }
  function menu(on) {
    bar.classList.toggle("open", on); if (on) rouse(); burger.setAttribute("aria-expanded", on ? "true" : "false");
    burger.setAttribute("aria-label", on ? "Close the menu" : "Open the menu"); document.documentElement.classList.toggle("sn-lock", on);
    if (!on) closeAll();
  }
  burger.addEventListener("click", function () { menu(!bar.classList.contains("open")); });
  document.addEventListener("click", function (e) { if (!small.matches && !bar.contains(e.target)) closeAll(); });
  document.addEventListener("keydown", function (e) {
    if (e.key !== "Escape") return;
    var o = bar.querySelector(".sn-dd.open"); closeAll(); if (o) o.querySelector(".sn-a").focus();
    if (bar.classList.contains("open")) { menu(false); burger.focus(); }
  });
  // following a link, or opening the booking form or the Golden Ticket, closes the menu
  bar.addEventListener("click", function (e) { if (e.target.closest("a[href], [data-book], [data-gt-open]")) { closeAll(); if (bar.classList.contains("open")) menu(false); } });
  (small.addEventListener ? small.addEventListener.bind(small, "change") : small.addListener.bind(small))(function () { menu(false); rouse(); });
  document.addEventListener("visibilitychange", rouse);
  // the panel photos load when the visitor reaches for the menu, or once the page has settled
  var got = false;
  function photos() {
    if (got) return; got = true;
    Array.prototype.forEach.call(bar.querySelectorAll("img[data-src]"), function (im) { im.src = im.getAttribute("data-src"); im.removeAttribute("data-src"); });
  }
  ["pointerover", "focusin", "touchstart"].forEach(function (ev) { bar.addEventListener(ev, photos, { passive: true, once: true }); });
  addEventListener("load", function () { setTimeout(function () { (window.requestIdleCallback || function (f) { f(); })(photos); }, 2500); });
  // the bright segment of the light tube: under the current page at rest, gliding under whatever the pointer is on
  var glide = bar.querySelector(".sn-glide");
  function light(el) {
    if (!glide) return;
    var at = el || bar.querySelector(".sn-a[aria-current]");
    if (!at || small.matches) { glide.classList.remove("on"); return; }
    var r = at.getBoundingClientRect(), o = bar.getBoundingClientRect(), pad = 10;
    glide.style.setProperty("--x", (r.left - o.left + pad) + "px"); glide.style.setProperty("--w", Math.max(8, r.width - pad * 2) + "px"); glide.classList.add("on");
    glide.classList.toggle("g", !!at.closest(".sn-calc")); glide.classList.toggle("b", !!at.closest(".sn-pp"));
  }
  Array.prototype.forEach.call(bar.querySelectorAll(".sn-list > li > .sn-a"), function (a) { a.addEventListener("pointerenter", function () { light(a); }); a.addEventListener("focus", function () { light(a); }); });
  bar.querySelector(".sn-list").addEventListener("pointerleave", function () { setTimeout(function () { var o = bar.querySelector(".sn-dd.open > .sn-a"); light(o); }, 200); });
  addEventListener("resize", function () { light(bar.querySelector(".sn-dd.open > .sn-a")); });
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(function () { light(); }); else light();
  var self = document.querySelector('script[src*="assets/nav.js"]'), dir = (self ? self.src.replace(/nav\.js.*$/, "") : "assets/") + "nav/", still = matchMedia("(prefers-reduced-motion: reduce)");
  if (still.addEventListener) still.addEventListener("change", rouse);
  // money falls through the Price Calculator's part of the bar: banknotes filmed as they tumble (assets/nav/notes.webp, two notes of 30 steps each).
  // each note: place across, start, seconds to fall, seconds to turn over, nearness (0 far, 1 close), which film; the last few join in on hover
  var calc = bar.querySelector(".sn-calc");
  if (calc) (function () {
    var box = document.createElement("span"), cv = document.createElement("canvas"), g = cv.getContext && cv.getContext("2d"), film = new Image(), w = 0, h = 0, d = 1, prev = 0, more = 0;
    if (!g) return; box.className = "sn-rain"; box.setAttribute("aria-hidden", "true"); box.appendChild(cv); calc.insertBefore(box, calc.firstChild);
    var notes = [[.3, .08, 7.6, 2.9, .1, 1], [.76, .42, 7.6, 3.1, .18, 0], [.5, .75, 7.6, 2.7, .28, 1], [.94, .0, 5.2, 2.3, .72, 1], [.08, .26, 5.2, 2.2, .86, 0], [.66, .5, 5.2, 2.1, 1, 1], [.24, .76, 5.2, 2.0, .95, 1],
      [.48, .13, 3.8, 1.8, 1, 0, 1], [.86, .45, 3.8, 1.7, .9, 1, 1], [.14, .8, 3.8, 1.6, 1, 0, 1]];
    function fit() { d = Math.min(2, window.devicePixelRatio || 1); w = calc.offsetWidth; h = calc.offsetHeight; cv.width = Math.round(w * d); cv.height = Math.round(h * d); }
    function draw(s) {
      if (!w || !h) return; g.setTransform(d, 0, 0, d, 0, 0); g.clearRect(0, 0, w, h);
      // the phone menu is wider, so the same shower is repeated across it
      var r = Math.max(1, Math.round(w / 190)), wide = w / r;
      for (var q = 0; q < r; q++) notes.forEach(function (n) {
        var near = n[4], c = 34 + near * 30, turn = s / n[3] + n[1] * 3 + q * .37, a = turn * 6.2832, k = Math.floor((turn % 1) * 30) + n[5] * 30, fall = (s / n[2] + n[1] + q * .41) % 1, on = n[6] ? more : 1; if (on < .02) return;
        // paper slides sideways while it lies flat and drops while it is on edge
        var x = (q + n[0]) * wide + Math.sin(a + n[1] * 9) * (3 + near * 6), y = fall * (h + c * .9) - c * .45 - Math.sin(a * 2) * (1 + near * 2);
        g.globalAlpha = on * (.34 + near * .66); g.drawImage(film, (k % 10) * 112, Math.floor(k / 10) * 112, 112, 112, x - c / 2, y - c / 2, c, c);
      });
    }
    // on a phone the money only falls while the menu is open
    var going = false;
    function shown() { return !document.hidden && !still.matches && (!small.matches || bar.classList.contains("open")); }
    function start() { if (going || !shown() || !film.naturalWidth) return; going = true; requestAnimationFrame(run); }
    function run(ms) {
      if (!shown()) { going = false; return; } requestAnimationFrame(run); if (ms - prev < 24 || !calc.offsetParent) return; prev = ms;
      more += ((calc.matches(":hover") || calc.contains(document.activeElement) ? 1 : 0) - more) * .08; draw(ms / 1000 + 40);
    }
    film.onload = function () { fit(); draw(40); wake.push(start); start(); addEventListener("resize", function () { fit(); draw(40); }); if (window.ResizeObserver) new ResizeObserver(function () { fit(); draw((prev || 0) / 1000 + 40); }).observe(calc); };
    function getFilm() { if (!film.src) film.src = dir + "notes.webp"; }
    if (small.matches) { bar.addEventListener("touchstart", getFilm, { passive: true, once: true }); wake.push(getFilm); ready(function () { setTimeout(getFilm, 2500); }); } else getFilm();
  })();
  // the Golden Ticket: a sheet of stamped gold foil held at its stub end. assets/nav/ticket-maps.webp holds four grey pictures of it, top to bottom:
  // how high the metal is raised, where the ink is, the fine engraving, and the cut-out shape. The graphics chip lights them, so the shine travels
  // over the raised letters as the foil bends. Where that isn't available, the flat printed ticket is used instead.
  (function () {
    var gt = bar.querySelector(".sn-gt"), line = gt && gt.querySelector("small"); if (!gt || !line || !window.HTMLCanvasElement) return;
    var cv = document.createElement("canvas"), g = null, flat = document.createElement("canvas"), f = flat.getContext("2d"), art = new Image(), gust = 0, last = 1900, D = 2, W, H, n = 44, loc = {}, mx = 0, my = 0, px = 0, py = 0;
    try { g = cv.getContext("webgl", { alpha: true, antialias: true, premultipliedAlpha: true, powerPreference: "low-power" }); } catch (e) { g = null; }
    if (!f) return; cv.className = "sn-gt-cv"; cv.setAttribute("aria-hidden", "true");
    // the small line on the ticket changes with the visitor's route, so it is stamped in here: ink picture and height picture
    function words(c, X, Y, w, h, col) {
      var s = h * .192, t = line.textContent.trim().toUpperCase(), max = w * .565; c.fillStyle = col; c.textAlign = "center"; c.textBaseline = "middle";
      do { c.font = "700 " + s + "px Barlow, sans-serif"; if ("letterSpacing" in c) c.letterSpacing = (s * .05).toFixed(1) + "px"; s *= .95; } while (c.measureText(t).width > max && s > 6);
      c.fillText(t, X + w * .604, Y + h * .732);
    }
    var VS = "attribute vec2 p;uniform vec2 S,O;uniform float s,G,E;varying vec2 u;varying vec2 q;void main(){float x=p.x,a=x*8.4-s*2.3+p.y*.8,b=x*16.7-s*3.5-p.y*.9+1.;float m=(.16+.84*x)*G;" +
      "float z=m*(sin(a)+.34*sin(b));q=vec2(m*(cos(a)*8.4+.34*cos(b)*16.7)*.052+.84*G*(sin(a)+.34*sin(b))*.05,m*(cos(a)*.8-.31*cos(b))*.16);u=p;" +
      "vec2 c=vec2(O.x+x*(S.x-2.*O.x)-z*S.x*.0035,O.y+p.y*(S.y-2.*O.y)+z*S.y*.021)+E*vec2(.0,1.);c=(c-S*.5)*(1.+z*.012)+S*.5;gl_Position=vec4(c.x/S.x*2.-1.,1.-c.y/S.y*2.,0.,1.);}";
    var FS = "precision highp float;varying vec2 u;varying vec2 q;uniform sampler2D T;uniform vec2 M;uniform float E;" +
      "float m(vec2 c,float k){return texture2D(T,vec2(c.x,(clamp(c.y,.003,.997)+k)*.25)).r;}" +
      // the room the metal reflects: a big soft lamp above, two narrow lamps either side, a dark horizon, a warm floor
      "float room(vec2 r){float t=smoothstep(-.02,.34,r.y)*(1.-.45*smoothstep(.55,.95,r.y));float l=exp(-pow((r.x-.36)*5.5,2.))+.8*exp(-pow((r.x+.42)*6.5,2.));float w=smoothstep(-.12,-.7,r.y);return .17+.95*t+.85*l*(.45+.55*smoothstep(-.5,.3,r.y))+.3*w;}" +
      "void main(){float A=m(u,3.);if(A<.03)discard;if(E>.5){gl_FragColor=vec4(vec3(.33,.2,.05)*A,A);return;}" +
      "vec2 e=vec2(1./728.,1./208.)*1.15;float gx=m(u+vec2(e.x,0.),0.)-m(u-vec2(e.x,0.),0.),gy=m(u+vec2(0.,e.y),0.)-m(u-vec2(0.,e.y),0.);" +
      "float ink=m(u,1.),pr=m(u,2.);vec2 n=vec2(-q.x,-q.y)-vec2(gx,gy)*1.25+vec2(0.,(.46-u.y)*-.42)+M*.16;vec3 N=normalize(vec3(n,1.));vec2 r=2.*N.z*N.xy;r.y=-r.y;" +
      "float v=room(r),v2=.5*(room(r+vec2(.1,.07))+room(r-vec2(.1,.07)));float L=mix(v2,v,.55);vec3 gold=vec3(1.,.735,.3)*L+vec3(1.,.93,.72)*pow(max(L-.62,0.),1.6)*.85;" +
      "if(u.y>.61&&u.y<.85&&u.x>.265&&u.x<.94)gold=max(gold,vec3(1.,.83,.46)*.92);" +
      "gold*=1.-.3*pr;gold+=vec3(.16,.09,.015);vec3 dark=vec3(.085,.048,.012)+vec3(1.,.8,.45)*pow(max(v-.75,0.),2.)*.16;vec3 c=mix(gold,dark,smoothstep(.35,.65,ink));" +
      "c=1.-exp(-c*1.42);c=pow(c,vec3(1.,1.04,1.12));gl_FragColor=vec4(c*A,A);}";
    function sh(k, src) { var x = g.createShader(k); g.shaderSource(x, src); g.compileShader(x); return x; }
    function build() {
      var P = g.createProgram(), v = [], i; g.attachShader(P, sh(g.VERTEX_SHADER, VS)); g.attachShader(P, sh(g.FRAGMENT_SHADER, FS)); g.linkProgram(P); if (!g.getProgramParameter(P, g.LINK_STATUS)) return false; g.useProgram(P);
      for (i = 0; i <= n; i++) v.push(i / n, 0, i / n, 1); g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer()); g.bufferData(g.ARRAY_BUFFER, new Float32Array(v), g.STATIC_DRAW);
      i = g.getAttribLocation(P, "p"); g.enableVertexAttribArray(i); g.vertexAttribPointer(i, 2, g.FLOAT, false, 0, 0); ["S", "O", "s", "G", "E", "M"].forEach(function (k) { loc[k] = g.getUniformLocation(P, k); });
      g.bindTexture(g.TEXTURE_2D, g.createTexture()); [[g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE], [g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE], [g.TEXTURE_MIN_FILTER, g.LINEAR], [g.TEXTURE_MAG_FILTER, g.LINEAR]].forEach(function (k) { g.texParameteri(g.TEXTURE_2D, k[0], k[1]); });
      g.enable(g.BLEND); g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA); return true;
    }
    function print() {
      D = Math.min(3, Math.max(2, window.devicePixelRatio || 1)); W = gt.offsetWidth; H = gt.offsetHeight; if (!W) return; cv.width = Math.round((W + 16) * D); cv.height = Math.round((H + 24) * D);
      if (g) { flat.width = 728; flat.height = 832; f.drawImage(art, 0, 0, 728, 832); words(f, 0, 208, 728, 208, "#000"); words(f, 0, 0, 728, 208, "#666"); g.texImage2D(g.TEXTURE_2D, 0, g.RGB, g.RGB, g.UNSIGNED_BYTE, flat); g.viewport(0, 0, cv.width, cv.height); }
      else { flat.width = W * D; flat.height = H * D; f.imageSmoothingQuality = "high"; f.drawImage(art, 0, 0, W * D, H * D); words(f, 0, 0, W * D, H * D, "#ffe9a8"); }
    }
    function wave(ms) {
      if (!W) return; var s = still.matches ? 1.9 : ms / 1000;
      if (g) {
        g.clearColor(0, 0, 0, 0); g.clear(g.COLOR_BUFFER_BIT); g.uniform2f(loc.S, cv.width, cv.height); g.uniform2f(loc.O, 8 * D, 12 * D); g.uniform1f(loc.s, s); g.uniform1f(loc.G, 1 + gust * .7); g.uniform2f(loc.M, px, py);
        // the cut edge of the card first, a hair lower, then the face
        g.uniform1f(loc.E, 1.1 * D); g.drawArrays(g.TRIANGLE_STRIP, 0, n * 2 + 2); g.uniform1f(loc.E, 0); g.drawArrays(g.TRIANGLE_STRIP, 0, n * 2 + 2); return;
      }
      var c = cv.getContext("2d"), x, w = W * D; c.clearRect(0, 0, cv.width, cv.height);
      for (x = 0; x < w; x += 2) c.drawImage(flat, x, 0, 2, H * D, 8 * D + x, 12 * D + (1 + gust * .7) * D * (.35 + 2 * x / w) * Math.sin(x / w * 8.4 - s * 2.3), 2.6, H * D);
    }
    // its own clock, so it carries on from the same bend after a stop; on a phone it holds still while the page is being scrolled
    var going = false, clock = 1900, seen = 0;
    function start() { if (going || document.hidden || still.matches || !cv.parentNode) return; going = true; seen = 0; requestAnimationFrame(run); }
    function run(ms) {
      if (still.matches || document.hidden) { going = false; return; } requestAnimationFrame(run); if (ms - seen < (small.matches ? 40 : 32)) return;   // it moves under half a pixel a step, so 20 a second is enough on a phone
      var step = Math.min(50, ms - seen); seen = ms; if (small.matches && ms - scrolled < 160) return;
      clock += step; last = clock; gust += ((gt.matches(":hover") ? 1 : 0) - gust) * .06; px += (mx - px) * .1; py += (my - py) * .1; wave(clock);
    }
    gt.addEventListener("pointermove", function (e) { var r = gt.getBoundingClientRect(); mx = (e.clientX - r.left) / r.width * 2 - 1; my = (e.clientY - r.top) / r.height * 2 - 1; });
    gt.addEventListener("pointerleave", function () { mx = my = 0; });
    function plain() { g = null; var c = document.createElement("canvas"); c.className = cv.className; c.setAttribute("aria-hidden", "true"); if (cv.parentNode) cv.parentNode.replaceChild(c, cv); cv = c; art.src = dir + "golden-ticket.webp"; }
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); plain(); });
    art.onload = function () {
      function go() { print(); wave(last); if (cv.parentNode) return; gt.appendChild(cv); gt.classList.add("art"); wake.push(start); if (small.matches) ready(start); else start(); }
      if (document.fonts && document.fonts.load) document.fonts.load("700 12px Barlow").then(go, go); else go();
    };
    new MutationObserver(function () { print(); wave(last); }).observe(line, { childList: true, characterData: true, subtree: true });
    addEventListener("resize", function () { print(); wave(last); });
    if (g && build()) art.src = dir + "ticket-maps.webp"; else plain();
  })();
  var was = null;
  function onScroll() { scrolled = performance.now(); var s = window.scrollY > 8; if (s !== was) { was = s; bar.classList.toggle("scrolled", s); } }
  addEventListener("scroll", onScroll, { passive: true }); onScroll(); scrolled = -1e4;
})();
