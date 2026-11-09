/* ---------- time: 1 real second = 30 game minutes at x1 (TIME_SCALE = 0.5 game hours per real second); game starts 1 Jan 2024 00:00 ---------- */
var TIME_SCALE=.5,T0=Date.UTC(2024,0,1),tH=0,tSpeed=1,tPaused=false,tLast=performance.now(),tShown=-1,tOn=false;
var MONTHS_EN=EN_NAMES.months,MONTHS=['Ocak','Şubat','Mart','Nisan','Mayıs','Haziran','Temmuz','Ağustos','Eylül','Ekim','Kasım','Aralık'];
var clockEl=document.getElementById('clock'),cDate=document.getElementById('cDate'),cHour=document.getElementById('cHour'),
    tPauseBtn=document.getElementById('tPause'),spdBtns=document.querySelectorAll('#spd button[data-s]');
function drawClock(){
  var d=new Date(T0+Math.floor(tH*2)*1800000),h=d.getUTCHours(),mi=d.getUTCMinutes();
  cDate.textContent=d.getUTCDate()+' '+(LANG==='tr'?MONTHS:MONTHS_EN)[d.getUTCMonth()]+' '+d.getUTCFullYear();
  cHour.textContent=TX('Saat ','')+(h<10?'0':'')+h+':'+(mi<10?'0':'')+mi+' UTC';
}
function syncSpd(){
  tPauseBtn.classList.toggle('on',tPaused);tPauseBtn.textContent=tPaused?'▶':'❚❚';tPauseBtn.setAttribute('aria-label',tPaused?TX('Devam et','Resume'):t('pause'));
  for(var i=0;i<spdBtns.length;i++)spdBtns[i].classList.toggle('on',!tPaused&&+spdBtns[i].getAttribute('data-s')===tSpeed);
}
function setSpeed(v){tSpeed=v;tPaused=false;syncSpd();}
function togglePause(){tPaused=!tPaused;syncSpd();}
function timeStart(){tH=0;tWeek=0;PERM={};updateLimits();tSpeed=1;tPaused=false;tShown=-1;tLast=performance.now();tOn=true;clockEl.hidden=false;drawClock();syncSpd();}
function timeStop(){tOn=false;clockEl.hidden=true;}
function tickTime(){
  var now=performance.now(),dt=Math.min((now-tLast)/1000,.5);tLast=now;
  if(!tOn||tPaused)return;
  var dh=dt*tSpeed*TIME_SCALE*(typeof juiceTime==='function'?juiceTime():1);tH+=dh;
  while(tH>=(tWeek+1)*ECON.weekHours){tWeek++;weeklyTrade();}
  if(me>=0&&!DEAD[me]){var inc=income(me);ECO.money+=dh*inc.money;ECO.mat+=dh*inc.mat;ECO.rp+=dh*inc.rp;ECO.man=Math.min(inc.cap,ECO.man+dh*inc.man);drawRes(inc);advanceProduction(dh);}
  advanceTroops(dh);advanceCapture(dh);
  var h=Math.floor(tH*2);if(h!==tShown){tShown=h;drawClock();}
}
tPauseBtn.addEventListener('click',function(){togglePause();this.blur();});
for(var si=0;si<spdBtns.length;si++)spdBtns[si].addEventListener('click',function(){setSpeed(+this.getAttribute('data-s'));this.blur();});
window.addEventListener('keydown',function(e){
  if(!tOn||e.target.tagName==='INPUT')return;
  if(e.key===' '){e.preventDefault();togglePause();}
  else if(e.key==='1')setSpeed(1);else if(e.key==='2')setSpeed(2);else if(e.key==='3')setSpeed(4);else if(e.key==='4')setSpeed(8);
});

