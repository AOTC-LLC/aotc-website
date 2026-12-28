/* The booking page, adsofthecentury.net/meet/<rep> (meet.html). Open times come from the "AOTC Sales CRM" script (AOTC_BOX_URL in
   crm-config.js); picking one puts it on AOTC's calendar and sends the invitation. Times show in the visitor's own time zone. */
(function () {
  "use strict";
  var el = document.getElementById("mt"), URL_ = String(window.AOTC_BOX_URL || "").trim(), who = (/^\/meet\/([a-z0-9_-]{1,40})\/?$/i.exec(location.pathname) || [])[1] || (/[?&]who=([a-z0-9_-]{1,40})/i.exec(location.search) || [])[1] || "";
  var H = null, day = "", pick = 0, keep = {}, zone = ""; try { zone = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  function ask(o) { return fetch(URL_, { method: "POST", body: JSON.stringify(o) }).then(function (r) { return r.json(); }).catch(function () { return { ok: false, net: 1, error: "That didn’t go through. Check your connection and try again, or call (773) 708-1400." }; }); }
  function f(ms, o) { return new Date(ms).toLocaleString("en-US", o); }
  function key(ms) { return f(ms, { year: "numeric", month: "2-digit", day: "2-digit" }); }
  function time(ms) { return f(ms, { hour: "numeric", minute: "2-digit" }).replace(/\s/g, "\u00a0"); }
  function full(ms) { return f(ms, { weekday: "long", month: "long", day: "numeric" }) + " at " + time(ms); }
  function side() {
    return '<section class="who"><h1>Book a call with ' + esc(H.name) + "</h1>" + (H.title ? "<p><b>" + esc(H.title) + "</b>, AOTC</p>" : "") + (H.about ? "<p>" + esc(H.about) + "</p>" : "<p>Tell us your goal, your city and your dates, and we’ll talk through the route.</p>") + "<ul><li>" + esc(H.mins) + " minutes</li><li>We call you</li>" + (pick ? "<li>" + full(pick) + "</li>" : "") + "</ul></section>";
  }
  function closed(t) { el.innerHTML = '<section class="who"><h1>Let’s find a time</h1></section><section class="box"><h2>' + t + '</h2><p>Call or text <a href="tel:+17737081400">(773) 708-1400</a>, or email <a href="mailto:info@adsofthecentury.net">info@adsofthecentury.net</a>, and we’ll set it up.</p><p><a href="/">Go to the AOTC website</a></p></section>'; }
  function times() {
    var g = {}, l = []; H.slots.forEach(function (s) { var k = key(s); if (!g[k]) { g[k] = []; l.push(k); } g[k].push(s); }); if (!l.length) { closed("There are no open times right now."); return; } if (!g[day]) day = l[0]; pick = 0;
    el.innerHTML = side() + '<section class="box"><h2>Pick a day</h2><div class="days">' + l.map(function (k) { var s = g[k][0]; return '<button type="button" data-day="' + k + '" aria-pressed="' + (k === day) + '"><small>' + f(s, { weekday: "short" }) + "</small><b>" + f(s, { day: "numeric" }) + "</b><small>" + f(s, { month: "short" }) + "</small></button>"; }).join("") + "</div><h2>" + f(g[day][0], { weekday: "long", month: "long", day: "numeric" }) + '</h2><div class="times">' + g[day].map(function (s) { return '<button type="button" data-t="' + s + '">' + time(s) + "</button>"; }).join("") + '</div><p class="fine">Times are in your time zone' + (zone ? ": " + esc(zone.split("/").pop().replace(/_/g, " ")) : "") + ".</p></section>";
  }
  function form(er) {
    var i = function (n, l, t, a, r) { return "<label>" + l + '<input name="' + n + '" type="' + t + '" autocomplete="' + a + '" value="' + esc(keep[n]) + '"' + (r ? " required" : "") + "></label>"; };
    el.innerHTML = side() + '<section class="box"><button type="button" class="back" data-back>&lsaquo; Pick another time</button><h2>' + full(pick) + "</h2><form>" + i("name", "Your name", "text", "name", 1) + i("company", 'Company <span>optional</span>', "text", "organization") + i("phone", "Phone number to call", "tel", "tel", 1) + i("email", "Email", "email", "email", 1) + '<label class="full">What would you like to talk about? <span>optional</span><textarea name="about" placeholder="Your goal, the city and your dates">' + esc(keep.about) + '</textarea></label><label class="hp" aria-hidden="true">Leave this empty<input name="hp" tabindex="-1" autocomplete="off"></label><p class="err full" role="alert">' + esc(er) + '</p><div class="full"><button class="go">Book this time</button><p class="fine">You’ll get an email invitation. AOTC uses what you type here only to prepare for the call and answer you.</p></div></form></section>';
    el.querySelector("[name=name]").focus();
  }
  function show(h) { el.innerHTML = h; el.scrollIntoView && scrollTo(0, 0); }
  function load(then) { return ask({ action: "slots", who: who }).then(function (j) { if (!j.ok) { closed(j.net ? "We couldn’t load the open times." : "This booking page isn’t open."); return; } H = j; document.title = "Book a call with " + j.name + " | AOTC"; then(); }); }
  el.addEventListener("click", function (e) {
    var t = e.target.closest("button"); if (!t) return; if (t.dataset.day) { day = t.dataset.day; times(); el.querySelector('[aria-pressed="true"]').focus(); el.querySelector('[aria-pressed="true"]').scrollIntoView({ block: "nearest", inline: "center" }); } else if (t.dataset.t) { pick = +t.dataset.t; form(""); } else if ("back" in t.dataset) { save(); times(); }
  });
  function save() { var o = el.querySelector("form"); if (o) new FormData(o).forEach(function (v, k) { keep[k] = v; }); }
  el.addEventListener("submit", function (e) {
    e.preventDefault(); save(); var b = el.querySelector(".go"), er = el.querySelector(".err"); if (String(keep.phone).replace(/\D/g, "").length < 10) { er.textContent = "Add the phone number we should call, with the area code."; return; } b.disabled = true; b.textContent = "Booking…"; er.textContent = "";
    ask(Object.assign({ action: "book", who: who, start: pick }, keep)).then(function (j) {
      if (j.ok) { show('<section class="who"><h1>You’re booked</h1><p>Thank you, ' + esc(String(keep.name).trim().split(/\s+/)[0]) + '.</p></section><section class="box"><h2>' + full(pick) + "</h2><p>" + esc(H.name) + " will call you at <b>" + esc(keep.phone) + "</b>. The invitation is on its way to " + esc(keep.email) + '.</p><p>Need a different time? Reply to that email, or call or text <a href="tel:+17737081400">(773) 708-1400</a>.</p><p><a href="/display.html">See your own artwork on the truck before we talk</a></p></section>'); return; }
      if (/just taken/.test(j.error || "")) { load(function () { times(); var p = document.createElement("p"); p.className = "err"; p.setAttribute("role", "alert"); p.textContent = j.error; el.querySelector(".box").prepend(p); }); return; }
      b.disabled = false; b.textContent = "Book this time"; er.textContent = j.error || "That didn’t go through. Please try again.";
    });
  });
  if (!URL_ || !who) closed("This booking page isn’t open."); else load(times);
})();
