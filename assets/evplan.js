/* Events page, "How do you use billboards for events?": puts the visitor's own name and dates into the plan and onto the
   small screens. The plan is written in the page, so it reads without this file. Nothing typed here leaves the page. */
(function () {
  "use strict";
  var box = document.querySelector(".evp"); if (!box) return;
  var f = box.querySelector("form"), rows = [].slice.call(box.querySelectorAll("li")), note = box.querySelector(".evp-b p"), book = box.querySelector(".pc-btn"), DAY = 864e5, first = note.innerHTML;
  var WD = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"], MO = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
  var SELL = rows.map(function (r) { return { h: r.querySelector("h3").textContent, p: r.querySelector("p").textContent, t: r.querySelector("time").textContent }; });
  var CROWD = [
    { h: "One offer, one place to go", p: "Big events fill up early, so send us the date as soon as you know it. Leave the event's name and logo off the ad unless you're a sponsor." },
    { h: "People arrive", p: "Work the streets around hotels, restaurants and stations while visitors check in and look for dinner." },
    { h: "The walk in", p: "Take the public streets people walk to reach the gates. Tell them which way to turn and what they'll get." },
    { h: "The way home", p: "The crowd leaves hungry, tired or ready for more. Change the offer to match." },
    { h: "The morning after", p: "Out-of-town visitors have one more morning. Give them a reason to stop before they leave." }];
  function d(t) { return new Date(t); }
  function wd(t) { return WD[d(t).getUTCDay()]; }
  function md(t) { return MO[d(t).getUTCMonth()] + " " + d(t).getUTCDate(); }
  function span(a, b) { return a === b ? wd(a) + ", " + md(a) : md(a) + " – " + (d(a).getUTCMonth() === d(b).getUTCMonth() ? d(b).getUTCDate() : md(b)); }
  function today() { var n = new Date(); return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate()); }
  function show() {
    var v = f.date.value.split("-"), t = Date.UTC(+v[0], v[1] - 1, +v[2]), len = +f.days.value, end = t + (len - 1) * DAY, now = today(), left = Math.round((t - now) / DAY), sell = f.job.value === "sell";
    var name = f.name.value.trim() || (sell ? "Your event" : "Your brand"), short = wd(t).slice(0, 3) + ", " + MO[d(t).getUTCMonth()].slice(0, 3) + " " + d(t).getUTCDate();
    if (!f.date.value || !(left >= 1)) { note.textContent = "Pick a date that's still ahead."; return; }
    var when = sell ? [["When tickets go on sale"], [t - 10 * DAY, t - 4 * DAY], [t - 3 * DAY, t - DAY], [t, end], [end, end, "evening"]]
      : [["As soon as you know the date"], [t - 3 * DAY, t - DAY], [t, end], [t, end, "after the show"], [end + DAY, end + DAY]];
    var say = sell ? [[name, short], ["Tickets on sale", Math.min(10, left) + (Math.min(10, left) === 1 ? " day to go" : " days to go")], [name, "This " + wd(t)], ["Tickets at the gate", "Today"], [name, "See you next time"]]
      : [[name, "Your offer here"], [name, "In town for the weekend?"], [name, "Turn right here"], [name, "Open late"], [name, "Still in town?"]];
    if (!sell && [0, 5, 6].indexOf(d(t).getUTCDay()) < 0) say[1][1] = "In town this week?";
    rows.forEach(function (r, i) {
      var s = (sell ? SELL : CROWD)[i], w = when[i], tm = r.querySelector("time"), past = w.length > 1 && w[1] < now, soon = w.length > 1 && !past && w[0] < now;
      r.querySelector("h3").textContent = s.h; r.querySelector("p").textContent = s.p;
      r.querySelector("small").textContent = say[i][0]; r.querySelector("b").textContent = say[i][1];
      tm.textContent = w.length < 2 ? w[0] : past ? "Already past" : (soon ? "Now to " + md(w[1]) : span(w[0], w[1])) + (w[2] ? ", " + w[2] : "");
    });
    if (left < 14) note.innerHTML = "That's " + (left === 1 ? "tomorrow" : left + " days away") + ". Send it today and we'll check what's available. Our <a href=\"last-minute-billboard-advertising.html\">last-minute guide</a> covers what helps.";
    else note.innerHTML = first;
    book.setAttribute("data-book", (sell ? "Event plan: " : "Event crowd plan: ") + (f.name.value.trim() ? f.name.value.trim() + ", " : "") + md(t) + ", " + d(t).getUTCFullYear());
    book.setAttribute("data-dates", span(t, end) + ", " + d(end).getUTCFullYear());
  }
  var s = today() + 42 * DAY; while (d(s).getUTCDay() !== 6) s += DAY;
  f.date.min = d(today() + DAY).toISOString().slice(0, 10); f.date.value = d(s).toISOString().slice(0, 10);
  f.addEventListener("input", show); f.addEventListener("change", show); f.addEventListener("submit", function (e) { e.preventDefault(); });
  box.classList.add("js"); show();
})();
