/* ---------- HUD: province panel (bottom), cities list (right edge), map controls ---------- */
var provEl=document.getElementById('prov'),provDrawer=document.getElementById('provDrawer'),pName=document.getElementById('pName'),pType=document.getElementById('pType'),pOwner=document.getElementById('pOwner'),
    pInfo=document.getElementById('pInfo'),pSlots=document.getElementById('pSlots'),pProd=document.getElementById('pProd'),
    citiesEl=document.getElementById('cities'),citiesList=document.getElementById('citiesList'),citiesN=document.getElementById('citiesN'),queueN=document.getElementById('queueN'),citiesSortEl=document.getElementById('citiesSort'),citiesDirEl=document.getElementById('citiesDir'),
    meChip=document.getElementById('meChip');
var provOpen=false,provSig='',citiesSig='',hudLast=0,chipMe=-2,DR_=.017453293;
function esc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
function f1(v){return (Math.round(v*10)/10).toLocaleString(LOCALE());}
var BICON={
  industry:'<path d="M3 20V9l6 4V9l6 4V5h3v15zM7 20v-3M12 20v-3"/>',
  finance:'<circle cx="12" cy="12" r="8"/><path d="M12 7v10M9.5 9.8c0-1 1-1.6 2.5-1.6s2.5.6 2.5 1.6-1 1.4-2.5 1.8-2.5.8-2.5 1.8 1 1.6 2.5 1.6 2.5-.6 2.5-1.6"/>',
  research:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',
  barracks:'<path d="M3 20L12 5l9 15zM12 20v-6"/>',
  armor_factory:'<rect x="4" y="12" width="16" height="5" rx="2"/><path d="M8 12V9h6l2 3M14 9l6-2"/>',
  airbase:'<path d="M12 3l2 7 7 3v2l-7-1-1 5 2 1v1l-3-1-3 1v-1l2-1-1-5-7 1v-2l7-3z"/>',
  port:'<circle cx="12" cy="5" r="2"/><path d="M12 7v13M6 12H4a8 8 0 0 0 16 0h-2M8 11h8"/>'
};
function ico(id){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(BICON[id]||'<circle cx="12" cy="12" r="8"/>')+'</svg>';}
function bOf(id){return BUILDINGS.find(function(x){return x.id===id;});}
function pips(l){var h='';for(var i=1;i<=MAX_LVL;i++)h+='<b'+(i<=l?' class="on"':'')+'></b>';return '<span class="pips">'+h+'</span>';}
function pct(v){return Math.max(0,Math.min(100,v*100));}
/* dynamic values (progress bar width + remaining time) are written in place so buttons are not rebuilt every tick */
function dynRow(dyn,k,p,txt){dyn.push({k:k,p:p,t:txt});}
function applyDyn(root,dyn){
  dyn.forEach(function(d){
    var b=root.querySelector('[data-b="'+d.k+'"]'),t=root.querySelector('[data-t="'+d.k+'"]');
    if(b){var w=pct(d.p).toFixed(1)+'%';if(b.style.width!==w)b.style.width=w;}
    if(t&&t.textContent!==d.t)t.textContent=d.t;
  });
}
function prodLine(label,k,dyn,p,txt){dynRow(dyn,k,p,txt);return '<div class="pr"><span class="pl">'+label+'</span><span class="pt" data-t="'+k+'"></span><span class="pb"><u data-b="'+k+'"></u></span></div>';}
/* active work of a province: construction + unit queues */
function workOf(r,dyn,pre){
  var pv=PROV[r],lines=[];
  pv.buildings.forEach(function(o){
    if(!o.q.length)return;var u=unitOf(o.q[0].u),rem=Math.max(0,(u.t-o.p)/(lvlMult(o.l)*eff(r)));
    lines.push({cls:'prd',html:prodLine(esc(unitName(u.id,o.q[0].lv||1,me))+' ('+TX('Sv.','Lv.')+(o.q[0].lv||1)+')'+(o.q.length>1?' <em>+'+(o.q.length-1)+'</em>':''),pre+'q'+o.t,dyn,o.p/u.t,hrs(rem)),label:esc(u.n),k:pre+'q'+o.t,txt:TX('Üretim: ','Producing: ')});
  });
  pv.cons.forEach(function(c){var b=bOf(c.t);
    lines.push({cls:'bld',html:prodLine(esc(b.n)+' · '+(c.to===1?TX('inşaat','construction'):TX('yükseltme → Sv.','upgrade → Lv.')+c.to),pre+'c'+c.t,dyn,1-c.left/c.tot,hrs(c.left)),label:esc(b.n),k:pre+'c'+c.t,txt:(c.to===1?TX('İnşaat: ','Building: '):TX('Yükseltme: ','Upgrade: '))});});
  return lines;
}
/* ---------- bottom province panel ---------- */
var provHeld=false;   /* pointer held on the panel: do not rebuild its buttons mid-click */
function renderProv(force){
  var r=selIdx;
  if(phase!=='play'||me<0||r<0){provEl.hidden=true;return;}
  provEl.hidden=false;
  var rg=WORLD.r[r],pv=PROV[r],ci=OWNER[r],own=ci===me,seen=seenReg(r),ally=isAlly(ci),dyn=[];
  var unk=TX('bilinmiyor','unknown');
  pName.textContent=rg.n;
  var tg=!seen?'?':pv.main?TX('Ana eyalet','Main province'):TX('Yan eyalet','Side province');
  if(pType.textContent!==tg)pType.textContent=tg;pType.className='tag'+(seen&&pv.main?' main':'');
  var ow=COUNTRIES[ci].n+(own?TX(' (senin ülken)',' (your country)'):ally?TX(' (müttefik)',' (ally)'):atWar(ci)?TX(' (savaşta)',' (at war)'):'');
  if(pOwner.textContent!==ow)pOwner.textContent=ow;
  /* info */
  function ir(a,b){return '<div class="ir"><span>'+a+'</span><b>'+b+'</b></div>';}
  var info=ir(TX('Zafer puanı','Victory points'),seen?pv.vp:unk)+ir(TX('Nüfus','Population'),seen?fmtPop(provPop(r)):unk)
    +(own?ir(TX('Vergi','Tax'),'+'+f1(provTax(r,ci))+TX('/sa','/h'))+ir(TX('Bina slotu','Building slots'),usedSlots(pv)+' / '+pv.slots):ir(TX('Bina slotu','Building slots'),seen?pv.slots:unk))
    +ir(TX('Ele geçirme','Capture'),seen?(pv.capT?Math.floor(pv.capT.h)+' / ':'')+capTime(r)+TX(' sa',' h'):unk)+(seen&&pv.capT?'<div class="pb capbar'+(isAlly(pv.capT.by)?'':' foe')+'"><u style="width:'+Math.min(100,Math.round(100*pv.capT.h/capTime(r)))+'%"></u></div>':'')+ir(TX('Kıyı','Coast'),seen?(COASTAL[r]?TX('Evet','Yes'):TX('Hayır','No')):unk);
  /* slots */
  var sl='';
  if(own){
    pv.buildings.forEach(function(o){var b=bOf(o.t),up=consOf(r,o.t);
      sl+='<button type="button" class="slot built" data-bt="'+o.t+'" data-open="1" title="'+esc(b.n)+'">'+ico(o.t)+'<span class="sn">'+esc(b.n)+'</span>'+pips(o.l)+(up?'<span class="pb"><u data-b="sb'+o.t+'"></u></span>':'')+'</button>';
      if(up)dynRow(dyn,'sb'+o.t,1-up.left/up.tot,'');});
    pv.cons.forEach(function(c){if(c.to!==1)return;var b=bOf(c.t);
      sl+='<button type="button" class="slot cons" data-bt="'+c.t+'" data-open="1" title="'+esc(b.n)+'">'+ico(c.t)+'<span class="sn">'+esc(b.n)+'</span><span class="pb"><u data-b="sb'+c.t+'"></u></span></button>';
      dynRow(dyn,'sb'+c.t,1-c.left/c.tot,'');});
    for(var i=usedSlots(pv);i<pv.slots;i++)sl+='<button type="button" class="slot empty" data-open="1" title="'+TX('Bina kur','Construct')+'"><span class="plus">+</span></button>';
  }else if(seen){for(var j=0;j<pv.slots;j++)sl+='<div class="slot locked"><span class="plus">?</span></div>';}
  else sl='<div class="dim">'+unk+'</div>';
  /* production */
  var pr='';
  if(own){
    var wk=workOf(r,dyn,'p');
    pr=wk.length?wk.map(function(x){return x.html;}).join(''):'<div class="dim">'+TX('Üretim ve inşaat yok','No production or construction')+'</div>';
    if(pv.pen)pr+='<div class="pr warn">'+TX('Fetih cezası: verim %','Conquest penalty: efficiency %')+Math.round(eff(r)*100)+'</div>';
  }else pr=dipPanelHtml(ci);
  var btn='<button type="button" class="manage'+(provOpen?' on':'')+'" data-toggle="1" aria-expanded="'+provOpen+'">'+(own?TX('Bina ve üretim','Buildings & production'):TX('Ticaret ve ilişki','Trade & relations'))+'</button>';
  var html=[info,sl,pr,btn].join('\u0001'),changed=(force||provSig!==html)&&!(provHeld&&!force);
  if(changed){provSig=html;
    pInfo.innerHTML='<h3>'+TX('Eyalet','Province')+'</h3>'+info;
    pSlots.innerHTML='<h3>'+TX('Binalar','Buildings')+'</h3><div class="slots">'+sl+'</div>'+btn;
    pProd.innerHTML='<h3>'+(own?TX('Üretim','Production'):TX('Diplomasi','Diplomacy'))+'</h3>'+pr;}
  applyDyn(provEl,dyn);
  provDrawer.hidden=!provOpen||own;
}
provEl.addEventListener('click',function(e){
  var t=e.target.closest('[data-open],[data-toggle]');if(!t)return;
  if(t.hasAttribute('data-toggle')){provOpen=!provOpen;}else provOpen=true;
  provSig='';renderProv(true);renderBuild(true);renderTrade(true);
});
document.getElementById('provClose').addEventListener('click',function(){choose(-1);});
/* ---------- cities list ---------- */
function flyProv(r){
  var a=REGA[r]||(REGA[r]=anchorInside(r,anchorOf(WORLD.r[r].p,WORLD.r[r].b)));
  fly={y:-Math.PI/2-a.lon*DR_,x:Math.max(-1.3,Math.min(1.3,a.lat*DR_)),z:Math.min(camera.position.z,1.7)};touch();
}
var ctTab='list',ctSort='type',ctAsc=true;
citiesSortEl.value=ctSort;   /* default sorting: by type (main provinces first) */
var CT_RES={money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/>',mat:'<path d="M3 8l9-4 9 4v8l-9 4-9-4zM3 8l9 4 9-4M12 12v8"/>',rp:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>'};
/* hourly yield of one province: tax + what its production buildings make (level multiplier, conquest penalty) */
function ctYield(r){var pv=PROV[r],e=eff(r),o={money:provTax(r,me),mat:0,rp:0};pv.buildings.forEach(function(x){var b=bOf(x.t);if(b&&b.out)o[b.out]+=bRate(b,x.l)*e;});return o;}
function ctNum(v){return v>=1e4?(v/1e3).toFixed(1).replace(/\.0$/,'')+'k':v>=100?Math.round(v)+'':(Math.round(v*10)/10)+'';}
function ctChips(r){var y=ctYield(r);return ['money','mat','rp'].filter(function(k){return y[k]>0;}).map(function(k){return '<span class="cy '+k+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+CT_RES[k]+'</svg>+'+ctNum(y[k])+'</span>';}).join('');}
function ctSlots(r,dyn){
  var pv=PROV[r],h='';
  pv.buildings.forEach(function(o){var b=bOf(o.t),up=consOf(r,o.t),pr=o.q&&o.q.length?unitOf(o.q[0].u):null,k='k'+r+'-b'+o.t;
    h+='<button type="button" class="cs built'+(pr?' prod':'')+(up?' upg':'')+'" data-r="'+r+'" data-bt="'+o.t+'" data-open="1" title="'+esc(b.n)+(pr?' · '+esc(pr.n):'')+'">'+ico(o.t)+pips(o.l)+(up||pr?'<span class="pb"><u data-b="'+k+'"></u></span>':'')+'</button>';
    if(up)dynRow(dyn,k,1-up.left/up.tot,'');else if(pr)dynRow(dyn,k,o.p/pr.t,'');});
  pv.cons.forEach(function(c){if(c.to!==1)return;var b=bOf(c.t),k='k'+r+'-c'+c.t;
    h+='<button type="button" class="cs cons" data-r="'+r+'" data-bt="'+c.t+'" data-open="1" title="'+esc(b.n)+'">'+ico(c.t)+'<span class="pb"><u data-b="'+k+'"></u></span></button>';dynRow(dyn,k,1-c.left/c.tot,'');});
  for(var i=usedSlots(pv);i<pv.slots;i++)h+='<button type="button" class="cs empty" data-r="'+r+'" data-open="1" title="'+TX('Bina kur','Construct')+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M6 21V4M6 4h11l-3 4 3 4H6"/></svg></button>';
  return h;
}
function renderCities(force){
  if(phase!=='play'||me<0){return;}
  var list=OWNED[me].slice(),dyn=[],h='';
  list.sort(function(a,b){
    var n=WORLD.r[a].n.localeCompare(WORLD.r[b].n,LANG),m=(PROV[b].main?1:0)-(PROV[a].main?1:0),f=(PROV[b].slots-usedSlots(PROV[b]))-(PROV[a].slots-usedSlots(PROV[a]));
    var v=ctSort==='type'?(m||n):ctSort==='free'?(f||n):n;return ctAsc?v:-v;});
  var nq=0;
  if(ctTab==='list'){
    list.forEach(function(r){var pv=PROV[r];
      h+='<div class="cc'+(r===selIdx?' sel':'')+'" data-r="'+r+'" role="button" tabindex="0"><div class="cch"><span class="cn">'+esc(WORLD.r[r].n)+'</span><span class="ct'+(pv.main?' main':'')+'">'+(pv.main?TX('Ana','Main'):TX('Yan','Side'))+'</span><span class="cfree">'+usedSlots(pv)+'/'+pv.slots+'</span></div>'
        +'<div class="ccy">'+(ctChips(r)||'<span class="dim">'+TX('Üretim yok','No output')+'</span>')+'</div><div class="csg">'+ctSlots(r,dyn)+'</div></div>';
    });
    list.forEach(function(r){nq+=workOf(r,[],'x').length;});
  }else{
    list.forEach(function(r){var w=workOf(r,dyn,'k'+r+'-');nq+=w.length;
      if(w.length)h+='<div class="cq'+(r===selIdx?' sel':'')+'" data-r="'+r+'" role="button" tabindex="0"><div class="cqn">'+esc(WORLD.r[r].n)+'</div>'+w.map(function(x){return x.html;}).join('')+'</div>';});
    if(!h)h='<div class="cempty">'+TX('Aktif üretim veya inşaat yok.','No active production or construction.')+'</div>';
  }
  if(force||citiesSig!==ctTab+ctSort+ctAsc+h){citiesSig=ctTab+ctSort+ctAsc+h;var st=citiesList.scrollTop;citiesList.innerHTML=h;citiesList.scrollTop=st;}
  citiesN.textContent='('+list.length+')';queueN.textContent=nq?'('+nq+')':'';
  citiesEl.classList.toggle('qmode',ctTab==='queue');
  applyDyn(citiesList,dyn);
}
function ctPick(t){var r=+t.getAttribute('data-r');choose(r);flyProv(r);if(t.hasAttribute('data-open')){provOpen=true;provSig='';renderProv(true);renderBuild(true);renderTrade(true);}renderCities(true);}
citiesList.addEventListener('click',function(e){var t=e.target.closest('[data-open]')||e.target.closest('[data-r]');if(!t)return;ctPick(t);});
citiesList.addEventListener('keydown',function(e){if(e.key!=='Enter'&&e.key!==' ')return;var t=e.target.closest('.cc,.cq');if(!t||e.target!==t)return;e.preventDefault();ctPick(t);});
document.getElementById('citiesTabs').addEventListener('click',function(e){var t=e.target.closest('[data-ct]');if(!t)return;ctTab=t.getAttribute('data-ct');
  Array.prototype.forEach.call(this.querySelectorAll('[data-ct]'),function(b){var on=b===t;b.classList.toggle('on',on);b.setAttribute('aria-selected',on);});renderCities(true);});