/* ---------- buildings: slots (main 5 / side 2), one of each type per province, 3 levels, cost = Para + Malzeme ---------- */
var MAX_LVL=3,BUILDINGS=[
  {id:'industry',n:'Sanayi Tesisi',c:[100,40],d:'Malzeme üretir',out:'mat',rate:3},
  {id:'finance',n:'Finans Merkezi',c:[120,30],d:'Para üretir (vergi gelirine ek)',out:'money',rate:3},
  {id:'research',n:'Araştırma Merkezi',c:[150,80],d:'Araştırma Puanı üretir',out:'rp',rate:1,mainOnly:true},
  {id:'barracks',n:'Kışla',c:[180,80],d:'Piyade birimleri üretir'},
  {id:'armor_factory',n:'Zırhlı Fabrikası',c:[250,150],d:'Zırhlı araç ve uzun menzilli birimler üretir',mainOnly:true},
  {id:'airbase',n:'Hava Üssü',c:[300,200],d:'Uçak, İHA ve helikopter üretir; uçak ve İHA üssü',mainOnly:true},
  {id:'port',n:'Liman / Tersane',c:[200,120],d:'Donanma birimleri üretir; kara birlikleri buradan nakliye gemisine biner',coast:true}
];
/* a province touching the sea (a border chain with no region on the other side) is coastal */
var COASTAL=WORLD.r.map(function(){return false;});
[WORLD.bp,WORLD.kp].forEach(function(a){a.forEach(function(p){if(p[0]<0&&p[1]>=0)COASTAL[p[1]]=true;else if(p[1]<0&&p[0]>=0)COASTAL[p[0]]=true;});});
/* main provinces take every building; side provinces only the non-mainOnly ones; ports need a coast in both */
/* provinces the map marks as coastal only through data slivers (no real sea access): no ports there */
if(window.SEA_DATA&&SEA_DATA.nc)SEA_DATA.nc.forEach(function(r){COASTAL[r]=false;});
function allowed(r,b){return !(b.mainOnly&&!PROV[r].main)&&!(b.coast&&!COASTAL[r]);}
/* cost of reaching level L (1 = build, 2 and 3 = upgrades) is the base cost x L */
var ECO={money:0,mat:0,rp:0,man:0},ECO_START={moneyHours:40,mat:3500,rp:250,manShare:.35},bldSig=null;
/* ================= APPENDIX A: economy table (VALUES ARE PLACEHOLDERS, change them here) =================
   Tax income (Money/game hour) = province population (millions) x the country's income coefficient x taxMultiplier
   Income group = World Bank thresholds (approximate, $) for GDP per capita (GDP / population). */
var ECON={
  taxMultiplier:1.2,
  incomeGroups:[
    {name:'Düşük gelirli',max:1145,k:.3},
    {name:'Alt-orta gelirli',max:4515,k:.6},
    {name:'Üst-orta gelirli',max:14005,k:1.2},
    {name:'Yüksek gelirli',max:Infinity,k:2}
  ],
  /* Trade (PLACEHOLDER, tuned during balancing). Weekly gain of country A:
       Gain_A = baseGain + (E_A+E_B) x k_A x (1 + relationBonus),   k_A = k0 x (0.5 + E_A/(E_A+E_B))
     E = the country's weekly tax income. relationBonus = max(0, relation points)/100, at most relationBonusMax.
     The gain from a single agreement cannot exceed capRatio times the country's own weekly tax income. */
  baseGain:300,k0:.008,relationBonusMax:.5,capRatio:.1,
  weekHours:168,
  /* ONE shared threshold table (the agreement limit and the research slot use the same structure, PLACEHOLDER; research: 2 base slots, 3rd at 3, 4th at 6, 5th at 10 main provinces):
     base = number of unconditional first slots, needs[i] = number of main provinces required for slot (base+i+1), max = upper limit.
     A reached limit is permanent and does not drop even if a main province is lost. */
  thresholds:{
    trade:{base:3,max:7,needs:[4,7,11,16]},
    research:{base:2,max:5,needs:[3,6,10]}
  },
  /* Building costs [Money, Material]: construction (level 1) and upgrades (level 2, 3). Level only increases the effect: production x1 / x1.5 / x2 (LVL_MULT). */
  buildCost:{}
};
/* Appendix A.6: cost [Money, Materials] and time (game hours) for level 1 (build), 2 and 3 (upgrades); rates = hourly output per level for production buildings */
var BLD_TAB={
  industry:{cost:[[500,300],[800,500],[1200,800]],hrs:[12,18,24],rates:[20,40,60]},
  finance:{cost:[[600,400],[900,600],[1400,900]],hrs:[12,18,24],rates:[30,60,90]},
  research:{cost:[[800,500],[1200,800],[1800,1200]],hrs:[18,24,36],rates:[5,10,15]},
  barracks:{cost:[[400,300],[600,450],[900,700]],hrs:[8,12,16]},
  armor_factory:{cost:[[900,700],[1400,1100],[2000,1600]],hrs:[18,24,32]},
  airbase:{cost:[[1200,900],[1800,1400],[2600,2000]],hrs:[24,32,48]},
  port:{cost:[[1000,800],[1500,1200],[2200,1800]],hrs:[18,24,36]}
};
ECON.buildHours={};
BUILDINGS.forEach(function(b){var t=BLD_TAB[b.id];b.c=t.cost[0].slice();if(t.rates){b.rates=t.rates.slice();b.rate=t.rates[0];}
  ECON.buildCost[b.id]={build:t.cost[0].slice(),up2:t.cost[1].slice(),up3:t.cost[2].slice()};ECON.buildHours[b.id]=t.hrs.slice();});
