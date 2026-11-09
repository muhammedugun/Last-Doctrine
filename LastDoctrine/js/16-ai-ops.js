/* ---------- AI step 2 of 2: Economy module (12 h) and Operations module (6 h) ----------
   Tactics = automatic combat (04f-combat.js); units simply advance towards the objective they were given.
   Principles
   - Fair play: every AI country has its own treasury (AIE: money / materials / research points / manpower) that starts like the player's (ECO_START) and grows through the
     SAME income() function (tax, production buildings, conquest penalty, manpower cap) and the same weekly trade formula. Buildings cost bCost(), units cost u.c + manpower,
     slots / allowed() / one-of-each-type / queue limits / construction + production times / research tree and costs are the player's. Nothing is free.
   - Orders go through the player's own movement code: groundMoveTo (route network + automatic transport ships), seaMoveTo, air missions (base + range), heli flight.
     Border rule: before a move the AI checks the path with dipEnters / dipMayEnter and does not walk into a country it may not enter (that would be a border incident = war).
   - Decisions ignore fog (aiSees, v1); combat itself still needs detection (canEngage).
   - All numbers are PLACEHOLDERS for balancing: AIO (constants) and AIO.cls (unit-class preferences per personality).
   Console: GP.ai.econ('Rusya') / .units('Rusya') / .ops('Rusya') / .econRun('Rusya') / .objectives('Rusya') */

var AIO={
  maxCons:6,consPer:3,           /* simultaneous constructions = 1 + provinces / consPer, at most maxCons */
  queueMax:2,                    /* units waiting in one building (the game allows UNIT_QUEUE = 5) */
  unitCapBase:10,unitCapPer:1.5,unitCapMax:60,worldCap:700,   /* troop entities per country = base + per province (at most unitCapMax) and for all AI countries together (every troop is a map marker; merged stacks count once) */
  stackMax:6,                    /* a produced troop merges into an idle stack up to this many components */
  incTtl:6,advStep:1,            /* income cache lifetime (h); production / income step (h) */
  K:{finance:30,industry:35,research:18,barracks:14,armor_factory:10,airbase:7,port:5},   /* base value of a building */
  econDim:.5,milDim:.7,          /* diminishing returns per building of the same type already owned */
  minForce:150,                  /* smallest force (cost value) worth sending against a province */
  defKm:60,defRatio:1.2,         /* enemy ground troops within defKm of an own province = invasion */
  objN:8,maxOrders:20,blockH:48, /* objectives considered, orders per run, hours an unreachable objective is skipped */
  garrUnit:120,hazKm:700,deployMax:4,surplus:.5,   /* peacetime garrison: value per weight point, hazard distance, moves per run */
  stand:.7,                      /* artillery stops at 70 % of its attack range from the objective */
  airMinDmg:40                   /* a bomber needs at least this much expected damage to take off */
};
/* operations weights per personality: att = force ratio required before attacking a province, rsv = share of the army kept at home */
AI_PERS.aggressive.att=.8;AI_PERS.aggressive.rsv=.1;
AI_PERS.defensive.att=1.6;AI_PERS.defensive.rsv=.45;
AI_PERS.merchant.att=1.5;AI_PERS.merchant.rsv=.35;
AI_PERS.opportunistic.att=1.2;AI_PERS.opportunistic.rsv=.2;
/* unit-class preference per personality (Economy: what to produce / research) */
AIO.cls={
  aggressive:   {infantry:1,armor:1.3,longrange:.8,heli:.4,aircraft:.7,navy:.3},
  defensive:    {infantry:1.2,armor:.8,longrange:.8,heli:.3,aircraft:.4,navy:.3},
  merchant:     {infantry:1,armor:.7,longrange:.5,heli:.2,aircraft:.3,navy:.4},
  opportunistic:{infantry:1,armor:1,longrange:.7,heli:.3,aircraft:.5,navy:.3}
};

var AIE={},AIOS={},AIX2={h:0,wk:0},aiBlk={};

