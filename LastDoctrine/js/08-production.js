/* ---- production and construction system ----
   Level only increases a building's effect: output amount for production buildings, production speed for unit-producing buildings (x1 / x1.5 / x2) and the level of the produced troop (troop stats depend on type + level).
   Level and building count do not affect victory points. Values are PLACEHOLDERS (ECON.* and UNITS). */
var LVL_MULT=[1,1.5,2],UNIT_QUEUE=5,bTab='b';
/* construction / upgrade time per building and level: ECON.buildHours (07-time-economy.js, Appendix A.6) */
function bHours(id,lvl){var a=ECON.buildHours[id];return a[Math.min(Math.max(lvl,1),a.length)-1];}
function bRate(b,l){return b.rates?b.rates[Math.min(Math.max(l,1),b.rates.length)-1]:0;}
/* conquest yield penalty (balancing): ONE structure. penalty = max(0, start - step * wholeDaysElapsed); yield = 1 - penalty.
   start 50%, -10 points per full game day (stepwise, not continuous) -> gone after 5 days. Restarts on every change of hands. */
ECON.conquestPenalty={start:.5,stepPerDay:.1,days:5,dayHours:24};
/* unit catalogue: k = class, b = producing building, c = [Money, Material], man = manpower, t = production time at x1 speed (game hours)
   stats (Lv.1 values here; for Lv.2 and Lv.3 the LV_STAT multipliers or a per-type lvs:[...] are used, see unitStats): sp = speed (km/hour), hp = health (a single value per troop), ar = attack range (km), vr = sight range (km), fm = fire mode ('d' direct: only at a detected target, 'a' area damage: can also hit an unseen area, only range is required), tc = the unit's own target class, at = [attack power against the 7 target classes], df = [defence power against the 7 attacker classes] (order: TARGETS),
   mr = movement range (km) - only for aircraft and UAVs, not for helicopters or the rest. Speed (sp) values are tuned to the target travel time table (Türkiye's length is ~1500 km); the other values are PLACEHOLDERS. */
