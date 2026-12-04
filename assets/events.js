/* AOTC — the event calendar (assets/events.js), on the homepage (Chicago, the home base) and every market page.
   Built from src\data\events.json + src\data\games.json into assets/events/<market>.json by build-site.ps1.
   Without JavaScript the market's marquee events show as a list by month, with one line per home team. */
.evx [hidden]{display:none!important}
/* each kind of event has a colour, used only for small marks: dots, a stripe, a glow */
.evx .g-games{--c:#f5b82e}.evx .g-music{--c:#ff4a55}.evx .g-races{--c:#34d399}.evx .g-parades{--c:#b794ff}.evx .g-political{--c:#60a5fa}.evx .g-shows{--c:#ff9248}
.evx .dot{display:inline-block;flex:none;width:8px;height:8px;border-radius:50%;background:var(--c,#8b8276);text-decoration:none}
/* the homepage's section: stadium-light glow, and three steps beside the heading */
section.hp-ev.dark{background:radial-gradient(60% 50% at 92% 0%,rgba(217,0,13,.2),rgba(217,0,13,0) 70%),radial-gradient(45% 40% at 0% 100%,rgba(255,210,63,.07),rgba(255,210,63,0) 70%),#0a0a0b}
.hp-ev .hp-h em{display:block}
.hp-ev-steps{display:flex;flex-direction:column;align-items:flex-start;gap:8px;margin:0;padding:0;list-style:none}
.hp-ev-steps li{display:inline-flex;align-items:center;gap:10px;padding:8px 16px 8px 8px;border:1px solid rgba(255,255,255,.14);border-radius:999px;background:rgba(255,255,255,.04);color:#efe9df;font:600 15px/1.1 var(--fb);white-space:nowrap}
.hp-ev-steps b{display:grid;place-items:center;width:28px;height:28px;border-radius:50%;background:var(--red);color:#fff;font:700 12px/1 var(--fm)}
.hp-ev-steps li:last-child{border-color:rgba(255,74,82,.6);background:rgba(217,0,13,.12)}
/* kind-of-event chips */
.evx-kinds{display:flex;flex-wrap:wrap;gap:8px;margin-top:16px}
.evx-kinds button{display:inline-flex;align-items:center;gap:7px;padding:8px 12px;border:1px solid rgba(255,255,255,.16);border-radius:999px;background:none;color:#d8d2c8;font:600 13px/1 var(--fb);cursor:pointer;transition:background .2s,border-color .2s,color .2s}
.evx-kinds .dot{width:7px;height:7px}
.evx-kinds button i{min-width:18px;padding:2px 5px;border-radius:999px;background:rgba(255,255,255,.12);color:#fff;font:700 10px/1.2 var(--fm);font-style:normal;text-align:center}
.evx-kinds button:hover{border-color:rgba(255,21,32,.6)}
.evx-kinds button[aria-pressed="true"]{border-color:#fff;background:#fff;color:#111}
.evx-kinds button[aria-pressed="true"] i{background:var(--red);color:#fff}
/* one line per home team */
.evx-teams{margin-top:22px;padding-top:16px;border-top:1px solid rgba(255,255,255,.1)}
.evx-teams h3{margin:0 0 10px;color:#ff4a52;font:600 11px/1 var(--fm);letter-spacing:.18em;text-transform:uppercase}
.evx-teams ul{display:grid;gap:6px;margin:0;padding:0;list-style:none}
.evx-teams li{color:#bdb6ab;font:400 14px/1.45 var(--fb)}
.evx-teams b{color:#fff;font-weight:700}
.evx.js .evx-teams{display:none}
/* on a market page the calendar sits in a dark section */
section.evx-sec{background:#0b0b0c}
section.evx-sec .lead{color:#bdb6ab}
.evx{margin-top:clamp(16px,2vw,26px);padding:clamp(14px,2vw,22px);border:1px solid rgba(255,255,255,.1);border-radius:14px;background:#0d0d0e}
.evx-top{display:flex;flex-wrap:wrap;align-items:flex-end;justify-content:space-between;gap:12px 20px}
.evx-city{display:flex;flex-direction:column;gap:7px}
.evx-city span{color:#8b8276;font:600 10.5px/1 var(--fm);letter-spacing:.18em;text-transform:uppercase}
.evx-city select{min-width:280px;padding:12px 42px 12px 14px;border:1px solid rgba(255,255,255,.24);border-radius:9px;background:#151516 url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8'%3E%3Cpath d='M1 1l5 5 5-5' fill='none' stroke='%23ffffff' stroke-width='2'/%3E%3C/svg%3E") no-repeat right 15px center;color:#fff;font:600 16px/1.2 var(--fb);-webkit-appearance:none;appearance:none;cursor:pointer}
.evx-city select:focus-visible{outline:2px solid #ffd23f;outline-offset:2px}
.evx-city option,.evx-city optgroup{background:#151516;color:#fff}
.evx-count{margin:0;color:#8b8276;font:500 11px/1.4 var(--fm);letter-spacing:.16em;text-transform:uppercase}
/* with JavaScript the city picker and the chips already show the counts: the line stays for screen readers only */
.evx.js .evx-count{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.evx-months{display:flex;gap:6px;margin-top:22px;padding:2px 2px 4px;overflow-x:auto;scrollbar-width:none;overscroll-behavior-x:contain}
.evx-months::-webkit-scrollbar{display:none}
.evx-months button{flex:none;display:grid;grid-template-columns:auto auto;align-items:center;column-gap:8px;row-gap:3px;min-width:78px;padding:9px 12px;border:1px solid rgba(255,255,255,.12);border-radius:10px;background:rgba(255,255,255,.02);color:#d8d2c8;text-align:left;cursor:pointer;transition:background .2s,border-color .2s,color .2s}
.evx-months b{font:800 18px/1 var(--fh);letter-spacing:.03em;text-transform:uppercase}
.evx-months small{grid-column:1/-1;color:#7d766c;font:600 10px/1 var(--fm);letter-spacing:.08em}
.evx-months i{grid-row:1;grid-column:2;justify-self:end;color:#8b8276;font:700 11px/1 var(--fm);font-style:normal}
.evx-months button:hover{border-color:rgba(255,255,255,.36)}
.evx-months button[aria-selected="true"]{border-color:#fff;background:#fff;color:#111}
.evx-months button[aria-selected="true"] small{color:#6b655d}
.evx-months button[aria-selected="true"] i{color:var(--red)}
/* "Up next": the next three big events as cards */
.evx-next{margin-top:22px}
.evx-next-h h3{margin:0 0 12px;color:#fff;font:800 22px/1 var(--fh);letter-spacing:.02em;text-transform:uppercase}
.evx-next-h h3 span{color:#8b8276}
.evx-next ul{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));gap:12px;margin:0;padding:0;list-style:none}
.evx-card{--c:#ff4a55;position:relative;isolation:isolate;display:flex;flex-direction:column;gap:8px;min-height:230px;padding:18px 18px 16px;overflow:hidden;border:1px solid rgba(255,255,255,.1);border-radius:16px;background:linear-gradient(160deg,#18181a,#101011 60%);box-shadow:inset 0 3px 0 var(--c);transition:border-color .2s,transform .2s}
.evx-card::before{content:"";position:absolute;z-index:-1;top:-70px;right:-50px;width:220px;height:180px;border-radius:50%;background:var(--c);opacity:.17;filter:blur(46px)}
.evx-card:hover{border-color:rgba(255,255,255,.26);transform:translateY(-2px)}
.evx-big{position:absolute;z-index:-1;right:12px;bottom:-26px;color:rgba(255,255,255,.045);font:800 150px/1 var(--fh);pointer-events:none}
.evx-when{display:flex;flex-wrap:wrap;align-items:baseline;gap:4px 10px;margin:0}
.evx-when b{color:var(--c);font:700 11.5px/1 var(--fm);letter-spacing:.16em;text-transform:uppercase}
.evx-when span{color:#d8d2c8;font:600 13px/1 var(--fb)}
.evx-ck{display:flex;align-items:center;gap:7px;margin:4px 0 0;color:#a9a297;font:600 10.5px/1 var(--fm);letter-spacing:.14em;text-transform:uppercase}
.evx-ck .nb{color:#9cc4ff;font-style:normal}
.evx-card h4{display:-webkit-box;margin:0;overflow:hidden;color:#fff;font:800 clamp(21px,1.75vw,27px)/1 var(--fh);letter-spacing:.005em;text-transform:uppercase;-webkit-line-clamp:3;-webkit-box-orient:vertical}
.evx-cw{margin:0;color:#bdb6ab;font:400 13.5px/1.4 var(--fb)}
.evx-card .evx-book{align-self:flex-start;margin-top:auto;border-color:var(--red);background:var(--red)}
.evx-card .evx-book:hover,.evx-card .evx-book:focus-visible{border-color:var(--red2);background:var(--red2)}
.evx-none{margin:14px 0 0;padding:12px 14px;border-left:3px solid #ffd23f;border-radius:0 8px 8px 0;background:rgba(255,210,63,.08);color:#efe3c4;font:400 14.5px/1.5 var(--fb)}
.evx-none b{color:#fff}
.evx-main{margin-top:18px}
.evx.js .evx-main{display:grid;grid-template-columns:minmax(230px,280px) minmax(0,1fr);gap:clamp(16px,2.4vw,30px);align-items:start}
.evx-cal{position:sticky;top:96px;padding:14px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:#121213}
.evx-gh{margin:0 0 10px;color:#fff;font:800 19px/1 var(--fh);letter-spacing:.02em;text-transform:uppercase}
.evx-g{display:grid;grid-template-columns:repeat(7,minmax(0,1fr));gap:4px;text-align:center}
.evx-g span{padding-bottom:4px;color:#6f6a62;font:600 10px/1 var(--fm)}
.evx-g i,.evx-g button{display:grid;place-items:center;aspect-ratio:1;border-radius:8px;color:#5f5a53;font:500 13px/1 var(--fb);font-style:normal}
.evx-g i.past{opacity:.45}
.evx-g .now{box-shadow:inset 0 0 0 1.5px var(--red2)}
.evx-g button{display:flex;flex-direction:column;align-items:center;justify-content:center;gap:4px;padding:0;border:1px solid rgba(255,255,255,.08);background:#1a1a1c;color:#fff;font-weight:700;cursor:pointer;transition:background .15s,border-color .15s,box-shadow .15s}
.evx-g button b{font:inherit}
.evx-g button em{display:flex;gap:2px;height:5px}
.evx-g button em .dot{width:5px;height:5px}
.evx-g button:hover,.evx-g button:focus-visible,.evx-g button.hov{border-color:rgba(255,255,255,.7);background:#232326}
.evx-g button.sel{border-color:#fff;background:#fff;color:#111}
.evx-g button.now{border-color:var(--red2);box-shadow:none}
.evx-g button.past{opacity:.4}
.evx-mo+.evx-mo{margin-top:22px}
.evx-mh{margin:0 0 10px;color:#ff4a52;font:600 11px/1 var(--fm);letter-spacing:.18em;text-transform:uppercase}
.evx.js .evx-mh{position:absolute;width:1px;height:1px;overflow:hidden;clip:rect(0 0 0 0);white-space:nowrap}
.evx-mo ul{display:grid;gap:10px;margin:0;padding:0;list-style:none}
/* with JavaScript the month's list is a panel of fixed height that scrolls by itself, so the section stays about one screen tall */
.evx.js .evx-list{position:relative;max-height:min(540px,68vh);overflow-y:auto;padding-right:6px;scrollbar-width:thin;scrollbar-color:rgba(255,255,255,.28) transparent}
.evx.js .evx-list::-webkit-scrollbar{width:8px}
.evx.js .evx-list::-webkit-scrollbar-thumb{border-radius:8px;background:rgba(255,255,255,.22)}
.evx.js .evx-mo ul{gap:6px}
.evx.js .evx-mo::after{content:"";position:sticky;bottom:0;display:block;height:30px;margin-top:-30px;background:linear-gradient(rgba(13,13,14,0),#0d0d0e);pointer-events:none}
.evx-sum{position:sticky;top:0;z-index:2;display:flex;flex-wrap:wrap;align-items:baseline;justify-content:space-between;gap:4px 14px;margin:0 0 8px;padding:2px 0 9px;border-bottom:1px solid rgba(255,255,255,.1);background:#0d0d0e}
.evx-sum b{color:#fff;font:800 19px/1 var(--fh);letter-spacing:.02em;text-transform:uppercase}
.evx-sum span{color:#8b8276;font:500 10.5px/1.3 var(--fm);letter-spacing:.12em;text-transform:uppercase}
.evx.js .evx-e{grid-template-columns:52px minmax(0,1fr) auto;gap:12px;padding:8px 10px 8px 8px;border-radius:10px}
.evx.js .evx-d{padding:6px 3px 5px;border-radius:7px}
.evx.js .evx-d small{font-size:9px}
.evx.js .evx-d b{margin:2px 0;font-size:22px}
.evx.js .evx-d span{font-size:8.5px}
.evx.js .evx-t{margin-bottom:4px}
.evx.js .evx-t span{padding:2px 6px;font-size:8.5px}
.evx.js .evx-i h4{font-size:clamp(16px,1.3vw,18px)}
.evx.js .evx-w{margin-top:3px;font-size:12.5px}
.evx.js .evx-book{padding:10px 14px;font-size:13px}
.evx-e{display:grid;grid-template-columns:64px minmax(0,1fr) auto;align-items:center;gap:16px;padding:12px 14px 12px 12px;border:1px solid rgba(255,255,255,.1);border-radius:12px;background:#121213;box-shadow:inset 3px 0 0 var(--c,rgba(255,255,255,.14));transition:border-color .2s,background .2s}
.evx-e:hover{border-color:rgba(255,255,255,.24);background:#161618}
.evx-e.hi{animation:evx-hi 1.6s var(--ease)}
@keyframes evx-hi{0%,35%{border-color:#ffd23f;box-shadow:0 0 0 3px rgba(255,210,63,.28)}}
.evx-d{display:flex;flex-direction:column;align-items:center;justify-content:center;padding:8px 4px 7px;border-radius:9px;background:#fff;color:#111;line-height:1;text-align:center}
.evx-d small{color:var(--red);font:700 10px/1 var(--fm);letter-spacing:.14em;text-transform:uppercase}
.evx-d b{margin:3px 0 3px;font:800 28px/1 var(--fh)}
.evx-d span{color:#555;font:600 9px/1 var(--fm);letter-spacing:.04em;text-transform:uppercase;white-space:nowrap}
.evx-i{min-width:0}
.evx-t{display:flex;flex-wrap:wrap;gap:6px;margin:0 0 6px}
.evx-t span{display:inline-flex;align-items:center;gap:6px;padding:3px 7px;border:1px solid rgba(255,255,255,.16);border-radius:4px;color:#bdb6ab;font:600 9.5px/1 var(--fm);letter-spacing:.14em;text-transform:uppercase}
.evx-t .dot{width:6px;height:6px}
.evx-t .nb{border-color:rgba(127,179,255,.45);color:#9cc4ff}
.evx-i h4{margin:0;color:#fff;font:800 clamp(18px,1.6vw,22px)/1.05 var(--fh);letter-spacing:.005em;text-transform:uppercase}
.evx-w{margin:5px 0 0;color:#bdb6ab;font:400 13.5px/1.4 var(--fb)}
/* one solid red button per card; in the list, an outlined one that fills in on hover */
.evx-book{padding:11px 16px;border:1px solid rgba(255,74,82,.6);border-radius:999px;background:rgba(217,0,13,.08);color:#fff;font:700 14px/1 var(--fb);white-space:nowrap;cursor:pointer;transition:background .2s,border-color .2s,transform .2s}
.evx-book:hover,.evx-book:focus-visible,.evx-e:hover .evx-book{border-color:var(--red2);background:var(--red);transform:translateY(-1px)}
.evx-book.out{border:1px solid rgba(255,255,255,.16);background:none;color:#6f6a62;cursor:default;transform:none}
.evx-e.sold{opacity:.6}
.evx-req{display:flex;flex-wrap:wrap;align-items:center;justify-content:space-between;gap:12px 20px;margin-top:18px;padding:16px 18px;border:1px dashed rgba(255,255,255,.24);border-radius:12px}
.evx-req b{color:#fff;font:800 19px/1.1 var(--fh);letter-spacing:.01em;text-transform:uppercase}
.evx-req p{max-width:62ch;margin:4px 0 0;color:#bdb6ab;font:400 14px/1.45 var(--fb)}
.evx-reqb{padding:12px 18px;border:1px solid #fff;border-radius:999px;background:none;color:#fff;font:700 14px/1 var(--fb);white-space:nowrap;cursor:pointer;transition:background .2s,color .2s}
.evx-reqb:hover,.evx-reqb:focus-visible{background:#fff;color:#111}
.ev-fine{max-width:96ch;margin:18px 0 0;color:#8b8276;font:400 12.5px/1.55 var(--fb)}
@media (max-width:900px){
  .evx.js .evx-main{grid-template-columns:1fr}
  .evx-cal{position:static;width:100%;max-width:420px}
  /* the cards swipe sideways */
  .evx-next ul{display:flex;gap:10px;margin:0 -2px;padding:2px 2px 6px;overflow-x:auto;scroll-snap-type:x mandatory;scrollbar-width:none;overscroll-behavior-x:contain}
  .evx-next ul::-webkit-scrollbar{display:none}
  .evx-card{flex:0 0 min(78%,330px);min-height:210px;scroll-snap-align:start}
}
@media (max-width:600px){
  .evx-city{flex:1 1 100%}
  .evx-city select{width:100%;min-width:0}
  .evx-kinds{flex-wrap:nowrap;overflow-x:auto;padding-bottom:2px;scrollbar-width:none;overscroll-behavior-x:contain}
  .evx-kinds::-webkit-scrollbar{display:none}
  .evx-kinds button{flex:none}
  .evx-cal{max-width:none;padding:10px 12px}
  .evx-gh{display:none}
  .evx-g{gap:3px}
  .evx-g i,.evx-g button{aspect-ratio:auto;height:38px;font-size:12.5px}
  /* the three steps side by side, number over the words */
  .hp-ev-steps{display:grid;grid-template-columns:repeat(3,minmax(0,1fr));width:100%;gap:8px}
  .hp-ev-steps li{flex-direction:column;gap:7px;padding:10px 6px;border-radius:14px;font-size:13px;line-height:1.2;text-align:center;white-space:normal}
  .hp-ev-steps b{width:24px;height:24px;font-size:11px}
  .evx-card h4{font-size:21px}
  .evx-e{grid-template-columns:56px minmax(0,1fr);gap:12px}
  .evx-book{grid-column:1/-1;justify-self:stretch;text-align:center}
  /* a phone keeps each event on one compact row: a short "Book" button on the right */
  .evx.js .evx-e{grid-template-columns:46px minmax(0,1fr) auto;gap:10px}
  .evx.js .evx-book{grid-column:auto;justify-self:end;padding:9px 12px}
  .evx.js .evx-bs{display:none}
  .evx.js .evx-i h4{font-size:15.5px}
  .evx.js .evx-w{font-size:12px}
  .evx.js .evx-list{max-height:62vh}
  .evx-reqb{width:100%;text-align:center}
}
@media (prefers-reduced-motion:reduce){
  .evx-e.hi{animation:none;border-color:#ffd23f}
  .evx-book,.evx-months button,.evx-card{transition:none}
  .evx-card:hover{transform:none}
}
