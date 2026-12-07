/* AOTC estimated impressions: one formula for the homepage example (assets/dash.js) and the Golden Ticket (route.html).
   Impressions are looks, not people: someone who sees the truck twice counts twice. A moving LED truck is seen by people
   on the sidewalk, in groups, in cars and buses, on the train, in restaurants and in the apartments and offices above
   the street, so in a busy downtown it collects far more looks than a fixed billboard on one block.
   For every second the truck is out:
     the views per second where it is (the area rate below)
     x the crowd of any event on the AOTC event calendar it is near at that moment (see "events" below)
   plus the weekly audience of each billboard it passes, for the minutes beside it (weekly / 10,080 minutes x minutes),
   all times the client's share of voice. Planning estimates, not counts.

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
  window.AOTCReach = { rate: rate, market: market, area: area, kindOf: kindOf, eventsFor: eventsFor, boost: boost, EVENT: EVENT, TOWN: TOWN };
})();
