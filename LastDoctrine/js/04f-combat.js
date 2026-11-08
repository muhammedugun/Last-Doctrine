/* ---------- COMBAT MODEL (automatic) ----------
   The player never fires. Combat starts when units of two nations at war are inside each other's attack range (ar) - detection rules: canEngage (04-units.js).
   One damage round ("tick") per in-game HOUR (1 s at x1, 4 per second at x4: the outcome does not depend on the game speed). Frames are split into small sub-steps (COMBAT.sub h)
   so fast game speeds do not skip over ranges. All damage of a round is computed first, then applied (simultaneous fire).
   Damage (single target) = K x n x A^2 / (A + D)   n = components of the attacker, A = its attack vs the target's class, D = the target's defence vs the attacker's class.
   A = 0 -> no damage. Defence reduces damage but never cancels it. Attack/defence are fixed (not tied to health); components are lost as health drops (damageTroop, 04-units.js).
   Target choice: the target that gives the highest damage (damage table); tie -> nearest. Players do not choose targets (air missions: the player chooses the target area).
   Area damage (fm 'a' ground units + bombing jets): no single target. The centre is the in-range enemy that maximises the total damage; EVERY enemy land unit and grounded aircraft
   within AOE_R[uid] km of it is hit (ships, airborne aircraft, buildings, own/allied units are not). Per victim: damage x victim components (merged = same total as separate units).
   Ballistic missiles (missile launcher Lv.1-2) are reduced by friendly Air Defense (25 % per component in range of the target point, max 75 %); Lv.3 = hypersonic, bombs and artillery cannot be intercepted.
   Movement: land and naval troops that have a target in range stop and fight (path kept, resumes afterwards); enemy land troops cannot pass through each other (COMBAT.block km).
   A new move order given while fighting = withdrawal (m.wd): the troop ignores stopping until it is out of combat / arrives. Aircraft never stop (jets fight through missions: airStrike).
   Flags (recomputed by cbScan): m._fight = has a target, m._hit = is being attacked, m._blk = blocked by an enemy land unit, m._cb = [{x,d}] damage list of this round. */
var COMBAT={K:1.0,sub:.05,maxSub:40,block:1.0};
var AOE_R={howitzer:5,ground_support:8,mlrs:12,bomber:20,missile_launcher:25};   /* area radius (km) by unit id */
var cbAcc=0;
/* ---------- MANUAL FIRE (long-range missile launchers) ----------
   The player's missile launchers do NOT fire by themselves by default: the player gives a fire order (m.fireAt = target point, inside the launcher's range).
   The salvo is one normal damage round on that point (area damage, interception rules unchanged) and goes off at the next hourly round; then the order is cleared.
   The player can switch a launcher to automatic fire (m.auto = true): it then behaves like every other unit. AI launchers always fire automatically. */
var fireId=0;
function isManualFire(a){return a.uid==='missile_launcher'&&a.own===me&&!a.auto;}
function aoeRadius(m){return AOE_R[m.uid]||AIR_BOMB_R_KM;}
function aoeVictim(x){return !isAirborne(x)&&!isNavyUnit(x.uid)&&!x.xship;}   /* land units and grounded aircraft */
/* damage of ONE round of attacker a on target t (all of a's components), before interception / area multiplier */
function cbDmg(a,t){
  var A=sOf(a).at[targetClassIdx(t)]||0;if(!(A>0))return 0;
  var D=sOf(t).df[CLASS_IDX[unitOf(a.uid).tc]]||0;
  return COMBAT.K*(a.cp||1)*A*A/(A+D);
}
function cbBest(a,list){var best=null,bd=-1,bk=1e18;
  list.forEach(function(x){var d=cbDmg(a,x),k=kmBetween(a,x);if(d>bd+1e-9||(Math.abs(d-bd)<=1e-9&&k<bk)){best=x;bd=d;bk=k;}});
  return bd>0?best:null;}
function cbIntercept(a,c,x){
  if(a.uid!=='missile_launcher'||a.lv>=3)return 0;
  var side=sideOf(x.own),k=0;
  UNITS_ON.forEach(function(y){if(y.uid==='air_defense'&&side.indexOf(y.own)>=0&&kmBetween(y,c)<=sOf(y).ar)k+=(y.cp||1);});
  return Math.min(.75,.25*k);
}
/* hostility between the countries that have units: only countries involved in a war can have enemies, so the scan compares those units only.
   (hostile() is the single source of truth; its result is cached until a war / alliance changes.) */
