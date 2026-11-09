/* ---------- screens: troop panel extras + stats (5), research (6), diplomacy (7), country pick (8), game menu (9) ---------- */
function scEl(tag,cls,html,parent){var e=document.createElement(tag);if(cls)e.className=cls;if(html!=null)e.innerHTML=html;if(parent)parent.appendChild(e);return e;}
function scClamp(v,a,b){return Math.max(a,Math.min(b,v));}
function scModal(id){var o=scEl('div','modal');o.id=id;o.hidden=true;var b=scEl('div','mbox',null,o),h=scEl('header','mh','<b></b><button type="button" class="mx" aria-label="x">×</button>',b),body=scEl('div','mb',null,b);
  h.querySelector('.mx').onclick=function(){scClose(o);};o.addEventListener('pointerdown',function(e){if(e.target===o)scClose(o);});document.body.appendChild(o);return{o:o,t:h.querySelector('b'),b:body};}
function scClose(o){o.hidden=true;if(o.id==='gmenu')scMenuPause(false);}
window.addEventListener('keydown',function(e){if(e.key==='Escape'){var o=document.querySelector('.modal:not([hidden])');if(o&&setEl.hidden){scClose(o);}}},true);
var SC_ICO={rs:'<path d="M9 3h6M10 3v6l-5 9a2 2 0 0 0 2 3h10a2 2 0 0 0 2-3l-5-9V3M8 15h8"/>',dp:'<circle cx="12" cy="12" r="9"/><path d="M3 12h18M12 3c3 3 3 15 0 18M12 3c-3 3-3 15 0 18"/>',st:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',mn:'<path d="M4 7h16M4 12h16M4 17h16"/>'};
var scSide=scEl('nav',null,null,document.body);scSide.id='sidebtns';scSide.hidden=true;
function scSideBtn(k,tip,fn){var b=scEl('button',null,'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+SC_ICO[k]+'</svg>',scSide);b.type='button';b._tip=tip;b.onclick=function(){fn();b.blur();};return b;}
/* ===== 6. research ===== (spec: Research System. Values = PLACEHOLDERS for balancing)
   22 units x 3 steps (L1 = unlock, L2, L3), each step an item {unit, level, hours, money, rp}; prerequisite = the previous level of the SAME unit.
   Cost tier is taken from the unit's production cost (Money+Material). Cost is paid up front. Slots: ECON.thresholds.research (shared table with trade, see 07). */
ECON.research={
  /* Appendix A.5: research tier of a unit = UNITS[].rt (0 Ucuz / 1 Orta / 2 Pahalı / 3 Çok pahalı); per tier [unlock, level 2, level 3] */
  names:['Ucuz','Orta','Pahalı','Çok pahalı'],
  money:[[200,300,450],[500,750,1100],[1200,1800,2600],[3000,4500,6500]],
  rp:[[100,150,225],[250,375,550],[600,900,1300],[1500,2250,3250]],
  hours:[[24,36,48],[48,72,96],[96,144,192],[168,240,336]],
  refund:.6                                      /* fixed share returned on cancel, floored */
};
/* starting technology: derived from the nation's tier (income group index 0..3, stands in for Appendix A.8) + manual 2024 inventories for the top 15 economies (+ Türkiye) */
var RS_IDS=['infantry','mechanized','air_assault','special_forces','recon_vehicle','light_tank','tank','tank_destroyer','howitzer','mlrs','air_defense','missile_launcher','recon_heli','attack_heli','fighter','ground_support','bomber','uav','uav_unarmed','frigate','destroyer','submarine'];
/* Appendix A.8: starting level by technology tier (1-3, from GDP) and research tier (0 Ucuz .. 3 Çok pahalı) */
var RS_START=[[1,0,0,0],[2,1,0,0],[3,2,1,0]];
ECON.techTier=[[1000000,3],[100000,2],[0,1]];   /* GDP (million $) -> technology tier; PLACEHOLDER thresholds (the spec derives the tier from Natural Earth GDP) */
var RS_TIER_CACHE={};
function rsTierTech(tier){if(RS_TIER_CACHE[tier])return RS_TIER_CACHE[tier];var t={};RS_IDS.forEach(function(u){var l=RS_START[tier-1][unitOf(u).rt|0];if(l>0)t[u]=l;});return RS_TIER_CACHE[tier]=t;}
function rsAll(l,o){var t={};RS_IDS.forEach(function(u){t[u]=l;});for(var k in o)t[k]=o[k];return t;}
var RS_MANUAL={
  'Amerika Birleşik Devletleri':rsAll(3,{light_tank:0,tank_destroyer:0,air_assault:2,uav_unarmed:3,recon_vehicle:2,mlrs:3}),
  'Çin Halk Cumhuriyeti':rsAll(2,{missile_launcher:3,destroyer:3,submarine:2,uav:3,bomber:2,tank:2,air_assault:1}),
  'Japonya':rsAll(2,{bomber:0,missile_launcher:0,attack_heli:2,special_forces:1,tank_destroyer:0,light_tank:0,uav:1}),
  'Almanya':rsAll(2,{bomber:0,missile_launcher:0,destroyer:0,ground_support:0,uav:1,attack_heli:2,light_tank:0,air_assault:1}),
  'Hindistan':rsAll(2,{missile_launcher:2,destroyer:2,ground_support:1,bomber:0,uav:1,tank:2,light_tank:1}),
  'Birleşik Krallık':rsAll(3,{light_tank:0,tank_destroyer:0,bomber:0,ground_support:0,mlrs:2,uav:2,air_assault:2,tank:2}),
  'Fransa':rsAll(3,{bomber:0,tank_destroyer:0,ground_support:2,mlrs:2,uav:2,air_assault:2,light_tank:2,missile_launcher:2}),
  'İtalya':rsAll(2,{bomber:0,missile_launcher:0,tank_destroyer:2,ground_support:0,attack_heli:2,light_tank:0,uav:1,submarine:2}),
  'Brezilya':rsAll(1,{bomber:0,missile_launcher:0,attack_heli:1,uav:0,ground_support:0,destroyer:0,special_forces:1,mlrs:1,air_assault:0,tank:1}),
  'Kanada':rsAll(2,{bomber:0,missile_launcher:0,ground_support:0,tank_destroyer:0,destroyer:0,light_tank:0,uav:1,air_assault:0,mlrs:0}),
  'Rusya':rsAll(2,{light_tank:1,missile_launcher:3,bomber:3,uav:2,uav_unarmed:2,air_defense:3,destroyer:1,tank:2,mlrs:3}),
  'Güney Kore':rsAll(2,{bomber:0,missile_launcher:2,ground_support:2,light_tank:0,uav:1,air_assault:1,tank:3,howitzer:3}),
  'Avustralya':rsAll(2,{bomber:0,missile_launcher:0,light_tank:0,tank_destroyer:0,ground_support:0,mlrs:1,uav:1,air_assault:0,destroyer:2}),
  'İspanya':rsAll(2,{bomber:0,missile_launcher:0,destroyer:0,ground_support:0,light_tank:0,tank_destroyer:0,uav:0,mlrs:0,air_assault:0}),
  'Meksika':rsAll(1,{bomber:0,missile_launcher:0,fighter:0,ground_support:0,destroyer:0,submarine:0,attack_heli:0,tank:0,tank_destroyer:0,mlrs:0,uav:0,air_defense:0,special_forces:1,air_assault:0}),
  'Türkiye':rsAll(2,{bomber:0,missile_launcher:2,destroyer:0,uav:3,uav_unarmed:3,tank:2,mlrs:2,tank_destroyer:2,ground_support:0,submarine:2,fighter:2,air_assault:1,attack_heli:2})
};
function rsTechOf(ci){
  var o=COUNTRIES[ci],t=RS_MANUAL[o&&o.n];if(t)return t;
  var g=o?o.g:0,T=ECON.techTier,tier=1;for(var i=0;i<T.length;i++)if(g>=T[i][0]){tier=T[i][1];break;}return rsTierTech(tier);
}
var RS={done:{},act:[],me:-1},rsTab='infantry',rsSig='';
/* units already known at the start count as researched; seeded lazily once per chosen country */
function rsEnsure(){
  if(phase!=='play'||me<0||RS.me===me)return;
  RS.me=me;RS.done['infantry:1']=true;   /* new game: only basic infantry is unlocked */
}
function rsHas(uid,l){rsEnsure();return !!RS.done[uid+':'+l];}
function rsLv(uid){var l=0;for(var i=1;i<=MAX_LVL;i++){if(rsHas(uid,i))l=i;else break;}return l;}
function rsUnlocked(uid){return rsLv(uid)>=1;}
function rsTier(uid){return unitOf(uid).rt|0;}
function rsItem(uid,l){var t=rsTier(uid),R=ECON.research;return{u:uid,l:l,money:R.money[t][l-1],rp:R.rp[t][l-1],h:R.hours[t][l-1]};}
function rsSlots(){updateLimits();return PERM.research||ECON.thresholds.research.base;}
function rsActive(uid,l){return RS.act.find(function(a){return a.u===uid&&a.l===l;});}
function rsCan(uid,l){return !rsHas(uid,l)&&!rsActive(uid,l)&&(l===1||rsHas(uid,l-1));}
function rsStart(uid,l){
  var it=rsItem(uid,l);
  if(phase!=='play'||!rsCan(uid,l)||RS.act.length>=rsSlots()||ECO.money<it.money||ECO.rp<it.rp)return false;
  ECO.money-=it.money;ECO.rp-=it.rp;RS.act.push({u:uid,l:l,left:it.h,tot:it.h,pm:it.money,pr:it.rp});resShown='';drawRes();rsRender(true);return true;
}
/* cancel: fixed 60% of the money and RP paid is refunded (floored), the rest is lost, regardless of progress; the slot is freed */
function rsCancel(i){
  var a=RS.act[i];if(!a||phase!=='play')return false;
  ECO.money+=Math.floor(a.pm*ECON.research.refund);ECO.rp+=Math.floor(a.pr*ECON.research.refund);
  RS.act.splice(i,1);resShown='';drawRes();rsRender(true);return true;
}
var _ap=advanceProduction;advanceProduction=function(dh){_ap(dh);var ch=false;
  for(var i=RS.act.length-1;i>=0;i--){var a=RS.act[i];a.left-=dh;if(a.left<=0){RS.done[a.u+':'+a.l]=true;RS.act.splice(i,1);ch=true;}}
  if(ch){bldSig=null;afterBld();}rsRender(ch);};
var _rw=resetWorld;resetWorld=function(){_rw();RS={done:{},act:[],me:-1};PASS={};};
var _uob=unitsOfB;unitsOfB=function(b){return _uob(b).filter(function(u){return phase!=='play'||rsUnlocked(u.id);});};
var _qu=queueUnit;queueUnit=function(r,bid,uid){if(!rsUnlocked(uid))return false;return _qu(r,bid,uid);};
queueLv=function(o,uid){return Math.min(Math.max(o.l,1),MAX_LVL,rsLv(uid)||1);};   /* the troop level is also limited by the researched level */
var rsM=scModal('research');
/* ---- research window (reference layout): doctrine header, icon class tabs, unit rows x 3 research steps, current researches + details on the right ---- */
var RS_CLS_ICON={infantry:'infantry',armor:'tank',longrange:'howitzer',heli:'attack_heli',aircraft:'fighter',navy:'destroyer'},rsSel='',rsStar='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.2 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/></svg>';
rsM.o.querySelector('.mbox').classList.add('rsx');
rsM.b.addEventListener('click',function(e){var t=e.target.closest('[data-rs],[data-rc]');if(!t)return;
  if(t.hasAttribute('data-rc')){rsCancel(+t.getAttribute('data-rc'));}else{var k=t.getAttribute('data-rs').split(':');rsStart(k[0],+k[1]);}});
/* BUG FIX: the open research window is re-rendered every 300 ms (money changes continuously), which replaced the buttons between mousedown and mouseup,
   so the 'click' was lost. Tabs and tiles act on pointerdown and re-rendering is frozen while the pointer is held. */
var rsHeld=false;
rsM.b.addEventListener('pointerdown',function(e){rsHeld=true;var t=e.target.closest('[data-tab],[data-sel]');if(!t)return;
  if(t.hasAttribute('data-tab'))rsTab=t.getAttribute('data-tab');else rsSel=t.getAttribute('data-sel');rsRender(true);});
['pointerup','pointercancel'].forEach(function(n){window.addEventListener(n,function(){setTimeout(function(){rsHeld=false;},0);},true);});
function scTabs(list,cur){return '<div class="tbs">'+list.map(function(c){return '<button type="button" data-tab="'+c.id+'" class="'+(c.id===cur?'on':'')+'">'+esc(c.n)+'</button>';}).join('')+'</div>';}
function rsTierName(t){return TX(ECON.research.names[t],['Cheap','Medium','Expensive','Very expensive'][t]);}
function rsTile(u,l,S){
  var has=rsHas(u.id,l),act=rsActive(u.id,l),can=rsCan(u.id,l),st=has?'done':act?'act':can?'can':'lock',key=u.id+':'+l;
  return '<div class="rcell'+(has?' ok':'')+'"><button type="button" class="rt '+st+(rsSel===key?' sel':'')+'" data-sel="'+key+'" title="'+esc(unitName(u.id,l,me))+'">'
    +'<span class="ri">'+unitIcon(u.id)+'</span><span class="rl">'+l+'</span>'+(has?'<span class="rk">✓</span>':'')
    +(act?'<span class="pb"><u style="width:'+Math.round(100*(1-act.left/act.tot))+'%"></u></span>':'')+'</button></div>';
}
function rsDetail(S){
  if(!rsSel)return '<div class="rdet empty">'+TX('DETAYLARI GÖRMEK İÇİN BİR ARAŞTIRMA SEÇ.','SELECT A RESEARCH TO VIEW DETAILS.')+'</div>';
  var k=rsSel.split(':'),u=unitOf(k[0]),l=+k[1];if(!u)return '';
  var it=rsItem(u.id,l),has=rsHas(u.id,l),act=rsActive(u.id,l),can=rsCan(u.id,l),st=unitStats(u.id,l),why='';
  if(!has&&!act){if(!can)why=TX('Önce önceki seviyeyi araştır.','Research the previous level first.');else if(RS.act.length>=S)why=TX('Boş araştırma yuvası yok.','No free research slot.');else if(ECO.money<it.money||ECO.rp<it.rp)why=TX('Yetersiz kaynak.','Not enough resources.');}
  var act2='';
  if(has)act2+='<div class="rdm ok">'+TX('Araştırıldı','Researched')+'</div>';
  else if(act)act2+='<div class="rdm">'+TX('Araştırılıyor: ','In progress: ')+hrs(act.left)+'</div>';
  else act2+=(why?'<div class="rdm bad">'+why+'</div>':'')+'<button type="button" class="rgo" data-rs="'+u.id+':'+l+'"'+(why?' disabled':'')+'>'+TX('Araştırmayı başlat','Start research')+'</button>';
  var h='<div class="rdet"><div class="rdt"><span class="ri">'+unitIcon(u.id)+'</span><div><b>'+esc(unitName(u.id,l,me))+'</b><small>'+esc(u.n)+' · '+(l===1?TX('Kilit aç','Unlock'):TX('Seviye ','Level ')+l)+'</small></div></div>'+act2
   +'<div class="rdr"><span>'+TX('Maliyet sınıfı','Cost tier')+'</span><b>'+rsTierName(rsTier(u.id))+'</b></div>'
   +'<div class="rdr"><span>'+TX('Para','Money')+'</span><b class="'+(ECO.money<it.money&&!has?'bad':'')+'">'+fmtN(it.money)+'</b></div>'
   +'<div class="rdr"><span>'+TX('Araştırma Puanı','Research Points')+'</span><b class="'+(ECO.rp<it.rp&&!has?'bad':'')+'">'+fmtN(it.rp)+'</b></div>'
   +'<div class="rdr"><span>'+TX('Süre','Time')+'</span><b>'+hrs(it.h)+'</b></div>'
   +'<div class="rdr"><span>'+TX('Can','HP')+'</span><b>'+fmtKm(st.hp)+'</b></div><div class="rdr"><span>'+TX('Hız (km/sa)','Speed (km/h)')+'</span><b>'+fmtKm(st.sp)+'</b></div><div class="rdr"><span>'+TX('Saldırı menzili (km)','Attack range (km)')+'</span><b>'+fmtKm(st.ar)+'</b></div>';
  return h+'</div>';
}
function rsRender(force){
  if(rsM.o.hidden||(rsHeld&&!force))return;
  var doc=me>=0?doctrineOf(me):'w';rsM.t.innerHTML='<span class="rdoc">'+rsStar+'</span>'+esc(TX('Araştırma','Research')+' | '+doctrineName(doc));
  rsM.o.querySelector('.mbox').setAttribute('data-doc',doc);
  var S=rsSlots(),nn=nextNeed('research'),ref=Math.round(ECON.research.refund*100),cur=UNIT_CLASSES.find(function(c){return c.id===rsTab;});
  var h='<div class="rtabs">'+UNIT_CLASSES.map(function(c){return '<button type="button" data-tab="'+c.id+'" class="'+(c.id===rsTab?'on':'')+'" title="'+esc(c.n)+'" aria-label="'+esc(c.n)+'">'+unitIcon(RS_CLS_ICON[c.id])+'</button>';}).join('')+'</div>'
   +'<div class="rsw"><div class="rsmain"><div class="rgrid"><div class="rhd"><div class="rname hd"><small>'+TX('YUVALAR','SLOTS')+'</small><span>['+TX(' ŞU AN: ',' CURRENT: ')+'<b>'+RS.act.length+'/'+S+'</b> ]</span>'+(nn?'<small class="nx">'+TX('sonraki: ','next: ')+nn+TX(' ana eyalet',' main prov.')+'</small>':'')+'</div>'
   +'<div class="rcol">'+TX('KİLİT AÇ','UNLOCK')+'</div><div class="rcol">'+TX('SEVİYE 2','LEVEL 2')+'</div><div class="rcol">'+TX('SEVİYE 3','LEVEL 3')+'</div></div><div class="rrows">';
  UNITS.filter(function(u){return u.k===rsTab&&!u.free;}).forEach(function(u){
    h+='<div class="rrow"><div class="rname"><b>'+esc(u.n)+'</b>'+unitIcon(u.id)+'</div>';
    for(var l=1;l<=MAX_LVL;l++)h+=rsTile(u,l,S);
    h+='</div>';});
  h+='</div></div></div><div class="rsa"><div class="rsh2">'+TX('GÜNCEL ARAŞTIRMALAR','CURRENT RESEARCHES')+'</div><div class="rsl">';
  for(var i=0;i<S;i++){var a=RS.act[i];h+=a?'<div class="rslot on"><div class="rst"><span class="ri">'+unitIcon(a.u)+'</span><div><b>'+esc(unitName(a.u,a.l,me))+'</b><small>'+(a.l===1?TX('Kilit','Unlock'):TX('Sv.','Lv.')+a.l)+' · '+hrs(a.left)+'</small></div></div><span class="pb"><u style="width:'+Math.round(100*(1-a.left/a.tot))+'%"></u></span><button type="button" data-rc="'+i+'" title="'+TX('İptal: harcananın %'+ref+'\'i iade edilir','Cancel: '+ref+'% of the cost is refunded')+'">'+TX('İptal','Cancel')+' (+'+fmtN(Math.floor(a.pm*ECON.research.refund))+' / +'+Math.floor(a.pr*ECON.research.refund)+' RP)</button></div>'
    :'<div class="rslot"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round">'+SC_ICO.rs+'</svg><span>'+TX('BOŞ ARAŞTIRMA YUVASI ','FREE RESEARCH SLOT ')+(i+1)+'</span></div>';}
  h+='</div>'+rsDetail(S)+'</div></div>';
  if(h!==rsSig||force){rsSig=h;var sc=rsM.b.querySelector('.rrows'),st=sc?sc.scrollTop:0;rsM.b.innerHTML=h;sc=rsM.b.querySelector('.rrows');if(sc)sc.scrollTop=st;}
}
scSideBtn('rs',TX('Araştırma','Research'),function(){rsM.o.hidden=false;rsRender(true);});
/* ===== 5. troop panel extras + stats screen ===== */
var stM=scModal('stats'),stTab='infantry',stLv=1,scMsg='',splitN=1;
stM.b.addEventListener('click',function(e){var t=e.target.closest('[data-tab],[data-lv]');if(!t)return;if(t.hasAttribute('data-tab'))stTab=t.getAttribute('data-tab');else stLv=+t.getAttribute('data-lv');stRender();});
function stRender(){
  stM.t.textContent=TX('Birlik istatistikleri','Unit statistics');
  var us=UNITS.filter(function(u){return u.k===stTab;}),S=us.map(function(u){return unitStats(u.id,stLv);});
  var h=scTabs(UNIT_CLASSES,stTab)+'<div class="tbs lv">'+[1,2,3].map(function(l){return '<button type="button" data-lv="'+l+'" class="'+(l===stLv?'on':'')+'">'+TX('Sv.','Lv.')+l+'</button>';}).join('')+'</div><div class="tw"><table><thead><tr><th></th>'+us.map(function(u){return '<th>'+esc(unitName(u.id,stLv,me))+'<br><small>'+esc(u.n)+'</small></th>';}).join('')+'</tr></thead><tbody>';
  function row(a,fn,cls){h+='<tr'+(cls?' class="'+cls+'"':'')+'><td>'+a+'</td>'+us.map(function(u,i){return '<td>'+fn(u,S[i])+'</td>';}).join('')+'</tr>';}
  row(TX('Maliyet (Para / Malzeme)','Cost (Money / Materials)'),function(u){if(u.free)return TX('Ücretsiz','Free');var c=unitCost(u,stLv);return c[0]+' / '+c[1];});
  row(TX('İnsan Gücü','Manpower'),function(u){return u.free?'–':u.man;});row(TX('Üretim süresi','Build time'),function(u){return u.free?'–':hrs(unitTime(u,stLv));});
  row(TX('Can','HP'),function(u,s){return fmtKm(s.hp);});row(TX('Hız (km/sa)','Speed (km/h)'),function(u,s){return fmtKm(s.sp);});
  row(TX('Saldırı menzili (km)','Attack range (km)'),function(u,s){return fmtKm(s.ar);});row(TX('Görüş (km)','Sight (km)'),function(u){return fmtKm(u.vr);});
  row(TX('Ateş türü','Fire mode'),function(u){return u.fm==='a'?TX('Alan','Area'):TX('Doğrudan','Direct');});
  h+='<tr class="sec"><td colspan="'+(us.length+1)+'">'+TX('Hasar (hedef sınıfına karşı)','Damage (vs target class)')+'</td></tr>';
  TARGETS.forEach(function(t,i){row(t.n,function(u,s){return s.at[i]?fmtKm(s.at[i]):'–';});});
  h+='<tr class="sec"><td colspan="'+(us.length+1)+'">'+TX('Savunma (saldıran sınıfa karşı)','Defense (vs attacker class)')+'</td></tr>';
  TARGETS.forEach(function(t,i){row(t.n,function(u,s){return fmtKm(s.df[i]);});});
  stM.b.innerHTML=h+'</tbody></table></div>';
}
function stOpen(uid){var u=uid&&unitOf(uid);if(u)stTab=u.k;stM.o.hidden=false;stRender();}
bLabel=function(m){var u=unitOf(m.uid);if(m.xship){xpLabel(m);return;}m.el.textContent=unitLabel(m);m.el.dataset.doc=doctrineOf(m.own);m.el.title=unitName(m.uid,m.lv,m.own)+' ('+u.n+') · '+doctrineName(doctrineOf(m.own))+TX(' · Seviye ',' · Level ')+m.lv+TX(' · bileşen ',' · components ')+(m.cp||1)+TX(' · can ',' · HP ')+fmtN(m.hp)+' / '+fmtN(m.max);
  if((m.cp||1)>=2){var b=document.createElement('i');b.className='cpb';b.textContent=m.cp;m.el.appendChild(b);}};
/* split: the new troop gets n components and floor(hp/cp*n) health, the original keeps the rest (total health preserved) */
function scSplitHp(m,n){var cp=m.cp||1,h=Math.floor(m.hp/cp*n+1e-9);return[h,m.hp-h];}
function scSplit(m,n){
  var cp=m.cp||1;if(m.dest||n<1||n>=cp)return;
  var id=makeTroop(m.uid,m.own,m.lon,m.lat,{lv:m.lv,mission:m.mission}),t=troopOf(id);if(!t)return;
  if(m.base)t.base={lon:m.base.lon,lat:m.base.lat};t.baseR=m.baseR;t.task=m.task;t.tgt=m.tgt;t.cont=m.cont;t.hold=m.hold;t.rtb=m.rtb;t.acd=m.acd;t.refit=m.refit;t.strand=m.strand;t.landR=m.landR;t.landOk=m.landOk;
  var h1=sOf(m).hp,hp=scSplitHp(m,n);
  t.cp=n;t.max=n*h1;t.hp=hp[0];m.cp=cp-n;m.max=m.cp*h1;m.hp=hp[1];
  scMsg=TX('Birlik bölündü.','Troop split.');bLabel(m);bLabel(t);fogDirty=true;
}
var _tp=troopPanel;troopPanel=function(force){
  _tp(force);var m=selU?troopOf(selU):null;if(!m||troopEl.hidden)return;
  if(troopEl.querySelector('.cpx'))return;
  var own=m.own===me&&phase==='play',cp=m.cp||1,ex=scEl('div','cpx',null,troopEl);
  scEl('div','cprow','<span>'+TX('Bileşen sayısı','Components')+'</span><b>'+cp+'</b>',ex);
  var ac=scEl('div','acts',null,ex);
  var sb=scEl('button',null,TX('İstatistik','Stats'),ac);sb.type='button';sb.onclick=function(){stOpen(m.uid);};
  if(own&&cp>=2&&m.dest)scEl('small',null,TX('Bölmek için birlik durmalı.','The troop must be stationary to split.'),ex);
  if(own&&cp>=2&&!m.dest){splitN=scClamp(splitN,1,cp-1);
    var sp=scEl('div','split',null,ex),lab=scEl('span',null,'',sp),sl=scEl('input',null,null,sp);sl.type='range';sl.min=1;sl.max=cp-1;sl.value=splitN;
    function pv(){var h=scSplitHp(m,splitN);lab.textContent=TX('Böl: ','Split: ')+splitN+' / '+(cp-splitN)+TX(' · can ',' · HP ')+fmtN(h[0])+' / '+fmtN(h[1]);}
    pv();sl.oninput=function(){splitN=+sl.value;pv();};
    var bb=scEl('button',null,TX('Böl','Split'),sp);bb.type='button';bb.onclick=function(){scSplit(m,splitN);troopSig='';troopPanel(true);};}
  if(scMsg)scEl('small',null,esc(scMsg),ex);
};
/* ===== 7. diplomacy ===== */
var PASS={},dpAid={res:'money',amt:500},dpSel=-1,dpMsg='',dpQ='',dpM=scModal('diplo'),dpSig='';
/* reliability (9.2, 14-diplomacy.js) as a percentage; other countries judge OUR reliability when we make an offer */
function dpTrust(c){return Math.round(reliab(c)*100);}
function dpSetRel(c,v){relSetTotal(c,v);}   /* kept for compatibility; the rules use relAddEv / relFloor (14-diplomacy.js) */
var dpCnt=null;   /* pending counter-offer {from,kind,c}: shown with Accept / Decline */
function dpKindName(k){return{trade:TX('ticaret anlaşması','trade agreement'),peace:TX('barış','peace'),pass:TX('askeri geçiş izni','military access'),ally:TX('ittifak','alliance')}[k];}
/* the other side agreed: carry the proposal out */
function dpApply(kind,c){
  var rel=relation(c);
  if(kind==='trade'){signTrade(c);dpMsg=TX('Ticaret anlaşması imzalandı.','Trade deal signed.');}
  else if(kind==='ally'){ALLY[c]=1;relAddEv(me,c,RELC.allyEv);fogDirty=true;dpMsg=TX('İttifak kuruldu.','Alliance formed.');}
  else if(kind==='pass'){PASS[c]=1;dpMsg=TX('Askeri geçiş izni verildi.','Military access granted.');}
  else if(kind==='peace'){setWar(c,false);relFloor(me,c,RELC.peaceFloor);var tb=dipTurnBack(c);dpMsg=TX('Barış yapıldı. Sınırlar değişmedi.','Peace made. Borders are unchanged.')+(tb?TX(' '+tb+' birlik sınırdan geri döndü.',' '+tb+' unit(s) turned back before the border.'):'');}
}
/* judge a proposal with the persuasion formula (9.3): accept / counter-offer / reject */
/* a proposal is not answered at once: it waits DP_DELAY game hours and is judged by dpProcess, which only runs while the game is NOT paused */
var DP_DELAY=3,DPQ=[];
function dpPropose(kind,c){
  if(DPQ.some(function(q){return q.kind===kind&&q.c===c;})){dpMsg=TX('Teklif zaten yanıt bekliyor.','This proposal is already awaiting a response.');return;}
  DPQ.push({kind:kind,c:c,due:tH+DP_DELAY});
  dpMsg=TX('Teklif gönderildi: '+COUNTRIES[c].n+' yanıt veriyor…','Proposal sent: '+COUNTRIES[c].n+' is considering…');
}
function dpProcess(){
  if(!DPQ.length||phase!=='play'||!tOn||tPaused)return;
  var due=DPQ.filter(function(q){return tH>=q.due;});if(!due.length)return;
  DPQ=DPQ.filter(function(q){return tH<q.due;});
  due.forEach(function(q){
    var keep=dpSel===q.c;
    if(DEAD[q.c]||!dipCan(q.kind,q.c)){if(keep)dpMsg=TX('Teklif artık geçerli değil.','The proposal is no longer valid.');return;}
    var old=dpMsg;dpDecide(q.kind,q.c);dpPendCnt=dpCnt||dpPendCnt;dpCnt=null;
    try{xpToast(dpMsg);}catch(e){}
    if(!keep)dpMsg=old;
  });
  tradeChanged();dpSig='';dpRender(true);
}
(function(){var tt=tickTime;tickTime=function(){tt();dpProcess();};})();
function dpDecide(kind,c){
  var r=dipPersuasion(kind,c),v=dipVerdict(r.p),pt=' ('+TX('ikna ','persuasion ')+Math.round(r.p)+')',no=TX('Teklif reddedildi','Offer refused');
  if(v==='accept')dpApply(kind,c);
  else if(v==='counter'){
    var alt=dipCounterFor(kind,c);
    if(alt){dpCnt={from:kind,kind:alt,c:c};dpMsg=COUNTRIES[c].n+TX(': '+dpKindName(kind)+' yerine '+dpKindName(alt)+' öneriyor'+pt+'.',' counters with a '+dpKindName(alt)+' instead of the '+dpKindName(kind)+pt+'.');}
    else dpMsg=no+TX(': karşı teklif yok'+pt+'.',': no counter-offer'+pt+'.');
  }else dpMsg=no+pt+'.';
}
function dpOffer(kind,c){
  var no=TX('Teklif reddedildi: ','Offer refused: ');dpMsg='';dpCnt=null;
  if(kind==='cnt_yes'||kind==='cnt_no'){
    var q=dpPendCnt;dpPendCnt=null;
    if(kind==='cnt_yes'&&q&&q.c===c&&dipCan(q.kind,c))dpApply(q.kind,c);
    else if(kind==='cnt_yes')dpMsg=TX('Karşı teklif artık geçerli değil.','The counter-offer is no longer available.');
    else dpMsg=TX('Karşı teklif reddedildi.','Counter-offer declined.');
  }else if(kind==='trade'){
    if(TRADE[c]){cancelTrade(c);dpMsg=TX('Ticaret anlaşması bitirildi.','Trade deal ended.');}
    else if(atWar(c))dpMsg=no+TX('savaştasınız.','you are at war.');
    else if(tradeCount()>=tradeLimit())dpMsg=TX('Anlaşma slotu dolu.','Deal slots are full.');
    else dpPropose('trade',c);
  }else if(kind==='ally'){
    if(ALLY[c]){delete ALLY[c];fogDirty=true;dpMsg=TX('İttifak bozuldu.','Alliance ended.');}
    else if(atWar(c))dpMsg=no+TX('savaştasınız.','you are at war.');
    else dpPropose('ally',c);
  }else if(kind==='pass'){
    if(PASS[c]){delete PASS[c];dpMsg=TX('Askeri geçiş izni geri alındı.','Military access revoked.');}
    else if(atWar(c))dpMsg=no+TX('savaştasınız.','you are at war.');
    else if(ALLY[c]){PASS[c]=1;dpMsg=TX('Askeri geçiş izni verildi.','Military access granted.');}   /* allies always grant access */
    else dpPropose('pass',c);
  }else if(kind==='peace'){
    dpPropose('peace',c);
  }else if(kind==='aid'){
    var ae=dipAid(c,dpAid.res,dpAid.amt);dpMsg=ae||TX('Yardım gönderildi: '+fmtN(dpAid.amt)+' '+(dpAid.res==='mat'?'malzeme':'para')+(dipAidGain?' · ilişki +'+dipAidGain:'')+'.','Aid sent: '+fmtN(dpAid.amt)+' '+(dpAid.res==='mat'?'supplies':'money')+(dipAidGain?' · relation +'+dipAidGain:'')+'.');
  }else if(kind==='war'){
    var al=!!ALLY[c];if(confirm(TX('Savaş ilan edilsin mi? Ticaret ve ittifak iptal olur.','Declare war? Trade and alliance will be cancelled.')+(al?TX('\n\nBir müttefike savaş ilan etmek güvenilirliğini −'+DIP.warOnAlly.toFixed(2)+' düşürür.','\n\nDeclaring war on an ally lowers your reliability by '+DIP.warOnAlly.toFixed(2)+'.'):''))){dipDeclareWar(c);dpMsg=al?TX('Savaş ilan edildi. Güvenilirlik −'+DIP.warOnAlly.toFixed(2)+'.','War declared. Reliability −'+DIP.warOnAlly.toFixed(2)+'.'):TX('Savaş ilan edildi.','War declared.');}
  }
  dpPendCnt=dpCnt;dpCnt=null;
  tradeChanged();dpSig='';dpRender(true);
}
var dpPendCnt=null;
(function(){var rw=resetWorld;resetWorld=function(){rw();DPQ=[];};})();   /* the counter-offer currently shown (survives re-renders until the next offer) */
dpM.b.addEventListener('click',function(e){var t=e.target.closest('[data-c],[data-o],[data-ar],[data-aa]');if(!t)return;if(t.hasAttribute('data-c')){dpSel=+t.getAttribute('data-c');dpMsg='';dpPendCnt=null;}else if(t.hasAttribute('data-ar')){dpAid.res=t.getAttribute('data-ar');}else if(t.hasAttribute('data-aa')){dpAid.amt=+t.getAttribute('data-aa');}else dpOffer(t.getAttribute('data-o'),dpSel);dpSig='';dpRender(true);});
dpM.b.addEventListener('input',function(e){if(e.target.id==='dpQ'){dpQ=e.target.value;dpSig='';dpRender(true);var q=document.getElementById('dpQ');q.focus();q.setSelectionRange(dpQ.length,dpQ.length);}});
function dpRender(force){
  if(dpM.o.hidden||phase!=='play')return;dpM.t.textContent=TX('Diplomasi','Diplomacy');
  var q=dpQ.toLocaleLowerCase(LANG),list=PLAY.filter(function(i){return i!==me&&!DEAD[i]&&OWNED[i].length&&(!q||COUNTRIES[i].n.toLocaleLowerCase(LANG).indexOf(q)>=0);});
  var h='<div class="dpw"><div class="dpl"><input id="dpQ" type="search" value="'+esc(dpQ)+'" placeholder="'+TX('Ülke ara…','Search country…')+'"><div class="dpr">';
  list.forEach(function(i){var rel=relation(i),b=(atWar(i)?'<em class="w">'+TX('Savaş','War')+'</em>':'')+(ALLY[i]?'<em class="a">'+TX('Müttefik','Ally')+'</em>':'')+(TRADE[i]?'<em>'+TX('Ticaret','Trade')+'</em>':'')+(PASS[i]?'<em>'+TX('Geçiş','Pass')+'</em>':'');
    h+='<button type="button" data-c="'+i+'" class="'+(i===dpSel?'on':'')+'"><span class="cn">'+esc(COUNTRIES[i].n)+'</span><span class="rl '+(rel<0?'neg':'')+'">'+rel+'</span><span class="tr">'+dpTrust(i)+'%</span><span class="bg">'+b+'</span></button>';});
  h+='</div></div><div class="dpd">';
  if(dpSel<0||dpSel===me||DEAD[dpSel])h+='<p class="dim">'+TX('Soldan bir ülke seç.','Pick a country from the list.')+'</p>';
  else{var c=dpSel,rel=relation(c),war=atWar(c);
    h+='<h3>'+esc(COUNTRIES[c].n)+'</h3><div class="ir"><span>'+TX('İlişki','Relation')+'</span><b>'+rel+'</b></div><div class="pb"><u style="width:'+(rel+RELC.max)+'%"></u></div><div class="ir"><span>'+TX('Güvenilirlik (karşı taraf)','Reliability (them)')+'</span><b>'+reliTxt(c)+'</b></div><div class="pb"><u style="width:'+dpTrust(c)+'%"></u></div><div class="ir"><span>'+TX('Güvenilirliğin','Your reliability')+'</span><b>'+reliTxt(me)+'</b></div><div class="pb"><u style="width:'+Math.round(reliab(me)*100)+'%"></u></div>'
      +'<div class="ir"><span>'+TX('Anlaşma slotu','Deal slots')+'</span><b>'+tradeCount()+' / '+tradeLimit()+'</b></div>'+dpPersHtml(c)+'<h4>'+TX('Teklif gönder','Send offer')+'</h4><div class="offs">'
      +(war?'<button type="button" data-o="peace">'+TX('Barış teklif et','Propose peace')+'</button>':'<button type="button" data-o="trade">'+(TRADE[c]?TX('Ticareti bitir','End trade deal'):TX('Ticaret anlaşması','Trade deal'))+'</button><button type="button" data-o="ally">'+(ALLY[c]?TX('İttifakı bitir','End alliance'):TX('İttifak teklifi','Alliance'))+'</button><button type="button" data-o="pass">'+(PASS[c]?TX('Geçiş iznini geri al','Revoke passage'):TX('Askeri geçiş izni','Military passage'))+'</button><button type="button" class="red" data-o="war">'+TX('Savaş ilan et','Declare war')+'</button>')
      +'</div>'+dpCntHtml(c)+(war?'':dpAidHtml(c))+(dpMsg?'<p class="msg">'+esc(dpMsg)+'</p>':'');}
  h+='</div></div>';
  if(force||h!==dpSig){dpSig=h;dpM.b.innerHTML=h;}
}
/* persuasion preview (9.3): the score each proposal would get now (>= 0 accepted, -25..0 counter-offer, below -25 refused) */
function dpPersHtml(c){
  var ks=atWar(c)?['peace']:['trade','pass','ally'],nm={trade:TX('Ticaret','Trade'),peace:TX('Barış','Peace'),pass:TX('Geçiş','Access'),ally:TX('İttifak','Alliance')},r0=dipPersuasion(ks[0],c);
  var t=ks.map(function(k){return nm[k]+' '+Math.round(dipPersuasion(k,c).p);}).join(' · ');
  return '<div class="ir"><span>'+TX('İkna puanı','Persuasion')+'</span><b>'+t+'</b></div><div class="ir"><span>'+TX('Askeri güç payın','Your military share')+'</span><b>'+Math.round(r0.ms*100)+'%'+(r0.ce?' · '+TX('ortak düşman +','common enemy +')+r0.ce:'')+'</b></div>';
}
function dpCntHtml(c){
  var q=dpPendCnt;if(!q||q.c!==c)return '';
  return '<div class="offs"><button type="button" data-o="cnt_yes">'+TX('Kabul et: ','Accept: ')+dpKindName(q.kind)+'</button><button type="button" class="red" data-o="cnt_no">'+TX('Reddet','Decline')+'</button></div>';
}
function dpAidHtml(c){
  var h='<h4>'+TX('Yardım','Aid')+'</h4><div class="offs aid"><button type="button" data-ar="money" class="'+(dpAid.res==='money'?'on':'')+'">'+TX('Para','Money')+'</button><button type="button" data-ar="mat" class="'+(dpAid.res==='mat'?'on':'')+'">'+TX('Malzeme','Supplies')+'</button></div><div class="offs aid">';
  [100,500,1000].forEach(function(a){h+='<button type="button" data-aa="'+a+'" class="'+(dpAid.amt===a?'on':'')+'">'+a+'</button>';});
  return h+'</div><div class="offs"><button type="button" data-o="aid">'+TX('Yardım gönder','Send aid')+'</button></div>';
}
scSideBtn('dp',TX('Diplomasi','Diplomacy'),function(){dpM.o.hidden=false;dpRender(true);});
/* military passage warning, border crossing, peace turn-back, reliability and aid: see 14-diplomacy.js */
/* ===== 8. country pick ===== */
var pk=scEl('div',null,null,document.body);pk.id='pick';
pk.innerHTML='<div class="pkl"><h2></h2><input id="pkQ" type="search" autocomplete="off"><div id="pkList"></div><button type="button" id="pkRnd"></button></div><div class="pkd" id="pkD"></div>';
var pkQ=document.getElementById('pkQ'),pkList=document.getElementById('pkList'),pkD=document.getElementById('pkD'),pkRnd=document.getElementById('pkRnd');
function strategyOf(ci){var c=COUNTRIES[ci],g=incomeGroup(ci),sz=WORLD.c[ci].z||0;
  if(g.k>=1&&c.p<80e6)return{n:TX('Teknoloji ve Ekonomi','Technology & Economy'),d:TX('Yüksek gelir, küçük ama nitelikli ordu: Para bol, İnsan Gücü kısıtlı.','High income, small quality force: plenty of Money, limited Manpower.')};
  if(c.p>=100e6&&g.k<=.75)return{n:TX('Kitle Seferberliği','Mass Mobilization'),d:TX('Geniş nüfus: yüksek İnsan Gücü, ancak sınırlı gelir.','Large population: high Manpower, limited income.')};
  if(sz>=2)return{n:TX('Derinlik Savunması','Defence in Depth'),d:TX('Geniş toprak: çok eyalet ve bina slotu, uzun hatlar.','Vast territory: many provinces and building slots, long supply lines.')};
  return{n:TX('Dengeli Doktrin','Balanced Doctrine'),d:TX('Belirgin bir üstünlüğü ya da zaafı olmayan dengeli yapı.','A balanced structure with no marked strength or weakness.')};}
function pkRender(){
  pk.querySelector('h2').textContent=TX('Ülke seç','Choose a country');pkQ.placeholder=TX('Ülke ara…','Search country…');pkRnd.textContent=TX('Rastgele ülke','Random country');
  var q=pkQ.value.trim().toLocaleLowerCase(LANG),h='';
  PLAY.forEach(function(i){if(q&&COUNTRIES[i].n.toLocaleLowerCase(LANG).indexOf(q)<0)return;h+='<button type="button" data-i="'+i+'" class="'+(i===pend?'on':'')+'">'+esc(COUNTRIES[i].n)+'</button>';});
  if(pkList._h!==h){pkList._h=h;pkList.innerHTML=h;}
  if(pend<0){pkD.innerHTML='<p class="dim">'+TX('Listeden ya da haritadan bir ülke seç.','Pick a country from the list or the map.')+'</p>';return;}
  var c=COUNTRIES[pend],nm=0;REG_OF[pend].forEach(function(r){if(PROV[r].main)nm++;});var d=strategyOf(pend),g=incomeGroup(pend),sz=(LANG==='tr'?SIZE_NAME:SIZE_EN)[WORLD.c[pend].z||0];
  pkD.innerHTML='<h2>'+esc(c.n)+'</h2><div class="ir"><span>'+TX('Kıta','Continent')+'</span><b>'+esc(contName(c.c))+'</b></div><div class="ir"><span>'+TX('Nüfus','Population')+'</span><b>'+fmtPop(c.p)+'</b></div><div class="ir"><span>'+TX('GSYİH','GDP')+'</span><b>'+fmtGdp(c.g)+'</b></div><div class="ir"><span>'+TX('Gelir grubu','Income group')+'</span><b>'+esc(g.name)+'</b></div><div class="ir"><span>'+TX('Boyut','Size')+'</span><b>'+sz+'</b></div><div class="ir"><span>'+TX('Ana / yan eyalet','Main / side')+'</span><b>'+nm+' / '+(REG_OF[pend].length-nm)+'</b></div>'
   +'<h4>'+TX('Ülke tanımı','Description')+'</h4><p>'+TX(esc(contName(c.c))+' kıtasında, '+esc(g.name.toLocaleLowerCase('tr'))+' bir ülke. '+nm+' ana ve '+(REG_OF[pend].length-nm)+' yan eyaletten oluşuyor.',esc(c.n)+' is a '+esc(g.name.toLowerCase())+' country in '+esc(contName(c.c))+', made up of '+nm+' main and '+(REG_OF[pend].length-nm)+' side provinces.')+'</p>'
   +'<h4>'+TX('Doktrin','Doctrine')+': '+esc(d.n)+'</h4><p>'+esc(d.d)+'</p><button type="button" id="pkGo">'+TX('Bu ülkeyle başla','Start with this country')+'</button>';
  document.getElementById('pkGo').onclick=function(){goBtn.click();};
}
pkList.addEventListener('click',function(e){var t=e.target.closest('[data-i]');if(t)pickFromList(+t.getAttribute('data-i'));});
pkQ.addEventListener('input',pkRender);
pkRnd.addEventListener('click',function(){pickFromList(PLAY[Math.floor(Math.random()*PLAY.length)]);});
var _pc=pickCountry;pickCountry=function(ri){_pc(ri);pkRender();};
pkRender();
/* ===== 9. game menu: save / load / settings ===== */
var gmM=scModal('gmenu'),gmMsg='',gmWasPaused=false;
function scMenuPause(on){if(on){gmWasPaused=tPaused;if(!tPaused&&tOn)togglePause();}else if(!gmWasPaused&&tPaused&&tOn)togglePause();}
function snapGame(){
  var own={},pv={};OWNER.forEach(function(o,r){if(o!==WORLD.r[r].c)own[r]=o;});
  PROV.forEach(function(p,r){if(p.buildings.length||p.cons.length||p.pen)pv[r]={b:p.buildings,c:p.cons,pen:p.pen};});
  return{v:1,ts:Date.now(),me:me,tH:tH,tWeek:tWeek,speed:tSpeed,eco:{money:ECO.money,mat:ECO.mat,rp:ECO.rp,man:ECO.man},own:own,prov:pv,trade:TRADE,war:WAR,rel:REL,rv:2,aidm:AIDM,ally:ALLY,perm:PERM,pass:PASS,reli:RELIAB,aidt:AIDT,duty:DUTY,rs:RS,
    units:UNITS_ON.map(function(m){return{uid:m.uid,lv:m.lv,own:m.own,lon:m.lon,lat:m.lat,hp:m.hp,max:m.max,cp:m.cp||1,mission:m.mission,dest:m.dest,path:m.path,base:m.base,baseR:m.baseR,task:m.task,tgt:m.tgt,cont:m.cont,hold:m.hold,rtb:m.rtb,acd:m.acd,refit:m.refit,strand:m.strand,eng:m.eng,landR:m.landR,landOk:m.landOk,xp:m.xp,xship:m.xship,cargo:m.cargo,xkey:m.xkey,xt:m.xt,xland:m.xland,xarrived:m.xarrived,xhold:m.xhold,auto:m.auto,fireAt:m.fireAt};})};}
function saveGame(s){try{localStorage.setItem('ld_save_'+s,JSON.stringify(snapGame()));gmMsg=TX('Kaydedildi.','Saved.');}catch(e){gmMsg=TX('Kaydedilemedi.','Could not save.');}}
function loadGame(s){
  var d;try{d=JSON.parse(localStorage.getItem('ld_save_'+s));}catch(e){}
  if(!d||!playable(d.me)){gmMsg=TX('Kayıt bulunamadı.','No save found.');return;}
  if(phase==='play')document.getElementById('meChange').click();
  pend=d.me;goBtn.click();if(phase!=='play')return;
  Object.keys(d.own).forEach(function(r){transferProvince(+r,d.own[r]);});
  Object.keys(d.prov).forEach(function(r){var p=PROV[r],q=d.prov[r];p.buildings=q.b;p.cons=q.c;p.pen=q.pen?{el:q.pen.el!=null?q.pen.el:(q.pen.tot-q.pen.left)/q.pen.tot*ECON.conquestPenalty.days*ECON.conquestPenalty.dayHours}:null;});
  ECO.money=d.eco.money;ECO.mat=d.eco.mat;ECO.rp=d.eco.rp;ECO.man=d.eco.man;TRADE=d.trade;WAR=d.war;REL=(d.rv>=2?d.rel:relMigrate(d.rel,d.me))||{};AIDM=d.aidm||{};ALLY=d.ally;PERM=d.perm;PASS=d.pass||{};RELIAB=d.reli||{};AIDT=d.aidt||{};DUTY=d.duty||{};RS=d.rs||{done:{},act:[]};
  tH=d.tH;tWeek=d.tWeek;tSpeed=d.speed||1;tPaused=true;tShown=-1;
  unitsClear();d.units.forEach(function(u){var id=makeTroop(u.uid,u.own,u.lon,u.lat,{lv:u.lv,mission:u.mission}),t=troopOf(id);if(!t)return;t.lon=u.lon;t.lat=u.lat;t.hp=u.hp;t.max=u.max;t.cp=u.cp;t.dest=u.dest;t.path=u.path;if(u.base)t.base=u.base;if(u.baseR!==undefined)t.baseR=u.baseR;t.task=u.task;t.tgt=u.tgt;t.cont=u.cont;t.hold=u.hold;t.rtb=u.rtb;t.acd=u.acd;t.refit=u.refit;t.strand=u.strand;t.eng=u.eng;t.landR=u.landR;t.landOk=u.landOk;if(u.auto!==undefined&&u.auto!==null)t.auto=u.auto;if(u.fireAt)t.fireAt=u.fireAt;if(u.xp)t.xp=u.xp;if(u.xship){t.xship=u.xship;t.cargo=u.cargo||[];t.xkey=u.xkey;t.xt=u.xt;t.xland=u.xland;t.xarrived=u.xarrived;t.xhold=u.xhold;}bLabel(t);});
  resShown='';bldSig=null;trdSig=null;drawRes();drawClock();syncSpd();refreshOwn();chooseRegion(-1);fogDirty=true;gmMsg=TX('Yüklendi (duraklatıldı).','Loaded (paused).');
}
function gmRender(){
  gmM.t.textContent=TX('Oyun menüsü','Game menu');var play=phase==='play'&&me>=0,h='<div class="gm">';
  [1,2,3].forEach(function(s){var d=null;try{d=JSON.parse(localStorage.getItem('ld_save_'+s));}catch(e){}
    var info=d?esc(COUNTRIES[d.me].n)+' · '+new Date(Date.UTC(2024,0,1)+Math.floor(d.tH)*3600000).toISOString().slice(0,10)+' · '+new Date(d.ts).toLocaleString(LOCALE()):TX('Boş','Empty');
    h+='<div class="gms"><b>'+TX('Yuva ','Slot ')+s+'</b><span>'+info+'</span><button type="button" data-sv="'+s+'"'+(play?'':' disabled')+'>'+TX('Kaydet','Save')+'</button><button type="button" data-ld="'+s+'"'+(d?'':' disabled')+'>'+TX('Yükle','Load')+'</button></div>';});
  h+='<div class="offs"><button type="button" data-g="set">'+TX('Ayarlar','Settings')+'</button>'+(play?'<button type="button" data-g="main">'+TX('Ülke seçimine dön','Back to country select')+'</button>':'')+'<button type="button" data-g="close">'+TX('Devam et','Resume')+'</button></div>'+(gmMsg?'<p class="msg">'+esc(gmMsg)+'</p>':'')+'</div>';
  gmM.b.innerHTML=h;
}
gmM.b.addEventListener('click',function(e){var t=e.target.closest('button');if(!t)return;
  if(t.hasAttribute('data-sv'))saveGame(+t.getAttribute('data-sv'));else if(t.hasAttribute('data-ld')){loadGame(+t.getAttribute('data-ld'));if(phase==='play'){gmM.o.hidden=true;return;}}
  else{var g=t.getAttribute('data-g');if(g==='set'){toggleSettings(true);return;}if(g==='main'){gmM.o.hidden=true;document.getElementById('meChange').click();return;}if(g==='close'){scClose(gmM.o);return;}}
  gmRender();});
function gmOpen(){gmMsg='';scMenuPause(true);gmM.o.hidden=false;gmRender();}
scSideBtn('mn',TX('Menü','Menu'),gmOpen);
var gmB=document.createElement('button');
/* sync: side buttons visible in play, pick screen in select, live refresh of open screens */
setInterval(function(){
  var play=phase==='play'&&me>=0;scSide.hidden=!play;document.body.classList.toggle('selecting',phase==='select');
  Array.prototype.forEach.call(scSide.children,function(b){b.title=b._tip;b.setAttribute('aria-label',b._tip);});
  if(!play){['research','diplo','stats'].forEach(function(id){document.getElementById(id).hidden=true;});}
  rsRender();dpRender();
},300);
/* the select-phase menu entry: settings button already exists; open the game menu with M */
window.addEventListener('keydown',function(e){if(e.key==='m'&&!/INPUT/.test(e.target.tagName)&&phase==='play')gmOpen();});
airInstall(); /* Air Base loss handling wraps transferProvince */
