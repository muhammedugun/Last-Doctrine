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
  {id:'missile_launcher',k:'longrange',tc:'longrange',fm:'a',rt:3,n:'Balistik / Hipersonik Füze Rampası',c:[2200,1200],man:3,t:48,sp:15,hp:35,ar:800,vr:10,at:[9, 8, 9, 0, 0, 0, 0],df:[2, 2, 2.5, 1, 0.5, 2, 0],lvs:[{},{},{ar:1500}]},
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
function canAttack(u,distKm,detected){return inAtkRange(u,distKm)&&(u.fm==='a'||!!detected);}
function fireName(u){return u.fm==='a'?TX('Alan hasarı (görüş gerekmez)','Area damage (no sight needed)'):TX('Doğrudan ateş (tespit gerekir)','Direct fire (target must be detected)');}
function targetName(id){return TARGETS.find(function(t){return t.id===id;}).n;}
function dmgTxt(arr){return TARGETS.map(function(t,i){return t.n+' '+fmtKm(arr[i]);}).join(' · ');}
function fmtKm(v){return LANG==='tr'?String(v).replace('.',','):String(v);}
function statTxt(u){return TX('Hız ','Speed ')+fmtKm(u.sp)+TX(' km/s · Can ',' km/h · HP ')+u.hp+TX(' · Saldırı menzili ',' · Attack range ')+fmtKm(u.ar)+TX(' km · Görüş ',' km · Sight ')+fmtKm(u.vr)+' km · '+fireName(u)+TX(' · Hedef sınıfı ',' · Target class ')+targetName(u.tc)+(u.mr!=null?TX(' · Hareket menzili ',' · Movement range ')+fmtKm(u.mr)+' km':'');}
/* A.4: unit cost (Money, Materials) and production time at level 2 / 3 grow by x1.25 / x1.5 (health, attack and defence use the same factors, see LV_STAT in 04-units.js).
   Building level only changes the production SPEED (LVL_MULT x1 / x1.5 / x2) and the level of the troop produced. */
