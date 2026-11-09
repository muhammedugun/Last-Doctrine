/* ---------- AIR RULES (airplane / helicopter / UAV) ----------
   Aircraft are not bound to flight paths: any point of the map can be a target (straight leg).
   k:'aircraft' = airplane and UAV  (tied to an Air Base: m.base = where it is produced / lands; limited range u.mr = max distance from the base)
   k:'heli'     = helicopter        (no base, unlimited range, always airborne, may hover anywhere, even over water)
   Airborne = on a mission (m.mission) for airplane/UAV, always for helicopters. Waiting at the base = on the ground.
   AIRPLANE / UAV SORTIE (patrol model):
     1. fly to the target point (m.tgt)  2. PATROL there: m.hold = loiter hours left (AIR_OPS[uid].loiter, starts on arrival at the target)
     3. while patrolling, an armed aircraft whose attack cooldown (m.acd) is over scans for a detected enemy within AIR_PATROL_KM of the patrol point;
        it flies to it (m.eng), strikes (damage x AIR_ATK_MULT), starts the cooldown AIR_OPS[uid].cd and flies back to the patrol point
     4. loiter expired (or player recall / border incident): RETURN (airReturn) to the nearest Air Base of its own country, else of an ally;
        no Air Base at all -> lands in the nearest own province and is STRANDED (m.strand): cannot sortie until an Air Base is built there
     5. landing at an Air Base starts the refit (m.refit hours, AIR_OPS[uid].refit): no new mission until it is over (a continuous mission then restarts by itself)
   Grounded airplane/UAV: defenseless (cannot fight) and counts as the INFANTRY class (damage-table column 0) for any attacker: see targetClassIdx.
   m.task = 'recon' | 'attack' (chosen automatically from the clicked target, see airMissionFor), m.tgt = patrol point, m.cont = continuous mission,
   m.rtb = returning (m.landR = province it is heading for, m.landOk = it has an Air Base). Constants (AIR_BOMB_R_KM, AIR_DEF_K) live in the data (08-production.js). */
var AIR_ATK_MULT=1.25;      /* damage bonus of an air strike (compensates the long cooldown) */
var AIR_PATROL_KM=60;       /* enemies within this distance of the patrol point are spotted and engaged */
var AIR_ORBIT_KM=28;       /* radius of the patrol circle flown around the patrol point (inside the AIR_PATROL_KM zone) */
var AIR_ORBIT_REV_H=3;     /* game hours per lap (cosmetic angular speed, so the circle is readable at every game speed) */
var AIR_SCAN_H=.25;         /* a patrolling aircraft looks for targets every 15 game minutes */
/* per aircraft: loiter = hours of patrol on station, cd = attack cooldown (hours), refit = hours of resupply after landing */
var AIR_OPS={fighter:{loiter:18,cd:6,refit:10},ground_support:{loiter:14,cd:8,refit:12},bomber:{loiter:12,cd:10,refit:16},uav:{loiter:30,cd:8,refit:6},uav_unarmed:{loiter:48,cd:0,refit:4}};
function airOps(m){return AIR_OPS[m.uid]||{loiter:AIR_RECON_H,cd:8,refit:10};}
var CLASS_IDX={infantry:0,armor:1,longrange:2,heli:3,aircraft:4,ship:5,submarine:6};
function isJet(m){var u=unitOf(m.uid);return !!u&&u.k==='aircraft';}   /* airplane or UAV */
function isHeli(m){var u=unitOf(m.uid);return !!u&&u.k==='heli';}
function isAirborne(m){return isHeli(m)||(isJet(m)&&!!m.mission);}
/* column of the damage table (at[] / df[]) that applies when this troop is the TARGET */
function targetClassIdx(m){var u=unitOf(m.uid);if(!u)return 0;
  if(u.k==='aircraft')return m.mission?CLASS_IDX.aircraft:CLASS_IDX.infantry;   /* on the ground: infantry values */
  return CLASS_IDX[u.tc]!==undefined?CLASS_IDX[u.tc]:0;}
