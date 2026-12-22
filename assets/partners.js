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
  /* the Terms below are AOTC's own wording (requested Dec 6, 2026); a new version here (and VN.TERMS in Code.js) makes every partner accept again */
  var TERMS_V = "2026-12-07";
  function termsArticle() {
    var n = 0, toc = [], out = "", num = {};
    // one numbered section (each paragraph a numbered clause, 7.1, 7.2 ...); {s:key} in any text becomes that section's number
    function sec(key, title, paras) {
      n++; num[key] = n; toc.push('<a href="#vt-' + key + '">' + n + ". " + title + "</a>");
      out += '<h2 id="vt-' + key + '">' + n + ". " + title + "</h2>" + paras.map(function (p, i) { return "<p><b>" + n + "." + (i + 1) + "</b> " + p + "</p>"; }).join("");
    }
    sec("defs", "Definitions", [
      "&ldquo;<b>AOTC</b>&rdquo; means AOTC, LLC (Ads of the Century) and its successors and assigns. &ldquo;<b>AOTC Parties</b>&rdquo; means AOTC and its owners, members, managers, officers, employees, agents, contractors, successors, assigns and Clients.",
      "&ldquo;<b>Vendor</b>&rdquo; means the company AOTC admits to VendorNet. &ldquo;<b>Operator</b>&rdquo; means every owner, driver, operator, employee, agent, helper and subcontractor of the Vendor who works on, rides on or handles anything for an AOTC Request or Route.",
      "&ldquo;<b>VendorNet</b>&rdquo; means AOTC&rsquo;s partner network and the partner portal, emails, texts and tools through which AOTC sends Requests and the Vendor answers them. &ldquo;<b>Request</b>&rdquo; means a campaign request AOTC sends the Vendor, with its location, dates, times, Route Fee and AOTC&rsquo;s notes. &ldquo;<b>Route</b>&rdquo; means the mobile billboard campaign, run, job or service described in a Request.",
      "&ldquo;<b>Acceptance</b>&rdquo; means the Vendor&rsquo;s yes to a Request, given by any means: in VendorNet, by email, by text, by phone or in person, including when AOTC records the Vendor&rsquo;s yes in VendorNet. &ldquo;<b>Confirmed Route</b>&rdquo; means a Route AOTC has awarded to the Vendor under section {s:award}. An Acceptance alone never makes a Confirmed Route.",
      "&ldquo;<b>Route Fee</b>&rdquo; means the amount stated in the Request for the whole Route, however it was worked out (by the hour, by the day or as a flat amount). &ldquo;<b>Campaign Start</b>&rdquo; means the date and start time of the Route stated in the Request, in the local time of the Route.",
      "&ldquo;<b>Client</b>&rdquo; means AOTC&rsquo;s customer whose advertising a Route carries, and anyone acting for that customer. &ldquo;<b>AOTC Live Route</b>&rdquo; (the Golden Ticket) means AOTC&rsquo;s live route tool, in which the Operator signs in with the operator code AOTC provides, shares the vehicle&rsquo;s GPS location and uploads Coverage. &ldquo;<b>Coverage</b>&rdquo; means the photos and video section {s:live} requires.",
      "&ldquo;<b>Losses</b>&rdquo; means all losses, lost revenue, lost profits, lost business, refunds, credits, make-goods, discounts, damages, fines, penalties, judgments, settlements, costs and expenses, including reasonable attorneys&rsquo; fees, arbitration and court costs, and the cost of replacement services. &ldquo;<b>Claim</b>&rdquo; and &ldquo;<b>Dispute</b>&rdquo; have the broad meaning section {s:arbitration} gives them.",
      "&ldquo;<b>Written notice</b>&rdquo; to AOTC means an email to info@adsofthecentury.net from the Vendor&rsquo;s VendorNet sign-in email (or a letter signed by the Vendor), effective when AOTC receives it. &ldquo;<b>Including</b>&rdquo; always means &ldquo;including without limitation&rdquo;. &ldquo;<b>Sole discretion</b>&rdquo; means AOTC&rsquo;s decision alone, for any reason or no reason, which the Vendor may not challenge."
    ]);
    sec("accept", "Acceptance of these Terms", [
      "These Partner Service Terms, including the Privacy Policy in section {s:privacy} (together, the &ldquo;<b>Terms</b>&rdquo;), are a binding contract between AOTC and the Vendor. The Vendor accepts them by ticking &ldquo;I agree&rdquo; when it sets its VendorNet password or when the portal asks it to accept a new version, and again each time it accepts a Request. Ticking the box is the Vendor&rsquo;s electronic signature and has the same effect as a handwritten signature.",
      "The person who ticks the box confirms that he or she has read these Terms, is at least 18 years old and is authorized to bind the Vendor. The Vendor accepts these Terms for itself and for every Operator, will make every Operator follow them, and is responsible for every act and omission of every Operator as if it were the Vendor&rsquo;s own.",
      "Signing in to VendorNet, accepting any Request, performing any part of a Route, using the AOTC Live Route, or accepting any payment from AOTC also accepts these Terms, even if the box was not ticked.",
      "The Vendor confirms that it had the chance to read these Terms in full and to consult a lawyer of its choice before accepting them, that it accepts them freely, and that it is not relying on any statement, promise or representation that is not written in these Terms."
    ]);
    sec("join", "Joining VendorNet", [
      "VendorNet is by invitation. A company asks to join with the &ldquo;Request to join the network&rdquo; form; AOTC decides, at its sole discretion and without giving reasons, whether to admit it. Asking to join creates no obligation for AOTC and no relationship between AOTC and the company.",
      "When AOTC admits a company, AOTC emails a link to set its VendorNet password (or gives it a password). The Vendor keeps its operating information in VendorNet complete, accurate and current: company, contact, email, phone, home base, states and cities served, vehicles, screens, equipment and rates. AOTC may rely on that information without checking it, and the Vendor answers for any Losses caused by information that is wrong.",
      "The Vendor keeps its sign-in and every operator code private, is responsible for everything done with them, and tells AOTC at once if either may have been seen by anyone else. AOTC never sees a password; it may email the Vendor a link to set a new one, or set a temporary one at the Vendor&rsquo;s request.",
      "AOTC is not obliged to send the Vendor any Request or any number of Requests. VendorNet is not exclusive for either party, and nothing in these Terms promises the Vendor any volume of work or income."
    ]);
    sec("contractor", "AOTC is the presiding contractor", [
      "Every Route is AOTC&rsquo;s work. Routes are provided to AOTC&rsquo;s Clients by AOTC and its network of vendors, with AOTC as the presiding contractor. The Vendor performs each Confirmed Route for AOTC as AOTC&rsquo;s subcontractor and as an independent contractor.",
      "Nothing in these Terms or in any Route makes the Vendor or any Operator an employee, partner, joint venturer, franchisee or agent of AOTC. The Vendor alone controls the manner of its work, within these Terms and each Request, and has no authority to bind AOTC, make any promise for AOTC or speak for AOTC.",
      "The Vendor alone is responsible for its Operators&rsquo; hiring, supervision, training, wages, overtime, benefits, payroll taxes, withholdings, unemployment insurance, workers&rsquo; compensation and every other employer obligation, and for its own income, sales and other taxes. AOTC withholds nothing and may report payments to the Vendor to the tax authorities (for example on Form 1099). The Vendor gives AOTC a completed IRS Form W-9 before AOTC pays it, and answers for any Claim that an Operator is AOTC&rsquo;s employee."
    ]);
    sec("first", "These Terms come first", [
      "These Terms govern every Request, every Acceptance and every Route. They take priority over any verbal agreement, phone call, text message, email, chat, quote, estimate, proposal, invoice, purchase order, rate card or other document, including any terms printed on or attached to a Vendor invoice or estimate, all of which have no effect to the extent they add to or differ from these Terms.",
      "If a Request, an automatic message, a calendar event, a status in VendorNet, an email, or anything an AOTC employee, representative or contractor says or writes conflicts with these Terms, these Terms control. Only an owner or manager of AOTC can change these Terms or waive any part of them, and only in a writing that refers to these Terms expressly. The details in a Request (location, dates, times, Route Fee and AOTC&rsquo;s notes) are part of that Route."
    ]);
    sec("fee", "The Route Fee and what it includes", [
      "The Route Fee is the complete and only price for the whole Confirmed Route, performed as booked. It is earned only by completing the Route; time spent does not earn it, even when it was worked out from an hourly or daily rate.",
      "The Route Fee includes every cost of performing the Route: fuel or, for an electric vehicle, charging; the vehicle, trailer, screens, lights, generator, batteries, power, playback equipment and software; the driver and every other Operator; travel to and from the Route and between its stops; setup and teardown; maintenance and repairs; insurance; permits and licenses; and everything else the Vendor needs. Fuel and charging are never billed to AOTC as an extra cost, except only as section {s:incomplete}.4 allows when a Route is not completed.",
      "No other fee, surcharge, minimum, travel charge, standby or waiting charge, overtime, cancellation fee, rush fee or other charge applies to any Route unless an owner or manager of AOTC agreed to it in writing before the Route began."
    ]);
    sec("award", "Requests, Acceptance and award: first come, first served", [
      "A Request is an invitation to the Vendor to offer to perform a Route. It is not an offer that the Vendor can accept to create a contract for that Route. AOTC often sends the same Request to several vendors at the same time.",
      "<b>Accepting a Request does not give the Vendor the Route.</b> The Vendor&rsquo;s Acceptance is the Vendor&rsquo;s firm offer to perform the Route on the terms of the Request and these Terms. The Vendor may withdraw an Acceptance only as section {s:withdraw} allows.",
      "Routes are awarded first come, first served: as a rule, to the first qualified vendor whose Acceptance AOTC receives. AOTC may nevertheless award any Route to any vendor, or to no vendor, at its sole discretion, including for reasons of availability, location, equipment, rates, past performance, insurance, Client preference or timing. A Vendor that accepts later, or that was not chosen, has no claim of any kind.",
      "A Route is awarded to the Vendor, and becomes a Confirmed Route, only when AOTC confirms it to the Vendor personally: by an email from info@adsofthecentury.net or another AOTC address, by a phone call or text from AOTC, or in VendorNet, or when AOTC gives the Vendor the operator code for that Route. Automatic messages are not an award: the acceptance email, a calendar event added to the Vendor&rsquo;s calendar, a status or badge in VendorNet, and any receipt or notification sent when the Vendor accepts.",
      "Until a Route is awarded to the Vendor, AOTC may withdraw the Request, change it, or tell the Vendor that the Route went to another vendor, at any time and without liability. Any calendar event added for it is removed. No Route Fee and no payment for preparation, holding the date, turning away other work, travel or any other reason is owed for a Route that was not awarded to the Vendor.",
      "Before accepting a Request, the Vendor confirms that it has a suitable, working, insured vehicle and qualified Operators available for the whole Route, that it can lawfully operate at the Route&rsquo;s locations and times, and that it has read the Request and these Terms. From its Acceptance until AOTC awards the Route or tells the Vendor that it went elsewhere, the Vendor keeps itself available for the Route.",
      "Once a Route is awarded, the Vendor must perform it exactly as booked: at the locations, on the dates and through the times stated, with the screens running the Client&rsquo;s advertising as AOTC provides it.",
      "The Vendor may not subcontract, assign, delegate or hand off a Request or a Confirmed Route, or any part of one, to any other company or person without AOTC&rsquo;s prior written approval. A Route performed by anyone AOTC did not approve is not performed under these Terms and earns no Route Fee."
    ]);
    sec("withdraw", "Withdrawing an Acceptance or a Confirmed Route", [
      "Once the Vendor has accepted a Request, whether or not AOTC has awarded the Route yet, the Vendor may not rescind, cancel or withdraw its Acceptance or the Route except by written notice to AOTC that AOTC receives at least <b>48 hours before the Campaign Start</b>. The Vendor should also call (773) 708-1400 to make sure AOTC has the notice.",
      "A withdrawal made on time ends the Vendor&rsquo;s duty to perform that Route; no Route Fee or other amount is owed for it by either party. AOTC may take withdrawals into account when deciding whether to send the Vendor future Requests.",
      "A withdrawal of a Confirmed Route received less than 48 hours before the Campaign Start, a withdrawal not made in writing, or simply not showing up, is non-performance under section {s:nonperf}."
    ]);
    sec("cancel", "Changes and cancellation by AOTC or the Client", [
      "AOTC may change, reschedule, shorten or cancel any Request or Route at any time, including after it is confirmed, for any reason, including because the Client changed or cancelled its order.",
      "<b>Client cancellation before the Route begins.</b> If a Client cancels, postpones or changes a Route before the Route begins, AOTC owes the Vendor nothing: no Route Fee and no payment for inconvenience, scheduling, holding the date, turning away other work, preparation, travel or any other reason.",
      "<b>Client cancellation within 24 hours.</b> If a Client cancels a Confirmed Route within the 24 hours before the Campaign Start, AOTC and the Vendor may, in good faith, discuss a mutual agreement to compensate the Vendor for the inconvenience. AOTC is not required to make any payment on any Client cancellation, and nothing is owed unless an owner or manager of AOTC agrees to a specific amount in writing.",
      "<b>Cancellation by AOTC.</b> If AOTC itself cancels a Route before it begins, nothing is owed for it. If AOTC or the Client ends a Route early, after it began, for a reason that is not the fault of the Vendor or its Operators, AOTC may, at its sole discretion, pay part of the Route Fee for the part completed with the required Coverage.",
      "AOTC is not liable for any Losses the Vendor suffers because a Request or Route was changed, withdrawn, postponed, shortened, awarded to another vendor or cancelled, including the cost of other work turned away."
    ]);
    sec("nonperf", "Non-performance: the Vendor answers for AOTC&rsquo;s losses", [
      "If the Vendor does not perform a Confirmed Route, in whole or in part, for any reason, including scheduling conflicts or double booking, mechanical or vehicle trouble, screen, light, generator, battery, power, software or playback failure, staffing, illness, late arrival, leaving early, traffic, a tow, a ticket or a police stop, weather the Vendor was not equipped for, missing permits or insurance, or any other reason (other than a withdrawal made on time under section {s:withdraw}), the Vendor is in breach of contract and is liable for all loss of revenue and other Losses AOTC sustains because of the failure to operate within the Confirmed Route and its scope of performance.",
      "Those Losses include: every refund, credit, discount or make-good AOTC gives the Client; the revenue AOTC loses on that Route and on any later order the Client cancels or does not place because of the failure; the cost of a replacement vendor above the Route Fee; rush, rebooking and administrative costs; and any amount the Client claims from AOTC.",
      "The Vendor compensates AOTC for those Losses, as AOTC chooses: in money, paid within 15 days after AOTC&rsquo;s written demand; or in free services, meaning Routes the Vendor performs for AOTC at no charge, at times and places AOTC sets, until their value at the Vendor&rsquo;s own rates equals the Losses; or both. AOTC may also deduct the Losses from any amount it owes the Vendor.",
      "Arriving late, stopping early or skipping booked locations or stops is non-performance of that part of the Route. Repeated non-performance is grounds for removal from VendorNet under section {s:removal}."
    ]);
    sec("payment", "Payment: on completion, net 30", [
      "AOTC pays the Route Fee for a Confirmed Route within 30 days (net 30) after all of these have happened: the Route is fully completed as booked; the Coverage required by section {s:live} is uploaded in the AOTC Live Route; AOTC has a correct invoice; and AOTC has the Vendor&rsquo;s completed Form W-9. Payment is not due, and no part of the Route Fee is earned, until the whole Route is finished.",
      "A correct invoice names the Vendor, the Route (location and dates), the Route Fee from the Request and nothing else, and is sent to info@adsofthecentury.net. An invoice AOTC does not receive within 60 days after a Route ends is waived, and the Route Fee for that Route is then not owed.",
      "AOTC pays by check, ACH or another method it chooses. No interest, late fee or collection charge applies to any amount. If AOTC disputes any part of an invoice, AOTC pays the undisputed part and the rest is resolved under these Terms. Any objection the Vendor has to a payment or a deduction must reach AOTC in writing within 30 days after the payment or deduction, or it is waived.",
      "AOTC may deduct from any amount it owes the Vendor any amount the Vendor owes AOTC under these Terms, on any Route, including Losses, fines, refunds and repayments."
    ]);
    sec("incomplete", "No pay for incomplete Routes", [
      "If a Route is interrupted, cut short, cancelled or not performed as booked because of the Vendor&rsquo;s vehicle, screens, lights, generator, batteries, power, software, playback, connectivity, staffing, Operators, permits, insurance, weather preparedness, or any other issue that arises on the Vendor&rsquo;s side while engaged with the Route, or if any such issue leads AOTC to refund, credit or compensate the Client in whole or in part, the Vendor and its Operators will not be paid for that Route.",
      "Operations are paid for the completion of the Route, not by the hour. The Vendor has no right to be paid, in whole or in part, for incomplete services, including the hours or part of the Route that were completed before the issue.",
      "Section {s:nonperf} also applies: the Vendor answers for AOTC&rsquo;s Losses caused by the incomplete Route, and AOTC may deduct them from any amount it owes the Vendor.",
      "<b>Fuel and charging on an incomplete Route.</b> Only when a Route is cancelled or cut short under this section, and the Vendor is therefore not paid, AOTC may reimburse the fuel, or for an electric vehicle the charging fees, actually used on that Route before it ended. AOTC considers it only if the Vendor sends AOTC the original itemized receipts (showing the date, time, place, quantity and amount) within 7 days after the Route ended; AOTC decides the amount, up to what it finds reasonable for the part of the Route driven, and may deduct any Losses from it. No receipts, no reimbursement. No other cost is reimbursed."
    ]);
    sec("live", "The AOTC Live Route and Coverage: required on every Route", [
      "On every Confirmed Route, an Operator signs in to the AOTC Live Route with the operator code AOTC provides before the Campaign Start, and shares the vehicle&rsquo;s live GPS location from the start of the Route to its end, without gaps. The Operator keeps the phone charged, powered and mounted, and uses the free tracking app AOTC describes when the phone&rsquo;s screen will be locked.",
      "During the Route the Operator uploads Coverage in the AOTC Live Route as the Route runs: <b>at least 2 photos and 1 video in every hour</b> of the Route. Each photo and video is taken at a different location (at least 150 meters, about 500 feet, from the others that hour) that is relevant to the Route and/or the Client&rsquo;s requested stopping points, and shows the Client&rsquo;s ad playing on the screens, clearly and legibly. Each video is at least 10 seconds long.",
      "Coverage is genuine: taken on that Route at the time and place it shows, unedited except for cropping, never reused from another Route, never staged elsewhere. If there is no signal, the Operator uploads it within 1 hour after the Route ends, with its true time and place. Photos and video of another brand in the rotation are never uploaded to a Client&rsquo;s campaign.",
      "Photos and video are taken only when the vehicle is safely and lawfully stopped, or by a passenger, and never by the driver while driving.",
      "The operator code is for the Vendor&rsquo;s Operators only. It is never given to the Client or anyone else.",
      "AOTC Live Route records (GPS, times and Coverage) are conclusive as to whether, where and when a Route was run and covered. Not using the AOTC Live Route, not sharing GPS for the whole Route, or not uploading the required Coverage is a material breach of these Terms, and the Route is then not completed for section {s:incomplete}."
    ]);
    sec("run", "How Routes are run", [
      "The Operator arrives at the first location at least 15 minutes before the Campaign Start, ready to run, and follows the locations, route, stops and times in the Request and AOTC&rsquo;s instructions during the Route.",
      "From the Campaign Start to the end of the Route, the screens play only the advertising AOTC provides for that Route, in the rotation and order AOTC sets, at full brightness, without interruption. No other advertising, message or content is shown, and the Vendor&rsquo;s own name, phone number, website and other branding or contact information are covered or turned off, unless AOTC approves otherwise in writing.",
      "Operators behave professionally and courteously, follow every traffic law, do not use a handheld phone while driving, do not drink alcohol or use drugs before or during a Route, and do not speak to the public, the press or the Client about AOTC, the Client, the Route or its pricing beyond pointing them to AOTC.",
      "The Vendor tells AOTC at once, by phone at (773) 708-1400, of anything that may delay, interrupt or affect a Route, including a breakdown, an accident, an injury, a police stop or a screen failure. Telling AOTC does not excuse the non-performance."
    ]);
    sec("fines", "Fees, fines, penalties and tickets: the Vendor&rsquo;s sole responsibility", [
      "All fees, tolls, parking charges, meter fees, tickets, citations, fines, towing, booting and impound costs, permit and license fees, penalties, assessments and other charges incurred by the Vendor or its Operators, on or off an AOTC Route, are the sole responsibility of the Vendor.",
      "AOTC is not liable for any added expenditure incurred by the Vendor&rsquo;s operations team, including fuel and charging (section {s:fee}), repairs, maintenance, breakdowns, replacement equipment, insurance and deductibles, wages and overtime, meals, lodging, legal costs and lost time.",
      "If any such charge is billed to or collected from AOTC or a Client, the Vendor repays AOTC in full within 15 days, and AOTC may deduct it from any amount it owes the Vendor."
    ]);
    sec("law", "Following the law, permits and safety", [
      "The Vendor and its Operators are solely responsible for knowing, understanding and following every local, state and federal law, ordinance, permit requirement and regulation that applies to their vehicles, drivers and operations wherever a Route takes them, including mobile billboard, digital sign, traffic, parking, idling, noise, lighting, vehicle, commercial driver, hours-of-service, licensing, labor and insurance rules.",
      "The Vendor obtains and pays for every permit and license a Route requires, unless the Request says AOTC will obtain it. If a law, a permit or an officer prevents part of a Route, the Vendor follows the law and tells AOTC at once; the part not performed is not paid.",
      "Accepting these Terms, and accepting each Request, confirms that the Vendor and its Operators understand these obligations and will follow the law."
    ]);
    sec("vehicles", "Vehicles, equipment and insurance", [
      "The Vendor keeps every vehicle and every piece of equipment used on a Route safe, roadworthy, registered, inspected, clean and in good working order, and uses only drivers who hold a valid license for the vehicle and a safe driving record.",
      "The Vendor carries, at its own cost and for as long as it is in VendorNet, commercial auto liability, commercial general liability and workers&rsquo; compensation insurance, each at the levels the law requires and at any higher level AOTC states in writing; names AOTC as an additional insured when AOTC asks; and gives AOTC proof of insurance on request. Insurance limits never limit the Vendor&rsquo;s liability.",
      "The Vendor alone is responsible for any accident, injury, death, or loss of or damage to property involving its vehicles, equipment, Operators or Routes, and for the loss of, theft of or damage to its own vehicles and equipment, however caused."
    ]);
    sec("risk", "Assumption of risk and release", [
      "The Vendor understands that mobile billboard work involves driving and parking in traffic, crowds, events, construction, night and bad weather, and working around vehicles, generators, electrical equipment and the public, and that these activities carry risks of accident, injury, illness, death, theft and damage to property. The Vendor knowingly and voluntarily assumes all of those risks, for itself and its Operators, whether they are known or unknown, and whether they arise from the conditions of a Route, a location, an event, a Client, a third party or AOTC&rsquo;s instructions.",
      "To the fullest extent permitted by law, the Vendor, for itself and its Operators and their heirs, estates and representatives, releases and forever discharges the AOTC Parties from every Claim for injury, illness, death, or loss of or damage to property connected with any Request, Route, location, event or the AOTC Live Route, including Claims based on the negligence of an AOTC Party. This release does not cover any Claim that the law does not allow to be released.",
      "The Vendor is solely responsible for the safety, training, supervision and compensation of its Operators, and for any injury to them; their sole remedy for a work injury is against the Vendor and its workers&rsquo; compensation insurance."
    ]);
    sec("conf", "Confidentiality of AOTC&rsquo;s operations (non-disclosure)", [
      "Everything the Vendor and its Operators learn through AOTC or VendorNet is AOTC&rsquo;s confidential information, including: every Request and Route, and its locations, schedules, timing, routes and stops; AOTC&rsquo;s processes, methods, systems and tools, including the AOTC Live Route and its codes; AOTC&rsquo;s prices, Route Fees, margins and terms; the identity of AOTC&rsquo;s Clients and prospects; the fact that AOTC uses vendors, and that the Vendor provides assistance to AOTC; and any third-party operations involved in AOTC&rsquo;s campaigns.",
      "The Vendor and its Operators will not disclose any of it, directly or indirectly, in any form, to anyone, including AOTC&rsquo;s Clients and their staff, agencies and agents; event organizers, venues and sponsors; other vendors; the media; social media; and any other person or company with an interest in the campaigns. They will use it only to perform Routes for AOTC, and will return or delete it when AOTC asks.",
      "All communication with a Client about any Route goes through AOTC. If a Client, or anyone else interested in a campaign, contacts the Vendor or an Operator, they say only that the campaign is AOTC&rsquo;s and refer them to AOTC at (773) 708-1400.",
      "This duty lasts while the Vendor is in VendorNet and for 5 years afterwards, and for as long as the law protects any trade secret. If the law requires a disclosure, the Vendor tells AOTC first (where the law allows) and discloses only what is required.",
      "The Vendor and its Operators will not make any public statement, post or review that disparages AOTC, its services, its Clients or its people, or that reveals AOTC&rsquo;s confidential information.",
      "A breach of this section, or of section {s:noncirc}, would cause AOTC harm that money alone cannot repair. AOTC may obtain an injunction or other court order to stop it, without posting a bond and without proving actual damages, in addition to every other remedy."
    ]);
    sec("noncirc", "AOTC&rsquo;s work stays with AOTC (non-circumvention)", [
      "All operations AOTC gives the Vendor are sought to provide service by AOTC and its network of vendors, with AOTC as the presiding contractor. The Vendor and its Operators may not pitch, recommend, reference or discuss any Route, or the operations they perform for AOTC, with anyone outside AOTC, including AOTC&rsquo;s Clients.",
      "While the Vendor is in VendorNet and for 24 months afterwards, the Vendor and its Operators may not, directly or through anyone else, solicit, quote, offer, sell or perform any advertising, mobile billboard or related service to any Client or prospect they met or learned of through AOTC, except through AOTC; may not hand a Client a business card, flyer, phone number, website or other contact information; and may not hire or solicit any AOTC employee or contractor.",
      "If the Vendor or any of its Operators breaks this section, the Vendor will pay AOTC a minimum of <b>$10,000 for each breach</b>. Because the loss of future business varies, this amount is a minimum, not a cap: AOTC may also recover any greater Losses it shows. The Vendor will also be removed from the Vendor Network established by AOTC."
    ]);
    sec("content", "Photos, video and content belong to AOTC", [
      "Every photo, video, recording and other content taken, uploaded or shared on or for an AOTC Route, including through the AOTC Live Route, belongs to AOTC from the moment it is made. The Vendor assigns to AOTC all rights, title and interest in it, including copyright.",
      "The Vendor waives, and has each Operator waive, any moral rights and any claim to credit or approval, and confirms it has every right and consent needed to make this assignment, including the consent of any Operator who appears in the content to the use of his or her image, voice and likeness.",
      "AOTC may use, edit, publish, share and license that content for marketing and for any commercial purpose, in pursuit of profit, in any medium, worldwide and forever, without further permission, credit or payment to the Vendor or its Operators. The Vendor may not publish or share it without AOTC&rsquo;s written permission."
    ]);
    sec("calendar", "Your calendar", [
      "Connecting a Google Calendar is optional. The Vendor connects it in the partner portal by signing in with Google and allowing AOTC VendorNet to see, create, change and delete events on the Google calendars the Vendor owns (or, where AOTC agrees, by sharing a calendar with AOTC&rsquo;s account with &ldquo;Make changes to events&rdquo;). By connecting it, the Vendor gives AOTC permission to see the events on it, including the Vendor&rsquo;s own bookings and clients, and when it is busy or free, and to create, change and delete events on it for the Requests the Vendor accepts (one event for each day of a Route, with its place, times and AOTC&rsquo;s notes), and agrees that AOTC keeps that permission until the Vendor disconnects.",
      "The Vendor can disconnect at any time, in the partner portal or in its Google Account; AOTC then stops reading the calendar and stops adding Routes to it. A calendar event, or the lack of one, never awards, confirms or changes a Route: these Terms and AOTC&rsquo;s confirmation under section {s:award} govern."
    ]);
    sec("privacy", "Privacy Policy", [
      "<b>Who we are.</b> This Privacy Policy explains how AOTC, LLC (Ads of the Century), Chicago, Illinois, collects, uses, shares and protects information about Vendors, their Operators and people who ask to join VendorNet. Questions: info@adsofthecentury.net or (773) 708-1400.",
      "<b>What we collect.</b> (a) What you give us: company name, contact name, email, phone, website, home base, states and cities served, vehicles, screens, rates, logo, invoices, Form W-9 and payment details. (b) Your VendorNet account: your sign-in email; your password, which we keep only as a salted one-way hash that nobody can read; and when you accepted each version of these Terms. (c) Your Requests: what we sent you, your answers, notes and timestamps. (d) The AOTC Live Route: the vehicle&rsquo;s GPS locations and times during a Route, and the photos and video you upload with their time and place. (e) Your Google Calendar, only if you connect it: the events on it and when you are busy or free, and the events we add for Routes you accept. (f) Messages you send us and records of calls. (g) Technical data needed to keep you signed in, such as a sign-in token stored in your browser.",
      "<b>How we use it.</b> To run VendorNet; to decide which Requests to send you; to check your availability; to add, update and remove the events for Routes you accept on your calendar; to award, run, track and prove Routes; to pay you; to communicate with you; to keep VendorNet secure; to keep records; to enforce these Terms; and to meet legal obligations. Photos and video from Routes are AOTC&rsquo;s content (section {s:content}).",
      "<b>Google user data.</b> When you connect your Google Calendar, AOTC asks Google only for permission to see, create, change and delete events on the Google calendars you own, and for your Google account email; never for other people&rsquo;s calendars, your sharing settings or anything else in your Google account. AOTC uses that access only to show your availability in VendorNet and to AOTC staff planning Routes, and to create, update and delete the events for the Requests you accept. AOTC does not use Google user data for advertising, does not sell it, and does not transfer it to anyone except as needed to provide these features, for security, or to comply with the law. AOTC&rsquo;s use and transfer of information received from Google APIs adheres to the Google API Services User Data Policy, including the Limited Use requirements. You can remove AOTC&rsquo;s access at any time in the partner portal or at myaccount.google.com/permissions.",
      "<b>Who we share it with.</b> AOTC does not sell your personal information. We share it only: with the service providers that run VendorNet and the AOTC Live Route for us (including Google, for Gmail, Sheets, Apps Script, Calendar and Drive; Cloudflare; and Vercel), who may use it only to provide their services; with Clients, the Route Coverage and route locations for their own campaigns, but never your identity unless you agree; with professional advisers, insurers and payment providers; when the law, a court or a government authority requires it, or to protect the rights, safety or property of AOTC or others; and with a buyer or successor if AOTC&rsquo;s business, or part of it, is sold, merged or transferred.",
      "<b>How long we keep it.</b> For as long as you are in VendorNet, and afterwards for as long as needed for the purposes above, for disputes and to meet legal, tax and accounting obligations (generally 7 years for Route, payment and acceptance records). Your Google Calendar permission is kept until you disconnect, and is then deleted. Join requests that AOTC declines may be kept for up to 2 years.",
      "<b>Security.</b> We protect information with measures appropriate to a small business, including encrypted connections, one-way hashed passwords, signed one-time links and access limited to AOTC staff who need it. No system is completely secure; section {s:security} applies.",
      "<b>Your choices.</b> You can see and correct your operating information in your Profile at any time, disconnect your Google Calendar, and ask us at info@adsofthecentury.net for a copy of your information or to delete it. We will do so within a reasonable time, except for information we must or may keep under these Terms or the law. Depending on where you live, you may have additional rights under local privacy laws, which you can exercise the same way.",
      "<b>Children.</b> VendorNet is for businesses and people who are at least 18 years old. We do not knowingly collect information from children.",
      "<b>Changes.</b> We may update this Privacy Policy with these Terms (section {s:updates}). The version in force is always shown here, at adsofthecentury.net/partners.html#privacy."
    ]);
    sec("security", "Data and cybersecurity", [
      "AOTC keeps the information described in section {s:privacy} in good faith and with the commercially reasonable care it uses for its own business.",
      "The Vendor acknowledges that no system is completely secure, and that rapid advances in artificial intelligence, and the current lack of practical post-quantum cryptography, limit any business&rsquo;s ability to guarantee the security of data.",
      "To the fullest extent permitted by law, AOTC is not liable for any loss, theft, breach, or unauthorized or inadvertent access, use, disclosure, sale or transfer of that information by any third party, however it happens, and the Vendor releases AOTC from any such Claim. AOTC will notify the Vendor of a breach where the law requires.",
      "The Vendor gives AOTC only the information VendorNet and its Routes need, and keeps its own systems, devices, sign-ins and codes secure."
    ]);
    sec("comms", "Communications and electronic records", [
      "The Vendor agrees to receive Requests, confirmations, notices and other messages from AOTC by email, text message, phone (including automated or prerecorded calls and texts where the law allows) and in VendorNet, at the contact details in its profile, and agrees that these Terms, notices and records may be provided and kept electronically.",
      "AOTC sends notices to the Vendor at its VendorNet sign-in email, effective when sent. The Vendor sends written notice to AOTC as section {s:defs}.8 describes. Notices about a Dispute follow section {s:arbitration}."
    ]);
    sec("records", "AOTC&rsquo;s records are the record", [
      "AOTC&rsquo;s records, including VendorNet&rsquo;s records of Requests, Acceptances, awards, withdrawals, answers and their times, the version of these Terms the Vendor accepted and when, emails, texts, call logs, AOTC Live Route GPS and Coverage, and payment records, are conclusive evidence of what they record, unless the Vendor proves them wrong with clear and convincing evidence.",
      "The Vendor agrees that electronic records and copies of them are as valid and admissible as originals in any arbitration or court proceeding, and will not object to them because they are electronic. The Vendor keeps its own records of each Route for at least 2 years and gives AOTC copies on request."
    ]);
    sec("breach", "Breach and AOTC&rsquo;s remedies", [
      "If the Vendor or any of its Operators breaks these Terms, including by not performing a Confirmed Route, not using the AOTC Live Route or not uploading the required Coverage, AOTC may, at its sole discretion, do any or all of these, in addition to every other right and remedy it has: withhold all or part of the compensation for the Route or Routes affected; require compensation for its Losses under section {s:nonperf}; deduct any amount the Vendor owes from any payment; stop sending Requests; and suspend or remove the Vendor from VendorNet.",
      "AOTC&rsquo;s rights and remedies are cumulative. Choosing one does not give up any other, and AOTC&rsquo;s delay in using one is not a waiver of it."
    ]);
    sec("liability", "AOTC&rsquo;s liability is limited", [
      "AOTC provides VendorNet, the AOTC Live Route and its other tools &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind, express or implied, including warranties of merchantability, fitness for a particular purpose and non-infringement, and does not promise that they will be uninterrupted, error-free, accurate or secure, or that any Request will be sent or any Route awarded.",
      "To the fullest extent permitted by law, the AOTC Parties are not liable for any indirect, incidental, special, consequential, exemplary or punitive damages, or for lost profits, lost revenue, lost business, lost opportunities or lost data, however caused and on any theory of liability, even if AOTC was told they were possible.",
      "To the fullest extent permitted by law, the AOTC Parties&rsquo; total liability for all Claims connected with these Terms, VendorNet or any Request or Route will never exceed the unpaid Route Fee for the single Confirmed Route the Claim concerns, or $100 if the Claim concerns no Confirmed Route.",
      "AOTC is not liable for any delay or failure caused by a Client, an event organizer, a venue, weather, a public authority, a network, software or service outage, a cyberattack, or anything else outside AOTC&rsquo;s reasonable control.",
      "These limits are an essential part of the bargain between AOTC and the Vendor: without them, AOTC would not admit the Vendor to VendorNet or send it any Request."
    ]);
    sec("indemnity", "The Vendor protects AOTC (indemnity)", [
      "The Vendor will defend, indemnify and hold harmless the AOTC Parties from and against every Claim, demand, lawsuit, arbitration, proceeding and Loss arising from or connected with: the acts or omissions of the Vendor or its Operators; their vehicles, equipment, driving and Routes; any breach of these Terms; any violation of any law or of anyone&rsquo;s rights; any Claim by an Operator against an AOTC Party; and any Claim that an Operator is an employee of an AOTC Party.",
      "AOTC may choose its own counsel at the Vendor&rsquo;s cost and control the defense. The Vendor may not settle any Claim that affects an AOTC Party without AOTC&rsquo;s written consent."
    ]);
    sec("nosue", "No lawsuits against AOTC: release and covenant not to sue", [
      "To the fullest extent permitted by law, the Vendor, for itself and its Operators, owners, heirs, successors and assigns, waives any right to sue any AOTC Party, covenants never to sue any AOTC Party, and releases the AOTC Parties from all Claims, known or unknown, suspected or unsuspected, connected with these Terms, VendorNet, any Request, any Route, the AOTC Live Route, any payment or any other dealing between them.",
      "Any Claim that cannot lawfully be waived or released must be brought only in binding individual arbitration under section {s:arbitration}, never in court, and is subject to the limits of section {s:liability}.",
      "The Vendor waives any statute or legal principle that would otherwise limit a general release to Claims known or suspected at the time it is given."
    ]);
    sec("arbitration", "Binding individual arbitration, class action waiver and jury waiver", [
      "<b>What is covered.</b> &ldquo;Dispute&rdquo; and &ldquo;Claim&rdquo; mean every claim, controversy or dispute of any kind between the Vendor or any Operator and any AOTC Party, past, present or future, however it arises: under these Terms or any earlier version, VendorNet, any Request, Acceptance, award, withdrawal or Route, any payment or deduction, the AOTC Live Route, the AOTC website, any communication, or any other relationship or dealing between them, whether based on contract, tort (including negligence, personal injury, death and property damage), statute, regulation, fraud, misrepresentation or any other legal or equitable theory, including Claims that arose before the Vendor accepted these Terms, and including any dispute about the scope, validity, enforceability or arbitrability of this section.",
      "<b>Notice and talk first.</b> Before starting arbitration, the party with a Dispute sends the other a written notice describing it and the relief wanted (to AOTC: info@adsofthecentury.net), and both try in good faith to resolve it for 30 days. A Dispute started without this notice must be dismissed.",
      "<b>Binding arbitration.</b> Every Dispute not resolved informally, and not waived or released under section {s:nosue}, is resolved only by final and binding arbitration before a single arbitrator administered by the American Arbitration Association under its Commercial Arbitration Rules, in Cook County, Illinois (or by video, if the arbitrator allows). The Federal Arbitration Act governs this section. The arbitrator, and not a court, decides every question about the scope, validity, enforceability or arbitrability of this section. The arbitrator applies these Terms as written, including their limits of liability, and may not award punitive or exemplary damages or any relief that these Terms exclude. The arbitration and its result are confidential, except as needed to enforce the award. Judgment on the award may be entered in any court with jurisdiction.",
      "<b>Costs.</b> Each party pays its own attorneys&rsquo; fees and costs and half of the arbitration fees, except that if AOTC prevails, the Vendor pays AOTC&rsquo;s reasonable attorneys&rsquo; fees, costs and its share of the arbitration fees.",
      "<b>Individual claims only.</b> Every Dispute is brought and resolved only individually. The Vendor waives any right to bring, join or take part in any class, collective, consolidated, mass or representative action or arbitration, or to act as a private attorney general. The arbitrator may not consolidate Disputes of different vendors or award relief to anyone but the individual party. If this waiver is found unenforceable for any Dispute, that Dispute goes to court and is stayed until every arbitrable Dispute has been arbitrated, and the rest of this section still applies.",
      "<b>Jury waiver.</b> To the fullest extent permitted by law, the Vendor and AOTC each waive any right to a jury trial in any Dispute that, for any reason, is heard in court.",
      "<b>One year.</b> Any Dispute must be started within one year after it arose, or it is barred forever, regardless of any longer period the law would otherwise allow.",
      "<b>AOTC&rsquo;s court rights.</b> Nothing in this section stops AOTC from going to court to collect any amount the Vendor owes, or to obtain an injunction or other relief to protect its confidential information, Clients, content or rights under sections {s:conf} and {s:noncirc}. For those cases, and for entering an award, the Vendor submits to the personal jurisdiction of, and agrees to venue in, the state and federal courts in Cook County, Illinois.",
      "<b>Governing law.</b> These Terms and every Dispute are governed by the laws of the State of Illinois, without regard to its conflict-of-law rules, and, for this section, by the Federal Arbitration Act.",
      "This section survives the end of these Terms, the Vendor&rsquo;s removal from or leaving VendorNet, and the end of any Route."
    ]);
    sec("removal", "Suspension and removal", [
      "AOTC may suspend or remove the Vendor from VendorNet, withdraw any pending Request or Acceptance, or close the Vendor&rsquo;s sign-in, at any time, for any reason or for no reason, at its sole discretion, with or without notice. The Vendor may leave VendorNet by written notice, but not in a way that avoids a Confirmed Route (section {s:withdraw} applies).",
      "Removal or leaving does not end any duty the Vendor already has, any amount it owes AOTC, or any section of these Terms that by its nature continues, including sections {s:fee}, {s:nonperf}, {s:payment}, {s:incomplete}, {s:fines}, {s:risk}, {s:conf}, {s:noncirc}, {s:content}, {s:privacy}, {s:security}, {s:records}, {s:breach}, {s:liability}, {s:indemnity}, {s:nosue}, {s:arbitration} and {s:general}."
    ]);
    sec("general", "General", [
      "If any part of these Terms is found unenforceable, it is changed to the minimum extent needed to make it enforceable (or, if that is not possible, removed), and the rest stays in full force. AOTC&rsquo;s choosing not to enforce any part of these Terms at any time is not a waiver of it.",
      "The Vendor may not assign or transfer these Terms or any Request or Route, by contract, merger, sale or otherwise. AOTC may assign them, in whole or in part, to any affiliate or successor. These Terms bind and benefit the parties and their permitted successors and assigns; the AOTC Parties may enforce the sections that protect them. No one else has any rights under these Terms.",
      "AOTC is not responsible for any failure or delay caused by events outside its reasonable control, including acts of God, weather, fire, flood, epidemic, war, terrorism, civil unrest, strikes, government action, the cancellation or change of an event or Client order, and failures of the internet, software, hosting or communications services.",
      "These Terms, with each Request&rsquo;s details and AOTC&rsquo;s confirmation of each Route, are the whole agreement between AOTC and the Vendor about VendorNet, Requests and Routes, and replace every earlier version, discussion and understanding. Headings are for convenience only and do not change the meaning of any section. Nothing in these Terms is interpreted against AOTC because AOTC wrote it. If these Terms are translated, the English version controls."
    ]);
    sec("updates", "Updates and questions", [
      "AOTC may update these Terms, including the Privacy Policy, at any time. The version in force when the Vendor accepts a Request applies to that Request and its Route. AOTC shows the current version, and its date, here in the partner portal, and asks the Vendor to accept each new version before answering another Request. Continuing to use VendorNet after a new version is posted also accepts it.",
      "Questions about these Terms or the Privacy Policy: info@adsofthecentury.net or (773) 708-1400."
    ]);
    out = out.replace(/\{s:(\w+)\}/g, function (m, k) { return num[k] ? String(num[k]) : m; });
    return '<p class="vp-eye">Version ' + TERMS_V + '</p><h1>AOTC Partner Service Terms and Privacy Policy</h1>' +
      '<p class="vt-lead">These Terms are a binding contract between AOTC, LLC and the Vendor. Accepting a request does not give you the route: AOTC awards routes first come, first served and confirms each one with you (section ' + num.award + '). These Terms decide when the Vendor is paid and when it is not, what the Vendor owes AOTC if a route is not performed, and include a release, binding individual arbitration, and waivers of the right to sue, of class actions and of jury trials (sections ' + num.nosue + " and " + num.arbitration + '). The Privacy Policy is section ' + num.privacy + '. Please read every section. Questions: (773) 708-1400.</p>' +
      '<nav class="vt-toc" aria-label="Sections">' + toc.join("") + "</nav>" + out;
  }
  // the Terms panel; "privacy" (partners.html#privacy, the Privacy Policy's public address) opens it at that section
  function openTerms(at) {
    closeMenu(); var m = $("#vtModal");
    if (!m) { m = doc.createElement("div"); m.id = "vtModal"; m.className = "vt-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); doc.body.appendChild(m); }
    m.setAttribute("aria-label", "AOTC Partner Service Terms and Privacy Policy");
    m.innerHTML = '<div class="vt-box"><div class="vt-box-h"><b>Partner Service Terms and Privacy Policy</b><button type="button" class="vn-x" data-act="closeterms" aria-label="Close">&times;</button></div><article class="vt-body vt-fine">' + termsArticle() + '</article><div class="vt-box-f"><button type="button" class="vn-btn" data-act="closeterms">Close</button></div></div>';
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
      '<div class="vn-card"><h2 style="font-size:24px;font-weight:800;letter-spacing:-.01em">Before you continue</h2><p class="vn-sub" style="margin-top:6px">Please read and accept AOTC&rsquo;s Partner Service Terms and Privacy Policy (version ' + TERMS_V + ').</p>' +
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