/* damage target classes (order of the at/df arrays). Missiles and buildings are not classes; aircraft on the ground take damage like infantry. */
var TARGETS=[{id:'infantry',n:'Piyade'},{id:'armor',n:'Zırhlı'},{id:'longrange',n:'Uzun menzilli'},{id:'heli',n:'Helikopter'},{id:'aircraft',n:'Uçak/İHA'},{id:'ship',n:'Gemi'},{id:'submarine',n:'Denizaltı'}];
/* AIR CONFIG (single place): reconnaissance time of an airplane (game hours) before it returns to base; bombing area radius (km); damage = attack x 100/(100+defense) */
var AIR_RECON_H=12,AIR_BOMB_R_KM=8,AIR_DEF_K=100; /* AIR_BOMB_R_KM / AIR_DEF_K: legacy fallbacks only; area radii = AOE_R, damage formula = cbDmg (04f-combat.js) */
var UNIT_CLASSES=[
  {id:'infantry',n:'Piyade',b:'barracks'},
  {id:'armor',n:'Zırhlı araçlar',b:'armor_factory'},
  {id:'longrange',n:'Uzun menzilli birimler',b:'armor_factory'},
  {id:'heli',n:'Helikopter',b:'airbase'},
  {id:'aircraft',n:'Uçak',b:'airbase'},
  {id:'navy',n:'Donanma',b:'port'}
];
var UNITS=[
  {id:'infantry',k:'infantry',tc:'infantry',fm:'d',rt:0,n:'Temel Piyade',c:[100,40],man:2,t:6,sp:12,hp:30,ar:10,vr:20,at:[3, 2.3, 3, 0, 0, 0, 0],df:[5.1, 3.9, 4, 0.8, 0.4, 3, 0]},
  {id:'mechanized',k:'infantry',tc:'infantry',fm:'d',rt:1,n:'Mekanize Piyade',c:[220,120],man:3,t:10,sp:20,hp:45,ar:12,vr:20,at:[3.5, 3, 3.5, 1, 0, 1, 0],df:[6, 5.5, 5, 1.5, 0.8, 4, 0]},
  {id:'air_assault',k:'infantry',tc:'infantry',fm:'d',rt:1,n:'Hava Hücum Piyadesi',c:[260,100],man:3,t:12,sp:40,hp:35,ar:10,vr:20,at:[3.2, 2.5, 3.2, 1.5, 0, 0, 0],df:[5, 3.8, 4, 0.8, 0.4, 3, 0]},
  {id:'special_forces',k:'infantry',tc:'infantry',fm:'d',rt:2,n:'Özel Kuvvetler',c:[400,150],man:2,t:16,sp:14,hp:35,ar:12,vr:50,at:[5, 3, 5, 1, 0, 0, 0],df:[6.5, 4.5, 4.5, 1, 0.5, 3, 0]},
  {id:'recon_vehicle',k:'armor',tc:'armor',fm:'d',rt:0,n:'Zırhlı Keşif Aracı',c:[250,150],man:1,t:10,sp:35,hp:30,ar:8,vr:60,at:[1.5, 1, 1.5, 0, 0, 0, 0],df:[3, 3, 3, 1, 0.8, 2, 0]},
  {id:'light_tank',k:'armor',tc:'armor',fm:'d',rt:1,n:'Hafif Tank',c:[400,300],man:2,t:14,sp:30,hp:50,ar:12,vr:20,at:[4, 2.5, 4, 1, 0, 1, 0],df:[4.5, 5, 5, 2, 1, 4, 0]},
  {id:'tank',k:'armor',tc:'armor',fm:'d',rt:2,n:'Ana Muharebe Tankı',c:[900,700],man:3,t:24,sp:25,hp:90,ar:15,vr:25,at:[5.5, 6, 5.5, 1.5, 0, 2, 0],df:[7, 9, 8, 3, 1.5, 6, 0]},
  {id:'tank_destroyer',k:'armor',tc:'armor',fm:'d',rt:1,n:'Tank Avcısı',c:[600,450],man:2,t:20,sp:25,hp:60,ar:15,vr:25,at:[2, 7.5, 2, 1.5, 0, 1.5, 0],df:[4.5, 6, 5, 2, 1, 4, 0]},
  {id:'howitzer',k:'longrange',tc:'longrange',fm:'a',rt:1,n:'Obüs',c:[700,500],man:2,t:20,sp:15,hp:30,ar:60,vr:15,at:[5, 4, 5, 0, 0, 0, 0],df:[2.5, 2.5, 3, 1, 0.5, 2, 0]},
  {id:'mlrs',k:'longrange',tc:'longrange',fm:'a',rt:2,n:'Çoklu Roketatar',c:[900,600],man:2,t:24,sp:18,hp:35,ar:100,vr:15,at:[6.5, 5, 6.5, 0, 0, 0, 0],df:[2.5, 2.5, 3, 1, 0.5, 2, 0]},
  {id:'air_defense',k:'longrange',tc:'longrange',fm:'d',rt:2,n:'Hava Savunma Sistemi',c:[1000,600],man:2,t:28,sp:18,hp:40,ar:150,vr:160,at:[0, 0, 0, 6, 7, 0, 0],df:[3, 3, 3.5, 1.5, 1.5, 2, 0]},
  {id:'missile_launcher',k:'longrange',tc:'longrange',fm:'a',rt:3,n:'Balistik / Hipersonik Füze Rampası',c:[2200,1200],man:3,t:48,sp:15,hp:35,ar:800,mn:50,vr:10,at:[9, 8, 9, 0, 0, 0, 0],df:[2, 2, 2.5, 1, 0.5, 2, 0],lvs:[{},{},{ar:1500}]},
  {id:'recon_heli',k:'heli',tc:'heli',fm:'d',rt:1,n:'Keşif Helikopteri',c:[600,300],man:1,t:16,sp:160,hp:25,ar:10,vr:80,at:[1, 0.5, 1, 1, 0, 0, 0],df:[1.5, 1, 1, 1.5, 1.5, 1, 0.5]},
  {id:'attack_heli',k:'heli',tc:'heli',fm:'d',rt:2,n:'Saldırı Helikopteri',c:[1400,800],man:2,t:30,sp:150,hp:50,ar:40,vr:40,at:[4.5, 6.5, 4.5, 3, 0, 3, 2],df:[2.5, 2, 1.5, 3, 2.5, 2, 0.5]},
  {id:'fighter',k:'aircraft',tc:'aircraft',fm:'d',rt:3,n:'Av Uçağı',c:[1800,900],man:2,t:36,sp:900,hp:45,ar:80,vr:100,at:[1.5, 1.5, 1.5, 6, 8, 2, 0],df:[1, 1, 1, 3, 5, 2, 0],mr:1500},
  {id:'ground_support',k:'aircraft',tc:'aircraft',fm:'a',bomb:1,rt:2,n:'Yer Destek Uçağı',c:[1500,800],man:2,t:32,sp:700,hp:45,ar:30,vr:60,at:[5.5, 6, 5.5, 2, 0, 2, 1.5],df:[1, 1, 1, 2.5, 4, 2, 0],mr:1200},
  {id:'bomber',k:'aircraft',tc:'aircraft',fm:'a',bomb:1,rt:3,n:'Stratejik Bombardıman Uçağı',c:[3000,1500],man:3,t:48,sp:600,hp:60,ar:20,vr:40,at:[8, 7, 8, 0, 0, 0, 0],df:[1, 1, 1, 2, 3.5, 2, 0],mr:2500},
  {id:'uav',k:'aircraft',tc:'aircraft',fm:'d',rt:1,n:'Silahlı İHA',c:[500,200],man:1,t:14,sp:250,hp:20,ar:25,vr:60,at:[2.5, 3, 2.5, 0, 1.5, 1.5, 0],df:[0.5, 0.5, 0.5, 1.5, 2.5, 1, 0],mr:4000},
  {id:'uav_unarmed',k:'aircraft',tc:'aircraft',fm:'d',rt:0,n:'Silahsız İHA',c:[300,100],man:1,t:10,sp:250,hp:15,ar:0,vr:120,at:[0, 0, 0, 0, 0, 0, 0],df:[0.5, 0.5, 0.5, 1.5, 2.5, 1, 0],mr:5000},
  {id:'frigate',k:'navy',tc:'ship',fm:'d',rt:2,n:'Fırkateyn',c:[1500,1200],man:3,t:36,sp:40,hp:80,ar:60,vr:80,at:[2.5, 2, 2.5, 3, 4, 5, 4],df:[2, 2, 2.5, 3, 3.5, 5, 4]},
  {id:'destroyer',k:'navy',tc:'ship',fm:'d',rt:3,n:'Muhrip',c:[2600,1800],man:4,t:48,sp:38,hp:120,ar:100,vr:100,at:[4, 3, 4, 4.5, 5.5, 7, 5],df:[3, 3, 3.5, 4.5, 5, 7, 5]},
  {id:'submarine',k:'navy',tc:'submarine',fm:'d',rt:3,n:'Denizaltı',c:[2400,1600],man:3,t:48,sp:30,hp:70,ar:60,vr:40,at:[0, 0, 0, 0, 0, 7.5, 7],df:[1, 1, 1, 1, 1, 4, 5]},
  {id:'transport_ship',free:1,k:'navy',tc:'ship',fm:'d',n:'Nakliye Gemisi',c:[0,0],man:0,t:0,sp:30,hp:60,ar:0,vr:40,at:[0, 0, 0, 0, 0, 0, 0],df:[1, 1, 1, 1.5, 2, 2, 2]}
];
UNITS.forEach(function(u){u.b=UNIT_CLASSES.find(function(c){return c.id===u.k;}).b;});
function unitClass(u){return UNIT_CLASSES.find(function(c){return c.id===u.k;}).n;}
/* range rules: ar = attack range (distance to target), vr = sight range (fog/recon only).
   direct fire: the target must be in range AND detected; area damage (missile, bombing): range alone is enough. */