var cbHC=null;
function cbHostMap(){
  var C={},sig=friendly().join(',')+'|'+Object.keys(WAR).filter(function(k){return WAR[k];}).join(',');
  if(typeof AIW!=='undefined')sig+='|'+Object.keys(AIW).join(',')+'|'+Object.keys(ALLY).filter(function(k){return ALLY[k];}).join(',');
  if(cbHC&&cbHC.sig===sig)return cbHC.host;
  Object.keys(WAR).forEach(function(k){if(WAR[k])C[k]=1;});friendly().forEach(function(c){C[c]=1;});
  if(typeof AIW!=='undefined')Object.keys(AIW).forEach(function(k){var q=k.split('|');C[q[0]]=1;C[q[1]]=1;});
  var ids=Object.keys(C).map(Number),host={};
  ids.forEach(function(x){host[x]=ids.filter(function(y){return y!==x&&hostile(x,y);});});
  cbHC={sig:sig,host:host};return host;
}
var cbHU={};   /* per scan: units of the countries hostile to a given owner */
function cbHostUnits(own,host,by){
  var u=cbHU[own];if(u)return u;u=[];
  (host[own]||[]).forEach(function(o){if(by[o])u=u.concat(by[o]);});
  return cbHU[own]=u;
}
function cbAoeList(a,c,R,hu){var out=[];
  hu.forEach(function(x){if(x===a||!aoeVictim(x)||kmBetween(c,x)>R)return;
    var d=cbDmg(a,x)*(x.cp||1)*(1-cbIntercept(a,c,x));if(d>0)out.push({x:x,d:d});});
  return out;}
