/* ---------- TROOP SYSTEM ----------
   Terminology: a UNIT is a unit type (the UNITS catalogue, e.g. Main battle tank). A TROOP is the single entity on the map that the player selects and commands (an element of UNITS_ON).
   - Every command (move, mission) is given to one troop. A troop consists of ONE unit type at ONE level (m.uid, m.lv).
   - A troop's stats (speed, health, range, attack, defence) are the values of that unit type at that level (unitStats / sOf).
   - HEALTH is a single value per troop: m.hp is current, m.max is maximum (= component count x the type's health at that level).
   - COMPONENTS: m.cp (default 1) = how many single units the troop consists of. Same-type/same-level own troops merge automatically when one ARRIVES at a spot
     where another is standing still (end of a move, or newly produced); hp, max and cp add up. A stationary troop can be split (13-screens.js). Damage removes components:
     cp = ceil(hp / health of one unit). Attack/area damage scale with cp (compAtk). Neutral: merged = same total damage dealt and taken as the separate units.
   - PRODUCTION: one production order creates one troop. When the order completes, the troop appears directly on the map at the centre of the province that produced it.
     The level is the producing building's level at the moment the order was placed. */
var mvId=0,troopMsg='',troopSig='',lastFog=0,troopEl=document.getElementById('troop'),TROOP_STACK_KM=40;
function troopOf(id){return UNITS_ON.find(function(x){return x.id===id;})||null;}
/* level multipliers (Lv.1 / Lv.2 / Lv.3) - PLACEHOLDER. To tune a specific level of a type by hand, add
   lvs:[{...},{...},{...}] to the UNITS element (e.g. lvs:[{},{hp:350,sp:27},{hp:400}]); the given fields replace the multiplier. */
var LV_STAT={sp:[1,1,1],hp:[1,1.25,1.5],ar:[1,1,1],at:[1,1.25,1.5],df:[1,1.25,1.5]},STATS_C={};   /* Appendix A.4: only health, attack and defence grow with level; speed, range and sight do not */
function unitStats(uid,lv){
  var u=unitOf(uid);if(!u)return null;
  lv=Math.min(Math.max(Math.floor(+lv)||1,1),MAX_LVL);
  var key=uid+':'+lv;if(STATS_C[key])return STATS_C[key];
  var s={},f=LV_STAT,i=Math.min(lv,3)-1,ov=u.lvs&&u.lvs[lv-1];
  Object.keys(u).forEach(function(k){if(k!=='lvs')s[k]=u[k];});
  s.sp=Math.round(u.sp*f.sp[i]*10)/10;s.hp=Math.round(u.hp*f.hp[i]*10)/10;s.ar=Math.round(u.ar*f.ar[i]*10)/10;
  s.at=u.at.map(function(v){return Math.round(v*f.at[i]*100)/100;});s.df=u.df.map(function(v){return Math.round(v*f.df[i]*100)/100;});
  if(ov)Object.keys(ov).forEach(function(k){s[k]=ov[k];});
  s.lv=lv;STATS_C[key]=s;return s;
}
function sOf(m){return unitStats(m.uid,m.lv);}
function bLabel(m){var u=unitOf(m.uid);
  if(m.xship){xpLabel(m);return;}
  m.el.textContent=unitLabel(m);m.el.dataset.doc=doctrineOf(m.own);m.el.title=unitName(m.uid,m.lv,m.own)+' ('+u.n+') · '+doctrineName(doctrineOf(m.own))+TX(' · Seviye ',' · Level ')+m.lv+TX(' · can ',' · HP ')+fmtN(m.hp)+' / '+fmtN(m.max);}