function inAtkRange(u,distKm){return distKm<=u.ar;}
function inSightRange(u,distKm){return distKm<=u.vr;}
function canAttack(u,distKm,detected){return inAtkRange(u,distKm)&&!(u.mn&&distKm<u.mn)&&(u.fm==='a'||!!detected);}
function fireName(u){return u.fm==='a'?TX('Alan hasarı (görüş gerekmez)','Area damage (no sight needed)'):TX('Doğrudan ateş (tespit gerekir)','Direct fire (target must be detected)');}
function targetName(id){return TARGETS.find(function(t){return t.id===id;}).n;}
function dmgTxt(arr){return TARGETS.map(function(t,i){return t.n+' '+fmtKm(arr[i]);}).join(' · ');}
function fmtKm(v){return LANG==='tr'?String(v).replace('.',','):String(v);}
function statTxt(u){return TX('Hız ','Speed ')+fmtKm(u.sp)+TX(' km/s · Can ',' km/h · HP ')+u.hp+TX(' · Saldırı menzili ',' · Attack range ')+fmtKm(u.ar)+TX(' km · Görüş ',' km · Sight ')+fmtKm(u.vr)+' km · '+fireName(u)+TX(' · Hedef sınıfı ',' · Target class ')+targetName(u.tc)+(u.mn?TX(' · Asgari menzil ',' · Min range ')+fmtKm(u.mn)+' km':'')+(u.mr!=null?TX(' · Hareket menzili ',' · Movement range ')+fmtKm(u.mr)+' km':'');}
/* A.4: unit cost (Money, Materials) and production time at level 2 / 3 grow by x1.25 / x1.5 (health, attack and defence use the same factors, see LV_STAT in 04-units.js).
   Building level only changes the production SPEED (LVL_MULT x1 / x1.5 / x2) and the level of the troop produced. */
