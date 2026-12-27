/* Woodward Avenue, mile by mile (Detroit page): a map of M-1 with the traffic count under it. The reader picks a part of the day;
   the stretches worth driving light up, a truck drives between them, and each stop says who is there and what to show them.
   All words come from the page's own table and list (.ww-all). Here: only the drawing. Roads and vehicle counts are MDOT's 2025
   traffic layer, the river is the USGS hydrography set, lakes are the State of Michigan's; all turned so Woodward runs left to right. */
(function () {
  "use strict";
  var root = document.querySelector("[data-ww]"), all = document.querySelector(".ww-all"); if (!root || !all) return;
  var WATER = "M40 273l6 2 5-1 2-3 0-5 1 5-4 3-4 1-6-2zM-60 -60l61 0-16 0 15 0 10 12 11 10 2 5 22 27 8 16 3 0-4 1 23 50 6 19-1 2 4 32-1 14-6 29-8 46 0 3 4 1-4 0-1 30 2 24 4 16 2 16 2 1-1 6 1 6-3 10 8 1 1 2 0 1-10 0-4 24 8 3-6 3-1 3-4 0-6 5 2-1 1 2 0-1 10 0 0-2 0 4-112 0 44 0-7 0-3-3 1-2-1-2-2 0 2-1-2-3 0-5-1-1 1-3 1 0 0-4 6-11 3-1 0-4 5-9 2-14-1-2 3-13-2-1 2-2-1-2 7-10 6-12 2-1 12-24 6-17 18-76 3-23-1-9 1-8-2-11 2 0-1 0-1-8-3-3 1-3-1-3-3-5-1 2-2-2 2-2-1-2-4 2 3-3-4 2-1-1 4-4-1-4-6 4 5-5-1-3-2-2 0-2-2-4-9 4 7-6-5-15-1 1-1-2-1-1-8 5-3 0 10-6 0-2-9-11-3-5-2 1-2-3-2-3-1 0-1-3 2 1-3-4 1 2-2-1-12-14-2-3 2 1-3-6-13 12-3 0 13-11 1-3-3-3-2 0-4-5-3-1-2-2 0-3-8-11-1-1-4 2 3-3-2-1 1 1-1 1-2-1 1-1 1 0-31 0zM46 254l-15 27-1 10-2 2-4 19 1 5 0 4-10 24 9 15 9 0 24-15-1-2-3-1-3-5 3-9-6-14 0-6 5-16 1-12 4-4 0-5-8-21-3 4zM52 330l-1 5 4 5 2 1 1-1-3-3-1-10-2 3zM47 352l-13 8 10-6 2-1 2 3 6-8-7 4zM45 34l0-1 0 1zM-17 -48l1 0-1 0zM-13 -44l-1-1 1 1zM-18 -49l1 0-1 0z", LAKES = "M929 16l4 0 3 7 3 2 3 1 4-5 10 2 1 8-3 10-7 0-10-11-2 0 1-5 4 1-5-1-3-4 1-3-4-2zM1065 59l5-4 6 2 3-2-2-9 3-3 1-7 1 13-3 2 1 4 5-2 2-8 8-3 6 1 5 5 3 0-3 4-2-4-6 0-7 11-7 0 4 5-2 4-15-6-7 6 1-9zM1018 131l3 1 3 6-2 9-3 2-4-3 3-15zM1091 -23l6-1 3-2 1 8 5 3 6 11-10 10 7 8-1 6-12 10-1 4-5 1-4-3-9-19 4-5 10-5 9-8 0-4-9 3-5-5 5-12zM1077 83l7 0 6-6 5-1 2 8-10 6-3-2 0-4-2 2-1-3-4 0zM1177 293l5-5 6 1 2 2-1 7-4-2-2 3-6-6zM1125 123l6-4 1-5 4-4 0 11 4-1 2 1-5 9-8-1-2 11 1 1 7 1 6 9-6-7-5 1-4-2-2-16 1-4zM1056 83l2 3-5 2 0 3-1-1 2 3-9-2-1-2 5 1 7-7zM972 41l5 1 1 7-5 4-1-12zM990 -26l3-2 3 3 5-2 6-11 3-1 4 3 2-1-1 2 1 1 0 5-3 1 8 1 7 7-6 1-6 8 2 14-2 3 0-3-4 1-8-3-1-7 2 0 0-2-3 0-1-10-11-5 0-3zM1052 46l3-3 3 0 1 5-5 7-5 1 3-10zM1195 63l0 8-5 6-12 2-14 9-4 0 2-11-3-4 1-9-9-7 0-9 1 2 3-1-5-5 5 3 0-1-6-4 1-2 9 7 8-10 5 1 5 7 4 2-7 1-1 7 5 0 3-5 3 0 1 7 6 1 4 5zM1026 67l6-2 3 1 1-2 2 4 2-2-4-2 2-3 3 4 5-3-3 9 1 2-18 15-5-6 5-15zM927 80l9-6 2 1 10-2 3 1 0 4-4-1 3 3-6 6-4-1-5-5-8 3 0-3zM1102 91l8-6 10 2 2 2-7 14-12-7-1-5zM1161 96l1-1 4 3 1 6-4 2 1 2-6-3-4 3 0-4 11-2 0-4-4-1 0-1zM818 91l4 6-2 2 4 1-2 3 5 1-5 1-1 3 0 3 3-2 1 2-5 0 1-9-4-6 1-5zM1108 230l5 2-3 11-3-4 1-9zM1053 92l-7 1-5 8-9 1 4 2-2 5-2-4-11-2-5-5 0-7 2 0 2-5 4 9 7-5 6 0 4-2 1-5 2 1 4-5-3-1 0-3 3 2 0 2 9-7 2 1 0-1 1 2 2-5-6 14-7 7-5-1 1 3 8 0zM1176 31l-12 1-6-2-7-5-3-7-4-1 0-4 3-3 6-1 0 5 3-5-13-13-3 1 3-2-4-6-2-11 1-4 8-5 5 1 9-16 8-5 6-12 1-3-3-1-1 3-3-1 4-3-1-4-12-1 2-5 8 1 1-2 12-3-2 8 6 6 2 8-6 19 7 3 12 9 1-2 5 2-5 8-7-5 6 6 4-2-3 3 1 3 8-2 3-4 8-2 1-3 0 3 14-1-4 1 3 1-2 1-3-2 1 3-2-3-2 1 2 3-2-2-1 1 1 2-3-1 1 2-3-3-12 4 4 5-3 4-6-2 2 3-5-4-2-5-5-4-8 12-2 0-1-2-5 4 1 1-1 5 3 4 0 16 7 0 10-8 1 3 6 3-1 2-5 0-3 4-6 1-4 4 1 3-8-1-1-1-4 1zM902 167l2-1 5 6 5-3-7 6-3-1-2-7zM1053 92l-1-2 1 1 0-3 5-2-2-4 5-1 2 3 0-4 5-6-1 4 2 1 1 3-6 6 3 7-4 3 1 2-11-8zM961 204l2 0 6 13-3-4-2 2-4-3 2-1-1-7zM1195 63l5 1-2-5-2-1 2 0-2-1-3 3-2-2 0-5-3-3-3 1 1-7-6-4-3-7 8 5 1 3 4 0 3-3 3 3 1 5 4 3 7-4 2 6 6 0 2-4 8 6-8-4-1 3 7 2-4 2-4-3-6 0 1 2 8 4 8-5-2 4 4 1-4 0 1 2-2-2 2 3-5 3-3-1-4 4-16-1-3-4zM1111 61l3-5 5 0 9 4 0 6-5 6-6-2-3-5-6 2 0-2 3 1 2-2-2-3z", THIN = "M108 192l11 19M132 -14l-1 26-11 17-3 67M91 115l38 6M207 94l-3 1-5 6-1 8M79 171l1 0-1 3-4 0-9-4M202 84l-4 10-13 1M126 24l133 7 237 132M228 89l-3 44M222 177l-4 34M129 110l-6 24-3 3M92 87l-22-2M199 -14l-90 154M208 155l-7-2-4-5M193 98l7 0 2-3 0-4M374 2l-175 103M135 143l-16 9M177 199l21 6 3 3M82 224l18 2 7 5 5-1 2-3 7 0M177 302l26 1M202 209l1-3 3-1 10 4M82 284l6 31M134 105l7-9 5-2M199 163l-3-8-8-3M202 209l-2-11-3-1-7 2M82 182l-1 6 1 2 11 1M199 194l-3 5 0 3 2 2 8 1M141 246l-4 68M148 137l-4 26 2 8M138 95l-7 13M92 93l-1 51M182 139l-5 34M93 181l-1 67M123 217l-2 4-1 26-3 22M129 113l-4 19M335 272l75 42M261 230l2 11-2 23M427 242l-41 72M445 253l13 7M547 -16l-186 331M499 93l-32 55M443 255l16 9M325 269l-3 46M480 105l37 21M332 208l37 3M496 -15l-139 249M257 265l174 11M237 244l46 4M432 276l76 44M476 201l75 43M425 25l-21 38M454 239l115 64M465 -3l-37 66M343 147l-7 3-1 9M619 299l30 16M653 151l58 33 14-1 1 2 1 9 40 22M534 268l3 1 4-1 3-7M695 76l-133 239M621 28l-24 44M750 156l38 21M569 203l196 109M470 298l127-226M694 75l-10 18M750 156l22-38M733 97l-96 174-18 28M542 262l-2 3 0 3 2 2 6 2M633 239l86 75M551 244l127 70M677 17l-53 97M470 298l-9 16M636 240l47-10 19-1 45 23M828 150l-20 37M807 236l114 63M904 240l-42 76M776 21l33 20 44 20 37 24 153 85M715 310l53-97M788 177l21-38M940 60l-7 13-8 8-1 7 4 11-1 5-43 79M844 170l-36 66M816 307l-5 0-9 7M870 182l-32-1M805 185l234 129M809 139l21 12 14 19M754 60l52 28 13 2 13 9M1047 -14l10 26 21 14 7 8 25 12 24 17M1173 182l9 18 12 41M1003 195l123 67 7 5 21 22 16 10M1174 311l-2-3-13-2M1069 304l15 10M1096 273l5 5 3 5 0 5-1 6M1063 127l63 34 0 1M1099 170l-34 59M1136 168l27 16 7-1 4-2 2-3M1163 179l-6 20M1020 256l6-8-1-13M1023 206l-10 17M1065 229l-48 88M1107 -14l8 10 12 10M1136 218l16 9 11 3 9 4 19-4M1178 174l16-5M1176 178l3-7-2-3-2-2-39 1M1081 172l0 11 4 7 51 28M1109 153l-10 17M1194 137l-5 9-15 10M1165 184l-1 18M1166 232l3 12 5 29-4 24 3 10 2 4 0 3M1104 292l5-3 4-1 10 3M968 180l-4 16 10 22 1 4-10 11-6 1-3 2-46 81M1154 167l-7 8-41 76M1130 -17l-3 23M1112 47l-9 17 1 5-3 7 2 8-9 8-9 3-14 25M1138 26l22 11 2-1 3-4 29 0M1116 271l-5 4-4 1-5 0-6-3M1003 195l44-77M1132 99l14-6M1011 264l14-9 5-4 2-7-1-8", MID = "M173 150l-56-11-17 2-10 4-7 7-1 22M225 133l-3 44M119 185l-3 3 0 2 7 3M93 191l11 1 11-1 13 4M120 178l-2 31M119 211l67 104M146 171l-2 37M82 193l0 91M154 91l-13 0-38-9M177 173l0 15-3 26-1 2-5 0M336 25l144 80M350 47l-5 10 1 7-7 13-4 65 1 9M328 225l-2 11 2 16-3 17M562 45l-108 194-22 37M343 224l-9-2-2-6-1-5M432 276l-23 40M539 88l114 63M548 272l23 6M527 264l7 4 2 2 0 4-1 6M662 316l88-160M539 274l1-3 0-3-7-3M569 303l21 11M560 50l190 106M619 32l-35 10-21 2M552 272l-8-6 2-9M619 299l-11 19M884 183l-19 35M768 213l20-36M865 218l-52 96M747 252l115 64M932 10l-78 142-10 11 0 7M808 236l-45 80M809 139l-179-98M876 21l37 23M1003 108l40 21 12 0 13-4M764 222l4 2 17 0 22 12M1194 103l-19 35-12 41M1157 199l2 8-7 20-4 6-12 8-27 41M1071 120l-30 55M1025 207l3-8 14-25M1196 108l-34-19-10-1-11 4-9 7-11 5-40 14-13 7M1025 235l3 11 4 5 5 2 14 1M1154 167l4-10 0-39-15-33M1083 -16l-5 19-11 24-9 9-17 10-17 17-18 38-35 62 0 9-3 8M1170 299l35 21M1127 6l11 8-4 49 9 22M1049 253l-11-7-7-10", FREE = "M508 54l-27 5-36 2-32 4-7 6-38 65-8 6-24 7-9 1-37-1-6 2-11 7-6 1-54-4-40-5M197 5l-1 36 5 20 2 11-9 68 6 32 0 28 3 19-3 45 7 19-4 20M128 195l49 4 30 6 11 4 47 4 7 3 9 10 7 2 24 2 16-5 61-1 19 9 36 22M97 -17l-1 33 1 20-2 33 1 5 4 6 5 5 7 2 18 2 3 3 2 4 0 5-7 13-9 36 1 28M334 54l-5-2-14-8-8-2M273 58l-32 19-34 18-10 2-43-6M336 151l-5 59-3 15M374 2l-5 18-14 24-10 7-6 3-5 0M444 255l18 10 7 1 7-2 12-8 7 0 32 8 60 19 17 9 11 14 24 13M804 314l8-2 7 2M959 320l11-20 17-16 36-29 7-4 7 0 44 14 48 29 46 20M694 76l-8 14-7 6-8 1-12-4-5-1-7 2-5 5M580 13l28 16 6 5 16 7M642 99l-6 12-17 12-21 38-8 11-10 17-16 35-19 32-10 24-15 24-1 10M839 -2l37 23M913 44l39 23 26 29 25 12M1031 236l-5-12-1-17M1109 282l-6 10-9 24";
  var LINE = [[0.0,93.4,167.9],[0.6,119.7,168.9],[6.48,374.1,189.1],[6.82,389.2,189.4],[10.83,562.9,202.4],[16.51,809.4,183.7],[16.83,823.1,184.5],[17.24,840.6,187.8],[17.41,848.1,188.1],[17.78,863.6,183.1],[17.94,870.2,182.1],[18.67,901.9,183.6],[20.21,968.7,179.0],[20.54,983.3,179.6],[21.06,1005.7,176.1],[21.88,1041.1,173.8],[21.91,1042.2,173.8],[21.91,1041.8,174.5],[24.08,1136.0,168.0]];   // [miles from Campus Martius, x, y]
  var CNT = [[0.0,0.4,9550],[0.4,0.63,11615],[0.63,2.46,20629],[2.46,2.97,20787],[2.97,4.77,16807],[4.77,5.52,20065],[5.52,6.64,26496],[6.64,8.66,22156],[9.11,9.96,26607],[9.96,10.74,39712],[11.55,11.74,50096],[11.74,12.31,50087],[12.31,14.1,55527],[14.1,15.92,62579],[15.92,17.62,46624],[17.62,18.25,64376],[18.25,21.27,44049],[21.27,21.91,31184],[21.91,22.66,24141],[22.66,23.22,22893],[23.22,24.08,19990]];   // [from mile, to mile, vehicles a day, both directions, 2025]; the two gaps are interchanges
  var FLAG = { campus: ["a", 8], circus: ["a", 50], arena: ["a", 92], midtown: ["b", 200], newcenter: ["b", 246], highland: ["a", 92], eightmile: ["b", 222], ferndale: ["a", 92], royaloak: ["b", 222], birmingham: ["a", 92], bloomfield: ["b", 212], pontiac: ["a", 92, 1] };
  var END = 24, TOP = 340, BASE = 414, calm = window.matchMedia && matchMedia("(prefers-reduced-motion:reduce)").matches;
  function $(s, r) { return (r || document).querySelector(s); }
  function $$(s, r) { return [].slice.call((r || document).querySelectorAll(s)); }
  function txt(n) { return n ? n.textContent.replace(/\s+/g, " ").trim() : ""; }
  function el(tag, cls, html) { var n = document.createElement(tag); if (cls) n.className = cls; if (html != null) n.innerHTML = html; return n; }
  function put(n, t) { if (n.textContent !== t) n.textContent = t; }

  /* the page's words */
  var parts = $$("tr[data-p]", all).map(function (r) {
    return { id: r.getAttribute("data-p"), name: txt($("th b", r)), hours: txt($("th small", r)), where: txt(r.cells[1]), why: txt(r.cells[3]), lit: r.getAttribute("data-lit").split(" ").map(function (x) { return x.split("-").map(Number); }), go: r.getAttribute("data-go").split(" ") };
  });
  var stops = $$(".ww-list>li", all).map(function (n, i) {
    var h = $("h4", n), o = { i: i, id: n.getAttribute("data-s"), m: +n.getAttribute("data-m"), name: txt(h.firstChild), sub: txt($("small", h)), note: $(".ww-k", n).innerHTML, say: {} };
    $$("ul li", n).forEach(function (l) { o.say[l.getAttribute("data-p")] = { who: txt($(".w", l)), ad: txt($("q", l)), tip: txt($(".t", l)) }; });
    return o;
  });
  function at(m) {
    for (var i = 1; i < LINE.length - 1 && LINE[i][0] < m; i++);
    var a = LINE[i - 1], b = LINE[i], t = Math.max(0, Math.min(1, (m - a[0]) / (b[0] - a[0]))); return [a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t];
  }
  function path(a, b) { return "M" + [at(a)].concat(LINE.filter(function (p) { return p[0] > a && p[0] < b; }).map(function (p) { return [p[1], p[2]]; }), [at(b)]).map(function (p) { return p[0].toFixed(1) + " " + p[1].toFixed(1); }).join("L"); }
  function count(m) { var r = CNT.filter(function (c) { return m >= c[0] && m <= c[1]; }); return r.length ? r[r.length - 1] : null; }
  function num(n) { return String(n).replace(/(\d)(?=(\d{3})+$)/g, "$1,"); }

  /* build */
  var bars = CNT.map(function (c) { var x = at(c[0])[0] + 1, w = at(c[1])[0] - 1 - x, h = c[2] / 65000 * (BASE - TOP); return '<rect class="ww-bar" x="' + x.toFixed(1) + '" y="' + (BASE - h).toFixed(1) + '" width="' + Math.max(2, w).toFixed(1) + '" height="' + h.toFixed(1) + '" rx="2"><title>' + num(c[2]) + " vehicles a day, mile " + c[0].toFixed(1) + " to mile " + c[1].toFixed(1) + "</title></rect>"; }).join("");
  var poles = stops.map(function (s) { var p = at(s.m), f = FLAG[s.id]; return '<path class="ww-pole" d="M' + p[0].toFixed(1) + " " + p[1].toFixed(1) + "V" + (f[0] === "a" ? f[1] + 34 : f[1]) + '"/>'; }).join("");
  var dots = stops.map(function (s) { var p = at(s.m); return '<circle class="ww-dot" cx="' + p[0].toFixed(1) + '" cy="' + p[1].toFixed(1) + '" r="5.5"/>'; }).join("");
  root.innerHTML = '<div class="ww-parts" role="group" aria-label="Pick a part of the day">' + parts.map(function (p) { return '<button type="button" aria-pressed="false"><b>' + p.name + "</b><small>" + p.hours + "</small></button>"; }).join("") + '</div>' +
    '<div class="ww-panel"><div class="ww-plan"><b></b><span></span></div>' +
    '<div class="ww-scroll"><div class="ww-in"><svg viewBox="0 0 1178 424" aria-hidden="true"><path class="ww-wt" d="' + WATER + '"/><path class="ww-wt" d="' + LAKES + '"/><path class="ww-r1" d="' + THIN + '"/><path class="ww-r2" d="' + MID + '"/><path class="ww-r3" d="' + FREE + '"/>' +
    '<text class="riv" transform="translate(43 262) rotate(-73)">Detroit River</text><text x="300" y="70">Dearborn side</text><text x="520" y="292">Warren side</text><text x="730" y="58">Southfield side</text><text x="790" y="284">Troy side</text><text class="hw" x="171" y="294">I-94</text><text class="hw" x="398" y="240">I-75</text><text class="hw" x="640" y="84">I-696</text>' +
    '<g transform="translate(1146 268)"><path d="M-11 -7L9 5M9 5l-3 -7M9 5l-8 1" stroke="#b7b2c2" stroke-width="1.6" fill="none"/><text class="hw" x="12" y="14">N</text></g>' +
    '<path class="ww-base" d="' + path(0, 24.08) + '"/><path class="ww-glow"/><path class="ww-lit"/>' + poles + dots + '<path class="ww-bg" d="M0 312H1178V424H0z"/><path class="ww-ax" d="M0 312H1178"/><path class="ww-ax" d="M0 ' + (BASE + .5) + 'H1178"/>' + bars + '<text class="pk"></text></svg></div></div>' +
    '<div class="ww-ctl"><button class="ww-play" type="button"><i aria-hidden="true"></i><span></span></button><input class="ww-rng" type="range" min="0" max="' + END + '" step="0.1" aria-label="Move the truck along Woodward Avenue, in miles from Campus Martius"></div>' +
    '<div class="ww-key"><span><i class="g"></i>Worth driving at this hour</span><span><i></i>The rest of Woodward</span><span>Bars: vehicles a day in 2025. The gaps are the 8 Mile and I-696 interchanges.</span></div></div>' +
    '<div class="ww-low"><div class="ww-card ww-slot"></div><div class="ww-card"><div class="ww-now"><div><small></small><h3></h3></div><div class="ww-big"><b></b><small>vehicles a day</small></div></div><div class="ww-cols"><div><h4>On the street</h4><p class="w"></p></div><div class="s"><h4>On the screen</h4><q></q><p class="t"></p></div><div class="k"><p></p></div></div><div class="ww-nx"><button type="button">&larr; South</button><button type="button">North &rarr;</button></div></div></div>' +
    '<div class="ww-ask"><div><b></b><span class="d">Send this route as it is and add your dates. We&rsquo;ll confirm the route and availability.</span></div><button class="pc-btn" type="button" data-book="">Ask for this route <span aria-hidden="true">&gt;</span></button><a href="mobile-billboard-cost.html#plan=detroit-mi">What Detroit days cost</a></div>' +
    '<p class="sr" aria-live="polite"></p>';
  root.hidden = false; all.open = false;
  var inn = $(".ww-in", root), scr = $(".ww-scroll", root), rng = $(".ww-rng", root), play = $(".ww-play", root), btn = $$(".ww-parts button", root), bar = $$(".ww-bar", root), dot = $$(".ww-dot", root), live = $(".sr", root), peak = $(".pk", root), nx = $$(".ww-nx button", root);
  var tk = $(".ww-tk"); $(".ww-slot", root).appendChild(tk);
  var truck = $(".ww-truck", tk), face = $(".ww-scr span", tk), own = $("input", tk); $("label", tk).hidden = own.hidden = false;
  var hues = el("div", "ww-hue", [["Red", "#ff1520", "#fff"], ["Blue", "#1b5fd1", "#fff"], ["Green", "#0a8a45", "#fff"], ["Yellow", "#ffd31a", "#17120a"], ["Black", "#050507", "#fff"]].map(function (c, i) { return '<button type="button" aria-label="' + c[0] + ' screen" aria-pressed="' + !i + '" data-c="' + c[1] + '" data-i="' + c[2] + '"><i style="background:' + c[1] + '"></i></button>'; }).join("")); hues.setAttribute("role", "group"); hues.setAttribute("aria-label", "Screen color"); tk.insertBefore(hues, $("figcaption", tk));
  $$("button", hues).forEach(function (b, i, l) { b.addEventListener("click", function () { l.forEach(function (o) { o.setAttribute("aria-pressed", o === b); }); [truck, mini].forEach(function (n) { n.style.setProperty("--s", b.getAttribute("data-c")); n.style.setProperty("--i", b.getAttribute("data-i")); }); show(false); }); });
  var mini = el("div", "ww-mini", '<div><img src="assets/road/truck-photo.webp" alt="" width="1200" height="537"><i></i></div>'), ln = el("div", "ww-ln"), val = el("div", "ww-val"); inn.appendChild(ln); inn.appendChild(val); inn.appendChild(mini);
  var flags = stops.map(function (s) {
    var f = FLAG[s.id], x = at(s.m)[0], b = el("button", "ww-flag"); b.type = "button"; b.textContent = s.name; b.style.top = f[1] + "px"; if (f[2]) b.style.right = (1178 - x - 1) + "px"; else b.style.left = (x - 1) + "px"; inn.appendChild(b);
    b.addEventListener("click", function () { stop(); drive(s, true); }); return b;
  });

  /* state */
  var part = null, pos = 0, cur = null, raf = 0, timer = 0, playing = false, ad = "", touched = false;
  function hue() { var b = $("[aria-pressed=true]", hues); return [b.getAttribute("data-c"), b.getAttribute("data-i")]; }
  function near(m) { return stops.reduce(function (a, b) { return Math.abs(b.m - m) < Math.abs(a.m - m) ? b : a; }); }
  function fit() { var s = 46, box = face.parentNode; face.style.fontSize = s + "px"; while (s > 13 && (face.scrollHeight > box.clientHeight * .92 || face.scrollWidth > face.clientWidth + 1)) { s -= 1.5; face.style.fontSize = s + "px"; } }
  function show(say) {
    var o = cur.say[part.id], c = count(cur.m), lit = !!o; o = o || cur.say.rest;
    put($(".ww-now small", root), cur.sub); put($(".ww-now h3", root), cur.name); put($(".ww-big b", root), num(c[2]));
    put($(".ww-cols h4", root), lit ? "On the street" : "Not at this hour"); put($(".ww-cols .w", root), o.who);
    var s = $(".ww-cols .s", root); s.hidden = !lit; if (lit) { put($("q", s), o.ad); put($(".t", s), o.tip); }
    $(".ww-cols .k p", root).innerHTML = cur.note;
    truck.classList.toggle("off", !lit && !ad); if (truck.style.getPropertyValue("--s")) truck.style.setProperty("--s", !lit && !ad ? "#2b2a32" : hue()[0]), truck.style.setProperty("--i", !lit && !ad ? "#a9a4b0" : hue()[1]); put(face, ad || (lit ? o.ad : "Keep driving")); fit();
    flags.forEach(function (f, i) { f.setAttribute("aria-current", i === cur.i); });
    nx[0].disabled = cur.i === 0; nx[1].disabled = cur.i === stops.length - 1;
    if (say) live.textContent = cur.name + ", " + part.name + ". " + o.who + (lit ? " On the screen: " + o.ad + ". " + o.tip : "");
  }
  function place(m, keep) {
    var p = at(m), c = count(m), n = near(m); pos = m;
    mini.style.left = ln.style.left = val.style.left = p[0] + "px"; mini.style.top = (p[1] - 34) + "px";
    ln.style.top = p[1] + "px"; ln.style.height = (BASE - p[1]) + "px"; val.style.top = "299px"; put(val, c ? num(c[2]) : "Interchange"); if (peak.top) peak.style.display = m > peak.top[0] - 1.2 && m < peak.top[1] + 1.2 ? "none" : "";
    if (!keep) rng.value = m; rng.setAttribute("aria-valuetext", "Mile " + m.toFixed(1) + ", nearest stop " + n.name);
    if (scr.scrollWidth > scr.clientWidth + 4) scr.scrollLeft = p[0] - scr.clientWidth / 2;
    if (n !== cur) { cur = n; show(false); }
  }
  function drive(s, say, done) {
    cancelAnimationFrame(raf); var a = pos, d = s.m - a, t0 = 0, T = calm ? 0 : Math.min(2600, 500 + Math.abs(d) * 230);
    if (Math.abs(d) > .05) mini.classList.toggle("back", d < 0);
    function end() { place(s.m); cur = s; show(say); if (done) done(); }
    if (!T || Math.abs(d) < .05) return end();
    raf = requestAnimationFrame(function f(t) { t0 = t0 || t; var k = Math.min(1, (t - t0) / T), e = k < .5 ? 2 * k * k : 1 - Math.pow(-2 * k + 2, 2) / 2; if (k < 1) { place(a + d * e); raf = requestAnimationFrame(f); } else end(); });
  }
  function label() { play.classList.toggle("go", playing); put($("span", play), playing ? "Pause" : "Drive it"); }
  function stop() { touched = true; playing = false; clearTimeout(timer); cancelAnimationFrame(raf); label(); }
  function byId(id) { return stops.filter(function (s) { return s.id === id; })[0]; }
  function run(i) { if (!playing) return; if (i >= part.go.length) { playing = false; label(); return; } drive(byId(part.go[i]), false, function () { timer = setTimeout(function () { run(i + 1); }, 3400); }); }
  function choose(i, say) {
    part = parts[i]; btn.forEach(function (b, j) { b.setAttribute("aria-pressed", j === i); });
    var d = part.lit.map(function (r) { return path(r[0], r[1]); }).join(""); $(".ww-lit", root).setAttribute("d", d); $(".ww-glow", root).setAttribute("d", d);
    var top = null;   // a bar lights up when a fair part of it is on this route; the tallest of those carries its number
    CNT.forEach(function (c, k) { var on = part.lit.some(function (r) { var o = Math.min(c[1], r[1]) - Math.max(c[0], r[0]); return o > .3 || o > (c[1] - c[0]) / 2; }); bar[k].setAttribute("class", "ww-bar" + (on ? " on" : "")); if (on && (!top || c[2] > top[2])) top = c; });
    peak.setAttribute("x", (at(top[0])[0] + at(top[1])[0]) / 2); peak.setAttribute("y", BASE - top[2] / 65000 * (BASE - TOP) - 6); peak.textContent = num(top[2]); peak.top = top;
    stops.forEach(function (s, k) { var on = !!s.say[part.id]; flags[k].classList.toggle("on", on); dot[k].setAttribute("class", "ww-dot" + (on ? " on" : "")); });
    put($(".ww-plan b", root), part.where); put($(".ww-plan span", root), part.why);
    var names = part.go.map(function (g) { return byId(g).name; }); put($(".ww-ask b", root), names.join(", "));
    $(".ww-ask .pc-btn", root).setAttribute("data-book", "Woodward Avenue route, " + part.name.toLowerCase() + ": " + names.join(", "));
    if (cur) show(false); if (say) drive(byId(part.go[0]), true);
  }
  btn.forEach(function (b, i) { b.addEventListener("click", function () { stop(); choose(i, true); }); });
  nx.forEach(function (b, i) { b.addEventListener("click", function () { stop(); drive(stops[Math.max(0, Math.min(stops.length - 1, cur.i + (i ? 1 : -1)))], true); }); });
  rng.addEventListener("input", function () { stop(); mini.classList.toggle("back", +rng.value < pos); place(+rng.value, true); });
  rng.addEventListener("change", function () { show(true); });
  play.addEventListener("click", function () { if (playing) return stop(); touched = true; playing = true; label(); run(0); });
  own.addEventListener("input", function () { ad = own.value.trim(); show(false); });
  addEventListener("resize", function () { place(pos); fit(); });
  /* open on the part of the day the reader is in, by Detroit's clock */
  var start = 3; try { var h = +new Intl.DateTimeFormat("en-US", { hour: "numeric", hourCycle: "h23", timeZone: "America/Detroit" }).format(new Date()), w = new Intl.DateTimeFormat("en-US", { weekday: "short", timeZone: "America/Detroit" }).format(new Date()); start = w === "Sat" ? 4 : w === "Sun" ? 3 : h >= 5 && h < 10 ? 0 : h >= 10 && h < 14 ? 1 : h >= 14 && h < 17 ? 2 : 3; } catch (e) {}
  choose(start); cur = byId(part.go[0]); place(cur.m); show(false); label();
  if (document.fonts && document.fonts.ready) document.fonts.ready.then(fit);
  /* drive the route once when it first comes into view, unless the reader got there first or asked for less motion */
  if (!calm && "IntersectionObserver" in window) { var io = new IntersectionObserver(function (e) { if (!e[0].isIntersecting) return; io.disconnect(); if (touched) return; playing = true; label(); timer = setTimeout(function () { run(1); }, 2600); }, { threshold: .6 }); io.observe($(".ww-panel", root)); }
})();