/* ================= Economy ================= */
function aiEconInit(){
  AIE={};AIOS={};AIX2={h:tH,wk:Math.floor(tH/ECON.weekHours)};
  AIL.forEach(function(c){
    var ss=startStock(c),e={money:ss.money,mat:ss.mat,rp:ss.rp,man:ss.man,done:{},ract:[],inc:null,incH:-1},t=rsTechOf(c);
    Object.keys(t).forEach(function(u){for(var l=1;l<=t[u]&&l<=MAX_LVL;l++)e.done[u+':'+l]=true;});
    AIE[c]=e;
  });
}
function aiInc(c,e){if(!e.inc||tH>=e.incH+AIO.incTtl){e.inc=income(c);e.incH=tH;}return e.inc;}
function aiHas(e,uid,l){return !!e.done[uid+':'+l];}
function aiRsLv(e,uid){var l=0;for(var i=1;i<=MAX_LVL;i++){if(aiHas(e,uid,i))l=i;else break;}return l;}
function aiTradeGain(a,b){
  var ea=weeklyTax(a),eb=weeklyTax(b),sum=ea+eb;if(!(sum>0))return 0;
  var ka=ECON.k0*(.5+ea/sum),bonus=Math.min(ECON.relationBonusMax,Math.max(0,relScore(a,b))/100);
  return Math.min(ECON.baseGain+sum*ka*(1+bonus),ea*ECON.capRatio);
}
function aiWeeklyTrade(){
  Object.keys(AIT).forEach(function(k){var q=k.split('|'),a=+q[0],b=+q[1];
    if(!aiLive(a)||!aiLive(b)||aiAtWar(a,b))return;
    if(AIE[a])AIE[a].money+=aiTradeGain(a,b);if(AIE[b])AIE[b].money+=aiTradeGain(b,a);});
  Object.keys(TRADE).forEach(function(k){var c=+k;if(!TRADE[k]||!AIE[c]||!aiLive(c)||WAR[c])return;AIE[c].money+=aiTradeGain(c,me);});
}
/* where a produced troop appears: the player's rules (province centre / sea node), merged into an idle stack of the same type */
function aiStack(m,ref){
  if(isAirborne(m)&&!isHeli(m))return m.id;
  var t=UNITS_ON.find(function(x){return x!==m&&!x.xship&&x.own===m.own&&x.uid===m.uid&&x.lv===m.lv&&!x.dest&&!x.mission&&(x.cp||1)<AIO.stackMax&&kmBetween(x,ref)<=TROOP_STACK_KM;});
  if(t){mergeInto(t,m);return t.id;}
  return m.id;
}
function aiSpawn(r,c,uid,lv){
  var a=regAnchor(r),k=0,id,nm;
  if(isNavyUnit(uid)){var sp=seaPortPoint(r);if(sp){id=makeTroop(uid,c,sp.lon,sp.lat,{lv:lv});nm=troopOf(id);return nm?aiStack(nm,sp):id;}}
  UNITS_ON.forEach(function(x){if(x.own===c&&kmBetween(x,a)<=TROOP_STACK_KM)k++;});
  var lon=a.lon,lat=a.lat;
  if(k&&!isGroundUnit(uid)){var ang=k*2.399963,rad=.06*Math.sqrt(k);lon+=rad*Math.cos(ang)/Math.max(.2,Math.cos(a.lat*.017453293));lat=Math.max(-89,Math.min(89,lat+rad*Math.sin(ang)));}
  id=makeTroop(uid,c,lon,lat,{lv:lv});nm=troopOf(id);
  if(nm&&isJet(nm))nm.baseR=r;
  return nm?aiStack(nm,a):id;
}
function aiTroopCount(c){var n=0;UNITS_ON.forEach(function(m){if(m.own===c&&!m.xship)n++;});return n;}
/* advance construction, unit queues and research of every AI country by dh hours (the player's rules, see advanceProduction in 08-production.js) */
function aiAdvance(dh){
  PROV.forEach(function(pv,r){
    var o=OWNER[r];if(o===me||!AIE[o])return;
    for(var i=pv.cons.length-1;i>=0;i--){var c=pv.cons[i];c.left-=dh;
      if(c.left<=0){pv.cons.splice(i,1);if(c.to===1)pv.buildings.push({t:c.t,l:1,q:[],p:0});else{var b=bldOf(r,c.t);if(b)b.l=c.to;}AIE[o].inc=null;}}
    if(!pv.buildings.length)return;
    var ef=eff(r);
    pv.buildings.forEach(function(b){
      if(!b.q.length)return;
      b.p+=dh*lvlMult(b.l)*ef;
      while(b.q.length){var q0=b.q[0],u=unitOf(q0.u),need=unitTime(u,q0.lv);if(b.p<need)break;b.p-=need;b.q.shift();aiSpawn(r,o,u.id,q0.lv);}
      if(!b.q.length)b.p=0;});
  });
  AIL.forEach(function(c){var e=AIE[c];if(!e)return;
    for(var i=e.ract.length-1;i>=0;i--){var a=e.ract[i];a.left-=dh;if(a.left<=0){e.done[a.u+':'+a.l]=true;e.ract.splice(i,1);}}});
}
function aiEconTick(){
  if(!tOn||tPaused||phase!=='play'||!AIL.length)return;
  if(tH-AIX2.h<AIO.advStep)return;
  var dh=Math.min(tH-AIX2.h,48);AIX2.h=tH;
  AIL.forEach(function(c){var e=AIE[c];if(!e||!aiLive(c))return;var inc=aiInc(c,e);
    e.money+=dh*inc.money;e.mat+=dh*inc.mat;e.rp+=dh*inc.rp;e.man=Math.min(inc.cap,e.man+dh*inc.man);});
  aiAdvance(dh);
  var wk=Math.floor(tH/ECON.weekHours);if(wk>AIX2.wk){AIX2.wk=wk;aiWeeklyTrade();}
}