var LV_UNIT=[1,1.25,1.5];
function unitMult(l){return LV_UNIT[Math.min(Math.max(Math.floor(+l)||1,1),LV_UNIT.length)-1];}
var COST_K=1.35;   /* economy balance: every unit costs 35 % more */
function unitCost(u,l){var m=unitMult(l)*COST_K;return[Math.round(u.c[0]*m),Math.round(u.c[1]*m)];}
function unitTime(u,l){return u.t*unitMult(l);}
function queueLv(o,uid){return Math.min(Math.max(o.l,1),MAX_LVL);}   /* level of a troop ordered at building o (research limit added in 13-screens.js) */
var UNIT_BY=null;
function unitOf(id){if(!UNIT_BY){UNIT_BY={};UNITS.forEach(function(u){UNIT_BY[u.id]=u;});}return UNIT_BY[id];}
function unitsOfB(bid){return UNITS.filter(function(u){return u.b===bid&&!u.free;});} /* free units (transport ship, see 04e-transport.js) are never produced */
function lvlMult(l){return LVL_MULT[Math.min(Math.max(l,1),LVL_MULT.length)-1];}
function penOf(pv){var p=pv.pen,C=ECON.conquestPenalty;if(!p)return 0;return Math.max(0,C.start-C.stepPerDay*Math.floor((p.el||0)/C.dayHours+1e-9));}
function penLeft(pv){var C=ECON.conquestPenalty;return Math.max(0,C.days*C.dayHours-((pv.pen&&pv.pen.el)||0));}
function eff(r){return 1-penOf(PROV[r]);}
function usedSlots(pv){return pv.buildings.length+pv.cons.filter(function(c){return c.to===1;}).length;}
function consOf(r,id){var a=PROV[r].cons;for(var i=0;i<a.length;i++)if(a[i].t===id)return a[i];return null;}
function hrs(h){return h>=24?Math.floor(h/24)+TX('g ','d ')+Math.ceil(h%24)+TX('sa','h'):Math.ceil(h)+TX('sa','h');}
/* hourly income: tax plus what production buildings make (level multiplier, conquest penalty) */
function income(ci){var o={money:taxIncome(ci),mat:0,rp:0,man:0,cap:manCap(ci)};o.man=o.cap*MAN_REGEN;
  OWNED[ci].forEach(function(r){var e=eff(r);PROV[r].buildings.forEach(function(x){var b=BUILDINGS.find(function(q){return q.id===x.t;});if(b&&b.out)o[b.out]+=bRate(b,x.l)*e;});});return o;}
