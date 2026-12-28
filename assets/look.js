/* AOTC look: the truck in the page header with the page's own words on its screens, and the Price Match offer.
   Loaded on public pages only. Its styles are in look.css. */
(function () {
  "use strict";
  var doc = document, BASE = ((doc.currentScript && doc.currentScript.src) || "assets/").replace(/[^/]*$/, ""), HOME = doc.body.hasAttribute("data-home");
  var still = window.matchMedia && matchMedia("(prefers-reduced-motion: reduce)").matches;
  function $(s, r) { return (r || doc).querySelector(s); }
  function esc(t) { return String(t).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  /* ───────── the header truck: a render of ours with see-through screens, the words bent into place behind it ───────── */
  var word = $(".ph .ph-bgword"), spot = $(".ph .ph-actions");
  if (word && spot && doc.body.hasAttribute("data-ghost")) {
    var W = 1280, H = 768, SIZE = { side: [900, 482], rear: [420, 394] };
    var AT = { side: [[.3801, .1927], [.8027, .1958], [.7994, .6422], [.3812, .594]], rear: [[.8456, .1957], [.9397, .1926], [.9354, .5934], [.8419, .6408]] };
    var bend = function (w, h, p) {   // the 3D bend that puts a flat w x h box on four points
      var x0 = p[0][0], y0 = p[0][1], x1 = p[1][0], y1 = p[1][1], x2 = p[2][0], y2 = p[2][1], x3 = p[3][0], y3 = p[3][1];
      var a1 = x1 - x2, a2 = x3 - x2, sx = x0 - x1 + x2 - x3, b1 = y1 - y2, b2 = y3 - y2, sy = y0 - y1 + y2 - y3, d = a1 * b2 - a2 * b1, a = (sx * b2 - a2 * sy) / d, b = (a1 * sy - sx * b1) / d;
      return "matrix3d(" + [(x1 - x0 + a * x1) / w, (y1 - y0 + a * y1) / w, 0, a / w, (x3 - x0 + b * x3) / h, (y3 - y0 + b * y3) / h, 0, b / h, 0, 0, 1, 0, x0, y0, 0, 1].map(function (v) { return Math.abs(v) < 1e-9 ? 0 : +v.toFixed(8); }).join(",") + ")";
    };
    var t = word.textContent.trim(), city = /-mobile-billboards(\.html)?$/.test(location.pathname) && !/nationwide/.test(location.pathname), first = city ? t + ", meet your brand." : "Your brand here.";
    var a = doc.createElement("a"); a.className = "lk-truck"; a.href = "display.html"; a.setAttribute("aria-label", "Put your own ad on this truck in the Display Studio");
    a.innerHTML = '<span class="lk-scene" aria-hidden="true"><span class="lk-scr lk-side"><b>' + esc(first) + "</b><b>Your ad here.</b></span><span class=\"lk-scr lk-rear\"><b>Your ad here.</b><b>" + "Your ad here." + "</b></span>" +
      '<img src="' + BASE + 't360/s/40.webp" srcset="' + BASE + "t360/s/40.webp 640w, " + BASE + 't360/l/40.webp 1280w" sizes="(max-width:999px) 100vw, 860px" width="1280" height="768" alt=""><i></i></span>';
    var scene = a.firstChild;
    var fit = function () {
      ["side", "rear"].forEach(function (k) {
        var box = $(".lk-" + k, a), s = SIZE[k]; box.style.width = s[0] + "px"; box.style.height = s[1] + "px";
        box.style.transform = bend(s[0], s[1], AT[k].map(function (c) { return [c[0] * W, c[1] * H]; }));
        Array.prototype.forEach.call(box.children, function (b) {   // the biggest size at which the words fit the screen
          var z = k === "side" ? 230 : 150; do { b.style.fontSize = (z -= 6) + "px"; } while (z > 40 && (b.scrollWidth > s[0] || b.scrollHeight > s[1]));
        });
      });
    };
    var scale = function () { scene.style.transform = "scale(" + a.clientWidth / W + ")"; };
    spot.appendChild(a); scale(); fit();
    if (doc.fonts && doc.fonts.ready) doc.fonts.ready.then(fit);
    if ("ResizeObserver" in window) new ResizeObserver(scale).observe(a); else addEventListener("resize", scale);
    if (!still && "IntersectionObserver" in window) new IntersectionObserver(function (e) { a.classList.toggle("live", e[e.length - 1].isIntersecting); }).observe(a);
  }

  /* ───────── Price Match: on the homepage it opens on every visit; on other pages it is offered once, then left alone for two weeks. Any [data-match] button opens it ───────── */
  var KEY = "aotc_price_match", REST = 14 * 864e5, box = null, back = null, shownAt = 0;
  function seen() { try { return Date.now() - (+localStorage.getItem(KEY) || 0) < REST; } catch (e) { return true; } }
  function remember() { try { localStorage.setItem(KEY, Date.now()); } catch (e) {} }
  function build() {
    box = doc.createElement("div"); box.className = "pm"; box.setAttribute("aria-hidden", "true");
    box.innerHTML = '<div class="pm-scrim" data-pm-close></div><div class="pm-card" role="dialog" aria-modal="true" aria-labelledby="pmH" tabindex="-1">' +
      '<button class="pm-x" type="button" data-pm-close aria-label="Close the price match offer"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.6" stroke-linecap="round" aria-hidden="true"><path d="M5 5l14 14M19 5 5 19"/></svg></button>' +
      '<div class="pm-art" aria-hidden="true"><img src="' + BASE + 'gallery/aps-760.jpg" alt=""></div>' +
      '<div class="pm-body"><p class="pm-k">Price match</p><h2 id="pmH">Have a quote? We&rsquo;ll match it.</h2><p>Show us an invoice or a quote for a mobile LED billboard. We&rsquo;ll beat the price or, at the very least, match it.</p>' +
      '<div class="pm-go"><button class="pc-btn" type="button" data-pm-send>Send us the quote</button><a href="sms:+17737081400">Text it to (773) 708-1400</a></div>' +
      '<p class="pm-fine"><b>Fine print:</b> for a written quote or invoice dated within the last 30 days, from another mobile LED billboard company, for a comparable campaign: same market, dates, hours, screens and share of the loop. AOTC reviews each one and confirms the match in writing before you book. Subject to availability. Can&rsquo;t be combined with other offers or applied to a campaign already booked. The offer can change or end at any time.</p></div></div>';
    doc.body.appendChild(box);
    box.addEventListener("click", function (e) {
      if (e.target.closest("[data-pm-close]")) return close();
      if (e.target.closest("[data-pm-send]")) { close(); ask(); }
      else if (e.target.closest("a")) remember();
    });
    box.addEventListener("keydown", function (e) {
      if (e.key !== "Tab") return; var f = box.querySelectorAll("button,a"), l = f[f.length - 1];
      if (e.shiftKey && (doc.activeElement === f[0] || doc.activeElement === $(".pm-card", box))) { e.preventDefault(); l.focus(); } else if (!e.shiftKey && doc.activeElement === l) { e.preventDefault(); f[0].focus(); }
    });
    doc.addEventListener("keydown", function (e) { if (e.key === "Escape" && box.classList.contains("on")) close(); });
  }
  function open() { if (!box) build(); back = doc.activeElement; void box.offsetWidth; box.classList.add("on"); box.setAttribute("aria-hidden", "false"); shownAt = Date.now(); setTimeout(function () { $(".pm-card", box).focus({ preventScroll: true }); }, 60); }
  function close() { box.classList.remove("on"); box.setAttribute("aria-hidden", "true"); remember(); if (back && back.focus && back !== doc.body) back.focus({ preventScroll: true }); }
  /* the booking window, asking for the quote instead of an ad */
  function ask() {
    if (!window.openAOTCPanel) { location.href = "/#book"; return; }
    window.openAOTCPanel("Price match");
    var bk = $("#bk"), f = bk && $("input[name=attachment]", bk), b = bk && $("[name=Brief]", bk), s = f && $("span", f.parentNode), h = $("#bkH"), p = h && h.parentNode.querySelector("p"); if (!f || !b) return;
    var old = [s.innerHTML, b.placeholder, h.innerHTML, p ? p.textContent : ""];
    s.innerHTML = "Their quote or invoice <i>photo or PDF</i>"; b.placeholder = "Who quoted you, the price, and what it includes"; h.innerHTML = "Price <em>match.</em>"; if (p) p.textContent = "Add the quote or invoice. We check it and come back with our price.";
    var mo = new MutationObserver(function () { if (bk.classList.contains("on")) return; mo.disconnect(); setTimeout(function () { s.innerHTML = old[0]; b.placeholder = old[1]; h.innerHTML = old[2]; if (p) p.textContent = old[3]; }, 400); });
    mo.observe(bk, { attributes: true, attributeFilter: ["class"] });
  }
  doc.addEventListener("click", function (e) { var t = e.target.closest && e.target.closest("[data-match]"); if (t) { e.preventDefault(); open(); } });

  /* when: after a real look at the page, never on top of something the visitor is doing */
  var home = doc.body.hasAttribute("data-home");
  if (home || (!seen() && !/disclosures|404/.test(location.pathname) && location.hash !== "#book")) {
    var born = Date.now(), last = 0, play = 0, top = 0, wait = null;
    ["pointerdown", "pointerup", "keydown"].forEach(function (n) { addEventListener(n, function (e) { last = Date.now(); if (e.target.closest && e.target.closest("#studio,.wall,.hx,.cw,.stm,.evx,.plw,.pw,#planner,form")) play = last; }, { passive: true, capture: true }); });
    addEventListener("scroll", function () { top = Math.max(top, scrollY / Math.max(1, doc.documentElement.scrollHeight - innerHeight)); }, { passive: true });
    var busy = function () {
      var c = $("#aotc-cookie"), n = doc.activeElement;
      return (n && /input|textarea|select/i.test(n.tagName)) || doc.documentElement.style.overflow === "hidden" || doc.body.style.overflow === "hidden" || $(".bk.on,.bk.sent,.dlg.on,.sn-open,.st-modal.on") || (!home && c && c.classList.contains("show") && Date.now() - born < 45000) || Date.now() - last < (home ? 900 : 3500) || Date.now() - play < 20000 || doc.hidden;
    };
    var watch = function () {
      clearInterval(wait); born = Date.now(); shownAt = 0;
      wait = setInterval(function () { if (shownAt || (!home && seen())) return clearInterval(wait); var age = Date.now() - born; if ((home ? age > 2500 : age > 14000 || (age > 7000 && top > .22)) && !busy()) { clearInterval(wait); open(); } }, home ? 300 : 700);
    };
    watch();
    /* the Back button can bring the homepage back without loading it again: that is a visit too */
    if (home) addEventListener("pageshow", function (e) { if (e.persisted) watch(); });
  }
})();
