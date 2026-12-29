/* AOTC Display Studio: the truck, all the way round.
   One truck, rendered from a 3D model measured from our own photos, every 3 degrees from the front (0) to the rear (180); the other
   half turn is the same pictures mirrored (with the lettering on the door turned back the right way round). The four screens are see-through in the pictures: the visitor's ads are drawn behind them on
   the corner points in t360/q.json, and t360/light.webp holds what each screen lights up (red = sides, green = rear, blue = front), so
   the ad's own colours fall on the truck and the wet street.
   mountScene(el, { getSlides, getHold, scene, onFrame, onScene }) → api */
(function (global) {
  "use strict";
  var A = global.AOTCStudio, D = document;
  var BASE = ((D.currentScript && D.currentScript.src) || "assets/").replace(/[^/]*$/, ""), DIR = BASE + "t360/";
  var N = 61, STEP = 3, KEYS = ["side", "rear", "front"], EDGE = { side: "fs", rear: "fr", front: "ff" }, NAME = { side: "Side", rear: "Rear", front: "Front" };
  var FW = 1280, FH = 768, COLS = 8, ROWS = 8;                  // the picture's own size, and the light sheet's grid
  var TEX = { side: [1024, 512], rear: [512, 512], front: [512, 256] };
  var still = !!(global.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches);

  /* the views the arrows, the pictures under the truck and the emailed photos use */
  var SCENES = [
    { id: "corner", name: "Side and rear", sub: "Driver's side", a: 144, on: ["side", "rear"] },
    { id: "side", name: "Side", sub: "Driver's side", a: 90, on: ["side"] },
    { id: "front-corner", name: "Front and side", sub: "Driver's side", a: 33, on: ["side", "front"] },
    { id: "front", name: "Front", sub: "Above the cab", a: 0, on: ["front"] },
    { id: "far-side", name: "Side", sub: "Passenger side", a: 270, on: ["side"] },
    { id: "rear", name: "Rear", sub: "What traffic sees", a: 180, on: ["rear"] }
  ];
  SCENES.forEach(function (s) { s.screens = {}; s.on.forEach(function (k) { s.screens[k] = 1; }); s.thumb = DIR + "v-" + s.id + ".webp"; });

  function norm(a) { return ((a % 360) + 360) % 360; }
  function part(a) { a = norm(a); var flip = a > 180; return { i: Math.round((flip ? 360 - a : a) / STEP), flip: flip }; }

  /* ───────── Geometry ───────── */
  function solve(M8, b) {
    var n = 8, M = M8.map(function (r, i) { return r.concat([b[i]]); });
    for (var c = 0; c < n; c++) {
      var p = c; for (var r = c + 1; r < n; r++) if (Math.abs(M[r][c]) > Math.abs(M[p][c])) p = r;
      var t = M[c]; M[c] = M[p]; M[p] = t;
      for (r = 0; r < n; r++) if (r !== c) { var f = M[r][c] / M[c][c]; for (var k = c; k <= n; k++) M[r][k] -= f * M[c][k]; }
    }
    return M.map(function (r, i) { return r[n] / r[i]; });
  }
  function homography(src, dst) {
    var m = [], b = [];
    for (var i = 0; i < 4; i++) { var x = src[i][0], y = src[i][1], u = dst[i][0], v = dst[i][1]; m.push([x, y, 1, 0, 0, 0, -u * x, -u * y]); b.push(u); m.push([0, 0, 0, x, y, 1, -v * x, -v * y]); b.push(v); }
    var h = solve(m, b); h.push(1); return h;
  }
  /* a screen's four corners (0 to 1) in this view, a hair wider than the opening so no edge shows; null when it faces away */
  function corners(q, k, flip) {
    if (!q || q[EDGE[k]] < .006) return null;
    var p = q[k].map(function (c) { return [flip ? 1 - c[0] : c[0], c[1]]; }); if (flip) p = [p[1], p[0], p[3], p[2]];
    var cx = (p[0][0] + p[1][0] + p[2][0] + p[3][0]) / 4, cy = (p[0][1] + p[1][1] + p[2][1] + p[3][1]) / 4;
    return p.map(function (c) { var dx = (c[0] - cx) * FW, dy = (c[1] - cy) * FH, l = Math.hypot(dx, dy) || 1; return [c[0] + dx / l * 1.4 / FW, c[1] + dy / l * 1.4 / FH]; });
  }

  /* ───────── Loading ───────── */
  var READY = null, LIGHTS = null, IMGS = {};
  function geometry() { return READY || (READY = fetch(DIR + "q.json").then(function (r) { return r.json(); })); }
  function image(src) {
    return IMGS[src] || (IMGS[src] = new Promise(function (ok, no) { var i = new Image(); i.decoding = "async"; i.onload = function () { (i.decode ? i.decode().catch(function () {}) : Promise.resolve()).then(function () { i.ok = 1; ok(i); }); }; i.onerror = function () { delete IMGS[src]; no(new Error("picture")); }; i.src = src; }));
  }
  function file(i, small) { return DIR + (small ? "s/" : "l/") + (i < 10 ? "0" : "") + i + ".webp"; }
  function lights() { return LIGHTS || (LIGHTS = image(DIR + "light.webp")); }

  /* ───────── GPU ───────── */
  function GL(canvas, keep) {
    var gl = null; try { gl = canvas.getContext("webgl", { alpha: false, antialias: true, preserveDrawingBuffer: !!keep }); } catch (e) {} if (!gl) return null;
    function prog(vs, fs) {
      var p = gl.createProgram(); [[gl.VERTEX_SHADER, vs], [gl.FRAGMENT_SHADER, "precision highp float;" + fs]].forEach(function (s) { var x = gl.createShader(s[0]); gl.shaderSource(x, s[1]); gl.compileShader(x); gl.attachShader(p, x); });
      gl.bindAttribLocation(p, 0, "p"); gl.linkProgram(p); if (!gl.getProgramParameter(p, gl.LINK_STATUS)) return null;
      var u = {}, n = gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); for (var i = 0; i < n; i++) { var nm = gl.getActiveUniform(p, i).name; u[nm] = gl.getUniformLocation(p, nm); } return { p: p, u: u };
    }
    // an ad, bent onto its screen: bright, evenly lit, a touch darker toward the edges like a real cabinet
    var ad = prog("attribute vec2 p;uniform mat3 H;varying vec2 uv;void main(){uv=p;vec3 q=H*vec3(p,1.);gl_Position=vec4(q.x*2.-q.z,q.z-q.y*2.,0.,q.z);}",
      "varying vec2 uv;uniform sampler2D t;uniform float face;void main(){vec3 c=texture2D(t,uv,-.4).rgb;float e=min(min(uv.x,1.-uv.x)*1.8,min(uv.y,1.-uv.y));c*=mix(.9,1.,smoothstep(0.,.05,e));c*=mix(.72,1.05,smoothstep(0.,.55,face));float g=clamp(1.-uv.x*.6-uv.y*1.1,0.,1.);gl_FragColor=vec4(1.-(1.-c)*(1.-.05*g),1.);}");
    // the picture over it, plus the light the screens throw
    var pic = prog("attribute vec2 p;varying vec2 uv;void main(){uv=p;gl_Position=vec4(p.x*2.-1.,1.-p.y*2.,0.,1.);}",
      "varying vec2 uv;uniform sampler2D f,l,g;uniform vec2 cell;uniform float flip,lit,door;uniform mat3 D,E;vec3 lin(vec3 x){return x*x*(.3*x+.7);}" +
      "vec3 tone(float n,float x){return lin(texture2D(g,vec2(mix(.25,.75,x),(n+.5)/3.)).rgb);}" +   // the average colour of each screen, left to right
      "void main(){vec2 q=vec2(mix(uv.x,1.-uv.x,flip),uv.y);vec2 r=q;if(flip*door>.5){vec3 d=D*vec3(q,1.);d/=d.z;if(d.x>0.&&d.x<1.&&d.y>0.&&d.y<1.){d=E*vec3(1.-d.x,d.y,1.);r=d.xy/d.z;}}vec4 k=texture2D(f,r);vec3 h=texture2D(l,(cell+clamp(q,.014,.986))/vec2(" + COLS + ".," + ROWS + ".)).rgb;h*=h;" +
      "vec3 s=h.r*tone(0.,uv.x)+h.g*tone(1.,uv.x)+h.b*tone(2.,uv.x);vec3 o=k.a>.003?k.rgb/k.a:vec3(0.);o=pow(lin(o)+s*1.5*lit,vec3(.4762));gl_FragColor=vec4(o*k.a,k.a);}");
    if (!ad || !pic) return null;
    var buf = gl.createBuffer(); gl.bindBuffer(gl.ARRAY_BUFFER, buf); gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([0, 0, 1, 0, 0, 1, 1, 1]), gl.STATIC_DRAW); gl.enableVertexAttribArray(0); gl.vertexAttribPointer(0, 2, gl.FLOAT, false, 0, 0);
    gl.enable(gl.BLEND); gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
    var an = gl.getExtension("EXT_texture_filter_anisotropic");
    function tex(mip) {
      var t = gl.createTexture(); gl.bindTexture(gl.TEXTURE_2D, t); [gl.TEXTURE_WRAP_S, gl.TEXTURE_WRAP_T].forEach(function (w) { gl.texParameteri(gl.TEXTURE_2D, w, gl.CLAMP_TO_EDGE); });
      gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, mip ? gl.LINEAR_MIPMAP_LINEAR : gl.LINEAR); if (mip && an) gl.texParameterf(gl.TEXTURE_2D, an.TEXTURE_MAX_ANISOTROPY_EXT, 8);
      gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 1, 1, 0, gl.RGBA, gl.UNSIGNED_BYTE, new Uint8Array([0, 0, 0, 255])); return t;
    }
    var T = { f: tex(), l: tex(), glow: tex(), side: tex(true), rear: tex(true), front: tex(true) }, stage = {}, put = {}, had = null, lit = false, glow = D.createElement("canvas"), mid = D.createElement("canvas"); glow.width = 2; glow.height = 3; mid.width = mid.height = 32;
    return {
      gl: gl,
      light: function (im) { gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.l); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, im); lit = true; },
      draw: function (im, q, i, flip, src, same) {                // same: the ads haven't been redrawn since the last picture, so what the graphics chip holds is still right
        gl.viewport(0, 0, canvas.width, canvas.height); gl.clearColor(0, 0, 0, 1); gl.clear(gl.COLOR_BUFFER_BIT);
        gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.useProgram(ad.p);
        KEYS.forEach(function (k, n) {
          var s = TEX[k], c = stage[k], keep = same && c && put[k]; if (!c) { c = stage[k] = D.createElement("canvas"); c.width = s[0]; c.height = s[1]; }
          gl.activeTexture(gl.TEXTURE2 + n); gl.bindTexture(gl.TEXTURE_2D, T[k]);
          if (!keep) {
            var x = c.getContext("2d"); x.imageSmoothingQuality = "high"; x.drawImage(src[k], 0, 0, s[0], s[1]); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, c); gl.generateMipmap(gl.TEXTURE_2D); put[k] = true;
            var m = mid.getContext("2d"), z = glow.getContext("2d"); m.imageSmoothingQuality = z.imageSmoothingQuality = "high"; m.drawImage(c, 0, 0, 32, 32); z.drawImage(mid, 0, n, 2, 1);
          }
          var p = corners(q, k, flip); if (!p) return;
          var H = homography([[0, 0], [1, 0], [1, 1], [0, 1]], p); gl.uniformMatrix3fv(ad.u.H, false, [H[0], H[3], H[6], H[1], H[4], H[7], H[2], H[5], 1]); gl.uniform1i(ad.u.t, 2 + n); gl.uniform1f(ad.u.face, q[EDGE[k]]); gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        });
        gl.activeTexture(gl.TEXTURE0); gl.bindTexture(gl.TEXTURE_2D, T.f);
        if (had !== im) { had = im; gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, true); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, im); }
        gl.activeTexture(gl.TEXTURE1); gl.bindTexture(gl.TEXTURE_2D, T.l);
        gl.useProgram(pic.p); gl.uniform1i(pic.u.f, 0); gl.uniform1i(pic.u.l, 1); gl.activeTexture(gl.TEXTURE5); gl.bindTexture(gl.TEXTURE_2D, T.glow); gl.pixelStorei(gl.UNPACK_PREMULTIPLY_ALPHA_WEBGL, false); gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, gl.RGBA, gl.UNSIGNED_BYTE, glow); gl.uniform1i(pic.u.g, 5);
        gl.uniform2f(pic.u.cell, i % COLS, Math.floor(i / COLS)); gl.uniform1f(pic.u.flip, flip ? 1 : 0); gl.uniform1f(pic.u.lit, lit ? 1 : 0); var on = flip && q.door && q.fs > .12; gl.uniform1f(pic.u.door, on ? 1 : 0);
        if (on) { var U = [[0, 0], [1, 0], [1, 1], [0, 1]], a = homography(q.door, U), z = homography(U, q.door), m3 = function (h) { return [h[0], h[3], h[6], h[1], h[4], h[7], h[2], h[5], h[8]]; }; gl.uniformMatrix3fv(pic.u.D, false, m3(a)); gl.uniformMatrix3fv(pic.u.E, false, m3(z)); } gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
      },
      dispose: function () { var x = gl.getExtension("WEBGL_lose_context"); if (x) x.loseContext(); }
    };
  }
  /* a browser with no WebGL: the same picture on a plain canvas, screens cut into thin strips */
  function flat(canvas, im, q, flip, src) {
    var x = canvas.getContext("2d"), W = canvas.width, H = canvas.height; x.setTransform(1, 0, 0, 1, 0, 0); x.fillStyle = "#000"; x.fillRect(0, 0, W, H);
    KEYS.forEach(function (k) {
      var p = corners(q, k, flip), s = src[k]; if (!p) return; var h = homography([[0, 0], [1, 0], [1, 1], [0, 1]], p), n = 48;
      function at(u, v) { var w = h[6] * u + h[7] * v + 1; return [(h[0] * u + h[1] * v + h[2]) / w * W, (h[3] * u + h[4] * v + h[5]) / w * H]; }
      for (var j = 0; j < n; j++) { var a = at(j / n, 0), b = at((j + 1) / n, 0), c = at(j / n, 1); x.setTransform((b[0] - a[0]) * n / s.width, (b[1] - a[1]) * n / s.width, (c[0] - a[0]) / s.height, (c[1] - a[1]) / s.height, a[0], a[1]); x.drawImage(s, j * s.width / n, 0, s.width / n + 1, s.height, 0, 0, s.width / n + 1, s.height); }
    });
    x.setTransform(flip ? -1 : 1, 0, 0, 1, flip ? W : 0, 0); x.drawImage(im, 0, 0, W, H); x.setTransform(1, 0, 0, 1, 0, 0);
    if (flip && q.door && q.fs > .12) {                    // the door's lettering, the right way round
      var d = q.door, a = [(1 - d[1][0]) * W, d[1][1] * H], b = [(1 - d[0][0]) * W, d[0][1] * H], c = [(1 - d[2][0]) * W, d[2][1] * H], e = [(1 - d[3][0]) * W, d[3][1] * H];
      var iw = im.naturalWidth, ih = im.naturalHeight, p0 = [d[0][0] * iw, d[0][1] * ih], p1 = [d[1][0] * iw, d[1][1] * ih], p3 = [d[3][0] * iw, d[3][1] * ih];   // picture points tl, tr, bl go to screen points a, b, c
      var ux = p1[0] - p0[0], uy = p1[1] - p0[1], vx = p3[0] - p0[0], vy = p3[1] - p0[1], k = ux * vy - uy * vx, ax = b[0] - a[0], ay = b[1] - a[1], bx = c[0] - a[0], by = c[1] - a[1];
      var m11 = (ax * vy - bx * uy) / k, m12 = (ay * vy - by * uy) / k, m21 = (bx * ux - ax * vx) / k, m22 = (by * ux - ay * vx) / k;
      x.save(); x.beginPath(); x.moveTo(a[0], a[1]); x.lineTo(b[0], b[1]); x.lineTo(e[0], e[1]); x.lineTo(c[0], c[1]); x.closePath(); x.clip();
      x.setTransform(m11, m12, m21, m22, a[0] - m11 * p0[0] - m21 * p0[1], a[1] - m12 * p0[0] - m22 * p0[1]); x.drawImage(im, 0, 0); x.restore();
    }
  }

  /* ───────── A finished picture of the truck with the design on it ───────── */
  function exportScene(scene, sources) {
    var v = part(scene.a);
    return Promise.all([geometry(), image(file(v.i)), lights()]).then(function (r) {
      var c = D.createElement("canvas"); c.width = FW; c.height = FH; var g = GL(c, true), q = r[0][v.i];
      if (!g) { flat(c, r[1], q, v.flip, sources); return c; }
      g.light(r[2]); g.draw(r[1], q, v.i, v.flip, sources);
      var o = D.createElement("canvas"); o.width = FW; o.height = FH; o.getContext("2d").drawImage(c, 0, 0); g.dispose(); return o;
    });
  }

  /* ───────── The live truck ───────── */
  var MASTER = {};
  function master(k) { if (!MASTER[k]) { var d = A.SCREENS[k].preview, c = D.createElement("canvas"); c.width = d[0]; c.height = d[1]; MASTER[k] = c; } return MASTER[k]; }

  function mountScene(stage, o) {
    o = o || {}; stage.classList.add("sc-stage");
    var view = D.createElement("div"), cv = D.createElement("canvas"); view.className = "sc-view"; cv.className = "sc-cv"; view.appendChild(cv); stage.insertBefore(view, stage.firstChild);
    cv.tabIndex = 0; cv.setAttribute("role", "slider"); cv.setAttribute("aria-label", "Turn the truck. Use the left and right arrow keys."); cv.setAttribute("aria-valuemin", 0); cv.setAttribute("aria-valuemax", 359);
    var first = SCENES.filter(function (s) { return s.id === o.scene; })[0] || SCENES[0];
    var api = { stage: stage, safe: false, running: true, t0: performance.now(), current: 0, scene: first, masters: { side: master("side"), rear: master("rear"), front: master("front") } };
    var ang = first.a, aim = null, vel = 0, drag = null, touched = false, Q = null, im = [], g = GL(cv, false), small = false, visible = !("IntersectionObserver" in global), started = false, last = 0, held = 0, avgT = 0, shown = "", stop = 0;

    function size() {
      var r = stage.getBoundingClientRect(); if (!r.width) return; var d = Math.min(2, global.devicePixelRatio || 1), w = Math.min(1600, Math.round(r.width * d)); cv.width = w; cv.height = Math.round(w * FH / FW);
      var k = r.width / FW, over = r.height - FH * k; cv.style.width = "100%"; cv.style.height = Math.ceil(FH * k) + "px"; cv.style.left = 0; cv.style.top = Math.min(0, over / 2) + "px"; stage.classList.toggle("tall", over > 3);   // the whole truck always fits; a taller stage fades to black below it
    }
    if ("ResizeObserver" in global) new ResizeObserver(size).observe(stage); else addEventListener("resize", size); size();

    /* the picture for this view first, then the other named views, then finer and finer steps */
    function load() {
      if (started) return; started = true; var net = navigator.connection || {}, r = stage.getBoundingClientRect(); small = r.width * Math.min(2, global.devicePixelRatio || 1) <= 860 || !!net.saveData;
      geometry().then(function (j) { Q = j; });
      if (g) lights().then(function (i) { g.light(i); }, function () {});
      var order = [part(ang).i]; function add(i) { if (order.indexOf(i) < 0) order.push(i); }
      SCENES.forEach(function (s) { add(part(s.a).i); }); [8, 4, 2, 1].forEach(function (s) { for (var i = 0; i < N; i += s) add(i); });
      var n = 0, coarse = order.length; if (net.saveData) coarse = 6;
      function next() { if (n >= coarse) return; var i = order[n++]; image(file(i, small)).then(function (m) { im[i] = m; next(); }, next); }
      next(); var more = function () { next(); next(); next(); }; if (D.readyState === "complete") more(); else addEventListener("load", more);
    }
    function near(i) { for (var d = 0; d < N; d++) { if (im[i - d]) return i - d; if (im[i + d]) return i + d; } return -1; }

    /* what the truck is showing now: the named view it's at, or the screens in sight between two of them */
    function tell() {
      var a = norm(ang), v = part(a), q = Q && Q[v.i]; if (!q) return;
      var on = KEYS.filter(function (k) { return q[EDGE[k]] > .1; }), id = on.join("+") + (a > 180 ? "-p" : "-d"); if (id === shown) return; shown = id;
      var s = SCENES.filter(function (x) { return Math.abs(((x.a - a + 540) % 360) - 180) < 8; })[0];
      if (!s || s.on.join() !== KEYS.filter(function (k) { return on.indexOf(k) > -1; }).join()) { s = { id: "view", name: on.map(function (k, i) { return i ? NAME[k].toLowerCase() : NAME[k]; }).join(" and "), sub: a > 180 ? "Passenger side" : "Driver's side", a: a, on: on, screens: {} }; on.forEach(function (k) { s.screens[k] = 1; }); }
      api.scene = s; if (o.onScene) o.onScene(s);
    }
    function go(a, quick) { vel = 0; if (still || quick) { ang = norm(a); aim = null; } else aim = norm(a); }
    api.setScene = function (id) { var s = SCENES.filter(function (x) { return x.id === id; })[0] || SCENES[0]; touched = true; api.scene = s; shown = "";  go(s.a); if (o.onScene) o.onScene(s); };
    /* turn to a screen, the short way round */
    api.show = function (k) {
      var a = aim === null ? ang : aim, q = Q && Q[part(a).i]; touched = true; if (q && q[EDGE[k]] > .3) return;
      var best = null, bd = 999; ({ side: [90, 144, 216, 270], rear: [144, 216], front: [33, 327] })[k].forEach(function (x) { var d = Math.abs(((x - a + 540) % 360) - 180); if (d < bd) { bd = d; best = x; } }); go(best);
    };
    api.turn = function (d) { touched = true; go((aim === null ? ang : aim) + d * 45); };
    api.angle = function () { return norm(ang); };
    api.setCloseup = function () {};
    api.restart = function () { api.t0 = performance.now(); };
    api.time = function () { return (performance.now() - api.t0) / 1000; };
    api.export = function () {
      var t = api.time(), slides = o.getSlides(), hold = o.getHold ? o.getHold() : null, src = {};
      KEYS.forEach(function (k) { var d = A.SCREENS[k].exp, c = D.createElement("canvas"); c.width = d[0]; c.height = d[1]; A.render(c, k, slides, t, hold != null ? { slideIndex: hold, freezeAt: 99 } : {}); src[k] = c; });
      return exportScene({ a: aim === null ? ang : aim }, src);
    };

    /* take hold of it: drag, flick, arrow keys. A drag never counts as a click on the studio. */
    view.addEventListener("pointerdown", function (e) { if (e.button) return; drag = { x: e.clientX, a: ang, t: performance.now(), v: 0, far: 0 }; });
    view.addEventListener("pointermove", function (e) {
      if (!drag) return; var dx = e.clientX - drag.x; drag.far = Math.max(drag.far, Math.abs(dx)); if (drag.far < 5) return;
      if (!drag.on) { drag.on = true; touched = true; aim = null; vel = 0; stage.classList.add("held", "turned"); try { view.setPointerCapture(e.pointerId); } catch (x) {} }
      var now = performance.now(), to = drag.a - dx / stage.clientWidth * 260, dt = now - drag.t; if (dt > 0) drag.v = .7 * drag.v + .3 * (to - ang) / dt; drag.t = now; ang = to;
    });
    function drop() { if (!drag) return; if (drag.on) { vel = performance.now() - drag.t < 90 && !still ? Math.max(-.4, Math.min(.4, drag.v)) : 0; stop = performance.now(); } drag = null; stage.classList.remove("held"); }
    ["pointerup", "pointercancel", "lostpointercapture"].forEach(function (n) { view.addEventListener(n, drop); }); addEventListener("pointerup", drop);
    stage.addEventListener("click", function (e) { if (performance.now() - stop < 350) { e.stopPropagation(); e.preventDefault(); } }, true);
    cv.addEventListener("keydown", function (e) { var d = { ArrowLeft: 15, ArrowRight: -15, ArrowDown: 15, ArrowUp: -15 }[e.key]; if (!d) return; e.preventDefault(); e.stopPropagation(); touched = true; stage.classList.add("turned"); go((aim === null ? ang : aim) + d); });

    var TOUR = [144, 33, 327, 216], at = 0;
    function move(t, dt) {
      if (aim !== null) { var d = ((aim - ang + 540) % 360) - 180, s = Math.sign(d) * Math.min(Math.abs(d), Math.max(.012, Math.min(.13, Math.abs(d) * .0034)) * dt); ang += s; if (Math.abs(d) < .4) { ang = aim; aim = null; held = t; } }
      else if (!drag && Math.abs(vel) > .004) { ang += vel * dt; vel *= Math.pow(.9955, dt); }
      else if (!drag && !touched && !still && im.filter(Boolean).length > 30) { if (!held) held = t; if (t - held > 4200) { at = (at + 1) % TOUR.length; aim = TOUR[at]; } }      // until someone takes hold: stand, turn, stand
    }
    var artAt = -99, r = null;
    function paint(t) {
      var fresh = Math.abs(t - artAt) > .028, slides = o.getSlides(); if (!slides || !slides.length) return;
      var hold = o.getHold ? o.getHold() : null, opts = { safe: api.safe }; if (hold != null) { opts.slideIndex = hold; opts.freezeAt = t % Math.max(1, +slides[hold].dur || 6); }
      if (fresh) { artAt = t; r = A.render(api.masters.side, "side", slides, t, opts); A.render(api.masters.rear, "rear", slides, t, opts); A.render(api.masters.front, "front", slides, t, { slideIndex: opts.slideIndex, freezeAt: opts.freezeAt }); }
      var v = part(ang), i = near(v.i); if (i < 0 || !Q) return;
      if (g) g.draw(im[i], Q[i], i, v.flip, api.masters, !fresh); else flat(cv, im[i], Q[i], v.flip, api.masters);
      if (!api.ready) { api.ready = true; stage.classList.add("ready"); }
      cv.setAttribute("aria-valuenow", Math.round(norm(ang))); cv.setAttribute("aria-valuetext", api.scene.name + ", " + api.scene.sub); tell();
      if (r) api.current = r.slide; if (t - avgT > .5) { avgT = t; glow(); } if (o.onFrame) o.onFrame(t, api.current);
    }
    var tiny = D.createElement("canvas"); tiny.width = tiny.height = 6;
    function glow() {
      try { var x = tiny.getContext("2d", { willReadFrequently: true }); x.drawImage(api.masters.side, 0, 0, 6, 6); var d = x.getImageData(0, 0, 6, 6).data, c = [0, 0, 0]; for (var i = 0; i < d.length; i += 4) for (var j = 0; j < 3; j++) c[j] += d[i + j]; stage.style.setProperty("--glow", "rgb(" + c.map(function (v) { return Math.round(v * 4 / d.length); }).join(",") + ")"); } catch (e) {}
    }
    /* full speed while it turns; at most 30 pictures a second while it stands, fewer until the page has finished loading, and never more than about a third of a slow phone's time */
    var due = 0, cost = 0;
    function frame(t) {
      requestAnimationFrame(frame); var dt = Math.min(50, t - (last || t)); last = t; if (!visible || !api.running) return; var was = ang; move(t, dt);
      if (ang === was && t < due) return; var b = performance.now(); paint(api.time()); cost = .7 * cost + .3 * (performance.now() - b);
      due = t + Math.max(D.readyState === "complete" ? 30 : 120, Math.min(125, cost * 3));
    }
    if (!visible) { new IntersectionObserver(function (e) { if (e[e.length - 1].isIntersecting) load(); }, { rootMargin: "400px" }).observe(stage); new IntersectionObserver(function (e) { visible = e[e.length - 1].isIntersecting; }).observe(stage); } else load();
    cv.addEventListener("webglcontextlost", function (e) { e.preventDefault(); }); cv.addEventListener("webglcontextrestored", function () { g = GL(cv, false); if (g) lights().then(function (i) { g.light(i); }); });
    if (o.onScene) o.onScene(first); requestAnimationFrame(frame); return api;
  }

  A.SCENES = SCENES; A.mountScene = mountScene; A.exportScene = exportScene; A.homography = homography;
})(window);
