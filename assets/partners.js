/* The AOTC partner portal (partners.html): mobile billboard operators join AOTC's network and answer AOTC's requests.
   - Join: company, contact, trucks, rates, the states they work, and their Google Calendar shared with AOTC's account with
     "Make changes to events" (checked by the Apps Script: no shared calendar, no account). AOTC reads their free/busy
     times and adds only the bookings they accept.
   - Signed in, a menu (top right) opens: Overview (what's waiting, what's booked), Calendar (their busy times and every
     AOTC request, colour-coded by day, with Accept and Decline), VendorNet (coming soon), Profile (logo and company details),
     Refresh and Sign out. Accepting puts one event per day on their Google Calendar and emails them every detail.
   Never shows AOTC's clients or other partners. Talks to the Apps Script in assets/crm-config.js (dev/sales-crm/Code.js,
   VendorNet section). On localhost it runs the browser mock: demo partner pat@demo-led.test / demo. */
(function () {
  "use strict";
  var doc = document, host = doc.getElementById("vp"), me = doc.currentScript;
  var ROOT = me && me.src ? me.src.replace(/assets\/partners\.js(\?.*)?$/, "") : "";
  var API = String(window.AOTC_CRM_URL || "").trim();
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var DEMO = LOCAL && !/[?&]live=1/.test(location.search);
  var KEY = "aotc_vp_token", SITE = "https://adsofthecentury.net/";
  var NAMES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii",
    ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
    MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
    OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
    WI: "Wisconsin", WY: "Wyoming" };
  var CODES = Object.keys(NAMES).sort();
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SL = { sent: "Waiting for your answer", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn by AOTC" };
  var VIEWS = [["overview", "Overview"], ["calendar", "Calendar"], ["vendornet", "VendorNet"], ["profile", "Profile"]];
  var S = { token: lget(KEY), home: null, tab: "join", shareTo: "", view: "overview", month: null, pick: "", busy: {}, editing: false,
    focus: (location.hash.match(/req=([\w-]+)/) || [])[1] || "" };

  /* ================= helpers ================= */
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function lget(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }
  function lput(k, v) { try { if (v == null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return n === "" || n == null || isNaN(+n) ? "" : "$" + Math.round(+n).toLocaleString("en-US"); }
  function pad(n) { return ("0" + n).slice(-2); }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function day(s) { var p = String(s || "").split("-"); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function today() { return key(new Date()); }
  function initials(s) { return String(s || "?").split(/\s+/).filter(Boolean).slice(0, 2).map(function (w) { return w[0]; }).join("").toUpperCase(); }
  var toastEl, toastT;
  function toast(msg, ms) { if (!toastEl) { toastEl = doc.createElement("div"); toastEl.className = "vn-toast"; toastEl.setAttribute("role", "status"); doc.body.appendChild(toastEl); } toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, ms || 4200); }
  var mock = null;
  function load(src) { return new Promise(function (ok, no) { var s = doc.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; doc.head.appendChild(s); }); }
  function api(action, data) {
    var req = Object.assign({ action: action, token: S.token || "" }, data || {}), p;
    if (DEMO) { mock = mock || load(ROOT + "dev/sales-crm/mock.js").then(function () { return load(ROOT + "dev/sales-crm/Code.js"); }); p = mock.then(function () { return new Promise(function (ok) { setTimeout(function () { ok(JSON.parse(JSON.stringify(window.handle_(req)))); }, 180); }); }); }
    else if (!API) p = Promise.resolve({ ok: false, error: "The portal isn’t connected yet. Call (773) 708-1400." });
    else p = fetch(API, { method: "POST", body: JSON.stringify(req) }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    return p.then(function (j) { j = j || {}; if (j.signin && action !== "vLogin") { S.token = null; lput(KEY, null); S.tab = "signin"; welcome(j.error); } return j; },
      function () { return { ok: false, error: "Couldn’t reach AOTC. Check the connection and try again." }; });
  }
  function geocode(q) {
    return fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=us&limit=1&q=" + encodeURIComponent(q), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); }).then(function (l) { var x = l && l[0]; if (!x) return null; var st = ((x.address && x.address["ISO3166-2-lvl4"]) || "").replace(/^US-/, ""); return { lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5), state: NAMES[st] ? st : "" }; })
      .catch(function () { return null; });
  }
  function f(id, label, val, type, extra) {
    return '<div><label class="vn-l" for="' + id + '">' + label + '</label>' + (type === "area" ? '<textarea class="vn-in" id="' + id + '" rows="3"' + (extra || "") + ">" + esc(val) + "</textarea>"
      : '<input class="vn-in" id="' + id + '" type="' + (type || "text") + '" value="' + esc(val) + '"' + (extra || "") + ">") + "</div>";
  }
  function statesPicker(sel) { return '<div class="vn-states" id="pStates">' + CODES.map(function (c) { return '<button type="button" data-st="' + c + '" aria-pressed="' + (sel.indexOf(c) >= 0) + '" title="' + NAMES[c] + '">' + c + "</button>"; }).join("") + "</div>"; }
  function picked() { return $$('#pStates [aria-pressed="true"]').map(function (b) { return b.getAttribute("data-st"); }); }
  function calSteps(to) {
    return '<div class="vp-cal" id="pHow" hidden><ol>' +
      "<li>On a computer, open <b>calendar.google.com</b> &gt; the gear &gt; <b>Settings</b>.</li><li>Under <b>Settings for my calendars</b>, click the calendar your bookings go on.</li>" +
      "<li><b>Share with specific people or groups</b> &gt; <b>Add people and groups</b> &gt; type <code>" + esc(to || "the AOTC address") + "</code></li>" +
      "<li>Permission: <b>Make changes to events</b> &gt; <b>Send</b>.</li></ol></div>";
  }

  /* ================= the Partner Service Terms: only here, in the portal (a panel over the page) ================= */
  var TERMS_V = "2026-12-03";
  function termsArticle() {
    return '<p class="vp-eye">Version ' + TERMS_V + '</p><h1>AOTC Partner Service Terms</h1>' +
      '<p class="vt-lead">These Partner Service Terms (the &ldquo;Terms&rdquo;) are between <b>AOTC, LLC</b> (Ads of the Century, &ldquo;AOTC&rdquo;) and the company that joins AOTC&rsquo;s partner network (the &ldquo;Vendor&rdquo;), including every driver, operator, employee and subcontractor who works for the Vendor on anything AOTC sends (each an &ldquo;Operator&rdquo;). By ticking &ldquo;I agree&rdquo; when the Vendor joins, and again each time the Vendor accepts a Route, the Vendor accepts these Terms for itself and its Operators. Ticking the box is the Vendor&rsquo;s electronic signature.</p>' +
      '<h2>1. AOTC is the presiding contractor</h2><p>Every campaign, route or job AOTC sends the Vendor (a &ldquo;Route&rdquo;) is AOTC&rsquo;s work. Routes are provided to AOTC&rsquo;s clients by AOTC and its network of vendors, with AOTC as the presiding contractor. The Vendor performs each Route it accepts for AOTC, as AOTC&rsquo;s subcontractor.</p>' +
      '<h2>2. These Terms come first</h2><p>These Terms govern every Route. They take priority over any verbal agreement, phone call, text message, email, quote, invoice or other document, including any terms printed on a Vendor invoice. Nothing changes these Terms unless AOTC agrees to it in writing.</p>' +
      '<h2>3. Your calendar</h2><p>Connecting a Google Calendar is optional. If the Vendor connects one (shares it with AOTC with &ldquo;Make changes to events&rdquo;), the Vendor gives AOTC permission to see the events on it, including the Vendor&rsquo;s own bookings and clients, and when it is busy or free, and to create, change and delete events on it for the Routes the Vendor accepts (one event for each day of a Route, with its place, times and AOTC&rsquo;s notes). The Vendor can stop sharing it at any time; AOTC then stops adding Routes to it.</p>' +
      '<h2>4. Payment: net 30</h2><p>AOTC pays the fee stated in the Route the Vendor accepted. The Vendor invoices AOTC after the Route is completed, and AOTC pays within 30 days of receiving a correct invoice (net 30). No other fee, charge, rate or term applies to a Route unless AOTC agreed to it in writing before the Route began.</p>' +
      '<h2>5. Photos and video</h2><p>Every photo, video and other content taken, uploaded or shared on or for an AOTC Route, including through AOTC&rsquo;s route room, belongs to AOTC. The Vendor assigns to AOTC all rights in that content and confirms it has the right to do so for itself and its Operators. AOTC may use, edit, publish, share and license that content for marketing and for any commercial purpose, in pursuit of profit, without further permission, credit or payment to the Vendor or its Operators.</p>' +
      '<h2>6. Fees, tolls, fines and penalties</h2><p>The Vendor and its Operators are responsible for any and all fees, tolls, parking charges, tickets, fines, towing or impound costs, and any other penalties incurred through the operation of the Vendor, including on AOTC Routes. AOTC does not pay or reimburse them. If any of them is charged to AOTC or to an AOTC client, the Vendor repays AOTC, and AOTC may deduct it from any amount AOTC owes the Vendor.</p>' +
      '<h2>7. Following the law</h2><p>The Vendor and its Operators are responsible for knowing, understanding and following every local, state and federal law, ordinance, permit requirement and regulation that applies to their vehicles, drivers and operations, including mobile billboard, traffic, parking, noise, licensing and insurance rules, wherever a Route takes them. Accepting these Terms, and accepting each Route, confirms that the Vendor and its Operators understand these obligations and will follow the law.</p>' +
      '<h2>8. AOTC&rsquo;s work stays with AOTC</h2><p>All operations AOTC gives the Vendor are sought to provide service by AOTC and its network of vendors, with AOTC as the presiding contractor. The Vendor and its Operators may not pitch, recommend, reference or discuss any Route, or the operations they perform for AOTC, with anyone outside AOTC, including AOTC&rsquo;s clients, and may not offer, sell or perform services to an AOTC client other than through AOTC.</p>' +
      '<p>If the Vendor or any of its Operators breaks this section, the Vendor will pay AOTC a minimum of <b>$10,000 for each breach</b>. Because the loss of future business varies, this amount is a minimum, not a cap: AOTC may also recover any greater loss it shows. The Vendor will also be removed from the Vendor Network established by AOTC.</p>' +
      '<h2>9. Updates and questions</h2><p>AOTC may update these Terms. The version in force when the Vendor accepts a Route applies to that Route, and AOTC shows the current version here in the partner portal. Questions: info@adsofthecentury.net or (773) 708-1400.</p>';
  }
  function openTerms() {
    closeMenu(); var m = $("#vtModal");
    if (!m) { m = doc.createElement("div"); m.id = "vtModal"; m.className = "vt-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "AOTC Partner Service Terms"); doc.body.appendChild(m); }
    m.innerHTML = '<div class="vt-box"><div class="vt-box-h"><b>Partner Service Terms</b><button type="button" class="vn-x" data-act="closeterms" aria-label="Close">&times;</button></div><article class="vt-body">' + termsArticle() + '</article><div class="vt-box-f"><button type="button" class="vn-btn" data-act="closeterms">Close</button></div></div>';
    m.hidden = false; doc.documentElement.style.overflow = "hidden"; setTimeout(function () { var x = $(".vn-x", m); if (x) x.focus(); }, 30);
  }
  function closeTerms() { var m = $("#vtModal"); if (m) m.hidden = true; doc.documentElement.style.overflow = ""; }
  function agreeBox(id) { return '<label class="vt-agree" id="' + id + 'L"><input type="checkbox" id="' + id + '"><span>I agree to the <a href="#terms" data-terms>AOTC Partner Service Terms</a> for my company and its operators.</span></label>'; }

  /* right after joining (and from the Overview or Profile any time): the optional extra step, connecting their Google Calendar */
  function openConnect() {
    closeMenu(); var v = S.home.vendor, m = $("#vtModal");
    if (!m) { m = doc.createElement("div"); m.id = "vtModal"; m.className = "vt-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); doc.body.appendChild(m); }
    m.setAttribute("aria-label", "Connect your Google Calendar");
    m.innerHTML = '<div class="vt-box vt-small"><div class="vt-box-h"><b>' + (S.justJoined ? "You&rsquo;re in. One optional step" : "Connect your Google Calendar") + '</b><button type="button" class="vn-x" data-act="closeterms" aria-label="Close">&times;</button></div><div class="vt-body">' +
      "<h2 style=\"margin-top:0\">Connect your Google Calendar</h2><p>Optional, and it pays off: AOTC only sends you requests when you&rsquo;re free, and every route you accept goes straight onto your calendar with reminders.</p>" +
      "<p>Connecting shares your calendar with AOTC, so <b>AOTC can see its events</b> (including your own bookings and clients) and adds and updates the AOTC routes you accept, as the <a href=\"#terms\" data-terms>Partner Service Terms</a> set out.</p>" +
      '<ol class="vt-steps"><li>On a computer, open <b>calendar.google.com</b> &gt; the gear &gt; <b>Settings</b>.</li><li>Under <b>Settings for my calendars</b>, click the calendar your bookings go on.</li>' +
      "<li><b>Share with specific people or groups</b> &gt; <b>Add people and groups</b> &gt; type <code>" + esc(S.shareTo || "the AOTC address") + "</code></li><li>Permission: <b>Make changes to events</b> &gt; <b>Send</b>. Then press Connect below.</li></ol>" +
      f("cCal", "The calendar you shared", v.calendarId || v.email, "email") + '<p class="vn-err" id="cErr"></p></div>' +
      '<div class="vt-box-f"><button type="button" class="vn-btn ghost" data-act="closeterms">' + (S.justJoined ? "Skip for now" : "Not now") + '</button><button type="button" class="vn-btn p" data-act="connect">Connect</button></div></div>';
    m.hidden = false; doc.documentElement.style.overflow = "hidden"; S.justJoined = false;
  }
  function connect(btn) {
    var v = S.home.vendor, cal = $("#cCal").value.trim(); if (!cal) { $("#cErr").textContent = "Type the calendar’s address."; return; }
    btn.disabled = true; btn.textContent = "Checking…";
    api("vSave", { vendor: { company: v.company, contact: v.contact, email: v.email, phone: v.phone, website: v.website, base: v.base, lat: v.lat, lng: v.lng, states: v.states, cities: v.cities, trucks: v.trucks,
      rateHour: v.rateHour, rateDay: v.rateDay, rateNotes: v.rateNotes, calendarId: cal } }).then(function (j) {
      btn.disabled = false; btn.textContent = "Connect";
      if (!j.ok) { $("#cErr").textContent = j.error || "That didn’t work."; return; }
      S.home.vendor = j.vendor; S.busy = {}; closeTerms(); toast("Your Google Calendar is connected."); shell();
    });
  }

  /* ================= not signed in: welcome, join, sign in ================= */
  function welcome(msg) {
    closeMenu();
    host.innerHTML = '<div class="vn-wrap" style="max-width:980px">' +
      '<div class="vn-top"><div class="vn-brand"><img src="' + ROOT + 'aotc_final.gif" alt="AOTC"><div><b>AOTC partner portal</b><small>Mobile billboard operators</small></div></div><a class="vn-btn sm ghost" href="' + ROOT + 'index.html">adsofthecentury.net</a></div>' +
      '<div class="vp-hero"><h2>Run AOTC campaigns in your city.</h2><p>AOTC books mobile billboard campaigns nationwide. Join the network and we send you the ones in your area: the place, the dates, the times and what AOTC pays. You say yes or no.</p>' +
      '<div class="vp-steps"><div><b>1. Join</b>Your trucks, your rates, the states you work.</div><div><b>2. Connect your calendar</b>So we only ask when you&rsquo;re free, and your bookings land on it.</div><div><b>3. Answer requests</b>By email or right here. Send the calls you can&rsquo;t take to our booking form.</div></div></div>' +
      '<div class="vn-seg" role="group" style="margin-bottom:12px"><button type="button" data-tab="join" aria-pressed="' + (S.tab === "join") + '">Join the network</button><button type="button" data-tab="signin" aria-pressed="' + (S.tab === "signin") + '">I already joined: sign in</button></div>' +
      '<div class="vn-card" id="pCard"></div></div>';
    if (S.tab === "signin") signinForm(msg); else joinForm(msg);
  }
  function signinForm(msg) {
    $("#pCard").innerHTML = '<div style="max-width:440px">' + f("pEm", "Email", "", "email", ' autocomplete="username"') + f("pPw", "Password", "", "password", ' autocomplete="current-password"') +
      '<button type="button" class="vn-btn p wide" id="pIn" style="margin-top:18px">Sign in</button><p class="vn-err" id="pErr" role="alert">' + esc(msg || "") + "</p>" +
      '<p class="vn-fine">Forgot your password? Call or text (773) 708-1400 and AOTC resets it.</p>' + (DEMO ? '<p class="vn-demo">Local demo: <b>pat@demo-led.test</b> / <b>demo</b>. Nothing here reaches Google.</p>' : "") + "</div>";
    function go() {
      var b = $("#pIn"); if (b.disabled) return; b.disabled = true; b.textContent = "Signing in…";
      api("vLogin", { email: $("#pEm").value, password: $("#pPw").value }).then(function (j) {
        b.disabled = false; b.textContent = "Sign in";
        if (!j.ok) { $("#pErr").textContent = j.error || "That didn’t work."; return; }
        S.token = j.token; lput(KEY, j.token); S.view = S.focus ? "calendar" : "overview"; home();
      });
    }
    $("#pIn").addEventListener("click", go); $("#pPw").addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
    setTimeout(function () { $("#pEm").focus(); }, 50);
  }
  function joinForm(msg) {
    $("#pCard").innerHTML = '<h3 style="font-size:20px;font-weight:800">Join AOTC&rsquo;s partner network</h3><p class="vn-sub">Two minutes. Everything can be changed later.</p>' +
      '<div class="vn-grid2">' + f("jCo", "Company *", "") + f("jName", "Your name *", "") + f("jEm", "Email (requests come here) *", "", "email", ' autocomplete="email"') + f("jPh", "Phone *", "", "tel", ' autocomplete="tel"') + "</div>" +
      '<div class="vn-grid2">' + f("jWeb", "Website", "", "url") + f("jBase", "Where your trucks are based (city, ST) *", "", "text", ' placeholder="Milwaukee, WI"') + "</div>" +
      '<label class="vn-l">States you operate in * <small>(tap each one)</small></label>' + statesPicker([]) +
      f("jCities", "Cities you cover", "", "text", ' placeholder="Milwaukee, Madison, Chicago suburbs"') +
      '<div class="vn-grid3">' + f("jTrucks", "Your trucks", "", "text", ' placeholder="2 LED trucks, 3 screens each"') + f("jHr", "Rate per hour ($)", "", "number", ' min="0"') + f("jDay", "Rate per day ($)", "", "number", ' min="0"') + "</div>" +
      f("jRateN", "Anything about your rates", "", "text", ' placeholder="4-hour minimum; travel over 50 miles extra"') +
      '<div class="vn-grid2">' + f("jPw", "Choose a password (8+ characters) *", "", "password", ' autocomplete="new-password"') + "</div>" +
      agreeBox("jTerms") +
      '<input class="vp-hp" id="jHoney" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="button" class="vn-btn p" id="jGo" style="margin-top:18px">Join the network</button><p class="vn-err" id="jErr" role="alert">' + esc(msg || "") + "</p>" +
      (DEMO ? '<p class="vn-demo">Local demo: nothing here reaches Google. When connecting a calendar later, any address works except ones containing &ldquo;notshared&rdquo; or &ldquo;readonly&rdquo;.</p>' : "");
    $("#jGo").addEventListener("click", join);
    if (!S.shareTo) api("vInfo").then(function (j) { if (j.ok) { S.shareTo = j.shareTo; $$("#pShareTo, .vp-cal code").forEach(function (c) { c.textContent = j.shareTo; }); } });
  }
  function join() {
    var err = $("#jErr"), b = $("#jGo"); err.textContent = "";
    var x = { company: $("#jCo").value, contact: $("#jName").value, email: $("#jEm").value, phone: $("#jPh").value, website: $("#jWeb").value, base: $("#jBase").value, states: picked(),
      cities: $("#jCities").value, trucks: $("#jTrucks").value, rateHour: $("#jHr").value, rateDay: $("#jDay").value, rateNotes: $("#jRateN").value, calendarId: "", _honey: $("#jHoney").value };
    var miss = [["jCo", x.company], ["jName", x.contact], ["jEm", x.email], ["jPh", x.phone], ["jBase", x.base]].filter(function (m) { return !String(m[1]).trim(); })[0];
    if (miss) { err.textContent = "Fill in every field marked *."; $("#" + miss[0]).focus(); return; }
    if (!x.states.length) { err.textContent = "Tap at least one state you operate in."; return; }
    if ($("#jPw").value.length < 8) { err.textContent = "Choose a password of at least 8 characters."; $("#jPw").focus(); return; }
    if (!$("#jTerms").checked) { err.textContent = "Tick the box to accept the Partner Service Terms."; $("#jTermsL").classList.add("bad"); return; }
    b.disabled = true; b.textContent = "Joining…";
    geocode(x.base).then(function (g) {
      if (g) { x.lat = g.lat; x.lng = g.lng; if (g.state && x.states.indexOf(g.state) < 0) x.states.push(g.state); }
      return api("vSignup", { vendor: x, password: $("#jPw").value, terms: true });
    }).then(function (j) {
      b.disabled = false; b.textContent = "Join the network";
      if (!j.ok) { err.textContent = j.error || "That didn’t work."; if (j.shareTo) { S.shareTo = j.shareTo; $$("#pShareTo, .vp-cal code").forEach(function (c) { c.textContent = j.shareTo; }); } if (j.calendar) { var hw = $("#pHow"); if (hw) hw.hidden = false; } return; }
      if (!j.token) { toast("Thanks! AOTC will be in touch."); return; }
      S.token = j.token; lput(KEY, j.token); S.view = "overview"; S.justJoined = true; toast("Welcome to the AOTC network."); home();
    });
  }

  /* ================= signed in: the shell, its menu, and four pages ================= */
  function home(quiet) {
    if (!S.token) { welcome(); return Promise.resolve(); }
    if (!quiet) host.innerHTML = '<div class="vn-center"><p class="vn-sub">Opening your portal&hellip;</p></div>';
    return api("vHome").then(function (j) { if (!j.ok) { if (!j.signin) welcome(j.error); return; } S.home = j; S.shareTo = j.shareTo; if (String(j.vendor.termsVersion || "") !== String(j.terms || TERMS_V)) termsGate(); else shell(); });
  }
  /* a partner AOTC added by hand, or anyone after the Terms change: the current Terms first */
  function termsGate(msg) {
    closeMenu();
    host.innerHTML = '<div class="vn-wrap vt-gate"><div class="vn-top"><div class="vn-brand"><img src="' + ROOT + 'aotc_final.gif" alt="AOTC"><div><b>AOTC partner portal</b><small>' + esc(S.home.vendor.company) + '</small></div></div><button type="button" class="vn-btn sm ghost" data-act="out">Sign out</button></div>' +
      '<div class="vn-card"><h2 style="font-size:24px;font-weight:800;letter-spacing:-.01em">Before you continue</h2><p class="vn-sub" style="margin-top:6px">Please read and accept AOTC&rsquo;s Partner Service Terms. They cover your calendar, payment (net 30), photos and video, fees and fines, following the law, and keeping AOTC&rsquo;s work with AOTC.</p>' +
      '<p style="margin-top:12px"><button type="button" class="vn-btn sm" data-act="terms">Read the Partner Service Terms</button></p>' + agreeBox("gTerms") +
      '<div class="vn-acts"><button type="button" class="vn-btn p" data-act="acceptterms">Accept and continue</button></div><p class="vn-err" id="gErr">' + esc(msg || "") + "</p></div></div>";
  }
  function waiting() { return S.home.inquiries.filter(function (q) { return q.status === "sent"; }); }
  function avatar(v, cls) { return /^data:image\//.test(v.logo || "") ? '<img class="' + cls + '" src="' + esc(v.logo) + '" alt="">' : '<span class="' + cls + ' vp-ini">' + esc(initials(v.company)) + "</span>"; }
  function shell() {
    var v = S.home.vendor, n = waiting().length;
    host.innerHTML = '<header class="vp-bar"><div class="vp-bar-in">' +
      '<a class="vp-brand" href="#overview" data-go="overview"><img src="' + ROOT + 'aotc_final.gif" alt="AOTC"><span><b>Partner portal</b><small>AOTC network</small></span></a>' +
      '<nav class="vp-tabs" aria-label="Portal">' + VIEWS.slice(0, 3).map(function (x) { return '<a href="#' + x[0] + '" data-go="' + x[0] + '"' + (S.view === x[0] ? ' aria-current="page"' : "") + ">" + x[1] + (x[0] === "calendar" && n ? "<i>" + n + "</i>" : "") + "</a>"; }).join("") + "</nav>" +
      '<div class="vp-menu"><button type="button" class="vp-menu-btn" id="vpMenuBtn" aria-haspopup="true" aria-expanded="false">' + avatar(v, "vp-av") + '<span class="vp-menu-name">' + esc(v.company) + '</span><span class="vp-caret" aria-hidden="true">&#9662;</span></button>' +
      '<div class="vp-drop" id="vpDrop" role="menu" hidden><p class="vp-drop-h">' + avatar(v, "vp-av lg") + "<span><b>" + esc(v.company) + "</b><small>" + esc(v.email) + "</small></span></p>" +
      VIEWS.map(function (x) { return '<button type="button" role="menuitem" data-go="' + x[0] + '"' + (S.view === x[0] ? ' aria-current="page"' : "") + ">" + x[1] + (x[0] === "calendar" && n ? '<i class="vp-badge">' + n + "</i>" : "") + "</button>"; }).join("") +
      '<hr><button type="button" role="menuitem" data-act="terms">Service terms</button><button type="button" role="menuitem" data-act="refresh">Refresh</button><button type="button" role="menuitem" data-act="out">Sign out</button></div></div>' +
      '</div></header><main class="vn-wrap vp-main" id="vpMain"></main>';
    page();
    if (S.justJoined) setTimeout(openConnect, 300);   // the optional extra step, right after joining
  }
  function page() {
    var m = $("#vpMain"); if (!m) return;
    $$(".vp-tabs [data-go], .vp-drop [data-go]").forEach(function (a) { if (a.getAttribute("data-go") === S.view) a.setAttribute("aria-current", "page"); else a.removeAttribute("aria-current"); });
    if (S.view === "calendar") calendarPage(m); else if (S.view === "vendornet") soonPage(m); else if (S.view === "profile") profilePage(m); else overviewPage(m);
    try { history.replaceState(null, "", "#" + S.view); } catch (e) {}
    window.scrollTo(0, 0);
  }
  function go(v) { S.view = v; S.editing = false; closeMenu(); page(); }
  function openMenu() { var d = $("#vpDrop"); if (!d) return; d.hidden = false; $("#vpMenuBtn").setAttribute("aria-expanded", "true"); var first = $("button", d); if (first) first.focus(); }
  function closeMenu() { var d = $("#vpDrop"); if (!d) return; d.hidden = true; var b = $("#vpMenuBtn"); if (b) b.setAttribute("aria-expanded", "false"); }

  /* ---------- Overview ---------- */
  function overviewPage(m) {
    var v = S.home.vendor, l = S.home.inquiries, w = waiting(), t = today(), yr = String(new Date().getFullYear());
    var acc = l.filter(function (q) { return q.status === "accepted"; }), up = acc.filter(function (q) { return (q.endDate || q.startDate) >= t; }).sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; });
    var booked = acc.reduce(function (s, q) { return s + (+q.fee || 0); }, 0), upFee = up.reduce(function (s, q) { return s + (+q.fee || 0); }, 0);
    var hr = new Date().getHours(), hi = hr < 12 ? "Good morning" : hr < 18 ? "Good afternoon" : "Good evening";
    var ref = SITE + "?ref=" + encodeURIComponent(v.company) + "#book";
    m.innerHTML = '<div class="vp-head"><div><p class="vp-eye">' + new Date().toLocaleDateString("en-US", { weekday: "long", month: "long", day: "numeric" }) + "</p><h1>" + hi + ", " + esc(String(v.contact || v.company).split(/\s+/)[0]) + ".</h1></div>" +
      (v.calendarOk ? '<span class="vn-pill free">Google Calendar connected</span>' : '<button type="button" class="vn-btn sm" data-act="connectcal">Connect your Google Calendar</button>') + "</div>" +
      '<div class="vp-kpis"><button type="button" class="vp-kpi warn" data-go="calendar"><small>Waiting for your answer</small><b>' + w.length + "</b><span>" + (w.length ? "Review on the calendar &rarr;" : "You&rsquo;re all caught up") + "</span></button>" +
      '<div class="vp-kpi ok"><small>Upcoming bookings</small><b>' + up.length + "</b><span>" + (up.length ? "Next: " + esc(shortDate(up[0].startDate)) : "None scheduled") + "</span></div>" +
      '<div class="vp-kpi"><small>Booked with AOTC</small><b>' + (money(booked) || "$0") + "</b><span>" + acc.length + " accepted" + (upFee ? " · " + money(upFee) + " still to run" : "") + "</span></div>" +
      '<div class="vp-kpi"><small>Requests received</small><b>' + l.length + "</b><span>" + (l.length ? Math.round(l.filter(function (q) { return q.status !== "sent"; }).length / l.length * 100) + "% answered" : "&nbsp;") + "</span></div></div>" +
      '<div class="vp-grid"><section class="vn-sec"><h3>Needs your answer <small>' + (w.length ? w.length + " waiting" : "") + "</small></h3>" +
        (w.length ? '<div class="vp-list">' + w.map(function (q) { return '<button type="button" class="vp-row" data-review="' + esc(q.id) + '"><span class="vp-dot sent"></span><span><b>' + esc(q.location) + "</b><small>" + esc(q.dates + (q.times ? " · " + q.times : "")) + '</small></span><span class="vp-amt">' + esc(money(q.fee) || "Fee TBD") + "</span></button>"; }).join("") + "</div>"
          : '<p class="vn-fine" style="margin-top:6px">Nothing waiting. New requests show up here and in your email.</p>') + "</section>" +
      '<section class="vn-sec"><h3>Next booking</h3>' + (up.length ? reqDetails(up[0], true) : '<p class="vn-fine" style="margin-top:6px">No upcoming booking yet.</p>') + "</section></div>" +
      '<section class="vn-sec"><h3>Send us the calls you can&rsquo;t take</h3><p class="vn-fine">Share this link with anyone who calls you for a campaign you can&rsquo;t run. Their request reaches AOTC with your name on it.</p>' +
        '<div class="vn-acts"><input class="vn-in" id="pRef" readonly value="' + esc(ref) + '" style="max-width:560px"><button type="button" class="vn-btn sm" data-act="copyref">Copy link</button></div></section>';
  }
  function shortDate(s) { var d = day(s); return d ? d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) : ""; }
  function reqDetails(q, compact) {
    return '<dl class="vp-dl"><dt>Where</dt><dd><b>' + esc(q.location) + "</b></dd><dt>Dates</dt><dd>" + esc(q.dates) + "</dd>" + (q.times ? "<dt>Times</dt><dd>" + esc(q.times) + "</dd>" : "") +
      "<dt>AOTC pays</dt><dd>" + (q.fee !== "" && q.fee != null ? "<b>" + esc(money(q.fee)) + "</b>" : "To be agreed") + "</dd>" + (q.message ? "<dt>From AOTC</dt><dd>" + esc(q.message) + "</dd>" : "") +
      (q.reply ? "<dt>Your note</dt><dd>" + esc(q.reply) + "</dd>" : "") +
      (!compact && q.status === "accepted" ? "<dt>Your calendar</dt><dd>" + (q.onCalendar ? q.onCalendar + " event" + (q.onCalendar > 1 ? "s" : "") + " added" : esc(q.calNote ? "Not added: " + q.calNote : "")) + "</dd>" : "") + "</dl>";
  }

  /* ---------- Calendar: their busy times and every AOTC request, by day ---------- */
  function calendarPage(m) {
    var l = S.home.inquiries;
    if (S.focus) { var fq = l.filter(function (q) { return q.id === S.focus; })[0]; if (fq) { S.pick = fq.id; S.month = (fq.startDate || today()).slice(0, 7); } S.focus = ""; }
    if (!S.month) { var nx = waiting().sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; })[0]; S.month = (nx && nx.startDate >= today() ? nx.startDate : today()).slice(0, 7); }
    var p = S.month.split("-"), first = new Date(+p[0], +p[1] - 1, 1), last = new Date(+p[0], +p[1], 0), start = new Date(first); start.setDate(1 - first.getDay());
    var cells = [], d = new Date(start); while (d <= last || d.getDay() !== 0) { cells.push(new Date(d)); d.setDate(d.getDate() + 1); }
    var cal = !!S.home.vendor.calendarOk, busy = S.busy[S.month], t = today();
    function on(dk) { return l.filter(function (q) { return q.startDate && dk >= q.startDate && dk <= (q.endDate || q.startDate); }); }
    /* their own calendar shows as "Free" or "Busy" only; AOTC routes show as themselves (a day with an accepted AOTC route
       is busy because of it, so it shows the route, not "Busy") */
    function mark(dk, qs, out) {
      if (!cal || !busy || out || dk < t) return "";
      if (qs.some(function (q) { return q.status === "accepted"; })) return "";
      if (busy[dk]) return '<span class="vp-fb busy">Busy</span>';
      return qs.length ? "" : '<span class="vp-fb free">Free</span>';
    }
    m.innerHTML = '<div class="vp-head"><div><p class="vp-eye">Your calendar</p><h1>' + MON[first.getMonth()] + " " + first.getFullYear() + '</h1></div><div class="vn-acts" style="margin:0"><button type="button" class="vn-btn sm" data-mo="-1" aria-label="Previous month">&lsaquo;</button><button type="button" class="vn-btn sm" data-mo="0">Today</button><button type="button" class="vn-btn sm" data-mo="1" aria-label="Next month">&rsaquo;</button></div></div>' +
      '<div class="vp-legend">' + (cal ? '<span><i class="freex"></i>Free</span><span><i class="busyx"></i>Busy</span>' : "") + '<span><i class="sent"></i>AOTC route: waiting for your answer</span><span><i class="accepted"></i>AOTC route: accepted</span><span><i class="declined"></i>AOTC route: declined</span><span><i class="withdrawn"></i>Withdrawn by AOTC</span></div>' +
      (cal ? "" : '<p class="vn-tip" style="margin:0 0 12px">Connect your Google Calendar to see which days you&rsquo;re free or busy here, and to have the routes you accept added to it. <button type="button" class="vn-btn xs" data-act="connectcal">Connect</button></p>') +
      '<div class="vp-calwrap"><div class="vp-month" role="grid" aria-label="' + MON[first.getMonth()] + '">' + ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"].map(function (w) { return '<div class="vp-dow">' + w + "</div>"; }).join("") +
      cells.map(function (c) {
        var dk = key(c), qs = on(dk), out = c.getMonth() !== first.getMonth(), fb = mark(dk, qs, out);
        return '<div class="vp-day' + (out ? " out" : "") + (dk === t ? " today" : "") + (/busy/.test(fb) ? " busy" : "") + (dk < t ? " past" : "") + '" role="gridcell"><span class="vp-num">' + c.getDate() + "</span>" + fb +
          qs.map(function (q) { return '<button type="button" class="vp-chip ' + esc(q.status) + (S.pick === q.id ? " on" : "") + '" data-pick="' + esc(q.id) + '" title="' + esc(SL[q.status] + ": " + q.location) + '">' + esc(q.location) + "</button>"; }).join("") + "</div>";
      }).join("") + "</div>" +
      '<aside class="vp-side" id="vpSide"></aside></div>' + (busy || !cal ? "" : '<p class="vn-fine" id="vpBusyNote">Reading your Google Calendar&hellip;</p>');
    side();
    if (cal && !busy) loadBusy(S.month, cells[0], cells[cells.length - 1]);
  }
  function loadBusy(mo, a, b) {
    var s = new Date(a); s.setHours(0, 0, 0, 0); var e = new Date(b); e.setHours(24, 0, 0, 0);
    api("vCal", { start: s.getTime(), end: e.getTime() }).then(function (j) {
      var map = {};
      (j.busy || []).forEach(function (x) {
        for (var d = new Date(x[0]); d.getTime() < x[1]; d.setDate(d.getDate() + 1), d.setHours(0, 0, 0, 0)) {
          var dk = key(d), s0 = new Date(Math.max(x[0], new Date(d).setHours(0, 0, 0, 0))), e0 = new Date(Math.min(x[1], new Date(d).setHours(24, 0, 0, 0)));
          var all = e0 - s0 >= 864e5 - 6e4, txt = all ? "Busy all day" : s0.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }) + "–" + e0.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
          map[dk] = map[dk] ? map[dk] + ", " + txt : txt;
        }
      });
      S.busy[mo] = map;
      if (S.view === "calendar" && S.month === mo) { calendarPage($("#vpMain")); var n = $("#vpBusyNote"); if (n) n.remove(); if (j.note) toast(j.note, 6000); }
    });
  }
  function side() {
    var el = $("#vpSide"); if (!el) return;
    var l = S.home.inquiries, q = l.filter(function (x) { return x.id === S.pick; })[0], w = waiting();
    var ans = l.filter(function (x) { return x.status !== "sent"; });
    el.innerHTML = (q ? '<section class="vn-sec vp-pick" style="margin-top:0"><h3>' + esc(SL[q.status]) + ' <span class="vn-pill ' + esc(q.status) + '">' + (q.status === "sent" ? "Waiting" : esc(SL[q.status])) + "</span></h3>" + reqDetails(q) +
        (q.status === "sent" ? '<label class="vn-l" for="pNote">A note for AOTC <small>(optional)</small></label><input class="vn-in" id="pNote" placeholder="Truck 2 is free; we can start at 3 pm">' +
          '<div class="vn-acts"><button type="button" class="vn-btn g" data-ans="accept" data-id="' + esc(q.id) + '">Accept</button><button type="button" class="vn-btn" data-ans="decline" data-id="' + esc(q.id) + '">Decline</button></div>' +
          '<p class="vn-fine">' + (S.home.vendor.calendarOk ? "Accepting puts it on your Google Calendar (one event a day, reminders a day and 3 hours before) and emails you every detail." : "Accepting emails you every detail (connect your Google Calendar and it goes on your calendar too).") + ' It also confirms the <a href="#terms" data-terms>Partner Service Terms</a> apply to this route, including following local, state and federal law.</p>' : "") + "</section>"
      : '<section class="vn-sec" style="margin-top:0"><h3>Pick a request</h3><p class="vn-fine" style="margin-top:4px">Tap any coloured request on the calendar to see it and answer it.</p></section>') +
      '<section class="vn-sec"><h3>Waiting for your answer <small>' + w.length + "</small></h3>" + (w.length ? '<div class="vp-list">' + w.map(row).join("") + "</div>" : '<p class="vn-fine" style="margin-top:4px">Nothing waiting.</p>') + "</section>" +
      (ans.length ? '<section class="vn-sec"><h3>Answered</h3><div class="vp-list">' + ans.slice(0, 12).map(row).join("") + "</div></section>" : "");
    function row(x) { return '<button type="button" class="vp-row' + (x.id === S.pick ? " on" : "") + '" data-pick="' + esc(x.id) + '"><span class="vp-dot ' + esc(x.status) + '"></span><span><b>' + esc(x.location) + "</b><small>" + esc(shortDate(x.startDate) + (x.endDate && x.endDate !== x.startDate ? " – " + shortDate(x.endDate) : "")) + '</small></span><span class="vp-amt">' + esc(money(x.fee)) + "</span></button>"; }
  }

  /* ---------- VendorNet ---------- */
  function soonPage(m) {
    m.innerHTML = '<section class="vp-soon"><p class="vp-eye">VendorNet</p><h1>Coming soon.</h1>' +
      "<p>A network of mobile billboard operators across the country, in one place. We&rsquo;ll let you know here and by email when it opens.</p>" +
      '<button type="button" class="vn-btn" data-go="overview">Back to your overview</button><div class="road on vp-road" aria-hidden="true"></div></section>';
    road($(".vp-road", m));
  }
  /* the homepage's road (assets/road.css): the AOTC truck driving both ways, every screen showing the AOTC logo */
  function road(el) {
    var logo = ROOT + "aotc_final.gif";
    [["road-far", false, .4], ["road-near", true, 0]].forEach(function (L) {
      var lane = doc.createElement("div"); lane.className = "road-lane " + L[0];
      for (var i = 0; i < 3; i++) {
        var t = doc.createElement("div"); t.className = "rt" + (L[1] ? " flip" : ""); t.style.setProperty("--i", i + L[2]); t.style.setProperty("--c", "#ffffff");
        t.innerHTML = '<i class="rt-shade"></i><i class="rt-spill"></i><div class="rt-body"><img class="rt-truck" src="' + ROOT + 'assets/road/truck.webp" alt="" width="660" height="303" decoding="async">' +
          '<div class="rt-scr pad" style="--c:#ffffff"><img src="' + logo + '" alt="" decoding="async"></div></div>' +
          '<img class="rt-wheel f" src="' + ROOT + 'assets/road/wheel-front.webp" alt="" width="120" height="120" decoding="async"><img class="rt-wheel r" src="' + ROOT + 'assets/road/wheel-rear.webp" alt="" width="120" height="120" decoding="async">';
        lane.appendChild(t);
      }
      el.appendChild(lane);
    });
  }

  /* ---------- Profile: logo and company details (read, then edit) ---------- */
  function profilePage(m) {
    var v = S.home.vendor;
    m.innerHTML = '<div class="vp-head"><div><p class="vp-eye">Profile</p><h1>' + esc(v.company) + "</h1></div></div>" +
      '<div class="vp-prof"><section class="vn-sec vp-logo-card" style="margin-top:0">' + avatar(v, "vp-logo") + '<div><h3>Your logo</h3><p class="vn-fine">Shown with your company on VendorNet. A square PNG or JPG works best.</p>' +
        '<div class="vn-acts"><label class="vn-btn sm" for="pLogo">' + (v.logo ? "Change logo" : "Upload logo") + '</label><input type="file" id="pLogo" accept="image/png,image/jpeg,image/webp" hidden>' + (v.logo ? '<button type="button" class="vn-btn sm ghost" data-act="rmlogo">Remove</button>' : "") + "</div></div></section>" +
      '<section class="vn-sec" id="pDetails" style="margin-top:0"></section></div>';
    details();
    $("#pLogo").addEventListener("change", function () { var file = this.files && this.files[0]; if (file) logo(file); });
  }
  function details() {
    var v = S.home.vendor, el = $("#pDetails"); if (!el) return;
    if (!S.editing) {
      var rows = [["Contact", v.contact], ["Email", v.email], ["Phone", v.phone], ["Website", v.website], ["Based in", v.base], ["States you operate in", v.states.map(function (s) { return NAMES[s] || s; }).join(", ")],
        ["Cities you cover", v.cities], ["Trucks", v.trucks], ["Rates", [v.rateHour ? money(v.rateHour) + " an hour" : "", v.rateDay ? money(v.rateDay) + " a day" : ""].filter(Boolean).join(" · ")], ["About your rates", v.rateNotes],
        ["Google Calendar", v.calendarId ? v.calendarId + (v.calendarOk ? " · connected" : " · not connected") : "Not connected"]];
      el.innerHTML = '<h3>Your company, trucks and rates <button type="button" class="vn-btn sm" data-act="edit">Edit</button></h3><p class="vn-fine">AOTC sees these when choosing a partner for a campaign.</p>' +
        '<dl class="vp-dl wide">' + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + (r[1] ? esc(r[1]) : '<span class="vn-fine">Not set</span>') + "</dd>"; }).join("") + "</dl>";
      return;
    }
    el.innerHTML = '<h3>Edit your company, trucks and rates</h3>' +
      '<div class="vn-grid2">' + f("eCo", "Company", v.company) + f("eName", "Your name", v.contact) + f("eEm", "Email (requests come here)", v.email, "email") + f("ePh", "Phone", v.phone, "tel") + "</div>" +
      '<div class="vn-grid2">' + f("eWeb", "Website", v.website, "url") + f("eBase", "Where your trucks are based", v.base) + "</div>" +
      '<label class="vn-l">States you operate in</label>' + statesPicker(v.states) + f("eCities", "Cities you cover", v.cities) +
      '<div class="vn-grid3">' + f("eTrucks", "Your trucks", v.trucks) + f("eHr", "Rate per hour ($)", v.rateHour, "number") + f("eDay", "Rate per day ($)", v.rateDay, "number") + "</div>" + f("eRateN", "Anything about your rates", v.rateNotes) +
      f("eCal", "Your Google Calendar (shared with AOTC: &ldquo;Make changes to events&rdquo;)", v.calendarId, "email") + '<p class="vn-fine">Shared with: ' + esc(S.shareTo) + "</p>" +
      f("ePw", "New password <small>(leave empty to keep it)</small>", "", "password", ' autocomplete="new-password"') +
      '<div class="vn-acts"><button type="button" class="vn-btn p" data-act="save">Save changes</button><button type="button" class="vn-btn ghost" data-act="cancel">Cancel</button><span class="vn-err" id="eErr"></span></div>';
  }
  function save() {
    var err = $("#eErr"), b = $('[data-act="save"]'), x = { company: $("#eCo").value, contact: $("#eName").value, email: $("#eEm").value, phone: $("#ePh").value, website: $("#eWeb").value, base: $("#eBase").value, states: picked(),
      cities: $("#eCities").value, trucks: $("#eTrucks").value, rateHour: $("#eHr").value, rateDay: $("#eDay").value, rateNotes: $("#eRateN").value, calendarId: $("#eCal").value,
      lat: S.home.vendor.lat, lng: S.home.vendor.lng };
    b.disabled = true; b.textContent = "Saving…";
    var go = function () { api("vSave", { vendor: x, password: $("#ePw").value || undefined }).then(function (j) { b.disabled = false; b.textContent = "Save changes"; if (!j.ok) { err.textContent = j.error || "That didn’t save."; return; } S.home.vendor = j.vendor; S.editing = false; toast("Saved."); shell(); }); };
    if (x.base !== S.home.vendor.base) geocode(x.base).then(function (g) { if (g) { x.lat = g.lat; x.lng = g.lng; } go(); }); else go();
  }
  /* the logo, shrunk in the browser to 256 px so it stays small */
  function logo(file) {
    var img = new Image(), url = URL.createObjectURL(file);
    img.onload = function () {
      var s = Math.min(1, 256 / Math.max(img.width, img.height)), c = doc.createElement("canvas"); c.width = Math.max(1, Math.round(img.width * s)); c.height = Math.max(1, Math.round(img.height * s));
      c.getContext("2d").drawImage(img, 0, 0, c.width, c.height); URL.revokeObjectURL(url);
      var data = c.toDataURL("image/png"); if (data.length > 58000) data = c.toDataURL("image/jpeg", .86); if (data.length > 58000) data = c.toDataURL("image/jpeg", .7);
      api("vSave", { logoOnly: true, logo: data }).then(function (j) { if (!j.ok) { toast(j.error || "That didn’t save."); return; } S.home.vendor = j.vendor; toast("Logo saved."); shell(); });
    };
    img.onerror = function () { toast("That file isn’t a picture we can read."); };
    img.src = url;
  }

  /* ================= clicks ================= */
  doc.addEventListener("click", function (e) {
    var t = e.target.closest("button, a[data-go], [data-go], a[data-terms]");
    var drop = $("#vpDrop");
    if (drop && !drop.hidden && !e.target.closest(".vp-menu")) closeMenu();
    if (!t) { var vm = $("#vtModal"); if (vm && !vm.hidden && e.target === vm) closeTerms(); return; }
    if (t.hasAttribute("data-terms")) { e.preventDefault(); openTerms(); return; }
    if (t.id === "vpMenuBtn") { if ($("#vpDrop").hidden) openMenu(); else closeMenu(); return; }
    if (t.hasAttribute("data-tab")) { S.tab = t.getAttribute("data-tab"); welcome(); return; }
    if (t.hasAttribute("data-st")) { t.setAttribute("aria-pressed", t.getAttribute("aria-pressed") !== "true"); return; }
    if (t.hasAttribute("data-go")) { e.preventDefault(); go(t.getAttribute("data-go")); return; }
    if (t.hasAttribute("data-review")) { S.pick = t.getAttribute("data-review"); var q = S.home.inquiries.filter(function (x) { return x.id === S.pick; })[0]; if (q && q.startDate) S.month = q.startDate.slice(0, 7); go("calendar"); return; }
    if (t.hasAttribute("data-pick")) { S.pick = t.getAttribute("data-pick"); $$(".vp-chip").forEach(function (c) { c.classList.toggle("on", c.getAttribute("data-pick") === S.pick); }); side(); var sd = $("#vpSide"); if (sd && innerWidth < 1000) sd.scrollIntoView({ behavior: "smooth", block: "start" }); return; }
    if (t.hasAttribute("data-mo")) { var k = +t.getAttribute("data-mo"); if (!k) S.month = today().slice(0, 7); else { var p = S.month.split("-"), d = new Date(+p[0], +p[1] - 1 + k, 1); S.month = d.getFullYear() + "-" + pad(d.getMonth() + 1); } calendarPage($("#vpMain")); return; }
    if (t.hasAttribute("data-ans")) {
      var id = t.getAttribute("data-id"), yes = t.getAttribute("data-ans") === "accept", note = ($("#pNote") || {}).value || "";
      if (!yes && !confirm("Decline this request?")) return;
      $$("[data-ans]").forEach(function (b) { b.disabled = true; }); t.textContent = yes ? "Adding it to your calendar…" : "Declining…";
      api("vRespond", { id: id, answer: t.getAttribute("data-ans"), note: note }).then(function (j) {
        if (!j.ok && j.terms) { termsGate("Accept the current Partner Service Terms, then answer the request again."); return; }
        if (!j.ok) { $$("[data-ans]").forEach(function (b) { b.disabled = false; }); t.textContent = yes ? "Accept" : "Decline"; toast(j.error || "That didn’t go through."); return; }
        toast(yes ? (j.events ? "Accepted. " + j.events + " event" + (j.events > 1 ? "s are" : " is") + " on your Google Calendar, and the details are in your email." : "Accepted. The details are in your email." + (j.calNote ? " (Calendar: " + j.calNote + ")" : "")) : "Declined. Thanks for letting us know.", 7000);
        S.busy = {}; home(true);
      });
      return;
    }
    var a = t.getAttribute("data-act");
    if (a === "terms") { openTerms(); return; }
    if (a === "connectcal") { openConnect(); return; }
    if (a === "connect") { connect(t); return; }
    if (a === "closeterms") { closeTerms(); return; }
    if (a === "howcal") { var hw = $("#pHow"); if (hw) hw.hidden = !hw.hidden; return; }
    if (a === "acceptterms") {
      if (!$("#gTerms").checked) { $("#gErr").textContent = "Tick the box to accept the Partner Service Terms."; $("#gTermsL").classList.add("bad"); return; }
      t.disabled = true; api("vTerms", { terms: true }).then(function (j) { t.disabled = false; if (!j.ok) { $("#gErr").textContent = j.error || "That didn’t save."; return; } S.home.vendor = j.vendor; toast("Thank you. Welcome to your portal."); shell(); });
      return;
    }
    if (a === "out") { S.token = null; lput(KEY, null); S.home = null; S.tab = "signin"; S.busy = {}; S.month = null; S.pick = ""; S.view = "overview"; S.justJoined = false; try { history.replaceState(null, "", location.pathname + location.search); } catch (x) {} welcome(); }
    else if (a === "refresh") { closeMenu(); S.busy = {}; home(true).then(function () { toast("Up to date."); }); }
    else if (a === "save") save();
    else if (a === "edit") { S.editing = true; details(); }
    else if (a === "cancel") { S.editing = false; details(); }
    else if (a === "rmlogo") { api("vSave", { logoOnly: true, logo: "" }).then(function (j) { if (j.ok) { S.home.vendor = j.vendor; shell(); } }); }
    else if (a === "copyref") { var r = $("#pRef"); (navigator.clipboard ? navigator.clipboard.writeText(r.value) : Promise.reject()).then(function () { toast("Copied."); }, function () { r.select(); doc.execCommand("copy"); toast("Copied."); }); }
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") { var vm = $("#vtModal"); if (vm && !vm.hidden) { closeTerms(); return; } var d = $("#vpDrop"); if (d && !d.hidden) { closeMenu(); $("#vpMenuBtn").focus(); } } });
  window.addEventListener("hashchange", function () {
    var h = location.hash.slice(1), r = (h.match(/req=([\w-]+)/) || [])[1];
    if (h === "terms") { openTerms(); return; }
    if (r && S.home) { S.focus = r; go("calendar"); return; }   // an email's link while the portal is already open
    if (S.home && VIEWS.some(function (x) { return x[0] === h; }) && h !== S.view) go(h);
  });

  var h0 = location.hash.slice(1); if (VIEWS.some(function (x) { return x[0] === h0; })) S.view = h0;
  if (S.focus) S.view = "calendar";
  if (S.token) home(); else { S.tab = S.focus ? "signin" : "join"; welcome(); }
  if (h0 === "terms") setTimeout(openTerms, 300);   // the link in AOTC's emails
})();