function regAnchor(r){return REGA[r]||(REGA[r]=anchorInside(r,anchorOf(WORLD.r[r].p,WORLD.r[r].b)));}
function makeTroop(uid,c,lon,lat,opt){
  var s=unitStats(uid,opt&&opt.lv);
  if(!s||c<0||isNaN(+lon)||isNaN(+lat))return -1;
  if(isGroundUnit(uid)){var sn=routeSnap(+lon,+lat,300);if(sn){lon=sn.lon;lat=sn.lat;}}
  var el=document.createElement('span');unitsEl.appendChild(el);
  var mk=null;el.addEventListener('pointerdown',function(e){e.stopPropagation();});el.addEventListener('click',function(e){e.stopPropagation();if(typeof fireId!=='undefined'&&fireId&&troopOf(fireId)){fireClick(e.clientX,e.clientY);return;}if(mvId&&troopOf(mvId)){troopMoveClick(e.clientX,e.clientY);return;}if(e.ctrlKey||e.metaKey){grpToggle(mk.id);return;}if(mk)selectUnit(mk.id);});
  var m={id:++UID,uid:uid,lv:s.lv,own:c,lon:+lon,lat:+lat,el:el,shown:false,vis:false,mission:!!(opt&&opt.mission),dest:null,path:null,hp:s.hp,max:s.hp};
  if(unitOf(uid).k==='aircraft'){m.base={lon:+lon,lat:+lat};m.baseR=findRegion(+lon,+lat);}
  mk=m;UNITS_ON.push(m);bLabel(m);fogDirty=true;return m.id;
}
/* ---- automatic merging (only on arrival, only own stationary troops of the same type and level, any domain) ----
   same spot: ground = same route point (MERGE_KM), air/sea = same point (MERGE_KM); produced troop = anywhere in the producing province's stack (TROOP_STACK_KM). */
var MERGE_KM=1;
function compAtk(m){return sOf(m).at.map(function(v){return v*(m.cp||1);});}
function mergeInto(t,m){t.cp=(t.cp||1)+(m.cp||1);t.hp+=m.hp;t.max+=m.max;if(selU===m.id)selU=t.id;var _gi=selG.indexOf(m.id);if(_gi>=0){if(selG.indexOf(t.id)>=0)selG.splice(_gi,1);else selG[_gi]=t.id;}removeTroop(m.id);bLabel(t);fogDirty=true;return t;}
function mergeCandidate(m,ref,km){
  if(m.own!==me||phase!=='play'||m.xship||isAirborne(m)&&!isHeli(m))return null;
  if(isJet(m)&&(m.refit>0||m.strand))return null;   /* a refitting / stranded aircraft keeps its own status */
  return UNITS_ON.find(function(x){return x!==m&&!x.xship&&x.own===m.own&&x.uid===m.uid&&x.lv===m.lv&&!x.dest&&!(isJet(x)&&(x.refit>0||x.strand))&&!!x.mission===!!m.mission&&kmBetween(x,ref)<=km;})||null;
}
function mergeArrive(m){var t=mergeCandidate(m,m,MERGE_KM);if(t){mergeInto(t,m);troopSig='';}}
function removeTroop(id){
  var i=UNITS_ON.findIndex(function(x){return x.id===id;});if(i<0)return false;
  var m=UNITS_ON[i];if(m.el.parentNode)m.el.parentNode.removeChild(m.el);UNITS_ON.splice(i,1);
  if(mvId===id){mvId=0;if(canvas)canvas.classList.remove('mv');}
  var gi=selG.indexOf(id);if(gi>=0)selG.splice(gi,1);
  if(selU===id){if(selG.length){selU=selG[selG.length-1];if(selG.length<2)selG=[];grpClass();troopSig='';}else selectUnit(0);}
  else if(gi>=0){if(selG.length<2)selG=[];grpClass();troopSig='';}
  fogDirty=true;return true;
}
/* damage is subtracted from the troop's single health value; when health reaches 0 the troop is destroyed */
function damageTroop(id,amount){
  var m=troopOf(id);if(!m||!(+amount>0))return false;
  m.hp-=+amount;if(m.hp<=0.0001){if(m.xship&&typeof xpSunk==='function')xpSunk(m);removeTroop(id);return true;}
  var h1=sOf(m).hp,n=Math.max(1,Math.ceil(m.hp/h1-1e-9));
  if(n<(m.cp||1)){m.cp=n;m.max=n*h1;}
  bLabel(m);return true;
}
/* production order completed: a single troop at the province centre (with a small offset so troops standing at the same point do not cover each other) */
function spawnAtRegion(r,uid,lv){
  var a=regAnchor(r),k=0;if(isNavyUnit(uid)){var sp=seaPortPoint(r);if(sp){var sid=makeTroop(uid,me,sp.lon,sp.lat,{lv:lv}),sm=troopOf(sid);if(sm){var st=mergeCandidate(sm,sp,TROOP_STACK_KM);if(st){mergeInto(st,sm);return st.id;}}return sid;}}
  UNITS_ON.forEach(function(x){if(x.own===me&&kmBetween(x,a)<=TROOP_STACK_KM)k++;});
  var lon=a.lon,lat=a.lat;
  if(k&&!isGroundUnit(uid)){var ang=k*2.399963,rad=.06*Math.sqrt(k);lon+=rad*Math.cos(ang)/Math.max(.2,Math.cos(a.lat*.017453293));lat=Math.max(-89,Math.min(89,lat+rad*Math.sin(ang)));}
  var id=makeTroop(uid,me,lon,lat,{lv:lv}),nm=troopOf(id);
  if(nm&&isJet(nm))nm.baseR=r;
  if(nm){var t=mergeCandidate(nm,a,TROOP_STACK_KM);if(t){mergeInto(t,nm);return t.id;}}
  return id;
}
/* movement: a troop follows its path (m.path, waypoints) to the target; speed = unit speed (km/hour).
   Air/naval: one straight leg. Ground: the shortest path along the route network (04b-routes.js), the target may be any point on a route line. */
