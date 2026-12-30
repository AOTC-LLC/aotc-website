/* AOTC VendorNet (vendornet.html): AOTC's partner network, for AOTC eyes only.
   - Requests: every booking-form request and console quote lands here as "New" (nothing goes to a vendor by itself).
     Open one: everything is editable; the vendors who work that state (or within reach) are listed with their calendar
     availability for the dates and their rate; tick one or more, set the fee AOTC pays, press Send: each gets an email
     (cc info@) and the job moves to Sent. Accepted (by the partner in their portal, or marked here) moves it to Pending;
     then Closed or Abandoned.
   - Network: a map of the US. Click any state (anywhere on the map) to see who operates there; pins are home bases.
     Add vendors by hand (the big networks that won't share a calendar), edit anyone, invite them to the portal.
   Talks to the AOTC Apps Script (assets/crm-config.js; dev/sales-crm/Code.js, VendorNet section). Signs in with any rep's
   password or the admin password (a console session in this tab is reused). On localhost it runs the browser mock
   (dev/sales-crm/mock.js): nothing reaches Google; demo passwords are "demo". */
(function () {
  "use strict";
  var doc = document, host = doc.getElementById("vn"), me = doc.currentScript;
  var ROOT = me && me.src ? me.src.replace(/assets\/vendornet\.js(\?.*)?$/, "") : "";
  var PHONE = !!(window.matchMedia && matchMedia("(pointer: coarse)").matches);   // on a phone, "Text them from my phone" starts ticked
  var API = String(window.AOTC_CRM_URL || "").trim();
  var LOCAL = /^(localhost|127\.0\.0\.1|\[::1\])$/.test(location.hostname);
  var DEMO = LOCAL && !/[?&]live=1/.test(location.search);
  var REPS = DEMO ? [["demo", "Jordan Demo"]] : [["xavier", "Xavier J Alvarez"], ["isaiah", "Isaiah Crespo-Doherty"], ["mikell", "Mikell Everett"], ["julio", "Julio Trejo"], ["dennis", "Dennis Morson"], ["anthony", "Anthony Macias"]];
  var KEY = "aotc_vn_token", CRM = "aotc_crm_token";
  var STATUS = [["new", "New", "needs a vendor"], ["sent", "Sent", "waiting on the vendor"], ["pending", "Pending", "vendor accepted"], ["closed", "Closed", "booked or done"], ["abandoned", "Abandoned", "dropped"]];
  var SL = { new: "New", sent: "Sent", pending: "Pending", closed: "Closed", abandoned: "Abandoned", accepted: "Accepted", declined: "Declined", withdrawn: "Withdrawn", confirmed: "Confirmed", released: "Released" };
  var FIPS = { "01": "AL", "02": "AK", "04": "AZ", "05": "AR", "06": "CA", "08": "CO", "09": "CT", "10": "DE", "11": "DC", "12": "FL", "13": "GA", "15": "HI", "16": "ID", "17": "IL", "18": "IN", "19": "IA", "20": "KS",
    "21": "KY", "22": "LA", "23": "ME", "24": "MD", "25": "MA", "26": "MI", "27": "MN", "28": "MS", "29": "MO", "30": "MT", "31": "NE", "32": "NV", "33": "NH", "34": "NJ", "35": "NM", "36": "NY", "37": "NC", "38": "ND",
    "39": "OH", "40": "OK", "41": "OR", "42": "PA", "44": "RI", "45": "SC", "46": "SD", "47": "TN", "48": "TX", "49": "UT", "50": "VT", "51": "VA", "53": "WA", "54": "WV", "55": "WI", "56": "WY" };
  var NAMES = { AL: "Alabama", AK: "Alaska", AZ: "Arizona", AR: "Arkansas", CA: "California", CO: "Colorado", CT: "Connecticut", DE: "Delaware", DC: "District of Columbia", FL: "Florida", GA: "Georgia", HI: "Hawaii",
    ID: "Idaho", IL: "Illinois", IN: "Indiana", IA: "Iowa", KS: "Kansas", KY: "Kentucky", LA: "Louisiana", ME: "Maine", MD: "Maryland", MA: "Massachusetts", MI: "Michigan", MN: "Minnesota", MS: "Mississippi",
    MO: "Missouri", MT: "Montana", NE: "Nebraska", NV: "Nevada", NH: "New Hampshire", NJ: "New Jersey", NM: "New Mexico", NY: "New York", NC: "North Carolina", ND: "North Dakota", OH: "Ohio", OK: "Oklahoma",
    OR: "Oregon", PA: "Pennsylvania", RI: "Rhode Island", SC: "South Carolina", SD: "South Dakota", TN: "Tennessee", TX: "Texas", UT: "Utah", VT: "Vermont", VA: "Virginia", WA: "Washington", WV: "West Virginia",
    WI: "Wisconsin", WY: "Wyoming" };
  var CODES = Object.keys(NAMES).sort();
  var S = { token: sget(KEY) || sget(CRM), data: null, view: sget("aotc_vn_view") || "requests", filter: "new", q: "", vq: "", state: null, avail: {}, map: null, layers: null, sheet: null };

  /* ================= helpers ================= */
  function $(s, r) { return (r || doc).querySelector(s); }
  function $$(s, r) { return Array.prototype.slice.call((r || doc).querySelectorAll(s)); }
  function sget(k) { try { return sessionStorage.getItem(k); } catch (e) { return null; } }
  function sput(k, v) { try { if (v == null) sessionStorage.removeItem(k); else sessionStorage.setItem(k, v); } catch (e) {} }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function money(n) { return n === "" || n == null || isNaN(+n) ? "" : "$" + Math.round(+n).toLocaleString("en-US"); }
  function ago(ms) { var m = Math.round((Date.now() - ms) / 6e4); return m < 1 ? "just now" : m < 60 ? m + " min ago" : m < 1440 ? Math.round(m / 60) + " h ago" : new Date(ms).toLocaleDateString("en-US", { month: "short", day: "numeric" }); }
  function day(s) { var p = String(s || "").split("-"); return p.length === 3 ? new Date(+p[0], +p[1] - 1, +p[2]) : null; }
  function fmtDay(d) { return d.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }); }
  function span(a, b) { var x = day(a), y = day(b) || x; if (!x) return ""; if (+y === +x) return fmtDay(x) + ", " + x.getFullYear(); return fmtDay(x) + " – " + fmtDay(y) + ", " + y.getFullYear(); }
  function nDays(a, b) { var x = day(a), y = day(b) || x; return x ? Math.max(1, Math.round((y - x) / 864e5) + 1) : 0; }
  function miles(a, b, c, d) { if (a == null || c == null) return null; var R = 3959, r = Math.PI / 180, x = (d - b) * r * Math.cos((a + c) / 2 * r), y = (c - a) * r; return Math.sqrt(x * x + y * y) * R; }
  var toastEl, toastT;
  function toast(msg, ms) { if (!toastEl) { toastEl = doc.createElement("div"); toastEl.className = "vn-toast"; toastEl.setAttribute("role", "status"); doc.body.appendChild(toastEl); } toastEl.textContent = msg; toastEl.classList.add("on"); clearTimeout(toastT); toastT = setTimeout(function () { toastEl.classList.remove("on"); }, ms || 3600); }

  var mock = null;
  function load(src) { return new Promise(function (ok, no) { var s = doc.createElement("script"); s.src = src; s.onload = ok; s.onerror = no; doc.head.appendChild(s); }); }
  function api(action, data) {
    var req = Object.assign({ action: action, token: S.token || "" }, data || {}), p;
    if (/^vn(Send|Decide|Invite)$/.test(action)) try { var g = JSON.parse(localStorage.getItem("aotc_sign_v1")); if (g && g.text) { req.signId = g.id; req.sign = g.text; } } catch (e) {}   // the rep's own signature, from their Settings in the console
    if (DEMO) { mock = mock || load(ROOT + "dev/sales-crm/mock.js").then(function () { return load(ROOT + "dev/sales-crm/Code.js"); }); p = mock.then(function () { return new Promise(function (ok) { setTimeout(function () { ok(JSON.parse(JSON.stringify(window.handle_(req)))); }, 160); }); }); }
    else p = fetch(API, { method: "POST", body: JSON.stringify(req) }).then(function (r) { if (!r.ok) throw new Error("HTTP " + r.status); return r.json(); });
    return p.then(function (j) { j = j || {}; if (j.signin && action !== "login") { S.token = null; sput(KEY, null); signin(j.error); } return j; },
      function () { return { ok: false, error: "Couldn’t reach VendorNet. Check the connection and try again." }; });
  }
  /* a city or address -> point and state (OpenStreetMap's Nominatim, one look-up per press) */
  function geocode(q) {
    return fetch("https://nominatim.openstreetmap.org/search?format=jsonv2&addressdetails=1&countrycodes=us&limit=1&q=" + encodeURIComponent(q), { headers: { Accept: "application/json" } })
      .then(function (r) { return r.json(); }).then(function (l) {
        var x = l && l[0]; if (!x) return null;
        var iso = (x.address && x.address["ISO3166-2-lvl4"]) || "", st = iso.replace(/^US-/, "");
        return { lat: +(+x.lat).toFixed(5), lng: +(+x.lon).toFixed(5), state: NAMES[st] ? st : "", label: x.display_name };
      }).catch(function () { return null; });
  }

  /* ================= sign in ================= */
  function signin(msg) {
    closeSheet();
    host.innerHTML = '<div class="vn-center"><div class="vn-card vn-login"><img class="vn-logo" src="' + ROOT + 'aotc_final.gif" alt="AOTC"><h2 class="vn-ttl">VendorNet</h2>' +
      '<p class="vn-sub">AOTC&rsquo;s partner network: booking requests, every vendor, their availability. AOTC staff only.</p>' +
      (API || DEMO ? '<label class="vn-l" for="vWho">Who&rsquo;s signing in?</label><select class="vn-in" id="vWho">' + REPS.map(function (r) { return '<option value="' + r[0] + '">' + esc(r[1]) + "</option>"; }).join("") + '<option value="admin">AOTC admin</option></select>' +
        '<label class="vn-l" for="vPw">Password</label><input class="vn-in" type="password" id="vPw" autocomplete="current-password" autocapitalize="off" spellcheck="false">' +
        '<button type="button" class="vn-btn p wide" id="vGo" style="margin-top:18px">Open VendorNet</button>'
        : '<p class="vn-warn">VendorNet isn&rsquo;t connected yet: assets/crm-config.js has no Apps Script address.</p>') +
      '<p class="vn-err" id="vErr" role="alert">' + esc(msg || "") + "</p>" + (DEMO ? '<p class="vn-demo">Local demo: every password is <b>demo</b>. Nothing here reaches Google or emails anyone.</p>' : "") +
      '<p class="vn-fine" style="margin-top:12px"><a href="' + ROOT + 'book.html" target="_top">&#8249; Sales console</a> &nbsp;·&nbsp; <a href="' + ROOT + 'admin.html">Admin data viewer</a></p></div></div>';
    var pw = $("#vPw"); if (!pw) return;
    var last = sget("aotc_vn_who") || (localStorage.getItem && (function () { try { return localStorage.getItem("aotc_crm_last"); } catch (e) { return ""; } })()); if (last && $('#vWho option[value="' + last + '"]')) $("#vWho").value = last;
    setTimeout(function () { pw.focus(); }, 60);
    function go() {
      var b = $("#vGo"); if (b.disabled) return; b.disabled = true; b.textContent = "Opening…";
      api("login", { rep: $("#vWho").value, password: pw.value }).then(function (j) {
        b.disabled = false; b.textContent = "Open VendorNet";
        if (!j.ok) { $("#vErr").textContent = j.error || "That didn’t work."; pw.select(); return; }
        S.token = j.token; sput(KEY, j.token); sput("aotc_vn_who", $("#vWho").value); refresh();
      });
    }
    $("#vGo").addEventListener("click", go);
    pw.addEventListener("keydown", function (e) { if (e.key === "Enter") go(); });
  }

  /* ================= data ================= */
  /* quiet: no "Opening" screen; reopen: redraw the open job (after an action on it). The 90-second check-in does neither,
     so ticks, fees and notes in an open job are never wiped, and the map keeps its place. */
  function refresh(quiet, reopen) {
    if (!S.token) { signin(); return Promise.resolve(); }
    if (!S.data && !quiet) host.innerHTML = '<div class="vn-center"><p class="vn-sub">Opening VendorNet&hellip;</p></div>';
    return api("vnState").then(function (j) {
      if (!j.ok) { if (!j.signin) toast(j.error || "VendorNet didn’t answer."); return; }
      S.data = j;   // join requests ("requested") wait apart from the network until AOTC adds them
      S.data.requests = (j.vendors || []).filter(function (v) { return v.status === "requested"; }); S.data.vendors = (j.vendors || []).filter(function (v) { return v.status !== "requested"; });
      if (quiet && !reopen && S.view === "network" && S.map) { pins(); sideList(); } else paint();
      if (reopen && S.sheet && S.sheet.kind === "job") { var jb = jobById(S.sheet.id); if (jb) openJob(jb.id, true); }
    });
  }
  function jobById(id) { return (S.data.jobs || []).filter(function (j) { return j.id === String(id); })[0]; }
  function venById(id) { return (S.data.vendors || []).concat(S.data.requests || []).filter(function (v) { return v.id === String(id); })[0]; }
  function inqFor(jobId) { return (S.data.inquiries || []).filter(function (q) { return q.jobId === String(jobId); }); }
  function operates(v, st) { return st && (v.states.indexOf(st) >= 0 || stateOfBase(v) === st); }
  function stateOfBase(v) { var m = String(v.base || "").match(/,\s*([A-Z]{2})\b/); return m ? m[1] : ""; }

  /* ================= the page ================= */
  function paint() {
    var d = S.data, counts = {}; STATUS.forEach(function (s) { counts[s[0]] = 0; }); d.jobs.forEach(function (j) { counts[j.status] = (counts[j.status] || 0) + 1; });
    var who = sget("aotc_vn_who"), whoName = who === "admin" ? "AOTC admin" : ((REPS.filter(function (r) { return r[0] === who; })[0] || [])[1] || "AOTC");
    host.innerHTML = '<div class="vn-wrap">' +
      '<div class="vn-top"><div class="vn-brand"><img src="' + ROOT + 'aotc_final.gif" alt="AOTC"><div><b>VendorNet</b><small>' + d.vendors.length + " partners · " + esc(whoName) + "</small></div></div>" +
      '<div class="vn-top-r"><div class="vn-seg" role="group" aria-label="View"><button type="button" data-view="requests" aria-pressed="' + (S.view === "requests") + '">Requests' + (counts.new ? "<i>" + counts.new + "</i>" : "") + '</button>' +
      '<button type="button" data-view="network" aria-pressed="' + (S.view === "network") + '">Network map' + (d.requests.length ? "<i>" + d.requests.length + "</i>" : "") + "</button></div>" +
      '<button type="button" class="vn-btn sm" data-act="newjob">+ New request</button><button type="button" class="vn-btn sm" data-act="newven">+ Add vendor</button>' +
      '<a class="vn-btn sm ghost" href="' + ROOT + 'book.html" target="_top">Sales console</a><button type="button" class="vn-btn sm ghost" data-act="out">Sign out</button></div></div>' +
      '<div id="vnBody"></div></div>';
    if (S.view === "network") paintNetwork(); else paintRequests(counts);
  }

  /* ---------- requests ---------- */
  function paintRequests(counts) {
    var d = S.data, q = S.q.toLowerCase();
    var list = d.jobs.filter(function (j) { return S.filter === "all" || j.status === S.filter; }).filter(function (j) {
      return !q || [j.client, j.company, j.city, j.state, j.location, j.email, j.phone, j.referral, j.partner, j.service].join(" ").toLowerCase().indexOf(q) >= 0; });
    $("#vnBody").innerHTML = '<div class="vn-kpis">' + STATUS.map(function (s) {
      return '<button type="button" class="vn-kpi ' + s[0] + '" data-filter="' + s[0] + '" aria-pressed="' + (S.filter === s[0]) + '"><small>' + s[1] + "</small><b>" + (counts[s[0]] || 0) + "</b><span>" + s[2] + "</span></button>"; }).join("") + "</div>" +
      '<div class="vn-bar"><input class="vn-in" id="vnQ" type="search" placeholder="Search requests: client, city, referral…" value="' + esc(S.q) + '"><button type="button" class="vn-btn sm ghost" data-filter="all" aria-pressed="' + (S.filter === "all") + '">Show every status</button>' +
      '<span class="vn-fine">' + list.length + " shown · booking-form requests and console quotes arrive here as New</span></div>" +
      (list.length ? '<div class="vn-jobs">' + list.map(jobCard).join("") + "</div>" : '<div class="vn-empty">' + (S.filter === "new" ? "Nothing waiting. New booking-form requests and console quotes show up here." : "Nothing here.") + "</div>");
    var inp = $("#vnQ"); inp.addEventListener("input", function () { S.q = inp.value; var pos = inp.selectionStart; paintRequests(counts); var n = $("#vnQ"); n.focus(); try { n.setSelectionRange(pos, pos); } catch (e) {} });
  }
  function jobCard(j) {
    var sent = inqFor(j.id), acc = sent.filter(function (q) { return q.status === "accepted" || q.status === "confirmed"; });
    var when = j.startDate ? span(j.startDate, j.endDate) : j.dates;
    return '<button type="button" class="vn-job' + (S.sheet && S.sheet.id === j.id ? " on" : "") + '" data-job="' + esc(j.id) + '"><div class="vn-job-h"><div><b>' + esc(j.company || j.client || "New request") + "</b><small>" + esc([j.client && j.company ? j.client : "", j.service].filter(Boolean).join(" · ") || "&nbsp;") + "</small></div>" +
      '<span class="vn-pill ' + esc(j.status) + '">' + esc(SL[j.status] || j.status) + "</span></div>" +
      '<div class="vn-job-m">' + [j.city || j.location ? "<span>" + esc(j.city || j.location) + "</span>" : "", when ? "<span>" + esc(when) + "</span>" : "", j.budget ? "<span>" + esc(j.budget) + "</span>" : ""].join("") + "</div>" +
      (j.referral ? '<div class="vn-job-m"><span>Heard via: ' + esc(j.referral + (j.partner ? " (" + j.partner + ")" : "")) + "</span></div>" : "") +
      '<div class="vn-job-f"><span>' + esc(j.source) + " · " + esc(ago(j.ts)) + "</span><span>" + (sent.length ? sent.length + " vendor" + (sent.length > 1 ? "s" : "") + " asked" + (acc.length ? " · " + acc.length + " accepted" : "") : "No vendor yet") + "</span></div>" +
      (j.gtTicket ? '<div class="vn-job-f"><span class="vn-pill gold">Golden Ticket ready</span></div>' : acc.length ? '<div class="vn-job-f"><span class="vn-pill busy">Golden Ticket not made yet</span></div>' : "") + "</button>";
  }

  /* ---------- one job: everything editable, the vendors who can do it, send ---------- */
  function field(id, label, val, type, extra) {   /* one label over one box, as one grid cell */
    if (type === "area") return '<div><label class="vn-l" for="' + id + '">' + label + '</label><textarea class="vn-in" id="' + id + '" rows="3">' + esc(val) + "</textarea></div>";
    if (type === "state") return '<div><label class="vn-l" for="' + id + '">' + label + '</label><select class="vn-in" id="' + id + '"><option value="">State…</option>' + CODES.map(function (c) { return '<option value="' + c + '"' + (c === val ? " selected" : "") + ">" + c + " · " + NAMES[c] + "</option>"; }).join("") + "</select></div>";
    return '<div><label class="vn-l" for="' + id + '">' + label + '</label><input class="vn-in" id="' + id + '" type="' + (type || "text") + '" value="' + esc(val) + '"' + (extra || "") + "></div>";
  }
  function openJob(id, keepScroll) {
    var j = jobById(id); if (!j) return;
    var top = keepScroll && $(".vn-sheet-b") ? $(".vn-sheet-b").scrollTop : 0;
    sheet("job", j.id, '<div><b>' + esc(j.company || j.client || "New request") + "</b><small>" + esc(j.source) + " · received " + esc(ago(j.ts)) + "</small></div>",
      '<div class="vn-sec"><h3>Status <small>always editable</small></h3><div class="vn-stat" style="margin-top:8px">' + STATUS.map(function (s) { return '<button type="button" data-status="' + s[0] + '" aria-pressed="' + (j.status === s[0]) + '">' + s[1] + "</button>"; }).join("") + "</div></div>" +
      '<div class="vn-sec" id="jGold"></div>' +
      '<div class="vn-sec"><h3>The client <small>never shown to vendors</small></h3><div class="vn-grid2">' + field("jClient", "Name", j.client) + field("jCompany", "Company", j.company) + field("jEmail", "Email", j.email, "email") + field("jPhone", "Phone", j.phone, "tel") +
        field("jRef", "How they heard about AOTC", j.referral) + field("jPartner", "Partner who referred them", j.partner) + "</div></div>" +
      '<div class="vn-sec"><h3>The campaign</h3><div class="vn-grid2">' + field("jService", "What they want", j.service) + field("jBudget", "Budget or quote", j.budget) + "</div>" +
        '<div class="vn-grid2">' + field("jCity", "City", j.city, "text", ' placeholder="Chicago, IL"') + field("jState", "State", j.state, "state") + "</div>" +
        field("jLoc", "Where exactly <small>(what the vendor sees)</small>", j.location || j.city, "text", ' placeholder="Wrigley Field gates, Clark & Addison"') +
        '<div class="vn-grid2">' + field("jStart", "First day", j.startDate, "date") + field("jEnd", "Last day", j.endDate, "date") + "</div>" +
        '<div class="vn-grid3">' + field("jT1", "Start time (each day)", j.startTime, "time") + field("jT2", "End time", j.endTime, "time") +
          '<div><label class="vn-l" for="jTz">Time zone</label><select class="vn-in" id="jTz">' + ZONES.map(function (z) { return '<option value="' + z[0] + '"' + ((j.tz || TZOF(j.state)) === z[0] ? " selected" : "") + ">" + z[1] + "</option>"; }).join("") + "</select></div></div>" +
        field("jDates", "Dates as the vendor reads them", j.dates || span(j.startDate, j.endDate)) + field("jDetails", "Details from the client or console", j.details, "area") + field("jNotes", "AOTC notes <small>(private)</small>", j.notes, "area") +
        '<div class="vn-acts"><button type="button" class="vn-btn sm" data-act="savejob">Save changes</button><button type="button" class="vn-btn sm ghost" data-act="locate">Find the city on the map</button><span class="vn-fine" id="jSaved"></span></div></div>' +
      '<div class="vn-sec" id="jVend"></div>' +
      '<div class="vn-sec"><h3>Already asked</h3><div class="vn-sentto" id="jSent"></div></div>' +
      '<div class="vn-sec"><h3>History</h3><p class="vn-hist">' + esc(j.history || "") + "</p></div>");
    if (top) $(".vn-sheet-b").scrollTop = top;
    $$(".vn-sheet-b input, .vn-sheet-b textarea, .vn-sheet-b select").forEach(function (el) { el.addEventListener("input", function () { S.sheet.dirty = true; if (/^(jStart|jEnd)$/.test(el.id)) { var dt = $("#jDates"); if (!dt.dataset.typed) dt.value = span($("#jStart").value, $("#jEnd").value); paintVendors(); } if (el.id === "jState") { if (!$("#jTz").dataset.typed) $("#jTz").value = TZOF(el.value); paintVendors(); } if (el.id === "jTz") el.dataset.typed = "1"; if (el.id === "jDates") el.dataset.typed = "1"; if (/^(jT1|jT2|jTz)$/.test(el.id)) sendBtn(); }); });
    paintSent(j); paintVendors(); paintGold(j);
  }
  /* the campaign in the Golden Ticket: made by itself when a vendor accepts (Code.js vnGolden_); AOTC shares the two codes */
  function paintGold(j) {
    var box = $("#jGold"); if (!box) return;
    var acc = inqFor(j.id).some(function (q) { return q.status === "accepted"; });
    if (j.gtTicket) {
      box.innerHTML = '<h3>Golden Ticket <small>ready: share these two codes</small></h3><div class="vn-gold">' +
        '<div><small>Client ticket &middot; for ' + esc(j.client || j.company || "the client") + '</small><b>' + esc(j.gtTicket) + '</b><span class="vn-gold-a"><button type="button" class="vn-btn xs" data-copy="' + esc(j.gtTicket) + '">Copy</button><button type="button" class="vn-btn xs ghost" data-copymsg="client">Copy a message for the client</button></span></div>' +
        '<div><small>Operator code &middot; for the driver</small><b>' + esc(j.gtOpcode) + '</b><span class="vn-gold-a"><button type="button" class="vn-btn xs" data-copy="' + esc(j.gtOpcode) + '">Copy</button><button type="button" class="vn-btn xs ghost" data-copymsg="driver">Copy a message for the driver</button></span></div></div>' +
        '<p class="vn-fine">The client watches the truck live and sees the street photos; the driver shares GPS and adds photos and videos. Ready since ' + esc(ago(+j.gtAt || j.updated)) + '. <a href="' + ROOT + 'route.html" target="_top">Open the Golden Ticket</a></p>';
    } else {
      box.innerHTML = "<h3>Golden Ticket</h3>" + (acc
        ? '<p class="vn-err">A vendor accepted, but the campaign isn&rsquo;t in the Golden Ticket yet' + (j.gtNote ? ": " + esc(j.gtNote) : ".") + '</p><div class="vn-acts"><button type="button" class="vn-btn sm p" data-act="golden">Make it in the Golden Ticket</button></div>'
        : '<p class="vn-fine">Made by itself when a vendor accepts: the client ticket and the driver&rsquo;s operator code show up here. <button type="button" class="vn-btn xs ghost" data-act="golden">Make it now</button></p>');
    }
  }
  function goldMsg(j, who) {
    var site = "https://adsofthecentury.net/", first = String(j.client || "").trim().split(/\s+/)[0] || "there";
    if (who === "client") return "Hi " + first + ",\n\nYour AOTC campaign is ready in the Golden Ticket: watch your truck live on the map and see photos and videos from the street as they're taken.\n\n" +
      "Go to " + site + " and press Golden Ticket, then enter your ticket:\n" + j.gtTicket + "\n\nYou can watch while it runs and for 7 days after the last route. Questions: (773) 708-1400.\n\nAOTC, LLC";
    return "Your AOTC operator code for " + (j.company || j.client || "this campaign") + (j.location ? " (" + j.location + (j.dates ? ", " + j.dates : "") + ")" : "") + ":\n" + j.gtOpcode +
      "\n\nOpen " + site + "route.html on your phone, enter the code, and press Start when the route begins. Keep the page open on screen (or use the Overland app on iPhone or GPSLogger on Android, set up from that page) so AOTC and the client see the truck live. Add photos and videos from the street with Add photos.\n\nQuestions: (773) 708-1400";
  }
  function copy(text, done) { (navigator.clipboard ? navigator.clipboard.writeText(text) : Promise.reject()).then(function () { toast(done); }, function () { prompt("Copy this:", text); }); }
  function jobForm() {
    return { client: $("#jClient").value, company: $("#jCompany").value, email: $("#jEmail").value, phone: $("#jPhone").value, referral: $("#jRef").value, partner: $("#jPartner").value,
      service: $("#jService").value, budget: $("#jBudget").value, city: $("#jCity").value, state: $("#jState").value, location: $("#jLoc").value, startDate: $("#jStart").value, endDate: $("#jEnd").value,
      startTime: $("#jT1").value, endTime: $("#jT2").value, tz: $("#jTz").value, times: timesText($("#jT1").value, $("#jT2").value, $("#jTz").value),
      dates: $("#jDates").value, details: $("#jDetails").value, notes: $("#jNotes").value };
  }
  /* each day's hours in the place's own time zone: what goes on the partner's Google Calendar when they accept */
  var ZONES = [["America/New_York", "Eastern"], ["America/Chicago", "Central"], ["America/Denver", "Mountain"], ["America/Phoenix", "Arizona (no daylight saving)"], ["America/Los_Angeles", "Pacific"], ["America/Anchorage", "Alaska"], ["Pacific/Honolulu", "Hawaii"]];
  function TZOF(st) { return { AK: "America/Anchorage", HI: "Pacific/Honolulu", AZ: "America/Phoenix", CA: "America/Los_Angeles", NV: "America/Los_Angeles", OR: "America/Los_Angeles", WA: "America/Los_Angeles",
    CO: "America/Denver", ID: "America/Denver", MT: "America/Denver", NM: "America/Denver", UT: "America/Denver", WY: "America/Denver", AL: "America/Chicago", AR: "America/Chicago", IL: "America/Chicago",
    IA: "America/Chicago", KS: "America/Chicago", LA: "America/Chicago", MN: "America/Chicago", MS: "America/Chicago", MO: "America/Chicago", NE: "America/Chicago", ND: "America/Chicago", OK: "America/Chicago",
    SD: "America/Chicago", TN: "America/Chicago", TX: "America/Chicago", WI: "America/Chicago" }[st] || "America/New_York"; }
  function clock12(hm) { if (!hm) return ""; var h = +hm.slice(0, 2), m = hm.slice(3, 5); return (h % 12 || 12) + (m === "00" ? "" : ":" + m) + (h < 12 ? " am" : " pm"); }
  function timesText(a, b, tz) { if (!a || !b) return ""; var z = (ZONES.filter(function (x) { return x[0] === tz; })[0] || [0, ""])[1].split(" ")[0]; return clock12(a) + " – " + clock12(b) + " " + z + " time"; }
  function saveJob(extra) {
    var j = jobById(S.sheet.id), f = Object.assign(jobForm(), extra || {}, { id: j.id });
    if (S.sheet.geo) { f.lat = S.sheet.geo.lat; f.lng = S.sheet.geo.lng; }
    return api("vnJob", { job: f }).then(function (r) {
      if (!r.ok) { toast(r.error || "That didn’t save."); return r; }
      S.sheet.dirty = false; var i = S.data.jobs.indexOf(j); if (i >= 0) S.data.jobs[i] = r.job; var t = $("#jSaved"); if (t) t.textContent = "Saved " + new Date().toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" });
      return r;
    });
  }
  /* who can do it: vendors who list the job's state (or are based there), then anyone within reach of the city */
  function candidates(j, st) {
    var lat = S.sheet && S.sheet.geo ? S.sheet.geo.lat : j.lat, lng = S.sheet && S.sheet.geo ? S.sheet.geo.lng : j.lng;
    return S.data.vendors.filter(function (v) { return v.status !== "paused"; }).map(function (v) {
      var mi = miles(lat, lng, v.lat, v.lng), inSt = operates(v, st), near = mi != null && mi <= Math.max(v.radius || 0, 120);
      return { v: v, mi: mi, ok: inSt || near };
    }).filter(function (x) { return x.ok; }).sort(function (a, b) { return (a.mi == null ? 9e9 : a.mi) - (b.mi == null ? 9e9 : b.mi); });
  }
  function paintVendors() {
    var box = $("#jVend"); if (!box) return;
    var j = jobById(S.sheet.id), st = $("#jState").value, a = $("#jStart").value, b = $("#jEnd").value || a, days = nDays(a, b);
    var list = candidates(j, st), asked = {}; inqFor(j.id).forEach(function (q) { if (q.status !== "withdrawn") asked[q.vendorId] = q.status; });
    var feeAll = j.fee;
    box.innerHTML = '<h3>Vendors who can do it <small>' + (st ? esc(NAMES[st] || st) : "pick the state") + (days ? " · " + days + " day" + (days > 1 ? "s" : "") : "") + "</small></h3>" +
      '<p class="vn-fine">Tick one or more, set the fee AOTC pays each, press Send. Each gets an email (cc info@), and a text if you tick &ldquo;Text them from my phone&rdquo;, with the place, dates, times, fee and your note: never the client.</p>' +
      (list.length ? '<div class="vn-picks">' + list.map(function (x) {
        var v = x.v, fee = feeAll !== "" && feeAll != null ? feeAll : v.rateDay && days ? v.rateDay * days : "";
        return '<label class="vn-pick" data-v="' + esc(v.id) + '"><input type="checkbox" data-pickv="' + esc(v.id) + '"' + (asked[v.id] ? " disabled" : "") + '><span><b>' + esc(v.company) + "</b><small>" +
          esc([v.base, x.mi != null ? Math.round(x.mi) + " mi away" : "", v.trucks].filter(Boolean).join(" · ")) + '</small><span class="vn-pills" style="display:flex;flex-wrap:wrap;gap:5px;margin-top:5px">' + availPill(v, a, b) +
          (v.rateDay || v.rateHour ? '<span class="vn-pill">' + esc([v.rateHour ? money(v.rateHour) + "/hr" : "", v.rateDay ? money(v.rateDay) + "/day" : ""].filter(Boolean).join(" · ")) + "</span>" : "") +
          (v.portal ? '<span class="vn-pill portal">Portal</span>' : '<span class="vn-pill nocal">Email/phone only</span>') + (asked[v.id] ? '<span class="vn-pill ' + esc(asked[v.id]) + '">Already ' + esc(SL[asked[v.id]] || asked[v.id]).toLowerCase() + "</span>" : "") + "</span></span>" +
          '<span class="vn-fee"><span>$</span><input class="vn-in" type="number" min="0" step="10" data-fee="' + esc(v.id) + '" value="' + esc(fee) + '" aria-label="Fee for ' + esc(v.company) + '"></span></label>';
      }).join("") + "</div>" : '<div class="vn-empty" style="margin-top:10px">No vendor lists ' + (st ? esc(NAMES[st] || st) : "this state") + ' yet. <button type="button" class="vn-btn xs" data-act="newven">Add one</button></div>') +
      '<label class="vn-l" for="jMsg">Note to the vendor <small>(optional)</small></label><textarea class="vn-in" id="jMsg" rows="2" placeholder="Rotation of 3 brands; park at the north gate 30 min before"></textarea>' +
      '<div class="vn-preview" id="jPrev"></div>' +
      // texts: from AOTC's own phone (a Text button per vendor after Send opens Messages with the request typed in), or through
      // Twilio (Code.js vnSms_) once AOTC switches it on; each goes to the US mobile number on the vendor's profile
      (S.data.smsOn ? '<label class="vn-textme"><input type="checkbox" id="jText" checked><span>Also text them from AOTC&rsquo;s texting number <small>(to the mobile number on their profile)</small></span></label>' : "") +
      '<label class="vn-textme"><input type="checkbox" id="jSmsMe"' + (!S.data.smsOn && PHONE ? " checked" : "") + '><span>Text them from my phone <small>(when you press Send, your Messages app opens with each vendor&rsquo;s text typed in, from your own number: just press send)</small></span></label>' +
      '<div class="vn-acts"><button type="button" class="vn-btn p" data-act="send" disabled>Send the request</button></div>';
    $$("[data-pickv]", box).forEach(function (c) { c.addEventListener("change", function () { c.closest(".vn-pick").classList.toggle("on", c.checked); sendBtn(); }); });
    $$("[data-fee], #jMsg", box).forEach(function (c) { c.addEventListener("input", sendBtn); });
    sendBtn(); checkAvail(list.map(function (x) { return x.v; }), a, b);
  }
  function sendBtn() {
    var n = $$("[data-pickv]:checked").length, btn = $('[data-act="send"]'); if (!btn) return;
    btn.disabled = !n; btn.textContent = n ? "Send the request to " + n + " vendor" + (n > 1 ? "s" : "") : "Send the request";
    var f = jobForm(); $("#jPrev").innerHTML = "<b>They&rsquo;ll read:</b> " + esc(f.location || f.city || "(where)") + " · " + esc(f.dates || span(f.startDate, f.endDate) || "(dates)") + (f.times ? " · " + esc(f.times) : "") + ($("#jMsg").value ? " · “" + esc($("#jMsg").value) + "”" : "");
  }
  function availPill(v, a, b) {
    if (!v.calendarId) return '<span class="vn-pill nocal">No shared calendar: ask them</span>';
    if (!a) return '<span class="vn-pill nocal">Calendar shared · pick dates</span>';
    var r = S.avail[v.id + "|" + a + "|" + b];
    if (!r) return '<span class="vn-pill nocal" data-avail="' + esc(v.id) + '">Checking calendar…</span>';
    if (!r.ok) return '<span class="vn-pill nocal">Calendar not shared (' + esc(r.error) + ")</span>";
    var busy = busyDays(r.busy, a, b), n = nDays(a, b);
    return busy.length ? '<span class="vn-pill busy">Busy ' + busy.length + " of " + n + " day" + (n > 1 ? "s" : "") + ": " + esc(busy.slice(0, 3).map(function (d) { return d.toLocaleDateString("en-US", { month: "short", day: "numeric" }); }).join(", ")) + "</span>"
      : '<span class="vn-pill free">Free ' + (n > 1 ? "all " + n + " days" : "that day") + "</span>";
  }
  function busyDays(busy, a, b) { var out = []; for (var d = day(a), e = day(b) || day(a); d <= e; d = new Date(d.getFullYear(), d.getMonth(), d.getDate() + 1)) { var s = d.getTime(), t = s + 864e5; if ((busy || []).some(function (x) { return x[0] < t && x[1] > s; })) out.push(new Date(d)); } return out; }
  function checkAvail(vs, a, b) {
    if (!a) return; var need = vs.filter(function (v) { return v.calendarId && !S.avail[v.id + "|" + a + "|" + b]; }); if (!need.length) return;
    var s = day(a).getTime(), e = (day(b) || day(a)).getTime() + 864e5;
    api("vnAvail", { ids: need.map(function (v) { return v.id; }), start: s, end: e }).then(function (r) {
      need.forEach(function (v) { S.avail[v.id + "|" + a + "|" + b] = r.ok ? (r.avail[v.id] || { ok: false, error: "notFound" }) : { ok: false, error: "no answer" }; });
      if (S.sheet && S.sheet.kind === "job" && $("#jStart") && $("#jStart").value === a && ($("#jEnd").value || a) === b) {   // still the dates on screen: repaint only the pills, so ticks and fees stay
        need.forEach(function (v) { var el = $('[data-avail="' + v.id + '"]'); if (el) el.outerHTML = availPill(v, a, b); });
      }
    });
  }
  /* texts from AOTC's own phone: an sms: link opens the Messages app with the vendor's number and the text typed in; AOTC presses send */
  function smsHref(to, body) { return "sms:" + to + "?&body=" + encodeURIComponent(body); }   // "?&" works on both iPhone and Android
  function mobile(s) { var d = String(s || "").replace(/\D/g, ""); if (d.length === 11 && d.charAt(0) === "1") d = d.slice(1); return d.length === 10 && /^[2-9]/.test(d) ? "+1" + d : ""; }
  // "Text reminder" (vendor profile, and next to each vendor under Already asked): the Apps Script writes it (vnText): their
  // set-your-password link until they join, plus every request still waiting on them; Messages opens with it typed in
  function textReminder(btn, vid, inq) {
    btn.disabled = true; var was = btn.textContent; btn.textContent = "Writing the text…";
    api("vnText", { id: vid, inq: inq || "" }).then(function (r) {
      btn.disabled = false; btn.textContent = was;
      if (!r.ok) { toast(r.error || "That didn’t work.", 7000); return; }
      var a = doc.createElement("a"); a.className = btn.className; a.href = smsHref(r.to, r.body); a.textContent = "Open in Messages"; a.title = "Opens your Messages app with the reminder typed in";
      btn.parentNode.replaceChild(a, btn);   // if the phone didn't open Messages by itself, tapping this does
      smsQ = [r]; nextText();
    });
  }
  // "Text them from my phone": the moment the request is sent (email and all), Messages opens with the first vendor's text;
  // each time AOTC comes back to VendorNet, the next vendor's text opens, so every vendor gets their own text
  var smsQ = [], smsWait = false;
  function nextText(lead) {
    var x = smsQ.shift(); if (!x) return;
    toast((lead || "") + "Texting " + x.company + " from your phone: press send in Messages." + (smsQ.length ? " Then come back here for the next one (" + smsQ.length + " more)." : ""), 8000);
    var left = false, mark = function () { left = true; };
    window.addEventListener("blur", mark); smsWait = true;
    location.href = smsHref(x.to, x.body);
    setTimeout(function () { window.removeEventListener("blur", mark); if (!left && !doc.hidden) { smsQ = []; smsWait = false; toast("Your Messages app didn’t open from here. Use the Text reminder button (in the vendor’s profile, or next to them under Already asked).", 9000); } }, 2500);
  }
  function backFromMessages() { if (smsWait && !doc.hidden) { smsWait = false; if (smsQ.length) setTimeout(nextText, 700); } }
  doc.addEventListener("visibilitychange", backFromMessages); window.addEventListener("focus", backFromMessages);
  function paintSent(j) {
    var box = $("#jSent"), l = inqFor(j.id);
    box.innerHTML = (l.length ? l.map(function (q) {
      var v = venById(q.vendorId) || { company: "(removed vendor)" }, ne = q.events ? String(q.events).split(",").length : 0;
      var cal = q.status === "accepted" || q.status === "confirmed" ? (ne ? " · on their calendar (" + ne + " day" + (ne > 1 ? "s" : "") + ")" : q.calNote ? " · not on their calendar: " + q.calNote : "") : "";
      var dec = q.decidedAt ? " · " + (q.status === "confirmed" ? "confirmed" : "released") + " " + ago(+q.decidedAt) + (q.decidedBy ? " by " + q.decidedBy : "") : "";
      return '<div class="vn-q ' + esc(q.status) + '"><span><b>' + esc(v.company) + '</b> <span class="vn-fine">' + esc(money(q.fee)) + " · sent " + esc(ago(q.ts)) + " by " + esc(q.sentBy) + (q.reply ? " · “" + esc(q.reply) + "”" : "") + esc(cal) + esc(dec) + '</span></span><span style="display:flex;gap:6px;align-items:center;flex-wrap:wrap"><span class="vn-pill ' + esc(q.status) + '">' + esc(SL[q.status] || q.status) + "</span>" +
        // first come, first served: AOTC awards the route right here (Confirm) or gives it back (Reject), each by email
        (q.status === "accepted" ? '<button type="button" class="vn-btn xs p" data-act="decide" data-d="confirm" data-q="' + esc(q.id) + '">Confirm the route</button><button type="button" class="vn-btn xs ghost" data-act="decide" data-d="release" data-q="' + esc(q.id) + '">Reject</button>' : "") +
        (q.status === "confirmed" ? '<button type="button" class="vn-btn xs ghost" data-act="decide" data-d="release" data-q="' + esc(q.id) + '">Release them</button>' : "") +
        (q.status === "sent" ? '<button type="button" class="vn-btn xs" data-inq="' + esc(q.id) + '" data-to="accepted">They said yes</button><button type="button" class="vn-btn xs ghost" data-inq="' + esc(q.id) + '" data-to="declined">They said no</button><button type="button" class="vn-btn xs ghost" data-inq="' + esc(q.id) + '" data-to="withdrawn">Withdraw</button>' : "") +
        ((q.status === "sent" || q.status === "accepted" || q.status === "confirmed") && mobile(v.phone) ? '<button type="button" class="vn-btn xs ghost" data-act="textrem" data-vid="' + esc(v.id) + '" data-q="' + esc(q.id) + '" title="Opens your Messages app with a reminder typed in">Text reminder</button>' : "") + "</span></div>";
    }).join("") : '<p class="vn-fine">No vendor has been asked yet.</p>');
  }
  /* Confirm the route with a vendor who accepted (they get "Confirmed: the route is yours", with the operator code), and by
     default release everyone else still on the request; or Reject / Release one vendor (a friendly "it went to another
     partner, more work soon" email, and it comes off their calendar). */
  function decide(btn, qid, d) {
    var q = (S.data.inquiries || []).filter(function (x) { return x.id === qid; })[0]; if (!q) return;
    var v = venById(q.vendorId) || { company: "this vendor" };
    var others = (S.data.inquiries || []).filter(function (x) { return x.jobId === q.jobId && x.id !== q.id && (x.status === "sent" || x.status === "accepted"); });
    var releaseOthers = true;
    if (d === "confirm") {
      if (!confirm("Confirm the route with " + v.company + "?\n\nThey get an email right away: the route is theirs (with the operator code for the live route).")) return;
      if (others.length) releaseOthers = confirm("Release the other " + others.length + " vendor" + (others.length > 1 ? "s" : "") + " on this request?\n\n" + others.map(function (x) { return "• " + ((venById(x.vendorId) || {}).company || "vendor"); }).join("\n") +
        "\n\nThey get a friendly email: it went to another partner, more work soon.\nPress Cancel to keep them on the request.");
    } else if (!confirm((q.status === "confirmed" ? "Release " : "Reject ") + v.company + " for this route?\n\nThey get a friendly email: it went to another partner, and AOTC looks forward to sending them more work soon. It comes off their calendar.")) return;
    btn.disabled = true; var was = btn.textContent; btn.textContent = d === "confirm" ? "Confirming…" : "Sending…";
    api("vnDecide", { id: qid, decision: d, releaseOthers: releaseOthers }).then(function (r) {
      btn.disabled = false; btn.textContent = was;
      if (!r.ok) { toast(r.error || "That didn’t save.", 7000); return; }
      toast(d === "confirm" ? "Confirmed with " + v.company + (r.emailed === false || r.emailError ? " (the email didn’t send: " + (r.emailError || "") + ")" : ": they’re emailed") + "." + (r.released && r.released.length ? " Released: " + r.released.join(", ") + "." : "")
        : v.company + " released and emailed.", 8000);
      refresh(true, true);
    });
  }
  /* everything this vendor entered, for AOTC's records (Code.js VendorLog): never a password, which nobody can read */
  function showLog(btn) {
    var box = $("#vLog"); if (!box) return; btn.disabled = true; btn.textContent = "Loading the record…";
    api("vnVLog", { id: S.sheet.id }).then(function (r) {
      if (!r.ok) { btn.disabled = false; btn.textContent = "Show the record"; toast(r.error || "The record didn’t load."); return; }
      box.innerHTML = r.log.length ? '<p class="vn-fine">' + r.total + " entr" + (r.total === 1 ? "y" : "ies") + (r.total > r.log.length ? " (newest " + r.log.length + " shown; all of them are in the VendorLog tab of the VendorNet sheet)" : ", also kept in the VendorLog tab of the VendorNet sheet") + '.</p><div class="vn-log">' +
        r.log.map(function (x) { return "<div><small>" + esc(x.when) + "</small><b>" + esc(x.action) + "</b>" + (x.by ? '<span class="vn-fine">by ' + esc(x.by) + "</span>" : "") + (x.details ? "<p>" + esc(x.details) + "</p>" : "") + "</div>"; }).join("") + "</div>"
        : '<p class="vn-fine">Nothing recorded yet. From now on, everything they enter is kept here (and in the VendorLog tab of the VendorNet sheet).</p>';
    });
  }
  function send() {
    var picks = $$("[data-pickv]:checked").map(function (c) { var id = c.getAttribute("data-pickv"), fee = $('[data-fee="' + id + '"]').value; return { vendorId: id, fee: fee }; });
    var f = jobForm(); if (!f.location && f.city) f.location = f.city; if (!f.dates) f.dates = span(f.startDate, f.endDate);
    if (!f.location || !f.dates) { toast("Fill in where and the dates first."); ($("#jLoc").value ? $("#jStart") : $("#jLoc")).focus(); return; }
    if (!f.startDate || !f.startTime || !f.endTime) { toast("Add the first day and the start and end times: they go on the partner's calendar when they accept."); (!f.startDate ? $("#jStart") : !f.startTime ? $("#jT1") : $("#jT2")).focus(); return; }
    var btn = $('[data-act="send"]'); btn.disabled = true; btn.textContent = "Sending…";
    saveJob({ location: f.location, dates: f.dates }).then(function (r) {
      if (!r.ok) { sendBtn(); return; }
      return api("vnSend", { jobId: S.sheet.id, sends: picks, location: f.location, dates: f.dates, times: f.times, startDate: f.startDate, endDate: f.endDate, startTime: f.startTime, endTime: f.endTime, tz: f.tz, message: $("#jMsg").value, text: !!($("#jText") && $("#jText").checked), phone: !!($("#jSmsMe") && $("#jSmsMe").checked) }).then(function (s) {
        if (!s.ok) { toast(s.error || "That didn’t send."); sendBtn(); return; }
        var msg = ("Sent to " + s.sent.join(", ") + ((s.texted || []).length ? ". Texted: " + s.texted.join(", ") : "") + (s.skipped.length ? ". Not sent: " + s.skipped.join(", ") : "") + ".").replace(/\.\./g, ".");
        smsQ = (s.phone || []).slice(); if (smsQ.length) nextText(msg + " "); else toast(msg, 7000);
        refresh(true, true);
      });
    });
  }

  /* ---------- the network map ---------- */
  var TOPO = null;
  function states() {
    if (TOPO) return TOPO;
    TOPO = fetch("https://cdn.jsdelivr.net/npm/us-atlas@3.0.1/states-10m.json").then(function (r) { return r.json(); }).then(function (t) { return topoFeatures(t, "states"); }).catch(function () { return []; });
    return TOPO;
  }
  /* TopoJSON -> GeoJSON polygons (enough of the format for us-atlas: quantized, delta-encoded arcs) */
  function topoFeatures(t, name) {
    var tf = t.transform, arcs = t.arcs.map(function (arc) { var x = 0, y = 0; return arc.map(function (p) { x += p[0]; y += p[1]; return tf ? [x * tf.scale[0] + tf.translate[0], y * tf.scale[1] + tf.translate[1]] : [p[0], p[1]]; }); });
    function ring(idx) { var pts = []; idx.forEach(function (i, k) { var a = i < 0 ? arcs[~i].slice().reverse() : arcs[i]; pts = pts.concat(k ? a.slice(1) : a); }); return pts; }
    return t.objects[name].geometries.map(function (g) {
      var c = g.type === "Polygon" ? [g.arcs.map(ring)] : g.type === "MultiPolygon" ? g.arcs.map(function (p) { return p.map(ring); }) : [];
      return { type: "Feature", properties: { code: FIPS[String(g.id).padStart(2, "0")] || "", name: (g.properties || {}).name || "" }, geometry: { type: "MultiPolygon", coordinates: c } };
    }).filter(function (f) { return f.properties.code; });
  }
  function perState() { var n = {}; S.data.vendors.forEach(function (v) { var l = v.states.slice(); var b = stateOfBase(v); if (b && l.indexOf(b) < 0) l.push(b); l.forEach(function (s) { n[s] = (n[s] || 0) + 1; }); }); return n; }
  function paintNetwork() {
    var body = $("#vnBody");
    body.innerHTML = '<div class="vn-net"><div><div class="vn-map" id="vnMap"></div><div class="vn-legend"><span><i style="background:#e1252e"></i>Home base</span><span><i style="background:#6d3fd0"></i>Portal partner (shares a calendar)</span><span><i style="background:#f4c1c4"></i><i style="background:#e1252e;margin-left:-4px"></i>More vendors in the state</span><span>Click any state to see who works there.</span></div></div>' +
      '<div class="vn-side"><div class="vn-side-h" id="vnSideH"></div><input class="vn-in" id="vnVq" type="search" placeholder="Search vendors: name, city, truck…" value="' + esc(S.vq) + '"><div class="vn-side-l" id="vnSideL"></div></div></div>';
    if (!window.L) { $("#vnMap").innerHTML = '<p class="vn-fine" style="padding:20px">The map library didn&rsquo;t load. The list still works.</p>'; sideList(); return; }
    var map = S.map = L.map("vnMap", { zoomControl: true, scrollWheelZoom: true, minZoom: 3 }).setView([39.5, -97.5], 4);
    L.tileLayer("https://tile.openstreetmap.org/{z}/{x}/{y}.png", { maxZoom: 18, referrerPolicy: "strict-origin-when-cross-origin", attribution: '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> · states: US Census via us-atlas' }).addTo(map);
    var n = perState(), max = Math.max.apply(null, [1].concat(Object.keys(n).map(function (k) { return n[k]; })));
    states().then(function (fs) {
      if (S.map !== map) return;
      S.layers = L.geoJSON({ type: "FeatureCollection", features: fs }, {
        style: function (f) { var c = n[f.properties.code] || 0, on = S.state === f.properties.code; return { color: on ? "#1f1d1a" : "#b9ad9c", weight: on ? 3 : 1, fillColor: c ? "#e1252e" : "#ffffff", fillOpacity: c ? .12 + .45 * c / max : .05 }; },
        onEachFeature: function (f, layer) {
          layer.bindTooltip(f.properties.name + ": " + (n[f.properties.code] || 0) + " vendor" + ((n[f.properties.code] || 0) === 1 ? "" : "s"), { sticky: true });
          layer.on("click", function () { S.state = S.state === f.properties.code ? null : f.properties.code; S.layers.setStyle(S.layers.options.style); sideList(); });
        } }).addTo(map);
      pins();
    });
    pins(); sideList();
    $("#vnVq").addEventListener("input", function () { S.vq = this.value; sideList(); });
    setTimeout(function () { map.invalidateSize(); }, 60);
  }
  var pinLayer = null;
  function pins() {
    if (!S.map) return; if (pinLayer) pinLayer.remove(); pinLayer = L.layerGroup().addTo(S.map);
    S.data.vendors.forEach(function (v) {
      if (v.lat == null || v.lng == null) return;
      L.marker([v.lat, v.lng], { icon: L.divIcon({ className: "", html: '<div class="vn-pin' + (v.portal ? " portal" : "") + '"></div>', iconSize: [18, 18], iconAnchor: [9, 9] }), title: v.company })
        .bindTooltip(v.company + (v.base ? " · " + v.base : "")).on("click", function () { openVendor(v.id); }).addTo(pinLayer);
    });
  }
  function sideList() {
    var st = S.state, q = S.vq.toLowerCase();
    var l = S.data.vendors.filter(function (v) { return !st || operates(v, st); }).filter(function (v) { return !q || [v.company, v.contact, v.base, v.cities, v.trucks, v.states.join(" ")].join(" ").toLowerCase().indexOf(q) >= 0; })
      .sort(function (a, b) { return a.company.localeCompare(b.company); });
    $("#vnSideH").innerHTML = "<b>" + esc(st ? NAMES[st] : "Every vendor") + '</b> <span class="vn-fine">' + l.length + " vendor" + (l.length === 1 ? "" : "s") + (st ? (l.length === 1 ? " operates here" : " operate here") : "") + "</span>" +
      '<div class="vn-acts" style="margin-top:8px"><button type="button" class="vn-btn xs" data-act="newven">+ Add a vendor' + (st ? " in " + st : "") + "</button>" + (st ? '<button type="button" class="vn-btn xs ghost" data-act="allst">Show every state</button>' : "") +
      '<button type="button" class="vn-btn xs ghost" data-act="invite">Copy the request-to-join link</button></div>' +
      // companies that asked to join, waiting for AOTC to add them (or decline)
      (S.data.requests.length ? '<div class="vn-joinreq"><b>Join requests <span class="vn-fine">' + S.data.requests.length + " waiting for AOTC</span></b>" + S.data.requests.slice().sort(function (a, b) { return b.ts - a.ts; }).map(function (v) {
        return '<button type="button" class="vn-ven" data-ven="' + esc(v.id) + '"><div class="vn-ven-h"><b>' + esc(v.company) + '</b><span class="vn-pill gold">Asked to join</span></div><small>' + esc([v.contact, v.email, v.phone, v.base].filter(Boolean).join(" · ")) + "</small>" +
          "<small>" + esc(new Date(v.ts).toLocaleDateString("en-US", { month: "short", day: "numeric" })) + (v.states.length ? " · " + esc(v.states.join(", ")) : "") + "</small></button>"; }).join("") + "</div>" : "");
    $("#vnSideL").innerHTML = l.length ? l.map(function (v) {
      return '<button type="button" class="vn-ven" data-ven="' + esc(v.id) + '"><div class="vn-ven-h"><b>' + (/^data:image\//.test(v.logo || "") ? '<img class="vn-logo-sm" src="' + esc(v.logo) + '" alt="">' : "") + esc(v.company) + "</b>" + (v.status === "paused" ? '<span class="vn-pill">Paused</span>' : "") + "</div><small>" + esc([v.contact, v.phone, v.base].filter(Boolean).join(" · ")) + "</small>" +
        (v.trucks ? "<small>" + esc(v.trucks) + "</small>" : "") + '<div class="vn-pills">' + (v.portal ? '<span class="vn-pill portal">Portal</span>' : "") + (v.calendarId ? (v.calendarOk ? '<span class="vn-pill free">Calendar shared</span>' : '<span class="vn-pill busy">Calendar not shared</span>') : '<span class="vn-pill nocal">No calendar</span>') +
        (v.rateDay || v.rateHour ? '<span class="vn-pill">' + esc([v.rateHour ? money(v.rateHour) + "/hr" : "", v.rateDay ? money(v.rateDay) + "/day" : ""].filter(Boolean).join(" · ")) + "</span>" : "") + "</div>" +
        "<div>" + v.states.map(function (s) { return '<span class="vn-chip">' + esc(s) + "</span>"; }).join("") + "</div></button>";
    }).join("") : '<div class="vn-empty">No vendor ' + (st ? "operates in " + esc(NAMES[st]) + " yet." : "matches.") + "</div>";
  }

  /* ---------- a vendor: see, edit, add ---------- */
  function openVendor(id, preState) {
    var v = id ? venById(id) : { company: "", contact: "", email: "", phone: "", website: "", base: "", lat: null, lng: null, states: preState ? [preState] : [], cities: "", radius: 60, trucks: "", rateHour: "", rateDay: "", rateNotes: "", calendarId: "", status: "active", notes: "", portal: false };
    if (!v) return;
    var asked = v.status === "requested";   // a join request: review it, then Add to VendorNet (emails the invitation) or Decline
    var jobs = id ? S.data.inquiries.filter(function (q) { return q.vendorId === v.id; }) : [];
    sheet("ven", id || "", '<div><b>' + esc(id ? v.company : "Add a vendor") + "</b><small>" + esc(asked ? "Asked to join on " + new Date(v.ts).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" }) + ": not in VendorNet yet" : id ? v.source + (v.portal ? " · uses the partner portal" : " · no portal account") : "For partners who won’t use the portal (or before they join)") + "</small></div>",
      (asked ? '<div class="vn-sec vn-askd"><p><b>This company asked to join VendorNet.</b> Check their details and fill in what you know, then press <b>Add to VendorNet</b>: they get an email with a link to set their password and accept the Partner Service Terms. Not a fit? Press <b>Decline</b>.</p>' + (v.notes ? '<p class="vn-fine" style="margin-top:6px">Their message: ' + esc(v.notes) + "</p>" : "") + "</div>" : "") +
      '<div class="vn-sec"><h3>Company</h3><div class="vn-grid2">' + field("vCo", "Company *", v.company) + field("vContact", "Contact name", v.contact) + field("vEmail", "Email (requests go here)", v.email, "email") + field("vPhone", "Phone", v.phone, "tel") + "</div>" +
        field("vWeb", "Website", v.website, "url") + "</div>" +
      '<div class="vn-sec"><h3>Where they operate</h3><div class="vn-grid2">' + field("vBase", "Home base (city, ST)", v.base, "text", ' placeholder="Milwaukee, WI"') + field("vRadius", "Travel radius (miles)", v.radius || "", "number") + "</div>" +
        '<div class="vn-acts"><button type="button" class="vn-btn xs" data-act="vlocate">Put the home base on the map</button><span class="vn-fine" id="vGeo">' + (v.lat != null ? "On the map" : "Not on the map yet") + "</span></div>" +
        '<label class="vn-l">States <small>(tap every state they work)</small></label><div class="vn-states" id="vStates">' + CODES.map(function (c) { return '<button type="button" data-st="' + c + '" aria-pressed="' + (v.states.indexOf(c) >= 0) + '" title="' + NAMES[c] + '">' + c + "</button>"; }).join("") + "</div>" +
        field("vCities", "Cities they cover", v.cities) + "</div>" +
      '<div class="vn-sec"><h3>Trucks and rates</h3>' + field("vTrucks", "Trucks", v.trucks, "text", ' placeholder="2 LED trucks, 3 screens each"') + '<div class="vn-grid2">' + field("vHr", "Rate per hour ($)", v.rateHour, "number") + field("vDay", "Rate per day ($)", v.rateDay, "number") + "</div>" + field("vRateN", "Rate notes", v.rateNotes) + "</div>" +
      '<div class="vn-sec"><h3>Calendar and portal</h3>' +
        // connected with Google in their own portal: read-only here (only they can change or disconnect it)
        (v.calendarVia === "google" ? field("vCal", "Google Calendar <small>(connected by them, with Google)</small>", v.calendarId, "email", " readonly") +
          '<p class="vn-fine">' + (v.calendarOk ? "Connected: their availability shows on every request, and the routes they accept go on their calendar. Only they can change or disconnect it, in their portal." : "Their Google connection stopped working (they removed it in their Google Account). Ask them to press Connect Google Calendar in their portal.") + "</p>"
        : field("vCal", "Shared Google Calendar address <small>(only if they won&rsquo;t connect it themselves)</small>", v.calendarId, "email", ' placeholder="their Gmail address"') +
          '<p class="vn-fine">' + (v.calendarId ? (v.calendarOk ? "Shared with AOTC: their availability shows on every request, and the bookings they accept go on this calendar." : "Not shared yet: they need to share it with " + esc(S.data.shareTo) + " with &ldquo;Make changes to events&rdquo;.") : "The easy way: they press <b>Connect Google Calendar</b> in their partner portal and allow it with Google. Leave this empty unless they share a calendar with AOTC instead.") + "</p>") +
        (id ? '<p class="vn-fine" style="margin-top:8px">Partner Service Terms: ' + (v.termsVersion ? "version " + esc(v.termsVersion) + " accepted " + esc(new Date(+v.termsAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })) : "not accepted yet (asked the first time they sign in to the portal)") + "</p>" : "") +
        (id && !asked ? '<div class="vn-acct"><p><b>VendorNet sign-in</b> ' + (v.email ? esc(v.email) : '<span class="vn-fine">no email yet</span>') + "</p><p class=\"vn-fine\">" +
          (v.portal ? "Joined: they have a password. Nobody can read a password (not even AOTC); email them a reset link, or set a new one below and tell them."
            : "Not joined yet. " + (v.invAt ? "Last invitation emailed " + esc(new Date(+v.invAt).toLocaleDateString("en-US", { month: "short", day: "numeric", year: "numeric" })) + ". " : "") + "Every request you send them carries the same set-your-password link.") + "</p>" +
          '<div class="vn-acts" style="margin-top:6px">' + (v.email ? '<button type="button" class="vn-btn sm" data-act="invitev">' + (v.portal ? "Email a password reset link" : v.invAt ? "Email the invitation again" : "Email the VendorNet invitation") + "</button>" : "") +
          // texted from AOTC's own phone: the sign-up reminder until they join, plus any request still waiting on their answer
          (mobile(v.phone) ? '<button type="button" class="vn-btn sm ghost" data-act="textrem" title="Opens your Messages app with the reminder typed in">' + (v.portal ? "Text a reminder of waiting requests" : "Text a sign-up reminder") + "</button>" : "") + "</div></div>"
          : '<p class="vn-fine" style="margin-top:8px">With an email, they get a VendorNet invitation (set a password, accept the Partner Service Terms) as soon as you add them.</p>') +
        field("vPw", v.portal ? "Set a new password for them <small>(optional: tell them what it is)</small>" : "Or give them a password yourself <small>(optional, 8+ characters)</small>", "", "text", ' autocomplete="off"') +
        '<div class="vn-grid2"><div><label class="vn-l" for="vStatus">Status</label><select class="vn-in" id="vStatus"><option value="active"' + (v.status !== "paused" ? " selected" : "") + '>Active</option><option value="paused"' + (v.status === "paused" ? " selected" : "") + ">Paused (not suggested)</option></select></div></div>" +
        field("vNotes", "AOTC notes <small>(private)</small>", v.notes, "area") + "</div>" +
      // adding them (or approving a join request) emails the invitation; this also texts it from AOTC's own phone
      (!id || asked ? '<label class="vn-textme"><input type="checkbox" id="vSmsMe"' + (PHONE ? " checked" : "") + '><span>Also text them the invitation from my phone <small>(to the mobile number above: your Messages app opens with it typed in, just press send)</small></span></label>' : "") +
      '<div class="vn-acts"><button type="button" class="vn-btn p" data-act="saveven">' + (asked ? "Add to VendorNet and email the invitation" : id ? "Save" : "Add to VendorNet") + "</button>" + (id ? '<button type="button" class="vn-btn ghost" data-act="rmven">' + (asked ? "Decline" : "Remove") + "</button>" : "") + '<span class="vn-err" id="vErr2"></span></div>' +
      (id && v.calendarOk ? '<div class="vn-sec"><h3>Their calendar <small>next 45 days</small></h3><p class="vn-fine">Their own bookings and clients, from the calendar they connected (AOTC routes marked).</p><div id="vCalList"><button type="button" class="vn-btn sm" data-act="vcal">Show their bookings</button></div></div>' : "") +
      (id ? '<div class="vn-sec"><h3>Requests sent to them</h3>' + (jobs.length ? '<div class="vn-sentto">' + jobs.map(function (q) { return '<div><span>' + esc(q.location) + ' <span class="vn-fine">' + esc(q.dates) + " · " + esc(money(q.fee)) + '</span></span><span class="vn-pill ' + esc(q.status) + '">' + esc(SL[q.status]) + "</span></div>"; }).join("") + "</div>" : '<p class="vn-fine">None yet.</p>') + "</div>" : "") +
      // AOTC's record of everything they entered: join request, sign-ins, profile changes, Terms, answers, passwords set (never the password)
      (id ? '<div class="vn-sec"><h3>Records <small>everything they entered, for AOTC&rsquo;s records</small></h3><div id="vLog"><button type="button" class="vn-btn sm ghost" data-act="vlog">Show the record</button></div></div>' : ""));
    S.sheet.geo = v.lat != null ? { lat: v.lat, lng: v.lng } : null;
    $("#vStates").addEventListener("click", function (e) { var b = e.target.closest("[data-st]"); if (b) b.setAttribute("aria-pressed", b.getAttribute("aria-pressed") !== "true"); });
  }
  function saveVendor() {
    var id = S.sheet.id, err = $("#vErr2");
    var x = { id: id || undefined, company: $("#vCo").value, contact: $("#vContact").value, email: $("#vEmail").value, phone: $("#vPhone").value, website: $("#vWeb").value, base: $("#vBase").value,
      radius: $("#vRadius").value, states: $$('#vStates [aria-pressed="true"]').map(function (b) { return b.getAttribute("data-st"); }), cities: $("#vCities").value, trucks: $("#vTrucks").value,
      rateHour: $("#vHr").value, rateDay: $("#vDay").value, rateNotes: $("#vRateN").value, calendarId: $("#vCal").value, status: $("#vStatus").value, notes: $("#vNotes").value,
      lat: S.sheet.geo ? S.sheet.geo.lat : "", lng: S.sheet.geo ? S.sheet.geo.lng : "" };
    if (!x.company.trim()) { err.textContent = "The company name is needed."; $("#vCo").focus(); return; }
    var smsMe = !!($("#vSmsMe") && $("#vSmsMe").checked);
    var go = function () { api("vnVendor", { vendor: x, password: $("#vPw").value || undefined, smsMe: smsMe }).then(function (r) {
      if (!r.ok) { err.textContent = r.error || "That didn’t save."; return; }
      var msg = id && !r.approved ? "Saved." : x.company + " is in VendorNet." + (r.invited ? " Invitation emailed to " + x.email.trim() + (r.texted ? " and texted to " + x.phone.trim() : "") + "." : r.inviteError ? " The invitation didn’t send: " + r.inviteError : "");
      if (smsMe && !r.sms) msg += mobile(x.phone) ? " (No text: there was nothing to invite them to without an email.)" : " (No text: add a US mobile number to text them.)";
      closeSheet(); refresh(true);
      if (r.sms) { smsQ = [r.sms]; nextText(msg + " "); } else toast(msg, 7000); }); };
    if (!S.sheet.geo && x.base.trim()) geocode(x.base).then(function (g) { if (g) { x.lat = g.lat; x.lng = g.lng; if (!x.states.length && g.state) x.states = [g.state]; } go(); }); else go();
  }

  /* ---------- the side sheet ---------- */
  function sheet(kind, id, head, body) {
    var s = $(".vn-sheet"), sc = $(".vn-scrim");
    if (!s) { sc = doc.createElement("div"); sc.className = "vn-scrim"; s = doc.createElement("aside"); s.className = "vn-sheet"; s.setAttribute("role", "dialog"); s.setAttribute("aria-modal", "true"); doc.body.appendChild(sc); doc.body.appendChild(s); sc.addEventListener("click", closeSheet); }
    var keepGeo = S.sheet && S.sheet.kind === kind && S.sheet.id === id ? S.sheet.geo : null;
    S.sheet = { kind: kind, id: id, dirty: false, geo: keepGeo };
    s.innerHTML = '<div class="vn-sheet-h">' + head + '<button type="button" class="vn-x" data-act="close" aria-label="Close">&times;</button></div><div class="vn-sheet-b">' + body + "</div>";
    requestAnimationFrame(function () { sc.classList.add("on"); s.classList.add("on"); });
    $$(".vn-job").forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-job") === id); });
  }
  function closeSheet() {
    var s = $(".vn-sheet"), sc = $(".vn-scrim"); if (!s) return;
    if (S.sheet && S.sheet.dirty && !confirm("Close without saving your changes?")) return;
    s.classList.remove("on"); sc.classList.remove("on"); S.sheet = null; $$(".vn-job.on").forEach(function (b) { b.classList.remove("on"); });
  }

  /* ================= clicks ================= */
  doc.addEventListener("click", function (e) {
    var t = e.target.closest("button, [data-job], [data-ven]"); if (!t) return;
    if (t.hasAttribute("data-view")) { S.view = t.getAttribute("data-view"); sput("aotc_vn_view", S.view); S.map = null; paint(); return; }
    if (t.hasAttribute("data-filter")) { S.filter = t.getAttribute("data-filter"); paint(); return; }
    if (t.hasAttribute("data-job")) { openJob(t.getAttribute("data-job")); return; }
    if (t.hasAttribute("data-ven")) { openVendor(t.getAttribute("data-ven")); return; }
    if (t.hasAttribute("data-status")) { var to = t.getAttribute("data-status"); saveJob({ status: to }).then(function (r) { if (r.ok) { toast("Moved to " + SL[to] + "."); refresh(true, true); } }); return; }
    if (t.hasAttribute("data-inq")) { var to2 = t.getAttribute("data-to"); api("vnInquiry", { id: t.getAttribute("data-inq"), status: to2 }).then(function (r) { if (!r.ok) { toast(r.error || "That didn’t save."); return; }
      if (to2 === "accepted") toast(r.golden && r.golden.ticket ? "Accepted. The campaign is ready in the Golden Ticket: share the two codes." : "Accepted." + (r.golden && r.golden.error ? " The Golden Ticket isn’t made yet: " + r.golden.error : ""), 6000);
      refresh(true, true); }); return; }
    if (t.hasAttribute("data-copy")) { copy(t.getAttribute("data-copy"), "Copied."); return; }
    if (t.hasAttribute("data-copymsg")) { var gj = jobById(S.sheet.id); if (gj) copy(goldMsg(gj, t.getAttribute("data-copymsg")), "Message copied: paste it into a text or an email."); return; }
    var a = t.getAttribute("data-act"); if (!a) return;
    if (a === "textrem") { textReminder(t, t.getAttribute("data-vid") || (S.sheet && S.sheet.id), t.getAttribute("data-q")); return; }
    if (a === "decide") { decide(t, t.getAttribute("data-q"), t.getAttribute("data-d")); return; }
    if (a === "vlog") { showLog(t); return; }
    if (a === "golden") {
      t.disabled = true; var lbl = t.textContent; t.textContent = "Making it…";
      api("vnGolden", { jobId: S.sheet.id }).then(function (r) {
        t.disabled = false; t.textContent = lbl;
        if (!r.ok) { toast(r.error || "That didn’t work.", 6000); return; }
        if (r.job) { var gi = S.data.jobs.map(function (x) { return x.id; }).indexOf(r.job.id); if (gi >= 0) S.data.jobs[gi] = r.job; }
        toast("Ready in the Golden Ticket: share the two codes."); openJob(S.sheet.id, true);
      });
      return;
    }
    if (a === "close") closeSheet();
    else if (a === "out") { S.token = null; sput(KEY, null); S.data = null; signin(); }
    else if (a === "newjob") api("vnJob", { job: { status: "new" } }).then(function (r) { if (!r.ok) { toast(r.error || "That didn’t work."); return; } S.data.jobs.unshift(r.job); S.view = "requests"; S.filter = "new"; paint(); openJob(r.job.id); });
    else if (a === "newven") openVendor(null, S.view === "network" ? S.state : ($("#jState") && $("#jState").value) || null);
    else if (a === "savejob") saveJob().then(function (r) { if (r.ok) toast("Saved."); });
    else if (a === "send") send();
    else if (a === "locate" || a === "vlocate") {
      var q = a === "locate" ? ($("#jCity").value || $("#jLoc").value) : $("#vBase").value; if (!q.trim()) { toast("Type the city first."); return; }
      t.disabled = true; geocode(q).then(function (g) { t.disabled = false; if (!g) { toast("Couldn’t find that place. Try “City, ST”."); return; }
        S.sheet.geo = { lat: g.lat, lng: g.lng }; S.sheet.dirty = true;
        if (a === "locate") { if (g.state) $("#jState").value = g.state; saveJob({ lat: g.lat, lng: g.lng, state: g.state || $("#jState").value }).then(paintVendors); toast("Found: " + g.label.split(",").slice(0, 3).join(",")); }
        else { $("#vGeo").textContent = "On the map: " + g.label.split(",").slice(0, 3).join(","); if (g.state) { var b = $('#vStates [data-st="' + g.state + '"]'); if (b) b.setAttribute("aria-pressed", "true"); } } });
    }
    else if (a === "saveven") saveVendor();
    else if (a === "vcal") {
      t.disabled = true; t.textContent = "Reading their calendar…";
      api("vnVCal", { id: S.sheet.id, days: 45 }).then(function (r) {
        var box = $("#vCalList"); if (!box) return;
        if (!r.ok) { box.innerHTML = '<p class="vn-err">' + esc(r.error || "Their calendar didn’t answer.") + "</p>"; return; }
        box.innerHTML = r.events.length ? '<div class="vn-callist">' + r.events.map(function (e) {
          var s = new Date(e.allDay ? e.start + "T12:00:00" : e.start), when = s.toLocaleDateString("en-US", { weekday: "short", month: "short", day: "numeric" }) + (e.allDay ? " · all day" : " · " + s.toLocaleTimeString("en-US", { hour: "numeric", minute: "2-digit" }));
          return "<div><small>" + esc(when) + "</small><span><b>" + esc(e.title) + "</b>" + (e.aotc ? ' <span class="vn-pill accepted">AOTC route</span>' : "") + (e.location ? "<small>" + esc(e.location) + "</small>" : "") + "</span></div>";
        }).join("") + "</div>" : '<p class="vn-fine">Nothing on their calendar in the next 45 days.</p>';
      });
    }
    else if (a === "rmven") { var dq = (venById(S.sheet.id) || {}).status === "requested"; if (confirm(dq ? "Decline " + $("#vCo").value + "’s request to join? They aren’t emailed; the request leaves the list." : "Remove " + $("#vCo").value + " from VendorNet? Requests already sent stay in the history.")) api("vnVendor", { vendor: { id: S.sheet.id, remove: true } }).then(function (r) { if (r.ok) { S.sheet.dirty = false; closeSheet(); toast("Removed."); refresh(true); } }); }
    else if (a === "allst") { S.state = null; if (S.layers) S.layers.setStyle(S.layers.options.style); sideList(); }
    else if (a === "invite") { var link = location.origin + location.pathname.replace(/vendornet\.html.*$/, "") + "partners.html"; (navigator.clipboard ? navigator.clipboard.writeText(link) : Promise.reject()).then(function () { toast("Copied: " + link); }, function () { prompt("The partner sign-up link:", link); }); }
    else if (a === "invitev") {   // the set-your-password invitation (not joined yet) or a reset link (joined), emailed by the Apps Script
      var iv = venById(S.sheet.id); t.disabled = true;
      api("vnInvite", { id: S.sheet.id }).then(function (r) { t.disabled = false; if (!r.ok) { toast(r.error || "That didn’t send."); return; } toast((r.kind === "reset" ? "Reset link emailed to " : "Invitation emailed to ") + iv.email + (r.texted ? " and texted to " + iv.phone : "") + ".", 6000); if (r.vendor) { S.data.vendors = S.data.vendors.map(function (x) { return x.id === r.vendor.id ? r.vendor : x; }); } }); }
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && S.sheet) closeSheet(); });
  setInterval(function () { if (!doc.hidden && S.data && !(S.sheet && S.sheet.dirty)) refresh(true); }, 90000);

  refresh();
})();