/* ---- construction ---- */
function aiBldValue(P,e,b,ex,counts,nMain){
  var r1=bRate(b,1),dm=ex?(r1?(bRate(b,ex.l+1)-bRate(b,ex.l))/r1:lvlMult(ex.l+1)-lvlMult(ex.l)):1,n=counts[b.id]||0,K=AIO.K[b.id]||5,v;
  if(b.out){
    v=K*dm/(1+AIO.econDim*n);
    v*=b.out==='rp'?P.res:P.econ;
    if(b.out==='mat'){var ni=(counts.industry||0);if(!ni)v*=3;else if(e.mat<400)v*=2;}   /* materials are the bottleneck: units and buildings need them */
    if(b.out==='rp'&&!ex&&n>=1+Math.floor(nMain/4))return 0;
    return v;
  }
  if(!ex&&n>=1+Math.floor(nMain/1.5))return 0;                        /* enough production buildings of this kind */
  v=K*P.mil/(1+AIO.milDim*n);if(ex)v*=.6;if(!n)v*=b.id==='barracks'?4:1.5;
  return v;
}
function aiBuild(ci,e,P,budget){
  var own=OWNED[ci],cons=0,counts={},nMain=0,cands=[];
  own.forEach(function(r){var pv=PROV[r];if(pv.main)nMain++;cons+=pv.cons.length;
    pv.buildings.forEach(function(b){counts[b.t]=(counts[b.t]||0)+1;});pv.cons.forEach(function(c){if(c.to===1)counts[c.t]=(counts[c.t]||0)+1;});});
  var room=Math.min(AIO.maxCons,1+Math.floor(own.length/AIO.consPer))-cons;if(room<=0)return 0;
  own.forEach(function(r){var pv=PROV[r];
    BUILDINGS.forEach(function(b){
      if(consOf(r,b.id))return;
      var ex=bldOf(r,b.id),lvl;
      if(ex){if(ex.l>=MAX_LVL)return;lvl=ex.l+1;}else{if(!allowed(r,b)||usedSlots(pv)>=pv.slots)return;lvl=1;}
      var c=bCost(b,lvl);if(c[0]>budget||e.mat<c[1])return;
      var v=aiBldValue(P,e,b,ex,counts,nMain);if(!(v>0))return;
      cands.push({r:r,id:b.id,lvl:lvl,c:c,u:v/(c[0]+c[1]*1.5)});});});
  cands.sort(function(a,b){return b.u-a.u;});
  var spent=0,done={};
  for(var i=0;i<cands.length&&room>0;i++){var q=cands[i],k=q.r+q.id;
    if(done[k]||q.c[0]>budget-spent||e.mat<q.c[1])continue;
    e.money-=q.c[0];e.mat-=q.c[1];spent+=q.c[0];startCons(q.r,q.id,q.lvl);done[k]=1;room--;}
  return spent;
}