function bCost(b,lvl){var t=ECON.buildCost[b.id],c=lvl<=1?t.build:lvl===2?t.up2:t.up3;return[c[0],c[1]];}
function canPay(c){return ECO.money>=c[0]&&ECO.mat>=c[1];}
function bldOf(r,id){var a=PROV[r].buildings;for(var i=0;i<a.length;i++)if(a[i].t===id)return a[i];return null;}
function startCons(r,id,to){var T=bHours(id,to);PROV[r].cons.push({t:id,to:to,left:T,tot:T});}
function buildAt(r,id){
  var b=BUILDINGS.find(function(x){return x.id===id;});
  if(phase!=='play'||!b||r<0||OWNER[r]!==me||!allowed(r,b))return false;
  var pv=PROV[r];if(usedSlots(pv)>=pv.slots||bldOf(r,id)||consOf(r,id))return false;
  var c=bCost(b,1);if(!canPay(c))return false;
  ECO.money-=c[0];ECO.mat-=c[1];startCons(r,id,1);afterBld();return true;
}
function upgradeAt(r,id){
  var b=BUILDINGS.find(function(x){return x.id===id;}),o=b&&r>=0?bldOf(r,id):null;
  if(phase!=='play'||!o||OWNER[r]!==me||o.l>=MAX_LVL||consOf(r,id))return false;
  var c=bCost(b,o.l+1);if(!canPay(c))return false;
  ECO.money-=c[0];ECO.mat-=c[1];startCons(r,id,o.l+1);afterBld();return true;
}
/* queue a unit: paid up front, 5 slots per building, one unit in production at a time */
function queueUnit(r,bid,uid){
  var o=bldOf(r,bid),u=unitOf(uid);
  if(phase!=='play'||!o||!u||u.b!==bid||OWNER[r]!==me||o.q.length>=UNIT_QUEUE)return false;
  var lv=queueLv(o,uid),c=unitCost(u,lv);
  if(!canPay(c)||ECO.man<u.man)return false;
  ECO.money-=c[0];ECO.mat-=c[1];ECO.man-=u.man;o.q.push({u:uid,lv:lv,pc:c});if(o.q.length===1)o.p=0;afterBld();return true;
}
/* cancel a waiting (not yet started) unit: full refund */
function cancelUnit(r,bid,i){
  var o=bldOf(r,bid);if(!o||i<1||i>=o.q.length||OWNER[r]!==me)return false;
  var u=unitOf(o.q[i].u),pc=o.q[i].pc||u.c;ECO.money+=pc[0];ECO.mat+=pc[1];ECO.man=Math.min(manCap(me),ECO.man+u.man);o.q.splice(i,1);afterBld();return true;
}
/* advance construction, unit queues and conquest penalties by dh game hours */
function advanceProduction(dh){
  var ch=false;
  PROV.forEach(function(pv,r){
    if(pv.pen){pv.pen.el=(pv.pen.el||0)+dh;if(penOf(pv)<=0)pv.pen=null;}
    if(OWNER[r]!==me)return;
    for(var i=pv.cons.length-1;i>=0;i--){var c=pv.cons[i];c.left-=dh;
      if(c.left<=0){pv.cons.splice(i,1);if(c.to===1)pv.buildings.push({t:c.t,l:1,q:[],p:0});else{var o=bldOf(r,c.t);if(o)o.l=c.to;}ch=true;if(typeof juiceBump==='function')juiceBump(r,c.t);}}
    var e=eff(r);
    pv.buildings.forEach(function(o){
      if(!o.q.length)return;
      o.p+=dh*lvlMult(o.l)*e;
      while(o.q.length){var q0=o.q[0],u=unitOf(q0.u),need=unitTime(u,q0.lv);if(o.p<need)break;o.p-=need;o.q.shift();spawnAtRegion(r,u.id,q0.lv);ch=true;}
      if(!o.q.length)o.p=0;});
  });
  if(ch)afterBld();else updateProg();
}
function updateProg(){
  if(bmEl.hidden||selIdx<0)return;var pv=PROV[selIdx],i,el,k;
  var els=bmEl.querySelectorAll('[data-prog]');
  for(i=0;i<els.length;i++){el=els[i];k=el.getAttribute('data-prog').split(':');var txt='';
    if(k[0]==='c'||k[0]==='ct'){var c=consOf(selIdx,k[1]);if(c)txt=k[0]==='ct'?hrs(c.left):(c.to===1?TX('İnşaat: ','Construction: '):TX('Yükseltme: ','Upgrade: '))+hrs(c.left)+TX(' kaldı',' left');}
    else if(k[0]==='q'||k[0]==='qt'){var o=bldOf(selIdx,k[1]);if(o&&o.q.length){var u=unitOf(o.q[0].u),rem=hrs(Math.max(0,(unitTime(u,o.q[0].lv)-o.p)/(lvlMult(o.l)*eff(selIdx))));txt=k[0]==='qt'?rem:rem+TX(' kaldı',' left');}}
    else if(k[0]==='e'){var e=eff(selIdx);txt=pv.pen&&e<1?TX('Fetih cezası: verim %','Conquest penalty: efficiency %')+Math.round(e*100)+' ('+hrs(penLeft(pv))+')':'';}
    if(el.textContent!==txt)el.textContent=txt;}
  var bars=bmEl.querySelectorAll('[data-bar]');
  for(i=0;i<bars.length;i++){el=bars[i];k=el.getAttribute('data-bar').split(':');var p=0;
    if(k[0]==='c'){var cc=consOf(selIdx,k[1]);p=cc?1-cc.left/cc.tot:0;}
    else{var oo=bldOf(selIdx,k[1]);p=oo&&oo.q.length?oo.p/unitTime(unitOf(oo.q[0].u),oo.q[0].lv):0;}
    var w=pct(p).toFixed(1)+'%';if(el.style.width!==w)el.style.width=w;}
}
function afterBld(){resShown='';drawRes();renderBuild(true);}
function costTxt(c){return c[0]+TX(' Para + ',' Money + ')+c[1]+TX(' Malzeme',' Materials');}
function descOf(id){var b=BUILDINGS.find(function(x){return x.id===id;});return b.d+(b.out?' (+'+b.rates.join(' / +')+TX(' /saat · Sv.1 / Sv.2 / Sv.3)',' /h · Lv.1 / Lv.2 / Lv.3)'):unitsOfB(id).length?TX(' (üretim hızı ×1 / ×1,5 / ×2; üretilen birliğin seviyesi = bina seviyesi)',' (production speed ×1 / ×1.5 / ×2; unit level = building level)'):'');}
/* ---------- "Buildings & production" window (reference layout) ----------
   banner (province name) -> 3 status boxes (construction / mobilization / slots) -> class tabs -> requirement table (picture, name, cost, time, START).
   Tabs: Buildings | one per unit class (needs its building) | Economy (trade panel #trd moves in here for own provinces). */
