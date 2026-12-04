/* AOTC — sends a file a client attaches (photo, logo, video or PDF) to AOTC's Google Drive through the call-log web app
   (dev/sales-crm/Code.js: upStart, then upChunk a few MB at a time) and hands back its link and a receipt.
   AOTCUpload.mail then has the web app (upMail) email the request to info@ with the files IN the email: photos shown,
   files attached, a still for a video too big to attach (AOTCUpload.poster makes it here). If that fails, the page falls
   back to its FormSubmit email, which can only carry the Drive links.
   Loaded only when someone sends a file (assets/site.js, assets/studio.js). The web app's address is in assets/crm-config.js.
   On localhost nothing is uploaded or emailed unless the address ends in ?live=1: it pretends (the email goes to the browser
   demo of the web app, dev/sales-crm/mock.js), so tests never touch the real Drive or inbox. */
(function () {
  "use strict";
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname), DEMO = LOCAL && !/[?&]live=1/.test(location.search);
  var ME = (document.currentScript && document.currentScript.src) || "", ROOT = ME.replace(/assets\/upload\.js.*$/, "");
  var MAX_MB = 300;
  var TYPES = { mov: "video/quicktime", mp4: "video/mp4", m4v: "video/mp4", webm: "video/webm", jpg: "image/jpeg", jpeg: "image/jpeg", png: "image/png", gif: "image/gif", webp: "image/webp", heic: "image/heic", heif: "image/heif", pdf: "application/pdf" };
  function typeOf(file, name) { return file.type || TYPES[(String(name).split(".").pop() || "").toLowerCase()] || ""; }
  function call(body) {
    /* text/plain keeps this a simple request, which Apps Script answers with open CORS */
    return fetch(window.AOTC_CRM_URL, { method: "POST", body: JSON.stringify(body) }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
  }
  function base64(blob) {
    return new Promise(function (ok, no) { var fr = new FileReader(); fr.onload = function () { ok(String(fr.result).split(",")[1] || ""); }; fr.onerror = function () { no(fr.error || new Error("read")); }; fr.readAsDataURL(blob); });
  }
  function wait(ms) { return new Promise(function (ok) { setTimeout(ok, ms); }); }

  /* upload(file, { name, who, form, progress(0..1) }) -> Promise of { name, size, url } */
  function upload(file, o) {
    o = o || {};
    var name = o.name || file.name || "file", type = typeOf(file, name), size = file.size, progress = o.progress || function () {};
    if (!size) return Promise.reject(new Error("the file is empty"));
    if (size > MAX_MB * 1048576) return Promise.reject(new Error("it's over " + MAX_MB + " MB"));
    if (!type) return Promise.reject(new Error("only photos, videos and PDFs can be sent"));
    if (DEMO) {   // local test: pretend, never touch the real Drive
      var steps = 6, rid = "demo" + Math.random().toString(36).slice(2, 12);
      (window.AOTC_DEMO_FILES = window.AOTC_DEMO_FILES || {})[rid] = { name: name, size: size, type: type };
      return (function tick(i) { progress(i / steps); return i >= steps ? Promise.resolve({ name: name, size: size, url: "https://drive.google.com/file/d/LOCAL-TEST-NOT-UPLOADED/view", rid: rid }) : wait(160).then(function () { return tick(i + 1); }); })(0);
    }
    if (!window.AOTC_CRM_URL) return Promise.reject(new Error("uploads aren't connected yet"));
    /* o.pass: a Golden Ticket upload pass from the route Worker; the file then goes to that campaign's link-shared folder
       so the client can see it in the route room (without one it stays in AOTC's private client-uploads folder) */
    return call({ action: "upStart", name: name, type: type, size: size, who: o.who || "", form: o.form || "", pass: o.pass || "" }).then(function (s) {
      if (!s || !s.ok) throw new Error((s && s.error) || "the upload didn't start");
      var chunk = s.chunk || 8388608, at = 0, tries = 0;
      function next() {
        progress(at / size);
        return base64(file.slice(at, Math.min(size, at + chunk)))
          .then(function (data) { return call({ action: "upChunk", id: s.id, offset: at, data: data }); })
          .then(function (r) {
            if (r && r.done) { progress(1); return { name: name, size: size, url: r.url, rid: r.rid || "" }; }
            if (r && r.ok) { at = r.offset; tries = 0; return next(); }
            if (r && typeof r.offset === "number" && tries < 3) { at = r.offset; tries++; return next(); }   // a retried piece had already arrived
            throw new Error((r && r.error) || "the upload stopped");
          }, function (e) {   // the connection dropped: try this piece again, a little later each time
            if (tries++ < 3) return wait(1500 * tries).then(next);
            throw e;
          });
      }
      return next();
    });
  }
  /* a still from a video (about a second in), as a JPEG data URL up to 960 px wide, or null if this browser can't play it */
  function poster(file) {
    if (!file || !(/^video\//.test(file.type) || /\.(mp4|m4v|mov|webm)$/i.test(file.name || ""))) return Promise.resolve(null);
    return new Promise(function (ok) {
      var v = document.createElement("video"), url = URL.createObjectURL(file), done = false;
      function fin(d) { if (done) return; done = true; try { v.removeAttribute("src"); v.load(); } catch (e) {} URL.revokeObjectURL(url); ok(d); }
      v.muted = true; v.playsInline = true; v.setAttribute("playsinline", ""); v.preload = "auto";
      v.onloadedmetadata = function () { try { v.currentTime = Math.min(1, (v.duration || 2) / 3); } catch (e) { fin(null); } };
      v.onseeked = function () {
        try {
          var k = Math.min(1, 960 / (v.videoWidth || 960)), c = document.createElement("canvas");
          c.width = Math.round((v.videoWidth || 960) * k); c.height = Math.round((v.videoHeight || 540) * k);
          c.getContext("2d").drawImage(v, 0, 0, c.width, c.height); fin(c.toDataURL("image/jpeg", 0.82));
        } catch (e) { fin(null); }
      };
      v.onerror = function () { fin(null); };
      setTimeout(function () { fin(null); }, 6000);
      v.src = url;
    });
  }
  function loadScript(src) { return new Promise(function (ok, no) { var s = document.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; document.head.appendChild(s); }); }
  /* mail({ subject, replyTo, fields: [[label, value]], files: [{ rid, label, poster }], images: [{ label, name, data }] })
     -> Promise of { ok } (rejects if the web app couldn't send it, so the page can fall back to FormSubmit) */
  function mail(o) {
    var req = { action: "upMail", subject: o.subject, replyTo: o.replyTo || "", fields: o.fields || [], files: o.files || [], images: o.images || [] };
    var go = DEMO
      ? (window.handle_ ? Promise.resolve() : loadScript(ROOT + "dev/sales-crm/mock.js").then(function () { return loadScript(ROOT + "dev/sales-crm/Code.js"); }))
          .then(function () { return window.handle_(req); })
      : (window.AOTC_CRM_URL ? call(req) : Promise.reject(new Error("email isn't connected yet")));
    return go.then(function (r) { if (!r || !r.ok) throw new Error((r && r.error) || "the email didn't send"); return r; });
  }
  window.AOTCUpload = upload;
  window.AOTCUpload.size = function (n) { return n >= 1048576 ? (n / 1048576).toFixed(1) + " MB" : Math.max(1, Math.round(n / 1024)) + " KB"; };
  window.AOTCUpload.poster = poster;
  window.AOTCUpload.mail = mail;
})();