/* Appendix A.7 starting stocks: Money = 100 x hourly tax, Materials 10,000, Research Points 500, Manpower = 50% of the cap */
function startStock(ci){return{money:ECO_START.moneyHours*taxIncome(ci),mat:ECO_START.mat,rp:ECO_START.rp,man:manCap(ci)*ECO_START.manShare};}
function incomeGroup(ci){var c=COUNTRIES[ci],pc=c.p>0?c.g*1e6/c.p:0,G=ECON.incomeGroups;for(var i=0;i<G.length;i++)if(pc<=G[i].max)return G[i];return G[G.length-1];}
function provTax(r,ci){return provPop(r)/1e6*incomeGroup(ci).k*ECON.taxMultiplier*eff(r);}
function taxIncome(ci){var t=0;OWNED[ci].forEach(function(r){t+=provTax(r,ci);});return t;}
/* ---------- trade and war state ---------- */
var TRADE={},WAR={},tWeek=0,trdEl=document.getElementById('trd'),rTrade=document.getElementById('rTrade'),trdSig=null;
function atWar(ci){return !!WAR[ci];}
/* ---------- province conquest ----------
   A ground unit counts in a province only if it stands exactly on the province centre (CAP_CENTER_KM tolerance only absorbs float error).
   Air/naval units never count. Capture needs: owner at war with the attacker, no hostile ground unit (to the attacker) in the centre,
   and at least one attacking ground unit there. Timer = PROV[r].cap hours, reset to 0 (no pause) if the attacker leaves or an enemy arrives. */
