/* The Golden Ticket: one app, three sides of the same campaign (route.html, styled by assets/gt-app.css).
   AOTC side (one AOTC ticket): every campaign, plus sharing GPS and photos/video for one
   or several brands on the same run, the operator code for each job, and a look at the operator's and the client's side.
   Operator side (OP-XXXX-XXXX, per job): that job only; share GPS, add photos and video with their time and address.
   Client side (<brand> ticket): that brand's slice of each run, read-only, until 7 days after its last route. The AOTC ticket lives only in this page's memory: the Back button keeps
   it, but leaving the page (browser back, swipe back, reload, closing) locks the room again. */
(function () {
  "use strict";
  var API = AOTCTicket.api, HANDOFF = "aotcRouteHandoff", CLIENT = "aotcRouteClient", DAY = 864e5;
  var LOCAL = /^(localhost|127\.0\.0\.1)$/.test(location.hostname);
  var $ = function (id) { return document.getElementById(id); }, body = document.body;
  function ic(n) { return '<svg class="li" aria-hidden="true"><use href="#i-' + n + '"/></svg>'; }
  function nf(n) { return Math.round(n).toLocaleString("en-US"); }
  // an estimate reads as one: 48,300 and not 48,287
  function est(n) { var p = n >= 1e5 ? 1000 : n >= 1e4 ? 100 : n >= 1000 ? 10 : 1; return nf(Math.round(n / p) * p); }
  function plural(n, w) { return nf(n) + " " + w + (n === 1 ? "" : "s"); }
  var S = { role: null, token: null, brand: null, name: "", ticket: "", access: null, runs: [], sel: null, since: 0, skew: 0,
            side: "op", dash: null, timer: null, follow: true, fitted: false, pick: [], drive: null, dtimer: null,
            msgs: [], seenMsg: {}, msgsLoaded: false, sayKey: "", unread: 0, phones: [], sms: false, smsNav: 0,
            gps: { run: null, brands: [], watch: null, flush: null, sim: null, queue: [], last: null, sentAt: 0, wake: null, hiddenAt: 0, err: "", buzzed: 0, photoTap: 0 } };

  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function now() { return Date.now() + S.skew; }
  function clock(ms) { return new Date(ms).toLocaleTimeString([], { hour: "numeric", minute: "2-digit" }); }
  function day(ms) { return new Date(ms).toLocaleDateString([], { weekday: "short", month: "short", day: "numeric" }); }
  function longDay(ms) { return new Date(ms).toLocaleDateString([], { month: "long", day: "numeric" }); }
  function dur(ms) { var s = Math.max(0, Math.round(ms / 1000)), h = Math.floor(s / 3600), m = Math.floor(s % 3600 / 60); return h + ":" + String(m).padStart(2, "0"); }
  function ago(ms) { var s = Math.max(0, Math.round(ms / 1000)); return s < 60 ? s + " sec ago" : s < 3600 ? Math.round(s / 60) + " min ago" : Math.round(s / 3600) + " hr ago"; }
  function meters(a, b) { var R = 6371000, r = Math.PI / 180, dLa = (b[1] - a[1]) * r, dLo = (b[2] - a[2]) * r, x = Math.sin(dLa / 2) * Math.sin(dLa / 2) + Math.cos(a[1] * r) * Math.cos(b[1] * r) * Math.sin(dLo / 2) * Math.sin(dLo / 2); return 2 * R * Math.asin(Math.sqrt(x)); }
  // only touch the DOM when a section actually changed (polling every few seconds would otherwise reload videos)
  var painted = {};
  function put(id, html) { if (painted[id] !== html) { painted[id] = html; $(id).innerHTML = html; } }
  function toast(msg) { document.querySelectorAll(".ga-toast").forEach(function (x) { x.remove(); }); var t = document.createElement("div"); t.className = "ga-toast"; t.setAttribute("role", "status"); t.textContent = msg; document.body.appendChild(t); setTimeout(function () { t.remove(); }, 4200); }
  function fmtPh(p) { var m = String(p || "").match(/^\+1(\d{3})(\d{3})(\d{4})$/); return m ? "(" + m[1] + ") " + m[2] + "-" + m[3] : String(p || ""); }

  /* ───── the sound for a new message (assets/sounds/gt-message.mp3; a soft two-note chime until that file is added) ───── */
  var chimeEl = null;
  function beep() {
    try { var C = window.AudioContext || window.webkitAudioContext; if (!C) return; var c = beep.c || (beep.c = new C()), o = c.createOscillator(), g = c.createGain(), t = c.currentTime;
      o.type = "sine"; o.frequency.setValueAtTime(880, t); o.frequency.setValueAtTime(1320, t + .13); g.gain.setValueAtTime(.0001, t); g.gain.exponentialRampToValueAtTime(.22, t + .02); g.gain.exponentialRampToValueAtTime(.0001, t + .38);
      o.connect(g); g.connect(c.destination); o.start(t); o.stop(t + .4); } catch (e) {}
  }
  function chime() {
    if (navigator.vibrate) { try { navigator.vibrate([120, 60, 120]); } catch (e) {} }
    try {
      if (!chimeEl) { chimeEl = new Audio("assets/sounds/gt-message.mp3"); chimeEl.preload = "auto"; chimeEl.addEventListener("error", function () { chimeEl.bad = true; }); }
      if (!chimeEl.bad) { chimeEl.currentTime = 0; var p = chimeEl.play(); if (p && p.catch) p.catch(beep); return; }
    } catch (e) {}
    beep();
  }

  /* ───── texts from your own phone: a tap opens the Messages app with the text typed in (a phone opens Messages only when
     you tap), and you press send there ───── */
  function smsHref(to, body) { return "sms:" + to + "?&body=" + encodeURIComponent(body); }   // "?&" works on both iPhone and Android
  function sheet(html) {
    var d = document.createElement("div"); d.className = "ga-sheet"; d.setAttribute("role", "dialog"); d.setAttribute("aria-modal", "true");
    d.innerHTML = '<div class="box">' + html + "</div>"; body.appendChild(d);
    d.addEventListener("click", function (e) { if (e.target === d || e.target.closest(".x")) d.remove(); });
    d.addEventListener("keydown", function (e) { if (e.key === "Escape") d.remove(); });
    return d;
  }
  /* a question or a field, inside the app: ask({ h, p, ok, field, value, type, hint, danger }) gives true (or the typed text), or null */
  function ask(o) {
    return new Promise(function (done) {
      var d = sheet("<h3>" + esc(o.h) + "</h3>" + [].concat(o.p || []).map(function (p) { return '<p class="sub">' + esc(p) + "</p>"; }).join("") + '<form class="fm" novalidate>' + (o.field ? "<label>" + esc(o.field) + '<input class="in" name="v" type="' + (o.type || "text") + '" value="' + esc(o.value || "") + '" placeholder="' + esc(o.hint || "") + '" autocomplete="off"' + (o.read ? " readonly" : "") + "></label>" : "") + '<div class="acts"><button type="submit" class="bt ' + (o.danger ? "red" : "pri") + '">' + esc(o.ok || "OK") + '</button><button type="button" class="bt x">' + esc(o.no || "Cancel") + "</button></div></form>"), out = null;
      var f = d.querySelector("form"), i = f.elements.v; (i || f.querySelector("button")).focus(); if (i && o.value) i.select();
      f.addEventListener("submit", function (e) { e.preventDefault(); out = i ? i.value.trim() : true; if (i && !out && !o.empty) { i.focus(); out = null; return; } d.remove(); });
      new MutationObserver(function (_, m) { if (!d.isConnected) { m.disconnect(); done(out); } }).observe(body, { childList: true });
    });
  }
  function smsLinks(d) {
    d.querySelectorAll(".ga-sms").forEach(function (a) { a.addEventListener("click", function () { S.smsNav = Date.now(); a.classList.add("done"); var b = a.querySelector("b"); if (b.textContent.slice(-1) !== "\u2713") b.textContent += " \u2713"; }); });
  }
  /* "Email it": AOTC types the address (never filled in); it gets a welcome email with the code, and from then on this
     campaign's updates (a client address) or the client's messages (an operator address), by email */
  function emailCode(brand, role) {
    var opr = role === "operator";
    ask({ h: opr ? "Email the operator code" : "Email the client ticket", p: [opr ? "They get a welcome email with the code, and an email whenever the client sends a message." : "They get a welcome email with the code, then updates when the route starts and ends, when photos or video are added, and when a message is answered.",
      "The " + (opr ? "partner" : "client") + " on the VendorNet booking is already emailed automatically. Use this for anyone else, or to send the welcome now."], field: opr ? "Operator's email" : "Client's email", type: "email", hint: "name@company.com", ok: "Send email" }).then(function (em) {
    if (!em) return;
    api("emailcode", { body: { brand: brand, email: em.trim(), role: role } }).then(function (r) {
      toast(r.sent ? "Emailed " + r.to + ": the welcome with the code. Updates now go there by email."
        : r.held ? "Saved " + r.to + ", but Gmail's email limit for today is reached. Copy the code and send it yourself; emails resume tomorrow."
        : "Saved " + r.to + ", but the welcome email didn't go out. Copy the code and send it yourself.");
      if (S.brand) poll(); else loadDash();
    }).catch(function (e) { toast(e && e.status === 400 ? "That doesn't look like an email address." : "Couldn't email it. Check the connection and try again."); });
    });
  }
  /* "Text it": AOTC types their mobile number (never filled in) and, if it likes, their first name for the greeting; then
     one text from AOTC's own phone: the welcome, a link that signs them in (the code rides in it) and the code itself. The
     client's first number is also where the driver's "route complete" text goes. */
  function textCode(brand, role) {
    var opr = role === "operator";
    var d = sheet('<h3>Text the ' + (opr ? "operator code" : "client ticket") + '</h3><p class="sub">' + (opr ? "One text from your phone: a welcome, a link that signs them in with one tap, and how to run the route."
        : "One text from your phone: a welcome, and a link that opens their campaign and signs them in with one tap. When the route is complete, the driver texts this number too.") + "</p>" +
      '<form class="fm" autocomplete="off"><label>' + (opr ? "Operator&rsquo;s" : "Client&rsquo;s") + ' mobile number<input class="in" name="ph" type="tel" inputmode="tel" autocomplete="off" required placeholder="(312) 555-0123"></label>' +
      '<label>First name <span>(optional: the text says hi to them)</span><input class="in" name="fn" autocomplete="off" maxlength="30" placeholder="e.g. ' + (opr ? "Mike" : "Sarah") + '"></label>' +
      '<p class="st bad" hidden></p><div class="acts"><button type="submit" class="bt pri go">Write the text</button><button type="button" class="bt x">Cancel</button></div></form>');
    var f = d.querySelector("form"), st = f.querySelector(".st"); f.elements.ph.focus();
    f.addEventListener("submit", function (e) {
      e.preventDefault(); var go = f.querySelector(".go"); go.disabled = true; st.hidden = true;
      api("textcode", { body: { brand: brand, phone: f.elements.ph.value, first: f.elements.fn.value.trim(), role: role } }).then(function (r) {
        if (S.brand) poll(); else loadDash();
        if (r.sent) { d.remove(); toast("Texted " + fmtPh(r.to) + ": the welcome with their sign-in link."); return; }
        var many = r.texts.length > 1;
        d.querySelector(".box").innerHTML = "<h3>Text " + (opr ? "the operator" : "the client") + " at " + esc(fmtPh(r.to)) + '</h3><p class="sub">' + (many ? "Tap each one: Messages opens with the text ready. Press send there, then come back here for the next." : "Tap below: Messages opens with the text ready. Read it over, then press send.") + "</p>" +
          r.texts.map(function (t, i) { return '<a class="ga-sms" href="' + esc(smsHref(r.to, t)) + '"><b>' + (many ? (i + 1) + ". Send text " + (i + 1) : "Send the text") + '</b><small>' + esc(t) + "</small></a>"; }).join("") +
          '<div class="acts"><button type="button" class="bt x">Done</button></div>';
        smsLinks(d);
      }).catch(function (err) { go.disabled = false; st.hidden = false; st.textContent = err && err.status === 400 ? "That doesn't look like a US mobile number." : "Couldn't get the text ready. Check the connection and try again."; });
    });
  }
  /* the driver ended the route: a thank-you text to the client from the driver's own phone, typed in and ready */
  function doneSheet(t) {
    smsLinks(sheet("<h3>Route complete</h3><p class=\"sub\">Let the client know: tap below and Messages opens with the text ready. Read it over, then press send.</p>" +
      '<a class="ga-sms" href="' + esc(smsHref(t.to, t.body)) + '"><b>Text the client at ' + esc(fmtPh(t.to)) + "</b><small>" + esc(t.body) + "</small></a>" +
      '<div class="acts"><button type="button" class="bt x">Not now</button></div>'));
  }

  /* ───── messages between the client and the driver ─────
     The client writes; a pop-up says the driver is driving and reads it once parked (the driver gets an email). The driver
     answers only after the client wrote, in one tap: three answers that fit what was asked (directions, photos and video,
     parking, timing) and "Other" to type their own. The client gets an email that the driver answered. Every message is in the
     timeline, and AOTC sees them all (and gets each by email). */
  var QR = [
    [/\b(park|parking|parked|stop|stay|spot|lot|curb|sit|wait|idle|stand|double)\b/i, ["Parking there now.", "No legal parking there, so I'll keep circling close by.", "I'll park as close as I can and send you the spot."]],
    [/\b(photos?|pics?|pictures?|videos?|content|shots?|film|record|recording|footage|clips?|selfie|upload)\b/i, ["Will do: photos coming as soon as I'm parked.", "Recording a video at the next stop.", "Just added new ones: check the photos."]],
    [/\b(where|route|street|st|ave|avenue|blvd|road|go|going|head|heading|drive|driving|directions?|location|address|turn|pass|block|downtown|area|near|come|loop|corner)\b/i, ["On my way there now.", "Got it: I'll add that to the route.", "I can't get there on this route, sorry. I'll stay close by."]],
    [/\b(when|eta|how long|time|minutes?|mins?|arrive|arriving|late|start|starting|finish|done|soon|still)\b/i, ["About 10 minutes away.", "Right on schedule.", "I'll be there shortly."]]
  ];
  function quick(text) { for (var i = 0; i < QR.length; i++) if (QR[i][0].test(text)) return QR[i][1]; return ["Got it, thank you!", "On it now.", "I'll follow up as soon as I'm parked."]; }
  // who this screen is in the conversation: the client, the operator, or AOTC (AOTC's mirror shows the other two as a preview)
  function sideRole() { return S.role === "cl" ? "client" : S.role === "dv" ? "operator" : S.side === "cl" ? "client" : S.side === "dv" ? "operator" : "aotc"; }
  function msgWho(m, me) { if (m.who === me) return "You"; if (m.who === "client") return S.name || "Client"; if (m.who === "operator") return me === "client" ? "Operator" : "Operator"; return "AOTC"; }
  function renderChat() {
    var me = sideRole(), list = S.msgs || [], preview = S.role === "op" && S.side !== "op", box = $("rrMsgs");
    put("rrMsgs", list.length ? list.map(function (m) { return '<div class="msg' + (m.who === me ? " mine" : "") + (m.who === "aotc" ? " aotc" : "") + '">' + esc(m.body) + "<small>" + esc(msgWho(m, me) + " · " + clock(m.t)) + "</small></div>"; }).join("")
      : '<p class="none">' + (me === "client" ? "Need something on the route? Write to your operator here. They read it as soon as they&rsquo;re parked." : me === "operator" ? "When the client sends a message, it shows here and you can answer in one tap." : "Messages between the client and the driver show here. You can answer as AOTC.") + "</p>");
    if (box.dataset.n !== String(list.length)) { box.dataset.n = String(list.length); box.scrollTop = box.scrollHeight; }
    var lastC = list.filter(function (m) { return m.who === "client" && m.t > now() - DAY; }).pop(), say = "", dis = preview ? " disabled" : "";
    if (me === "client") say = '<form class="ga-say" data-say><input class="in" name="m" maxlength="600" placeholder="Write a message" autocomplete="off" enterkeyhint="send" aria-label="Message your operator"' + dis + '><button class="bt pri" type="submit"' + dis + ">Send</button></form>" + (preview ? '<p class="none" style="margin-top:6px">Preview: the client types here.</p>' : "");
    else if (me === "operator") say = lastC ? '<div class="ga-quick"><p>Tap an answer' + (preview ? " (preview)" : "") + "</p>" + quick(lastC.body).map(function (r) { return '<button type="button" data-reply="' + esc(r) + '"' + dis + ">" + esc(r) + "</button>"; }).join("") +
        '<button type="button" class="other" data-other' + dis + '>Other: type my own answer</button></div><form class="ga-say" data-say hidden><input class="in" name="m" maxlength="600" placeholder="Your answer" autocomplete="off" enterkeyhint="send" aria-label="Your answer"><button class="bt pri" type="submit">Send</button></form>' : "";
    else say = '<form class="ga-say" data-say><input class="in" name="m" maxlength="600" placeholder="Answer as AOTC" autocomplete="off" enterkeyhint="send" aria-label="Answer as AOTC"><button class="bt pri" type="submit">Send</button></form>';
    var key = me + "|" + (lastC ? lastC.id : "") + "|" + preview;
    if (S.sayKey !== key) { S.sayKey = key; $("rrSayBox").innerHTML = say; }   // only when it changes: never wipe what's being typed
    // how many came in while the messages were out of sight: on the menu and the tab
    document.querySelectorAll("[data-unread]").forEach(function (b) { b.hidden = !S.unread; b.textContent = S.unread; });
    $("chatS").textContent = me === "client" ? "With your operator" : me === "operator" ? "With " + (S.name || "the client") : "Client and operator";
  }
  function sendMsg(text, form) {
    var me = sideRole(), btns = $("rrSayBox").querySelectorAll("button"); btns.forEach(function (b) { b.disabled = true; });
    api("msg", { body: { brand: S.brand, body: text } }).then(function (j) {
      S.seenMsg[j.id] = 1; S.msgs = (S.msgs || []).concat([{ id: j.id, t: j.t, who: me, body: text }]);
      if (form) form.elements.m.value = "";
      S.sayKey = ""; render();
      if (me === "client") sentPopup(); else toast(me === "operator" ? "Sent. The client gets an email that you answered." : "Sent as AOTC.");
    }).catch(function (e) {
      btns.forEach(function (b) { b.disabled = false; });
      toast(e && e.status === 403 ? (e.data && e.data.error === "reply only" ? "You can answer once the client writes." : "This route view has closed.") : e && e.status === 429 ? "That's a lot of messages: give the operator a moment." : "Didn't send. Check the connection and try again.");
    });
  }
  function sentPopup() { toast("Sent. Your operator is driving and will read it as soon as they're parked."); }

  function api(a, o) {
    o = o || {};
    var init = { method: o.body !== undefined ? "POST" : "GET", headers: { Authorization: "Bearer " + S.token }, cache: "no-store" };
    if (o.body !== undefined) { init.headers["Content-Type"] = "application/json"; init.body = JSON.stringify(o.body); }
    return fetch(API + "?a=" + a + (o.q ? "&" + o.q : ""), init).then(function (r) {
      return r.json().catch(function () { return {}; }).then(function (j) {
        if (r.status === 401) { lock(); }
        if (!r.ok) { var e = new Error(j.error || r.status); e.status = r.status; e.data = j; throw e; }
        return j;
      });
    });
  }

  /* ───── views ───── */
  function view(v) {
    $("rrGate").hidden = v !== "gate"; $("rrDash").hidden = v !== "dash"; $("rrJob").hidden = v !== "job"; $("rrClosed").hidden = v !== "closed";
    var op = S.role === "op";
    $("rrBack").hidden = !(op && v === "job"); $("rrMirror").hidden = !(op && v === "job"); $("rrStatus").hidden = v !== "job"; $("rrOut").hidden = v === "gate";
    body.setAttribute("data-view", v); body.setAttribute("data-role", S.role || ""); $("gaAll").classList.toggle("on", v === "dash"); goTab("map", true);
    dock();
    if (v === "job") setTimeout(function () { map.invalidateSize(); }, 30);
    window.scrollTo(0, 0);
  }
  function head(kicker, title) { $("rrKicker").textContent = kicker; $("rrTitle").textContent = title; document.title = title === "Golden Ticket" ? "Golden Ticket | AOTC" : title + " | AOTC Golden Ticket"; }
  /* the sections: on a phone each is its own screen (the tabs at the bottom); on a computer they share one screen and the menu
     moves to the one that was picked */
  var SEC = { map: "secMap", num: "secNum", chat: "rrChatP", media: "secMedia", time: "secTime", codes: "rrOpc" }, wide = window.matchMedia("(min-width:1000px)"), spyOff = 0;
  function mark(k) { document.querySelectorAll("[data-go]").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-go") === k); }); }
  function goTab(k, quiet) {
    var phone = k === "codes" ? "map" : k; body.setAttribute("data-tab", phone); mark(k);
    if (k === "chat") { S.unread = 0; renderChat(); }
    if (!wide.matches) { window.scrollTo(0, 0); dock(); if (k === "map") setTimeout(function () { map.invalidateSize(); }, 30); if (k === "chat") { var m = $("rrMsgs"); m.scrollTop = m.scrollHeight; } if (k === "codes") $("rrOpc").scrollIntoView(); return; }
    if (!quiet) { spyOff = Date.now() + 900; if (k === "map") window.scrollTo({ top: 0, behavior: "smooth" }); else { var e = $(SEC[k]), y = e.getBoundingClientRect().top + window.scrollY - 72; window.scrollTo({ top: y, behavior: "smooth" }); e.classList.add("lit"); setTimeout(function () { e.classList.remove("lit"); }, 1400); } }
  }
  document.addEventListener("click", function (e) { var b = e.target.closest("[data-go]"); if (b) goTab(b.getAttribute("data-go")); });
  window.addEventListener("scroll", function () {
    if (S.unread && !$("rrJob").hidden && chatSeen()) { S.unread = 0; renderChat(); }
    if (!wide.matches || $("rrJob").hidden || Date.now() < spyOff) return;
    var best = "map"; ["num", "media", "time"].forEach(function (k) { var r = $(SEC[k]).getBoundingClientRect(); if (r.top < innerHeight * .45 && r.bottom > 90) best = k === "media" && best === "num" ? best : k; }); mark(window.scrollY < 80 ? "map" : best);
  }, { passive: true });

  function gate() {
    stopGPS(true); clearInterval(S.timer); clearInterval(S.dtimer); stopShow();
    S.role = null; S.token = null; S.brand = null; S.runs = []; S.dash = null;
    head("Live campaign tracking", "Golden Ticket"); view("gate");
    AOTCTicket.mountInline($("rrGate"), admit);
  }
  /* three tickets: AOTC (every campaign, and each one's AOTC, operator and client sides), an operator (OP-XXXX-XXXX: their
     campaign only: GPS and photos), and a client (their campaign, read only). Operators and clients stay signed in for this tab. */
  function admit(j) {
    S.role = j.role; S.token = j.token;
    if (j.role === "cl" || j.role === "dv") { try { sessionStorage.setItem(CLIENT, JSON.stringify({ token: j.token, role: j.role, brand: j.brand })); if (j.code) sessionStorage.setItem("aotcOpCode", JSON.stringify(j.code)); } catch (e) {} openJob(j.brand); }
    else showDash();
  }
  function lock() {
    if (S.role === "cl" || S.role === "dv") { try { sessionStorage.removeItem(CLIENT); sessionStorage.removeItem("aotcOpCode"); } catch (e) {} }
    gate();
  }
  // what this screen is acting as: AOTC, the operator, or the client (AOTC can switch between all three on a job)
  function asOp() { return S.role === "op" && S.side === "op"; }
  function asDv() { return S.role === "dv" || (S.role === "op" && S.side === "dv"); }
  function canAdd() { return asOp() || asDv(); }
  $("rrOut").addEventListener("click", function () {
    if (!S.gps.run) return lock();
    ask({ h: "Sign out and stop sharing GPS?", p: "This phone is sharing the truck's location. Signing out stops it. The route stays open until it's ended.", ok: "Sign out", danger: true }).then(function (y) { if (y) lock(); });
  });

  /* ───── AOTC control room ───── */
  function showDash() {
    S.brand = null; head("AOTC", "Campaigns"); view("dash"); clearInterval(S.dtimer); stopShow();
    loadDash(); clearInterval(S.timer); S.timer = setInterval(function () { if (!document.hidden) loadDash(); }, 20000);
  }
  function loadDash() { return api("dash").then(function (d) { S.dash = d; S.skew = d.now - Date.now(); renderDash(); }).catch(function () {}); }
  var DF = "all";
  function row(b) {
    var st = b.state, label = { live: "Live" + (b.liveSince ? " " + dur(now() - b.liveSince) : ""), "new": "Ready", open: "Open", closed: "Archived" }[st];
    var sub = st === "live" ? (b.lastSeen ? "GPS " + ago(now() - b.lastSeen) : "Waiting for GPS") : st === "open" ? "Client view until " + longDay(b.closes) : st === "closed" ? "Client view closed " + longDay(b.closes) : "No routes yet";
    return '<article class="' + st + '"><button class="nm" type="button" data-open="' + esc(b.slug) + '"><b>' + esc(b.name) + "</b><small>" + esc(sub) + '</small></button><span class="ga-status ' + (st === "live" ? "live" : st === "open" ? "done" : "") + '"><i></i><span>' + esc(label) + '</span></span><span class="rt">' + plural(b.runs, "route") + "<small>" + (b.drive ? "Drive folder linked" : "") + '</small></span><span class="cd2"><small>Client ticket</small><code>' + esc(b.ticket) + '</code></span><span class="cd2"><small>Operator code</small>' + (b.opcode ? "<code>" + esc(b.opcode) + "</code>" : "<i>Not made yet</i>") +
      '</span><span class="ac"><button class="bt sm" type="button" data-copy="' + esc(b.ticket) + '" data-name="' + esc(b.name) + '">Copy invite</button><button class="bt sm" type="button" data-emailc="' + esc(b.slug) + '">Email</button><button class="bt sm" type="button" data-textc="' + esc(b.slug) + '">Text</button><button class="bt sm dark" type="button" data-open="' + esc(b.slug) + '">Open</button></span></article>';
  }
  function renderDash() {
    var d = S.dash, l = d.brands.slice(), q = $("gaQ").value.trim().toLowerCase(), of = function (k) { return l.filter(function (b) { return k === "all" || (k === "open" ? b.state === "open" || b.state === "new" : b.state === k); }); };
    var rank = { live: 0, "new": 1, open: 1, closed: 2 }; l.sort(function (a, b) { return rank[a.state] - rank[b.state] || (b.liveSince || b.lastEnd || b.created || 0) - (a.liveSince || a.lastEnd || a.created || 0); });
    $("gaTiles").innerHTML = [["Live now", of("live").length, "On the road right now"], ["Open campaigns", of("open").length, "Client can sign in"], ["Archived", of("closed").length, "Client view closed, kept here"], ["Routes run", l.reduce(function (s, b) { return s + (b.runs || 0); }, 0), "All campaigns"]].map(function (t) { return '<div class="cd"><span>' + t[0] + "</span><b>" + nf(t[1]) + "</b><small>" + t[2] + "</small></div>"; }).join("");
    $("gaF").innerHTML = [["all", "All"], ["live", "Live"], ["open", "Open"], ["closed", "Archived"]].map(function (f) { return '<button type="button" data-f="' + f[0] + '" aria-pressed="' + (DF === f[0]) + '">' + f[1] + " <i>" + of(f[0]).length + "</i></button>"; }).join("");
    var out = of(DF).filter(function (b) { return !q || (b.name + " " + b.ticket + " " + (b.opcode || "")).toLowerCase().indexOf(q) >= 0; });
    $("gaList").innerHTML = out.length ? out.map(row).join("") : '<p class="none">' + (q ? "Nothing matches that search." : DF === "live" ? "No truck is on the road right now." : "Nothing here yet. Add a brand above to get its client ticket.") + "</p>";
    var sh = $("rrSharing"); sh.hidden = !S.gps.run;
    if (S.gps.run) $("rrSharingT").textContent = "Sharing GPS for " + S.gps.brands.map(nameOf).join(", ");
  }
  $("gaQ").addEventListener("input", function () { if (S.dash) renderDash(); });
  $("gaF").addEventListener("click", function (e) { var b = e.target.closest("[data-f]"); if (b) { DF = b.getAttribute("data-f"); renderDash(); } });
  $("gaAll").addEventListener("click", function () { if (S.role === "op") showDash(); });
  function nameOf(slug) { var b = S.dash && S.dash.brands.filter(function (x) { return x.slug === slug; })[0]; return b ? b.name : slug; }
  $("rrDash").addEventListener("click", function (e) {
    var o = e.target.closest("[data-open]"); if (o) { openJob(o.getAttribute("data-open")); return; }
    var ec = e.target.closest("[data-emailc]"); if (ec) { emailCode(ec.getAttribute("data-emailc"), "client"); return; }
    var tc = e.target.closest("[data-textc]"); if (tc) { textCode(tc.getAttribute("data-textc"), "client"); return; }
    var c = e.target.closest("[data-copy]");
    if (c) {
      var msg = "Your AOTC campaign, live: " + location.href.split(/[?#]/)[0] + "\nYour ticket: " + c.getAttribute("data-copy");
      (navigator.clipboard ? navigator.clipboard.writeText(msg) : Promise.reject()).then(function () { toast("Invite copied for " + c.getAttribute("data-name") + "."); }, function () { ask({ h: "Copy this invite", field: "Invite", value: msg, read: true, ok: "Done", no: "Close" }); });
    }
  });
  $("rrSharingGo").addEventListener("click", function () { if (S.gps.brands[0]) openJob(S.gps.brands[0]); });
  $("rrNew").addEventListener("submit", function (e) {
    e.preventDefault(); var inp = this.elements.name, name = inp.value.trim(); if (!name) return;
    api("newjob", { body: { name: name } }).then(function (j) { inp.value = ""; toast("Campaign ready. Client ticket: " + j.ticket); loadDash(); })
      .catch(function () { toast("That name didn't work. Use letters or numbers."); });
  });
  $("rrBack").addEventListener("click", showDash);

  /* ───── job view (both sides) ───── */
  var map = L.map("map", { zoomControl: false, zoomSnap: .5 }).setView([41.8837, -87.6324], 13);
  L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 19, className: "soft-tiles", referrerPolicy: "strict-origin-when-cross-origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors' }).addTo(map); L.control.zoom({ position: "bottomright" }).addTo(map);
  var areas = L.layerGroup().addTo(map), glow = L.polyline([], { color: "#fff", weight: 9, opacity: .95 }).addTo(map);
  var trail = L.polyline([], { color: "#d9000d", weight: 4.5, opacity: 1 }).addTo(map);
  var truck = L.marker([41.8837, -87.6324], { zIndexOffset: 900, icon: L.divIcon({ className: "", html: '<div class="puck"><svg viewBox="0 0 24 24"><path d="M12 4l6 15-6-3.500L6 19z"/></svg></div>', iconSize: [34, 34], iconAnchor: [17, 17] }) });
  var halo = L.circle([41.8837, -87.6324], { radius: 10, color: "#d9000d", weight: 1, opacity: .4, fillColor: "#d9000d", fillOpacity: .08, interactive: false });
  var snaps = L.layerGroup().addTo(map);
  // the billboards: the ones the truck passes light up, and their audience counts toward the estimated impressions.
  //  - Chicagoland, NW Indiana and the lakeshore: assets/data/billboards-chicago.json (dev\billboards.ps1)
  //  - every AOTC market: assets/data/ooh/<market>.json (dev\ooh\pull-ooh.ps1): OpenStreetMap and state DOT permit records,
  //    with weekly passersby estimated from federal (FHWA) traffic counts. A market's file loads when the map reaches it;
  //    a face already on the map from another file is not added twice.
  var BD = [], bdots = [], bdRend = L.canvas({ padding: .4 }), PASS_M = 160, lit = {}, OOH = null, oohGot = {}, bdGrid = {};
  var TYPE = { B: "billboard", D: "digital billboard", P: "poster", J: "junior poster", W: "wallscape", T: "trestle", S: "backlit square", Q: "digital poster", K: "digital kiosk", F: "street-furniture panel" };
  function bdFill(b) { return /^[DQK]$/.test(b[3]) ? "#0b0c0f" : "#7d8593"; }   // digital faces in black
  function bdTip(b) {
    var t = TYPE[b[3]] || "billboard", who = b[7] >= 2 && b[6] ? esc(b[6]) + " " + t : t.charAt(0).toUpperCase() + t.slice(1);
    var fig = b[7] === 3 ? "No traffic count on file for this spot"
      : "<b>" + b[2].toLocaleString("en-US") + "</b> " + (b[7] === 2 ? "weekly passersby (est. from federal traffic counts)" : "weekly impressions" + (b[7] ? " (estimated)" : ""));
    return (b[4] ? esc(b[4]) + "<br>" : "") + who + "<br>" + fig;
  }
  function bdKey(la, lo) { return Math.round(la * 2500) + "," + Math.round(lo * 1900); }   // about 45 m cells
  var bdFrom = [];   // which file each face came from: a face counts as a repeat only of a face from another file
  function bdDup(b, from) { var k = bdKey(b[0], b[1]).split(","), x = +k[0], y = +k[1];
    for (var i = -1; i <= 1; i++) for (var j = -1; j <= 1; j++) { var c = bdGrid[(x + i) + "," + (y + j)]; if (c) for (var n = 0; n < c.length; n++) { if (bdFrom[c[n]] === from) continue; var o = BD[c[n]], dy = (o[0] - b[0]) * 111320, dx = (o[1] - b[1]) * 84000; if (dx * dx + dy * dy < 1600) return true; } }
    return false; }
  function addBoards(list, from) {
    list.forEach(function (b) {
      if (b[7] >= 2 && bdDup(b, from)) return;
      var k = BD.length, key = bdKey(b[0], b[1]); BD.push(b); bdFrom[k] = from; (bdGrid[key] = bdGrid[key] || []).push(k);
      bdots[k] = L.circleMarker([b[0], b[1]], { renderer: bdRend, radius: 3.5, color: "#fff", weight: 1, fillColor: bdFill(b), fillOpacity: .9 }).bindTooltip(bdTip(b), { direction: "top" }).addTo(map);
    });
    if (S.brand) render();
  }
  function getBoards(url) { return fetch(url).then(function (r) { return r.ok ? r.json() : null; }).catch(function () { return null; }); }
  // the markets on screen (or under the route): their files, once each
  function oohFor(bounds) {
    if (!OOH || map.getZoom() < 9) return;
    OOH.forEach(function (m) {
      if (oohGot[m.m] || !m.n) return;
      var b = L.latLngBounds([m.b[0], m.b[1]], [m.b[2], m.b[3]]); if (!b.intersects(bounds)) return;
      oohGot[m.m] = 1; getBoards("assets/data/ooh/" + m.m + ".json").then(function (d) { if (d) addBoards(d.boards, m.m); });
    });
  }
  var chi = getBoards("assets/data/billboards-chicago.json");   // first, so its faces take the place of the same faces in the open data
  getBoards("assets/data/ooh/index.json").then(function (d) {
    OOH = d ? d.markets : [];
    map.attributionControl.addAttribution('billboards: <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> (ODbL), state DOT permits; traffic: FHWA');
    chi.then(function (c) { if (c) addBoards(c.boards, "chicago-vendors"); oohFor(map.getBounds()); });
  });
  map.on("moveend", function () { oohFor(map.getBounds()); });
  /* the route's estimate, second by second and place by place (assets/reach.js). Nobody enters anything: the events come with
     their place and time, the billboards from the files above. Kept until a new point, a new file or the replay changes it. */
  var RC = {};
  function reach(pts, key) {
    var R = window.AOTCReach, n = pts.length; if (!R || n < 2) return null;
    var rows = evRows(pts), k = [key, n, pts[n - 1][0], BD.length, rows.length].join("|"); if (RC.k === k) return RC.v;
    var la0 = Infinity, la1 = -Infinity, lo0 = Infinity, lo1 = -Infinity;
    pts.forEach(function (p) { la0 = Math.min(la0, p[1]); la1 = Math.max(la1, p[1]); lo0 = Math.min(lo0, p[2]); lo1 = Math.max(lo1, p[2]); });
    RC = { k: k, v: R.run(pts, { boards: BD, pass: PASS_M, evs: R.eventsFor(rows, pts[0][0], pts[n - 1][0], la0, la1, lo0, lo1) }) };
    return RC.v;
  }
  // the event calendar of each market the route passes through, with each event's place and time (assets/events/geo/<market>.json)
  var EVG = {};
  function evRows(pts) {
    var R = window.AOTCReach, rows = [], ms = {}, step = Math.max(1, Math.floor(pts.length / 40));
    if (!R) return rows;
    for (var i = 0; i < pts.length; i += step) { var m = R.market(pts[i][1], pts[i][2]); if (m) ms[m] = 1; }
    Object.keys(ms).forEach(function (m) {
      if (EVG[m] === undefined) { EVG[m] = null; fetch("assets/events/geo/" + m + ".json").then(function (r) { return r.ok ? r.json() : []; }).catch(function () { return []; }).then(function (l) { EVG[m] = l || []; if (S.brand) render(); }); }
      rows = rows.concat(EVG[m] || []);
    });
    return rows;
  }
  /* ───── the numbers: the total with its range, each place the truck worked, and each hour ───── */
  function short(a) { return String(a || "").replace(/\bNorth\b/, "N").replace(/\bSouth\b/, "S").replace(/\bEast\b/, "E").replace(/\bWest\b/, "W").replace(/\bStreet\b/, "St").replace(/\bAvenue\b/, "Ave").replace(/\bBoulevard\b/, "Blvd").replace(/\bDrive\b/, "Dr").replace(/\bRoad\b/, "Rd").replace(/\bParkway\b/, "Pkwy"); }
  var NAMES = null, asking = {};
  function names() { if (!NAMES) { try { NAMES = JSON.parse(localStorage.getItem("aotcPlaces") || "{}"); } catch (e) { NAMES = {}; } } return NAMES; }
  /* a street name for a place on the route: the address on a photo taken there, else OpenStreetMap (one look-up at a time, kept
     on this device, at most the eight places shown) */
  function nameOfPlace(x, look) {
    var ph = allMedia().filter(function (m) { return m.addr && m.lat != null && meters([0, m.lat, m.lng], [0, x.cla, x.clo]) < 250; })[0];
    if (ph) { var bits = ph.addr.split(","); return [short(bits[0].replace(/^\d+[-\d]*\s+/, "")), (bits[1] || "").trim()]; }
    var k = x.cla.toFixed(3) + "," + x.clo.toFixed(3), got = names()[k]; if (got) return got;
    if (look && !asking[k]) {
      asking[k] = 1;
      placeQ = placeQ.then(function () { return new Promise(function (ok) { setTimeout(ok, 1100); }); }).then(function () {
        return fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=16&addressdetails=1&lat=" + x.cla.toFixed(5) + "&lon=" + x.clo.toFixed(5)).then(function (r) { return r.json(); }).then(function (j) {
          var a = j && j.address; if (!a) return; var area = a.neighbourhood || a.quarter || a.suburb || "", city = a.city || a.town || a.village || "";
          names()[k] = [short(a.road || area || city), a.road ? (area || city) : city]; try { localStorage.setItem("aotcPlaces", JSON.stringify(NAMES)); } catch (e) {}
          if (S.brand) render();
        }).catch(function () {});
      });
    }
    return null;
  }
  function evName(n) { return String(n).replace(/^(NHL|NBA|WNBA|MLB|NFL|MLS|NCAA)[^:]{0,24}: /, ""); }   // the teams, without the league in front
  function mins(s) { var m = Math.round(s / 60); return m < 1 ? "under 1 min" : m < 60 ? m + " min" : Math.floor(m / 60) + " hr" + (m % 60 ? " " + m % 60 + " min" : ""); }
  function hourName(h) { return (h % 12 || 12) + (h < 12 ? " am" : " pm"); }
  var heatOn = true, heatKey = "", picked = null;
  function renderNums(run, rc, share, dist) {
    var on = !!(run && rc && rc.secs > 30), tot = on ? rc.total * share : 0, all = allMedia(), ph = all.filter(function (m) { return m.kind !== "video"; }).length;
    $("sImp").textContent = on ? est(tot) : "\u2013"; $("sRange").textContent = on ? "Likely " + est(rc.low * share) + " to " + est(rc.high * share) : run ? "Starts with the first GPS points" : "Starts when the route does";
    $("sMove").textContent = on ? mins(rc.secs - rc.still) + " moving" + (rc.still >= 60 ? ", " + mins(rc.still) + " parked" : "") : "\u00a0";
    $("sMph").textContent = on && rc.secs > rc.still + 60 ? Math.round(dist / 1609.34 / ((rc.secs - rc.still) / 3600)) + " mph while moving" : "\u00a0";
    var faces = on ? Object.keys(rc.hit).length : 0; $("sBoards").textContent = on ? nf(faces) : "\u2013"; $("sBoardsS").textContent = on ? "+" + est(rc.corr * share) + " impressions" : "\u00a0";
    $("sMedia").textContent = all.length || (S.drive && S.drive.files ? 0 : "\u2013"); $("sMediaS").textContent = all.length ? plural(ph, "photo") + ", " + plural(all.length - ph, "video") : "\u00a0";
    // by location
    var pl = on ? rc.places : [], top = pl.slice(0, 8), max = top.length ? top[0].total : 1, rest = pl.slice(8), done = !run || !run.live;
    $("numS").textContent = pl.length ? plural(pl.length, "area") + ", busiest first" : "";
    put("gaPlaces", top.map(function (x, k) {
      var nm = nameOfPlace(x, done || now() - x.to > 120000), t = nm && nm[0] ? nm[0] : "Area " + (k + 1), sub = [nm && nm[1] !== nm[0] ? nm[1] : "", mins(x.secs) + (x.stop >= 300 ? ", parked " + mins(x.stop) : ""), plural(x.faces, "billboard")].filter(Boolean).join(" \u00b7 ");
      return '<li><button type="button"' + (picked === x.cla ? ' class="on"' : "") + ' data-pl="' + k + '"><i>' + (k + 1) + '</i><span class="nm"><b>' + esc(t) + "</b><small>" + esc(sub) + "</small>" + (x.ev && x.evs > 60 ? '<small class="ev">' + ic("star") + "Near " + esc(evName(x.ev.name)) + "</small>" : "") + '</span><span class="v"><b>' + est(x.total * share) + "</b><small>" + Math.round(x.total / rc.total * 100) + '% of total</small></span><u><s style="width:' + Math.max(2, x.total / max * 100).toFixed(1) + '%"></s></u></button></li>';
    }).join("") + (rest.length ? '<li class="rest"><span>' + plural(rest.length, "more area") + "</span><b>" + est(rest.reduce(function (a, x) { return a + x.total; }, 0) * share) + "</b></li>" : "") || '<li class="none">' + (run ? "Each area the truck works through gets its own estimate here." : "Each area gets its own estimate here once the truck is on the road.") + "</li>");
    // by hour
    var hs = on ? rc.hours.filter(function (h) { return h.looks > 0; }) : [], hm = Math.max.apply(null, hs.map(function (h) { return h.looks; }).concat(1)), pk = hs.filter(function (h) { return h.looks === hm; })[0];
    $("gaHours").hidden = hs.length < 2;
    put("gaHours", hs.length < 2 ? "" : "<h3>By hour <small>Busiest " + hourName(pk.h) + ", " + est(pk.looks * share) + '</small></h3><div class="bars" role="img" aria-label="Estimated impressions by hour: ' + hs.map(function (h) { return hourName(h.h) + " " + est(h.looks * share); }).join(", ") + '">' + hs.map(function (h, k) { return '<span class="' + (h === pk ? "pk" : "") + '" data-tip="' + hourName(h.h) + ": " + est(h.looks * share) + '"><i style="height:' + Math.max(2, h.looks / hm * 100).toFixed(1) + '%"></i><small>' + (hs.length < 9 || k % 2 === 0 ? (h.h % 12 || 12) + (h.h < 12 ? "a" : "p") : "") + "</small></span>"; }).join("") + "</div>");
    renderWhy(rc, share, on && rc.secs > 60); heat(on ? rc : null, share);
  }
  // what went into this route's number, in the order it's worked out
  function renderWhy(rc, share, on) {
    $("sWhy").hidden = !on; if (!on) return put("sWhy", "");
    var R = window.AOTCReach, avg = rc.base / rc.secs, x = function (v) { return "\u00d7" + (Math.round(v * 100) / 100).toFixed(2); }, plain = rc.looks - rc.evLooks, evs = Object.keys(rc.near).map(function (k) { return rc.near[k]; }).sort(function (a, b) { return b.looks - a.looks; });
    var r = [["Where the truck was", R.area(avg).charAt(0).toUpperCase() + R.area(avg).slice(1), (Math.round(avg * 10) / 10).toFixed(1) + " views a second"], ["Time of day", rc.hf >= 1.03 ? "Busier than an average daytime hour" : rc.hf <= .9 ? "Quieter hours than daytime" : "Average daytime hours", x(rc.hf)],
      ["Speed and parking", rc.fast > rc.secs * .15 ? mins(rc.fast) + " at expressway speed" : rc.still > rc.secs * .2 ? mins(rc.still) + " parked" : "City speed", x(rc.sf)]];
    if (evs.length) r.push(["Events nearby", evName(evs[0].ev.name) + ", " + mins(evs[0].secs) + (evs.length > 1 ? ", and " + (evs.length - 1) + " more" : ""), est(rc.evLooks * share) + " there"]);
    r.push(["Billboards passed", plural(Object.keys(rc.hit).length, "billboard") + " beside the route", "+" + est(rc.corr * share)], ["Share of voice", share >= .995 ? "Only your brand on the screens" : "Rotating with other brands", Math.round(share * 1000) / 10 + "%"], ["Likely range", rc.spread > .21 ? "Wider: event crowds or late hours" : "Usual for a daytime route", "\u00b1" + Math.round(rc.spread * 100) + "%"]);
    put("sWhy", "<h3>What went into it</h3><dl>" + r.map(function (a) { return "<div><dt>" + a[0] + "<small>" + esc(a[1]) + "</small></dt><dd>" + esc(a[2]) + "</dd></div>"; }).join("") + "</dl>");
  }
  // the same areas on the map: a circle each, sized by its impressions
  function heat(rc, share) {
    var l = rc && heatOn ? rc.places.slice(0, 8) : [], k = l.map(function (x) { return x.cla.toFixed(4) + Math.round(x.total); }).join("|") + share; if (k === heatKey) return; heatKey = k; areas.clearLayers();
    l.forEach(function (x, i) {
      L.circleMarker([x.cla, x.clo], { radius: 12 + 26 * Math.sqrt(x.total / l[0].total), color: "#d9000d", weight: 1, opacity: .55, fillColor: "#d9000d", fillOpacity: .13 }).bindTooltip("<b>" + est(x.total * share) + "</b> impressions<br>" + mins(x.secs) + " here", { direction: "top" }).on("click", function () { pickPlace(i); }).addTo(areas);
      L.marker([x.cla, x.clo], { interactive: false, icon: L.divIcon({ className: "", html: '<div class="rank">' + (i + 1) + "</div>", iconSize: [22, 22], iconAnchor: [11, 11] }) }).addTo(areas);
    });
  }
  function pickPlace(i, fly) {
    var x = RC.v && RC.v.places[i]; if (!x) return; picked = x.cla;
    $("gaPlaces").querySelectorAll("button").forEach(function (b, k) { b.classList.toggle("on", k === i); });
    if (fly) { S.follow = false; goTab("map"); setTimeout(function () { map.invalidateSize(); map.flyTo([x.cla, x.clo], 16, { duration: .8 }); }, 60); }
  }
  $("gaPlaces").addEventListener("click", function (e) { var b = e.target.closest("[data-pl]"); if (b) pickPlace(+b.getAttribute("data-pl"), true); });
  $("gaHeat").addEventListener("click", function () { heatOn = !heatOn; this.setAttribute("aria-pressed", heatOn); heatKey = ""; render(); });
  // which way the truck is pointing: from the last place it was at least 12 m away
  function heading(pts) { var n = pts.length, b = pts[n - 1]; for (var i = n - 2; i >= Math.max(0, n - 60); i--) { var a = pts[i]; if (meters(a, b) >= 12) return Math.atan2((b[2] - a[2]) * Math.cos(b[1] * Math.PI / 180), b[1] - a[1]) * 180 / Math.PI; } return null; }
  // replay: the route runs again in about 20 seconds
  var playing = null;
  function stopPlay() { clearInterval(playing); playing = null; $("gaPlay").innerHTML = ic("play"); $("gaPlay").setAttribute("aria-label", "Play the route"); }
  $("gaPlay").addEventListener("click", function () {
    if (playing) return stopPlay(); var s = $("rrScrub"); if (+s.value >= 1000) s.value = 0; S.follow = false; this.innerHTML = ic("pause"); this.setAttribute("aria-label", "Pause");
    playing = setInterval(function () { s.value = Math.min(1000, +s.value + 5); render(); if (+s.value >= 1000 || $("rrJob").hidden) stopPlay(); }, 100);
  });
  /* the hours of the route and what was filmed in each: the operator and AOTC see which hour still needs a photo or a video */
  function coverage(all) {
    var run = curRun(), el = $("gaCov"), on = run && canAdd(); el.hidden = !on; $("mediaS").textContent = all.length ? "Newest " + ago(now() - all[0].t) : "";
    if (!on) return put("gaCov", "");
    var end = run.end || now(), out = [], n = Math.min(14, Math.ceil(Math.max(1, end - run.start) / 36e5));
    for (var h = 0; h < n; h++) { var a = run.start + h * 36e5, m = all.filter(function (x) { return x.t >= a && x.t < a + 36e5; }), v = m.filter(function (x) { return x.kind === "video"; }).length, p = m.length - v; out.push('<span class="' + (p >= 2 && v ? "ok" : m.length ? "part" : "") + '"><b>' + clock(a).replace(/:00|\s/g, "").toLowerCase() + "</b><small>" + p + " photo" + (p === 1 ? "" : "s") + "<br>" + v + " video" + (v === 1 ? "" : "s") + "</small></span>"); }
    put("gaCov", "<h3>Coverage by hour <small>2 photos and 1 video each hour</small></h3><div>" + out.join("") + "</div>");
  }
  map.on("dragstart", function () { S.follow = false; $("rrFollow").hidden = !curRun() || !curRun().live; });
  $("rrFollow").addEventListener("click", function () { S.follow = true; this.hidden = true; render(); });

  function openJob(slug) {
    S.brand = slug; S.runs = []; S.sel = null; S.since = 0; S.follow = true; S.fitted = false; S.side = "op"; S.pick = [slug]; S.drive = null;
    S.msgs = []; S.seenMsg = {}; S.msgsLoaded = false; S.sayKey = ""; S.unread = 0; S.phones = []; S.emails = []; $("rrOpc").dataset.h = "";
    trail.setLatLngs([]); glow.setLatLngs([]); snaps.clearLayers(); truck.remove(); halo.remove(); stopShow(); show.ids = "";
    $("rrScrub").value = 1000; setSide("op"); $("rrDriveIn").value = "";
    head(S.role === "op" ? "AOTC view" : "Your campaign", "…"); view("job");
    // a hidden tab only checks in when it comes back, unless it is sharing GPS
    poll(); clearInterval(S.timer); S.timer = setInterval(function () { if (!document.hidden || S.gps.run) poll(); }, S.role === "op" ? 3000 : 4000);
    loadDrive(); clearInterval(S.dtimer); S.dtimer = setInterval(function () { if (!document.hidden) loadDrive(); }, 60000);
  }
  function poll() {
    var b = S.brand;
    return api("state", { q: "b=" + encodeURIComponent(b) + "&since=" + S.since }).then(function (st) {
      if (b !== S.brand) return;
      merge(st); render();
      if (st.more) return poll();   // a long route arrives in pages
    }).catch(function (e) {
      if (e.status === 403 && e.data && e.data.error === "closed") {
        clearInterval(S.timer); head("Live campaign tracking", "Campaign view closed"); view("closed");
        clearInterval(S.dtimer); stopShow();
        $("rrClosedP").innerHTML = "Campaign views stay open for 7 days after the route. This one closed on <b>" + longDay(e.data.closed) + "</b>. Your photos are still with us: text <a href=\"sms:+17737081400\">(773) 708-1400</a> and we'll send them over.";
      }
    });
  }
  // are the messages on the screen right now?
  function chatSeen() { var r = $("rrChatP").getBoundingClientRect(); return !document.hidden && r.height > 0 && r.top < innerHeight - 120 && r.bottom > 120; }
  function merge(st) {
    S.skew = st.now - Date.now(); S.name = st.brand.name; S.ticket = st.brand.ticket || ""; S.access = st.access;
    if (S.drive && (st.brand.drive || null) !== S.drive.folder) loadDrive();   // the folder was linked or changed elsewhere
    S.media = st.media || []; S.opcode = st.brand.opcode || null; S.phones = st.phones || []; S.emails = st.emails || []; S.sms = !!st.sms;
    // a new message from the other side: the chime (and a count on the menu)
    var me = sideRole(), fresh = (st.msgs || []).filter(function (m) { return !S.seenMsg[m.id]; });
    (st.msgs || []).forEach(function (m) { S.seenMsg[m.id] = 1; }); S.msgs = st.msgs || [];
    var incoming = fresh.filter(function (m) { return m.who !== me; }).length;
    if (S.msgsLoaded && incoming) { chime(); if (!chatSeen()) S.unread += incoming; }
    S.msgsLoaded = true;
    var old = {}; S.runs.forEach(function (r) { old[r.id] = r; });
    S.runs = st.runs.map(function (r) {
      var pts = (old[r.id] ? old[r.id].points : []).concat(r.points || []);
      pts.sort(function (a, b) { return a[0] - b[0]; }); r.points = pts; return r;
    });
    S.runs.forEach(function (r) { r.points.forEach(function (p) { if (p[0] > S.since) S.since = p[0]; }); });
    // a route that just went live takes the screen; otherwise keep whatever run is being looked at
    var lr = S.runs.filter(function (r) { return r.live; })[0];
    if (lr && !old[lr.id] && S.runs.length > 1) { S.sel = lr.id; S.fitted = false; $("rrScrub").value = 1000; S.follow = true; }
    if (!S.sel || !S.runs.some(function (r) { return r.id === S.sel; })) S.sel = (lr || S.runs[0] || {}).id || null;
  }
  function curRun() { for (var i = 0; i < S.runs.length; i++) if (S.runs[i].id === S.sel) return S.runs[i]; return null; }
  function liveRun() { return S.runs.filter(function (r) { return r.live; })[0] || null; }

  function render() {
    var op = S.role === "op", mirrorOp = op && S.side === "op", run = curRun();
    head(op ? (S.side === "op" ? "AOTC view" : S.side === "dv" ? "Operator view, as the driver sees it" : "Client view, as " + S.name + " sees it") : S.role === "dv" ? "Operator" : "Your campaign", S.name);
    // run tabs
    var tabs = S.runs.length > 1 ? S.runs.map(function (r) { return '<button type="button" data-run="' + r.id + '" class="' + (r.live ? "live" : "") + '" aria-pressed="' + (r.id === S.sel) + '">' + (r.live ? "Live now" : day(r.start) + " · " + clock(r.start)) + "</button>"; }).join("") : "";
    put("rrRuns", tabs);
    // empty state
    $("rrEmpty").hidden = !!(run && run.points.length);
    if (!run) { $("rrEmptyH").textContent = "No route yet"; $("rrEmptyP").textContent = op ? "Press Start route when the truck leaves. The client sees it the moment it does." : "When your truck is on the road it appears here, live, with its numbers, photos and video."; }
    else if (!run.points.length) { $("rrEmptyH").textContent = run.live ? "Waiting for GPS" : "No GPS on this route"; $("rrEmptyP").textContent = run.live ? "The route is live. The truck appears the moment its first position comes in." : ""; }
    var all = run ? AOTCGps.track(run.points) : [], endT = run ? (run.end || now()) : now();   // assets/gps.js: bad fixes out, parked drift held still
    var cutoff = !run || +$("rrScrub").value >= 1000 ? Infinity : (run.start + (Math.min(endT, now()) - run.start) * $("rrScrub").value / 1000);
    var pts = all.filter(function (p) { return p[0] <= cutoff; });
    $("rrReplay").hidden = all.length < 2;
    $("rrScrubT").textContent = cutoff === Infinity ? (run && run.live ? "Live" : "End") : clock(cutoff);
    // map
    var ll = pts.map(function (p) { return [p[1], p[2]]; });
    trail.setLatLngs(ll); glow.setLatLngs(ll);
    if (ll.length) { truck.setLatLng(ll[ll.length - 1]).addTo(map); var hd = heading(pts), pk = truck.getElement(); if (pk && hd != null) pk.querySelector("svg").style.transform = "rotate(" + Math.round(hd) + "deg)"; } else truck.remove();
    // how sure the phone is of this position: a soft ring the size of its margin of error, shown only on the live position
    var tip = pts[pts.length - 1];
    if (tip && tip[3] && run.live && cutoff === Infinity) halo.setLatLng([tip[1], tip[2]]).setRadius(tip[3]).addTo(map); else halo.remove();
    if (ll.length && !S.fitted) { map.invalidateSize(); if (ll.length > 1) map.fitBounds(trail.getBounds(), { padding: [50, 50], maxZoom: 16, animate: false }); else map.setView(ll[0], 15, { animate: false }); S.fitted = true; }
    else if (ll.length && S.follow && run.live && cutoff === Infinity) map.panTo(ll[ll.length - 1], { animate: true });
    // photos from the Drive folder that carry a location (and were taken during this route) go on the map
    var files = allMedia(), inRun = run ? files.filter(function (f) { return f.t >= run.start - 6e5 && f.t <= endT + 36e5; }) : [];
    snaps.clearLayers();
    inRun.forEach(function (m) { if (m.lat != null) L.marker([m.lat, m.lng], { icon: L.divIcon({ className: "", html: '<div class="snap">' + ic(m.kind === "video" ? "play" : "photo") + "</div>", iconSize: [26, 26], iconAnchor: [13, 13] }) }).on("click", function () { lightbox(m); }).addTo(snaps); });
    // status
    var st = $("rrStatus"), last = all[all.length - 1];
    // the client never sees GPS trouble: only AOTC and the operator do (the client's route is simply live, or complete)
    var cli = sideRole() === "client";
    if (!run) { st.className = "ga-status"; st.lastChild.textContent = "No route yet"; }
    else if (run.live) { var a = last ? now() - last[0] : Infinity; st.className = "ga-status " + (cli || a < 90000 ? "live" : "stale"); st.lastChild.textContent = cli ? "Live now" : !last ? "Live · waiting for GPS" : a < 90000 ? "Live now" : "Live · GPS " + ago(a); }
    else { st.className = "ga-status done"; st.lastChild.textContent = "Route complete"; }
    // stats
    var dist = AOTCGps.distance(pts), k;
    $("sTime").textContent = run ? dur((cutoff === Infinity ? endT : cutoff) - run.start) : "0:00";
    $("sDist").textContent = (dist / 1609.34).toFixed(1) + " mi";
    // the brands on a run share its rotation equally; one brand alone is an exclusive run (share 1)
    var share = run && run.share != null ? run.share : 1, rc = run ? reach(pts, run.id) : null;
    $("sSeen").textContent = last ? clock(last[0]) : "\u2013"; $("sSeenS").textContent = last ? (run.live && !cli ? ago(now() - last[0]) : day(last[0])) : "\u00a0";
    $("sSov").textContent = run ? Math.round(share * 1000) / 10 + "%" : "\u2013"; $("sSovS").textContent = run ? (share >= .995 ? "Exclusive route" : "Shared rotation") : "\u00a0";
    renderNums(run, rc, share, dist);
    var hit = rc ? rc.hit : {};
    Object.keys(lit).forEach(function (k) { if (!hit[k] && bdots[k]) { bdots[k].setStyle({ fillColor: bdFill(BD[k]), color: "#fff", weight: 1 }); bdots[k].setRadius(3.5); delete lit[k]; } });
    Object.keys(hit).forEach(function (k) { if (!lit[k] && bdots[k]) { bdots[k].setStyle({ fillColor: "#d9000d", color: "#fff", weight: 1.5 }); bdots[k].setRadius(5); lit[k] = 1; } });
    renderDrive();
    // timeline
    var ev = [], meR = sideRole(), add = function (t, k, txt, sub) { ev.push({ t: t, k: k, txt: txt, sub: sub }); };
    if (run) {
      add(run.start, "pin", "Route started");
      if (!cli) for (k = 1; k < all.length; k++) if (all[k][0] - all[k - 1][0] > 180000) add(all[k - 1][0], "off", "GPS signal lost", "Until " + clock(all[k][0]));
      if (rc) {
        rc.places.forEach(function (x) { if (x.stop >= 600) { var nm = nameOfPlace(x); add(x.from, "stop", "Stopped" + (nm && nm[0] ? " at " + nm[0] : ""), mins(x.stop)); } });
        Object.keys(rc.near).forEach(function (id) { var n = rc.near[id]; if (n.secs >= 120) add(n.from, "star", "Near " + evName(n.ev.name), mins(n.secs) + (n.ev.venue ? " by " + n.ev.venue : "")); });
      }
      inRun.forEach(function (m) { add(m.t, m.kind === "video" ? "play" : "photo", m.kind === "video" ? "Video added" : "Photo added", m.addr || ""); });
      if (!run.live && run.end) add(run.end, "check", run.auto && !cli ? "Route closed after 3 hours without GPS" : "Route complete", rc && cutoff === Infinity ? est(rc.total * share) + " estimated impressions" : "");
    }
    // the messages, in the timeline too (around this route, or all of them before the first route)
    (S.msgs || []).forEach(function (m) {
      if (run && (m.t < run.start - 36e5 || m.t > endT + 36e5)) return;
      add(m.t, "chat", m.who === "client" ? (meR === "client" ? "You wrote" : S.name + " wrote") : m.who === "operator" ? (meR === "operator" ? "You answered" : "The operator answered") : "AOTC wrote", m.body.length > 90 ? m.body.slice(0, 87) + "…" : m.body);
    });
    ev.sort(function (a, b) { return b.t - a.t; }); $("timeS").textContent = run ? day(run.start) : "";
    put("rrTl", ev.length ? ev.slice(0, 60).map(function (e) { return '<li class="k-' + e.k + '"><i>' + ic(e.k) + "</i><span><b>" + esc(e.txt) + "</b>" + (e.sub ? "<small>" + esc(e.sub) + "</small>" : "") + "</span><time>" + clock(e.t) + "</time></li>"; }).join("") : '<li class="none">Nothing yet. Starts, stops, events, photos and messages show here in order.</li>');
    // note
    var acc = S.access || {};
    $("rrNote").innerHTML = mirrorOp
      ? (acc.state === "closed" ? "Their view closed on <b>" + longDay(acc.closes) + "</b>; the campaign stays here for good." : acc.state === "open" ? "Their view stays open until <b>" + longDay(acc.closes) + "</b>." : "The client sees each route live, then for 7 days after it ends.")
      : (run && !run.live && run.expires ? "Private to your brand. Open until <b>" + longDay(run.expires) + "</b>, 7 days after the route." : "Private to your brand. It shows the truck only while it runs your route, and stays open for 7 days after.");
    $("rrJob").classList.toggle("preview", op && S.side === "cl");
    renderChat();
    dock();
  }
  function brandName(slug) { var r = curRun(), b = r && (r.brands || []).filter(function (x) { return x.slug === slug; })[0]; return b ? b.name : slug === S.brand ? S.name : slug; }

  $("rrRuns").addEventListener("click", function (e) { var b = e.target.closest("[data-run]"); if (!b) return; S.sel = b.getAttribute("data-run"); S.fitted = false; $("rrScrub").value = 1000; render(); });
  $("rrScrub").addEventListener("input", function () { S.follow = false; render(); });
  $("rrNow").addEventListener("click", function () { $("rrScrub").value = 1000; S.follow = true; render(); });
  /* ───── photos: the job's Google Drive folder, rotating ───── */
  var show = { i: 0, ids: "", timer: null, hover: false, playing: false };
  function loadDrive() {
    var b = S.brand;
    return api("drive", { q: "b=" + encodeURIComponent(b) }).then(function (d) { if (b !== S.brand) return; S.drive = d; render(); }).catch(function () {});
  }
  function stopShow() { clearInterval(show.timer); show.timer = null; }
  function slides() { return document.querySelectorAll("#rrShow .slide"); }
  function go(i) {
    var s = slides(), n = s.length; if (!n) return;
    show.i = ((i % n) + n) % n;
    [show.i, (show.i + 1) % n].forEach(function (k) {   // load as they come up: the picture, and a blurred copy that fills the box behind it
      var img = s[k].querySelector("img"); if (img && !img.src) { img.src = img.getAttribute("data-src"); s[k].querySelector(".bg").style.backgroundImage = "url(\"" + img.src + "\")"; }
    });
    s.forEach(function (el, k) { if (k !== show.i && el.classList.contains("playing")) stopVideo(el); });
    s.forEach(function (el, k) { el.classList.toggle("on", k === show.i); });
    var c = $("rrShow").querySelector(".count"); if (c) c.textContent = (show.i + 1) + " / " + n;
    $("gaThumbs").querySelectorAll("button").forEach(function (b, k) { b.setAttribute("aria-current", k === show.i); });
  }
  /* every photo and video for this campaign: the ones the operator added on this page (S.media: Drive files with when,
     where and the address) and anything in the job's linked Drive folder, newest first */
  function allMedia() {
    var m = (S.media || []).map(function (x) {
      return { id: "m" + x.id, mid: x.id, kind: x.kind, t: x.t, lat: x.lat, lng: x.lng, addr: x.addr || "", file: x.file,
        src: "https://drive.google.com/thumbnail?id=" + encodeURIComponent(x.file) + "&sz=w1200", full: "https://drive.google.com/thumbnail?id=" + encodeURIComponent(x.file) + "&sz=w2400",
        play: x.kind === "video" ? "https://drive.google.com/file/d/" + encodeURIComponent(x.file) + "/preview" : null, dl: "https://drive.google.com/uc?export=download&id=" + encodeURIComponent(x.file) };
    });
    var d = ((S.drive && S.drive.files) || []).filter(function (f) { return !m.some(function (x) { return x.file === f.id; }); });
    return m.concat(d).sort(function (a, b) { return b.t - a.t; });
  }
  /* AOTC side: the two codes for this campaign, each with Copy, "Email it" and "Text it" (AOTC types the address or number),
     and the addresses that get this campaign's emails (tap × to stop emailing one) */
  function renderOpc() {
    var el = $("rrOpc"); el.hidden = !asOp(); body.classList.toggle("codes", asOp()); if (!asOp()) return;
    var em = S.emails || [], list = function (role) { return em.filter(function (p) { return p.role === role; }).map(function (p) { return "<span>" + esc(p.email) + ' <button type="button" data-unem="' + esc(p.email) + '" data-role="' + role + '" aria-label="Stop emailing ' + esc(p.email) + '">&times;</button></span>'; }).join(""); };
    var line = function (t, w, code, a) { return '<div class="code"><span><b>' + t + "</b><small>" + w + "</small></span>" + (code ? "<code>" + esc(code) + "</code>" : "") + '<span class="ac">' + a.map(function (x) { return '<button class="bt sm" type="button" data-opc="' + x[0] + '">' + x[1] + "</button>"; }).join("") + "</span></div>"; };
    var html = "<header><h2>Access codes</h2><small>Only AOTC sees this</small></header>" + line("Client ticket", "For " + esc(S.name), S.ticket, [["copyt", "Copy"], ["emailc", "Email"], ["textc", "Text"]]) +
      (list("client") ? '<div class="who"><small>Updates go to</small>' + list("client") + "</div>" : "") +
      line("Operator code", S.opcode ? "For the driver" : "Not made yet", S.opcode, S.opcode ? [["copy", "Copy"], ["emailo", "Email"], ["texto", "Text"], ["new", "New code"]] : [["new", "Make a code"]]) +
      (list("operator") ? '<div class="who"><small>Client messages go to</small>' + list("operator") + "</div>" : "") +
      '<details class="ga-how"><summary>Who gets emailed</summary><p>The client and the driver on this campaign&rsquo;s VendorNet booking are emailed automatically from info@. The client hears when the route starts and ends, when photos or video are added, and when a message is answered. The driver hears when the client writes. Every email has a link that signs them in.</p><p><b>Email</b> sends the welcome with the code now and adds that address to these updates. <b>Text</b> opens Messages on your phone with the text ready.</p></details>';
    if (el.dataset.h !== html) { el.dataset.h = html; el.innerHTML = html; }
  }
  function copyText(v, what) { (navigator.clipboard ? navigator.clipboard.writeText(v) : Promise.reject()).then(function () { toast("Copied " + what + ": " + v); }, function () { ask({ h: "Copy the " + what, field: what.charAt(0).toUpperCase() + what.slice(1), value: v, read: true, ok: "Done", no: "Close" }); }); }
  $("rrOpc").addEventListener("click", function (e) {
    var u = e.target.closest("[data-unem]");
    if (u) { var ue = u.getAttribute("data-unem"), ur = u.getAttribute("data-role"); ask({ h: "Stop emailing " + ue + "?", p: "They won't get any more emails about this campaign.", ok: "Stop emails", danger: true }).then(function (y) { if (y) api("unemail", { body: { brand: S.brand, email: ue, role: ur } }).then(function () { toast("That address won't get emails about this campaign."); return poll(); }); }); return; }
    var b = e.target.closest("[data-opc]"); if (!b) return;
    var k = b.getAttribute("data-opc");
    if (k === "copy") return copyText(S.opcode, "operator code");
    if (k === "copyt") return copyText(S.ticket, "client ticket");
    if (k === "emailc") return emailCode(S.brand, "client");
    if (k === "emailo") return emailCode(S.brand, "operator");
    if (k === "textc") return textCode(S.brand, "client");
    if (k === "texto") return textCode(S.brand, "operator");
    // a new code: the operator's business and a number ("MidwestLED-4821"), easy to remember and type
    var guess = S.opcode && S.opcode.indexOf("-") > 0 && !/^OP-/i.test(S.opcode) ? S.opcode.split("-")[0] : "";
    ask({ h: S.opcode ? "New operator code" : "Make an operator code", p: "The code is the operator's business name and a number, like MidwestLED-4821." + (S.opcode ? " The old code stops working." : ""), field: "Operator's business name", value: guess, empty: true, ok: "Make code" }).then(function (nm) {
      if (nm == null) return;
      api("opcode", { body: { brand: S.brand, name: nm } }).then(function (j) { S.opcode = j.code; renderOpc(); toast("Operator code: " + j.code); }).catch(function () { toast("Couldn't make a code. Try again."); });
    });
  });
  function renderDrive() {
    var op = S.role === "op", mirrorOp = op && S.side === "op", d = S.drive || {}, p = $("rrDriveP"), add = canAdd();
    $("rrDrive").hidden = !mirrorOp; renderOpc();
    if (mirrorOp && document.activeElement !== $("rrDriveIn") && d.folder && !$("rrDriveIn").value) $("rrDriveIn").value = d.folder === "demo" ? "demo" : "https://drive.google.com/drive/folders/" + d.folder;
    if (mirrorOp) { p.className = d.problem ? "bad" : ""; p.innerHTML = d.problem ? esc(d.problem) : "Photos in this folder show here too. In Drive: Share, General access, <b>Anyone with the link</b>."; }
    coverage(allMedia()); var ph = function (h, t) { stopShow(); $("gaThumbs").hidden = true; show.ids = ""; put("rrShow", '<div class="ph">' + ic("photo") + "<b>" + h + "</b><span>" + t + "</span></div>"); };
    var all = allMedia();
    if (!all.length && d.folder && d.files === null) {   // no Google key on the Worker: Drive's own folder view, which can't show times
      stopShow(); show.ids = "";
      return put("rrShow", '<iframe class="folder" src="https://drive.google.com/embeddedfolderview?id=' + encodeURIComponent(d.folder) + '#grid" title="Photos from the route" loading="lazy"></iframe>' +
        (mirrorOp ? '<p class="note">Showing Drive&rsquo;s folder view. Add the <b>GOOGLE_API_KEY</b> secret to the Cloudflare Worker and this becomes a full-size slideshow with the time of every photo and video.</p>' : ""));
    }
    if (!all.length) return ph("No photos yet", add ? "Press <b>Add photos or video</b>. The time and place fill in by themselves, and the client sees them here." : "Photos and video from your route appear here as they come in, with the time and place, ready to download.");
    var list = all.slice(0, 60), ids = list.map(function (f) { return f.id; }).join(",");
    if (ids !== show.ids) {
      show.ids = ids; S.slides = list;
      put("rrShow", '<div class="stage">' + list.map(function (f, k) {
        return '<figure class="slide" data-k="' + k + '"><span class="bg" aria-hidden="true"></span><img data-src="' + esc(f.src) + '" alt="' + (f.kind === "video" ? "Video" : "Photo") + ' from the route, ' + esc(day(f.t)) + '">' +
          (f.kind === "video" ? '<span class="play">Video</span><button type="button" class="pb" data-play aria-label="Play this video"></button>' : "") + "<figcaption>" + esc(day(f.t) + " · " + clock(f.t)) + (f.addr ? "<small>" + esc(f.addr) + "</small>" : "") + "</figcaption></figure>";
      }).join("") + (list.length > 1 ? '<button type="button" class="nv prev" data-step="-1" aria-label="Previous photo">&lsaquo;</button><button type="button" class="nv next" data-step="1" aria-label="Next photo">&rsaquo;</button><span class="count"></span>' : "") + "</div>");
      put("gaThumbs", list.length > 1 ? list.map(function (f, k) { return '<button type="button" data-th="' + k + '" aria-label="' + (f.kind === "video" ? "Video" : "Photo") + ", " + esc(clock(f.t)) + '"><img loading="lazy" alt="" src="' + esc(String(f.src).replace("sz=w1200", "sz=w240")) + '">' + (f.kind === "video" ? ic("play") : "") + "</button>"; }).join("") : ""); $("gaThumbs").hidden = list.length < 2;
      go(0);
    }
    if (!show.timer && list.length > 1) show.timer = setInterval(function () { if (!show.hover && !show.playing && !document.hidden) go(show.i + 1); }, 5000);
  }
  $("gaThumbs").addEventListener("click", function (e) { var b = e.target.closest("[data-th]"); if (b) { go(+b.getAttribute("data-th")); stopShow(); } });
  // a video plays right in the box (Drive's player); the slideshow waits until it's closed or skipped
  function playVideo(sl) {
    var m = (S.slides || [])[Number(sl.getAttribute("data-k"))]; if (!m || !m.play) return;
    var fr = document.createElement("iframe"); fr.src = m.play; fr.allow = "autoplay; fullscreen"; fr.allowFullscreen = true; fr.title = "Video from the route";
    sl.appendChild(fr); sl.classList.add("playing"); show.playing = true;
  }
  function stopVideo(sl) { var fr = sl.querySelector("iframe"); if (fr) fr.remove(); sl.classList.remove("playing"); show.playing = false; }
  $("rrShow").addEventListener("click", function (e) {
    var st = e.target.closest("[data-step]"); if (st) { go(show.i + Number(st.getAttribute("data-step"))); return; }
    var pl = e.target.closest("[data-play]"); if (pl) { playVideo(pl.closest(".slide")); return; }
    if (e.target.closest(".slide.playing")) return;
    var sl = e.target.closest(".slide"); if (!sl || !S.slides) return;
    lightbox(S.slides[Number(sl.getAttribute("data-k"))]);
  });
  $("rrShow").addEventListener("mouseenter", function () { show.hover = true; });
  $("rrShow").addEventListener("mouseleave", function () { show.hover = false; });
  $("rrDrive").addEventListener("submit", function (e) {
    e.preventDefault(); var link = $("rrDriveIn").value.trim();
    api("setdrive", { body: { brand: S.brand, link: link } }).then(function () { toast(link ? "Photos folder linked." : "Photos folder removed."); show.ids = ""; return loadDrive(); })
      .catch(function (e) { toast(e && e.status === 409 ? "That folder is already linked to " + ((e.data && e.data.by) || "another client") + ". Each client needs their own folder, so no one sees another brand's photos." : "That doesn't look like a Google Drive folder link."); });
  });
  function lightbox(m) {
    if (!m) return;
    $("rrLbIn").innerHTML = m.play ? '<iframe src="' + esc(m.play) + '" allow="autoplay; fullscreen" allowfullscreen title="Video from the route"></iframe>' : '<img src="' + esc(m.full || m.src) + '" alt="Photo from the route">';
    $("rrLbP").innerHTML = esc((m.kind === "video" ? "Video" : "Photo") + " · " + day(m.t) + " · " + clock(m.t) + (m.addr ? " · " + m.addr : "")) +
      (m.dl ? '<a href="' + esc(m.dl) + '" target="_blank" rel="noopener">Download</a>' : "") +
      (m.mid && canAdd() ? ' <a href="#" data-mdel="' + esc(m.mid) + '">Remove</a>' : "");
    $("rrLb").hidden = false;
  }
  function closeLb() { $("rrLb").hidden = true; $("rrLbIn").innerHTML = ""; }
  $("rrLbX").addEventListener("click", closeLb); $("rrLb").addEventListener("click", function (e) {
    var del = e.target.closest("[data-mdel]");
    if (del) { e.preventDefault(); var mid = del.getAttribute("data-mdel"); ask({ h: "Remove this from the campaign?", p: "The client won't see it any more.", ok: "Remove", danger: true }).then(function (y) { if (y) api("mdel", { body: { id: mid } }).then(function () { closeLb(); toast("Removed."); return poll(); }); }); return; }
    if (e.target === this) closeLb(); });
  document.addEventListener("keydown", function (e) { if (e.key === "Escape") { closeLb(); } });

  /* ───── the mirror: AOTC side / client side ───── */
  function setSide(s) { S.side = s; document.querySelectorAll("#rrMirror button").forEach(function (b) { b.setAttribute("aria-pressed", b.getAttribute("data-side") === s); }); }
  $("rrMirror").addEventListener("click", function (e) { var b = e.target.closest("[data-side]"); if (!b) return; setSide(b.getAttribute("data-side")); show.ids = ""; render(); dock(); });

  /* ───── AOTC dock: share GPS, add photos and video ───── */
  var IC_GO = ic("pin"), IC_END = ic("stop");
  function btnHtml(ic, t, s) { return ic + '<span class="tx"><b>' + t + "</b><small>" + s + "</small></span>"; }
  $("rrEnd").addEventListener("click", function () {
    var lr = liveRun(); if (!lr) return;
    var lp = lr.points.length ? lr.points[lr.points.length - 1][0] : null;
    ask({ h: "End this route?", p: [lp ? "It ends for every brand on it, at the truck's last GPS position: " + clock(lp) + ", " + ago(now() - lp) + ". The time and the numbers stop where the truck did." : "There's no GPS yet, so it ends now, for every brand on it.", "Client views stay open for 7 days."], ok: "End route", danger: true }).then(function (y) {
      if (!y) return;
      api("end", { body: { run: lr.id, at: lp || undefined } }).then(function (j) { if (S.gps.run === lr.id) stopGPS(); toast("Route ended" + (lp ? " at " + clock(j.at || lp) : "") + "."); return poll(); })
        .catch(function () { toast("Couldn't end the route. Check the connection and try again."); });
    });
  });
  // messages: send, tap an answer, or "Other" to type one
  $("rrSayBox").addEventListener("submit", function (e) { e.preventDefault(); var f = e.target.closest("[data-say]"); if (!f) return; var v = f.elements.m.value.trim(); if (v) sendMsg(v, f); });
  $("rrSayBox").addEventListener("click", function (e) {
    var r = e.target.closest("[data-reply]"); if (r) { sendMsg(r.getAttribute("data-reply")); return; }
    if (e.target.closest("[data-other]")) { var f = $("rrSayBox").querySelector("[data-say]"); if (f) { f.hidden = false; f.elements.m.focus(); } }
  });
  function dock() {
    var show = canAdd() && !$("rrJob").hidden;
    $("rrDock").hidden = !show;
    document.documentElement.style.setProperty("--dock", show ? $("rrDock").offsetHeight + "px" : "0px");
    if (!show) return;
    $("rrChipsL").parentNode.hidden = asDv(); if (asDv()) $("rrPick").hidden = true;   // an operator drives their own campaign only
    var lr = liveRun(), sharingHere = S.gps.run && lr && S.gps.run === lr.id;
    // chips: before going live, who this run is for; while live, who is on it
    var chips;
    if (lr) chips = (lr.brands || []).filter(function (b) { return b.on; }).map(function (b) { return '<button type="button" class="chip on" data-unlink="' + esc(b.slug) + '" title="Stop sharing with ' + esc(b.name) + '">' + esc(b.name) + ' <span class="x">&times;</span></button>'; });
    else chips = S.pick.map(function (s) { return '<button type="button" class="chip" aria-pressed="true" data-unpick="' + esc(s) + '">' + esc(s === S.brand ? S.name : nameOf(s)) + (s === S.brand ? "" : ' <span class="x">&times;</span>') + "</button>"; });
    chips.push('<button type="button" class="chip add" data-add>Add a brand</button>');
    $("rrChipsL").textContent = lr ? "On this route" : "This route";
    put("rrChips", chips.join(""));
    var go = $("rrGo"), gh;
    if (!lr) { gh = btnHtml(IC_GO, "Start route", "Shares this phone's GPS"); go.className = "bt big pri"; }
    else if (sharingHere) { gh = btnHtml(IC_END, "End route", "Stops sharing GPS"); go.className = "bt big red"; }
    else { gh = btnHtml(IC_GO, "Share my GPS", "Live on another phone. Take over here"); go.className = "bt big pri"; }
    if (go.dataset.h !== gh) { go.dataset.h = gh; go.innerHTML = gh; }
    // AOTC only: end the live route from here (the driver forgot, or turned the phone off), at the last GPS position
    var endB = $("rrEnd"), showEnd = asOp() && !!lr && !sharingHere; endB.hidden = !showEnd;
    if (showEnd) { var lp = lr.points.length ? lr.points[lr.points.length - 1][0] : null; $("rrEndS").textContent = lp ? "At the last GPS position, " + clock(lp) : "No GPS yet: ends now"; }
    $("rrSimL").hidden = !LOCAL;
    $("rrKeep").hidden = !S.gps.run;
    paintGps(); due();
    document.documentElement.style.setProperty("--dock", $("rrDock").offsetHeight + "px");
  }
  $("rrChips").addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return;
    if (t.hasAttribute("data-unpick")) { var s = t.getAttribute("data-unpick"); if (s !== S.brand) S.pick = S.pick.filter(function (x) { return x !== s; }); dock(); return; }
    if (t.hasAttribute("data-unlink")) {
      var u = t.getAttribute("data-unlink"), lr = liveRun();
      ask({ h: "Stop sharing with " + brandName(u) + "?", p: "Their live view ends now. The route keeps going for the others.", ok: "Stop sharing", danger: true }).then(function (y) {
        if (y) api("unlink", { body: { run: lr.id, brand: u } }).then(function () { if (S.gps.run === lr.id) S.gps.brands = S.gps.brands.filter(function (x) { return x !== u; }); return poll(); });
      });
      return;
    }
    if (t.hasAttribute("data-add")) togglePick();
  });
  function togglePick() {
    var p = $("rrPick"); if (!p.hidden) { p.hidden = true; dock(); return; }
    (S.dash ? Promise.resolve() : loadDash()).then(function () {
      var lr = liveRun(), taken = lr ? (lr.brands || []).filter(function (b) { return b.on; }).map(function (b) { return b.slug; }) : S.pick;
      var opts = (S.dash ? S.dash.brands : []).filter(function (b) { return taken.indexOf(b.slug) < 0; });
      p.innerHTML = "<p>Shared rotation: who else is on the screens on this route?</p>" + (opts.length ? opts.map(function (b) { return '<button type="button" class="chip" data-addb="' + esc(b.slug) + '">' + esc(b.name) + "</button>"; }).join("") : '<span class="none">No other campaigns yet. Add one from All campaigns.</span>');
      p.hidden = false; dock();
    });
  }
  $("rrPick").addEventListener("click", function (e) {
    var t = e.target.closest("[data-addb]"); if (!t) return;
    var s = t.getAttribute("data-addb"), lr = liveRun(); $("rrPick").hidden = true;
    if (lr) api("link", { body: { run: lr.id, brand: s } }).then(function () { if (S.gps.run === lr.id && S.gps.brands.indexOf(s) < 0) S.gps.brands.push(s); toast(nameOf(s) + " is on this route. Their client view is live now."); return poll(); });
    else { if (S.pick.indexOf(s) < 0) S.pick.push(s); dock(); }
  });

  $("rrGo").addEventListener("click", function () {
    var lr = liveRun();
    if (lr && S.gps.run === lr.id) {   // end the route
      ask({ h: "End the route?", p: "Every brand on it stops being live now. Their views stay open for 7 days.", ok: "End route", danger: true }).then(function (y) {
        if (!y) return;
        flush(true).then(function () { return api("end", { body: { run: lr.id } }); }).then(function (j) {
          stopGPS(); toast("Route ended.");
          if (j && j.text) doneSheet(j.text);   // the operator: text the client that it's complete (only when AOTC texted the client a number)
          return poll();
        }).catch(function () { toast("Couldn't end the route. Check the connection and try again."); });
      });
      return;
    }
    var brands = asDv() ? [S.brand] : lr ? (lr.brands || []).filter(function (b) { return b.on; }).map(function (b) { return b.slug; }) : S.pick.slice();
    if (brands.indexOf(S.brand) < 0) brands.unshift(S.brand);
    api("start", { body: { brands: brands } }).then(function (j) {
      stopGPS(true); S.gps.run = j.run; S.gps.brands = brands; startGPS(); return poll();
    }).catch(function () { toast("Couldn't start the route. Check the connection and try again."); });
  });

  // GPS: the phone's own location, sent in small batches; the client side reads the same points back
  function startGPS() {
    S.gps.err = ""; S.gps.queue = []; S.gps.last = null;
    if ($("rrSim").checked && LOCAL) startSim();
    else if (navigator.geolocation) S.gps.watch = navigator.geolocation.watchPosition(onFix, function (e) {
      S.gps.err = e.code === 1 ? "Location is blocked. Allow location for this site (Settings → Safari → Location)." : "Looking for GPS…"; paintGps();
    }, { enableHighAccuracy: true, maximumAge: 0, timeout: 30000 });
    else S.gps.err = "This browser can't share location.";
    S.gps.flush = setInterval(flush, 4000);
    wake(); dock();
  }
  function onFix(pos) {
    var c = pos.coords, f = [AOTCGps.fixTime(pos) + S.skew, c.latitude, c.longitude, Math.round(c.accuracy || 0)], q = S.gps.queue, prev = q[q.length - 1] || S.gps.lastSent;
    S.gps.last = f; S.gps.err = "";
    if (!prev || f[0] - prev[0] >= 3000 || meters(prev, f) > 12) q.push(f);
    paintGps();
  }
  function flush(force) {
    var q = S.gps.queue;
    if (!S.gps.run || !q.length || (S.gps.sending && !force)) return Promise.resolve();
    var batch = q.slice(0, 300); S.gps.sending = true;
    return api("points", { body: { run: S.gps.run, pts: batch } }).then(function () {
      q.splice(0, batch.length); S.gps.lastSent = batch[batch.length - 1]; S.gps.sentAt = Date.now();
    }).catch(function (e) { if (e.status === 409) { stopGPS(); toast("This route was ended."); } })
      .then(function () { S.gps.sending = false; paintGps(); });
  }
  function stopGPS(quiet) {
    if (S.gps.watch != null && navigator.geolocation) navigator.geolocation.clearWatch(S.gps.watch);
    clearInterval(S.gps.flush); clearInterval(S.gps.sim);
    if (S.gps.wake) { try { S.gps.wake.release(); } catch (e) {} }
    S.gps.watch = null; S.gps.flush = null; S.gps.sim = null; S.gps.wake = null; S.gps.run = null; S.gps.brands = []; S.gps.queue = [];
    if (!quiet) dock();
  }
  function paintGps() {
    var el = $("rrGps"), g = S.gps;
    if (!g.run) { el.textContent = liveRun() ? "This route is live from another device. Tap Share my GPS to take over." : "GPS off. Nothing is shared until you start the route."; return; }
    if (g.err) { el.textContent = g.err; return; }
    if (!g.last) { el.textContent = "Waiting for the first GPS fix…"; return; }
    el.textContent = "GPS ±" + g.last[3] + " m" + (g.sentAt ? " · sent " + ago(Date.now() - g.sentAt) : "") + (g.queue.length > 1 ? " · " + g.queue.length + " waiting" : "");
  }
  function wake() {
    if (!("wakeLock" in navigator) || !S.gps.run) return;
    navigator.wakeLock.request("screen").then(function (l) { S.gps.wake = l; }).catch(function () {});
  }
  document.addEventListener("visibilitychange", function () {
    if (!S.gps.run) return;
    if (document.hidden) S.gps.hiddenAt = Date.now();
    else { wake(); var gap = S.gps.hiddenAt ? Date.now() - S.gps.hiddenAt : 0; if (gap > 20000) toast("GPS paused for " + dur(gap).replace(/^0:/, "") + " min while this screen was hidden."); S.gps.hiddenAt = 0; }
  });
  /* the coverage the Partner Service Terms require, every hour of the route: 2 photos and 1 video, each from a different
     spot (150 m or more apart). Counted per hour from the start of the route; the button turns red in the last 15 minutes
     of an hour that isn't covered yet. */
  function spots(list) { var kept = []; list.forEach(function (x) { if (x.lat == null || !kept.some(function (k) { return k.lat != null && meters([0, k.lat, k.lng], [0, x.lat, x.lng]) < 150; })) kept.push(x); }); return kept.length; }
  function due() {
    var lr = liveRun(), el = $("rrDue"), b = $("rrSnap");
    if (!lr || S.gps.run !== lr.id) { el.textContent = "Time and place fill in by themselves"; b.classList.remove("due"); return; }
    var t = now(), h0 = lr.start + Math.floor(Math.max(0, t - lr.start) / 36e5) * 36e5, left = h0 + 36e5 - t;
    var m = allMedia().filter(function (x) { return x.t >= h0 && x.t <= t + 6e4; });
    var ph = spots(m.filter(function (x) { return x.kind !== "video"; })), vd = spots(m.filter(function (x) { return x.kind === "video"; })), need = ph < 2 || vd < 1;
    el.textContent = "This hour: " + Math.min(ph, 2) + "/2 photos · " + Math.min(vd, 1) + "/1 video" + (need ? " · " + Math.max(1, Math.ceil(left / 6e4)) + " min left" : " · covered");
    if (need && left < 15 * 6e4) { b.classList.add("due"); if (Date.now() - S.gps.buzzed > 6e5 && navigator.vibrate) { navigator.vibrate([200, 100, 200]); S.gps.buzzed = Date.now(); } }
    else b.classList.remove("due");
  }
  // local preview only: drive a loop through downtown Chicago so both sides can be watched without a truck
  var LOOP = [[41.90087, -87.62462], [41.89260, -87.62417], [41.88460, -87.62468], [41.88452, -87.63108], [41.88934, -87.63128], [41.89659, -87.63155], [41.89686, -87.62436], [41.90087, -87.62462]];
  function startSim() {
    var m = 0, segs = [], len = 0, i;
    for (i = 1; i < LOOP.length; i++) { var d = meters([0, LOOP[i - 1][0], LOOP[i - 1][1]], [0, LOOP[i][0], LOOP[i][1]]); segs.push([LOOP[i - 1], LOOP[i], len, d]); len += d; }
    function along(x) { x = x % len; for (var k = 0; k < segs.length; k++) { var s = segs[k]; if (x <= s[2] + s[3]) { var f = (x - s[2]) / s[3]; return [s[0][0] + (s[1][0] - s[0][0]) * f, s[0][1] + (s[1][1] - s[0][1]) * f]; } } return LOOP[0]; }
    function tick() { var p = along(m); onFix({ coords: { latitude: p[0] + (Math.random() - .5) * 4e-5, longitude: p[1] + (Math.random() - .5) * 4e-5, accuracy: 4 + Math.random() * 6 } }); m += 22; }
    tick(); S.gps.sim = setInterval(tick, 2000);
  }

  /* ───── photos and video from the street, added right here ─────
     Pick or shoot them; each gets its date and time (from the photo itself, else the file) and its place (the photo's own
     GPS, else this phone's location) with the street address, all filled in and editable. Send uploads each to the
     campaign's Drive folder (through the AOTC Apps Script, with a pass from the route Worker) and pins it to the route:
     the client sees it at once, with the time and address, and can download it. Nothing here is an archive. */
  var UP = [];
  $("rrSnap").addEventListener("click", function () { if (!canAdd()) return; S.gps.photoTap = now(); due(); $("rrFile").value = ""; $("rrFile").click(); });
  $("rrFile").addEventListener("change", function () {
    var fs = Array.prototype.slice.call(this.files || []).filter(function (f) { return /^(image|video)\//.test(f.type); }).slice(0, 12); if (!fs.length) return;
    UP.forEach(function (u) { if (u.url) URL.revokeObjectURL(u.url); });
    UP = fs.map(function (f, i) { return { f: f, i: i, url: URL.createObjectURL(f), t: f.lastModified || Date.now(), lat: null, lng: null, addr: "", st: "" }; });
    // privacy on a shared truck: each client sees only their own ad, never the other brands in the rotation
    $("rrUpPriv").innerHTML = "Only photos and video of <b>" + esc(S.name) + "</b>&rsquo;s ad on the screens. " + esc(S.name) + " sees everything sent here; the other brands on the truck stay private.";
    paintUp(); $("rrUp").hidden = false;
    var here = S.gps.last ? Promise.resolve([S.gps.last[1], S.gps.last[2]]) : new Promise(function (ok) { if (!navigator.geolocation) return ok(null); navigator.geolocation.getCurrentPosition(function (p) { ok([p.coords.latitude, p.coords.longitude]); }, function () { ok(null); }, { enableHighAccuracy: true, timeout: 8000, maximumAge: 60000 }); });
    UP.reduce(function (chain, u) {
      return chain.then(function () { return exif(u.f); }).then(function (x) {
        if (x && x.t) u.t = x.t; if (x && x.lat != null) { u.lat = x.lat; u.lng = x.lng; }
        return u.lat != null ? null : here.then(function (h) { if (h) { u.lat = h[0]; u.lng = h[1]; } });
      }).then(function () { paintUp(); return u.lat != null ? place(u.lat, u.lng).then(function (a) { if (a && !u.addrTyped) { u.addr = a; paintUp(); } }) : null; });
    }, Promise.resolve());
  });
  function pad2(n) { return ("0" + n).slice(-2); }
  function localInput(ms) { var d = new Date(ms); return d.getFullYear() + "-" + pad2(d.getMonth() + 1) + "-" + pad2(d.getDate()) + "T" + pad2(d.getHours()) + ":" + pad2(d.getMinutes()); }
  function paintUp() {
    $("rrUpList").innerHTML = UP.map(function (u) {
      var v = /^video\//.test(u.f.type);
      return '<div class="up" data-u="' + u.i + '">' + (v ? '<video src="' + u.url + '" muted playsinline></video>' : '<img src="' + u.url + '" alt="">') + "<div>" +
        '<div class="two"><div><label for="ut' + u.i + '">Date and time</label><input class="in" type="datetime-local" id="ut' + u.i + '" data-k="t" value="' + localInput(u.t) + '"></div>' +
        '<div><label for="ul' + u.i + '">Place (lat, lng)</label><input class="in" id="ul' + u.i + '" data-k="ll" inputmode="decimal" value="' + (u.lat != null ? u.lat.toFixed(5) + ", " + u.lng.toFixed(5) : "") + '" placeholder="Finding it…"></div></div>' +
        '<label for="ua' + u.i + '">Address</label><input class="in" id="ua' + u.i + '" data-k="addr" value="' + esc(u.addr) + '" placeholder="' + (u.lat != null ? "Looking up the street…" : "Street and city") + '">' +
        '<p class="st ' + (u.ok ? "ok" : u.bad ? "bad" : "") + '">' + esc(u.st || (v ? "Video" : "Photo") + " · " + (u.f.size >= 1048576 ? (u.f.size / 1048576).toFixed(1) + " MB" : Math.round(u.f.size / 1024) + " KB")) + "</p></div></div>";
    }).join("");
  }
  $("rrUpList").addEventListener("input", function (e) {
    var row = e.target.closest("[data-u]"); if (!row) return; var u = UP[+row.getAttribute("data-u")], k = e.target.getAttribute("data-k");
    if (k === "t") { var t = new Date(e.target.value).getTime(); if (t) u.t = t; }
    else if (k === "addr") { u.addr = e.target.value; u.addrTyped = true; }
    else if (k === "ll") { var m = e.target.value.match(/(-?\d+(?:\.\d+)?)\s*,\s*(-?\d+(?:\.\d+)?)/); if (m) { u.lat = +m[1]; u.lng = +m[2]; } }
  });
  $("rrUpX").addEventListener("click", function () { if (UP.some(function (u) { return u.busy; })) return; $("rrUp").hidden = true; });
  $("rrUpGo").addEventListener("click", function () {
    var btn = this, todo = UP.filter(function (u) { return !u.ok; }); if (!todo.length) { $("rrUp").hidden = true; return; }
    btn.disabled = true; btn.textContent = "Sending…";
    api("upass", { q: S.role === "op" ? "b=" + encodeURIComponent(S.brand) : "" }).then(function (p) {
      return todo.reduce(function (chain, u) {
        return chain.then(function () {
          u.busy = true; u.st = "Uploading 0%"; u.bad = false; paintUp();
          return window.AOTCUpload(u.f, { pass: p.pass, who: S.role === "dv" ? "Operator" : "AOTC", form: "Golden Ticket · " + S.name, progress: function (x) { u.st = "Uploading " + Math.round(x * 100) + "%"; paintUp(); } })
            .then(function (r) {
              var id = (String(r.url).match(/\/d\/([\w-]+)/) || [])[1]; if (!id) throw new Error("no file id");
              return api("madd", { body: { brand: S.brand, file: id, kind: /^video\//.test(u.f.type) ? "video" : "image", t: u.t, lat: u.lat, lng: u.lng, addr: u.addr, name: u.f.name } });
            }).then(function () { u.ok = true; u.st = "Sent: the client sees it now"; }, function (e) { u.bad = true; u.st = "Didn't send (" + (e && e.message || "error") + "). Try again."; })
            .then(function () { u.busy = false; paintUp(); });
        });
      }, Promise.resolve());
    }).catch(function (e) { toast(e && e.status === 501 ? "Photo uploads aren't switched on yet (UPLOAD_SECRET). Tell AOTC." : "Couldn't start the upload. Check the connection."); })
      .then(function () {
        btn.disabled = false; var left = UP.filter(function (u) { return !u.ok; }).length; btn.textContent = left ? "Send the rest" : "Done";
        if (!left) setTimeout(function () { $("rrUp").hidden = true; }, 900);
        poll();
      });
  });
  /* the photo's own time and place: EXIF DateTimeOriginal and GPS from a JPEG's first 128 KB (phones put them there) */
  function exif(f) {
    if (!/jpe?g/i.test(f.type) || !f.slice) return Promise.resolve(null);
    return f.slice(0, 131072).arrayBuffer().then(function (buf) {
      var v = new DataView(buf), o = 2; if (v.getUint16(0) !== 0xFFD8) return null;
      while (o + 4 < v.byteLength) { var mk = v.getUint16(o), len = v.getUint16(o + 2); if (mk === 0xFFE1 && v.getUint32(o + 4) === 0x45786966) return tiff(v, o + 10); o += 2 + len; }
      return null;
    }).catch(function () { return null; });
  }
  function tiff(v, t) {
    var le = v.getUint16(t) === 0x4949, u16 = function (p) { return v.getUint16(p, le); }, u32 = function (p) { return v.getUint32(p, le); };
    function ifd(p) { var n = u16(t + p), out = {}; for (var i = 0; i < n; i++) { var e = t + p + 2 + i * 12; out[u16(e)] = { type: u16(e + 2), count: u32(e + 4), at: e + 8 }; } return out; }
    function str(x) { var p = x.count > 4 ? t + u32(x.at) : x.at, s = ""; for (var i = 0; i < x.count - 1; i++) s += String.fromCharCode(v.getUint8(p + i)); return s; }
    function rats(x) { var p = t + u32(x.at), a = []; for (var i = 0; i < x.count; i++) a.push(u32(p + i * 8) / (u32(p + i * 8 + 4) || 1)); return a; }
    var r = {}, i0 = ifd(u32(t + 4));
    if (i0[0x8769]) { var ex = ifd(u32(i0[0x8769].at)), dt = ex[0x9003] || ex[0x9004]; if (dt) { var m = str(dt).match(/(\d{4}):(\d\d):(\d\d) (\d\d):(\d\d):(\d\d)/); if (m) r.t = new Date(+m[1], +m[2] - 1, +m[3], +m[4], +m[5], +m[6]).getTime(); } }
    if (i0[0x8825]) { var g = ifd(u32(i0[0x8825].at)); if (g[2] && g[4]) { var la = rats(g[2]), lo = rats(g[4]); r.lat = (la[0] + la[1] / 60 + la[2] / 3600) * (g[1] && str(g[1]) === "S" ? -1 : 1); r.lng = (lo[0] + lo[1] / 60 + lo[2] / 3600) * (g[3] && str(g[3]) === "W" ? -1 : 1); } }
    return r;
  }
  // the street address for a point (OpenStreetMap's Nominatim; one look-up at a time, as its rules ask)
  var placeQ = Promise.resolve();
  function place(lat, lng) {
    placeQ = placeQ.then(function () { return new Promise(function (ok) { setTimeout(ok, 1100); }); }).then(function () {
      return fetch("https://nominatim.openstreetmap.org/reverse?format=jsonv2&zoom=18&addressdetails=1&lat=" + lat + "&lon=" + lng).then(function (r) { return r.json(); }).then(function (j) {
        var a = j && j.address; if (!a) return "";
        return [[a.house_number, a.road].filter(Boolean).join(" "), a.neighbourhood && !a.road ? a.neighbourhood : "", a.city || a.town || a.village || a.suburb || "", a.state ? (a["ISO3166-2-lvl4"] || "").replace(/^US-/, "") || a.state : ""].filter(Boolean).join(", ");
      }).catch(function () { return ""; });
    });
    return placeQ;
  }
  /* a website can't keep GPS running on a locked phone; a free tracking app can, sending to this campaign's route */
  $("rrLockBtn").addEventListener("click", function () {
    var code = S.opcode || (function () { try { return JSON.parse(sessionStorage.getItem("aotcOpCode") || "null"); } catch (e) { return null; } })();
    var url = API + "?a=ingest&k=" + encodeURIComponent(code || "YOUR-OPERATOR-CODE");
    $("rrLkIn").innerHTML = "<h3>Track with the screen locked</h3><p class=\"sub\">Phones pause every website when the screen locks or you switch apps, so this page can only track while it&rsquo;s open (the screen stays on while you share). For a full shift with the phone locked, use a free tracking app: it sends the same GPS to this campaign.</p>" +
      "<p><b>iPhone: Overland</b> (free, App Store)</p><ol><li>Open Overland &gt; Settings &gt; <b>Receiver Endpoint</b>, paste:</li></ol><code>" + esc(url) + "</code><ol start=\"2\"><li>Tracking mode: <b>High</b>; Location permission: <b>Always</b>.</li><li>Turn tracking on at the start of the shift, off at the end.</li></ol>" +
      "<p><b>Android: GPSLogger</b> (free, Google Play)</p><ol><li>Logging details &gt; <b>Log to custom URL</b>, turn it on, URL:</li></ol><code>" + esc(url) + "&amp;lat=%LAT&amp;lon=%LON&amp;time=%TIMESTAMP&amp;acc=%ACC</code><ol start=\"2\"><li>Allow location <b>All the time</b> and turn off battery optimisation for GPSLogger.</li><li>Start logging at the start of the shift, stop at the end.</li></ol>" +
      (code ? "" : "<p class=\"st\">Your operator code goes where it says YOUR-OPERATOR-CODE (the code you signed in with).</p>") +
      '<div class="acts"><button type="button" class="bt x" id="rrLkX">Close</button></div>';
    $("rrLk").hidden = false; $("rrLkX").addEventListener("click", function () { $("rrLk").hidden = true; });
  });

  /* ───── the AOTC ticket lives only in memory: leaving the page locks the room ───── */
  window.addEventListener("pagehide", function () { if (S.role === "op" && Date.now() - S.smsNav > 3000) gate(); });   // (not when it just opened Messages for a text)
  window.addEventListener("pageshow", function (e) { if (e.persisted && !S.token) gate(); });

  // arriving from the Golden Ticket on another page: take the ticket once, then forget it
  var h = null; try { h = JSON.parse(sessionStorage.getItem(HANDOFF) || "null"); sessionStorage.removeItem(HANDOFF); } catch (e) {}
  var c = null; try { c = JSON.parse(sessionStorage.getItem(CLIENT) || "null"); } catch (e) {}
  /* a link from a welcome text or email (route.html#t=<code>): the code goes in the ticket box and signs them in, so nobody
     has to copy it. The part after "#" never leaves the phone, and it's taken out of the address bar right away. */
  var tk = null; try { var tm = /(?:^#|&)t=([^&]+)/.exec(location.hash); if (tm) { tk = decodeURIComponent(tm[1]).trim().slice(0, 80); history.replaceState(null, "", location.pathname + location.search); } } catch (e) {}
  if (tk) {
    gate();
    var tf = $("rrGate").querySelector("form"), ti = tf && tf.querySelector("input");
    if (ti) { ti.value = tk; if (tf.requestSubmit) tf.requestSubmit(); else tf.dispatchEvent(new Event("submit", { cancelable: true })); }
  }
  else if (h && h.token) admit(h); else if (c && c.token) admit(c); else gate();
  setInterval(function () { if (!$("rrJob").hidden) { paintGps(); due(); } }, 15000);
  document.addEventListener("visibilitychange", function () { if (!document.hidden && S.brand && !$("rrJob").hidden) { poll(); loadDrive(); } });
})();