function cbHasWar(){for(var k in WAR)if(WAR[k])return true;return false;}
function cbScan(){
  var L=UNITS_ON;
  L.forEach(function(m){m._fight=false;m._hit=false;m._blk=false;m._cb=null;m._ctr=null;});
  if(!cbHasWar()){L.forEach(function(m){m.wd=false;});return;}
  var host=cbHostMap(),by={};cbHU={};
  L.forEach(function(m){(by[m.own]||(by[m.own]=[])).push(m);});
  L.forEach(function(a){
    if(isJet(a)||a.xship)return;                       /* jets fight through missions (airStrike); transports are unarmed */
    var hu=cbHostUnits(a.own,host,by);if(!hu.length)return;
    if(isGroundUnit(a.uid)&&hu.some(function(x){return isGroundUnit(x.uid)&&kmBetween(a,x)<=COMBAT.block;}))a._blk=true;
    if(!canFight(a))return;
    var u=sOf(a),cand=[];if(!(u.ar>0))return;
    if(isManualFire(a)){                               /* manual fire: only an explicit order fires, at the chosen point */
      if(a.fireAt&&kmBetween(a,a.fireAt)<=u.ar){var ml=cbAoeList(a,a.fireAt,aoeRadius(a),hu);if(ml.length){a._fight=true;a._cb=ml;a._ctr=a.fireAt;ml.forEach(function(e){e.x._hit=true;});}}
      return;}
    hu.forEach(function(x){
      if(kmBetween(a,x)>u.ar&&!(isJet(x)&&!x.mission))return;
      if(canEngage(a,x))cand.push(x);});
    if(!cand.length)return;
    var list=[],ctr=null;
    if(u.fm==='a'){var R=aoeRadius(a),bt=-1,bk=1e18;
      cand.forEach(function(c){var l=cbAoeList(a,c,R,hu),tot=0;l.forEach(function(e){tot+=e.d;});var k=kmBetween(a,c);
        if(tot>0&&(tot>bt+1e-9||(Math.abs(tot-bt)<=1e-9&&k<bk))){bt=tot;bk=k;list=l;ctr=c;}});
    }else{var b=cbBest(a,cand);if(b)list=[{x:b,d:cbDmg(a,b)}];}
    if(list.length){a._fight=true;a._cb=list;a._ctr=ctr;list.forEach(function(e){e.x._hit=true;});}
  });
  L.forEach(function(m){if(m.wd&&(!m.dest||!(m._fight||m._blk)))m.wd=false;});
}
/* troops that are fighting or blocked stand still (withdrawing troops and aircraft excepted) */
function cbStops(m){return (isGroundUnit(m.uid)||isNavyUnit(m.uid)||isHeli(m))&&!m.wd&&(!!m._fight||!!m._blk);}
/* one damage round: fresh scan, then every damage is applied at once */
function cbRound(){
  cbScan();var all=[];
  UNITS_ON.forEach(function(a){if(a._cb)a._cb.forEach(function(e){all.push(e);});});
  UNITS_ON.forEach(function(a){if(a.uid==='missile_launcher'&&a._cb&&a._cb.length&&a._ctr&&typeof lrAdd==='function')lrAdd(a,a._ctr);});
  var fired=[];UNITS_ON.forEach(function(a){if(a.fireAt){fired.push(a);}});
  all.forEach(function(e){damageTroop(e.x.id,e.d);});
  fired.forEach(function(a){if(!a._cb){troopMsg=TX('Atış boşa gitti: hedef bölgede düşman birliği yok veya menzil dışı.','Salvo wasted: no enemy units in the target area, or out of range.');}a.fireAt=null;});
  if(all.length||fired.length)troopSig='';
}
/* entry point called every frame by tickTime: sub-steps of movement + hourly damage rounds */
function advanceTroops(dh){
  var n=cbHasWar()?Math.min(COMBAT.maxSub,Math.max(1,Math.ceil(dh/COMBAT.sub))):1,s=dh/n;   /* sub-steps only matter while a war can produce combat */
  for(var i=0;i<n;i++){cbScan();moveTroops(s);cbAcc+=s;if(cbAcc>=1){cbAcc-=1;cbRound();}}
}
function cbStatusText(m){
  if(m._fight||m._hit)return TX('Çatışmada','In combat')+(m.wd?TX(' · geri çekiliyor',' · withdrawing'):'');
  if(m._blk)return TX('Düşman birlik yolu kapatıyor','Blocked by an enemy unit');
  return '';
}
/* a move order given to a fighting troop is a withdrawal */
(function(){var g=groundMoveTo,s=seaMoveTo;
  groundMoveTo=function(m,sn,noXp){var r=g(m,sn,noXp);if(!r&&m.dest)m.wd=true;return r;};
  seaMoveTo=function(m,sw){var r=s(m,sw);if(!r&&m.dest)m.wd=true;return r;};
  var am=airMoveTo;airMoveTo=function(m,lon,lat){var r=am(m,lon,lat);if(!r&&m.dest&&isHeli(m))m.wd=true;return r;};})();

/* player picked a fire target on the map: validate (range, enemy) and queue the salvo for the next round */
function fireClick(cx,cy){
  var m=troopOf(fireId);
  if(!m||!isManualFire(m)){fireEnd();return;}
  var p=pickLL(cx,cy);if(!p){troopMsg=TX('Hedef gezegenin üzerinde olmalı.','The target must be on the planet.');troopPanel(true);return;}
  var u=sOf(m);
  if(kmBetween(m,p)>u.ar){troopMsg=TX('Hedef menzil dışında (menzil ','Target out of range (range ')+fmtN(u.ar)+' km).';troopPanel(true);return;}
  var r=findRegion(p.lon,p.lat),R=aoeRadius(m),enemyLand=r>=0&&hostile(m.own,OWNER[r]),enemyUnit=UNITS_ON.some(function(x){return x!==m&&hostile(m.own,x.own)&&aoeVictim(x)&&kmBetween(p,x)<=R;});
  if(!enemyLand&&!enemyUnit){troopMsg=TX('Hedef bir düşman devleti ya da düşman birliği olmalı (savaşta olmalısınız).','The target must be an enemy state or enemy units (you must be at war).');troopPanel(true);return;}
  m.fireAt={lon:p.lon,lat:p.lat};fireEnd();troopMsg=TX('Atış emri verildi: bir sonraki turda ateşlenecek.','Fire order given: the salvo launches at the next round.');troopPanel(true);
}
function fireEnd(){fireId=0;if(canvas)canvas.classList.remove('mv');}
