/* San Diego: drive I-15 or I-10 mile by mile and see how many vehicles pass (corridor.css) */
(function(){
  var R=document.getElementById('corridor'); if(!R) return;
  var tabs=[].slice.call(R.querySelectorAll('.co-tabs button')), roads=[].slice.call(R.querySelectorAll('.co-r')), go=R.querySelector('.co-go');
  var num=R.querySelector('.co-now b'), say=R.querySelector('.co-now span'), quiet=matchMedia('(prefers-reduced-motion:reduce)').matches;
  function setup(el){
    var v=el.getAttribute('data-v').split(',').map(function(x){return +x*100}), n=v.length;
    var towns=el.getAttribute('data-t').split('|').map(function(s){var p=s.split(':');return [p[0],+p[1]]}), z=el.getAttribute('data-z').split(',').map(Number), zn=el.getAttribute('data-n').split('|');
    var c=el.querySelector('.co-c'), x=el.querySelector('.co-x'), tr=el.querySelector('.co-t'), inp=el.querySelector('input'), cards=[].slice.call(el.querySelectorAll('.co-s li')), timer;
    function show(m){
      m=Math.max(0,Math.min(n-1,Math.round(m))); var near=towns.reduce(function(a,b){return Math.abs(b[1]-m)<Math.abs(a[1]-m)?b:a}), k=m<z[0]?0:m<z[1]?1:2, d=Math.abs(near[1]-m), f=(m+.5)/n, val=Math.round(v[m]/1000)*1000;
      x.style.left=f*100+'%'; tr.style.left='calc('+f+'*(100% - var(--tw)))'; num.textContent=val.toLocaleString('en-US');
      say.innerHTML='vehicles a day <small></small>'; say.lastChild.textContent=zn[k]+(d<4?', at ':', '+d+' miles from ')+near[0];
      inp.value=m; inp.setAttribute('aria-valuetext',val.toLocaleString('en-US')+' vehicles a day, '+(d<4?'at ':d+' miles from ')+near[0]);
      cards.forEach(function(e,i){e.style.opacity=i===k?1:.74});
    }
    function stop(){clearInterval(timer)}
    function at(e){var b=c.getBoundingClientRect();stop();show((e.clientX-b.left)/b.width*n-.5)}
    inp.max=n-1; inp.addEventListener('input',function(){stop();show(+inp.value)});
    c.addEventListener('pointerdown',at); c.addEventListener('pointermove',function(e){if(e.pointerType==='mouse'||e.buttons)at(e)});
    return {el:el,show:show,drive:function(){var end=Math.round((z[0]+z[1])/2),m=0;stop();if(quiet)return show(end);show(0);timer=setInterval(function(){m+=2;show(Math.min(m,end));if(m>=end)stop()},24)},stop:stop};
  }
  var S=roads.map(setup), cur=0, seen=false;
  function pick(i,run){S[cur].stop();cur=i;tabs.forEach(function(b,k){b.setAttribute('aria-pressed',k===i?'true':'false')});roads.forEach(function(r,k){r.hidden=k!==i});go.setAttribute('data-book',tabs[i].getAttribute('data-b'));if(run)S[i].drive();else S[i].show(0)}
  tabs.forEach(function(b,i){b.addEventListener('click',function(){seen=true;pick(i,true)})});
  R.classList.add('on'); pick(0,false);
  if('IntersectionObserver' in window){var o=new IntersectionObserver(function(e){if(e[0].isIntersecting){o.disconnect();if(!seen)S[cur].drive()}},{threshold:.35});o.observe(R.querySelector('.co-p'))}else S[0].drive();
})();
