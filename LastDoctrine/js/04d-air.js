/* ---------- AIR RULES (airplane / helicopter / UAV) ----------
   Aircraft are not bound to flight paths: any point of the map can be a target (straight leg).
   k:'aircraft' = airplane and UAV  (tied to an Air Base: m.base = where it is produced / lands; limited range u.mr = max distance from the base)
   k:'heli'     = helicopter        (no base, unlimited range, always airborne, may hover anywhere, even over water)
   Airborne = on a mission (m.mission) for airplane/UAV, always for helicopters. Waiting at the base = on the ground.
   Airplane: after reaching the target it stays AIR_RECON_H hours (recon) then returns and lands automatically; an attack task returns at once.
   UAV: recon = stays in the target area with no time limit; attack task returns automatically.  Helicopter: never returns by itself.
   Grounded airplane/UAV: defenseless (cannot fight) and counts as the INFANTRY class (damage-table column 0) for any attacker: see targetClassIdx.
   m.task = 'recon' | 'attack' (chosen automatically from the clicked target, see airMissionFor), m.tgt = clicked point (for continuous missions), m.cont = continuous mission,
   m.rtb = returning, m.hold = hours left of an airplane's recon. Constants (AIR_RECON_H, AIR_BOMB_R_KM, AIR_DEF_K) live in the data (08-production.js). */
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
function airReturn(m){
  if(!isJet(m)||!m.mission)return;
  m.hold=null;m.task='recon';
  if(!m.base){m.mission=false;m.dest=null;m.path=null;fogDirty=true;return;}
  if(kmBetween(m,m.base)<.01){m.rtb=true;airArrive(m);return;}
  m.rtb=true;m.path=null;m.dest={lon:m.base.lon,lat:m.base.lat};fogDirty=true;}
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
  if(!m.base)m.base={lon:m.lon,lat:m.lat};
  var r=findRegion(lon,lat),task=airMissionFor(m,r),tx=lon,ty=lat,u=unitOf(m.uid);
  if(task==='attack'&&!u.bomb){ /* single-target strike: fly to the nearest enemy in that province */
    var best=null,bd=1e18;airEnemiesIn(m,r).forEach(function(x){var d=kmBetween({lon:lon,lat:lat},x);if(d<bd){bd=d;best=x;}});
    if(best){tx=best.lon;ty=best.lat;}}
  var mr=airRangeKm(m),d=kmBetween(m.base,{lon:tx,lat:ty});
  if(d>mr)return TX('Menzil dışı: bu uçak üssünden en fazla ','Out of range: this aircraft can fly at most ')+fmtN(mr)+TX(' km uzağa gidebilir.',' km from its base.')+' ('+fmtN(d)+' km)';
  m.mission=true;m.rtb=false;m.hold=null;m.task=task;m.tgt={lon:lon,lat:lat};m.path=null;m.dest={lon:tx,lat:ty};m.res='';fogDirty=true;return '';
}
/* player cancels: back to base, continuous mission off */
function airAbort(m){m.cont=false;airReturn(m);}
/* damage of an air attacker on one target: attack value against the target's class (grounded aircraft = infantry), reduced by the target's defense vs aircraft */
function airDamage(a,t){return cbDmg(a,t);}   /* combat model: K x n x A^2/(A+D), see 04f-combat.js */
/* resolve the attack at the target point.
   Bombing (bomber / ground support, u.bomb): area damage to EVERY enemy unit on the ground within its area radius (AOE_R, 04f-combat.js) (ground troops and grounded aircraft) at once,
   no single target; airborne aircraft, ships and friendly/allied units are not affected. Fighter / armed UAV: one single target (nearest detected enemy in range). */