/* a grounded airplane/UAV cannot fight back */
function canFight(m){return !(isJet(m)&&!m.mission);}
/* a grounded airplane/UAV inside the attack range of an enemy troop (infantry included) is a valid target for its ground-to-ground / area damage */
function groundExposed(m,a){return isJet(m)&&!m.mission&&sideOf(a.own).indexOf(m.own)<0&&kmBetween(a,m)<=sOf(a).ar;}
function airRangeKm(m){var u=sOf(m);return isJet(m)?(u.mr||0):Infinity;}
/* where an aircraft lands: nearest Air Base of its own country -> else of an ally -> else (no Air Base) the nearest own province, where it stays stranded. null = no territory left */
function airLandSite(m){
  var from={lon:m.lon,lat:m.lat};
  function pick(owners,needBase){var best=-1,bd=1e18;
    WORLD.r.forEach(function(_,c){if(owners.indexOf(OWNER[c])<0||(needBase&&!bldOf(c,'airbase')))return;var d=kmBetween(from,regAnchor(c));if(d<bd){bd=d;best=c;}});
    return best;}
  var r=pick([m.own],true);if(r>=0)return{r:r,ok:true};
  var allies=sideOf(m.own).filter(function(c){return c!==m.own;});
  if(allies.length){r=pick(allies,true);if(r>=0)return{r:r,ok:true};}
  r=pick([m.own],false);return r>=0?{r:r,ok:false}:null;
}
function airLandValid(m){
  var r=m.landR;if(r===undefined||r<0||!PROV[r])return false;
  var o=OWNER[r];
  if(m.landOk)return sideOf(m.own).indexOf(o)>=0&&!!bldOf(r,'airbase');
  var st=airLandSite(m);return o===m.own&&(!st||!st.ok);   /* a fallback landing is only valid while no Air Base exists anywhere reachable */
}
/* head for the landing site (nearest Air Base...); no site at all -> the aircraft is lost */
function airReturn(m){
  if(!isJet(m)||!m.mission)return;
  airLeave(m);m.hold=null;m.eng=false;m.task='recon';m.rtb=true;
  var st=airLandSite(m);if(!st){removeTroop(m.id);return;}
  m.landR=st.r;m.landOk=st.ok;var a=regAnchor(st.r);fogDirty=true;
  if(kmBetween(m,a)<.01){m.dest=null;m.path=null;airArrive(m);return;}
  m.path=null;m.dest={lon:a.lon,lat:a.lat};}
/* touchdown: Air Base -> refit period; no Air Base -> stranded in the province until one is built */
function airLand(m){
  var r=m.landR,a=regAnchor(r);
  if(m.baseR===r&&m.base){m.lon=m.base.lon;m.lat=m.base.lat;}else{m.lon=a.lon;m.lat=a.lat;m.base={lon:a.lon,lat:a.lat};m.baseR=r;}
  m.rtb=false;m.mission=false;m.vlon=m.vlat=null;m.hold=null;m.eng=false;m.task='recon';m.dest=null;m.path=null;m.acd=0;
  if(m.landOk){m.strand=false;m.refit=airOps(m).refit;}else{m.strand=true;m.refit=0;}
  fogDirty=true;troopSig='';}