var bmEl=document.getElementById('bm'),bmTitle=document.getElementById('bmTitle'),bmE=document.getElementById('bmE'),bmHeld=false,bmTitleSig='';
var BM_STAR='<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M12 2l2.9 6.6 7.1.6-5.4 4.7 1.6 7L12 17.2 5.8 20.9l1.6-7L2 9.2l7.1-.6z"/></svg>';
var BM_CLS_ICON={infantry:'infantry',armor:'tank',longrange:'howitzer',heli:'attack_heli',aircraft:'fighter',navy:'destroyer'};
var RQ_SVG={money:'<rect x="2" y="6" width="20" height="12" rx="2"/><circle cx="12" cy="12" r="3"/><path d="M6 9v.01M18 15v.01"/>',mat:'<path d="M3 8l9-4 9 4v8l-9 4-9-4zM3 8l9 4 9-4M12 12v8"/>',man:'<circle cx="12" cy="7" r="4"/><path d="M4 21c0-4 4-6 8-6s8 2 8 6"/>'};
var BM_ROMAN=['I','II','III'];
function bmSvg(path){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+path+'</svg>';}
function rqN(v){var t=v>=1000?(v/1000).toFixed(1)+'K':String(Math.round(v));return LANG==='tr'?t.replace('.',','):t;}
/* requirement list [[res, amount], ...]; an amount we cannot pay is shown red */
function rqHtml(list){return list.map(function(x){var have=x[0]==='money'?ECO.money:x[0]==='mat'?ECO.mat:ECO.man,nm=x[0]==='money'?TX('Para','Money'):x[0]==='mat'?TX('Malzeme','Materials'):TX('İnsan Gücü','Manpower');
  return '<span class="rq '+x[0]+(have<x[1]?' no':'')+'" title="'+nm+'">'+bmSvg(RQ_SVG[x[0]])+'<b>'+rqN(x[1])+'</b></span>';}).join('');}