/* ---- unit production ---- */
function aiPickUnit(ci,e,bid,o,budget){
  var cl=AIO.cls[AIP[ci]]||AIO.cls.defensive,list=[],tot=0;
  UNITS.forEach(function(u){
    if(u.b!==bid||u.free||!aiHas(e,u.id,1))return;
    var lv=Math.min(Math.max(o.l,1),aiRsLv(e,u.id)),uc=unitCost(u,lv);
    if(uc[0]>budget||e.mat<uc[1]||e.man<u.man)return;
    var s=unitStats(u.id,lv),atk=0,df=0,i;
    for(i=0;i<7;i++){atk+=s.at[i];df+=s.df[i];}if(!(atk>0))return;
    var w=Math.sqrt(s.hp)*(atk+df/2)/(uc[0]+uc[1]*1.5)*(cl[u.k]||.3);w=w*w;
    list.push({u:u,lv:lv,w:w,c:uc});tot+=w;});
  if(!list.length)return null;
  var x=Math.random()*tot;for(var j=0;j<list.length;j++){x-=list[j].w;if(x<=0)return list[j];}
  return list[list.length-1];
}
function aiProduce(ci,e,P,budget){
  if(aiTroopCount(ci)>=Math.min(AIO.unitCapMax,AIO.unitCapBase+AIO.unitCapPer*OWNED[ci].length)||UNITS_ON.length>=AIO.worldCap)return 0;
  var spent=0,cand=[];
  OWNED[ci].forEach(function(r){PROV[r].buildings.forEach(function(b){
    if(!UNIT_CLASSES.some(function(c){return c.b===b.t;}))return;
    if(b.q.length<AIO.queueMax)cand.push({r:r,b:b});});});
  cand.sort(function(a,b){return a.b.q.length-b.b.q.length;});
  for(var i=0;i<cand.length;i++){
    var c=cand[i],p=aiPickUnit(ci,e,c.b.t,c.b,budget-spent);if(!p)continue;
    e.money-=p.c[0];e.mat-=p.c[1];e.man-=p.u.man;spent+=p.c[0];
    c.b.q.push({u:p.u.id,lv:p.lv,pc:p.c});if(c.b.q.length===1)c.b.p=0;}
  return spent;
}

/* ---- research ---- */
function aiResearch(ci,e,P){
  var slots=slotLimit('research',mainCount(ci));if(e.ract.length>=slots)return;
  var cl=AIO.cls[AIP[ci]]||AIO.cls.defensive,best=null,bv=0;
  UNITS.forEach(function(u){
    if(u.free)return;
    for(var l=1;l<=MAX_LVL;l++){
      if(aiHas(e,u.id,l))continue;
      if(l>1&&!aiHas(e,u.id,l-1))break;
      if(e.ract.some(function(a){return a.u===u.id&&a.l===l;}))break;
      var it=rsItem(u.id,l);if(e.money<it.money||e.rp<it.rp)break;
      var has=OWNED[ci].some(function(r){return !!bldOf(r,u.b);});
      var v=(cl[u.k]||.3)*P.mil*(l===1?1:.8)*(has?1.5:.5)/(it.money+it.rp*10+1);
      if(v>bv){bv=v;best={u:u.id,l:l,it:it};}
      break;}});
  if(!best)return;
  e.money-=best.it.money;e.rp-=best.it.rp;e.ract.push({u:best.u,l:best.l,left:best.it.h,tot:best.it.h});
}

function aiThreatened(ci){
  var H=aiHostiles(ci);return H.length>0;
}
function aiEconomy(ci){
  var e=AIE[ci];if(!e||!aiLive(ci)||ci===me||phase!=='play')return;
  var P=aiPers(ci),war=aiThreatened(ci);
  aiResearch(ci,e,P);
  var ms=Math.max(.1,Math.min(.85,.3*P.mil/P.econ+(war?.25:0)));    /* share of the treasury that goes to the army */
  var sb=aiBuild(ci,e,P,e.money*(1-ms));
  aiProduce(ci,e,P,e.money*Math.min(1,ms+(sb>0?0:.5)));
}
aiRegister('economy',12,aiEconomy,true);