var LV_UNIT=[1,1.25,1.5];
function unitMult(l){return LV_UNIT[Math.min(Math.max(Math.floor(+l)||1,1),LV_UNIT.length)-1];}
function unitCost(u,l){var m=unitMult(l);return[Math.round(u.c[0]*m),Math.round(u.c[1]*m)];}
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
      if(c.left<=0){pv.cons.splice(i,1);if(c.to===1)pv.buildings.push({t:c.t,l:1,q:[],p:0});else{var o=bldOf(r,c.t);if(o)o.l=c.to;}ch=true;}}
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
  if(bldEl.hidden||selIdx<0)return;var pv=PROV[selIdx];
  var els=bldEl.querySelectorAll('[data-prog]');
  for(var i=0;i<els.length;i++){var el=els[i],k=el.getAttribute('data-prog').split(':'),txt='';
    if(k[0]==='c'){var c=consOf(selIdx,k[1]);if(c)txt=(c.to===1?TX('İnşaat: ','Construction: '):TX('Yükseltme: ','Upgrade: '))+hrs(c.left)+TX(' kaldı',' left');}
    else if(k[0]==='q'){var o=bldOf(selIdx,k[1]);if(o&&o.q.length){var u=unitOf(o.q[0].u);txt=hrs(Math.max(0,(unitTime(u,o.q[0].lv)-o.p)/(lvlMult(o.l)*eff(selIdx))))+TX(' kaldı',' left');}}
    else if(k[0]==='e'){var e=eff(selIdx);txt=pv.pen&&e<1?TX('Fetih cezası: verim %','Conquest penalty: efficiency %')+Math.round(e*100)+' ('+hrs(penLeft(pv))+')':'';}
    if(el.textContent!==txt)el.textContent=txt;}
}
function afterBld(){resShown='';drawRes();renderBuild(true);}
function costTxt(c){return c[0]+TX(' Para + ',' Money + ')+c[1]+TX(' Malzeme',' Materials');}
function descOf(id){var b=BUILDINGS.find(function(x){return x.id===id;});return b.d+(b.out?' (+'+b.rates.join(' / +')+TX(' /saat · Sv.1 / Sv.2 / Sv.3)',' /h · Lv.1 / Lv.2 / Lv.3)'):unitsOfB(id).length?TX(' (üretim hızı ×1 / ×1,5 / ×2; üretilen birliğin seviyesi = bina seviyesi)',' (production speed ×1 / ×1.5 / ×2; unit level = building level)'):'');}
function renderBuild(force){
  var r=selIdx;
  if(phase!=='play'||me<0||r<0||OWNER[r]!==me||provEl.hidden){bldEl.hidden=true;bldSig=null;return;}
  var pv=PROV[r],used=usedSlots(pv),free=pv.slots-used,rows=[];
  cSlot.textContent=used+' / '+pv.slots;
  pv.buildings.forEach(function(o){var b=BUILDINGS.find(function(x){return x.id===o.t;}),max=o.l>=MAX_LVL,busy=!!consOf(r,o.t),c=max?null:bCost(b,o.l+1);
    rows.push({k:'u',id:o.t,n:b.n,l:o.l,c:c,busy:busy,ok:!max&&!busy&&canPay(c)});});
  pv.cons.forEach(function(c){if(c.to===1){var b=BUILDINGS.find(function(x){return x.id===c.t;});rows.push({k:'n',id:c.t,n:b.n});}});
  BUILDINGS.forEach(function(b){if(bldOf(r,b.id)||consOf(r,b.id)||!allowed(r,b))return;var c=bCost(b,1);rows.push({k:'b',id:b.id,n:b.n,c:c,ok:free>0&&canPay(c)});});
  var sig=r+JSON.stringify(rows.map(function(x){return[x.k,x.id,x.l,x.ok,x.busy];}))+free+(pv.pen?1:0)+'|'+JSON.stringify(pv.buildings.map(function(o){return[o.l,o.q.map(function(q){return q.u+':'+q.lv;}),unitsOfB(o.t).map(function(u){return canPay(unitCost(u,queueLv(o,u.id)))&&ECO.man>=u.man?1:0;})];}))+bTab;
  if(!force&&sig===bldSig){updateProg();return;}bldSig=sig;
  bldEl.innerHTML='';bldEl.hidden=false;
  function head(t){var h=document.createElement('h3');h.textContent=t;bldEl.appendChild(h);}
  function note(key){var d=document.createElement('div');d.className='row';var s=document.createElement('small');s.setAttribute('data-prog',key);d.appendChild(s);bldEl.appendChild(d);}
  function row(x){
    var d=document.createElement('div');d.className='row';
    var l=document.createElement('div'),t=document.createElement('span'),sm=document.createElement('small'),bt=document.createElement('button');
    bt.type='button';
    if(x.k==='u'){t.textContent=x.n+TX(' · Seviye ',' · Level ')+x.l+' / '+MAX_LVL;sm.textContent=descOf(x.id)+' · '+(x.c?costTxt(x.c)+' · '+hrs(bHours(x.id,x.l+1)):TX('En yüksek seviye','Max level'));bt.textContent=x.c?TX('Yükselt','Upgrade'):TX('Maks.','Max');bt.disabled=!x.ok;
      bt.addEventListener('click',function(){upgradeAt(r,x.id);});}
    else{t.textContent=x.n;sm.textContent=descOf(x.id)+' · '+costTxt(x.c)+' · '+hrs(bHours(x.id,1));bt.textContent=TX('Kur','Build');bt.disabled=!x.ok;
      bt.addEventListener('click',function(){buildAt(r,x.id);});}
    l.appendChild(t);l.appendChild(sm);d.appendChild(l);d.appendChild(bt);bldEl.appendChild(d);
    if(x.busy)note('c:'+x.id);}
  function queueUi(o,cls){
    var b=BUILDINGS.find(function(x){return x.id===o.t;}),us=unitsOfB(o.t).filter(function(u){return !cls||u.k===cls;});if(!us.length)return;
    head(b.n+TX(' · üretim kuyruğu (',' · production queue (')+o.q.length+' / '+UNIT_QUEUE+')');
    o.q.forEach(function(q,i){var u=unitOf(q.u),d=document.createElement('div');d.className='row';var l=document.createElement('div'),t=document.createElement('span'),sm=document.createElement('small');
      t.textContent=(i===0?TX('Üretiliyor: ','Producing: '):TX((i+1)+'. sırada: ','Queue #'+(i+1)+': '))+unitName(u.id,q.lv||1,me)+TX(' (Sv.',' (Lv.')+(q.lv||1)+')';l.appendChild(t);
      if(i===0){sm.setAttribute('data-prog','q:'+o.t);l.appendChild(sm);}
      d.appendChild(l);
      if(i>0){var bt=document.createElement('button');bt.type='button';bt.textContent=TX('İptal','Cancel');bt.addEventListener('click',function(){cancelUnit(r,o.t,i);});d.appendChild(bt);}
      bldEl.appendChild(d);});
    us.forEach(function(u){var d=document.createElement('div');d.className='row';var l=document.createElement('div'),t=document.createElement('span'),sm=document.createElement('small'),bt=document.createElement('button');
      t.textContent=unitName(u.id,queueLv(o,u.id),me)+' ('+unitClass(u)+TX(') · Sv.',') · Lv.')+o.l+TX(' birlik',' unit');var qlv=queueLv(o,u.id),qc=unitCost(u,qlv);sm.textContent=costTxt(qc)+' + '+u.man+TX(' İnsan Gücü · ',' Manpower · ')+hrs(unitTime(u,qlv)/lvlMult(o.l))+TX(' · 1 emir = 1 birlik',' · 1 order = 1 unit');var st=document.createElement('small');st.style.display='block';st.textContent=statTxt(unitStats(u.id,o.l));var sa=document.createElement('small');sa.style.display='block';sa.textContent=TX('Saldırı: ','Attack: ')+dmgTxt(unitStats(u.id,o.l).at);var sd=document.createElement('small');sd.style.display='block';sd.textContent=TX('Savunma: ','Defense: ')+dmgTxt(unitStats(u.id,o.l).df);
      bt.type='button';bt.textContent=TX('Kuyruğa ekle','Queue');bt.disabled=o.q.length>=UNIT_QUEUE||!canPay(qc)||ECO.man<u.man;
      bt.addEventListener('click',function(){queueUnit(r,o.t,u.id);});l.appendChild(t);l.appendChild(sm);l.appendChild(st);l.appendChild(sa);l.appendChild(sd);d.appendChild(l);d.appendChild(bt);bldEl.appendChild(d);});
  }
  var built=rows.filter(function(x){return x.k==='u';}),avail=rows.filter(function(x){return x.k==='b';}),pend=rows.filter(function(x){return x.k==='n';});
  var cur=UNIT_CLASSES.find(function(c){return c.id===bTab;});if(cur&&!bldOf(r,cur.b)){bTab='b';cur=null;}
  var tabs=document.createElement('div');tabs.className='tabs';
  function tab(id,label,dis,tip){var tb=document.createElement('button');tb.type='button';tb.className='tb'+(bTab===id?' on':'');tb.textContent=label;tb.disabled=!!dis;if(tip)tb.title=tip;tb.addEventListener('click',function(){bTab=id;renderBuild(true);});tabs.appendChild(tb);}
  tab('b',TX('Binalar','Buildings'));
  UNIT_CLASSES.forEach(function(c){var nb=!bldOf(r,c.b);tab(c.id,c.n,nb,nb?BUILDINGS.find(function(x){return x.id===c.b;}).n+TX(' gerekir',' required'):'');});
  bldEl.appendChild(tabs);
  if(cur){
    var o=bldOf(r,cur.b);
    if(pv.pen)note('e:0');
    queueUi(o,cur.id);
  }else{
    head(TX('Binalar (','Buildings (')+used+' / '+pv.slots+TX(' slot)',' slots)'));
    if(pv.pen)note('e:0');
    if(!built.length&&!pend.length){var e=document.createElement('div');e.className='row';e.textContent=TX('Henüz bina yok.','No buildings yet.');e.style.color='var(--dim)';bldEl.appendChild(e);}
    built.forEach(row);
    pend.forEach(function(x){var d=document.createElement('div');d.className='row';var l=document.createElement('div'),t=document.createElement('span'),sm=document.createElement('small');t.textContent=x.n+TX(' · inşa ediliyor',' · under construction');sm.setAttribute('data-prog','c:'+x.id);l.appendChild(t);l.appendChild(sm);d.appendChild(l);bldEl.appendChild(d);});
    if(free>0){head(TX('Bina kur','Construct building'));avail.forEach(row);}else{var f=document.createElement('div');f.className='row';f.textContent=TX('Boş slot kalmadı.','No free slots.');f.style.color='var(--dim)';bldEl.appendChild(f);}
  }
  updateProg();
}