function bmRow(x){
  return '<div class="bmr'+(x.cls?' '+x.cls:'')+'"><span class="bmInfo" title="'+esc(x.tip||'')+'"><i></i></span><span class="bmPic">'+x.pic+'</span>'
    +'<div class="bmNm"><span class="bmLvb">'+x.lv+'</span><div><b>'+esc(x.name)+'</b><small>'+esc(x.sub||'')+'</small></div></div>'
    +'<div class="bmReq">'+x.req+'</div><div class="bmTm">'+x.time+'</div><div class="bmAct">'+x.act+'</div></div>';
}
function bmBtn(label,act,dis,tip,cls){return '<button type="button" class="bmGo'+(cls?' '+cls:'')+'" data-do="'+act+'"'+(dis?' disabled':'')+(tip?' title="'+esc(tip)+'"':'')+'>'+label+'</button>';}
function bmTime(h,key){return '<span class="bmT"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" aria-hidden="true"><circle cx="12" cy="12" r="8.5"/><path d="M12 7v5l3 2"/></svg>'+(key?'<em data-prog="'+key+'"></em>':hrs(h))+'</span>';}
function bmPlace(own){var want=own?bmE:provDrawer;if(trdEl.parentNode!==want)want.appendChild(trdEl);}
function bmClose(){provOpen=false;provSig='';renderProv(true);renderBuild(true);renderTrade(true);}
function renderBuild(force){
  var r=selIdx,own=phase==='play'&&me>=0&&r>=0&&OWNER[r]===me&&!provEl.hidden;
  bmPlace(own);
  if(!own||!provOpen){bmEl.hidden=true;bldSig=null;return;}
  if(bmHeld&&!force)return;
  var pv=PROV[r],used=usedSlots(pv),free=pv.slots-used,i;
  var cur=UNIT_CLASSES.find(function(c){return c.id===bTab;});
  if(cur&&!bldOf(r,cur.b))bTab='b';
  if(bTab!=='b'&&bTab!=='e'&&!UNIT_CLASSES.some(function(c){return c.id===bTab;}))bTab='b';
  cur=UNIT_CLASSES.find(function(c){return c.id===bTab;});
  /* --- status boxes --- */
  var none=function(svg,t){return '<div class="bmNone">'+bmSvg(svg)+'<span>'+t+'</span></div>';};
  var consH=pv.cons.length?pv.cons.map(function(c){var b=bOf(c.t);
    return '<div class="bmIt"><span class="bmIc">'+ico(c.t)+'</span><div class="bmTx"><b>'+esc(b.n)+'</b><small>'+(c.to===1?TX('İnşaat','Construction'):TX('Yükseltme → Sv.','Upgrade → Lv.')+c.to)+' · <em data-prog="ct:'+c.t+'"></em></small><span class="pb"><u data-bar="c:'+c.t+'"></u></span></div></div>';}).join('')
    :none('<path d="M3 21h18M6 21V8l8-4v17M14 9h4v12M9 11v.01M9 15v.01"/>',TX('HİÇBİR ŞEY İNŞA EDİLMİYOR','NOTHING IS BEING CONSTRUCTED'));
  var mobH='';
  pv.buildings.forEach(function(o){if(!o.q.length)return;var u0=unitOf(o.q[0].u),chips='';
    for(i=1;i<o.q.length;i++)chips+='<button type="button" class="bmChip" data-do="cx:'+o.t+':'+i+'" title="'+esc(unitName(o.q[i].u,o.q[i].lv||1,me))+' · '+TX('İptal (tam iade)','Cancel (full refund)')+'">'+unitIcon(o.q[i].u)+'<s>×</s></button>';
    mobH+='<div class="bmIt"><span class="bmIc">'+unitIcon(u0.id)+'</span><div class="bmTx"><b>'+esc(unitName(u0.id,o.q[0].lv||1,me))+'</b><small>'+o.q.length+' / '+UNIT_QUEUE+' · <em data-prog="qt:'+o.t+'"></em></small><span class="pb"><u data-bar="q:'+o.t+'"></u></span>'+(chips?'<span class="bmChips">'+chips+'</span>':'')+'</div></div>';});
  if(!mobH)mobH=none('<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6zM9 12l2 2 4-4"/>',TX('HİÇBİR BİRLİK ÜRETİLMİYOR','NOTHING IS BEING MOBILIZED'));
  var sq='';for(i=0;i<pv.slots;i++)sq+='<i class="'+(i<used?'on':'')+'"></i>';
  var slotH='<div class="bmNone bmSl">'+bmSvg('<path d="M3 21V10l6 3V9l6 3V5h3v16zM7 21v-3M12 21v-3"/>')+'<span>'+TX('BİNA SLOTU ','BUILDING SLOTS ')+used+' / '+pv.slots+'</span><span class="bmSq">'+sq+'</span>'+(pv.pen?'<small data-prog="e:0"></small>':'')+'</div>';
  /* --- tabs --- */
  var tabs='<button type="button" data-tab="b" class="'+(bTab==='b'?'on':'')+'" title="'+TX('Binalar','Buildings')+'" aria-label="'+TX('Binalar','Buildings')+'">'+bmSvg('<path d="M3 21V10l6 3V9l6 3V5h3v16zM7 21v-3M12 21v-3"/>')+'</button>';
  UNIT_CLASSES.forEach(function(c){var nb=!bldOf(r,c.b);
    tabs+='<button type="button" data-tab="'+c.id+'" class="'+(bTab===c.id?'on':'')+'"'+(nb?' disabled':'')+' title="'+esc(c.n+(nb?' · '+bOf(c.b).n+TX(' gerekir',' required'):''))+'" aria-label="'+esc(c.n)+'">'+unitIcon(BM_CLS_ICON[c.id])+'</button>';});
  tabs+='<button type="button" data-tab="e" class="'+(bTab==='e'?'on':'')+'" title="'+TX('Ekonomi ve ticaret','Economy & trade')+'" aria-label="'+TX('Ekonomi ve ticaret','Economy & trade')+'">'+bmSvg(RQ_SVG.money)+'</button>';
  /* --- table rows --- */
  var rows='',noteNo=TX('Yetersiz kaynak','Not enough resources');
  if(bTab==='b'){
    BUILDINGS.forEach(function(b){
      if(!allowed(r,b))return;
      var o=bldOf(r,b.id),c=consOf(r,b.id),d=descOf(b.id);
      if(o){var max=o.l>=MAX_LVL,cost=max?null:bCost(b,o.l+1),ok=!max&&!c&&canPay(cost);
        rows+=bmRow({pic:ico(b.id),lv:BM_ROMAN[o.l-1],name:b.n,sub:d,tip:d,
          req:max?'<span class="bmDash">—</span>':rqHtml([['money',cost[0]],['mat',cost[1]]]),
          time:max?'<span class="bmDash">—</span>':c?bmTime(0,'ct:'+b.id)+'<span class="pb"><u data-bar="c:'+b.id+'"></u></span>':bmTime(bHours(b.id,o.l+1)),
          act:c?'<span class="bmSt">'+TX('YÜKSELTİLİYOR','UPGRADING')+'</span>':bmBtn(max?TX('MAKS.','MAX'):TX('YÜKSELT','UPGRADE'),'up:'+b.id,!ok,max?'':ok?'':noteNo,'up')});}
      else if(c){
        rows+=bmRow({cls:'cons',pic:ico(b.id),lv:BM_ROMAN[0],name:b.n,sub:d,tip:d,req:'',time:bmTime(0,'ct:'+b.id)+'<span class="pb"><u data-bar="c:'+b.id+'"></u></span>',act:'<span class="bmSt">'+TX('İNŞA EDİLİYOR','BUILDING')+'</span>'});}
      else{var c1=bCost(b,1),ok1=free>0&&canPay(c1);
        rows+=bmRow({pic:ico(b.id),lv:BM_ROMAN[0],name:b.n,sub:d,tip:d,req:rqHtml([['money',c1[0]],['mat',c1[1]]]),time:bmTime(bHours(b.id,1)),
          act:bmBtn(TX('BAŞLAT','START'),'bld:'+b.id,!ok1,free<=0?TX('Boş slot yok','No free slots'):ok1?'':noteNo)});}
    });
    if(!rows)rows='<div class="bmEmpty">'+TX('Bu eyalette kurulabilecek bina yok.','No buildings can be built in this province.')+'</div>';
  }else if(cur){
    var o2=bldOf(r,cur.b);
    unitsOfB(o2.t).filter(function(u){return u.k===cur.id;}).forEach(function(u){
      var lv=queueLv(o2,u.id),c=unitCost(u,lv),st=unitStats(u.id,o2.l),full=o2.q.length>=UNIT_QUEUE,ok=!full&&canPay(c)&&ECO.man>=u.man;
      var tip=u.n+' ('+unitClass(u)+')\n'+statTxt(st)+'\n'+TX('Saldırı: ','Attack: ')+dmgTxt(st.at)+'\n'+TX('Savunma: ','Defense: ')+dmgTxt(st.df);
      rows+=bmRow({pic:unitIcon(u.id),lv:BM_ROMAN[lv-1]||lv,name:unitName(u.id,lv,me),sub:statTxt(st),tip:tip,
        req:rqHtml([['money',c[0]],['mat',c[1]],['man',u.man]]),time:bmTime(unitTime(u,lv)/lvlMult(o2.l)),
        act:bmBtn(o2.q.length?TX('KUYRUĞA EKLE','QUEUE'):TX('BAŞLAT','START'),'unit:'+o2.t+':'+u.id,!ok,full?TX('Üretim kuyruğu dolu','Queue full'):ok?'':ECO.man<u.man&&canPay(c)?TX('Yetersiz insan gücü','Not enough manpower'):noteNo)});});
    if(!rows)rows='<div class="bmEmpty">'+TX('Bu binada üretilebilecek birim yok (araştırma gerekir).','Nothing to produce here yet (research required).')+'</div>';
  }
  var hd='<div class="bmHd"><div class="c1">'+(bTab==='b'?TX('BİNA','BUILDING'):TX('BİRLİK','UNIT'))+'</div><div>'+TX('GEREKSİNİMLER','REQUIREMENTS')+'</div><div>'+TX('TAMAMLANMA SÜRESİ','COMPLETION TIME')+'</div><div>'+TX('BAŞLAT','START')+'</div></div>';
  var html='<div class="bmTop"><div class="bmBox">'+consH+'</div><div class="bmBox">'+mobH+'</div><div class="bmBox wide">'+slotH+'</div></div>'
    +'<div class="rtabs bmTabs">'+tabs+'</div>'
    +(bTab==='e'?'':hd+'<div class="bmRows">'+rows+'</div>');
  /* --- paint (only when the markup changed; progress text/bars are updated in place by updateProg) --- */
  var ts=WORLD.r[r].n;if(ts!==bmTitleSig){bmTitleSig=ts;bmTitle.innerHTML='<span class="rdoc">'+BM_STAR+'</span>'+esc(ts);}
  bmEl.hidden=false;bmE.hidden=bTab!=='e';bmEl.classList.toggle('eco',bTab==='e');
  var sig=r+'|'+html;
  if(!force&&sig===bldSig){updateProg();return;}bldSig=sig;
  var sc=bldEl.querySelector('.bmRows'),st0=sc?sc.scrollTop:0;
  bldEl.innerHTML=html;
  sc=bldEl.querySelector('.bmRows');if(sc)sc.scrollTop=st0;
  updateProg();
}
/* clicks: tabs and action buttons. Re-rendering is frozen while the pointer is held so a click is never lost to a rebuild. */
bldEl.addEventListener('pointerdown',function(){bmHeld=true;});
['pointerup','pointercancel'].forEach(function(n){window.addEventListener(n,function(){setTimeout(function(){bmHeld=false;},0);},true);});
bldEl.addEventListener('click',function(e){
  var t=e.target.closest('[data-tab],[data-do]');if(!t||t.disabled)return;var r=selIdx;
  if(t.hasAttribute('data-tab')){bTab=t.getAttribute('data-tab');renderBuild(true);return;}
  var k=t.getAttribute('data-do').split(':');
  if(k[0]==='bld')buildAt(r,k[1]);else if(k[0]==='up')upgradeAt(r,k[1]);else if(k[0]==='unit')queueUnit(r,k[1],k[2]);else if(k[0]==='cx')cancelUnit(r,k[1],+k[2]);
});
document.getElementById('bmClose').addEventListener('click',bmClose);
bmEl.addEventListener('pointerdown',function(e){if(e.target===bmEl)bmClose();});
window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!bmEl.hidden&&setEl.hidden){bmClose();e.stopImmediatePropagation();}},true);