function isEnemyTroop(a,x){return a.own===me?atWar(x.own):(x.own===me&&atWar(a.own));}
/* visible enemy troops standing in province r (ships excluded: they are not in a province) */
function airEnemiesIn(m,r){return UNITS_ON.filter(function(x){return x.shown&&isEnemyTroop(m,x)&&!isNavyUnit(x.uid)&&findRegion(x.lon,x.lat)===r;});}
/* mission type from the target: empty territory / no state clicked -> recon; enemy province -> attack; own or allied province -> attack only if enemies are there */
function airMissionFor(m,r){
  if(r<0||!sOf(m).at.some(function(v){return v>0;}))return 'recon';   /* unarmed UAV: always recon */
  var o=OWNER[r];
  if(isEnemyTroop(m,{own:o}))return 'attack';
  if(sideOf(m.own).indexOf(o)>=0)return airEnemiesIn(m,r).length?'attack':'recon';
  return 'recon';
}
/* order an air troop to any point; the mission type follows from the target. returns '' or an error text */
function airMoveTo(m,lon,lat){
  lon=+lon;lat=+lat;
  if(isHeli(m)){m.path=null;m.dest={lon:lon,lat:lat};return '';}
  if(!m.mission){   /* on the ground: stranded / refitting aircraft cannot sortie */
    if(m.strand)return TX('Bu eyalette hava üssü yok: bir hava üssü kurulana kadar uçak yeniden görev alamaz.','No airfield in this province: the aircraft cannot sortie again until an Air Base is built here.');
    if(m.refit>0)return TX('Bakım / ikmal sürüyor: ','Refit in progress: ')+Math.ceil(m.refit)+TX(' sa kaldı',' h left');}
  airLeave(m);
  if(!m.base)m.base={lon:m.lon,lat:m.lat};
  var r=findRegion(lon,lat),task=airMissionFor(m,r),tx=lon,ty=lat;
  var mr=airRangeKm(m),d=kmBetween(m.base,{lon:tx,lat:ty});
  if(d>mr)return TX('Menzil dışı: bu uçak üssünden en fazla ','Out of range: this aircraft can fly at most ')+fmtN(mr)+TX(' km uzağa gidebilir.',' km from its base.')+' ('+fmtN(d)+' km)';
  m.mission=true;m.rtb=false;m.hold=null;m.eng=false;m.task=task;m.tgt={lon:lon,lat:lat};m.path=null;m.dest={lon:tx,lat:ty};m.res='';fogDirty=true;return '';
}
/* player cancels: back to base, continuous mission off */
function airAbort(m){m.cont=false;airReturn(m);}
/* damage of an air attacker on one target: attack value against the target's class (grounded aircraft = infantry), reduced by the target's defense vs aircraft */
function airDamage(a,t){return cbDmg(a,t)*AIR_ATK_MULT;}   /* combat model: K x n x A^2/(A+D), see 04f-combat.js; air strikes carry the AIR_ATK_MULT bonus */
/* resolve ONE strike at the aircraft's current position (the patrol engagement flew it over the target). returns the number of units hit.
   Bombing (bomber / ground support, u.bomb): area damage to EVERY enemy unit on the ground within its area radius (AOE_R, 04f-combat.js) (ground troops and grounded aircraft) at once,
   airborne aircraft, ships and friendly/allied units are not affected. Fighter / armed UAV: one single target (best detected enemy in range). */