citiesSortEl.addEventListener('change',function(){ctSort=this.value;renderCities(true);});
citiesDirEl.addEventListener('click',function(){ctAsc=!ctAsc;this.classList.toggle('desc',!ctAsc);this.title=ctAsc?'A→Z':'Z→A';renderCities(true);});
document.getElementById('citiesTab').addEventListener('click',function(){var on=!citiesEl.classList.contains('open');citiesEl.classList.toggle('open',on);document.body.classList.toggle('citiesOpen',on);this.setAttribute('aria-expanded',on);});
/* ---------- map controls ---------- */
function zoomBy(f){touch();fly={y:spin.rotation.y,x:pivot.rotation.x,z:Math.min(ZMAX,Math.max(ZMIN,camera.position.z*f))};}
document.getElementById('zIn').addEventListener('click',function(){zoomBy(1/1.45);this.blur();});
document.getElementById('zOut').addEventListener('click',function(){zoomBy(1.45);this.blur();});
document.getElementById('zFit').addEventListener('click',function(){if(phase==='play'&&me>=0)flyTo(me);this.blur();});
/* ---------- per-frame (throttled) ---------- */
function hudTick(){
  var now=performance.now();if(now-hudLast<200)return;hudLast=now;
  var play=phase==='play'&&me>=0;
  citiesEl.hidden=!play;
  if(!play){document.body.classList.remove('citiesOpen');chipMe=-2;return;}
  if(chipMe!==me){chipMe=me;var k=COLS&&COLS[me];meChip.style.background=k?'rgb('+k[0]+','+k[1]+','+k[2]+')':'#7a8a99';}
  renderProv(false);renderCities(false);
}