var CAP_CENTER_KM=2;
/* two countries are at war: the player's war list, allies of the player count as the player's side */
function hostile(a,b){
  if(a===b||a<0||b<0)return false;
  var sa=isAlly(a),sb=isAlly(b);
  if(sa&&sb)return false;
  if(sa)return !!WAR[b];
  if(sb)return !!WAR[a];
  return false;
}
function capTime(r){return PROV[r].main?CAP_MAIN:CAP_SIDE;}
/* province under a unit; cached until the unit moves (point-in-polygon search is the expensive part) */
function unitRegion(m){if(m._rgLon!==m.lon||m._rgLat!==m.lat){m._rg=findRegion(m.lon,m.lat);m._rgLon=m.lon;m._rgLat=m.lat;}return m._rg;}
var CAPR={};   /* provinces with a running capture timer (keys), so the per-frame pass skips the thousands of quiet provinces */
var capAcc=0;
function advanceCapture(dh){
  if(phase!=='play'||dh<=0)return;
  capAcc+=dh;if(capAcc<.25)return;dh=capAcc;capAcc=0;   /* capture timers are in hours: a pass every quarter game hour is enough (saves a full unit scan per frame) */
  var atC={},busy={};
  UNITS_ON.forEach(function(m){
    if(!isGroundUnit(m.uid))return;
    var r=unitRegion(m);if(r<0)return;
    if(kmBetween(m,regAnchor(r))>CAP_CENTER_KM)return;
    (atC[r]||(atC[r]=[])).push(m.own);
    if(m._fight||m._hit)(busy[r]||(busy[r]=[])).push(m.own);   /* capturing troop is in combat */
  });
  /* enemy ground troops standing anywhere in a province also stop a capture there (until they are gone) */
  var gnd={};
  UNITS_ON.forEach(function(m){if(!isGroundUnit(m.uid)||m.xship)return;var r=unitRegion(m);if(r>=0)(gnd[r]||(gnd[r]=[])).push(m.own);});
  var todo={};Object.keys(atC).forEach(function(k){todo[k]=1;});Object.keys(CAPR).forEach(function(k){todo[k]=1;});CAPR={};
  Object.keys(todo).forEach(function(k){var r=+k;
    var pv=PROV[r],list=atC[r],owner=OWNER[r],by=-1;
    if(list){
      var keep=pv.capT&&pv.capT.by;
      var cands=list.filter(function(c){return hostile(c,owner);});
      if(cands.length)by=cands.indexOf(keep)>=0?keep:cands[0];
      if(by>=0&&list.some(function(c){return hostile(c,by);}))by=-1;
      /* no capture while the battle goes on: the capturer is fighting, or enemy ground units are still in the province */
      if(by>=0&&((busy[r]||[]).indexOf(by)>=0||(gnd[r]||[]).some(function(c){return hostile(c,by);})))by=-1;
    }
    if(by<0){pv.capT=null;return;}
    if(!pv.capT||pv.capT.by!==by)pv.capT={by:by,h:0};
    CAPR[r]=1;pv.capT.h+=dh;
    if(pv.capT.h>=capTime(r)){pv.capT=null;transferProvince(r,by);}
  });
}
var REL={},PERM={};
function mainCount(ci){var n=0;OWNED[ci].forEach(function(r){if(PROV[r].main)n++;});return n;}
function slotLimit(key,mainN){var t=ECON.thresholds[key];if(!t)return 0;var n=t.base;for(var i=0;i<t.needs.length;i++)if(mainN>=t.needs[i])n=t.base+i+1;return Math.min(n,t.max);}
/* permanent limit: a value once reached does not drop even if a main province is lost */
function updateLimits(){if(me<0)return;Object.keys(ECON.thresholds).forEach(function(k){if(ECON.thresholds[k])PERM[k]=Math.max(PERM[k]||0,slotLimit(k,mainCount(me)));});}
function tradeLimit(){updateLimits();return PERM.trade||ECON.thresholds.trade.base;}
function tradeCount(){return Object.keys(TRADE).filter(function(k){return !DEAD[+k];}).length;}
function nextNeed(key){var t=ECON.thresholds[key],cur=PERM[key]||t.base;return cur>=t.max?0:t.needs[cur-t.base];}
function relation(ci){return me>=0?relScore(me,ci):0;}   /* total relation score with the player, -50..+50 (14-diplomacy.js) */
function weeklyTax(ci){return taxIncome(ci)*ECON.weekHours;}
/* weekly gain of country a from its agreement with b */
function tradeGain(a,b){
  var ea=weeklyTax(a),eb=weeklyTax(b),sum=ea+eb;if(!(sum>0))return 0;
  var ka=ECON.k0*(.5+ea/sum),bonus=Math.min(ECON.relationBonusMax,Math.max(0,relation(a===me?b:a))/100);
  var g=ECON.baseGain+sum*ka*(1+bonus);
  return Math.min(g,ea*ECON.capRatio);
}
function tradeActive(ci){return !!TRADE[ci]&&!DEAD[ci]&&!atWar(ci);}
function canTrade(ci){return phase==='play'&&me>=0&&ci>=0&&ci!==me&&!DEAD[me]&&!DEAD[ci]&&OWNED[ci].length>0&&!atWar(ci);}
function signTrade(ci){if(!canTrade(ci)||TRADE[ci]||tradeCount()>=tradeLimit())return false;TRADE[ci]=1;tradeChanged();return true;}
function cancelTrade(ci){if(!TRADE[ci])return false;delete TRADE[ci];tradeChanged();return true;}
function setWar(ci,on){if(phase!=='play'||ci<0||ci===me)return false;if(on){WAR[ci]=1;delete TRADE[ci];delete ALLY[ci];fogDirty=true;}else delete WAR[ci];tradeChanged();return true;}
function tradeWeekly(){var t=0;for(var k in TRADE)if(tradeActive(+k))t+=tradeGain(me,+k);return t;}
function weeklyTrade(){
  for(var k in TRADE){if(DEAD[+k]){delete TRADE[k];continue;}}
  if(me>=0&&!DEAD[me])ECO.money+=tradeWeekly();
  tradeChanged();
}
function tradeChanged(){resShown='';drawRes();renderTrade(true);}
function renderTrade(force){
  var r=selIdx;
  if(phase!=='play'||me<0||r<0||provEl.hidden){trdEl.hidden=true;trdSig=null;return;}
  var ci=OWNER[r],own=ci===me,g=incomeGroup(ci);
  var sig=[r,ci,TRADE[ci]?1:0,atWar(ci)?1:0,DEAD[ci]?1:0,Math.round(taxIncome(ci)),Math.round(tradeGain(me,ci)),relation(ci),tradeCount(),tradeLimit(),mainCount(me)].join('|');
  if(!force&&sig===trdSig)return;trdSig=sig;
  trdEl.innerHTML='';trdEl.hidden=false;
  function head(t){var h=document.createElement('h3');h.textContent=t;trdEl.appendChild(h);}
  function line(a,b,cls){var d=document.createElement('div');d.className='row'+(cls?' '+cls:'');var x=document.createElement('span'),y=document.createElement('b');x.textContent=a;y.textContent=b;d.appendChild(x);d.appendChild(y);trdEl.appendChild(d);return d;}
  function f1(v){return (Math.round(v*10)/10).toLocaleString(LOCALE());}
  head(TX('Ekonomi','Economy'));
  line(TX('Gelir grubu','Income group'),g.name+' (x'+g.k+')');
  if(own){
    line(TX('Eyalet vergisi','Province tax'),'+'+f1(provTax(r,ci))+TX('/sa','/h'));
    line(TX('Ülke vergisi','Country tax'),'+'+f1(taxIncome(ci))+TX('/sa','/h'));
    line(TX('Anlaşma slotu','Deal slots'),tradeCount()+' / '+tradeLimit()+(nextNeed('trade')?TX(' (sonraki: ',' (next: ')+nextNeed('trade')+TX(' ana eyalet)',' main provinces)'):TX(' (maksimum)',' (maximum)')));
    var keys=Object.keys(TRADE).filter(function(k){return !DEAD[+k];});
    head(TX('Ticaret anlaşmaları','Trade deals'));
    if(!keys.length){var e=document.createElement('div');e.className='row';e.style.color='var(--dim)';e.textContent=TX('Anlaşma yok. Başka bir ülkenin eyaletini seçip anlaşma yapabilirsin.','No deals. Select another country’s province to make one.');trdEl.appendChild(e);}
    keys.forEach(function(k){var c=+k;line(COUNTRIES[c].n,atWar(c)?TX('savaşta, askıda','at war, suspended'):'+'+fmtN(tradeGain(me,c))+TX('/hafta','/week'),atWar(c)?'warn':'');});
    return;
  }
  if(DEAD[ci]){line(TX('Durum','Status'),TX('Ülke yok edildi','Country destroyed'),'warn');return;}
  head(TX('Ticaret','Trade'));
  line(TX('İlişki puanı','Relation score'),String(relation(ci)));
  line(TX('Anlaşma slotu','Deal slots'),tradeCount()+' / '+tradeLimit());
  line(TX('Haftalık kazancın','Your weekly gain'),'+'+fmtN(tradeGain(me,ci)));
  line(COUNTRIES[ci].n+TX(' kazancı',' weekly gain'),'+'+fmtN(tradeGain(ci,me)));
  var d=document.createElement('div');d.className='row';var l=document.createElement('div'),sp=document.createElement('span'),sm=document.createElement('small'),bt=document.createElement('button');bt.type='button';
  if(atWar(ci)){sp.textContent=TX('Savaştasınız','You are at war');sp.className='warn';sm.textContent=TX('Savaş halindeki ülkelerle ticaret olmaz, anlaşma savaşta iptal edilir.','No trade with countries at war; deals are cancelled in war.');l.appendChild(sp);l.appendChild(sm);d.appendChild(l);}
  else if(TRADE[ci]){sp.textContent=TX('Ticaret anlaşması var','Trade deal active');sm.textContent=TX('Haftalık otomatik Para kazancı','Automatic weekly Money income');l.appendChild(sp);l.appendChild(sm);d.appendChild(l);bt.textContent=TX('Anlaşmayı bitir','End deal');bt.className='off';bt.addEventListener('click',function(){cancelTrade(ci);});d.appendChild(bt);}
  else{var full=tradeCount()>=tradeLimit(),nd=nextNeed('trade');sp.textContent=TX('Ticaret anlaşması yok','No trade deal');
    if(full){sm.textContent=nd?TX('Slot dolu. Yeni slot için ','Slots full. A new slot needs ')+nd+TX(' ana eyalet gerekir (şu an ',' main provinces (currently ')+mainCount(me)+').':TX('Slot dolu (maksimum sayıya ulaşıldı).','Slots full (maximum reached).');}
    l.appendChild(sp);if(full)l.appendChild(sm);d.appendChild(l);bt.textContent=TX('Anlaşma yap','Make deal');bt.disabled=full;bt.addEventListener('click',function(){signTrade(ci);});d.appendChild(bt);}
  trdEl.appendChild(d);
}
/* manpower is a stock spent on military units. Cap = total population (millions) x 10; it refills MAN_REGEN of the cap every game hour (about 42 days from empty).
   A country's population is shared out over its provinces by VP weight and travels with a province when it changes hands, so conquest raises the cap. War losses never reduce population. */