function airStrike(m){
  var u=unitOf(m.uid),n=0,tot=0;
  if(u.bomb){
    var c={lon:m.lon,lat:m.lat},R=aoeRadius(m),vic=UNITS_ON.filter(function(x){return x!==m&&hostile(m.own,x.own)&&aoeVictim(x)&&kmBetween(c,x)<=R;}),dm=[];
    vic.forEach(function(x){var d=cbDmg(m,x)*(x.cp||1);if(d>0)dm.push([x,d]);});
    dm.forEach(function(e){n++;tot+=e[1];e[0]._hit=true;damageTroop(e[0].id,e[1]);});
  }else{
    var best=cbBest(m,UNITS_ON.filter(function(x){return x!==m&&hostile(m.own,x.own)&&!isNavyUnit(x.uid)&&canEngage(m,x);}));
    if(best){var d1=cbDmg(m,best);if(d1>0){n=1;tot=d1;best._hit=true;damageTroop(best.id,d1);}}
  }
  m.res=n?TX('Saldırı: ','Strike: ')+n+TX(' birlik, ',' unit(s), ')+fmtN(tot)+TX(' hasar',' damage'):TX('Saldırı: hedef bulunamadı','Strike: no target found');
  fogDirty=true;
}
/* called when a troop reaches the end of its path */
function airArrive(m){
  if(!isJet(m))return;
  if(m.rtb){m.rtb=false;m.mission=false;m.hold=null;m.task='recon';if(m.base){m.lon=m.base.lon;m.lat=m.base.lat;}fogDirty=true;
    if(m.cont&&m.tgt){var e=airMoveTo(m,m.tgt.lon,m.tgt.lat);if(e)m.cont=false;} /* continuous mission: depart for the same target again */
    return;}
  if(!m.mission)return;
  if(m.task==='attack'){airStrike(m);airReturn(m);return;}
  if(!isUavId(m.uid))m.hold=AIR_RECON_H;               /* airplane recon: AIR_RECON_H hours then back; UAV recon stays until the player recalls it */
}
/* the base's province was conquered: jets of that base fly to the nearest friendly Air Base within their range and adopt it; none in range -> destroyed.
   There is no capacity limit for Air Bases. */
function airBaseLost(r){
  UNITS_ON.filter(function(m){return isJet(m)&&m.baseR===r&&sideOf(m.own).indexOf(OWNER[r])<0;}).forEach(function(m){
    var mr=airRangeKm(m),best=-1,bd=1e18,side=sideOf(m.own);
    WORLD.r.forEach(function(_,c){if(c===r||side.indexOf(OWNER[c])<0||!bldOf(c,'airbase'))return;var a=regAnchor(c),d=kmBetween(m,a);if(d<=mr&&d<bd){bd=d;best=c;}});
    if(best<0){removeTroop(m.id);return;}
    var a=regAnchor(best);m.base={lon:a.lon,lat:a.lat};m.baseR=best;m.cont=false;m.mission=true;m.rtb=true;m.hold=null;m.task='recon';m.path=null;m.dest={lon:a.lon,lat:a.lat};m.res='';fogDirty=true;});
}
/* every game tick: airplane recon timer */
function airTick(dh){
  UNITS_ON.slice().forEach(function(m){if(isJet(m)&&m.mission&&!m.dest&&m.hold!=null){m.hold-=dh;if(m.hold<=0)airReturn(m);}});}
function airStatusText(m){
  if(isHeli(m))return TX('Havada','Airborne');
  if(!isJet(m))return '';
  if(!m.mission)return TX('Yerde (üste)','On the ground at base');
  if(m.rtb)return TX('Üsse dönüyor','Returning to base')+(m.cont?TX(' · sürekli',' · continuous'):'')+(m.res?' · '+m.res:'');
  var tk=m.task==='attack'?TX('Saldırı','Attack'):TX('Keşif','Recon'),ct=m.cont?TX(' · sürekli',' · continuous'):'',rs=m.res?' · '+m.res:'';
  if(m.hold!=null)return tk+TX(': dönüşe ',': returns in ')+Math.max(0,Math.ceil(m.hold))+TX(' sa',' h')+ct+rs;
  return tk+(m.dest?TX(' görevi (havada)',' mission (airborne)'):TX(' – hedef bölgede (havada)',' – in the target area (airborne)'))+ct+rs;
}
/* Air Base loss: wrap the conquest function (defined in 06-interaction-start.js, which loads later; the wrapper is installed in 11-main via airInstall) */
function airInstall(){var _tp=transferProvince;transferProvince=function(r,to){var had=r>=0&&!!bldOf(r,'airbase'),ok=_tp(r,to);if(ok&&had)airBaseLost(r);return ok;};}