function airStrike(m,tg){
  /* launch only: the weapon (missile / bomb stick) flies from the circling aircraft to the target point (tg); damage is applied on impact by airImpact() */
  var u=unitOf(m.uid);if(!tg)return 0;
  AIR_PEND.push({a:Object.assign({},m),id:m.id,tid:tg.id,c:{lon:tg.lon,lat:tg.lat},bomb:!!u.bomb,R:u.bomb?aoeRadius(m):0,due:performance.now()+airFlightMs(m,tg)});
  if(typeof afxAdd==='function')afxAdd(m,tg,!!u.bomb);
  fogDirty=true;return 1;
}
var AIR_PEND=[];   /* weapons in flight: {a (aircraft snapshot), c (impact point), bomb, R, due (performance.now())} */
function airFlightMs(m,c){var km=kmBetween(airVis(m),c);return isFinite(km)?(unitOf(m.uid).bomb?900+km*7:500+km*6):700;}
function airImpact(){
  if(!AIR_PEND.length)return;var now=performance.now(),keep=[],ready=[];
  AIR_PEND.forEach(function(p){if(p.due<=now)ready.push(p);else keep.push(p);});AIR_PEND=keep;
  ready.forEach(function(p){
    var n=0,tot=0,a=p.a,c=p.c;
    if(p.bomb){
      UNITS_ON.filter(function(x){return hostile(a.own,x.own)&&aoeVictim(x)&&kmBetween(c,x)<=p.R;}).forEach(function(x){
        var d=airDamage(a,x)*(x.cp||1);if(d>0){n++;tot+=d;x._hit=true;damageTroop(x.id,d);}});
    }else{
      var t=troopOf(p.tid);   /* a missile follows its target: it hits if the target is still alive */
      if(t&&hostile(a.own,t.own)&&!isNavyUnit(t.uid)){var d1=airDamage(a,t);if(d1>0){n=1;tot=d1;t._hit=true;damageTroop(t.id,d1);}}
    }
    var m=troopOf(p.id);if(m)m.res=n?TX('Saldırı: ','Strike: ')+n+TX(' birlik, ',' unit(s), ')+fmtN(tot)+TX(' hasar',' damage'):TX('Saldırı: hedef ıskalandı','Strike: missed');
    if(typeof afxHit==='function')afxHit(c,p.bomb,p.R);
  });
  troopSig='';
}
/* patrol: look for a detected enemy near the patrol point (inside the aircraft's operational range); fly to it, or strike at once when already over it */
function airSpot(m){
  var u=sOf(m),t=m.tgt||m,B=m.base||m,mr=airRangeKm(m);
  var cand=UNITS_ON.filter(function(x){
    if(x===m||x.xship||!hostile(m.own,x.own)||isNavyUnit(x.uid))return false;
    if(unitOf(m.uid).bomb&&!aoeVictim(x))return false;
    if(isHeli(x)&&!(u.at[CLASS_IDX.heli]>0))return false;
    if(!(cbDmg(m,x)>0)||kmBetween(t,x)>AIR_PATROL_KM||kmBetween(B,x)>mr)return false;
    return detectedBy(m.own,x);});
  var best=cbBest(m,cand);if(!best)return false;
  airDoStrike(m,best);return true;   /* standoff attack: the aircraft keeps circling and launches missiles / drops bombs */
}
/* strike + start the attack cooldown + back to the patrol point (a miss costs no cooldown) */
function airDoStrike(m,tg){
  var n=tg?airStrike(m,tg):0;m.eng=false;if(n)m.acd=airOps(m).cd;
}
/* called when a troop reaches the end of its path */
function airArrive(m){
  if(!isJet(m))return;
  if(m.rtb){
    if(!airLandValid(m)){                 /* the Air Base was lost / built meanwhile: pick another site */
      var st=airLandSite(m);if(!st){removeTroop(m.id);return;}
      var moved=st.r!==m.landR||st.ok!==m.landOk;m.landR=st.r;m.landOk=st.ok;
      var a=regAnchor(st.r);if(moved&&kmBetween(m,a)>.5){m.path=null;m.dest={lon:a.lon,lat:a.lat};return;}}
    airLand(m);return;}
  if(!m.mission)return;
  if(m.hold==null){m.hold=airOps(m).loiter;m.orbA=0;m.orbR=0;}   /* on station: the loiter clock starts, the patrol circle opens */
}
/* the base's province was conquered: aircraft standing there fly to the nearest Air Base of their side (own, then allied); none -> the nearest own province (stranded); no territory -> destroyed.
   Aircraft in the air only update their landing site when they come back (airArrive checks airLandValid). */
