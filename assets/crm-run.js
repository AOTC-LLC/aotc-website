/* AOTC sales console, the screens reps live in (book.html, on top of assets/crm-pro.js and assets/crm-more.js):
   Today as a run of stops with the lead's name lit up on the truck, Leads with the list and the person side by side,
   the archive grouped by reason, a picture of the truck with a lead's name on it, and one-letter keys. */
(function () {
  "use strict";
  var K = window.AOTCCrmKit, T = window.AOTCPro && window.AOTCPro.kit, L = window.AOTCLib; if (!K || !T || !L) return;
  var doc = document, X = T.X, ON = T.on, esc = K.esc, toast = K.toast, dy = K.dy, DAY = 864e5, $ = T.$, $$ = T.$$, by = T.by, first = T.first, nm = T.nm, plural = T.plural, ago = T.ago, ic = T.ic, btn = T.btn, head = T.head;
  function D() { return T.d(); } function V() { return T.v(); } function F(id) { return T.ix()[id]; }
  function people(n) { return n.toLocaleString("en-US") + (n === 1 ? " person" : " people"); }
  function wide() { return window.innerWidth >= 1000; }
  function store(k, v) { try { if (v === undefined) return JSON.parse(localStorage.getItem(k) || "null"); localStorage.setItem(k, JSON.stringify(v)); } catch (e) { return null; } }
  function given(c) { return first(c.name) || L.co(c.company) || "them"; }

  /* ================= the truck: the real one, with words lit up on its screen ================= */
  var FONT = '700 100px "AOTC Head", Georgia, serif', pen = null;
  function fit(text, w, h, big) {   // the largest lettering that fits the screen, in units of the screen's own width and height
    pen = pen || doc.createElement("canvas").getContext("2d"); pen.font = FONT; var words = String(text).trim().split(/\s+/).slice(0, 9), out = null;
    for (var s = big; s > big * 0.16; s *= 0.94) {
      var lines = [], cur = "", ok = true; words.forEach(function (x) { var t = cur ? cur + " " + x : x; if (pen.measureText(t).width * s / 100 <= w) { cur = t; return; } if (cur) lines.push(cur); cur = x; if (pen.measureText(x).width * s / 100 > w) ok = false; }); lines.push(cur);
      out = { s: s, lines: lines }; if (ok && lines.length * s * 1.08 <= h) return out;
    } return out;
  }
  function onTruck(c) { return L.co(c.company) || c.name || "Your name here"; }
  function truck(c, cls) {
    var f = fit(onTruck(c), 44, 20.5, 13), p = K.ROOT + "assets/fleet/";
    return '<div class="tk ' + (cls || "") + '" role="img" aria-label="' + esc(onTruck(c)) + ' on an AOTC truck"><div class="tk-s"><b style="font-size:' + f.s.toFixed(2) + 'cqw">' + f.lines.map(esc).join("<br>") + "</b></div>" +
      '<img class="tk-b" src="' + p + 'truck-r-760.webp" alt="" width="760" height="342"><img class="tk-w f" src="' + p + 'wheel-front.webp" alt=""><img class="tk-w r" src="' + p + 'wheel-rear.webp" alt=""></div>';
  }
  /* the same picture as a file, to send to the lead */
  function load(src) { return new Promise(function (ok, no) { var i = new Image(); i.onload = function () { ok(i); }; i.onerror = no; i.src = K.ROOT + "assets/fleet/" + src; }); }
  function picture(c) {
    return Promise.all([load("truck-r-760.webp"), load("wheel-front.webp"), load("wheel-rear.webp"), load("road.webp"), doc.fonts && doc.fonts.load ? doc.fonts.load(FONT).catch(function () {}) : 0]).then(function (m) {
      var W = 1200, H = 675, tw = 1000, k = tw / 760, x = 90, y = 130, cv = doc.createElement("canvas"), g = cv.getContext("2d"), sky; cv.width = W; cv.height = H;
      sky = g.createLinearGradient(0, 0, 0, H); sky.addColorStop(0, "#07080a"); sky.addColorStop(0.75, "#1b1f26"); sky.addColorStop(1, "#0d0f12"); g.fillStyle = sky; g.fillRect(0, 0, W, H); g.drawImage(m[3], 0, 0, m[3].width, m[3].height, 0, H - 300, W, 300);
      g.fillStyle = "rgba(0,0,0,.55)"; g.beginPath(); g.ellipse(x + tw / 2, y + 342 * k + 4, tw * 0.49, 15, 0, 0, 7); g.fill();
      var sx = x + 52 * k, sy = y + 30 * k, sw = 379 * k, sh = 203 * k, glow = g.createLinearGradient(sx, sy, sx + sw, sy + sh); glow.addColorStop(0, "#0b0d11"); glow.addColorStop(1, "#1d222b"); g.fillStyle = glow; g.fillRect(sx, sy, sw, sh); g.fillStyle = "#e00518"; g.fillRect(sx, sy + sh - 9, sw, 9);
      var f = fit(onTruck(c), sw * 0.88, sh * 0.78, 130); g.fillStyle = "#fff"; g.textAlign = "center"; g.textBaseline = "middle"; g.font = FONT.replace("100px", f.s.toFixed(1) + "px"); f.lines.forEach(function (t, i) { g.fillText(t, sx + sw / 2, sy + sh * 0.48 + (i - (f.lines.length - 1) / 2) * f.s * 1.08); });
      g.drawImage(m[0], x, y, tw, 342 * k); [[m[1], 0.86111], [m[2], 0.23333]].forEach(function (w) { var d = tw * 0.1112; g.drawImage(w[0], x + tw * w[1] - d / 2, y + 342 * k * 0.863 - d / 2, d, d); });
      g.fillStyle = "rgba(255,255,255,.72)"; g.font = "400 19px Arial, sans-serif"; g.textAlign = "left"; g.fillText("Mock-up by AOTC, not a photo", 28, H - 28); g.textAlign = "right"; g.fillText("adsofthecentury.net", W - 28, H - 28);
      return cv.toDataURL("image/jpeg", 0.86);
    });
  }
  X.compose.push(function (cm, c) { return cm.html || !(c && (c.company || c.name)) ? "" : '<div class="cpic"><button type="button" class="crm-btn sm" data-p="cpic">' + ic("eye") + "Add a picture of " + esc(L.co(c.company) || first(c.name)) + ' on our truck</button><span id="cPic"></span></div>'; });
  X.acts.cpic = function (id, t) {
    var m = T.cm(), c = by(D().contacts, m.cid) || m.contact; if (!c || t.disabled) return; if ((m.files || []).length > 5) { toast("Six files at most."); return; } t.disabled = true;
    picture(c).then(function (u) { if (T.cm() !== m || !$("#cPic")) return; m.files = m.files || []; m.files.push({ name: (onTruck(c).replace(/[^\w &'-]+/g, "").trim() || "Your brand") + " on an AOTC truck.jpg", mime: "image/jpeg", b64: u.split(",")[1] }); t.hidden = true; $("#cPic").innerHTML = '<img src="' + u + '" alt="' + esc(onTruck(c)) + ' on an AOTC truck">'; var b = $("#cFiles"); if (b) b.insertAdjacentHTML("beforeend", '<span class="pvon">' + esc(m.files[m.files.length - 1].name) + '<button type="button" data-p="cunfile:' + (m.files.length - 1) + '" aria-label="Remove the picture">&times;</button></span>'); }, function () { t.disabled = false; toast("The picture didn’t load. Try again."); });
  };
  doc.addEventListener("click", function (e) { var b = e.target.closest && e.target.closest('[data-p^="cunfile"]'); if (b) setTimeout(function () { var m = T.cm(), p = $("#cPic"); if (p && m && !(m.files || []).some(function (f) { return / on an AOTC truck\.jpg$/.test(f.name); })) { p.innerHTML = ""; var t = $('[data-p="cpic"]'); if (t) { t.hidden = false; t.disabled = false; } } }, 0); });

  /* ================= Today: one stop at a time ================= */
  var R = { id: "", last: "", l: [] };
  function skips() { var s = store("aotc_skip_" + T.meId()), d = new Date().toDateString(); return s && s.d === d ? s.l : {}; }
  function skip(id) { var l = skips(); l[id] = 1; store("aotc_skip_" + T.meId(), { d: new Date().toDateString(), l: l }); }
  function lane(id) { var h = 0; for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0; return h; }
  /* what's waiting comes first; then new leads. Leads without a rep are dealt out, so two reps don't start on the same one */
  function stops() {
    var sk = skips(), q = T.queue().filter(function (r) { return r.c && r.n.p < 8 && !sk[r.c.id]; }), has = {}; q.forEach(function (r) { has[r.c.id] = 1; });
    var ids = D().reps.map(function (r) { return r.id; }).sort(), me = ids.indexOf(T.meId()), n = ids.length || 1, fresh = D().contacts.filter(function (c) {
      var x = F(c.id); if (!x || c.gone || has[c.id] || sk[c.id] || T.off(c) || !L.isLead(c) || x.active || !(T.free(c) || c.ownerId === T.meId() || (K.state.admin && (!V().rep || V().rep === c.ownerId)))) return false; if (K.state.admin && V().rep && V().rep !== "none" && T.free(c)) return false;
      return (c.stage === "new" && !Math.max(x.lastCall, x.lastSent) || (c.stage === "nurture" && c.ownerId === T.meId())) && ((c.email && !c.unsub && !c.bounced) || c.phone);
    }).map(function (c) { var x = F(c.id), own = !T.free(c); return { c: c, x: x, fresh: 1, v: (own ? 1e4 : me < 0 || lane(c.id) % n === me ? 5e3 : 0) + x.score * 10 + (c.name ? 60 : 0) + (c.phone ? 25 : 0) + (c.city ? 10 : 0) + lane(c.id) % 9 }; }).sort(function (a, b) { return b.v - a.v; });
    return q.concat(fresh);
  }
  function whyNew(c, x) { return x.past && x.past.rep ? ["They’ve written to AOTC before", "Last email " + dy(x.past.last)] : x.past && x.past.open ? ["They opened AOTC’s earlier emails", "Last email " + dy(x.past.last)] : c.stage === "nurture" ? ["Worth another try", "Last activity " + ago(x.last)] : ["Nobody’s talked to them yet", c.industry || "New lead"]; }
  function canMail(c) { return ON && c.email && !c.unsub && !c.bounced; }
  function road() {
    var h = K.state.home, goal = h ? h.goal || 10 : 0, n = h ? h.today || 0 : 0, t0 = T.today0(), sent = T.mineNow(function () { return T.mineOf(D().emails); }).filter(function (e) { return e.status === "sent" && e.sentAt >= t0; }).length, dots = ""; if (!goal) return '<p class="rn-n">' + (sent ? plural(sent, "email") + " sent today" : "No emails sent yet today") + "</p>";
    for (var i = 1; i <= goal; i++) dots += '<i class="' + (i <= n ? "ok" : i === n + 1 ? "nx" : "") + '"></i>'; return '<div class="rn-road" role="meter" aria-valuemin="0" aria-valuemax="' + goal + '" aria-valuenow="' + n + '" aria-label="Calls today">' + dots + '</div><p class="rn-n"><b>' + n + " of " + goal + "</b> calls" + (sent ? ", " + plural(sent, "email") : "") + " today" + (n >= goal ? ". Goal reached." : "") + "</p>";
  }
  X.run = function () {
    if (!ON) return ""; var l = R.l = stops(), at = l.filter(function (r) { return r.c.id === R.id; })[0] || l[0]; if (!at) { R.id = R.last = ""; return '<section class="rn done"><div class="rn-bar">' + road() + '</div><div class="rn-end"><h2>That’s the whole run.</h2><p>Everyone who needed you today has heard from you.</p>' + (Object.keys(skips()).length ? btn("rnback", "Go back over the ones I skipped") : "") + btn("newc", "Add a lead", "p") + "</div></section>"; }
    var c = at.c, x = at.x, id = c.id, w = at.fresh ? whyNew(c, x) : [at.n.t, at.n.w], tp = canMail(c) && (at.fresh || at.n.p >= 5) && at.n0 !== 1 ? T.nextTpl(c) : null, fresh = R.last !== id, rp = !at.fresh && at.n.p === 1 && x.replies.length ? x.replies.slice().sort(function (a, b) { return b.ts - a.ts; })[0] : null; R.id = R.last = id;
    var mainMail = at.fresh && canMail(c), main = at.fresh ? (mainMail ? btn("openr:" + id, "Email " + esc(given(c)), "p", "mail") : btn("call:" + id, "Call " + esc(given(c)), "p", "call")) : at.n.b, more = (c.phone && !/"call:/.test(main) ? btn("call:" + id, "Call", "", "call") : "") + (canMail(c) && !/"(openr|mail|answer|checkin):/.test(main) ? btn("openr:" + id, "Email", "", "mail") : "") + (c.phone ? btn("text:" + id, "Text", "", "reply") : "");
    var say = !mainMail && c.phone && !rp ? T.merge(x.convos || x.lastReply ? "Hi" + (first(c.name) ? " " + first(c.name) : "") + ", it’s {{repfirst}} with AOTC, LLC. " + (at.n && at.n.p === 2 ? "I sent you a note about {{company}} and wanted to put a voice to it. What caught your eye?" : "Is this still a good time to pick up where we left off on {{company}}?") : L.say(c), c) : "";
    return '<section class="rn' + (fresh ? " in" : "") + '" aria-label="Your run today"><div class="rn-bar">' + road() + '<p class="rn-left">' + (l.length > 1 ? (l.length - 1).toLocaleString("en-US") + " more after this" : "Last one") + "</p></div>" +
      '<div class="rn-main"><div class="rn-st">' + truck(c, "go") + '</div><div class="rn-who"><p class="rn-why' + (at.n && at.n.late ? " late" : "") + '"><b>' + (at.fresh ? esc(w[0]) : w[0]) + "</b> " + (at.fresh ? esc(w[1]) : w[1]) + "</p><h2><button type=\"button\" data-go=\"contact\" data-id=\"" + esc(id) + '">' + esc(nm(c)) + '</button></h2><p class="rn-id">' + esc([c.title, c.name ? c.company : "", c.city].filter(Boolean).join(" · ") || c.email || c.phone) + (K.state.admin && !T.free(c) ? " · " + esc(c.owner) + "’s lead" : "") + "</p>" +
      '<div class="rn-go">' + main + more + "</div>" + (rp ? '<blockquote class="rn-say"><small>They wrote ' + ago(rp.ts) + "</small>“" + esc(T.clip(rp.text, 220)) + "”</blockquote>" : tp ? '<button type="button" class="rn-say" data-p="openr:' + esc(id) + '"><small>Already written for them. Read it, change it, send it.</small><b>' + esc(T.merge(tp.subject, c)) + "</b><span>" + esc(T.clip(T.merge(tp.body, c).replace(/^Hi [^\n]*\n+/, ""), 190)) + "</span></button>" : say ? '<blockquote class="rn-say"><small>Say this when they pick up</small>' + esc(say.replace(/\{\{\s*repfirst\s*\}\}/g, "your name")) + "</blockquote>" : "") +
      '<div class="rn-off">' + btn("rnskip:" + id, "Skip for today") + btn("arch:" + id, "Archive") + (at.fresh && canMail(c) ? btn("enroll:" + id, "Start a sequence") : "") + "</div></div></div>" +
      (l.length > 1 ? '<ol class="rn-next" aria-label="Next stops">' + l.filter(function (r) { return r !== at; }).slice(0, 6).map(function (r) { return '<li><button type="button" data-p="rnto:' + esc(r.c.id) + '"><b>' + esc(L.co(r.c.company) || nm(r.c)) + "</b><small>" + (r.fresh ? esc(first(r.c.name) || whyNew(r.c, r.x)[0]) : r.n.t) + "</small></button></li>"; }).join("") + "</ol>" : "") + "</section>";
  };
  X.acts.rnskip = function (id) { skip(id); R.id = ""; T.paintAll(); toast("Skipped until tomorrow."); }; X.acts.rnto = function (id) { R.id = id; T.paintAll(); var r = $(".rn"); if (r && r.getBoundingClientRect().top < 0) r.scrollIntoView({ block: "start" }); };
  X.acts.rnback = function () { store("aotc_skip_" + T.meId(), { d: "", l: {} }); T.paintAll(); };

  /* ================= Leads: the list on one side, the person on the other ================= */
  var tbl = store("aotc_leads_table") === 1, keepY = 0, keepR = 0, wasId = "";
  function rows(l, id) {
    var lim = V().more || 60; return l.slice(0, lim).map(function (c) { var x = F(c.id), n = x.next, on = c.id === id; return '<li class="' + (on ? "on" : "") + '"><input type="checkbox" data-sel="' + esc(c.id) + '"' + (V().sel[c.id] ? " checked" : "") + ' aria-label="Select ' + esc(nm(c)) + '"><button type="button" data-go="contact" data-id="' + esc(c.id) + '"' + (on ? ' aria-current="true"' : "") + "><b>" + esc(nm(c)) + "</b><span>" + esc([c.name ? c.company : "", c.name ? "" : c.city, !c.name && !c.city ? c.email : ""].filter(Boolean)[0] || c.title || "") + "</span><small>" + (n && n.p < 8 ? '<em class="' + (n.late ? "late" : "") + '">' + n.t + "</em>" : c.industry && c.stage === "new" ? esc(c.industry) : T.STAGE[c.stage] + ", " + T.lastLine(x).replace(/^./, function (m) { return m.toLowerCase(); })) + "</small></button>" + '<i class="lh ' + x.heat + '" title="Score ' + x.score + '">' + x.score + "</i>" + (ON && !T.free(c) ? '<u title="' + esc(c.owner) + '">' + esc(c.ownerId === T.meId() ? "You" : c.owner.split(/\s+/).map(function (w) { return w.charAt(0); }).join("").slice(0, 2)) + "</u>" : "") + "</li>"; }).join("");
  }
  function split() {
    if (tbl && V().name === "contacts") return T.contactsView().replace('<div class="crm-row wrap">', '<div class="crm-row wrap">' + btn("lsview", "Side by side"));
    var box = $("#lsL"), rt = $("#lsR"); if (box) { keepY = box.scrollTop; keepR = rt ? rt.scrollTop : 0; }
    var l = T.shown(), v = V(), id = v.name === "contact" ? v.id : "", sel = Object.keys(v.sel).length; v.peek = ""; if (!id && wide() && l.length) id = v.peek = (l.filter(function (c) { return c.id === wasId; })[0] || l[0]).id; if (id !== wasId) keepR = 0; wasId = id;
    /* the filters and buttons are the same ones the table has */
    var full = T.contactsView(), t = doc.createElement("template"); t.innerHTML = full; var g = function (s) { var e = t.content.querySelector(s); return e ? e.outerHTML : ""; }, n = T.live().length;
    return '<div class="ls' + (v.name === "contact" ? " open" : "") + '"><div class="ls-l"><div class="ls-h"><h2>Leads <i>' + n.toLocaleString("en-US") + "</i></h2>" + (ON ? btn("newc", "Add", "p") : "") + '<details class="ls-m"><summary aria-label="More for this list">' + T.li("more") + "</summary><div>" + (ON ? btn("import", "Import a list") : "") + btn("export", "Export this list") + btn("lsview", "Show as a table") + (T.archived().length ? btn("goarc", "Open the archive") : "") + "</div></details></div>" + g(".pbar") + g(".pchips") + g(".pvbar") + (g(".psel") || "") + (g(".pown") || "") +
      '<label class="ls-a"><input type="checkbox" data-all aria-label="Select everyone shown"> ' + (sel ? sel + " selected" : people(l.length) + ", hottest first") + '</label><ol id="lsL">' + (l.length ? rows(l, id) + (l.length > (v.more || 60) ? '<li class="mo">' + btn("morec", "Show more (" + (l.length - (v.more || 60)).toLocaleString("en-US") + ")") + "</li>" : "") : '<li class="mo"><p class="crm-sub">' + (n ? "Nobody matches. Try another word or press All." : "No leads yet. Add someone, or import a list.") + "</p></li>") + "</ol></div>" +
      '<div class="ls-r" id="lsR">' + (id ? T.contactView() : '<div class="ls-e"><p>Pick a lead to open it here.</p></div>') + "</div></div>";
  }
  X.views.contacts = X.views.contact = split;
  X.after.push(function (v) { if (v !== "contacts" && v !== "contact") return; var b = $("#lsL"), r = $("#lsR"); if (b) { b.scrollTop = keepY; var o = $("li.on", b); if (o) { var p = o.getBoundingClientRect(), q = b.getBoundingClientRect(); if (p.top < q.top || p.bottom > q.bottom) o.scrollIntoView({ block: "nearest" }); } } if (r && keepR) r.scrollTop = keepR; });
  X.acts.lsview = function () { tbl = !tbl; store("aotc_leads_table", tbl ? 1 : 0); T.go("contacts"); }; X.acts.goarc = function () { T.go("archived"); };

  /* ================= the archive ================= */
  var WHY = ["Not interested", "No budget", "Bad timing", "Wrong contact or bad details", "Closed or moved", "Went with someone else", "Not a fit", "Asked us not to contact them", "Duplicate", "Other"], AC = null, ARV = { q: "", why: "", more: {} };
  function ask(ids, title, co) {
    AC = { ids: ids, co: co || null }; K.openModal("<h2>" + title + '</h2><p class="crm-sub">They leave your lists, counts and Today, any sequence stops, and scheduled emails are cancelled. Nothing is deleted: find them under More, Archived.</p><fieldset class="arw"><legend>Why?</legend>' + WHY.map(function (w, i) { return '<label><input type="radio" name="arw" value="' + esc(w) + '"><span>' + w + "</span></label>"; }).join("") + "</fieldset>" + T.area("arN", 'Anything worth remembering <span class="crm-opt">optional</span>', "", 2) + '<p class="crm-err" id="pErr" role="alert"></p><div class="crm-row">' + btn("archgo", "Archive", "p") + "</div>");
  }
  X.acts.arch = function (id, t, c) { if (!c) return; ask([id], "Archive " + esc(nm(c)) + "?"); };
  X.acts.archsel = function () { var l = Object.keys(V().sel).filter(function (i) { var c = by(D().contacts, i); return c && !T.others(c) && !T.off(c); }); if (!l.length) { toast("Those leads belong to another rep."); return; } ask(l, "Archive " + people(l.length) + "?"); };
  X.acts.coarch = function (k, t) { var p = k.split("|"), rec = by(D().companies, p[0]), l = p[1] ? p[1].split(",").filter(function (i) { var c = by(D().contacts, i); return c && !T.others(c) && !T.off(c); }) : [], n = p[1] ? p[1].split(",").length : 0; if (n && !l.length) { toast("Everyone there belongs to another rep."); return; } ask(l, "Archive " + esc(p[2] || (rec ? rec.name : "this company")) + (l.length ? " and " + (l.length === 1 ? "the person" : "the " + l.length + " people") + " there?" : "?"), rec); };
  X.acts.archgo = function (id, t) {
    var r = $('input[name="arw"]:checked'), note = ($("#arN") || {}).value || ""; if (!r) { $("#pErr").textContent = "Pick a reason."; return; } if (r.value === "Other" && !note.trim()) { $("#pErr").textContent = "Write a few words on why."; $("#arN").focus(); return; } if (t.disabled) return; t.disabled = true;
    var a = AC, l = a.ids.slice(), n = 0, bad = "", at = Date.now(), after = V().name === "contact" && l.indexOf(V().id) >= 0;
    var one = function (c) {   // one at a time: stop what's running, then move them
      var x = F(c.id), jobs = x.enrolls.filter(function (e) { return e.status === "active"; }).map(function (e) { return ["enrollStop", { id: e.id }]; }).concat(x.emails.filter(function (e) { return e.status === "scheduled"; }).map(function (e) { return ["emailCancel", { id: e.id }]; }));
      return jobs.reduce(function (p, j) { return p.then(function () { return T.call(j[0], j[1]); }).then(function (o) { if (o.enroll) T.put(D().enrolls, o.enroll); (o.enrolls || []).forEach(function (e) { T.put(D().enrolls, e); }); if (o.email) T.put(D().emails, o.email); }); }, Promise.resolve()).then(function () {
        var tags = T.tagsOf(c); return T.call("contactSave", { contact: { id: c.id, stage: "lost", tags: (tags ? tags + ", " : "") + "Archived: " + r.value + " | " + at + " | " + (x.arch ? x.arch.was : c.stage) } }); }).then(function (o) { if (!o.ok) { bad = o.error; return; } T.put(D().contacts, o.contact); n++; if (a.ids.length <= 5 || note.trim()) return T.call("noteAdd", { contactId: c.id, text: "Archived: " + r.value.toLowerCase() + (note.trim() ? ". " + note.trim() : ".") }).then(function (o2) { if (o2.note) T.put(D().notes, o2.note); }); });
    };
    var next = function () {
      var i = l.shift(), c = i && by(D().contacts, i); if (c && !bad) { t.textContent = a.ids.length > 1 ? "Archiving " + (n + 1) + " of " + a.ids.length + "…" : "Archiving…"; return one(c).then(next); }
      var fin = function () { T.index(); V().sel = {}; if (bad) { t.disabled = false; t.textContent = "Archive"; $("#pErr").textContent = bad; return; } K.closeModal(); if (after) { V().id = ""; T.go("contacts"); } else if (V().name === "company") T.go("companies"); else T.paintAll(); toast((n > 1 ? people(n) + " archived" : "Archived") + " under “" + r.value + "”."); };
      if (a.co && !bad) return T.call("companySave", { company: { id: a.co.id, about: (String(a.co.about || "").replace(CA, "").trim() + "\nArchived: " + r.value + " | " + at + " |").trim() } }).then(function (o) { if (o.ok) { T.put(D().companies, o.company); n = n || 1; } else bad = o.error; fin(); }); fin();
    }; next();
  };
  X.acts.unarch = function (id, t, c) {
    var x = c && F(id), a = x && x.arch; if (!a) return; var go = function () { T.save("contactSave", { contact: { id: id, stage: T.STAGE[a.was] && a.was !== "lost" ? a.was : x.convos || x.lastReply ? "talking" : "new", tags: T.tagsOf(c) } }, function () { if (K.modalOpen()) K.closeModal(); T.call("noteAdd", { contactId: id, text: "Back from the archive (was: " + a.why.toLowerCase() + ")." }).then(function (j) { if (j.note) T.put(D().notes, j.note); T.index(); T.paintAll(); }); toast(esc(nm(c)) + " is back on the list."); }, t); };
    if (/not to contact/.test(a.why) && !t.dataset.sure) { t.dataset.sure = 1; t.textContent = "They asked us not to. Press again if that’s changed"; return; } go();
  };
  /* a company with nobody known there carries the same mark in its own notes */
  var CA = /\n?Archived: ([^|\n]*)\|\s*(\d+)\s*\|/; T.coArc = function (r) { var m = CA.exec(r && r.about || ""); return m ? { why: m[1].trim(), at: +m[2] } : null; };
  X.acts.unarchco = function (id, t) { var r = by(D().companies, id); T.save("companySave", { company: { id: id, about: String(r.about || "").replace(CA, "").trim() } }, function () { toast(esc(r.name) + " is back on the list."); }, t); };
  X.buttons.push(function (c, x) { return ON && !x.arch ? btn("arch:" + c.id, "Archive", "", "arc") : ""; });
  X.select.push(function () { return btn("archsel", "Archive"); });
  X.views.archived = function () {
    var q = ARV.q.trim().toLowerCase(), cos = (D().companies || []).filter(function (r) { return !r.gone && T.coArc(r); }).map(function (r) { return { co: r, a: T.coArc(r), t: r.name + " " + (r.industry || "") }; }), all = T.archived().map(function (c) { return { c: c, a: T.arcOf(c.id), t: nm(c) + " " + c.company + " " + c.email + " " + c.industry + " " + c.city }; }).concat(cos.filter(function (r) { return !T.archived().some(function (c) { return L.co(c.company).toLowerCase() === L.co(r.co.name).toLowerCase(); }); }));
    var hit = all.filter(function (r) { return !q || r.t.toLowerCase().indexOf(q) >= 0; }), g = {}; hit.forEach(function (r) { (g[r.a.why] = g[r.a.why] || []).push(r); }); var ks = WHY.filter(function (w) { return g[w]; }).concat(Object.keys(g).filter(function (w) { return WHY.indexOf(w) < 0; })), show = ARV.why && g[ARV.why] ? [ARV.why] : ks;
    return head("Archived", all.length ? people(all.length) + " off the list, grouped by the reason. If one of them writes, calls or fills in the form, they come back to Today by themselves." : "Nobody’s here yet.") +
      (all.length ? '<div class="pbar"><input type="search" id="arQ" class="crm-in" placeholder="Name, company, industry or email" value="' + esc(ARV.q) + '" aria-label="Search the archive"></div>' + T.chips([["", "Every reason", hit.length]].concat(ks.map(function (k) { return [k, k, g[k].length]; })), show.length === 1 && ks.length > 1 ? show[0] : "", "arwhy") + (show.length ? show.map(function (k) {
        var l = g[k].sort(function (a, b) { return b.a.at - a.a.at; }), lim = ARV.more[k] || (show.length === 1 ? 60 : 8); return '<section class="ar-g"><h3>' + esc(k) + " <i>" + l.length + "</i></h3><ul>" + l.slice(0, lim).map(function (r) { var c = r.c; return "<li><div><b>" + (c ? '<button type="button" class="plink" data-go="contact" data-id="' + esc(c.id) + '">' + esc(nm(c)) + "</button>" : esc(r.co.name)) + "</b><small>" + esc((c ? [c.name ? c.company : "", c.industry, T.free(c) ? "" : c.owner] : ["Company", r.co.industry]).filter(Boolean).join(" · ")) + "</small></div><span>" + dy(r.a.at) + "</span>" + (c && T.others(c) ? "" : btn(c ? "unarch:" + c.id : "unarchco:" + r.co.id, "Put back")) + "</li>"; }).join("") + "</ul>" + (l.length > lim ? btn("armore:" + k, "Show more (" + (l.length - lim) + ")") : "") + "</section>"; }).join("") : '<p class="crm-sub">Nobody matches.</p>')
        : '<section class="crm-card ar-0"><h3>How it works</h3><p class="crm-sub">Press <b>Archive</b> on any lead or company and pick a reason. They leave every list and wait here, sorted by that reason, until you put them back.</p></section>');
  };
  X.acts.arwhy = function (k) { ARV.why = k; T.paintAll(); }; X.acts.armore = function (k) { ARV.more[k] = (ARV.more[k] || 8) + 60; T.paintAll(); };
  var ty; doc.addEventListener("input", function (e) { if (e.target.id !== "arQ") return; ARV.q = e.target.value; clearTimeout(ty); ty = setTimeout(function () { if (V().name !== "archived") return; var p = e.target.selectionStart; T.paintAll(); var q = $("#arQ"); if (q) { q.focus(); q.setSelectionRange(p, p); } }, 180); });

  /* ================= keys: one letter for the things done all day ================= */
  doc.addEventListener("keydown", function (e) {
    if (e.ctrlKey || e.metaKey || e.altKey || K.modalOpen() || !$("#proView") || !K.state.token || /^(INPUT|TEXTAREA|SELECT)$/.test(doc.activeElement.tagName) || doc.activeElement.isContentEditable || doc.body.classList.contains("on-call")) return;
    var k = e.key.toLowerCase(), v = V(), id = v.name === "today" ? R.id : T.openId(), press = function (a) { var b = doc.createElement("button"); b.type = "button"; b.setAttribute("data-p", a); b.hidden = true; doc.body.appendChild(b); b.click(); b.remove(); };
    if ((v.name === "contacts" || v.name === "contact") && (k === "j" || k === "k")) { var l = T.shown(), i = l.map(function (c) { return c.id; }).indexOf(id), n = l[i < 0 ? 0 : i + (k === "j" ? 1 : -1)]; if (n) { e.preventDefault(); T.go("contact", n.id); } return; }
    if (v.name === "today" && k === "s" && id) { e.preventDefault(); X.acts.rnskip(id); return; }
    var c = id && by(D().contacts, id); if (!c || T.others(c)) return; var a = { e: canMail(c) ? "openr" : "", c: c.phone ? "call" : "", n: "note", a: "arch" }[k]; if (a) { e.preventDefault(); press(a + ":" + id); }
  });
  doc.addEventListener("click", function (e) { var m = $("#apMore"); if (m && !m.hidden && wide() && !m.contains(e.target) && !e.target.closest('[data-p="more"]')) m.hidden = true; });
  doc.addEventListener("keydown", function (e) { var m = $("#apMore"); if (e.key === "Escape" && m && !m.hidden) m.hidden = true; });
  doc.addEventListener("click", function (e) { $$(".ls-m[open]").forEach(function (d) { if (!d.contains(e.target) || e.target.closest("button")) d.open = false; }); });

  if (V() && doc.body.classList.contains("app")) T.paintAll();
})();