/* ================= Operations ================= */
/* countries at war with ci (the player's side counts as one: allies of the player are hostile to its enemies and vice versa) */
function aiHostiles(ci){
  var out=aiWarsOf(ci).slice();
  if(isAlly(ci)&&ci!==me)Object.keys(WAR).forEach(function(k){if(WAR[k]&&aiLive(+k)&&out.indexOf(+k)<0)out.push(+k);});
  else if(WAR[ci])Object.keys(ALLY).forEach(function(k){if(ALLY[k]&&aiLive(+k)&&out.indexOf(+k)<0)out.push(+k);});
  return out;
}
function aiIdle(m){return !m.dest&&!m.xp&&!m._fight&&!m._blk&&!m.wd;}
function aiVal(m){return unitVal(m.uid,m.lv,m.cp);}
function aiPathOk(m,wps){
  var ev=dipEnters(m,wps);
  for(var i=0;i<ev.length;i++)if(!dipMayEnter(m.own,ev[i].c))return false;
  return true;
}
/* walk back `km` from the end of a waypoint list: a route point where artillery stops (null = already within range, stay) */
function aiStandoff(m,wp,km){
  var pts=[{lon:m.lon,lat:m.lat}].concat(wp),seg=[],L=0,i;
  for(i=1;i<pts.length;i++){var d=kmBetween(pts[i-1],pts[i]);seg.push(d);L+=d;}
  var tg=L-km;if(tg<=0)return null;
  var acc=0;for(i=0;i<seg.length;i++){if(acc+seg[i]>=tg){var f=seg[i]>0?(tg-acc)/seg[i]:0,p=llLerp(pts[i],pts[i+1],f);return routeSnap(p.lon,p.lat,15);}acc+=seg[i];}
  return null;
}
/* order a ground troop to province r. stand>0: artillery stand-off distance. Returns true when the troop got (or already has) a legal order */
function aiGoGround(m,r,stand){
  var a=regAnchor(r),sn=routeSnap(a.lon,a.lat,60),from=routeSnap(m.lon,m.lat,40);
  if(!sn||!from)return false;
  var wp=routePlan(from,sn),err;
  if(wp){
    if(!wp.length)return true;
    if(!aiPathOk(m,wp))return false;
    if(stand>0){var sp=aiStandoff(m,wp,stand);if(!sp)return true;sn=sp;}
    err=groundMoveTo(m,sn,true);
  }else{
    if(stand>0)return false;                              /* artillery never crosses a sea alone */
    var pl=xpCachedPlan(m,from,sn);if(!pl||pl.err||!aiPathOk(m,pl.toPort))return false;
    err=groundMoveTo(m,sn);
  }
  return !err;
}
function aiNearOwn(ci,p){
  var best=-1,bd=1e18;OWNED[ci].forEach(function(r){var d=kmBetween(p,regAnchor(r));if(d<bd){bd=d;best=r;}});
  return{r:best,d:bd};
}
/* enemy provinces worth attacking, best first: [{r,o,d,s}] */
function aiObjectives(ci){
  var H=aiHostiles(ci);if(!H.length)return[];
  var anc=aiAnchors(ci),P=aiPers(ci),out=[];
  H.forEach(function(o){var vuln=aiVuln(ci,o,P);
    OWNED[o].forEach(function(r){var d=aiNearCached(ci,anc,r);if(d>AIC.reach)return;out.push({r:r,o:o,d:d,s:aiProvScore(ci,r,d,vuln)});});});
  out.sort(function(a,b){return b.s-a.s;});
  return out.slice(0,AIO.objN);
}
function aiTask(m,kind,r){m.aiT={k:kind,r:r,t:tH};}

