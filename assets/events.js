/* AOTC — the event calendar, on the homepage (nationwide.json: the biggest dates in the country, then any city) and on every market page (that market).
   Data: assets/events/<market>.json, built by build-site.ps1 from src\data\events.json (concerts, festivals, races, parades,
   holiday and political dates) and src\data\games.json (every pro home game). The page's HTML already lists the market's
   marquee events for search engines and for anyone without JavaScript; this replaces it with the full calendar:
   the city picker (on the homepage it switches here; on a market page it opens that market's page), chips for the kind
   of event, "Up next" (the next three big events as cards), month tabs, a small month grid whose dots show the kinds of
   event each day, and the list for the month. Each kind has its own colour (events.css, .g-<group>).
   A city with fewer than FEW events also shows its neighbours' (data-near), marked "Nearby". Each "Book a slot" opens the
   booking form for that event (assets/site.js). */
(function () {
  "use strict";
  var root = document.querySelector("[data-evx]"); if (!root) return;
  var MODE = root.getAttribute("data-evx-mode") || "home", BASE = root.getAttribute("data-evx-market") || "chicago";
  var me = document.currentScript || document.querySelector('script[src*="events.js"]');
  var ROOT = ((me && me.src) || "/assets/events.js").replace(/assets\/events\.js.*$/, "");
  var sel = root.querySelector("[data-evx-city]"), list = root.querySelector(".evx-list"), kinds = root.querySelector("[data-evx-kinds]");
  var tabs = root.querySelector("[data-evx-months]"), grid = root.querySelector("[data-evx-cal]"), none = root.querySelector("[data-evx-none]");
  var count = root.querySelector("[data-evx-count]"), req = root.querySelector("[data-evx-req]"), next = root.querySelector("[data-evx-next]");
  var MON = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var DOW = ["Sun", "Mon", "Tue", "Wed", "Thu", "Fri", "Sat"];
  var GROUPS = [["all", "Everything"], ["games", "Games"], ["music", "Concerts & festivals"], ["races", "Races & runs"], ["parades", "Parades & holidays"], ["political", "Political"], ["shows", "Comedy, shows & expos"]];
  var FEW = 5, KEY = "aotc_ev_city";
  function pad(n) { return ("0" + n).slice(-2); }
  function key(d) { return d.getFullYear() + "-" + pad(d.getMonth() + 1) + "-" + pad(d.getDate()); }
  function parse(k) { var p = k.split("-"); return new Date(+p[0], +p[1] - 1, +p[2]); }
  function esc(s) { return String(s == null ? "" : s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }
  /* "Venue, City, ST", without repeating a venue that is just the city's own name */
  function place(e) { var v = String(e.venue || ""), c = String(e.city || ""); return !v || c.indexOf(v + ",") === 0 ? esc(c) : esc(v) + ", " + esc(c); }
  function plural(n, w) { return n + " " + w + (n === 1 ? "" : "s"); }
  function dot(g) { return '<s class="dot g-' + esc(g || "other") + '" aria-hidden="true"></s>'; }
  var today = key(new Date());
  /* "On now", "Today", "Tomorrow", "In 3 days", "In 2 weeks", "In 5 months" */
  function soon(e) {
    if (e.start < today) return "On now";
    var n = Math.round((parse(e.start) - parse(today)) / 864e5);
    return n === 0 ? "Today" : n === 1 ? "Tomorrow" : n < 7 ? "In " + n + " days" : n < 14 ? "Next week" : n < 56 ? "In " + plural(Math.round(n / 7), "week") : "In " + plural(Math.round(n / 30.4), "month");
  }
  function span(e) {
    var s = parse(e.start), x = parse(e.end), a = DOW[s.getDay()] + ", " + MON[s.getMonth()].slice(0, 3) + " " + s.getDate();
    if (e.start === e.end) return a;
    return (e.start < today ? "Until " : a + " &ndash; ") + MON[x.getMonth()].slice(0, 3) + " " + x.getDate();
  }

  /* ---------- data ---------- */
  var cache = {};
  function load(m) {
    if (!cache[m]) cache[m] = fetch(ROOT + "assets/events/" + m + ".json").then(function (r) { return r.ok ? r.json() : []; })
      .then(function (l) { return (l || []).filter(function (e) { return e.end >= today; }).map(function (e) { e.market = m; return e; }); }, function () { return []; });
    return cache[m];
  }
  function opt(m) { return sel.querySelector('option[value="' + m + '"]'); }
  function cityName(m) { if (m === "nationwide") return "the U.S."; var o = opt(m); return o ? o.textContent.split(" · ")[0].replace(" (home base)", "") : m; }

  var state = { city: BASE, group: "all", month: "", all: [], near: {}, own: 0, nearN: 0 };
  if (MODE === "home") { try { var saved = localStorage.getItem(KEY); if (saved && opt(saved)) state.city = saved; } catch (e) {} }
  sel.value = state.city;

  function choose(m) {
    state.city = m; state.month = "";
    return load(m).then(function (own) {
      state.own = own.length; state.near = {};
      if (own.length >= FEW) return own;
      var nl = String((opt(m) && opt(m).getAttribute("data-near")) || "").split(" ").filter(Boolean);
      return Promise.all(nl.map(load)).then(function (ls) {
        /* only the neighbours' 12 soonest marquee events: a short "Nearby" list, not their whole calendars */
        var near = [].concat.apply([], ls).filter(function (e) { return e.f === 1; })
          .sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; }).slice(0, 12);
        near.forEach(function (e) { state.near[e.id] = 1; }); state.nearN = near.length;
        return own.concat(near);
      });
    }).then(function (l) {
      state.all = l.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : (b.f || 0) - (a.f || 0); });
      if (!state.all.some(function (e) { return state.group === "all" || e.group === state.group; })) state.group = "all";
      render();
    });
  }
  /* The page arrives with this market's big events for the whole year. The calendar shows one month at a time, so that
     list used to be wiped out of the finished page. Keep it, in a fold-out below the calendar, for visitors and for
     search engines, while the page's own city is the one chosen. */
  var year = null;
  (function () {
    // events that ended since the page was built come out, and so does a month with nothing left in it
    [].forEach.call(list.querySelectorAll(".evx-e[data-end]"), function (n) {
      if (n.getAttribute("data-end") >= today) return;
      var mo = n.closest(".evx-mo"); n.parentNode.removeChild(n);
      if (mo && !mo.querySelector(".evx-e")) mo.parentNode.removeChild(mo);
    });
    var keep = [].slice.call(list.querySelectorAll(".evx-mo, .evx-teams")); if (!keep.length) return;
    year = document.createElement("details"); year.className = "evx-year"; year.style.marginTop = "18px";
    var s = document.createElement("summary"); s.textContent = (BASE === "nationwide" ? "The biggest U.S." : "Big " + cityName(BASE)) + " events, month by month";
    s.style.cssText = "cursor:pointer;padding:14px 0;color:#fff;font:700 16px/1.3 var(--fb)";
    year.appendChild(s); keep.forEach(function (n) { year.appendChild(n); });
    root.parentNode.insertBefore(year, root.nextSibling);
  })();
  function shown() { return state.all.filter(function (e) { return state.group === "all" || e.group === state.group; }); }

  /* ---------- drawing ---------- */
  function render() {
    if (year) year.hidden = state.city !== BASE;
    var c = state.city, name = cityName(c), l = shown(), nNear = Object.keys(state.near).length;
    // the kind-of-event chips, with counts for this city
    var per = { all: state.all.length }; state.all.forEach(function (e) { per[e.group] = (per[e.group] || 0) + 1; });
    kinds.innerHTML = GROUPS.filter(function (g) { return per[g[0]]; }).map(function (g) {
      return '<button type="button" data-g="' + g[0] + '" aria-pressed="' + (state.group === g[0]) + '">' + (g[0] === "all" ? "" : dot(g[0])) + esc(g[1]) + "<i>" + per[g[0]] + "</i></button>"; }).join("");
    // the city picker says how many events this city has now (the page was built a day or more ago)
    var o = opt(c); if (o) o.textContent = o.textContent.replace(/ · \d+ events?$/, "") + (state.own ? " · " + plural(state.own, "event") : "");
    // the note and the count
    none.hidden = !(nNear || !state.all.length);
    if (!state.all.length) none.innerHTML = "No events on the calendar in or near <b></b> yet. Request any event there below.";
    else if (nNear && !state.own) none.innerHTML = "No events listed in <b></b> yet, so here&rsquo;s what&rsquo;s coming up in nearby cities. You can also request any event in your city below.";
    else if (nNear) none.innerHTML = "Nearby cities are included, since only " + plural(state.own, "event") + " " + (state.own === 1 ? "is" : "are") + " listed in <b></b> so far.";
    if (!none.hidden) none.querySelector("b").textContent = name;
    count.textContent = (nNear ? (state.own ? state.own + " in " + name + " + " + nNear + " nearby" : plural(nNear, "event") + " near " + name) : (c === "nationwide" ? state.all.length + " of the biggest events in " : plural(state.all.length, "event") + " in ") + name) + " in the next 12 months";
    req.setAttribute("data-book", "Rotational slot: An event in " + name + " (tell us which)");
    // months that have something of the chosen kind
    var months = {}; l.forEach(function (e) { var k = e.start < today ? today.slice(0, 7) : e.start.slice(0, 7); months[k] = (months[k] || 0) + 1; });
    var ms = Object.keys(months).sort();
    if (ms.indexOf(state.month) < 0) state.month = ms[0] || today.slice(0, 7);
    tabs.innerHTML = ms.map(function (m) { var p = m.split("-"); return '<button type="button" role="tab" data-m="' + m + '" aria-selected="' + (m === state.month) + '" aria-label="' + MON[+p[1] - 1] + " " + p[0] + ": " + plural(months[m], "event") + '"><b>' + MON[+p[1] - 1].slice(0, 3) + "</b><small>" + p[0] + "</small><i>" + months[m] + "</i></button>"; }).join("");
    drawNext(l, name);
    showMonth();
  }
  /* "Up next": the next three big (marquee) events of the chosen kind, topped up with the soonest of the rest */
  function drawNext(l, name) {
    if (!next) return;
    var live = l.filter(function (e) { return e.end >= today && !e.soldout; }), pick = [], seen = {};
    function take(e) { var k = e.name.toLowerCase(); if (pick.length < 3 && !seen[k]) { seen[k] = 1; pick.push(e); } }
    live.filter(function (e) { return e.f === 1; }).forEach(take); live.forEach(take);
    pick.sort(function (a, b) { return a.start < b.start ? -1 : a.start > b.start ? 1 : 0; });
    next.hidden = !pick.length;
    if (!pick.length) { next.innerHTML = ""; return; }
    var g = GROUPS.filter(function (x) { return x[0] === state.group; })[0];
    var nb = pick.filter(function (e) { return state.near[e.id]; }).length, where = !nb ? "in " : nb === pick.length ? "near " : "in and near ";
    next.innerHTML = '<div class="evx-next-h"><h3>Up next <span>' + (state.group === "all" ? where + esc(name) : esc(g ? g[1] : "")) + "</span></h3></div><ul>" + pick.map(function (e) {
      var big = e.start < today ? "" : '<span class="evx-big" aria-hidden="true">' + parse(e.start).getDate() + "</span>";   // the day, faint, behind the card (not for events already on)
      return '<li class="evx-card g-' + esc(e.group || "other") + '">' + big +
        '<p class="evx-when"><b>' + soon(e) + "</b><span>" + span(e) + "</span></p>" +
        '<p class="evx-ck">' + dot(e.group) + esc(e.kind) + (state.near[e.id] ? ' <em class="nb">Nearby</em>' : "") + "</p>" +
        "<h4>" + esc(e.name) + '</h4><p class="evx-cw">' + place(e) + "</p>" +
        '<button class="evx-book" type="button" data-book="' + esc("Rotational slot: " + e.name + " (" + e.when + ")") + '" data-dates="' + esc(e.when) + '" aria-label="' + esc("Book a slot: " + e.name) + '">Book a slot <span aria-hidden="true">&rarr;</span></button></li>';
    }).join("") + "</ul>";
  }
  function inMonth(e) { var k = e.start < today ? today.slice(0, 7) : e.start.slice(0, 7); return k === state.month; }
  function rowHtml(e) {
    var s = parse(e.start), x = parse(e.end), wd = e.start === e.end ? DOW[s.getDay()] : DOW[s.getDay()] + "&ndash;" + DOW[x.getDay()];
    var tags = "<span>" + dot(e.group) + esc(e.kind) + "</span>" + (state.near[e.id] ? '<span class="nb">Nearby</span>' : "");
    var act = e.soldout ? '<span class="evx-book out">Sold out</span>'
      : '<button class="evx-book" type="button" data-book="' + esc("Rotational slot: " + e.name + " (" + e.when + ")") + '" data-dates="' + esc(e.when) + '" aria-label="' + esc("Book a slot: " + e.name) + '">Book<span class="evx-bs"> a slot</span> <span aria-hidden="true">&rarr;</span></button>';
    return '<li class="evx-e g-' + esc(e.group || "other") + (e.soldout ? " sold" : "") + '" id="ev-' + esc(e.id) + '" data-start="' + e.start + '" data-end="' + e.end + '"><div class="evx-d" aria-hidden="true"><small>' + MON[s.getMonth()].slice(0, 3) + "</small><b>" + s.getDate() + "</b><span>" + wd + "</span></div>" +
      '<div class="evx-i"><p class="evx-t">' + tags + "</p><h4>" + esc(e.name) + '</h4><p class="evx-w">' + esc(e.when) + " &middot; " + place(e) + "</p></div>" + act + "</li>";
  }
  function showMonth() {
    [].forEach.call(tabs.querySelectorAll("[data-m]"), function (b) { b.setAttribute("aria-selected", b.getAttribute("data-m") === state.month); });
    var on = tabs.querySelector('[aria-selected="true"]');
    if (on && tabs.scrollWidth > tabs.clientWidth) {   // center the chosen month in the strip
      var tr = tabs.getBoundingClientRect(), br = on.getBoundingClientRect();
      tabs.scrollTo({ left: Math.max(0, tabs.scrollLeft + br.left - tr.left - tabs.clientWidth / 2 + br.width / 2), behavior: "smooth" });
    }
    // the month's events sit in a panel of fixed height that scrolls on its own, so the page never runs long;
    // the bar at its top says how many there are, and a red date on the grid scrolls the panel to that day
    var l = shown().filter(inMonth), p = state.month.split("-"), mn = MON[+p[1] - 1] + " " + p[0];
    var head = '<h3 class="evx-mh">' + mn + "</h3>";
    var sum = '<p class="evx-sum"><b>' + mn + "</b><span>" + plural(l.length, "event") + (l.length > 5 ? " &middot; scroll, or tap a date" : "") + "</span></p>";
    list.innerHTML = sum + '<section class="evx-mo">' + head + "<ul>" + l.map(rowHtml).join("") + "</ul>" +
      (l.length ? "" : '<p class="evx-w">Nothing of this kind this month.</p>') + "</section>";
    list.scrollTop = 0;
    drawGrid(l);
  }
  /* the month grid: a dot for each kind of event on a day (in the kind's colour), today outlined in red; a tap on a day
     jumps to its events */
  function drawGrid(l) {
    var p = state.month.split("-"), first = new Date(+p[0], +p[1] - 1, 1), last = new Date(+p[0], +p[1], 0), days = {};
    l.forEach(function (e) {
      for (var d = parse(e.start), end = parse(e.end); d <= end; d.setDate(d.getDate() + 1)) if (d.getMonth() === first.getMonth() && d.getFullYear() === first.getFullYear()) {
        var D = days[d.getDate()] = days[d.getDate()] || { ids: [], g: [] };
        D.ids.push("ev-" + e.id); if (D.g.indexOf(e.group) < 0) D.g.push(e.group);
      }
    });
    var order = GROUPS.map(function (g) { return g[0]; });
    var h = '<p class="evx-gh">' + MON[first.getMonth()] + " " + first.getFullYear() + '</p><div class="evx-g"><span>S</span><span>M</span><span>T</span><span>W</span><span>T</span><span>F</span><span>S</span>';
    for (var i = 0; i < first.getDay(); i++) h += "<i></i>";
    for (var n = 1; n <= last.getDate(); n++) {
      var k = p[0] + "-" + p[1] + "-" + pad(n), D = days[n], past = k < today;
      h += D ? '<button type="button" tabindex="-1" class="on' + (past ? " past" : "") + (k === today ? " now" : "") + '" data-ids="' + D.ids.join(" ") + '" aria-label="' + MON[first.getMonth()] + " " + n + ": " + plural(D.ids.length, "event") + '"><b>' + n + "</b><em>" +
          D.g.sort(function (a, b) { return order.indexOf(a) - order.indexOf(b); }).slice(0, 3).map(dot).join("") + "</em></button>"
        : '<i class="' + (past ? "past" : "") + (k === today ? " now" : "") + '">' + n + "</i>";
    }
    grid.innerHTML = h + "</div>";
  }
  function flash(ids) {
    var els = ids.split(" ").map(function (id) { return document.getElementById(id); }).filter(Boolean);
    if (!els.length) return;
    els.forEach(function (el) { el.classList.remove("hi"); void el.offsetWidth; el.classList.add("hi"); });
    var bar = list.querySelector(".evx-sum");
    list.scrollTo({ top: Math.max(0, els[0].offsetTop - (bar ? bar.offsetHeight + 8 : 8)), behavior: "smooth" });   // inside the panel
    var r = list.getBoundingClientRect();   // and the panel itself on screen (a phone has the grid above it)
    if (r.top < 70 || r.top > innerHeight - 200) window.scrollBy({ top: r.top - 90, behavior: "smooth" });
  }
  function mark(id, on) { [].forEach.call(grid.querySelectorAll("button[data-ids]"), function (b) { b.classList.toggle("hov", on && (" " + b.getAttribute("data-ids") + " ").indexOf(" " + id + " ") > -1); }); }

  /* ---------- wiring ---------- */
  sel.addEventListener("change", function () {
    var v = sel.value;
    if (MODE === "page" && v !== BASE) { var o = opt(v); if (o && o.getAttribute("data-url")) { location.href = o.getAttribute("data-url") + "#events"; return; } }
    try { localStorage.setItem(KEY, v); } catch (e) {}
    choose(v);
  });
  kinds.addEventListener("click", function (e) { var b = e.target.closest("[data-g]"); if (!b) return; state.group = b.getAttribute("data-g"); render(); });
  tabs.addEventListener("click", function (e) { var b = e.target.closest("[data-m]"); if (!b) return; state.month = b.getAttribute("data-m"); showMonth(); });
  tabs.addEventListener("keydown", function (e) {
    if (e.key !== "ArrowRight" && e.key !== "ArrowLeft") return;
    var bs = [].slice.call(tabs.querySelectorAll("[data-m]")), i = bs.indexOf(document.activeElement); if (i < 0) return;
    var b = bs[Math.max(0, Math.min(bs.length - 1, i + (e.key === "ArrowRight" ? 1 : -1)))]; b.focus(); b.click(); e.preventDefault();
  });
  grid.addEventListener("click", function (e) {
    var b = e.target.closest("button[data-ids]"); if (!b) return;
    [].forEach.call(grid.querySelectorAll("button.sel"), function (x) { x.classList.remove("sel"); }); b.classList.add("sel");
    flash(b.getAttribute("data-ids"));
  });
  list.addEventListener("mouseover", function (e) { var r = e.target.closest(".evx-e"); if (r) mark(r.id, true); });
  list.addEventListener("mouseout", function (e) { var r = e.target.closest(".evx-e"); if (r) mark(r.id, false); });

  root.classList.add("js"); kinds.hidden = false; tabs.hidden = false; grid.hidden = false;
  choose(state.city);
})();
