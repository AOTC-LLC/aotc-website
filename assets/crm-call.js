/* AOTC sales console: making a call (book.html, on top of assets/crm.js and assets/crm-pro.js).
   A pop-up before the call, then Google Voice (or the phone) opens and this page stays open with a call panel beside every tab.
   What the rep types there goes two ways by itself: into the call log, and into the quote builder, whose quote goes to VendorNet.
   Nothing is recorded. The call counts from the moment it's started here. Works with or without the "AOTC Sales CRM" server. */
(function () {
  "use strict";
  var K = window.AOTCCrmKit, P = window.AOTCPro, Q = window.AOTCConsole; if (!K || !P || !Q || K.EMBED) return;
  var T = P.kit, doc = document, body = doc.body, esc = K.esc, $ = T.$, $$ = T.$$, ic = T.ic, first = T.first, toast = K.toast;
  var L = null, LAST = null, CUR = null, tick = null, TOUCH = window.matchMedia && matchMedia("(pointer: coarse)").matches;
  var ASK = [{ name: "First call", body: "Who looks after local marketing or events at your company?\nWhat’s the next date you really need people to show up for?\nWho are you trying to reach, and where are they that day?\nWhat have you used before to get the word out?\nWhat would make it worth doing again?" }, { name: "Before you quote", body: "Which city and which streets, venues or neighborhoods?\nWhich dates and hours?\nAll of the screen time, or one slot in a shared loop?\nPhotos, video or both? Who makes the artwork?\nWho else has to say yes, and when do they decide?\nIs there a budget to work within?" }];
  var MODE = [["exclusive", "Exclusive use"], ["rotational", "Rotational slot"], ["private", "Private event"]];

  function who() { return K.state.rep ? K.state.rep.id : K.state.admin ? "admin" : ""; }
  function ls(k, v) { try { if (v === undefined) return localStorage.getItem(k); if (v === null) localStorage.removeItem(k); else localStorage.setItem(k, v); } catch (e) { return null; } }
  function keep() { if (who()) ls("aotc_call_" + who(), L ? JSON.stringify(L) : null); }
  function digits(p) { return String(p || "").replace(/\s*(x|ext\.?|extension)\s*\d+\s*$/i, "").replace(/[^\d+]/g, ""); }
  function dial(p) { var d = digits(p), n = d.replace(/\D/g, ""); return d.charAt(0) === "+" && n.length > 7 ? "+" + n : n.length === 10 ? "+1" + n : n.length === 11 && n.charAt(0) === "1" ? "+" + n : ""; }
  function pretty(p) { var n = dial(p); return /^\+1\d{10}$/.test(n) ? "(" + n.slice(2, 5) + ") " + n.slice(5, 8) + "-" + n.slice(8) : p; }
  function voiceUrl(n) { return "https://voice.google.com/u/" + (ls("aotc_gv_u") || "0") + "/calls?a=nc," + encodeURIComponent(n); }
  function mailOk(m) { return /^[^\s@]+@[^\s@]+\.[a-z]{2,}$/i.test(String(m || "").trim()); }
  function secs() { return L ? Math.max(0, Math.round(((L.end || Date.now()) - L.t0) / 1000)) : 0; }
  function clock(s) { return (s >= 3600 ? Math.floor(s / 3600) + ":" : "") + ("0" + Math.floor(s / 60 % 60)).slice(-2) + ":" + ("0" + s % 60).slice(-2); }
  function title(o) { return o.name || o.company || pretty(o.phone) || (o.dir === "in" ? "New caller" : "New call"); }
  function known(phone, mail) { var d = digits(phone).replace(/\D/g, "").slice(-10), m = String(mail || "").trim().toLowerCase(); return T.live().filter(function (c) { return (d.length === 10 && digits(c.phone).replace(/\D/g, "").slice(-10) === d) || (mailOk(m) && String(c.email).toLowerCase() === m); })[0] || null; }
  function proOf(c) { var x = c && T.ix()[c.id]; return x && x.pro || null; }
  function prospect(p) { return p && p.calls && p.calls.length ? K.prospectById(p.id) : null; }

  /* ================= the pop-up before the call ================= */
  function open(c, pro, o) {
    if (L && !L.logged) { busy(); return; } if (L) done(true);
    if (!c && pro) c = P.contactFor(pro.id, pro.email); if (c && !pro) pro = proOf(c);
    CUR = { c: c || null, pro: pro || null, o: o || {} }; var s = c || pro, h = K.state.home, fu = K.state.rep && prospect(pro), pill = o && o.left != null ? (o.left ? o.left + " more after this" : "Last one on the list") : fu ? "Follow-up call" : K.state.rep && h ? "This will be call " + (h.today + 1) + " of " + h.goal + " today" : "Call";
    K.openModal('<span class="crm-pill init">' + pill + "</span><h2>" + (s ? "Call " + esc(s.name || s.company) : "Who are you calling?") + "</h2>" +
      (s ? '<p class="crm-sub">' + esc([s.title, s.name ? s.company : ""].filter(Boolean).join(", ")) + (s.phone ? " &middot; " + esc(s.phone) : "") + "</p>" + (s.phone && !dial(s.phone) ? box("pcP", "The number needs fixing before you can call", s.phone, "tel") : "") + (c && T.ix()[c.id] ? '<div class="pc-know"><p>' + T.summary(c) + "</p></div>" : last(pro)) + '<div id="pcWhy"></div>'
        : '<p class="crm-sub">Only the number is needed to start. Add the rest while you talk.</p><div class="crm-grid">' + box("pcP", "Phone number", "", "tel", "(773) 000-0000") + box("pcNm", "Name", "", "text", "Who you’re trying to reach") + box("pcCo", "Company", "", "text") + box("pcEm", "Email", "", "email") + '</div><div id="pcDup"></div>') +
      '<ol class="pc-how"><li><b>' + (TOUCH ? "Google Voice opens." : "Google Voice opens in its own tab.") + "</b> Press Call there.</li><li><b>Come straight back to this page.</b> The call keeps going in the background.</li><li><b>Type while you talk.</b> Your notes fill in the quote and the call log.</li></ol>" +
      (mineSet() ? "" : box("pcMine", 'Your own Google Voice number <span class="crm-opt">goes in your voicemails and emails; you only add it once</span>', "", "tel", "(773) 000-0000")) +
      '<p class="crm-err" id="pErr" role="alert"></p><div class="pc-go"><a class="crm-btn p big" data-dial="voice" href="#" target="_blank" rel="noopener">' + ic("call") + "Call with Google Voice</a>" + '<a class="crm-btn big" data-dial="phone" href="#">Call with ' + (TOUCH ? "this phone" : "my phone app") + "</a>" + (o && o.left != null ? T.btn("dialskip", "Skip") : "") + "</div>" +
      '<p class="crm-fine">The number is copied too, in case Google Voice opens without it. <button type="button" class="plink" data-c="acct">Wrong Google account?</button></p><div id="pcAcct" hidden>' + acct() + "</div>");
    if (window.AOTCWhy && c) window.AOTCWhy(c, $("#pcWhy"));
  }
  function box(id, label, val, type, ph) { return '<div class="crm-f"><label class="crm-l" for="' + id + '">' + label + '</label><input type="' + type + '" id="' + id + '" value="' + esc(val || "") + '"' + (ph ? ' placeholder="' + esc(ph) + '"' : "") + ' autocomplete="off"></div>'; }
  function last(p) { var k = p && p.calls[p.calls.length - 1]; return k ? '<div class="pc-know"><p><b>Last time</b>, ' + esc(K.when(k.ts)) + ": " + esc(K.OUT[k.outcome] || "") + (k.notes ? ". " + esc(k.notes) : "") + "</p></div>" : ""; }
  function acct() { return '<label class="crm-l" for="pcU">Signed in to more than one Google account in this browser? Pick the one with your Voice number.</label><select id="pcU">' + ["First account", "Second account", "Third account", "Fourth account"].map(function (l, i) { return '<option value="' + i + '"' + ((ls("aotc_gv_u") || "0") === String(i) ? " selected" : "") + ">" + l + "</option>"; }).join("") + "</select>"; }
  function mineSet() { return P.phone() !== K.PHONE || ls("aotc_voice_skip_" + who()) === "1"; }
  function busy() { K.openModal("<h2>You’re still on a call with " + esc(title(L)) + '</h2><p class="crm-sub">Save how it went first, so it counts.</p><div class="crm-row wrap"><button type="button" class="crm-btn p" data-c="show">Go back to that call</button><button type="button" class="crm-btn" data-c="drop">That call never happened</button></div>'); }
  function err(m, id) { var e = $("#pErr"); if (e) e.textContent = m; if (id && $("#" + id)) { $("#" + id).classList.add("bad"); $("#" + id).focus(); } }

  function start(a, e) {
    var s = CUR.c || CUR.pro || {}, v = function (i, d) { var x = $("#" + i); return x ? x.value.trim() : d || ""; }, phone = v("pcP", s.phone), n = dial(phone), via = a.getAttribute("data-dial");
    if (!n) { e.preventDefault(); err("Type the 10-digit number first.", "pcP"); return; }
    a.href = via === "voice" ? voiceUrl(n) : "tel:" + n; K.copyText(pretty(phone));
    var my = v("pcMine"); if (my && !dial(my)) { e.preventDefault(); err("Your own number needs 10 digits. Leave it blank to add it later.", "pcMine"); return; }
    if ($("#pcMine")) { if (my) { ls("aotc_voice_" + who(), pretty(my)); if (T.on) T.save("mineSave", { mine: { phone: pretty(my) } }); } else ls("aotc_voice_skip_" + who(), "1"); }
    ls("aotc_via", via); var c = CUR.c, pro = CUR.pro, fu = K.state.rep && prospect(pro);
    begin({ dir: "out", via: via, type: fu ? "followup" : "initial", pid: pro ? pro.id : "", contactId: c ? c.id : "", name: s.name || v("pcNm"), company: s.company || v("pcCo"), phone: pretty(phone), email: s.email || v("pcEm"), city: c && c.city ? cityOf(c.city) : "" });
    setTimeout(function () { K.closeModal(); dock(); }, 30);   // after the link has opened Google Voice
  }
  function cityOf(t) { t = String(t).trim(); var l = Q.cities.filter(function (x) { return x.toLowerCase() === t.toLowerCase(); })[0] || Q.cities.filter(function (x) { return x.toLowerCase().split(",")[0] === t.toLowerCase().split(",")[0]; })[0]; return l || (/,\s*[A-Z]{2}$/.test(t) ? t : ""); }
  function begin(o) {
    L = Object.assign({ t0: Date.now(), end: 0, step: "live", notes: "", mode: "", problem: "", audience: "", from: "", to: "", min: 0, quoteOn: 0, logged: 0, sent: null, reason: "", boxId: "" }, o); LAST = null; keep(); put(); clearInterval(tick); tick = setInterval(beat, 1000);
  }
  /* someone rings AOTC: straight to the quote builder, clock running, nothing to dial */
  function incoming() {
    if (L && !L.logged) { busy(); return; } if (L) done(true);
    guard({ name: "this caller" }, function () { K.closeModal(); begin({ dir: "in", via: "in", type: "incoming", pid: "", contactId: "", name: "", company: "", phone: "", email: "", city: "" }); toQuote(); dock(); });
  }

  /* ================= the CRM's own record of the call (only with its server) ================= */
  function put(o) {
    o = o || L; if (!T.on || !o) return; var d = { id: o.boxId || undefined, contactId: o.contactId || undefined, ts: o.t0, via: o.via };
    if (o.logged) Object.assign(d, { secs: Math.max(0, Math.round(((o.end || Date.now()) - o.t0) / 1000)), outcome: o.outcome, text: full(o), ref: o.callId || "" });
    return T.call("callSave", { call: d }).then(function (j) { if (!j.ok) { if (o.boxId && !o.again) { o.again = 1; o.boxId = ""; return put(o); } return; } o.boxId = j.call.id; T.put(T.d().calls, j.call); (j.tasks || []).forEach(function (t) { T.put(T.d().tasks, t); }); if (o === L) keep(); if (o.logged) { T.index(); T.paintAll(); } });
  }
  /* what the call was about, in one text: the quote's answers first, then the rep's notes */
  function full(o) {
    var l = [], g = o.quoteOn ? Q.get() : o; if (g.problem) l.push("For: " + g.problem); if (g.audience) l.push("To reach: " + g.audience); var c = g.cities ? g.cities.join(", ") : o.city; if (c && (g.problem || g.audience || o.from || o.mode)) l.push("Where: " + c); if (o.from) l.push("When: " + o.from + (o.to && o.to !== o.from ? " to " + o.to : ""));
    return (l.length ? l.join(". ") + ".\n" : "") + String(o.notes || "").trim();
  }

  /* ================= the panel beside every tab ================= */
  function beat() { var t = $("#pcT"); if (!L) { clearInterval(tick); return; } if (t && !L.end) t.textContent = L.stale ? "Not saved yet" : clock(secs()); }
  function dock() {
    var d = $("#pcDock"), on = !!L && !!who() && body.getAttribute("data-view") !== "signin"; body.classList.toggle("on-call", on && !L.min); body.classList.toggle("on-call-min", on && !!L.min);
    if (!on) { if (d) d.remove(); return; }
    if (!d) { d = doc.createElement("aside"); d.id = "pcDock"; d.className = "pcd"; d.setAttribute("aria-label", "The call you’re on"); body.appendChild(d); }
    var inQ = body.getAttribute("data-view") === "console"; d.className = "pcd" + (L.min ? " min" : "") + (L.end ? " over" : "");
    d.innerHTML = '<header class="pcd-h"><button type="button" class="pcd-w" data-c="' + (L.min ? "show" : "hide") + '" aria-expanded="' + !L.min + '"><i class="pcd-dot"></i><span><b>' + esc(title(L)) + "</b><small>" + esc([L.name ? L.company : "", L.name || L.company ? L.phone : L.dir === "in" ? "Called us" : "Add their name below"].filter(Boolean).join(" · ")) + '</small></span><time id="pcT">' + (L.stale && !L.end ? "Not saved yet" : clock(secs())) + '</time><em aria-hidden="true">' + (L.min ? "▴" : "▾") + "</em></button></header>" + (L.min ? "" : '<div class="pcd-b">' + { live: live, vm: vm, na: na, next: next }[L.step](inQ) + "</div>"); if (L.step === "live") near();
    setTimeout(function () { dispatchEvent(new Event("resize")); }, 40);
  }
  function fld(k, label, type, ph) { return '<div class="crm-f"><label class="crm-l" for="pc_' + k + '">' + label + '</label><input type="' + type + '" id="pc_' + k + '" data-pc="' + k + '" value="' + esc(L[k] || "") + '" placeholder="' + esc(ph || "") + '" autocomplete="off"></div>'; }
  function need() { return [!L.name && "their name", !L.company && "the company", digits(L.phone).replace(/\D/g, "").length < 7 && "a phone number", !mailOk(L.email) && "a valid email"].filter(Boolean); }
  function notesBox(rows) { return '<label class="crm-l" for="pcN">Notes <span class="crm-opt">saved as you type</span></label><textarea id="pcN" class="crm-in" rows="' + rows + '" placeholder="What they’re planning, what they’ve tried, what matters to them…">' + esc(L.notes) + '</textarea><div class="pcd-chips">' + ["Budget", "Decides", "Deadline", "Worried about", "Next step"].map(function (w) { return '<button type="button" data-c="line" data-w="' + w + '">+ ' + w + "</button>"; }).join("") + "</div>"; }
  function chipsFor(k, words) { var on = String(L[k] || "").split(/\s*,\s*/); return '<div class="pcd-chips">' + words.map(function (w) { return '<button type="button" data-c="pick" data-k="' + k + '" data-w="' + esc(w) + '" class="' + (on.indexOf(w) >= 0 ? "on" : "") + '">' + esc(w) + "</button>"; }).join("") + "</div>"; }
  function plays() { var l = T.on ? T.d().templates.filter(function (t) { return !t.gone && t.kind === "play"; }) : []; return l.length ? l : ASK; }
  function askBox(open_) { var l = plays(), i = Math.min(L.play || 0, l.length - 1); return '<details class="pcd-d"' + (open_ ? " open" : "") + "><summary>What to ask</summary>" + (l.length > 1 ? '<select id="pcPlay" aria-label="Which questions">' + l.map(function (p, n) { return '<option value="' + n + '"' + (n === i ? " selected" : "") + ">" + esc(p.name) + "</option>"; }).join("") + "</select>" : "") + "<ul>" + l[i].body.split("\n").filter(Boolean).map(function (q) { return "<li>" + esc(q) + "</li>"; }).join("") + "</ul></details>"; }

  function live(inQ) {
    var n = need(), c = L.contactId && T.by(T.d().contacts, L.contactId), isIn = L.dir === "in";
    return (inQ ? '<p class="pcd-tip">' + ic("task") + "You’re in the quote. Names and notes go both ways between here and there.</p>" : "") + notesBox(inQ ? 8 : 6) +
      (inQ ? "" : '<fieldset class="pcd-q"><legend>For the quote</legend><span class="crm-l">What are they booking?</span><div class="pcd-chips">' + MODE.map(function (m) { return '<button type="button" data-c="mode" data-w="' + m[0] + '" class="' + (L.mode === m[0] ? "on" : "") + '">' + m[1] + "</button>"; }).join("") + '</div><span class="crm-l">What’s it for?</span>' + chipsFor("problem", Q.chips.problem) + '<span class="crm-l">Who do they want to reach?</span>' + chipsFor("audience", Q.chips.audience) +
        '<div class="pcd-3">' + '<div class="crm-f full"><label class="crm-l" for="pc_city">Where?</label><input id="pc_city" data-pc="city" list="pcCities" value="' + esc(L.city) + '" placeholder="Chicago, IL" autocomplete="off"><datalist id="pcCities">' + Q.cities.map(function (x) { return '<option value="' + esc(x) + '">'; }).join("") + "</datalist></div>" + fld("from", "First day", "date") + fld("to", "Last day", "date") + "</div></fieldset>") +
      '<details class="pcd-d" id="pcWho"' + (n.length && !inQ ? " open" : "") + "><summary>" + (n.length ? "Who it is <i>" + n.length + " to fill in</i>" : "Their details") + '</summary><div class="pcd-3">' + fld("name", "Name", "text") + fld("company", "Company", "text") + fld("phone", "Phone", "tel") + fld("email", "Email", "email") + "</div></details>" + askBox(!inQ && L.type !== "followup") + (window.AOTCWhy ? '<details class="pcd-d" id="pcEv"' + (L.evOpen ? " open" : "") + '><summary>What’s coming up near them</summary><div></div></details>' : "") +
      (c ? '<details class="pcd-d"><summary>What we know</summary><p>' + T.summary(c) + "</p></details>" : "") +
      gemini() + '<p class="crm-err" id="pcErr" role="alert"></p><div class="pcd-f">' + (inQ ? "" : '<button type="button" class="crm-btn p wide" data-c="quote">' + ic("deal") + (L.quoteOn ? "Back to the quote" : "Build the quote") + "</button>") +
      (isIn ? '<button type="button" class="crm-btn wide" data-c="in">Call’s over: save it</button>' : '<span class="crm-l">How did it end?</span><div class="pcd-o"><button type="button" class="convo" data-c="convo">We talked</button><button type="button" class="vm" data-c="vm">Voicemail</button><button type="button" class="na" data-c="na">No answer</button></div>') +
      '<button type="button" class="plink pcd-x" data-c="drop">This call never happened</button></div>';
  }
  function gemini() { return '<details class="pcd-d" id="pcG"><summary>Paste Gemini notes</summary><textarea id="pcGem" rows="4" placeholder="Copy the notes from Gemini and paste them here" aria-label="Gemini notes"></textarea><button type="button" class="crm-btn sm" data-c="gem">Add to my notes</button></details>'; }
  function near() { var h = $("#pcEv > div"), k = [L.city, L.company, L.phone].join("|"); if (!h || !window.AOTCWhy || h.dataset.k === k) return; h.dataset.k = k; window.AOTCWhy({ id: L.contactId || "", name: L.name, company: L.company, phone: L.phone, city: L.city, tags: "", about: [L.problem, L.audience].join(" ") }, h, true); }
  /* an event picked in "What's coming up": where, when and what go in the notes and the quote */
  function use(o) { if (!L) return; if (!L.city && o.city) L.city = cityOf(o.city); L.from = o.from; L.to = o.to; if (L.notes.indexOf(o.line) < 0) L.notes = (L.notes.trim() ? L.notes.trim() + "\n" : "") + o.line; L.evOpen = 0; push({ notes: L.notes, city: L.city || undefined, days: days() }); dock(); }
  function flow() { K.state.flow = { type: L.type === "followup" ? "followup" : "initial", prospect: K.prospectById(L.pid), contactId: L.contactId, form: { name: L.name, company: L.company, phone: L.phone, email: L.email, notes: full(L) } }; }
  function vm() {
    flow(); var why = L.why || (L.company || "your") + (L.company ? "’s" : "") + " marketing plans this year";
    return '<h3>Leave this voicemail</h3><p class="crm-sub">Under 25 seconds. Say it in your own words.</p>' + (L.type === "followup" ? "" : '<label class="crm-l" for="pcReason">Your one real reason for calling</label><input class="crm-in" id="pcReason" value="' + esc(why) + '">') + '<blockquote class="crm-script" id="pcScript">' + esc(K.state.rep ? K.vmText(why) : "") + "</blockquote>" + notesBox(3) + missing() + '<p class="crm-err" id="pcErr" role="alert"></p><div class="pcd-f"><button type="button" class="crm-btn p wide" data-c="vmdone">I left it: next, the email</button><button type="button" class="crm-btn wide" data-c="back">They picked up after all</button></div>';
  }
  function missing() { var n = need(); return n.length ? '<div class="pcd-3 pcd-m"><p>To save the call, add ' + n.join(", ").replace(/, ([^,]*)$/, " and $1") + ".</p>" + [["name", "Name", "text"], ["company", "Company", "text"], ["phone", "Phone", "tel"], ["email", "Email", "email"]].filter(function (f) { return f[0] === "email" ? !mailOk(L.email) : f[0] === "phone" ? digits(L.phone).length < 7 : !L[f[0]]; }).map(function (f) { return fld(f[0], f[1], f[2]); }).join("") + "</div>" : ""; }
  function na() {
    return "<h3>What happened?</h3>" + '<div class="pcd-chips">' + K.NA.map(function (r) { return '<button type="button" data-c="why" data-w="' + esc(r) + '" class="' + (L.reason === r ? "on" : "") + '">' + esc(r) + "</button>"; }).join("") + "</div>" + notesBox(3) + missing() + '<p class="crm-err" id="pcErr" role="alert"></p><div class="pcd-f"><button type="button" class="crm-btn p wide" data-c="nadone">Save: next, the email</button><button type="button" class="crm-btn wide" data-c="back">Back</button></div>';
  }
  function next(inQ) {
    var id = L.contactId, f = esc(first(L.name) || L.company || "them"), s = secs();
    return '<p class="crm-ok">✓ ' + (L.dir === "in" && !T.on ? "Call finished" : "Call saved") + ", " + T.long(s) + "</p>" + (L.sent ? '<p class="pcd-tip">' + ic("deal") + "Quote sent: " + K.money(L.sent) + ". It’s in VendorNet as a new request.</p>" : "") + "<h3>What’s next?</h3>" + '<div class="pcd-n">' +
      (L.sent || inQ ? "" : '<button type="button" class="p" data-c="quote">' + ic("deal") + "<b>" + (L.quoteOn ? "Finish the quote" : "Build the quote") + "</b></button>") +
      (L.pid && !L.sent && K.state.rep ? '<button type="button" data-c="docket"' + (L.docket ? " disabled" : "") + ">" + ic("call") + "<b>" + (L.docket ? "Follow-up: " + esc(K.when(L.docket)) : "Put a follow-up on my calendar") + "</b></button>" : "") +
      (T.on && id ? '<button type="button" data-p="mail:' + esc(id) + '">' + ic("mail") + "<b>Email " + f + '</b></button><button type="button" data-p="meet:' + esc(id) + '">' + ic("meet") + '<b>Book a meeting</b></button><button type="button" data-p="task:' + esc(id) + '">' + ic("task") + "<b>Add a task</b></button>" : "") + "</div>" + notesBox(5) + (T.on || L.quoteOn ? gemini() : "") + '<div class="pcd-f"><button type="button" class="crm-btn wide' + (L.sent ? " p" : "") + '" data-c="done">Done</button></div>';
  }

  /* ================= notes and answers into the quote ================= */
  function days() { if (!L.from) return []; var a = new Date(L.from + "T12:00:00"), b = new Date((L.to && L.to >= L.from ? L.to : L.from) + "T12:00:00"), l = []; for (; a <= b && l.length < 62; a.setDate(a.getDate() + 1)) l.push(a.getFullYear() + "-" + ("0" + (a.getMonth() + 1)).slice(-2) + "-" + ("0" + a.getDate()).slice(-2)); return l; }
  function link(fresh) {
    if (fresh) Q.start({ name: L.name, company: L.company, email: L.email, phone: L.phone, notes: L.notes, inbound: L.dir === "in" });
    Q.fill({ name: L.name, company: L.company, email: L.email, phone: L.phone, notes: L.notes, mode: L.mode || undefined, problem: L.problem || undefined, audience: L.audience || undefined, city: L.city || undefined, days: days() }); L.quoteOn = 1; keep(); label();
    K.setCall({ prospectId: L.logged ? L.pid : L.type === "followup" ? L.pid : "", callId: L.callId || "", name: L.name, company: L.company, phone: L.phone, email: L.email, inbound: L.dir === "in" });
  }
  function same(g, o) { var e = String(g.email).toLowerCase(), c = String(g.company).trim().toLowerCase(); return (!!e && e === String(o.email || "").toLowerCase()) || (!!c && c === String(o.company || "").trim().toLowerCase()); }
  function guard(o, fn) {   // never throw away a quote someone is in the middle of
    var g = Q.get(); if (!Q.dirty()) { fn(true); return; } if (same(g, o)) { fn(false); return; }
    ASKED = fn; K.openModal("<h2>There’s a quote in progress" + (g.company || g.name ? " for " + esc(g.company || g.name) : "") + '</h2><p class="crm-sub">Starting a new one clears it.</p><div class="crm-row wrap"><button type="button" class="crm-btn p" data-c="replace">Start a new one for ' + esc(o.name || o.company || "them") + '</button><button type="button" class="crm-btn" data-c="keepq">Open the one in progress</button></div>');
  }
  var ASKED = null;
  function toQuote() { if (innerWidth <= 1180) L.min = 1; if (L.quoteOn && Q.dirty()) { P.go("quote"); dock(); return; } guard(L, function (fresh) { K.closeModal(); link(fresh); P.go("quote"); dock(); }); }
  function entering() { if (L && !L.quoteOn && !L.sent && !Q.dirty()) link(true); }
  function label() { var e = $("#qbFor"), g = Q.get(); if (e) e.textContent = g.name || g.company ? "for " + [g.name, g.company].filter(Boolean).join(", ") : "Fill it in as you talk. It goes to VendorNet when you send it."; }

  /* ================= the end of the call ================= */
  function log(outcome, reason) {
    var n = need(), rep = K.state.rep && L.dir === "out"; L.outcome = outcome; L.reason = reason || "";
    if (rep && n.length) { fail("Still needed to save this call: " + n.join(", ") + ". If they wouldn’t share it, put who you were trying to reach and say so in the notes."); return Promise.resolve(false); }
    if (!L.end) L.end = L.stale ? L.t0 : Date.now(); keep();
    if (rep) { flow(); return K.logNow({ type: L.type, prospect: K.state.flow.prospect, contactId: L.contactId, form: K.state.flow.form, outcome: outcome, reason: reason }).then(function (j) { if (!j) { L.end = 0; return false; } L.logged = 1; L.pid = j.prospectId; L.callId = j.call ? j.call.id : ""; K.setCall({ prospectId: L.pid, callId: L.callId, name: L.name, company: L.company, phone: L.phone, email: L.email }); keep(); return true; }); }
    L.logged = 1; keep(); if (!T.on) return Promise.resolve(true);   // calls to us, and the admin's: only the CRM keeps them
    if (!L.name && !L.company) { put(); return Promise.resolve(true); }
    return T.save("contactSave", { contact: { id: L.contactId || "", name: L.name, company: L.company, phone: L.phone, email: L.email, stage: L.contactId ? undefined : "talking", source: L.contactId ? undefined : L.dir === "in" ? "Called us" : "Call" } }).then(function (j) { if (j.contact) L.contactId = j.contact.id; put(); return true; });
  }
  function fail(m) { var e = $("#pcErr"), w = $("#pcWho"); if (w) w.open = true; if (e) { e.textContent = m; e.scrollIntoView({ block: "nearest" }); } $$("#pcDock [data-pc]").forEach(function (i) { var k = i.getAttribute("data-pc"); if (/^(name|company|phone|email)$/.test(k)) i.classList.toggle("bad", k === "email" ? !mailOk(L.email) : !L[k]); }); }
  function linked(c) { var o = L && L.logged ? L : LAST; if (!o) return; o.contactId = c.id; if (o === L) { keep(); dock(); } put(o); }
  /* crm.js asks for this before it files a sent quote: the call is saved first, with everything typed so far */
  function beforeQuote(d) {
    if (!L) return null; var g = { email: d.email, company: d.company }; if (!L.quoteOn && !same(g, L)) return null; ["company", "email", "phone", "notes"].forEach(function (k) { if (d[k]) L[k] = d[k]; }); if (d.contact) L.name = d.contact; var end = L.end;
    return (L.logged ? Promise.resolve(true) : log("convo").then(function (ok) { if (ok && !end && L) L.end = 0; return ok; })).then(function () { if (!L) return; L.sent = d.total; if (L.logged) L.step = "next"; keep(); dock(); });
  }
  function done(quiet) { if (!L) return; if (!L.end) L.end = Date.now(); if (L.logged) put(); LAST = L; L = null; keep(); clearInterval(tick); dock(); if (!quiet) { K.tell("calldone"); if (K.state.rep) K.refresh(); else T.paintAll(); } }
  function mailNext() { var o = L; L.end = L.end || Date.now(); LAST = o; L = null; keep(); clearInterval(tick); dock(); K.mailStep(); }

  /* ================= clicks and typing ================= */
  doc.addEventListener("click", function (e) {
    var a = e.target.closest("[data-dial]"); if (a) { start(a, e); return; }
    var t = e.target.closest("[data-c]"); if (!t) return; var w = t.getAttribute("data-w"), c = t.getAttribute("data-c");
    if (c === "acct") { $("#pcAcct").hidden = !$("#pcAcct").hidden; return; }
    if (c === "use") { open(T.by(T.d().contacts, w), null); return; }
    if (c === "replace") { var f = ASKED; ASKED = null; K.closeModal(); if (f) f(true); return; }
    if (c === "keepq") { ASKED = null; K.closeModal(); P.go("quote"); return; }
    if (!L) return;
    if (c === "show" || c === "hide") { if (K.modalOpen()) K.closeModal(); L.min = c === "hide" ? 1 : 0; keep(); dock(); return; }
    if (c === "line") { var n = $("#pcN"), v = n.value.replace(/\s+$/, ""); n.value = (v ? v + "\n" : "") + w + ": "; n.focus(); n.setSelectionRange(n.value.length, n.value.length); typed(n); return; }
    if (c === "gem") { var g = $("#pcGem"), box_ = $("#pcN"); if (!g.value.trim()) { g.focus(); return; } box_.value = (box_.value.trim() ? box_.value.trim() + "\n\n" : "") + "Gemini notes:\n" + g.value.trim(); typed(box_); g.value = ""; $("#pcG").open = false; toast("Added to your notes."); return; }
    if (c === "mode") { L.mode = L.mode === w ? "" : w; $$('#pcDock [data-c="mode"]').forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-w") === L.mode); }); push({ mode: L.mode }); return; }
    if (c === "pick") { var k = t.getAttribute("data-k"), l = String(L[k] || "").split(/\s*,\s*/).filter(Boolean), i = l.indexOf(w); if (i < 0) l.push(w); else l.splice(i, 1); L[k] = l.join(", "); t.classList.toggle("on", i < 0); var o = {}; o[k] = L[k]; push(o); return; }
    if (c === "quote") { toQuote(); return; }
    if (c === "vm" || c === "na") { L.step = c; keep(); dock(); return; } if (c === "back") { L.step = "live"; keep(); dock(); return; }
    if (c === "why") { L.reason = L.reason === w ? "" : w; $$('#pcDock [data-c="why"]').forEach(function (b) { b.classList.toggle("on", b.getAttribute("data-w") === L.reason); }); return; }
    if (c === "drop") { if (!t.dataset.sure) { t.dataset.sure = "1"; t.textContent = "Press again: nothing will be saved"; return; } if (K.modalOpen()) K.closeModal(); L.logged = 1; L.outcome = "notmade"; L.end = L.t0; put(); L = null; keep(); clearInterval(tick); dock(); K.tell("closed"); return; }
    if (c === "docket") { t.disabled = true; K.docket(L.pid, L.notes).then(function (j) { if (!j.ok) { t.disabled = false; toast(j.error || "That didn’t save.", 6000); return; } if (L) { L.docket = j.followUpAt; keep(); dock(); } K.refresh(); }); return; }
    if (c === "done") { done(); return; }
    var act = { convo: "convo", in: "convo", vmdone: "voicemail", nadone: "noaccess" }[c]; if (!act) return;
    if (c === "nadone" && !L.reason && !L.notes.trim()) { fail("Pick what happened, or write a note."); return; }
    var was = t.innerHTML; t.disabled = true; t.textContent = "Saving…";
    log(act, c === "nadone" ? L.reason : "").then(function (ok) {
      if (!ok) { if (t.isConnected) { t.disabled = false; t.innerHTML = was; } return; }
      if (act === "convo") { L.step = "next"; keep(); dock(); } else if (K.state.rep) mailNext(); else { var id = L.contactId; done(); if (T.on && id) T.compose(id); }
    });
  });
  function push(o) { keep(); if (L.quoteOn) Q.fill(o); }
  function typed(t) {
    var o = {}; if (t.id === "pcN") { L.notes = t.value; o.notes = L.notes; push(o); return; }
    var k = t.getAttribute("data-pc"); if (!k) return; L[k] = t.value.trim(); t.classList.remove("bad"); if (k === "from" && L.to && L.to < L.from) L.to = "";
    if (/^(name|company|phone|email)$/.test(k)) { o[k] = L[k]; push(o); var b = $("#pcDock .pcd-w b"); if (b) b.textContent = title(L); } else keep();
  }
  var IDS = { fName: "name", fCo: "company", fEmail: "email", fPhone: "phone", fNotes: "notes" };
  doc.addEventListener("input", function (e) {
    var t = e.target; if (t.id === "pcP" || t.id === "pcEm") { var d = known($("#pcP").value, $("#pcEm") && $("#pcEm").value), h = $("#pcDup"); if (h) h.innerHTML = d ? '<p class="pcd-tip">' + ic("note") + "<span>That’s <b>" + esc(T.nm(d)) + "</b>" + (d.name && d.company ? " at " + esc(d.company) : "") + ', already in your contacts.</span><button type="button" class="crm-btn sm p" data-c="use" data-w="' + esc(d.id) + '">Use their record</button></p>' : ""; return; }
    if (IDS[t.id]) { label(); if (L && L.quoteOn) { L[IDS[t.id]] = t.value; keep(); var m = t.id === "fNotes" ? $("#pcN") : $("#pc_" + IDS[t.id]); if (m) m.value = t.value; var b = $("#pcDock .pcd-w b"); if (b) b.textContent = title(L); } return; }
    if (!L) return; if (t.id === "pcReason") { L.why = t.value; flow(); $("#pcScript").textContent = K.vmText(t.value.trim() || "your marketing plans this year"); return; }
    if (t.closest("#pcDock")) typed(t);
  });
  doc.addEventListener("change", function (e) {
    var t = e.target; if (t.id === "pcU") { ls("aotc_gv_u", t.value); toast("Saved for this browser."); return; } if (!L) return;
    if (t.id === "pcPlay") { L.play = +t.value; keep(); var d = t.closest("details"), h = doc.createElement("div"); h.innerHTML = askBox(true); d.replaceWith(h.firstChild); return; }
    if (t.id === "pc_city" && L.quoteOn && L.city) Q.fill({ city: L.city }); if (/^pc_(city|phone|company)$/.test(t.id)) near(); if (/^pc_(from|to)$/.test(t.id) && L.quoteOn) Q.fill({ days: days() });
  });
  var rs = $("#reset"); if (rs) rs.addEventListener("click", function () { setTimeout(function () { label(); if (L && !Q.dirty()) { L.quoteOn = 0; keep(); } }, 0); });
  window.addEventListener("aotc:view", function (e) {
    if (e.detail !== "signin" && !L) { try { L = JSON.parse(ls("aotc_call_" + who()) || "null"); } catch (x) { L = null; } if (L) { if (L.quoteOn && !L.sent) { if (same(Q.get(), L)) Q.fill({ name: L.name, company: L.company, email: L.email, phone: L.phone, notes: L.notes }); else L.quoteOn = 0; } if (!L.end && Date.now() - L.t0 > 3 * 36e5) L.stale = 1; clearInterval(tick); tick = setInterval(beat, 1000); } }
    if (e.detail === "signin") { L = null; clearInterval(tick); } dock(); label();
  });
  window.AOTCCall = { open: open, incoming: incoming, entering: entering, beforeQuote: beforeQuote, linked: linked, guard: guard, use: use, live: function () { return !!L; } };
  if (/^(home|admin|console)$/.test(body.getAttribute("data-view"))) dispatchEvent(new CustomEvent("aotc:view", { detail: body.getAttribute("data-view") }));
})();