/* 1. defend: enemy ground troops inside (or capturing) an own province */
function aiDefend(ci,S,idle,ord){
  if(!idle.length)return idle;
  var H=UNITS_ON.filter(function(x){return !x.xship&&isGroundUnit(x.uid)&&hostile(ci,x.own);});
  var thr=[];
  OWNED[ci].forEach(function(r){var a=regAnchor(r),v=0;
    H.forEach(function(x){if(kmBetween(a,x)<=AIO.defKm)v+=aiVal(x);});
    var pv=PROV[r];if(pv.capT&&hostile(ci,pv.capT.by))v+=100;
    if(v>0)thr.push({r:r,v:v,w:(PROV[r].main?2:1)*v});});
  if(!thr.length)return idle;
  thr.sort(function(a,b){return b.w-a.w;});
  thr.forEach(function(t){
    if(ord.n>=AIO.maxOrders||!idle.length)return;
    var a=regAnchor(t.r),need=t.v*AIO.defRatio,have=0;
    UNITS_ON.forEach(function(x){if(x.own===ci&&isGroundUnit(x.uid)&&kmBetween(a,x)<=AIO.defKm)have+=aiVal(x);});
    idle.sort(function(p,q){return kmBetween(p,a)-kmBetween(q,a);});
    for(var i=0;i<idle.length&&have<need&&ord.n<AIO.maxOrders;i++){var m=idle[i];
      if(kmBetween(m,a)<=AIO.defKm)continue;
      if(aiGoGround(m,t.r,0)){aiTask(m,'def',t.r);have+=aiVal(m);ord.n++;idle.splice(i,1);i--;}}
  });
  return idle;
}
/* 2. attack: send enough force against the best reachable enemy provinces */
function aiAttack(ci,S,P,ground,idle,obj,ord){
  if(!obj.length||!idle.length)return idle;
  var total=0,busy=0;ground.forEach(function(m){var v=aiVal(m);total+=v;if(m.aiT&&m.aiT.k==='atk'&&(m.dest||m.xp))busy+=v;});
  var cap=total*(1-P.rsv)-busy;
  for(var oi=0;oi<obj.length&&ord.n<AIO.maxOrders&&idle.length&&cap>0;oi++){
    var o=obj[oi];if((S.blk[o.r]||0)>tH||!hostile(ci,OWNER[o.r]))continue;
    var a=regAnchor(o.r),def=aiDef(o.r,OWNER[o.r]),need=Math.max(AIO.minForce,def*P.att),have=0;
    ground.forEach(function(m){if(m.aiT&&m.aiT.k==='atk'&&m.aiT.r===o.r)have+=aiVal(m);});
    var assault=idle.filter(function(m){return unitOf(m.uid).k!=='longrange';}).sort(function(p,q){return kmBetween(p,a)-kmBetween(q,a);});
    var pick=[],sum=have;
    for(var i=0;i<assault.length&&sum<need;i++){pick.push(assault[i]);sum+=aiVal(assault[i]);}
    if(sum<need||sum-have>cap+1e-6)continue;                 /* not enough force (or it would empty the home guard): wait and keep building */
    var ok=0;
    pick.forEach(function(m){if(ord.n>=AIO.maxOrders)return;if(aiGoGround(m,o.r,0)){aiTask(m,'atk',o.r);ord.n++;ok++;idle.splice(idle.indexOf(m),1);cap-=aiVal(m);}});
    if(!ok){S.blk[o.r]=tH+AIO.blockH;continue;}
    idle.filter(function(m){return unitOf(m.uid).k==='longrange';}).forEach(function(m){      /* artillery / air defence / missiles follow and stop short */
      if(ord.n>=AIO.maxOrders||kmBetween(m,a)>2500)return;
      var st=sOf(m).ar*AIO.stand;
      if(aiGoGround(m,o.r,st)){aiTask(m,'sup',o.r);ord.n++;idle.splice(idle.indexOf(m),1);}});
  }
  return idle;
}
/* 3. deploy: spread idle troops over the own provinces that are weakest compared with their importance and nearby danger */
function aiDeploy(ci,idle,ord){
  if(!idle.length)return;
  var own=OWNED[ci],haz=[],Hs=aiHostiles(ci);
  Hs.forEach(function(o){OWNED[o].forEach(function(r){haz.push(regAnchor(r));});});
  Object.keys(REL).forEach(function(k){var q=k.split('|'),a=+q[0],b=+q[1];if(a!==ci&&b!==ci)return;var o=a===ci?b:a;
    if(aiLive(o)&&Hs.indexOf(o)<0&&relScore(ci,o)<=RELC.threatAt)OWNED[o].forEach(function(r){haz.push(regAnchor(r));});});
  var info=own.map(function(r){var a=regAnchor(r),near=1e9;haz.forEach(function(h){var d=kmBetween(a,h);if(d<near)near=d;});
    var w=(PROV[r].main?2:1)*(1+(near<AIO.hazKm?1.5:0)),G=w*AIO.garrUnit;
    return{r:r,w:w,G:G,def:aiDef(r,ci)};});
  var need=info.filter(function(x){return x.def<x.G;}).sort(function(a,b){return (b.G-b.def)-(a.G-a.def);}).slice(0,3);
  if(!need.length)return;
  var moved=0,byR={};info.forEach(function(x){byR[x.r]=x;});
  idle.forEach(function(m){
    if(moved>=AIO.deployMax||ord.n>=AIO.maxOrders)return;
    var np=aiNearOwn(ci,m);if(np.r<0||np.d>40)return;
    var cur=byR[np.r],v=aiVal(m);
    if(cur&&cur.def-cur.G<v*AIO.surplus&&cur.def<cur.G*1.5)return;                       /* the troop is needed where it stands */
    var tgt=need.find(function(x){return x.r!==np.r&&x.def<x.G;});if(!tgt)return;
    if(aiGoGround(m,tgt.r,0)){aiTask(m,'dep',tgt.r);tgt.def+=v;if(cur)cur.def-=v;moved++;ord.n++;}});
}
/* air: bombers / ground-support planes strike the densest enemy ground stack in range, fighters and armed UAVs hit detected enemy troops */
function aiAirGo(m,p){
  m.mission=true;m.rtb=false;m.hold=null;m.eng=false;m.task='attack';m.tgt={lon:p.lon,lat:p.lat};m.path=null;m.dest={lon:p.lon,lat:p.lat};m.res='';fogDirty=true;
}
function aiAirOps(ci,air,ord){
  if(!air.length)return;
  var hs=UNITS_ON.filter(function(x){return !x.xship&&!isNavyUnit(x.uid)&&!isAirborne(x)&&hostile(ci,x.own);});
  if(!hs.length)return;
  air.forEach(function(m){
    if(m.mission||m.dest||m.strand||m.refit>0||ord.n>=AIO.maxOrders||m.hp<m.max*.5)return;
    var u=sOf(m);if(!u.at.some(function(v){return v>0;}))return;
    var base=m.base||m,mr=airRangeKm(m)*.9,cand=hs.filter(function(x){return kmBetween(base,x)<=mr;}).sort(function(a,b){return kmBetween(base,a)-kmBetween(base,b);});
    if(!cand.length)return;
    var tgt=null;
    if(unitOf(m.uid).bomb){
      var R=aoeRadius(m),bs=0;
      cand.slice(0,10).forEach(function(c){var tot=0;hs.forEach(function(v){if(aoeVictim(v)&&kmBetween(c,v)<=R)tot+=cbDmg(m,v)*(v.cp||1);});if(tot>bs){bs=tot;tgt=c;}});
      if(bs<AIO.airMinDmg)tgt=null;
    }else{
      for(var i=0;i<cand.length;i++){var x=cand[i];if(cbDmg(m,x)>0&&detectedBy(ci,x)){tgt=x;break;}}
    }
    if(tgt&&aiPathOk(m,[tgt])){aiAirGo(m,tgt);ord.n++;}
  });
}
/* helicopters: attack helicopters join the offensive (unlimited range, free flight) */
function aiHeliOps(ci,heli,obj,ord){
  if(!heli.length||!obj.length)return;
  var o=obj.find(function(x){return (aiBlk[ci+'|'+x.r]||0)<=tH;});if(!o)return;
  var a=regAnchor(o.r);
  heli.forEach(function(m){
    if(unitOf(m.uid).id!=='attack_heli'||m.dest||ord.n>=AIO.maxOrders||kmBetween(m,a)<3)return;
    if(!aiPathOk(m,[a])){aiBlk[ci+'|'+o.r]=tH+AIO.blockH;return;}
    airMoveTo(m,a.lon,a.lat);ord.n++;});
}
/* navy: at war the idle fleet sails to the sea node of the best enemy coastal province, otherwise it waits at the biggest own port */
function aiNavyOps(ci,navy,obj,ord){
  var idle=navy.filter(function(m){return !m.dest&&!m._fight;});if(!idle.length)return;
  seaBuild();
  var tgt=-1;
  obj.some(function(o){if(COASTAL[o.r]&&SEA.port[o.r]!==undefined){tgt=o.r;return true;}return false;});
  if(tgt<0){
    var best=-1,bv=-1;OWNED[ci].forEach(function(r){if(!COASTAL[r]||SEA.port[r]===undefined)return;var v=(bldOf(r,'port')?10:0)+PROV[r].vp;if(v>bv){bv=v;best=r;}});
    tgt=best;
  }
  if(tgt<0)return;
  var nd=seaPortPoint(tgt);if(!nd)return;
  idle.forEach(function(m){
    if(ord.n>=AIO.maxOrders||kmBetween(m,nd)<30)return;
    var sw=seaSnap(nd.lon,nd.lat,300);if(!sw)return;
    if(!seaMoveTo(m,sw))ord.n++;});
}

