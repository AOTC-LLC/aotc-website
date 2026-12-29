/* AOTC estimated impressions: one formula for the homepage example (assets/dash.js) and the Golden Ticket (route.html).
   Impressions are looks, not people: someone who sees the truck twice counts twice. A moving LED truck is seen by people
   on the sidewalk, in groups, in cars and buses, on the train, in restaurants and in the apartments and offices above
   the street, so in a busy downtown it collects far more looks than a fixed billboard on one block.
   For every second the truck is out:
     the views per second where it is (the area rate below)
     x the crowd of any event on the AOTC event calendar it is near at that moment (see "events" below)
   plus the weekly audience of each billboard it passes, for the minutes beside it (weekly / 10,080 minutes x minutes),
   all times the client's share of voice. Planning estimates, not counts.
   The Golden Ticket also weighs the local hour and the truck's speed, and keeps each place's own total: see run() below.

   The area rate: every AOTC market has its busiest core (or cores). Inside a core the truck is credited with the core's
   rate; it eases down to the city rate over one more core-width, holds the city rate to the city's edge, 3 a second in
   the suburbs around it, and 2 a second anywhere else (small towns and rural roads, e.g. Michigan City, IN).
   Each row: market, latitude, longitude, core rate (views/sec), core radius (km), city rate, city radius (km), metro radius (km). */