var MAN_CAP_PER_M=8,MAN_REGEN=.0006,PPOP=null,POP_W_MAIN=3,POP_W_SIDE=1;   /* no city data: country population is split over provinces by weight main 3 / side 1 (Appendix A.7) */
function provPop(r){
  if(!PPOP){PPOP=WORLD.r.map(function(rg,i){var ci=rg.c,tot=0;var pw=function(q){return PROV[q].main?POP_W_MAIN:POP_W_SIDE;};REG_OF[ci].forEach(function(q){tot+=pw(q);});return tot>0?COUNTRIES[ci].p*pw(i)/tot:0;});}
  return PPOP[r];
}
function manCap(ci){var t=0;OWNED[ci].forEach(function(r){t+=provPop(r)*eff(r);});return t/1e6*MAN_CAP_PER_M;}
var bldEl=document.getElementById('bld'),rMoney=document.getElementById('rMoney'),rMat=document.getElementById('rMat'),rRp=document.getElementById('rRp'),rMan=document.getElementById('rMan'),rMoneyI=document.getElementById('rMoneyI'),rMatI=document.getElementById('rMatI'),rRpI=document.getElementById('rRpI'),rManI=document.getElementById('rManI'),resShown='';
function fmtN(v){return Math.floor(v).toLocaleString(LOCALE());}
function fmtR(v){return '+'+(v>=100?Math.round(v):v>=10?Math.round(v*10)/10:Math.round(v*100)/100).toLocaleString(LOCALE())+TX('/sa','/h');}
function drawRes(inc){
  var i2=inc||(me>=0?income(me):{money:0,mat:0,rp:0,man:0,cap:0});
  var tw=me>=0?tradeWeekly():0,t=[ECO.money,ECO.mat,ECO.rp,ECO.man,i2.cap,tw].map(fmtN).join('|')+'|'+[i2.money,i2.mat,i2.rp,i2.man].map(fmtR).join('|');
  if(t===resShown)return;resShown=t;
  rMoney.textContent=fmtN(ECO.money);rMat.textContent=fmtN(ECO.mat);rRp.textContent=fmtN(ECO.rp);rMan.textContent=fmtN(ECO.man)+' / '+fmtN(i2.cap);
  rMoneyI.textContent=fmtR(i2.money);rMatI.textContent=fmtR(i2.mat);rRpI.textContent=fmtR(i2.rp);rManI.textContent=fmtR(i2.man);rTrade.textContent='+'+fmtN(tw);
  renderBuild();renderTrade();
}