function aiOps(ci){
  if(!aiLive(ci)||ci===me||phase!=='play')return;
  var S=AIOS[ci]||(AIOS[ci]={blk:{}}),P=aiPers(ci),ground=[],air=[],navy=[],heli=[];
  UNITS_ON.forEach(function(m){if(m.own!==ci||m.xship)return;
    if(isGroundUnit(m.uid))ground.push(m);else if(isNavyUnit(m.uid))navy.push(m);else if(isJet(m))air.push(m);else if(isHeli(m))heli.push(m);});
  var ord={n:0},idle=ground.filter(aiIdle);
  aiRefresh();
  idle=aiDefend(ci,S,idle,ord);
  var obj=tH>=AIC.grace?aiObjectives(ci):[];
  idle=aiAttack(ci,S,P,ground,idle,obj,ord);
  aiDeploy(ci,idle,ord);
  if(tH>=AIC.grace){aiAirOps(ci,air,ord);aiHeliOps(ci,heli,obj,ord);}
  aiNavyOps(ci,tH>=AIC.grace?navy:[],obj,ord);
}
aiRegister('ops',6,aiOps,true);

/* ================= glue: the player-centred rules that the AI's troops pass through ================= */
(function(){
  /* combat runs when ANY war exists, also between two AI countries */
  var hw=cbHasWar;cbHasWar=function(){return hw()||Object.keys(AIW).length>0;};
  /* automatic transport ships: the port list and the boarding rule follow the troop's owner, not the player */
  var XPC=-1,pp=xpPortProvinces,pl=xpPlan;
  xpPortProvinces=function(){
    if(XPC<0||XPC===me)return pp();
    seaBuild();var out=[];(OWNED[XPC]||[]).forEach(function(r){if(COASTAL[r]&&SEA.port[r]!==undefined&&bldOf(r,'port'))out.push(r);});return out;};
  xpPlan=function(m,from,T){XPC=m.own;try{return pl(m,from,T);}finally{XPC=-1;}};
  /* a conquered / lost province changes both income streams */
  var tp=transferProvince;transferProvince=function(r,to){var from=OWNER[r],ok=tp(r,to);if(ok){if(AIE[from])AIE[from].inc=null;if(AIE[to])AIE[to].inc=null;}return ok;};
  var tt=tickTime;tickTime=function(){tt();aiEconTick();};
  var ts=timeStart;timeStart=function(){ts();aiEconInit();};
  var rw=resetWorld;resetWorld=function(){rw();AIE={};AIOS={};aiBlk={};};
  var sg=snapGame;snapGame=function(){var d=sg();var e={};Object.keys(AIE).forEach(function(k){var o=AIE[k];e[k]={money:o.money,mat:o.mat,rp:o.rp,man:o.man,done:o.done,ract:o.ract};});d.ai2={e:e};return d;};
  var lg=loadGame;loadGame=function(s){
    lg(s);if(phase!=='play')return;
    var d;try{d=JSON.parse(localStorage.getItem('ld_save_'+s));}catch(x){}
    aiEconInit();
    if(d&&d.ai2&&d.ai2.e)Object.keys(d.ai2.e).forEach(function(k){var o=d.ai2.e[k];if(AIE[k]){AIE[k].money=o.money;AIE[k].mat=o.mat;AIE[k].rp=o.rp;AIE[k].man=o.man;AIE[k].done=o.done||AIE[k].done;AIE[k].ract=o.ract||[];AIE[k].inc=null;}});
  };
})();