function bDomainOk(m,lon,lat){
  var k=unitOf(m.uid).k,r=findRegion(lon,lat);
  if(k==='navy')return r<0?'':TX('Donanma birlikleri yalnızca denizde hareket eder.','Naval units can only move at sea.');
  if(k==='heli'||k==='aircraft')return '';
  return r>=0?'':TX('Kara birlikleri denize gidemez.','Land units cannot go to sea.');
}
/* one movement step (called by advanceTroops in 04f-combat.js, which splits the frame into small sub-steps); troops that are fighting / blocked stand still (cbStops) */
function moveTroops(dh){
  var moved=false,arr=[];
  UNITS_ON.forEach(function(m){
    if(!m.dest||cbStops(m))return;
    var step=sOf(m).sp*dh;
    if(!m.path||!m.path.length)m.path=[m.dest];
    while(step>0&&m.path.length){
      var w=m.path[0],d=kmBetween(m,w);
      if(d<=step||d<.01){m.lon=w.lon;m.lat=w.lat;m.path.shift();step-=d;}
      else{var f=step/d,dl=w.lon-m.lon;if(dl>180)dl-=360;if(dl<-180)dl+=360;
        m.lon+=dl*f;m.lat+=(w.lat-m.lat)*f;if(m.lon>180)m.lon-=360;if(m.lon<-180)m.lon+=360;step=0;}
    }
    if(!m.path.length){m.dest=null;m.path=null;arr.push(m);}
    moved=true;});
  arr.forEach(function(m){if(UNITS_ON.indexOf(m)<0)return;
    if(m.xship){m.xarrived=!m.xman;return;}                 /* transport ship reached its landing: xpTick unloads it (04e-transport.js) */
    if(m.xp&&xpBoard(m))return;                           /* ground troop reached the port capital: boards its transport ship */
    airArrive(m);mergeArrive(m);});
  airTick(dh);xpTick(dh);
  if(moved){var now=performance.now();if(now-lastFog>200){lastFog=now;fogDirty=true;}}
}
function pickLL(cx,cy){
  if(!earthMesh)return null;
  var r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);var hit=ray.intersectObject(earthMesh,false)[0];if(!hit)return null;
  tmp.copy(hit.point);spin.worldToLocal(tmp);tmp.normalize();
  return{lon:Math.atan2(-tmp.z,tmp.x)*57.29578,lat:Math.asin(tmp.y)*57.29578};
}
/* orders for the whole selection: move order of ONE troop towards a map click; returns '' or an error text */
function orderMove(m,cx,cy){
  if(m.xship)return xpShipClick(m,cx,cy)||'';
  if(isGroundUnit(m.uid))return groundMoveClick(m,cx,cy)||'';
  if(isNavyUnit(m.uid))return seaMoveClick(m,cx,cy)||'';
  var p=pickLL(cx,cy);if(!p)return TX('Hedef gezegenin üzerinde olmalı.','The target must be on the planet.');
  var err=bDomainOk(m,p.lon,p.lat);if(err)return err;
  return isJet(m)||isHeli(m)?airMoveTo(m,p.lon,p.lat):(m.path=null,m.dest={lon:p.lon,lat:p.lat},'');
}
function grpMembers(){   /* own, orderable troops of the current selection (the group, or just the selected troop) */
  var p=selU?troopOf(selU):null,L=selG.map(troopOf).filter(function(x){return x&&x.own===me&&!x.xship;});
  if(L.length>=2)return L;
  return p&&p.own===me?[p]:[];
}
function grpSet(ids){   /* ids: own troops, >=1 */
  selectUnit(0);ids=ids.filter(function(i){return !!troopOf(i);});
  if(!ids.length)return;
  selU=ids[ids.length-1];selG=ids.length>1?ids.slice():[];grpClass();
  troopMsg=ids.length>1?ids.length+TX(' birlik seçildi.',' troops selected.'):'';troopPanel(true);
}
function grpToggle(id){   /* Ctrl + click: add / remove one own troop to / from the group */
  var m=troopOf(id);if(!m||m.own!==me||phase!=='play'||m.xship||!m.shown)return;
  var cur=grpMembers().map(function(x){return x.id;}),i=cur.indexOf(id);
  if(i>=0)cur.splice(i,1);else cur.push(id);
  if(!cur.length){selectUnit(0);return;}
  grpSet(cur);
}
function troopMoveClick(cx,cy){
  var m=troopOf(mvId);
  if(!m||m.own!==me){mvId=0;canvas.classList.remove('mv');return;}
  var G=grpMembers();if(G.indexOf(m)<0)G=[m];
  var errs=[],ok=0;
  G.forEach(function(g){var e=orderMove(g,cx,cy);if(e)errs.push(e);else ok++;});
  if(!ok){troopMsg=errs[0];troopPanel(true);return;}
  mvId=0;troopMsg=errs.length?errs.length+TX(' birlik bu hedefe gidemedi.',' troop(s) could not go to this target.'):'';canvas.classList.remove('mv');fogDirty=true;troopPanel(true);
}
/* ---- selected troop panel ---- */
function bk(t,x,c){var e=document.createElement(t);if(x!=null)e.textContent=x;if(c)e.className=c;return e;}
function bBtn(t,fn,dis){var b=bk('button',t);b.type='button';if(dis)b.disabled=true;b.addEventListener('click',function(){fn();});return b;}
function troopPanel(force){
  if(!troopEl)return;
  var m=selU?troopOf(selU):null;
  if(!m||!m.shown){if(!troopEl.hidden){troopEl.hidden=true;troopSig='';}return;}
  var u=sOf(m),own=m.own===me&&phase==='play',ally=isAlly(m.own);
  var sig=[m.id,m.lv,Math.ceil(m.hp),Math.ceil(m.max),m.cp||1,own,ally,!!m.dest,!!m.mission,!!m.rtb,!!m.cont,m.task||'',airSig(m),mvId===m.id,atWar(m.own)?1:0,troopMsg,(m._fight?1:0)+''+(m._hit?1:0)+(m._blk?1:0),m.xship?(m.cargo||[]).length+':'+(m.xcombat?1:0)+':'+(m.xarrived?Math.ceil(m.xhold||0):''):'',m.xp?m.xp.port+'>'+m.xp.landing:''].join('|');
  if(force||sig!==troopSig||troopEl.hidden){
    troopSig=sig;troopEl.innerHTML='';troopEl.hidden=false;
    var x=bk('button','×');x.type='button';x.id='troopX';x.setAttribute('aria-label',t('close'));x.addEventListener('click',function(){selectUnit(0);});troopEl.appendChild(x);
    troopEl.appendChild(bk('h2',unitName(m.uid,m.lv,m.own)));
    var dl=bk('dl');function row(a,b){dl.appendChild(bk('dt',a));dl.appendChild(bk('dd',b));}
    row(TX('Sahip','Owner'),COUNTRIES[m.own].n+(own?TX(' (sen)',' (you)'):ally?TX(' (müttefik)',' (ally)'):atWar(m.own)?TX(' (savaşta)',' (at war)'):''));
    row(TX('Sınıf','Class'),u.n+' · '+unitClass(u));row(TX('Doktrin','Doctrine'),doctrineName(doctrineOf(m.own)));
    row(TX('Seviye','Level'),m.lv+' / '+MAX_LVL);
    if(own||ally)row(TX('Can','HP'),fmtN(m.hp)+' / '+fmtN(m.max));
    else row(TX('Durum','Status'),TX('Can %','HP %')+Math.round(100*m.hp/m.max));
    troopEl.appendChild(dl);
    var bar=bk('div',null,'bar'),fill=bk('i');fill.style.width=Math.max(0,Math.min(100,100*m.hp/m.max)).toFixed(1)+'%';bar.appendChild(fill);troopEl.appendChild(bar);
    troopEl.appendChild(bk('small',statTxt(u)));
    troopEl.appendChild(bk('small',TX('Haritada: kırmızı kesikli halka = saldırı menzili, mavi halka = görüş menzili','On map: red dashed ring = attack range, blue ring = vision range')));
    troopEl.appendChild(bk('small',TX('Saldırı: ','Attack: ')+dmgTxt(compAtk(m))));
    troopEl.appendChild(bk('small',TX('Savunma: ','Defense: ')+dmgTxt(u.df)));
    if(u.k==='aircraft')troopEl.appendChild(bk('small',TX('Menzil (üsten): ','Range (from base): ')+fmtN(u.mr||0)+' km'));
    else if(u.k==='heli')troopEl.appendChild(bk('small',TX('Menzil: sınırsız · pistsiz','Range: unlimited · no base needed')));
    troopEl.appendChild(bk('small',null)).id='troopPos';
    if(m.xship&&(own||ally)){troopEl.appendChild(bk('small',TX('Yük: ','Cargo: ')+(m.cargo&&m.cargo.length?xpCargoText(m):TX('boş','empty'))));
      troopEl.appendChild(bk('small',TX('Çıkarma: ','Landing: ')+(m.xman?TX('denizde bekliyor','holding at sea'):xpName(m.xland))+(m.xarrived&&m.xhold>0?TX(' · kıyıya yanaşıyor: ',' · approaching the coast: ')+hrs(m.xhold):'')+(m.xcombat?TX(' · ÇATIŞMADA: karaya çıkamaz',' · IN COMBAT: cannot unload'):'')));}
    if(m.xp&&(own||ally))troopEl.appendChild(bk('small',TX('Deniz yolculuğu: ','Sea transit: ')+xpName(m.xp.port)+' → '+xpName(m.xp.landing)));
    if(troopMsg)troopEl.appendChild(bk('small',troopMsg));
    if(own){ /* transport ships: sail to a sea point, or land the cargo at a coastal province */
      var ac=bk('div',null,'acts');
      ac.appendChild(bBtn(mvId===m.id?TX('İptal','Cancel'):TX('Hareket','Move'),function(){mvId=mvId===m.id?0:m.id;troopMsg=mvId?(isGroundUnit(m.uid)?TX('Hedef için bir rota çizgisine tıkla (şehir olması gerekmez). Denizi geçmek için denize ya da karşı kıyıya tıkla: nakliye gemisi otomatik gelir.','Click a route line to choose a target (it need not be a city). To cross the sea, click the sea or the far coast: a transport ship is arranged automatically.')+xpPortHint():m.xship?TX('Gemiyi denizde bir noktaya göndermek için bir deniz rota çizgisine, yükü karaya çıkarmak için bir kıyı eyaletine tıkla.','Click a sea route line to sail there and hold, or a coastal province to land the cargo.'):isNavyUnit(m.uid)?TX('Hedef için bir deniz rota çizgisine tıkla.','Click a sea route line to choose a target.'):TX('Hedefi seçmek için haritaya tıkla.','Click the map to choose a target.')):'';canvas.classList.toggle('mv',!!mvId);troopPanel(true);}));
      if(m.dest)ac.appendChild(bBtn(TX('Durdur','Stop'),function(){if(isJet(m)&&m.mission)airAbort(m);else{m.dest=null;m.path=null;}troopPanel(true);}));
      if(u.k==='aircraft'){if(m.mission)ac.appendChild(bBtn(TX('Üsse dön','Return to base'),function(){airAbort(m);troopPanel(true);}));
        ac.appendChild(bBtn(TX('Sürekli görev: ','Continuous mission: ')+(m.cont?TX('açık','on'):TX('kapalı','off')),function(){m.cont=!m.cont;troopPanel(true);}));}
      troopEl.appendChild(ac);
    }
  }
  var pe=document.getElementById('troopPos');
  if(pe){var tx;if(m.dest&&(own||ally)){var d=routeRemain(m);tx=TX('Hedefe ','To target ')+fmtN(d)+' km · '+hrs(d/u.sp);}else tx=(own||ally)?(m.dest?TX('Hareket halinde','Moving'):TX('Beklemede','Idle')):'';
    if((own||ally)&&isGroundUnit(m.uid)){var lt=routeLocText(m);if(lt)tx+=(tx?' · ':'')+lt;}if((own||ally)&&(isJet(m)||isHeli(m))){var at2=airStatusText(m);if(at2)tx+=(tx?' · ':'')+at2;}var ct=cbStatusText(m);if(ct)tx+=(tx?' · ':'')+ct;if(pe.textContent!==tx)pe.textContent=tx;}
}