function airBaseLost(r){
  UNITS_ON.filter(function(m){return isJet(m)&&m.baseR===r&&!m.mission&&sideOf(m.own).indexOf(OWNER[r])<0;}).forEach(function(m){
    var st=airLandSite(m);if(!st){removeTroop(m.id);return;}
    airLeave(m);var a=regAnchor(st.r);m.landR=st.r;m.landOk=st.ok;m.cont=false;m.mission=true;m.rtb=true;m.hold=null;m.eng=false;m.refit=0;m.strand=false;m.task='recon';m.res='';fogDirty=true;
    if(kmBetween(m,a)<.01){m.dest=null;m.path=null;airArrive(m);}else{m.path=null;m.dest={lon:a.lon,lat:a.lat};}});
}
/* patrol: VISUAL circle only. The aircraft's real position (m.lon / m.lat) stays fixed at the patrol point; m.vlon / m.vlat is where its badge and weapons are drawn */
function airOrbit(m,dh){
  var c=m.tgt||m;
  if(m.dest){m.vlon=m.vlat=null;return;}
  m.orbA=(m.orbA||0)+dh*6.2832/AIR_ORBIT_REV_H;m.orbR=Math.min(AIR_ORBIT_KM,(m.orbR||0)+dh*AIR_ORBIT_KM);   /* opens to the full circle within one game hour */
  var cl=Math.max(.2,Math.cos(m.lat*.017453293));
  m.vlon=m.lon+Math.cos(m.orbA)*m.orbR/(111.2*cl);m.vlat=Math.max(-89,Math.min(89,m.lat+Math.sin(m.orbA)*m.orbR/111.2));
  if(m.vlon>180)m.vlon-=360;if(m.vlon<-180)m.vlon+=360;
}
/* leaving the patrol circle (new order / recall): the aircraft departs from where its icon is, no visual jump */
function airLeave(m){if(m.vlon!=null){m.lon=m.vlon;m.lat=m.vlat;}m.vlon=m.vlat=null;m.orbA=null;m.orbR=0;}
function airVis(m){return m.vlon!=null?{lon:m.vlon,lat:m.vlat}:m;}
/* every game tick: loiter clock, attack cooldown, patrol scan, refit / stranded handling */
function airTick(dh){
  UNITS_ON.slice().forEach(function(m){
    if(!isJet(m))return;
    if(m.acd>0)m.acd=Math.max(0,m.acd-dh);
    if(m.mission){
      if(m.rtb||m.hold==null)return;                       /* only an aircraft on station has a loiter clock */
      m.hold-=dh;if(m.hold<=0){airReturn(m);return;}
      airOrbit(m,dh);
      if(!m.eng&&!(m.acd>0)&&m.tgt&&sOf(m).at.some(function(v){return v>0;})){
        m._scan=(m._scan||0)-dh;if(m._scan<=0){m._scan=AIR_SCAN_H;airSpot(m);}}
      return;}
    if(m.strand){                                           /* an Air Base was built in its province: refit starts */
      if(m.baseR>=0&&PROV[m.baseR]&&OWNER[m.baseR]===m.own&&bldOf(m.baseR,'airbase')){m.strand=false;m.refit=airOps(m).refit;troopSig='';}
      return;}
    if(m.refit>0){m.refit-=dh;
      if(m.refit<=0){m.refit=0;troopSig='';
        if(m.cont&&m.tgt){var e=airMoveTo(m,m.tgt.lon,m.tgt.lat);if(e)m.cont=false;}}}   /* continuous mission: depart for the same target again */
  });
}
/* panel signature part: changes whenever a visible air status value changes */
function airSig(m){return isJet(m)?[Math.ceil(m.hold==null?-1:m.hold),Math.ceil(m.refit||0),Math.ceil(m.acd||0),m.strand?1:0,m.eng?1:0].join(':'):'';}
function airStatusText(m){
  if(isHeli(m))return TX('Havada','Airborne');
  if(!isJet(m))return '';
  var rs=m.res?' · '+m.res:'',ct=m.cont?TX(' · sürekli',' · continuous'):'';
  if(!m.mission){
    if(m.strand)return TX('Yerde – hava üssü yok (bu eyalette üs inşa edin)','Grounded – no airfield (build an Air Base in this province)');
    if(m.refit>0)return TX('Yerde – bakım / ikmal: ','On the ground – refit: ')+Math.ceil(m.refit)+TX(' sa',' h')+ct;
    return TX('Yerde (üste) – göreve hazır','On the ground at base – ready');}
  if(m.rtb)return TX('Üsse dönüyor','Returning to base')+ct+rs;
  if(m.hold==null)return (m.task==='attack'?TX('Devriye alanına gidiyor','Flying to the patrol area'):TX('Keşif alanına gidiyor','Flying to the recon area'))+ct+rs;
  var tm=TX(' · kalan ',' · ')+Math.max(0,Math.ceil(m.hold))+TX(' sa',' h left');
  if(m.eng)return TX('Devriye: hedefe saldırıyor','Patrol: engaging')+tm+ct+rs;
  var armed=sOf(m).at.some(function(v){return v>0;}),cd=armed&&m.acd>0?TX(' · saldırı hazır: ',' · attack ready in ')+Math.ceil(m.acd)+TX(' sa',' h'):'';
  return (armed?TX('Devriye','Patrol'):TX('Keşif','Recon'))+TX(' (havada)',' (airborne)')+tm+cd+ct+rs;
}
/* Air Base loss: wrap the conquest function (defined in 06-interaction-start.js, which loads later; the wrapper is installed in 11-main via airInstall) */
function airInstall(){var _tp=transferProvince;transferProvince=function(r,to){var had=r>=0&&!!bldOf(r,'airbase'),ok=_tp(r,to);if(ok&&had)airBaseLost(r);return ok;};}