/* ================= console ================= */
(function(){
  var g=window.GP.ai;
  g.econ=function(cn){var c=cIdx(cn);if(c<0||!AIE[c])return 'no such AI country';var e=AIE[c],inc=aiInc(c,e);
    var cnt={};OWNED[c].forEach(function(r){PROV[r].buildings.forEach(function(x){cnt[x.t+' L'+x.l]=(cnt[x.t+' L'+x.l]||0)+1;});});
    return{money:Math.round(e.money),mat:Math.round(e.mat),rp:Math.round(e.rp),man:Math.round(e.man)+' / '+Math.round(inc.cap),
      income:{money:+inc.money.toFixed(1),mat:+inc.mat.toFixed(1),rp:+inc.rp.toFixed(1)},buildings:cnt,
      constructing:OWNED[c].reduce(function(n,r){return n+PROV[r].cons.length;},0),research:e.ract.map(function(a){return a.u+':'+a.l+' '+Math.ceil(a.left)+'h';}),
      troops:aiTroopCount(c)};};
  g.units=function(cn){var c=cIdx(cn);if(c<0)return 'no such country';var o={};UNITS_ON.forEach(function(m){if(m.own===c&&!m.xship){var k=m.uid+' L'+m.lv;o[k]=(o[k]||0)+(m.cp||1);}});return o;};
  g.econRun=function(cn){var c=cIdx(cn);if(c<0)return 'no such country';aiRefresh(true);aiEconomy(c);return 'ok';};
  g.ops=function(cn){var c=cIdx(cn);if(c<0)return 'no such country';aiRefresh(true);aiOps(c);return 'ok';};
  g.objectives=function(cn){var c=cIdx(cn);if(c<0)return 'no such country';aiRefresh(true);
    return aiObjectives(c).map(function(o){return WORLD.r[o.r].n+' ('+aiName(o.o)+') '+o.s.toFixed(2)+' '+Math.round(o.d)+' km';});};
  g.tasks=function(cn){var c=cIdx(cn);if(c<0)return 'no such country';var o={};UNITS_ON.forEach(function(m){if(m.own===c&&m.aiT){var k=m.aiT.k+(m.dest||m.xp?' (moving)':' (arrived)');o[k]=(o[k]||0)+1;}});return o;};
})();