/* ---------- detection and engagement conditions ----------
   Direct fire (fm 'd'): the target must be in range AND detected by the attacker's side (itself + allies); an attacker that cannot detect does not take part in the engagement.
   Area damage (fm 'a': howitzer, rocket launcher, missile launcher, bombing): no detection requirement, range only.
   A UAV in the air is detected only by aircraft and UAVs in the air (on a mission) (7.6).
   This rule applies to the AI as well; the AI's DECISION modules, however, ignore fog (aiSees). */
function kmBetween(a,b){var DR=.017453293,la1=a.lat*DR,la2=b.lat*DR,s1=Math.sin((la2-la1)/2),s2=Math.sin((b.lon-a.lon)*DR/2),h=s1*s1+Math.cos(la1)*Math.cos(la2)*s2*s2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)));}
function sideOf(ci){return isAlly(ci)?friendly():[ci];}
function isUavId(id){return id==='uav'||id==='uav_unarmed';}
function isAirIha(m){return isUavId(m.uid)&&!!m.mission;}
function airDetects(ci,t){var side=sideOf(ci);return UNITS_ON.some(function(s){var u=sOf(s);return side.indexOf(s.own)>=0&&u.k==='aircraft'&&s.mission&&kmBetween(s,t)<=u.vr;});}
function detectedBy(ci,t){
  var side=sideOf(ci);if(side.indexOf(t.own)>=0)return true;
  if(isAirIha(t))return airDetects(ci,t);
  if(me>=0&&side.indexOf(me)>=0)return visNow(t.lon,t.lat);
  var r=findRegion(t.lon,t.lat);if(r>=0&&side.indexOf(OWNER[r])>=0)return true;
  return UNITS_ON.some(function(s){return side.indexOf(s.own)>=0&&givesSight(s)&&kmBetween(s,t)<=sOf(s).vr;});
}
/* engagement rules for aircraft targets:
   - an airborne UAV can be seen / hit ONLY by aircraft and UAVs that are themselves in the air (ground units, air defense, helicopters, ships never; area weapons never);
     whether it actually takes damage still follows the damage table (at = 0 -> no attack, e.g. UAV vs UAV).
   - a grounded airplane/UAV (at its base) is defenseless and can be hit by anything: a ground troop standing in the same province can hit it, besides range / area damage.
   - a grounded airplane/UAV cannot fight. */
function canEngage(a,t){var u=sOf(a);if(sideOf(a.own).indexOf(t.own)>=0)return false;
  if(!canFight(a))return false;
  if(!(u.at[targetClassIdx(t)]>0))return false;
  if(isAirIha(t)&&!(isJet(a)&&a.mission))return false;
  var d=kmBetween(a,t);
  if(isJet(t)&&!t.mission&&!isAirborne(a)){var r=findRegion(t.lon,t.lat);if(r>=0&&findRegion(a.lon,a.lat)===r)return true;}
  return canAttack(u,d,true)&&(u.fm==='a'||!!detectedBy(a.own,t));}   /* range test first: detectedBy scans every unit, so it only runs for targets already in range */
function fighters(list,t){return list.filter(function(a){return canEngage(a,t);});}
function aiSees(){return true;} /* the AI decision modules ignore fog; canEngage is still required to attack */
window.FOG={sight:function(id,lon,lat,km){SIGHT[id]={lon:+lon,lat:+lat,km:+km};fogDirty=true;},unsight:function(id){delete SIGHT[id];fogDirty=true;},radius:function(km){FOG_KM=+km;fogDirty=true;}};
