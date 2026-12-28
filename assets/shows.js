/* Orlando, "Which show is full of your buyers?": the table of 2027 convention center shows becomes a finder. Pick a buyer, the truck greets them. */
(function(){
  var r=document.querySelector('.shw');if(!r)return;
  var rows=[].slice.call(r.querySelectorAll('tbody tr')),D=864e5,Y=Date.UTC(2027,0,1),L=[],cur=-1;
  function day(s){return Date.parse(s+'T00:00:00Z')}
  var today=new Date();today=Date.UTC(today.getFullYear(),today.getMonth(),today.getDate());
  rows.forEach(function(t){
    var c=t.children,a=c[1].querySelector('a');
    L.push({who:c[0].textContent,name:a?a.textContent:c[1].textContent,url:a?a.href:'',when:c[2].textContent,size:c[3].innerHTML,s:day(t.dataset.s),e:day(t.dataset.e),hi:t.dataset.hi,where:t.dataset.w,tip:t.dataset.t,exp:t.hasAttribute('data-x'),past:day(t.dataset.e)<today});
  });
  function el(tag,cls,txt){var e=document.createElement(tag);if(cls)e.className=cls;if(txt!=null)e.textContent=txt;return e}
  var ui=el('div','shw-ui'),pick=el('div','shw-pick'),lab=el('label','shw-sel'),sel=el('select'),grid=el('div','shw-grid'),stage=el('div','shw-stage'),
    sc=el('div','shw-sc'),truck=el('div','shw-truck'),scr=el('span','shw-scr'),yr=el('div','shw-yr'),card=el('div','shw-card'),B=[],K=[];
  lab.appendChild(el('span','','I want to reach'));lab.appendChild(sel);pick.appendChild(el('p','shw-q','Who do you want to reach?'));pick.appendChild(lab);pick.appendChild(grid);
  sc.setAttribute('aria-hidden','true');truck.innerHTML='<b></b><i class="f"></i><i class="r"></i>';truck.appendChild(scr);sc.appendChild(truck);
  L.forEach(function(x,i){
    var o=el('option','',x.who);o.value=i;o.disabled=x.past;sel.appendChild(o);
    var b=el('button','',x.who);b.type='button';b.disabled=x.past;b.onclick=function(){go(i)};grid.appendChild(b);B.push(b);
    var k=el('button');k.type='button';k.tabIndex=-1;k.setAttribute('aria-hidden','true');k.title=x.name+', '+x.when;k.style.left=((x.s-Y)/D/365*100)+'%';k.style.width=((x.e-x.s+D)/D/365*100)+'%';k.onclick=function(){if(!x.past)go(i)};yr.appendChild(k);K.push(k);
  });
  'Jan Feb Mar Apr May Jun Jul Aug Sep Oct Nov Dec'.split(' ').forEach(function(m,i){var s=el('span','',m);s.style.left=((Date.UTC(2027,i,1)-Y)/D/365*100)+'%';yr.appendChild(s)});
  sel.onchange=function(){go(+sel.value)};
  card.setAttribute('aria-live','polite');
  stage.appendChild(sc);stage.appendChild(yr);stage.appendChild(card);ui.appendChild(pick);ui.appendChild(stage);r.insertBefore(ui,r.firstChild);
  function go(i){
    if(i===cur)return;var x=L[i],n=Math.round((x.e-x.s)/D)+1,left=Math.round((x.s-today)/D),h,u,p,g;cur=i;sel.value=i;
    B.forEach(function(b,j){b.setAttribute('aria-pressed',j===i)});K.forEach(function(k,j){k.className=j===i?'on':''});
    scr.textContent=x.hi;truck.classList.remove('in');void truck.offsetWidth;truck.classList.add('in');
    card.textContent='';h=el('h3','',x.name);card.appendChild(h);
    p=el('p','shw-when');p.appendChild(el('b','',x.when.replace(/, expected$/,'')+', 2027'));p.appendChild(document.createTextNode(x.exp?' (expected, not announced by the organizer yet)':' \u00b7 '+n+' days'+(left>0?' \u00b7 '+left+(left===1?' day':' days')+' from today':' \u00b7 on now')));card.appendChild(p);
    u=el('ul');function li(k,v,html){var l=el('li'),s=el('span');l.appendChild(el('b','',k));if(html)s.innerHTML=v;else s.textContent=v;l.appendChild(s);u.appendChild(l)}
    if(x.size&&x.size!=='\u2013')li('How big',x.size,1);li('Where',x.where);li('When to run',x.tip);card.appendChild(u);
    g=el('button','pc-btn shw-go','Book a truck for this show');g.type='button';var w=x.when.replace(/, expected$/,'')+', 2027';g.setAttribute('data-book','Orlando convention: '+x.name+' ('+w+')');g.setAttribute('data-dates',w);card.appendChild(g);
    if(x.url){var a=el('a','shw-o','Organizer\u2019s site');a.href=x.url;a.target='_blank';a.rel='noopener';card.appendChild(a)}
  }
  var d=r.querySelector('details');if(d)d.open=false;
  for(var i=0;i<L.length;i++)if(!L[i].past&&L[i].s-today>12*D&&L[i].hi.length<24&&/Car dealers/.test(L[i].who)){go(i);break}
  if(cur<0)for(i=0;i<L.length;i++)if(!L[i].past){go(i);break}
})();
