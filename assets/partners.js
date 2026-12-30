/* The AOTC partner portal (partners.html): mobile billboard operators in AOTC's network (VendorNet) answer AOTC's requests.
   - Nobody joins on their own: "Request to join the network" (company, name and email required) emails AOTC. AOTC adds the
     company in VendorNet, which emails a link to set the password (#invite=...) and accept the Partner Service Terms; then
     they keep their operating information up to date in Profile. "Forgot your password?" emails a #reset= link.
   - Their Google Calendar is optional, connected with Google's own sign-in ("Continue with Google": they allow AOTC
     VendorNet to view, edit and create events; Code.js vCalStart_ / gcalDone_): AOTC reads their
     free/busy times and adds only the bookings they accept.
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
  var SL = { sent: "Waiting for your answer", accepted: "Accepted: AOTC confirms", declined: "Declined", withdrawn: "Withdrawn by AOTC", confirmed: "Confirmed: the route is yours", released: "Went to another partner" };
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
  /* the welcome version, asked for by the owner on Dec 29, 2026: short and plain. A new version here (and VN.TERMS in Code.js) makes every partner accept again */
  var TERMS_V = "2026-12-29";
  function termsArticle() {
    var n = 0, toc = [], out = "";
    // one numbered section (each paragraph a numbered clause, 7.1, 7.2 ...)
    function sec(key, title, paras) {
      n++; toc.push('<a href="#vt-' + key + '">' + n + ". " + title + "</a>");
      out += '<h2 id="vt-' + key + '">' + n + ". " + title + "</h2>" + paras.map(function (p, i) { return "<p><b>" + n + "." + (i + 1) + "</b> " + p + "</p>"; }).join("");
    }
    sec("choose", "Requests: you choose", [
      "AOTC sends you requests. Each one shows the place, dates, times and what AOTC pays. Saying no is fine, and there’s no minimum.",
      "AOTC may send the same request to several partners. Your yes is an offer to run the route. The route is yours when AOTC confirms it with you by email, text, phone or in VendorNet. An automatic message or a calendar event isn’t a confirmation.",
      "Until AOTC confirms, you can take back your yes at any time, and AOTC can change or withdraw the request. Neither of us owes the other anything.",
      "VendorNet isn’t exclusive. Keep your own clients, prices and schedule, and work with other companies. AOTC doesn’t promise a set amount of work.",
      "You agree to receive requests and updates from AOTC by email, text, phone and in VendorNet, including automated ones. Reply STOP to any text to stop them.",
      "Connecting your Google Calendar is optional. If you connect it, AOTC can see when you’re busy and the events on it, and can add, update and remove the routes you accept. You can disconnect at any time."
    ]);
    sec("confirmed", "Once a route is confirmed", [
      "Run the route as booked: the places, dates and times in the request, with the ad AOTC sends playing on your screens.",
      "During the route, your screens show only the ads AOTC sends. The lettering, company name and DOT numbers on your truck can stay.",
      "Tell AOTC right away at (773) 708-1400 if something may delay or stop the route.",
      "Don’t pass a route to another company unless AOTC agrees in writing first.",
      "Drive safely, follow the law and treat the public well. Your crew represents both of us that day."
    ]);
    sec("change", "If plans change", [
      "<b>You can’t make it.</b> Tell AOTC in writing at least 48 hours before the start, and neither of us owes the other anything for that route.",
      "<b>The client cancels or changes the route before it starts.</b> No route fee is owed. If it happens within 24 hours of the start, call AOTC and we’ll talk in good faith about covering your trouble. Any amount has to be agreed in writing.",
      "<b>AOTC or the client ends a route early and it isn’t your fault.</b> AOTC pays for the hours you ran.",
      "Neither of us is responsible for things outside our control, such as dangerous weather, a canceled event or a road closure."
    ]);
    sec("live", "The live route and your photos", [
      "Your driver signs in to the AOTC live route with the code AOTC sends, and shares the truck’s location for the length of the route.",
      "Upload at least 2 photos and 1 video every hour, from different spots on the route, with the ad clearly showing. They have to be real and from that route.",
      "Take them only when the truck is safely stopped, or have a passenger do it. If there’s no signal, upload them within an hour after the route ends.",
      "This is how AOTC shows the client the route was run, and how your invoice gets approved. Don’t share the driver code with anyone outside your crew."
    ]);
    sec("pay", "Getting paid", [
      "The amount in the request is the full price for the route. It covers your truck, driver, fuel, travel and other costs. Any extra needs AOTC’s written OK before the route starts.",
      "AOTC pays within 30 days after the route is finished, your photos and video are uploaded, and AOTC has your invoice and Form W-9.",
      "Send your invoice to info@adsofthecentury.net within 60 days after the route. AOTC may decline an invoice that arrives later than that.",
      "If AOTC questions part of an invoice, it pays the rest on time and talks with you about that part. Section 10 covers routes that end early or get refunded."
    ]);
    sec("clients", "Clients during a route", [
      "From the time you accept a request until that route is finished, the client on it is AOTC’s. During that time, you and your crew won’t pitch, quote, sell or run mobile billboards or other advertising for that client except through AOTC, and won’t give them your contact details. If they ask about price or booking, send them to AOTC.",
      "A route with several dates is finished after its last confirmed date. If you take back your yes before AOTC confirms, or AOTC cancels the route or gives it to another partner, this section ends for you that day. If you withdraw after it’s confirmed, it lasts until the route’s last date.",
      "When the route is finished, so is this rule. You’re free to work with that client, with no waiting period.",
      "If the client was already yours before AOTC’s request, tell AOTC as soon as you know. The work you already had with them carries on.",
      "If this section is broken, AOTC can end the route, stop sending you requests and recover the income it can show it lost because of it. There’s no set penalty."
    ]);
    sec("private", "What stays private", [
      "Keep AOTC’s prices, route plans, sign-ins and driver codes to yourself, and use them only to run AOTC routes.",
      "Ask AOTC before you name a client or post about their campaign in public. Some clients’ agreements don’t allow it.",
      "This lasts while you’re in VendorNet and for one year after you leave. It covers only what you learn from AOTC. It never stops you from running your own business or, once a route is finished, working with its client."
    ]);
    sec("content", "Photos and video", [
      "The photos and video you take for a route belong to AOTC, which may use them to report to the client and for marketing, with no extra payment.",
      "Want some for your own website or portfolio? Ask, and AOTC will tell you in writing which ones you can use."
    ]);
    sec("business", "Your business, trucks and insurance", [
      "You’re an independent business. You decide how you do the work and who does it, and you handle your crew’s pay, training and taxes. Nobody on your crew is an AOTC employee.",
      "Keep your trucks safe, registered and in good working order, with licensed drivers.",
      "Carry commercial auto and general liability insurance, and workers’ compensation where the law requires it. If AOTC asks, send proof and add AOTC as an additional insured.",
      "You’re responsible for following the rules where you drive, and for permits unless the request says AOTC will get them. Tickets, tolls, parking and fines are yours."
    ]);
    sec("wrong", "If something goes wrong", [
      "<b>A route ends early on your side.</b> Trucks break down, people get sick and mistakes happen. Call AOTC right away. You’ll be paid for the hours you ran with photos and video, and you won’t owe AOTC for the hours you missed.",
      "<b>The client gets their money back.</b> If a problem on your side leads to a full refund, whether AOTC gives it or the client’s bank takes the money back, AOTC doesn’t get paid for the route and can’t pay you for it. If the client is refunded for only some of the hours you ran, AOTC doesn’t pay for those hours.",
      "<b>Bank disputes take time.</b> If the client’s bank is still reviewing a dispute about a problem on your side, AOTC holds that route’s payment until there’s a decision. If AOTC has already paid you when the refund happens, the amount comes out of your next payment, or you send it back.",
      "<b>No-shows and late cancellations.</b> If you double-book, don’t show up or cancel with less than 48 hours’ notice without an emergency, AOTC doesn’t pay for that route. You cover what it cost AOTC: the client’s refund and any extra cost of a replacement truck.",
      "<b>Accidents and claims.</b> If someone is hurt, property is damaged or someone makes a claim because of your truck, your crew or how you ran a route, you take care of it and cover the cost to AOTC and its client, except for any part AOTC caused.",
      "Neither of us owes the other for indirect losses, such as future business that might have come in. This doesn’t limit paragraph 10.5.",
      "As far as the law allows, the most AOTC can owe you on a route is the unpaid amount for that route."
    ]);
    sec("disagree", "If we disagree", [
      "Talk first. Either of us can send the other a written note about the problem, and we both have 30 days to work it out.",
      "If that doesn’t settle it, a neutral arbitrator from the American Arbitration Association decides, instead of a judge or jury. It happens by video or in Cook County, Illinois, and the decision is final. Each of us pays our own lawyer and half of the arbitration fees.",
      "Either of us can use small claims court instead, or ask a court for an order to protect private information or to enforce section 6.",
      "Claims are between your company and AOTC only, not part of a class or group case. Either of us has to start a claim within one year after the problem happened.",
      "Illinois law applies, and the Federal Arbitration Act applies to arbitration."
    ]);
    sec("basics", "The basics", [
      "Ticking the box is your electronic signature. It means you’re at least 18, you can sign for your company, and your crew will follow these terms.",
      "You can leave VendorNet at any time by emailing info@adsofthecentury.net. AOTC can end or pause your access too. Any route already confirmed still follows these terms.",
      "AOTC may update these terms. The portal shows the new version and asks you to accept it before you answer your next request.",
      "These terms, the request and AOTC’s confirmation are the whole agreement. They replace every earlier version, including its restrictions and charges. If an invoice, text or call says something different, these terms apply unless an owner or manager of AOTC agreed to the change in writing.",
      "AOTC takes reasonable care of your information. No system is completely secure, and AOTC isn’t responsible for a break-in it couldn’t reasonably prevent.",
      "If part of these terms can’t be enforced, the rest still applies. Sections 5 to 11 keep applying to routes you already ran, even after you leave."
    ]);
    sec("privacy", "Privacy Policy", [
      "In this policy, “Vendor” means your company, “Operator” means your crew, “Request” and “Route” mean the requests and routes above, and “Coverage” means the photos and video you upload.",
      "<b>Who we are.</b> This Privacy Policy explains how AOTC, LLC (Ads of the Century), Chicago, Illinois, collects, uses, shares and protects information about Vendors, their Operators and people who ask to join VendorNet. Questions: info@adsofthecentury.net or (773) 708-1400.",
      "<b>What we collect.</b> (a) What you give us: company name, contact name, email, phone, website, home base, states and cities served, vehicles, screens, rates, logo, invoices, Form W-9 and payment details. (b) Your VendorNet account: your sign-in email; your password, which we keep only as a salted one-way hash that nobody can read; and when you accepted each version of these Terms. (c) Your Requests: what we sent you, your answers, notes and timestamps. (d) The AOTC Live Route: the vehicle&rsquo;s GPS locations and times during a Route, and the photos and video you upload with their time and place. (e) Your Google Calendar, only if you connect it: the events on it and when you are busy or free, and the events we add for Routes you accept. (f) Messages you send us and records of calls. (g) Technical data needed to keep you signed in, such as a sign-in token stored in your browser.",
      "<b>How we use it.</b> To run VendorNet; to decide which Requests to send you; to check your availability; to add, update and remove the events for Routes you accept on your calendar; to award, run, track and prove Routes; to pay you; to communicate with you; to keep VendorNet secure; to keep records; to enforce these Terms; and to meet legal obligations. Photos and video from Routes are AOTC&rsquo;s content (section 8).",
      "<b>Google user data.</b> When you connect your Google Calendar, AOTC asks Google only for permission to see, create, change and delete events on the Google calendars you own, and for your Google account email; never for other people&rsquo;s calendars, your sharing settings or anything else in your Google account. AOTC uses that access only to show your availability in VendorNet and to AOTC staff planning Routes, and to create, update and delete the events for the Requests you accept. AOTC does not use Google user data for advertising, does not sell it, and does not transfer it to anyone except as needed to provide these features, for security, or to comply with the law. AOTC&rsquo;s use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. You can remove AOTC&rsquo;s access at any time in the partner portal or at myaccount.google.com/permissions.",
      "<b>Who we share it with.</b> AOTC does not sell your personal information. We share it only: with the service providers that run VendorNet and the AOTC Live Route for us (including Google, for Gmail, Sheets, Apps Script, Calendar and Drive; Cloudflare; and Vercel), who may use it only to provide their services; with Clients, the Route Coverage and route locations for their own campaigns, but never your identity unless you agree; with professional advisers, insurers and payment providers; when the law, a court or a government authority requires it, or to protect the rights, safety or property of AOTC or others; and with a buyer or successor if AOTC&rsquo;s business, or part of it, is sold, merged or transferred.",
      "<b>How long we keep it.</b> For as long as you are in VendorNet, and afterwards for as long as needed for the purposes above, for disputes and to meet legal, tax and accounting obligations (generally 7 years for Route, payment and acceptance records). Your Google Calendar permission is kept until you disconnect, and is then deleted. Join requests that AOTC declines may be kept for up to 2 years.",
      "<b>Security.</b> We protect information with measures appropriate to a small business, including encrypted connections, one-way hashed passwords, signed one-time links and access limited to AOTC staff who need it. No system is completely secure; section 12 applies.",
      "<b>Your choices.</b> You can see and correct your operating information in your Profile at any time, disconnect your Google Calendar, and ask us at info@adsofthecentury.net for a copy of your information or to delete it. We will do so within a reasonable time, except for information we must or may keep under these Terms or the law. Depending on where you live, you may have additional rights under local privacy laws, which you can exercise the same way.",
      "<b>Children.</b> VendorNet is for businesses and people who are at least 18 years old. We do not knowingly collect information from children.",
      "<b>Changes.</b> We may update this Privacy Policy with these Terms (section 12). The version in force is always shown here, at adsofthecentury.net/partners.html#privacy."
    ]);
    return '<p class="vp-eye">AOTC Partner Service Terms and Privacy Policy, version ' + TERMS_V + '</p><h1>Welcome to VendorNet</h1>' +
      "<p class=\"vt-lead\">AOTC brings you mobile billboard work and handles the client. You run your trucks, your crew and your business your way. These terms cover only the routes you accept: what each of us does, how you get paid and what happens if plans change. When you accept them, they become the agreement between your company and AOTC, LLC. Section 11 covers how we’d settle a disagreement without going to court. Questions? Call (773) 708-1400.</p>" +
      "<h2>The short version</h2><ul class=\"vt-short\"><li><b>You choose.</b> Say yes or no to any request, and keep working for anyone you like.</li><li><b>You get paid.</b> AOTC pays within 30 days, once the route is done and your photos, invoice and W-9 are in.</li><li><b>The client is AOTC’s until the route is finished.</b> After that, there’s no waiting period.</li><li><b>Plans change.</b> Give 48 hours’ notice and nobody owes anything.</li><li><b>Your trucks stay yours.</b> You look after your vehicles, crew and insurance.</li></ul><p>This summary is here to help. The numbered sections are the agreement.</p>" +
      '<nav class="vt-toc" aria-label="Sections">' + toc.join("") + "</nav>" + out;
  }
  // the Terms panel; "privacy" (partners.html#privacy, the Privacy Policy's public address) opens it at that section
  function openTerms(at) {
    closeMenu(); var m = $("#vtModal");
    if (!m) { m = doc.createElement("div"); m.id = "vtModal"; m.className = "vt-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); doc.body.appendChild(m); }
    m.setAttribute("aria-label", "AOTC Partner Service Terms and Privacy Policy");
    m.innerHTML = '<div class="vt-box"><div class="vt-box-h"><b>Partner Service Terms and Privacy Policy</b><button type="button" class="vn-x" data-act="closeterms" aria-label="Close">&times;</button></div><article class="vt-body">' + termsArticle() + '</article><div class="vt-box-f"><button type="button" class="vn-btn" data-act="closeterms">Close</button></div></div>';
    m.hidden = false; doc.documentElement.style.overflow = "hidden";
    setTimeout(function () { var s = at && $("#vt-" + at, m); if (s) s.scrollIntoView({ block: "start" }); var x = $(".vn-x", m); if (x) x.focus({ preventScroll: true }); }, 30);
  }
  function closeTerms() { var m = $("#vtModal"); if (m) m.hidden = true; doc.documentElement.style.overflow = ""; }
  function agreeBox(id) { return '<label class="vt-agree" id="' + id + 'L"><input type="checkbox" id="' + id + '"><span>I agree to the <a href="#terms" data-terms>AOTC Partner Service Terms and Privacy Policy</a> for my company and its operators.</span></label>'; }

  /* connecting their Google Calendar (optional, from the Overview, Calendar or Profile): Google's own sign-in. "Continue with
     Google" goes to Google's consent screen, where they allow AOTC VendorNet to view, edit and create events on their
     calendar; Google sends them back to the Apps Script, which keeps that permission and brings them back here connected.
     Nothing to share, nothing to type. They can disconnect here or in their Google Account. */
  function openConnect() {
    closeMenu(); var v = S.home.vendor, on = !!v.calendarOk, m = $("#vtModal");
    if (!m) { m = doc.createElement("div"); m.id = "vtModal"; m.className = "vt-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); doc.body.appendChild(m); }
    m.setAttribute("aria-label", "Connect your Google Calendar");
    m.innerHTML = '<div class="vt-box vt-small"><div class="vt-box-h"><b>Google Calendar</b><button type="button" class="vn-x" data-act="closeterms" aria-label="Close">&times;</button></div><div class="vt-body">' +
      (on ? "<h2 style=\"margin-top:0\">Your Google Calendar is connected</h2><p><b>" + esc(v.calendarId) + "</b></p><p>AOTC only sends you requests when you&rsquo;re free, and every route you accept goes on this calendar with reminders a day and 3 hours before.</p>"
        : "<h2 style=\"margin-top:0\">Connect your Google Calendar</h2><p>Optional, and it pays off: AOTC only sends you requests when you&rsquo;re free, and every route you accept goes straight onto your calendar with reminders.</p>" +
          "<p>Press <b>Continue with Google</b>, choose your Google account and allow <b>AOTC VendorNet</b> to see, create, change and delete events on the Google calendars you own. That&rsquo;s all it asks for: not other people&rsquo;s calendars, your sharing settings or anything else in your Google account. Google brings you straight back here, connected.</p>") +
      '<p class="vn-fine">As the <a href="#terms" data-terms>Partner Service Terms</a> set out, AOTC can see the events on your calendar (including your own bookings) and adds, updates and removes the AOTC routes you accept. You can disconnect at any time.</p><p class="vn-err" id="cErr"></p></div>' +
      '<div class="vt-box-f">' + (on ? '<button type="button" class="vn-btn ghost" data-act="caloff">Disconnect</button><button type="button" class="vn-btn p" data-act="closeterms">Done</button>'
        : '<button type="button" class="vn-btn ghost" data-act="closeterms">Not now</button><button type="button" class="vn-btn p" data-act="connect">Continue with Google</button>') + "</div></div>";
    m.hidden = false; doc.documentElement.style.overflow = "hidden"; S.justJoined = false;
  }
  function connect(btn) {
    btn.disabled = true; btn.textContent = "Opening Google…";
    api("vCalStart").then(function (j) {
      if (!j.ok) { btn.disabled = false; btn.textContent = "Continue with Google"; $("#cErr").textContent = j.error || "That didn’t work."; return; }
      if (j.connected) { S.home.vendor = j.vendor; S.busy = {}; closeTerms(); toast("Your Google Calendar is connected."); shell(); return; }   // the local demo
      location.href = j.url;   // Google's own consent screen; Google sends them back here when it's done
    });
  }
  function calOff(btn) {
    if (!confirm("Disconnect your Google Calendar? AOTC stops reading it and stops adding the routes you accept. Routes already on it stay.")) return;
    btn.disabled = true;
    api("vCalOff").then(function (j) { btn.disabled = false; if (!j.ok) { $("#cErr").textContent = j.error || "That didn’t work."; return; } S.home.vendor = j.vendor; S.busy = {}; closeTerms(); toast("Your Google Calendar is disconnected."); shell(); });
  }
  /* ================= not signed in: welcome, join, sign in ================= */
  function welcome(msg) {
    closeMenu();
    host.innerHTML = '<div class="vn-wrap" style="max-width:980px">' +
      '<div class="vn-top"><div class="vn-brand"><img src="' + ROOT + 'aotc_final.gif" alt="AOTC"><div><b>AOTC partner portal</b><small>Mobile billboard operators</small></div></div><a class="vn-btn sm ghost" href="' + ROOT + 'index.html">adsofthecentury.net</a></div>' +
      '<div class="vp-hero"><h2>Run AOTC campaigns in your city.</h2><p>AOTC books mobile billboard campaigns nationwide. Partners we add to the network get the ones in their area: the place, the dates, the times and what AOTC pays. You say yes or no.</p>' +
      '<div class="vp-steps"><div><b>1. Request to join</b>Your company, your name and your email. AOTC reviews every request.</div><div><b>2. Set your password</b>When AOTC adds you, we email you the link. Then keep your trucks, rates and states up to date.</div><div><b>3. Answer requests</b>Right here, in one tap. Connect your calendar so we only ask when you&rsquo;re free.</div></div></div>' +
      '<div class="vn-seg" role="group" style="margin-bottom:12px"><button type="button" data-tab="join" aria-pressed="' + (S.tab === "join") + '">Request to join the network</button><button type="button" data-tab="signin" aria-pressed="' + (S.tab === "signin") + '">I already joined: sign in</button></div>' +
      '<div class="vn-card" id="pCard"></div></div>';
    if (S.tab === "signin") signinForm(msg); else joinForm(msg);
  }
  function signinForm(msg) {
    $("#pCard").innerHTML = '<div style="max-width:440px">' + f("pEm", "Email", "", "email", ' autocomplete="username"') + f("pPw", "Password", "", "password", ' autocomplete="current-password"') +
      '<button type="button" class="vn-btn p wide" id="pIn" style="margin-top:18px">Sign in</button><p class="vn-err" id="pErr" role="alert">' + esc(msg || "") + "</p>" +
      '<p class="vn-fine"><button type="button" class="vn-btn xs ghost" data-act="forgotshow">Forgot your password?</button> Or call (773) 708-1400.</p>' + forgotHtml(true) +
      (DEMO ? '<p class="vn-demo">Local demo: <b>pat@demo-led.test</b> / <b>demo</b>. Nothing here reaches Google.</p>' : "") + "</div>";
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
  /* forgot the password: the Apps Script emails a link to set a new one (or the VendorNet invitation, if they never set one) */
  function forgotHtml(hidden) {
    return '<div class="vp-forgot" id="pFg"' + (hidden ? " hidden" : "") + ">" + f("pFgEm", "Your sign-in email", "", "email", ' autocomplete="username"') +
      '<button type="button" class="vn-btn sm" data-act="forgot" style="margin-top:10px">Email me a link</button><p class="vn-fine" id="pFgMsg" role="status"></p></div>';
  }
  function forgot(btn) {
    var em = $("#pFgEm").value.trim(), msg = $("#pFgMsg"); if (!em) { msg.textContent = "Type the email you sign in with."; return; }
    btn.disabled = true; api("vForgot", { email: em }).then(function (j) { btn.disabled = false; msg.textContent = j.ok ? j.message : (j.error || "That didn’t work."); });
  }
  /* the link in a VendorNet invitation (#invite=…) or a password email (#reset=…): set the password, accept the Terms if
     they haven't, and the portal opens. The link works once; setting a password ends every older link. */
  function claim(link) {
    closeMenu(); S.claim = null;
    host.innerHTML = '<div class="vn-wrap" style="max-width:980px"><div class="vn-top"><div class="vn-brand"><img src="' + ROOT + 'aotc_final.gif" alt="AOTC"><div><b>AOTC VendorNet</b><small>Mobile billboard operators</small></div></div><a class="vn-btn sm ghost" href="' + ROOT + 'index.html">adsofthecentury.net</a></div>' +
      '<div class="vn-card vp-claim" id="pCard"><p class="vn-sub">Checking your link&hellip;</p></div></div>';
    api("vLink", { link: link }).then(function (j) {
      var c = $("#pCard");
      if (!j.ok) { c.innerHTML = "<h3>This link has run out</h3><p class=\"vn-sub\" style=\"margin-top:6px\">" + esc(j.error || "") + "</p>" + forgotHtml(false) + '<p class="vn-fine" style="margin-top:12px"><button type="button" class="vn-btn xs ghost" data-tab="signin">Sign in instead</button></p>'; return; }
      S.claim = { link: link, needTerms: !!j.needTerms, kind: j.kind };
      c.innerHTML = "<h3>" + (j.kind === "invite" ? "Welcome to VendorNet" : "Set a new password") + '</h3><p class="vn-sub" style="margin-top:6px">' +
        (j.kind === "invite" ? esc(j.company) + ": AOTC added you to its partner network. Every AOTC campaign request comes through VendorNet. Choose a password to answer in one tap." : esc(j.company) + ": choose a new password.") + "</p>" +
        '<p class="vn-fine" style="margin-top:10px">Your sign-in email: <b>' + esc(j.email) + "</b></p>" +
        f("cPw", "Choose a password (8+ characters)", "", "password", ' autocomplete="new-password"') + f("cPw2", "Type it again", "", "password", ' autocomplete="new-password"') +
        (j.needTerms ? agreeBox("cTerms") : "") +
        '<button type="button" class="vn-btn p wide" data-act="claim" style="margin-top:18px">' + (j.kind === "invite" ? "Set my password and open VendorNet" : "Save and sign in") + '</button><p class="vn-err" id="cErr" role="alert"></p>';
      setTimeout(function () { var p = $("#cPw"); if (p) p.focus(); }, 50);
    });
  }
  function doClaim(btn) {
    var pw = $("#cPw").value, err = $("#cErr"), label = btn.textContent; err.textContent = "";
    if (pw.length < 8) { err.textContent = "Choose a password of at least 8 characters."; $("#cPw").focus(); return; }
    if (pw !== $("#cPw2").value) { err.textContent = "The two passwords don’t match."; $("#cPw2").focus(); return; }
    if (S.claim.needTerms && !$("#cTerms").checked) { err.textContent = "Tick the box to accept the Partner Service Terms."; $("#cTermsL").classList.add("bad"); return; }
    btn.disabled = true; btn.textContent = "Saving…";
    api("vClaim", { link: S.claim.link, password: pw, terms: S.claim.needTerms ? true : undefined }).then(function (j) {
      btn.disabled = false; btn.textContent = label;
      if (!j.ok) { err.textContent = j.error || "That didn’t work."; return; }
      var first = S.claim.kind === "invite"; S.claim = null; try { history.replaceState(null, "", location.pathname + location.search); } catch (x) {}
      S.token = j.token; lput(KEY, j.token); S.view = first ? "profile" : "overview"; toast(first ? "Your password is set. Welcome to VendorNet: check your operating information below." : "Your password is set.", 6000); home();
    });
  }
  /* asking to join: nobody joins on their own. The request (company, name and email required) emails AOTC; AOTC adds the
     company to VendorNet, which emails them a link to set their password and accept the Partner Service Terms. Then they
     keep their operating information (trucks, rates, states, cities) up to date in Profile. */
  function joinForm(msg) {
    $("#pCard").innerHTML = '<h3 style="font-size:20px;font-weight:800">Request to join AOTC&rsquo;s partner network</h3><p class="vn-sub">AOTC reviews every request. If we add you, we email you a link to set your VendorNet password.</p>' +
      '<div class="vn-grid2">' + f("jCo", "Company *", "", "text", ' autocomplete="organization"') + f("jName", "Your name *", "", "text", ' autocomplete="name"') + f("jEm", "Email *", "", "email", ' autocomplete="email"') + f("jPh", "Phone", "", "tel", ' autocomplete="tel"') + "</div>" +
      '<p class="vn-fine" style="margin-top:10px">Your trucks, rates, home base and the states you work go in your profile once you&rsquo;re signed in.</p>' +
      '<input class="vp-hp" id="jHoney" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="button" class="vn-btn p" id="jGo" style="margin-top:18px">Request to join the network</button><p class="vn-err" id="jErr" role="alert">' + esc(msg || "") + "</p>" +
      (DEMO ? '<p class="vn-demo">Local demo: nothing here reaches Google or emails anyone.</p>' : "");
    $("#jGo").addEventListener("click", join);
  }
  function join() {
    var err = $("#jErr"), b = $("#jGo"); err.textContent = "";
    var x = { company: $("#jCo").value, contact: $("#jName").value, email: $("#jEm").value, phone: $("#jPh").value, _honey: $("#jHoney").value };   // the rest goes in their profile once signed in
    var miss = [["jCo", x.company], ["jName", x.contact], ["jEm", x.email]].filter(function (m) { return !String(m[1]).trim(); })[0];
    if (miss) { err.textContent = "Your company, your name and your email are needed."; $("#" + miss[0]).focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(x.email.trim())) { err.textContent = "Check the email address."; $("#jEm").focus(); return; }
    b.disabled = true; b.textContent = "Sending…";
    api("vRequest", { vendor: x }).then(function (j) {
      b.disabled = false; b.textContent = "Request to join the network";
      if (!j.ok) { err.textContent = j.error || "That didn’t go through."; return; }
      $("#pCard").innerHTML = '<h3 style="font-size:20px;font-weight:800">Request sent</h3><p class="vn-sub" style="margin-top:6px">' + esc(j.message || "Thank you. AOTC has your request.") + '</p><p class="vn-fine" style="margin-top:10px">Questions: (773) 708-1400.</p>';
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
      '<div class="vn-card"><h2 style="font-size:24px;font-weight:800;letter-spacing:-.01em">Welcome to VendorNet</h2><p class="vn-sub" style="margin-top:6px">Here are the terms for working together. They&rsquo;re short and in plain words. Have a read, tick the box and you&rsquo;re in.</p>' +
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
    var acc = l.filter(function (q) { return q.status === "accepted" || q.status === "confirmed"; }), up = acc.filter(function (q) { return (q.endDate || q.startDate) >= t; }).sort(function (a, b) { return a.startDate < b.startDate ? -1 : 1; });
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
      (!compact && (q.status === "accepted" || q.status === "confirmed") ? "<dt>Your calendar</dt><dd>" + (q.onCalendar ? q.onCalendar + " event" + (q.onCalendar > 1 ? "s" : "") + " added" : esc(q.calNote ? "Not added: " + q.calNote : "")) + "</dd>" : "") + "</dl>";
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
      if (qs.some(function (q) { return q.status === "accepted" || q.status === "confirmed"; })) return "";
      if (busy[dk]) return '<span class="vp-fb busy">Busy</span>';
      return qs.length ? "" : '<span class="vp-fb free">Free</span>';
    }
    m.innerHTML = '<div class="vp-head"><div><p class="vp-eye">Your calendar</p><h1>' + MON[first.getMonth()] + " " + first.getFullYear() + '</h1></div><div class="vn-acts" style="margin:0"><button type="button" class="vn-btn sm" data-mo="-1" aria-label="Previous month">&lsaquo;</button><button type="button" class="vn-btn sm" data-mo="0">Today</button><button type="button" class="vn-btn sm" data-mo="1" aria-label="Next month">&rsaquo;</button></div></div>' +
      '<div class="vp-legend">' + (cal ? '<span><i class="freex"></i>Free</span><span><i class="busyx"></i>Busy</span>' : "") + '<span><i class="sent"></i>AOTC route: waiting for your answer</span><span><i class="accepted"></i>AOTC route: accepted (AOTC confirms)</span><span><i class="confirmed"></i>Confirmed: yours</span><span><i class="declined"></i>AOTC route: declined</span><span><i class="withdrawn"></i>Withdrawn by AOTC or went to another partner</span></div>' +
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
          '<p class="vn-fine">Requests go to several partners and are awarded first come, first served: the route is yours once AOTC confirms it with you. ' + (S.home.vendor.calendarOk ? "Accepting puts it on your Google Calendar (one event a day, reminders a day and 3 hours before) and emails you every detail." : "Accepting emails you every detail (connect your Google Calendar and it goes on your calendar too).") + ' It also confirms the <a href="#terms" data-terms>Partner Service Terms</a> apply to this route, including following local, state and federal law.</p>' : "") + "</section>"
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
        ["Google Calendar", v.calendarOk ? "Connected: " + v.calendarId : "Not connected"]];
      el.innerHTML = '<h3>Your company, trucks and rates <button type="button" class="vn-btn sm" data-act="edit">Edit</button></h3><p class="vn-fine">AOTC sees these when choosing a partner for a campaign.</p>' +
        '<dl class="vp-dl wide">' + rows.map(function (r) { return "<dt>" + r[0] + "</dt><dd>" + (r[1] ? esc(r[1]) : '<span class="vn-fine">Not set</span>') + "</dd>"; }).join("") + "</dl>" +
        '<div class="vn-acts"><button type="button" class="vn-btn sm' + (v.calendarOk ? " ghost" : "") + '" data-act="connectcal">' + (v.calendarOk ? "Google Calendar settings" : "Connect Google Calendar") + "</button></div>";
      return;
    }
    el.innerHTML = '<h3>Edit your company, trucks and rates</h3>' +
      '<div class="vn-grid2">' + f("eCo", "Company", v.company) + f("eName", "Your name", v.contact) + f("eEm", "Email (requests come here)", v.email, "email") + f("ePh", "Phone", v.phone, "tel") + "</div>" +
      '<div class="vn-grid2">' + f("eWeb", "Website", v.website, "url") + f("eBase", "Where your trucks are based", v.base) + "</div>" +
      '<label class="vn-l">States you operate in</label>' + statesPicker(v.states) + f("eCities", "Cities you cover", v.cities) +
      '<div class="vn-grid3">' + f("eTrucks", "Your trucks", v.trucks) + f("eHr", "Rate per hour ($)", v.rateHour, "number") + f("eDay", "Rate per day ($)", v.rateDay, "number") + "</div>" + f("eRateN", "Anything about your rates", v.rateNotes) +
      f("ePw", "New password <small>(leave empty to keep it)</small>", "", "password", ' autocomplete="new-password"') +
      '<div class="vn-acts"><button type="button" class="vn-btn p" data-act="save">Save changes</button><button type="button" class="vn-btn ghost" data-act="cancel">Cancel</button><span class="vn-err" id="eErr"></span></div>';
  }
  function save() {
    var err = $("#eErr"), b = $('[data-act="save"]'), x = { company: $("#eCo").value, contact: $("#eName").value, email: $("#eEm").value, phone: $("#ePh").value, website: $("#eWeb").value, base: $("#eBase").value, states: picked(),
      cities: $("#eCities").value, trucks: $("#eTrucks").value, rateHour: $("#eHr").value, rateDay: $("#eDay").value, rateNotes: $("#eRateN").value,   // the calendar connects with "Continue with Google", not here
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
        toast(yes ? (j.events ? "Accepted. " + j.events + " event" + (j.events > 1 ? "s are" : " is") + " on your Google Calendar. AOTC confirms the route with you." : "Accepted. AOTC confirms the route with you; the details are in your email." + (j.calNote ? " (Calendar: " + j.calNote + ")" : "")) : "Declined. Thanks for letting us know.", 8000);
        S.busy = {}; home(true);
      });
      return;
    }
    var a = t.getAttribute("data-act");
    if (a === "terms") { openTerms(); return; }
    if (a === "connectcal") { openConnect(); return; }
    if (a === "connect") { connect(t); return; }
    if (a === "caloff") { calOff(t); return; }
    if (a === "closeterms") { closeTerms(); return; }
    if (a === "howcal") { var hw = $("#pHow"); if (hw) hw.hidden = !hw.hidden; return; }
    if (a === "acceptterms") {
      if (!$("#gTerms").checked) { $("#gErr").textContent = "Tick the box to accept the Partner Service Terms."; $("#gTermsL").classList.add("bad"); return; }
      t.disabled = true; api("vTerms", { terms: true }).then(function (j) { t.disabled = false; if (!j.ok) { $("#gErr").textContent = j.error || "That didn’t save."; return; } S.home.vendor = j.vendor; toast("Thank you. Welcome to your portal."); shell(); });
      return;
    }
    if (a === "claim") { doClaim(t); return; }
    if (a === "forgot") { forgot(t); return; }
    if (a === "forgotshow") { var fg = $("#pFg"); if (fg) { fg.hidden = !fg.hidden; if (!fg.hidden) { var em = $("#pEm"); $("#pFgEm").value = em ? em.value : ""; $("#pFgEm").focus(); } } return; }
    if (a === "out") { S.token = null; lput(KEY, null); S.home = null; S.tab = "signin"; S.busy = {}; S.month = null; S.pick = ""; S.view = "overview"; S.justJoined = false; try { history.replaceState(null, "", location.pathname + location.search); } catch (x) {} welcome(); }
    else if (a === "refresh") { closeMenu(); S.busy = {}; home(true).then(function () { toast("Up to date."); }); }
    else if (a === "save") save();
    else if (a === "edit") { S.editing = true; details(); }
    else if (a === "cancel") { S.editing = false; details(); }
    else if (a === "rmlogo") { api("vSave", { logoOnly: true, logo: "" }).then(function (j) { if (j.ok) { S.home.vendor = j.vendor; shell(); } }); }
    else if (a === "copyref") { var r = $("#pRef"); (navigator.clipboard ? navigator.clipboard.writeText(r.value) : Promise.reject()).then(function () { toast("Copied."); }, function () { r.select(); doc.execCommand("copy"); toast("Copied."); }); }
  });
  doc.addEventListener("keydown", function (e) { if (e.key === "Escape") { var vm = $("#vtModal"); if (vm && !vm.hidden) { closeTerms(); return; } var d = $("#vpDrop"); if (d && !d.hidden) { closeMenu(); $("#vpMenuBtn").focus(); } } });
  function linkIn(h) { return (String(h || "").match(/(?:invite|reset)=([\w-]+\.[\w-]+)/) || [])[1] || ""; }
  window.addEventListener("hashchange", function () {
    var h = location.hash.slice(1), r = (h.match(/req=([\w-]+)/) || [])[1];
    if (linkIn(h)) { claim(linkIn(h)); return; }
    if (h === "terms" || h === "privacy") { openTerms(h === "privacy" ? "privacy" : ""); return; }
    if (r && S.home) { S.focus = r; go("calendar"); return; }   // an email's link while the portal is already open
    if (S.home && VIEWS.some(function (x) { return x[0] === h; }) && h !== S.view) go(h);
  });

  var h0 = location.hash.slice(1); if (VIEWS.some(function (x) { return x[0] === h0; })) S.view = h0;
  if (S.focus) S.view = "calendar";
  if (linkIn(h0)) claim(linkIn(h0));   // an invitation or a password email
  else if (S.token) home(); else { S.tab = S.focus ? "signin" : "join"; welcome(); }
  if (h0 === "terms" || h0 === "privacy") setTimeout(function () { openTerms(h0 === "privacy" ? "privacy" : ""); }, 300);   // the links in AOTC's emails, and the Privacy Policy's address
})();