(function () {
  "use strict";
  var TOWN = 2, SUBURB = 3;
  var A = [
    ["chicago", 41.8819, -87.6278, 10, 2.6, 5, 14, 50], ["chicago", 41.9484, -87.6553, 7, 0.9, 5, 0, 0], ["chicago", 41.9088, -87.6776, 6.5, 0.9, 5, 0, 0],
    ["new-york", 40.7549, -73.9840, 15, 3.5, 8, 16, 55], ["new-york", 40.7075, -74.0110, 13, 2, 8, 0, 0], ["new-york", 40.6930, -73.9870, 9, 1.5, 8, 0, 0],
    ["los-angeles", 34.0480, -118.2510, 8, 2, 4, 25, 70], ["los-angeles", 34.1016, -118.3267, 9, 1.5, 4, 0, 0], ["los-angeles", 34.0158, -118.4960, 8, 1.5, 4, 0, 0],
    ["san-francisco", 37.7880, -122.4075, 12, 2, 6, 7, 50], ["boston", 42.3555, -71.0605, 11, 1.8, 5, 8, 40], ["washington-dc", 38.9000, -77.0300, 10, 2.5, 5, 9, 45],
    ["philadelphia", 39.9515, -75.1650, 10, 2, 5, 12, 45], ["seattle", 47.6080, -122.3360, 10, 1.8, 5, 10, 45],
    ["miami", 25.7700, -80.1920, 9, 2, 4, 15, 60], ["miami", 25.7826, -80.1340, 10, 2, 4, 0, 0],
    ["las-vegas", 36.1147, -115.1728, 12, 3, 4, 15, 40], ["las-vegas", 36.1699, -115.1398, 9, 1, 4, 0, 0],
    ["new-orleans", 29.9584, -90.0644, 10, 1.5, 4, 10, 35], ["nashville", 36.1612, -86.7775, 10, 1.5, 3.5, 12, 40], ["austin", 30.2672, -97.7431, 9, 1.8, 4, 12, 40],
    ["atlanta", 33.7720, -84.3870, 8, 3, 4, 12, 55], ["houston", 29.7580, -95.3650, 7, 2, 3.5, 25, 65],
    ["dallas-fort-worth", 32.7810, -96.7990, 7, 2, 3.5, 20, 65], ["dallas-fort-worth", 32.7550, -97.3320, 6, 1.5, 3.5, 12, 0],
    ["phoenix", 33.4484, -112.0740, 6, 2, 3, 25, 60], ["phoenix", 33.4940, -111.9260, 6, 1.2, 3, 0, 0], ["denver", 39.7470, -104.9920, 9, 2, 4, 12, 45],
    ["orlando", 28.5410, -81.3790, 6, 1.5, 3, 15, 45], ["orlando", 28.4400, -81.4700, 8, 3, 3, 0, 0], ["san-diego", 32.7130, -117.1600, 9, 1.8, 4, 15, 45],
    ["detroit", 42.3315, -83.0466, 7, 1.8, 3.5, 14, 45], ["minneapolis", 44.9778, -93.2700, 8, 1.8, 4, 10, 40], ["minneapolis", 44.9490, -93.0930, 6, 1.2, 4, 8, 0],
    ["milwaukee", 43.0400, -87.9080, 7, 1.6, 3.5, 10, 35], ["indianapolis", 39.7680, -86.1580, 7, 1.8, 3.5, 14, 40], ["st-louis", 38.6270, -90.1950, 7, 1.8, 3.5, 10, 40],
    ["columbus", 39.9700, -83.0010, 7, 2, 3.5, 14, 40], ["cleveland", 41.4995, -81.6900, 7, 1.6, 3.5, 10, 40], ["kansas-city", 39.0997, -94.5786, 6.5, 2, 3.5, 15, 45],
    ["tampa", 27.9530, -82.4500, 6.5, 2, 3.5, 12, 45], ["tampa", 27.7710, -82.6380, 6, 1.2, 3.5, 8, 0], ["charlotte", 35.2271, -80.8431, 7, 1.6, 3.5, 14, 40],
    ["san-antonio", 29.4241, -98.4936, 8, 1.6, 3.5, 18, 40], ["portland", 45.5190, -122.6780, 8, 1.6, 4, 10, 35], ["sacramento", 38.5780, -121.4940, 6, 1.5, 3, 12, 35],
    ["salt-lake-city", 40.7608, -111.8910, 6, 1.5, 3, 10, 40], ["pittsburgh", 40.4406, -79.9959, 8, 1.4, 4, 8, 35], ["baltimore", 39.2860, -76.6120, 8, 1.6, 4, 10, 35],
    ["cincinnati", 39.1031, -84.5120, 7, 1.5, 3.5, 10, 35], ["raleigh", 35.7796, -78.6382, 6, 1.4, 3, 12, 35], ["raleigh", 35.9940, -78.8986, 5, 1.2, 3, 6, 0],
    ["louisville", 38.2527, -85.7585, 6.5, 1.6, 3.5, 12, 35], ["memphis", 35.1400, -90.0510, 6.5, 1.5, 3, 15, 35],
    ["south-bend", 41.6764, -86.2520, 4, 1.2, 2.5, 6, 15], ["south-bend", 41.7030, -86.2390, 4, 1.2, 2.5, 0, 0], ["grand-rapids", 42.9634, -85.6681, 5, 1.4, 3, 8, 25],
    ["madison", 43.0747, -89.3842, 6, 1.5, 3, 8, 20], ["rockford", 42.2711, -89.0940, 3.5, 1, 2.5, 7, 15], ["fort-wayne", 41.0793, -85.1394, 4, 1.2, 2.5, 9, 20],
    ["champaign", 40.1100, -88.2290, 5, 1.4, 2.5, 6, 15], ["des-moines", 41.5868, -93.6250, 5, 1.4, 3, 9, 25],
    // smaller places in the Chicagoland markets: mostly here so a route finds its market (and its event calendar)
    ["northwest-indiana", 41.5834, -87.5000, 3, 1.5, 3, 6, 0], ["northwest-indiana", 41.6020, -87.3370, 2.5, 1.5, 2.5, 6, 0], ["northwest-indiana", 41.4731, -87.0611, 3, 1, 2.5, 5, 0],
    ["northwest-indiana", 41.7075, -86.8950, 2, 2, 2, 6, 0], ["northwest-indiana", 41.4828, -87.3327, 2.5, 1.5, 2.5, 5, 0],
    ["michigan", 42.2917, -85.5872, 4, 1.2, 2.5, 6, 15], ["michigan", 42.1092, -86.4800, 2.5, 1.2, 2, 6, 0]
  ];
  /* events: nothing to enter. Every event on the AOTC event calendar carries its place and its time (assets/events/geo/
     <market>.json, made by build-site.ps1 from src\data\venues.json). While the truck is near one during it, its crowd
     multiplies the views: a parade, festival or race x3 within 1 km (easing off to nothing at 2 km); a game, concert or
     show x2 within 600 m (nothing at 1.2 km); an event that runs more than 4 days (a holiday market, a state fair) x1.5
     within 600 m. The window: a timed event from 2 hours before it starts to 4 hours after; an all-day one from 9 am on
     its first day to 11 pm on its last. Election days and other citywide dates have no single place, so they don't count. */
  var EVENT = { street: 3, venue: 2, long: 1.5 };
  var EV_R = { street: [1, 2], venue: [0.6, 1.2], long: [0.6, 1.2] };
  function km(la1, lo1, la2, lo2) { var dy = (la1 - la2) * 111.32, dx = (lo1 - lo2) * 111.32 * Math.cos((la1 + la2) * Math.PI / 360); return Math.sqrt(dx * dx + dy * dy); }
  var memo = {}, memoN = 0;
  function rate(la, lo) {
    var key = Math.round(la * 400) + "," + Math.round(lo * 400); if (memo[key] != null) return memo[key];   // about 250 m cells
    var best = TOWN;
    for (var i = 0; i < A.length; i++) {
      var a = A[i], d = km(la, lo, a[1], a[2]), v;
      if (d > Math.max(a[4] * 2, a[6], a[7])) continue;
      if (d <= a[4]) v = a[3];
      else if (d <= a[4] * 2) v = a[3] + (a[5] - a[3]) * (d - a[4]) / a[4];
      else if (d <= a[6]) v = a[5];
      else v = SUBURB;
      if (v > best) best = v;
    }
    if (++memoN > 20000) { memo = {}; memoN = 0; }
    return (memo[key] = best);
  }
  function market(la, lo) {   // the AOTC market a point is in (its nearest anchor, within its metro or 60 km)
    var best = null, bd = Infinity;
    for (var i = 0; i < A.length; i++) { var a = A[i], d = km(la, lo, a[1], a[2]); if (d < bd && d <= Math.max(a[7], 60)) { bd = d; best = a[0]; } }
    return best;
  }
  function area(r) { return r >= 9 ? "busy downtown" : r >= 5 ? "city streets" : r >= 3 ? "city edge and suburbs" : "small town or open road"; }
  // the kind of crowd a calendar event brings, from its group on the calendar (assets/events.js) and how many days it runs
  function kindOf(group, name, days) {
    if (!group || group === "political") return null;
    if (days > 4) return "long";
    if (group === "races" || group === "parades" || (group === "music" && /fest|parade|fair|market|celebration/i.test(name || ""))) return "street";
    return "venue";
  }
  /* the events that can touch a route: a geo file row is [id, name, venue, group, lat, lng, from, to, days]; kept if its time
     overlaps the route's and its place is within 2 km of the route's box */
  function eventsFor(rows, t0, t1, la0, la1, lo0, lo1) {
    var out = [], seen = {};
    (rows || []).forEach(function (x) {
      var k = kindOf(x[3], x[1], x[8]); if (!k || seen[x[0]] || x[7] < t0 || x[6] > t1) return;
      if (x[4] < la0 - .02 || x[4] > la1 + .02 || x[5] < lo0 - .026 || x[5] > lo1 + .026) return;
      seen[x[0]] = 1; out.push({ id: x[0], name: x[1], venue: x[2], kind: k, f: EVENT[k], r: EV_R[k], la: x[4], lo: x[5], from: x[6], to: x[7] });
    });
    return out;
  }
  // the biggest crowd boost at a point and a moment (null when no event is near): { f: multiplier, ev: the event }
  function boost(evs, la, lo, t) {
    var best = null;
    for (var i = 0; i < evs.length; i++) {
      var e = evs[i]; if (t < e.from || t > e.to) continue;
      var d = km(la, lo, e.la, e.lo); if (d >= e.r[1]) continue;
      var f = d <= e.r[0] ? e.f : 1 + (e.f - 1) * (e.r[1] - d) / (e.r[1] - e.r[0]);
      if (!best || f > best.f) best = { f: f, ev: e };
    }
    return best;
  }
  /* ───── one route, place by place (the Golden Ticket) ─────
     The area rate above is an average for a truck moving at city speed in the daytime. A real route is not average, so
     run() weighs every second by what was going on at that moment, and adds it to the place it happened in:
       time     how busy the streets are at that local hour, on a weekday or a weekend (average 1 from 10 am to 8 pm)
       speed    full credit up to 30 mph; less above it, half at 60: on an expressway only the cars beside the truck see it
       parked   full credit for the first 10 minutes on one spot, then 85%: some of the same people are still there
       event    the crowd of a calendar event nearby (see "events"); a crowd is there whatever the hour
     The screens' share of voice is applied by the page. Planning estimates, not counts: every total comes with a range. */
  var CORE_WD = [.3, .22, .15, .1, .12, .22, .45, .8, 1.02, .92, .88, .98, 1.12, 1.05, .93, .97, 1.06, 1.14, 1.05, .92, .8, .68, .54, .41];
  var CORE_WE = [.55, .48, .3, .14, .1, .12, .2, .32, .46, .62, .78, .92, 1.03, 1.08, 1.08, 1.06, 1.03, 1.01, 1.01, 1, .94, .87, .78, .67];
  var CITY_WD = [.12, .08, .06, .06, .1, .28, .62, .98, .95, .78, .8, .9, 1, .98, 1.02, 1.12, 1.2, 1.2, 1, .78, .62, .48, .34, .22];
  var CITY_WE = [.22, .15, .1, .07, .07, .12, .25, .42, .62, .82, .97, 1.08, 1.12, 1.11, 1.07, 1.04, 1, .96, .88, .77, .64, .51, .4, .3];
  // cities whose core stays busy after dark: the least the hour can count for between 7 pm and 2 am
  var NIGHT = { "las-vegas": .85, "new-orleans": .75, "nashville": .72, "miami": .7, "new-york": .7, "austin": .62, "chicago": .55 };
  var ZONES = { phoenix: "America/Phoenix", indianapolis: "America/Indiana/Indianapolis", louisville: "America/New_York", "grand-rapids": "America/New_York", "south-bend": "America/New_York", michigan: "America/New_York", "fort-wayne": "America/New_York" };
  function zone(la, lo) { var m = market(la, lo); return ZONES[m] || (lo < -114.1 ? "America/Los_Angeles" : lo < -101.5 ? "America/Denver" : lo < -85.4 ? "America/Chicago" : "America/New_York"); }
  // the local clock where the truck is: hour with its fraction, weekday (0 = Sunday), and the start of the hour
  function clockFor(tz) {
    var memo = {}, f; try { f = new Intl.DateTimeFormat("en-US", { timeZone: tz, hourCycle: "h23", hour: "numeric", weekday: "short" }); } catch (e) { f = null; }
    return function (t) {
      var k = Math.floor(t / 9e5), m = memo[k];   // every zone here starts its hours on a quarter hour
      if (!m) { var h, d; if (f) { f.formatToParts(k * 9e5).forEach(function (p) { if (p.type === "hour") h = +p.value % 24; if (p.type === "weekday") d = "SunMonTueWedThuFriSat".indexOf(p.value) / 3; }); } else { var x = new Date(k * 9e5); h = x.getHours(); d = x.getDay(); } m = memo[k] = [h, d]; }
      return { h: m[0], d: m[1], f: (t % 36e5) / 36e5, h0: t - t % 36e5 };
    };
  }
  function hourly(core, weekend, h, f) { var c = core ? (weekend ? CORE_WE : CORE_WD) : (weekend ? CITY_WE : CITY_WD); return c[h] + (c[(h + 1) % 24] - c[h]) * f; }
  function hourF(r, c, mk) {
    var we = c.d === 0 || c.d === 6, core = r >= 7, mix = Math.max(0, Math.min(1, (r - 4) / 3));   // between the city rate and a core's
    var a = hourly(true, we, c.h, c.f), b = hourly(false, we, c.h, c.f), v = b + (a - b) * mix;
    if (c.d === 5 && c.h >= 18) v = Math.max(v, hourly(core, true, c.h, c.f));   // Friday night runs like Saturday's
    if (core && NIGHT[mk] && (c.h >= 19 || c.h < 2)) v = Math.max(v, NIGHT[mk]);
    return v;
  }
  function speedF(mph) { return mph <= 30 ? 1 : mph <= 45 ? 1 - (mph - 30) * .2 / 15 : mph <= 60 ? .8 - (mph - 45) * .3 / 15 : .5; }
  /* pts: cleaned fixes [ms, lat, lng]; o: { boards, pass (m), evs, tz }. Gaps over 5 minutes are breaks, not driving. */
  function run(pts, o) {
    o = o || {}; var out = { secs: 0, base: 0, looks: 0, corr: 0, still: 0, fast: 0, night: 0, evLooks: 0, hf: 0, sf: 0, hit: {}, near: {}, places: [], hours: [], low: 0, high: 0 }, n = pts.length;
    if (n < 2) return out;
    var mk = market(pts[0][1], pts[0][2]), clk = clockFor(o.tz || zone(pts[0][1], pts[0][2])), pass = o.pass || 160, evs = o.evs || [], B = o.boards || [], i, c;
    var la0 = Infinity, la1 = -Infinity, lo0 = Infinity, lo1 = -Infinity, total = 0;
    for (i = 0; i < n; i++) { la0 = Math.min(la0, pts[i][1]); la1 = Math.max(la1, pts[i][1]); lo0 = Math.min(lo0, pts[i][2]); lo1 = Math.max(lo1, pts[i][2]); if (i) total += km(pts[i - 1][1], pts[i - 1][2], pts[i][1], pts[i][2]); }
    // boards near the route, in cells the size of the passing distance, so each fix only looks at its neighbours
    var cl = pass / 111320, cg = cl / Math.cos(la0 * Math.PI / 180), grid = {};
    B.forEach(function (b, k) { if (b[0] > la0 - .003 && b[0] < la1 + .003 && b[1] > lo0 - .004 && b[1] < lo1 + .004) { var g = Math.floor(b[0] / cl) + "," + Math.floor(b[1] / cg); (grid[g] = grid[g] || []).push(k); } });
    var RAD = Math.max(.4, Math.min(1.6, total / 14)), cur = null, spot = pts[0], spotS = 0, hrs = {};
    function placeAt(p) {   // the place this fix is in: the one the truck is in now, one it has been in before, or a new one
      if (cur && km(cur.la, cur.lo, p[1], p[2]) <= RAD) return cur;
      var best = null, bd = RAD * .8; out.places.forEach(function (x) { var d = km(x.la, x.lo, p[1], p[2]); if (d < bd) { bd = d; best = x; } });
      if (best) { if (best !== cur) best.visits++; return best; }
      var x = { la: p[1], lo: p[2], sa: 0, so: 0, w: 0, secs: 0, looks: 0, corr: 0, still: 0, base: 0, visits: 1, from: p[0], to: p[0], boards: {}, ev: null, evs: 0, stop: 0 };
      out.places.push(x); return x;
    }
    for (i = 1; i < n; i++) {
      var p = pts[i], q = pts[i - 1], dt = (p[0] - q[0]) / 1000; if (dt <= 0 || dt > 300) { spot = p; spotS = 0; continue; }
      var m = km(q[1], q[2], p[1], p[2]) * 1000, mph = m / dt * 2.23694, ck = clk(p[0]), r = rate(p[1], p[2]);
      if (km(spot[1], spot[2], p[1], p[2]) < .03) spotS += dt; else { spot = p; spotS = 0; }
      var parked = spotS >= 60, bo = evs.length ? boost(evs, p[1], p[2], p[0]) : null, hf = hourF(r, ck, mk);
      if (bo) hf += (Math.max(hf, 1) - hf) * Math.min(1, bo.f - 1);
      var sf = parked ? (spotS > 600 ? .85 : 1) : speedF(mph), look = r * hf * sf * (bo ? bo.f : 1) * dt;
      var pl = cur = placeAt(p), gx = Math.floor(p[1] / cl), gy = Math.floor(p[2] / cg);
      out.secs += dt; out.base += r * dt; out.looks += look; out.hf += hf * dt; out.sf += sf * dt;
      if (parked) { out.still += dt; pl.still += dt; pl.stop = Math.max(pl.stop, spotS); }
      if (mph > 45) out.fast += dt; if (ck.h >= 21 || ck.h < 6) out.night += dt;
      pl.secs += dt; pl.base += r * dt; pl.looks += look; pl.to = p[0]; pl.sa += p[1] * dt; pl.so += p[2] * dt; pl.w += dt;
      var H = hrs[ck.h0] || (hrs[ck.h0] = { t: ck.h0, h: ck.h, secs: 0, looks: 0 }); H.secs += dt; H.looks += look;
      if (bo) { var nr = out.near[bo.ev.id] || (out.near[bo.ev.id] = { ev: bo.ev, secs: 0, from: p[0], looks: 0 }); nr.secs += dt; nr.looks += look; out.evLooks += look; if (nr.secs > pl.evs) { pl.evs = nr.secs; pl.ev = bo.ev; } }
      for (var a = -1; a <= 1; a++) for (var d = -1; d <= 1; d++) { var g = grid[(gx + a) + "," + (gy + d)]; if (g) for (c = 0; c < g.length; c++) {
        var b = B[g[c]], dy = (b[0] - p[1]) * 111320, dx = (b[1] - p[2]) * 111320 * Math.cos(p[1] * Math.PI / 180);
        if (dx * dx + dy * dy <= pass * pass) { var cr = b[2] / 10080 * dt / 60 * Math.min(1, hf); out.corr += cr; pl.corr += cr; H.looks += cr; out.hit[g[c]] = 1; pl.boards[g[c]] = 1; }
      } }
    }
    out.places.forEach(function (x) { if (x.w) { x.cla = x.sa / x.w; x.clo = x.so / x.w; } else { x.cla = x.la; x.clo = x.lo; } x.total = x.looks + x.corr; x.rate = x.secs ? x.total / x.secs : 0; x.faces = Object.keys(x.boards).length; x.area = area(x.secs ? x.base / x.secs : 0); });
    out.places = out.places.filter(function (x) { return x.secs >= 30; }).sort(function (a, b) { return b.total - a.total; });
    out.hours = Object.keys(hrs).map(function (k) { return hrs[k]; }).sort(function (a, b) { return a.t - b.t; });
    out.total = out.looks + out.corr;
    // the range: 20% either way in daytime streets, wider the more of it rests on an event's crowd or on late hours
    var u = out.total ? .2 + .1 * out.evLooks / out.total + .08 * out.night / out.secs : 0; out.low = out.total * (1 - u); out.high = out.total * (1 + u); out.spread = u;
    if (out.secs) { out.hf /= out.secs; out.sf /= out.secs; } out.tz = o.tz || zone(pts[0][1], pts[0][2]); out.market = mk;
    return out;
  }
  window.AOTCReach = { rate: rate, market: market, area: area, kindOf: kindOf, eventsFor: eventsFor, boost: boost, EVENT: EVENT, TOWN: TOWN, run: run, hourF: hourF, speedF: speedF, zone: zone };
})();
