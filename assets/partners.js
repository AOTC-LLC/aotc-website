/* The AOTC partner portal (partners.html): mobile billboard operators in AOTC's network (VendorNet) answer AOTC's requests.
   - Nobody joins on their own: "Request to join the network" (company, name and email required) emails AOTC. AOTC adds the
     company in VendorNet, which emails a link to set the password (#invite=...) and accept the Partner Service Terms; then
     they keep their operating information up to date in Profile. "Forgot your password?" emails a #reset= link.
   - Their Google Calendar, shared with AOTC's account with "Make changes to events", is optional: AOTC reads their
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
  /* the Terms below are AOTC's own wording (requested Dec 6, 2026); a new version here (and VN.TERMS in Code.js) makes every partner accept again */
  var TERMS_V = "2026-12-06";
  function termsArticle() {
    var n = 0, toc = [], out = "";
    // one numbered section; each paragraph becomes a numbered clause (5.1, 5.2 ...)
    function sec(title, paras) {
      n++; toc.push('<a href="#vt' + n + '">' + n + ". " + title + "</a>");
      out += '<h2 id="vt' + n + '">' + n + ". " + title + "</h2>" + paras.map(function (p, i) { return "<p><b>" + n + "." + (i + 1) + "</b> " + p + "</p>"; }).join("");
    }
    sec("Definitions", [
      "&ldquo;<b>AOTC</b>&rdquo; means AOTC, LLC (Ads of the Century), and its successors and assigns. &ldquo;<b>Vendor</b>&rdquo; means the company AOTC admits to VendorNet, and &ldquo;<b>Operator</b>&rdquo; means every owner, driver, operator, employee, agent, helper and subcontractor of the Vendor who works on, rides on or handles anything for an AOTC Route.",
      "&ldquo;<b>VendorNet</b>&rdquo; means AOTC&rsquo;s partner network and the partner portal, emails and tools through which AOTC sends Requests and the Vendor answers them. &ldquo;<b>Request</b>&rdquo; means a campaign request AOTC sends the Vendor, with its location, dates, times, Route Fee and AOTC&rsquo;s notes.",
      "&ldquo;<b>Route</b>&rdquo; means the mobile billboard campaign, run, job or service described in a Request. A Route becomes a &ldquo;<b>Confirmed Route</b>&rdquo; the moment the Vendor accepts it by any means: in VendorNet, by email, by text, by phone or in person, including when AOTC records the Vendor&rsquo;s yes in VendorNet.",
      "&ldquo;<b>Route Fee</b>&rdquo; means the amount stated in the Request for the whole Route, however it was worked out (by the hour, by the day or as a flat amount). &ldquo;<b>Campaign Start</b>&rdquo; means the date and start time of the Route stated in the Request, in the local time of the Route.",
      "&ldquo;<b>Client</b>&rdquo; means AOTC&rsquo;s customer whose advertising a Route carries, and anyone acting for that customer. &ldquo;<b>AOTC Live Route</b>&rdquo; (the Golden Ticket) means AOTC&rsquo;s live route tool, in which the Operator signs in with the operator code AOTC provides, shares the vehicle&rsquo;s GPS location and uploads Coverage. &ldquo;<b>Coverage</b>&rdquo; means the photos and video section 13 requires.",
      "&ldquo;<b>Losses</b>&rdquo; means all losses, lost revenue, lost profits, lost business, refunds, credits, make-goods, discounts, damages, fines, penalties, judgments, settlements, costs and expenses, including reasonable attorneys&rsquo; fees and the cost of replacement services. &ldquo;<b>Written notice</b>&rdquo; to AOTC means an email to info@adsofthecentury.net from the Vendor&rsquo;s VendorNet sign-in email (or a letter signed by the Vendor), effective when AOTC receives it. &ldquo;<b>Including</b>&rdquo; always means &ldquo;including without limitation&rdquo;."
    ]);
    sec("Acceptance of these Terms", [
      "These Partner Service Terms (the &ldquo;<b>Terms</b>&rdquo;) are a binding agreement between AOTC and the Vendor. The Vendor accepts them by ticking &ldquo;I agree&rdquo; when it sets its VendorNet password or when the portal asks it to accept a new version, and again each time it accepts a Route. Ticking the box is the Vendor&rsquo;s electronic signature and has the same effect as a handwritten signature.",
      "The person who ticks the box confirms that he or she is authorized to bind the Vendor. The Vendor accepts these Terms for itself and for every Operator, will make every Operator follow them, and is responsible for every act and omission of every Operator as if it were the Vendor&rsquo;s own.",
      "Accepting any Route, or performing any part of one, also accepts these Terms for that Route, even if the Vendor has not ticked the box."
    ]);
    sec("Joining VendorNet", [
      "VendorNet is by invitation. A company asks to join with the &ldquo;Request to join the network&rdquo; form; AOTC decides, at its sole discretion and without giving reasons, whether to admit it. Asking to join creates no obligation for AOTC.",
      "When AOTC admits a company, AOTC emails a link to set its VendorNet password. The Vendor keeps its operating information in VendorNet complete, accurate and current: company, contact, email, phone, home base, states and cities served, vehicles, screens, equipment and rates. AOTC may rely on that information without checking it.",
      "The Vendor keeps its sign-in and every operator code private, is responsible for everything done with them, and tells AOTC at once if either may have been seen by anyone else. AOTC never sees a password; it may email the Vendor a link to set a new one, or set a temporary one at the Vendor&rsquo;s request.",
      "AOTC is not obliged to send the Vendor any Request or any number of Requests, and the Vendor is free to decline any Request it has not accepted. VendorNet is not exclusive for either party."
    ]);
    sec("AOTC is the presiding contractor", [
      "Every Route is AOTC&rsquo;s work. Routes are provided to AOTC&rsquo;s Clients by AOTC and its network of vendors, with AOTC as the presiding contractor. The Vendor performs each Confirmed Route for AOTC as AOTC&rsquo;s subcontractor and as an independent contractor.",
      "Nothing in these Terms or in any Route makes the Vendor or any Operator an employee, partner, joint venturer, franchisee or agent of AOTC. The Vendor alone controls the manner of its work, within these Terms and each Request, and has no authority to bind AOTC, make any promise for AOTC or speak for AOTC.",
      "The Vendor alone is responsible for its Operators&rsquo; hiring, supervision, wages, overtime, benefits, payroll taxes, withholdings, unemployment insurance, workers&rsquo; compensation and every other employer obligation, and for its own income, sales and other taxes. AOTC withholds nothing and may report payments to the Vendor to the tax authorities (for example on Form 1099). The Vendor gives AOTC a completed IRS Form W-9 before AOTC pays it."
    ]);
    sec("These Terms come first", [
      "These Terms govern every Request and every Route. They take priority over any verbal agreement, phone call, text message, email, chat, quote, estimate, proposal, invoice, purchase order, rate card or other document, including any terms printed on or attached to a Vendor invoice or estimate, all of which have no effect to the extent they add to or differ from these Terms.",
      "Nothing changes these Terms, and no term is added to a Route, unless AOTC agrees to it in writing signed (or emailed from info@adsofthecentury.net) by AOTC. The details in a Request (location, dates, times, Route Fee and AOTC&rsquo;s notes) are part of that Route."
    ]);
    sec("The Route Fee and what it includes", [
      "The Route Fee is the complete and only price for the whole Confirmed Route, performed as booked. It is earned only by completing the Route; time spent does not earn it, even when it was worked out from an hourly or daily rate.",
      "The Route Fee includes every cost of performing the Route: fuel or, for an electric vehicle, charging; the vehicle, trailer, screens, lights, generator, batteries, power, playback equipment and software; the driver and every other Operator; travel to and from the Route and between its stops; setup and teardown; maintenance and repairs; insurance; permits and licenses; and everything else the Vendor needs. Fuel and charging are never billed to AOTC as an extra cost, except only as section 12.4 allows when a Route is not completed.",
      "No other fee, surcharge, minimum, travel charge, standby or waiting charge, overtime, cancellation fee, rush fee or other charge applies to any Route unless AOTC agreed to it in writing before the Route began."
    ]);
    sec("Accepting a Route", [
      "Before accepting a Request, the Vendor confirms that it has a suitable, working, insured vehicle and qualified Operators available for the whole Route, that it can lawfully operate at the Route&rsquo;s locations and times, and that it has read the Request.",
      "Once the Vendor accepts, the Route is a Confirmed Route and binds the Vendor to perform it exactly as booked: at the locations, on the dates and through the times stated, with the screens running the Client&rsquo;s advertising as AOTC provides it.",
      "The Vendor may not subcontract, assign, delegate or hand off a Confirmed Route, or any part of one, to any other company or person without AOTC&rsquo;s prior written approval. A Route performed by anyone AOTC did not approve is not performed under these Terms and earns no Route Fee."
    ]);
    sec("Withdrawing from a Confirmed Route", [
      "Once the Vendor has confirmed a Route, it may not rescind, cancel or withdraw from it except by written notice to AOTC that AOTC receives at least <b>48 hours before the Campaign Start</b>. The Vendor should also call (773) 708-1400 to make sure AOTC has the notice.",
      "A withdrawal made on time ends the Vendor&rsquo;s duty to perform that Route; no Route Fee or other amount is owed for it by either party. AOTC may take withdrawals into account when deciding whether to send the Vendor future Requests.",
      "A withdrawal received less than 48 hours before the Campaign Start, a withdrawal not made in writing, or simply not showing up, is non-performance under section 10."
    ]);
    sec("Changes and cancellation by AOTC or the Client", [
      "AOTC may change, reschedule, shorten or cancel any Route at any time, including after it is confirmed, for any reason, including because the Client changed or cancelled its order.",
      "<b>Client cancellation before the Route begins.</b> If a Client cancels, postpones or changes a Route before the Route begins, AOTC owes the Vendor nothing: no Route Fee and no payment for inconvenience, scheduling, holding the date, turning away other work, preparation, travel or any other reason.",
      "<b>Client cancellation within 24 hours.</b> If a Client cancels a Route within the 24 hours before the Campaign Start, AOTC and the Vendor may, in good faith, discuss a mutual agreement to compensate the Vendor for the inconvenience. AOTC is not required to make any payment on any Client cancellation, and nothing is owed unless AOTC agrees to a specific amount in writing.",
      "<b>Cancellation by AOTC.</b> If AOTC itself cancels a Route before it begins, nothing is owed for it. If AOTC or the Client ends a Route early, after it began, for a reason that is not the fault of the Vendor or its Operators, AOTC may, at its sole discretion, pay part of the Route Fee for the part completed with the required Coverage.",
      "AOTC is not liable for any Losses the Vendor suffers because a Route was changed, postponed, shortened or cancelled, including the cost of other work turned away."
    ]);
    sec("Non-performance: the Vendor answers for AOTC&rsquo;s losses", [
      "If the Vendor accepts a Route and then does not perform it, in whole or in part, for any reason, including scheduling conflicts or double booking, mechanical or vehicle trouble, screen, light, generator, battery, power, software or playback failure, staffing, illness, late arrival, leaving early, traffic, a tow, a ticket or a police stop, weather the Vendor was not equipped for, missing permits or insurance, or any other reason (other than a withdrawal made on time under section 8), the Vendor is in breach of contract and is liable for all loss of revenue and other Losses AOTC sustains because of the failure to operate within the Confirmed Route and its scope of performance.",
      "Those Losses include: every refund, credit, discount or make-good AOTC gives the Client; the revenue AOTC loses on that Route and on any later order the Client cancels or does not place because of the failure; the cost of a replacement vendor above the Route Fee; rush, rebooking and administrative costs; and any amount the Client claims from AOTC.",
      "The Vendor compensates AOTC for those Losses, as AOTC chooses: in money, paid within 15 days after AOTC&rsquo;s written demand; or in free services, meaning Routes the Vendor performs for AOTC at no charge, at times and places AOTC sets, until their value at the Vendor&rsquo;s own rates equals the Losses; or both. AOTC may also deduct the Losses from any amount it owes the Vendor.",
      "Arriving late, stopping early or skipping booked locations or stops is non-performance of that part of the Route. Repeated non-performance is grounds for removal from VendorNet under section 27."
    ]);
    sec("Payment: on completion, net 30", [
      "AOTC pays the Route Fee for a Confirmed Route within 30 days (net 30) after all of these have happened: the Route is fully completed as booked; the Coverage required by section 13 is uploaded in the AOTC Live Route; AOTC has a correct invoice; and AOTC has the Vendor&rsquo;s completed Form W-9. Payment is not due, and no part of the Route Fee is earned, until the whole Route is finished.",
      "A correct invoice names the Vendor, the Route (location and dates), the Route Fee from the Request and nothing else, and is sent to info@adsofthecentury.net. An invoice AOTC does not receive within 60 days after a Route ends is waived, and the Route Fee for that Route is then not owed.",
      "AOTC pays by check, ACH or another method it chooses. No interest, late fee or collection charge applies to any amount. If AOTC disputes any part of an invoice, AOTC pays the undisputed part and the parties resolve the rest under these Terms.",
      "AOTC may deduct from any amount it owes the Vendor any amount the Vendor owes AOTC under these Terms, on any Route, including Losses, fines, refunds and repayments."
    ]);
    sec("No pay for incomplete Routes", [
      "If a Route is interrupted, cut short, cancelled or not performed as booked because of the Vendor&rsquo;s vehicle, screens, lights, generator, batteries, power, software, playback, connectivity, staffing, Operators, permits, insurance, weather preparedness, or any other issue that arises on the Vendor&rsquo;s side while engaged with the Route, or if any such issue leads AOTC to refund, credit or compensate the Client in whole or in part, the Vendor and its Operators will not be paid for that Route.",
      "Operations are paid for the completion of the Route, not by the hour. The Vendor has no right to be paid, in whole or in part, for incomplete services, including the hours or part of the Route that were completed before the issue.",
      "Section 10 also applies: the Vendor answers for AOTC&rsquo;s Losses caused by the incomplete Route, and AOTC may deduct them from any amount it owes the Vendor.",
      "<b>Fuel and charging on an incomplete Route.</b> Only when a Route is cancelled or cut short under this section, and the Vendor is therefore not paid, AOTC may reimburse the fuel, or for an electric vehicle the charging fees, actually used on that Route before it ended. AOTC considers it only if the Vendor sends AOTC the original itemized receipts (showing the date, time, place, quantity and amount) within 7 days after the Route ended; AOTC decides the amount, up to what it finds reasonable for the part of the Route driven, and may deduct any Losses from it. No receipts, no reimbursement. No other cost is reimbursed."
    ]);
    sec("The AOTC Live Route and Coverage: required on every Route", [
      "On every Route, an Operator signs in to the AOTC Live Route with the operator code AOTC provides before the Campaign Start, and shares the vehicle&rsquo;s live GPS location from the start of the Route to its end, without gaps. The Operator keeps the phone charged, powered and mounted, and uses the free tracking app AOTC describes when the phone&rsquo;s screen will be locked.",
      "During the Route the Operator uploads Coverage in the AOTC Live Route as the Route runs: <b>at least 2 photos and 1 video in every hour</b> of the Route. Each photo and video is taken at a different location (at least 150 meters, about 500 feet, from the others that hour) that is relevant to the Route and/or the Client&rsquo;s requested stopping points, and shows the Client&rsquo;s ad playing on the screens, clearly and legibly. Each video is at least 10 seconds long.",
      "Coverage is genuine: taken on that Route at the time and place it shows, unedited except for cropping, never reused from another Route, never staged elsewhere. If there is no signal, the Operator uploads it within 1 hour after the Route ends, with its true time and place. Photos and video of another brand in the rotation are never uploaded to a Client&rsquo;s campaign.",
      "Photos and video are taken only when the vehicle is safely and lawfully stopped, or by a passenger, and never by the driver while driving.",
      "The operator code is for the Vendor&rsquo;s Operators only. It is never given to the Client or anyone else.",
      "AOTC Live Route records (GPS, times and Coverage) are conclusive as to whether, where and when a Route was run and covered. Not using the AOTC Live Route, not sharing GPS for the whole Route, or not uploading the required Coverage is a material breach of these Terms, and the Route is then not completed for section 12."
    ]);
    sec("How Routes are run", [
      "The Operator arrives at the first location at least 15 minutes before the Campaign Start, ready to run, and follows the locations, route, stops and times in the Request and AOTC&rsquo;s instructions during the Route.",
      "From the Campaign Start to the end of the Route, the screens play only the advertising AOTC provides for that Route, in the rotation and order AOTC sets, at full brightness, without interruption. No other advertising, message or content is shown, and the Vendor&rsquo;s own name, phone number, website and other branding or contact information are covered or turned off, unless AOTC approves otherwise in writing.",
      "Operators behave professionally and courteously, follow every traffic law, do not use a handheld phone while driving, do not drink alcohol or use drugs before or during a Route, and do not speak to the public, the press or the Client about AOTC, the Client, the Route or its pricing beyond pointing them to AOTC.",
      "The Vendor tells AOTC at once, by phone at (773) 708-1400, of anything that may delay, interrupt or affect a Route, including a breakdown, an accident, a police stop or a screen failure. Telling AOTC does not excuse the non-performance."
    ]);
    sec("Fees, fines, penalties and tickets: the Vendor&rsquo;s sole responsibility", [
      "All fees, tolls, parking charges, meter fees, tickets, citations, fines, towing, booting and impound costs, permit and license fees, penalties, assessments and other charges incurred by the Vendor or its Operators, on or off an AOTC Route, are the sole responsibility of the Vendor.",
      "AOTC is not liable for any added expenditure incurred by the Vendor&rsquo;s operations team, including fuel and charging (section 6), repairs, maintenance, breakdowns, replacement equipment, insurance and deductibles, wages and overtime, meals, lodging, legal costs and lost time.",
      "If any such charge is billed to or collected from AOTC or a Client, the Vendor repays AOTC in full within 15 days, and AOTC may deduct it from any amount it owes the Vendor."
    ]);
    sec("Following the law, permits and safety", [
      "The Vendor and its Operators are solely responsible for knowing, understanding and following every local, state and federal law, ordinance, permit requirement and regulation that applies to their vehicles, drivers and operations wherever a Route takes them, including mobile billboard, digital sign, traffic, parking, idling, noise, lighting, vehicle, commercial driver, licensing, labor and insurance rules.",
      "The Vendor obtains and pays for every permit and license a Route requires, unless the Request says AOTC will obtain it. If a law, a permit or an officer prevents part of a Route, the Vendor follows the law and tells AOTC at once; the part not performed is not paid.",
      "Accepting these Terms, and accepting each Route, confirms that the Vendor and its Operators understand these obligations and will follow the law."
    ]);
    sec("Vehicles, equipment and insurance", [
      "The Vendor keeps every vehicle and every piece of equipment used on a Route safe, roadworthy, registered, inspected, clean and in good working order, and uses only drivers who hold a valid license for the vehicle and a safe driving record.",
      "The Vendor carries, at its own cost and for as long as it is in VendorNet, commercial auto liability, commercial general liability and workers&rsquo; compensation insurance, each at the levels the law requires and at any higher level AOTC states in writing; names AOTC as an additional insured when AOTC asks; and gives AOTC proof of insurance on request. Insurance limits never limit the Vendor&rsquo;s liability.",
      "The Vendor alone is responsible for any accident, injury, death, or loss of or damage to property involving its vehicles, equipment, Operators or Routes, and for the loss of, theft of or damage to its own vehicles and equipment, however caused."
    ]);
    sec("Confidentiality of AOTC&rsquo;s operations (non-disclosure)", [
      "Everything the Vendor and its Operators learn through AOTC or VendorNet is AOTC&rsquo;s confidential information, including: every Request and Route, and its locations, schedules, timing, routes and stops; AOTC&rsquo;s processes, methods, systems and tools, including the AOTC Live Route and its codes; AOTC&rsquo;s prices, Route Fees, margins and terms; the identity of AOTC&rsquo;s Clients and prospects; the fact that AOTC uses vendors, and that the Vendor provides assistance to AOTC; and any third-party operations involved in AOTC&rsquo;s campaigns.",
      "The Vendor and its Operators will not disclose any of it, directly or indirectly, in any form, to anyone, including AOTC&rsquo;s Clients and their staff, agencies and agents; event organizers, venues and sponsors; other vendors; the media; and any other person or company with an interest in the campaigns. They will use it only to perform Routes for AOTC, and will return or delete it when AOTC asks.",
      "All communication with a Client about any Route goes through AOTC. If a Client, or anyone else interested in a campaign, contacts the Vendor or an Operator, they say only that the campaign is AOTC&rsquo;s and refer them to AOTC at (773) 708-1400.",
      "This duty lasts while the Vendor is in VendorNet and for 5 years afterwards, and for as long as the law protects any trade secret. If the law requires a disclosure, the Vendor tells AOTC first (where the law allows) and discloses only what is required.",
      "A breach of this section, or of section 19, would cause AOTC harm that money alone cannot repair. AOTC may obtain an injunction or other court order to stop it, without posting a bond and without proving actual damages, in addition to every other remedy."
    ]);
    sec("AOTC&rsquo;s work stays with AOTC (non-circumvention)", [
      "All operations AOTC gives the Vendor are sought to provide service by AOTC and its network of vendors, with AOTC as the presiding contractor. The Vendor and its Operators may not pitch, recommend, reference or discuss any Route, or the operations they perform for AOTC, with anyone outside AOTC, including AOTC&rsquo;s Clients.",
      "While the Vendor is in VendorNet and for 24 months afterwards, the Vendor and its Operators may not, directly or through anyone else, solicit, quote, offer, sell or perform any advertising, mobile billboard or related service to any Client or prospect they met or learned of through AOTC, except through AOTC; and may not hand a Client a business card, flyer, phone number, website or other contact information.",
      "If the Vendor or any of its Operators breaks this section, the Vendor will pay AOTC a minimum of <b>$10,000 for each breach</b>. Because the loss of future business varies, this amount is a minimum, not a cap: AOTC may also recover any greater Losses it shows. The Vendor will also be removed from the Vendor Network established by AOTC."
    ]);
    sec("Photos, video and content belong to AOTC", [
      "Every photo, video, recording and other content taken, uploaded or shared on or for an AOTC Route, including through the AOTC Live Route, belongs to AOTC from the moment it is made. The Vendor assigns to AOTC all rights, title and interest in it, including copyright.",
      "The Vendor waives, and has each Operator waive, any moral rights and any claim to credit or approval, and confirms it has every right and consent needed to make this assignment, including the consent of any Operator who appears in the content to the use of his or her image, voice and likeness.",
      "AOTC may use, edit, publish, share and license that content for marketing and for any commercial purpose, in pursuit of profit, in any medium, worldwide and forever, without further permission, credit or payment to the Vendor or its Operators. The Vendor may not publish or share it without AOTC&rsquo;s written permission."
    ]);
    sec("Your calendar", [
      "Connecting a Google Calendar is optional. If the Vendor connects one (shares it with AOTC with &ldquo;Make changes to events&rdquo;), the Vendor gives AOTC permission to see the events on it, including the Vendor&rsquo;s own bookings and clients, and when it is busy or free, and to create, change and delete events on it for the Routes the Vendor accepts (one event for each day of a Route, with its place, times and AOTC&rsquo;s notes).",
      "The Vendor can stop sharing it at any time; AOTC then stops adding Routes to it. A calendar event, or the lack of one, never changes a Route: the Request and these Terms govern."
    ]);
    sec("Data and cybersecurity", [
      "AOTC keeps the information the Vendor and its Operators give it, or that is collected through VendorNet and the AOTC Live Route (including names, contact details, sign-in emails, calendars, GPS locations, photos, video, invoices, tax forms and payment details), in good faith and with the commercially reasonable care it uses for its own business.",
      "The Vendor acknowledges that no system is completely secure, and that rapid advances in artificial intelligence, and the current lack of practical post-quantum cryptography, limit any business&rsquo;s ability to guarantee the security of data.",
      "To the fullest extent permitted by law, AOTC is not liable for any loss, theft, breach, or unauthorized or inadvertent access, use, disclosure, sale or transfer of that information by any third party, however it happens, and the Vendor releases AOTC from any such claim. AOTC will notify the Vendor of a breach where the law requires.",
      "The Vendor gives AOTC only the information VendorNet and its Routes need. The Vendor&rsquo;s information may pass to a successor if AOTC&rsquo;s business, or part of it, is sold, merged or transferred."
    ]);
    sec("Breach and AOTC&rsquo;s remedies", [
      "If the Vendor or any of its Operators breaks these Terms, including by not performing a Confirmed Route, not using the AOTC Live Route or not uploading the required Coverage, AOTC may, at its sole discretion, do any or all of these, in addition to every other right and remedy it has: withhold all or part of the compensation for the Route or Routes affected; require compensation for its Losses under section 10; deduct any amount the Vendor owes from any payment; stop sending Requests; and suspend or remove the Vendor from VendorNet.",
      "AOTC&rsquo;s rights and remedies are cumulative. Choosing one does not give up any other."
    ]);
    sec("AOTC&rsquo;s liability is limited", [
      "AOTC provides VendorNet, the AOTC Live Route and its other tools &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, without warranties of any kind, and does not promise that they will be uninterrupted, error-free or secure.",
      "To the fullest extent permitted by law, AOTC is not liable for any indirect, incidental, special, consequential, exemplary or punitive damages, or for lost profits, lost revenue, lost business, lost opportunities or lost data, however caused, even if AOTC was told they were possible.",
      "To the fullest extent permitted by law, AOTC&rsquo;s total liability for all claims connected with these Terms, VendorNet or any Route will never exceed the unpaid Route Fee for the single Route the claim concerns.",
      "AOTC is not liable for any delay or failure caused by a Client, an event organizer, a venue, weather, a public authority, a network or service outage, or anything else outside AOTC&rsquo;s reasonable control."
    ]);
    sec("The Vendor protects AOTC (indemnity)", [
      "The Vendor will defend, indemnify and hold harmless AOTC and its owners, members, managers, officers, employees, agents, successors and Clients from and against every claim, demand, lawsuit, proceeding and Loss arising from or connected with: the acts or omissions of the Vendor or its Operators; their vehicles, equipment, driving and Routes; any breach of these Terms; any violation of any law or of anyone&rsquo;s rights; and any claim by an Operator against AOTC.",
      "AOTC may choose its own counsel at the Vendor&rsquo;s cost. The Vendor may not settle any claim that affects AOTC without AOTC&rsquo;s written consent."
    ]);
    sec("No lawsuits against AOTC", [
      "To the fullest extent permitted by law, the Vendor, for itself and its Operators, waives any right to sue AOTC and its owners, members, managers, officers, employees and agents, and releases them from all claims, known or unknown, connected with these Terms, VendorNet, the AOTC Live Route or any Route.",
      "Any claim that cannot lawfully be waived must be brought only in binding, confidential, individual arbitration in Cook County, Illinois, under the commercial arbitration rules of the American Arbitration Association; never in court, never before a jury, and never as part of a class, collective or representative action. It must be brought within one year after it arose, or it is barred forever.",
      "These Terms are governed by the laws of the State of Illinois, without regard to its conflict-of-law rules. Nothing here limits AOTC&rsquo;s right to go to court to collect what it is owed or to protect its confidential information, Clients and content. If AOTC has to take action to enforce these Terms, the Vendor pays AOTC&rsquo;s reasonable attorneys&rsquo; fees and costs."
    ]);
    sec("Suspension and removal", [
      "AOTC may suspend or remove the Vendor from VendorNet at any time, for any reason or for no reason, at its sole discretion, with or without notice. The Vendor may leave VendorNet by written notice, but not in a way that avoids a Confirmed Route (section 8 applies).",
      "Removal or leaving does not end any duty the Vendor already has, any amount it owes AOTC, or any section of these Terms that by its nature continues, including sections 6, 10, 11, 12, 15, 18, 19, 20, 22, 23, 24, 25, 26 and 28."
    ]);
    sec("General", [
      "If any part of these Terms is found unenforceable, it is enforced to the fullest extent allowed and the rest stays in full force. AOTC&rsquo;s choosing not to enforce any part of these Terms at any time is not a waiver of it.",
      "The Vendor may not assign or transfer these Terms or any Route. AOTC may assign them, in whole or in part, to any affiliate or successor.",
      "AOTC sends notices to the Vendor at its VendorNet sign-in email, effective when sent. The Vendor sends written notice to AOTC as section 1.6 describes. The parties agree to do business electronically; electronic records and signatures are as valid as paper ones.",
      "These Terms, with each Request&rsquo;s details, are the whole agreement between AOTC and the Vendor about VendorNet and Routes, and replace every earlier version, discussion and understanding. Headings are for convenience only. Nothing in these Terms is interpreted against AOTC because AOTC wrote it."
    ]);
    sec("Updates and questions", [
      "AOTC may update these Terms at any time. The version in force when the Vendor accepts a Route applies to that Route. AOTC shows the current version, and its date, here in the partner portal, and asks the Vendor to accept each new version before answering another Request.",
      "Questions about these Terms: info@adsofthecentury.net or (773) 708-1400."
    ]);
    return '<p class="vp-eye">Version ' + TERMS_V + '</p><h1>AOTC Partner Service Terms</h1>' +
      '<p class="vt-lead">These Terms are a binding contract between AOTC, LLC and the Vendor. They decide when the Vendor is paid and when it is not, what the Vendor owes AOTC if a Route is not performed, and limit AOTC&rsquo;s liability and the Vendor&rsquo;s right to sue. Please read every section. Questions: (773) 708-1400.</p>' +
      '<nav class="vt-toc" aria-label="Sections">' + toc.join("") + "</nav>" + out;
  }
  function openTerms() {
    closeMenu(); var m = $("#vtModal");
    if (!m) { m = doc.createElement("div"); m.id = "vtModal"; m.className = "vt-modal"; m.setAttribute("role", "dialog"); m.setAttribute("aria-modal", "true"); m.setAttribute("aria-label", "AOTC Partner Service Terms"); doc.body.appendChild(m); }
    m.innerHTML = '<div class="vt-box"><div class="vt-box-h"><b>Partner Service Terms</b><button type="button" class="vn-x" data-act="closeterms" aria-label="Close">&times;</button></div><article class="vt-body vt-fine">' + termsArticle() + '</article><div class="vt-box-f"><button type="button" class="vn-btn" data-act="closeterms">Close</button></div></div>';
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
      '<div class="vn-grid2">' + f("jBase", "Where your trucks are based (city, ST)", "", "text", ' placeholder="Milwaukee, WI"') + f("jTrucks", "Your trucks", "", "text", ' placeholder="2 LED trucks, 3 screens each"') + "</div>" +
      '<label class="vn-l">States you operate in <small>(optional: tap each one)</small></label>' + statesPicker([]) +
      f("jMsg", "Anything AOTC should know", "", "area", ' placeholder="Cities you cover, your rates, events you work"') +
      '<input class="vp-hp" id="jHoney" tabindex="-1" autocomplete="off" aria-hidden="true">' +
      '<button type="button" class="vn-btn p" id="jGo" style="margin-top:18px">Request to join the network</button><p class="vn-err" id="jErr" role="alert">' + esc(msg || "") + "</p>" +
      (DEMO ? '<p class="vn-demo">Local demo: nothing here reaches Google or emails anyone.</p>' : "");
    $("#jGo").addEventListener("click", join);
  }
  function join() {
    var err = $("#jErr"), b = $("#jGo"); err.textContent = "";
    var x = { company: $("#jCo").value, contact: $("#jName").value, email: $("#jEm").value, phone: $("#jPh").value, base: $("#jBase").value, trucks: $("#jTrucks").value,
      states: picked(), message: $("#jMsg").value, _honey: $("#jHoney").value };
    var miss = [["jCo", x.company], ["jName", x.contact], ["jEm", x.email]].filter(function (m) { return !String(m[1]).trim(); })[0];
    if (miss) { err.textContent = "Your company, your name and your email are needed."; $("#" + miss[0]).focus(); return; }
    if (!/^\S+@\S+\.\S+$/.test(x.email.trim())) { err.textContent = "Check the email address."; $("#jEm").focus(); return; }
    b.disabled = true; b.textContent = "Sending…";
    (x.base.trim() ? geocode(x.base) : Promise.resolve(null)).then(function (g) {
      if (g) { x.lat = g.lat; x.lng = g.lng; if (g.state && x.states.indexOf(g.state) < 0) x.states.push(g.state); }
      return api("vRequest", { vendor: x });
    }).then(function (j) {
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
      '<div class="vn-card"><h2 style="font-size:24px;font-weight:800;letter-spacing:-.01em">Before you continue</h2><p class="vn-sub" style="margin-top:6px">Please read and accept AOTC&rsquo;s Partner Service Terms (version ' + TERMS_V + '). They cover payment on completion (net 30) and no pay for incomplete routes, the AOTC live route with 2 photos and 1 video every hour, fuel receipts, fees and fines, following the law, confidentiality, keeping AOTC&rsquo;s work with AOTC, data security, liability and disputes.</p>' +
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
    if (h === "terms") { openTerms(); return; }
    if (r && S.home) { S.focus = r; go("calendar"); return; }   // an email's link while the portal is already open
    if (S.home && VIEWS.some(function (x) { return x[0] === h; }) && h !== S.view) go(h);
  });

  var h0 = location.hash.slice(1); if (VIEWS.some(function (x) { return x[0] === h0; })) S.view = h0;
  if (S.focus) S.view = "calendar";
  if (linkIn(h0)) claim(linkIn(h0));   // an invitation or a password email
  else if (S.token) home(); else { S.tab = S.focus ? "signin" : "join"; welcome(); }
  if (h0 === "terms") setTimeout(openTerms, 300);   // the link in AOTC's emails
})();
