/* AOTC homepage behaviour: the live adsofthecentury.net homepage scripts, in page order, with fixes noted inline. */

/* ---- 01-script ---- */
(function(){
  var KEY="aotc_cookie_consent";
  var el=document.getElementById("aotc-cookie");
  function saved(){try{return JSON.parse(localStorage.getItem(KEY)||"null");}catch(e){return null;}}
  function store(v){try{localStorage.setItem(KEY,JSON.stringify(Object.assign({t:Date.now()},v)));}catch(e){}}
  function apply(c){window.AOTC_CONSENT=c;window.dispatchEvent(new CustomEvent("aotc-consent",{detail:c}));}
  function notify(){ /* choices stay on this device */ }
  function render(){
    el.innerHTML=''+
      '<div class="ck-wrap">'+
        '<div class="ck-copy"><b>We use cookies.</b>AOTC uses strictly necessary cookies to run this site, and — only with your consent — analytics and marketing cookies. See our <a href="disclosures.html#cookies">Disclosures</a>.</div>'+
        '<div class="ck-btns">'+
          '<button class="ck-btn ghost" data-act="prefs" type="button">Preferences</button>'+
          '<button class="ck-btn ghost" data-act="reject" type="button">Reject non-essential</button>'+
          '<button class="ck-btn primary" data-act="accept" type="button">Accept all</button>'+
        '</div>'+
        '<div class="ck-prefs">'+
          '<div class="ck-row"><input type="checkbox" checked disabled /><span><b>Strictly necessary</b>Required for the site to function. Always on.</span></div>'+
          '<div class="ck-row"><input type="checkbox" id="ck-analytics" /><span><b>Analytics</b>Help us understand usage.</span></div>'+
          '<div class="ck-row"><input type="checkbox" id="ck-marketing" /><span><b>Marketing</b>Support advertising and retargeting.</span></div>'+
          '<div class="ck-btns" style="margin-top:8px"><button class="ck-btn primary" data-act="save" type="button">Save choices</button></div>'+
        '</div>'+
      '</div>';
    el.querySelectorAll("[data-act]").forEach(function(b){
      b.addEventListener("click",function(){
        var a=b.getAttribute("data-act");
        if(a==="accept"){store({necessary:true,analytics:true,marketing:true});apply({necessary:true,analytics:true,marketing:true});notify("Accept all",{analytics:true,marketing:true});hide();}
        else if(a==="reject"){store({necessary:true,analytics:false,marketing:false});apply({necessary:true,analytics:false,marketing:false});notify("Reject non-essential",{analytics:false,marketing:false});hide();}
        else if(a==="prefs"){el.classList.add("prefs-open");}
        else if(a==="save"){var an=document.getElementById("ck-analytics").checked,mk=document.getElementById("ck-marketing").checked;store({necessary:true,analytics:an,marketing:mk});apply({necessary:true,analytics:an,marketing:mk});notify("Saved preferences",{analytics:an,marketing:mk});hide();}
      });
    });
  }
  function show(){el.classList.add("show");}
  function hide(){el.classList.remove("show","prefs-open");}
  window.AOTC_openCookiePrefs=function(){render();show();el.classList.add("prefs-open");var s=saved();if(s){var a=document.getElementById("ck-analytics"),m=document.getElementById("ck-marketing");if(a)a.checked=!!s.analytics;if(m)m.checked=!!s.marketing;}};
  var s=saved();
  if(s){apply(s);}else{render();show();}
})();

/* (03 the docked booking form, 06 its sizing and 07 the old hero video were removed: every booking button opens the pop-up form in assets/site.js) */

/* ---- 09-script ---- */
(function(){
  function load(v){
    /* phones get the 640-wide copy (data-src-small); data-saver and less-motion visitors keep the still poster */
    if((navigator.connection && navigator.connection.saveData) || (window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches)) return;
    var src = (v.dataset.srcSmall && window.matchMedia && matchMedia('(max-width: 900px)').matches) ? v.dataset.srcSmall : v.dataset.src;
    if(src && !v.getAttribute('src')){ v.setAttribute('src', src); v.load(); }
    v.muted = true;
    var p = v.play(); if(p && p.catch) p.catch(function(){});
  }
  function init(){
    var vids = [].slice.call(document.querySelectorAll('video[data-src]'));
    if(!vids.length) return;
    if(!('IntersectionObserver' in window)){ vids.forEach(load); return; }
    var io = new IntersectionObserver(function(entries){
      entries.forEach(function(e){
        if(e.isIntersecting) load(e.target);
        else if(e.target.getAttribute('src')){ try{ e.target.pause(); }catch(err){} }
      });
    }, {rootMargin:'300px 0px'});
    vids.forEach(function(v){ io.observe(v); });
  }
  if(document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
  else init();
})();

/* ---- 11: the staff sales console ---- */
/* Double-click the AOTC logo (counted in assets/logo.js) to open the sales console; each rep signs in there with their own password (book.html, assets/crm.js). */
window.AOTCStaffGate = function () { location.href = "book.html"; };

/* ---- 12: the menu is wired by assets/site.js on every page ---- */
