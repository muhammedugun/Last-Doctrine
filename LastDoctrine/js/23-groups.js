/* ---------- armed groups: scenario logic (data in 02a-groups-data.js) ----------
   Only active in SCEN==='real2024'. At game start (before the armies are built) each group takes its provinces from the host country, then it gets its own
   AI (always 'aggressive'), treasury, a small irregular army, wars with its enemies and, if it has one, a sponsor (alliance + reinforcements every 3 game weeks).
   The AI can never make peace / alliances / trade with a group (they are not a state), so the wars last until one side loses all its provinces. */
function isGrp(c){for(var i=0;i<GROUPS.length;i++)if(GROUPS[i].ci===c)return true;return false;}
function grpEach(f){GROUPS.forEach(function(g){if(aiLive(g.ci))f(g);});}
function grpTransfer(){
  GROUPS.forEach(function(g){g.hosts={};
    g.regs.forEach(function(r){if(!WORLD.r[r])return;
      if(OWNER[r]!==g.ci){g.hosts[WORLD.r[r].c]=1;if(transferProvince(r,g.ci))PROV[r].pen=null;}});});
}
function grpWar(a,b){
  if(a===b||!aiLive(a)||!aiLive(b))return;var k=relKey(a,b);
  if(a===me||b===me){var o=a===me?b:a;WAR[o]=1;delete TRADE[o];delete ALLY[o];}
  else{AIW[k]=1;AIWST[k]=tH;delete AIA[k];delete AIT[k];}
}
function grpAlly(a,b){
  if(a===b||!aiLive(a)||!aiLive(b)||aiAtWar(a,b))return;var k=relKey(a,b);
  if(a===me||b===me)ALLY[a===me?b:a]=1;else AIA[k]=1;
}
function grpBase(a,b,v){var k=relKey(a,b);SB[k]=v;(SBN[a]||(SBN[a]=[])).push(b);(SBN[b]||(SBN[b]=[])).push(a);}
function grpRegister(c){
  var b=[1e9,1e9,-1e9,-1e9];
  OWNED[c].forEach(function(r){var q=WORLD.r[r].b;if(q[0]<b[0])b[0]=q[0];if(q[1]<b[1])b[1]=q[1];if(q[2]>b[2])b[2]=q[2];if(q[3]>b[3])b[3]=q[3];});
  if(b[0]<1e9)COUNTRIES[c].b=b;
  if(c===me)return;
  if(AIL.indexOf(c)<0)AIL.push(c);
  AIP[c]='aggressive';AIFAR[c]=false;AIS[c]=AIS[c]||{};
  AIMOD.forEach(function(m){if(AIS[c][m.id]==null)AIS[c][m.id]=tH+Math.random()*m.h;});
  if(typeof AIE!=='undefined'&&!AIE[c]){
    var ss=startStock(c),e={money:ss.money,mat:ss.mat,rp:ss.rp,man:ss.man,done:{},ract:[],inc:null,incH:-1},t=rsTechOf(c);
    Object.keys(t).forEach(function(u){for(var l=1;l<=t[u]&&l<=MAX_LVL;l++)e.done[u+':'+l]=true;});
    AIE[c]=e;
  }
}
/* irregular army: mostly infantry, a few light vehicles / rocket artillery, spread over the group's provinces; no airbases, no navy */
function grpSpawn(c,comp,sites,uid,lv,off){
  var size=MIL.stackMax,stacks=Math.max(1,Math.ceil(comp/size)),left=comp,n=0;
  for(var i=0;i<stacks&&left>0;i++){var k=Math.ceil(left/(stacks-i));if(milSpawn(c,uid,lv,k,sites[(off+i)%sites.length],Math.floor((off+i)/sites.length))>=0)n++;left-=k;}
  return stacks;
}
function grpMil(g){
  var c=g.ci,sites=milSites(c),tech=rsTechOf(c),budget=Math.round(milBudget(c)*g.str),plans=[],off=0;
  if(!sites.length)return;
  [['infantry',.7],['armor',.15],['longrange',.15]].forEach(function(p){var pl=milPlanClass(p[0],budget*p[1],tech);if(pl)plans=plans.concat(pl);});
  if(!plans.length)plans=[{uid:'infantry',lv:1,comp:Math.max(6,Math.round(budget*.7/30))}];
  plans.forEach(function(o){if(isNavyUnit(o.uid)||!isGroundUnit(o.uid))return;off+=grpSpawn(c,o.comp,sites,o.uid,o.lv,off);});
}
function grpDiplo(){
  grpEach(function(g){
    var en={};g.enemies.forEach(function(n){var e=cIdx(n);if(e>=0)en[e]=1;});Object.keys(g.hosts||{}).forEach(function(h){en[h]=1;});
    Object.keys(en).forEach(function(e){e=+e;if(!aiLive(e))return;grpWar(g.ci,e);grpBase(g.ci,e,-45);});
    var s=g.sponsor?cIdx(g.sponsor):-1;
    if(s>=0&&aiLive(s)&&!en[s]){grpAlly(g.ci,s);grpBase(g.ci,s,35);}
  });
  AIVER++;if(typeof tradeChanged==='function')tradeChanged();fogDirty=true;
}
function grpLabels(){
  var DR=.017453293;
  GROUPS.forEach(function(g){var L=typeof LABELS!=='undefined'&&LABELS[g.ci],o=OWNED[g.ci];if(!L||!o||!o.length)return;
    var sx=0,sy=0,sz=0;o.forEach(function(r){var a=regAnchor(r),lo=a.lon*DR,la=a.lat*DR,cl=Math.cos(la);sx+=cl*Math.cos(lo);sy+=Math.sin(la);sz+=-cl*Math.sin(lo);});
    var n=Math.sqrt(sx*sx+sy*sy+sz*sz)||1;L.x=sx/n;L.y=sy/n;L.z=sz/n;L.area=Math.max(250000,o.length*120000);});
}
function grpStart(){
  var any=false;
  grpEach(function(g){any=true;grpRegister(g.ci);grpMil(g);});
  if(!any)return;
  grpDiplo();grpLabels();
  if(typeof xpToast==='function')xpToast(TX('Silahlı gruplar sahada: IŞİD, YPG, PKK, TTP, Eş-Şebab, Boko Haram, JNIM ve diğerleri.','Armed groups are active: ISIS, YPG, PKK, TTP, Al-Shabaab, Boko Haram, JNIM and others.'));
}
(function(){
  /* game start: provinces change hands BEFORE the national armies are built, the groups are armed and wired afterwards */
  var sm=startMilitary;startMilitary=function(){
    var real=SCEN==='real2024'&&phase==='play';if(real)grpTransfer();
    var r=sm.apply(this,arguments);if(real)grpStart();return r;};
  /* new game / load: groups that own land (re)join the AI list */
  var ai=aiInit;aiInit=function(){var r=ai.apply(this,arguments);grpEach(function(g){grpRegister(g.ci);});grpLabels();return r;};
  var rw=resetWorld;resetWorld=function(){rw();GROUPS.forEach(function(g){var L=typeof LABELS!=='undefined'&&LABELS[g.ci];if(L)L.area=0;COUNTRIES[g.ci].b=[1e9,1e9,-1e9,-1e9];});};
  var lg=loadGame;loadGame=function(s){var r=lg.apply(this,arguments);grpLabels();return r;};
  /* a group is not a state: the AI never makes peace, alliances, trade deals or proposals with / from it (the sponsor alliance is set directly above) */
  ['aiMakePeace','aiMakeAlly','aiMakeTrade'].forEach(function(n){var f=window[n];if(typeof f!=='function')return;
    window[n]=function(a,b){if(isGrp(a)||isGrp(b))return false;return f.apply(this,arguments);};});
  var ap=window.aiPropose;if(typeof ap==='function')window.aiPropose=function(ci){if(isGrp(ci))return false;return ap.apply(this,arguments);};
  /* map colours */
  var mt=makeTextures;makeTextures=function(){var r=mt.apply(this,arguments);GROUPS.forEach(function(g){if(COLS)COLS[g.ci]=g.col;});return r;};
  /* sponsor support: every 3rd game week a sponsored group that is still alive gets one reinforcement stack */
  var wt=weeklyTrade;weeklyTrade=function(){var r=wt.apply(this,arguments);
    if(SCEN==='real2024'&&phase==='play'&&tWeek%3===0)grpEach(function(g){
      var s=g.sponsor?cIdx(g.sponsor):-1;if(s<0||!aiLive(s)||aiAtWar(s,g.ci))return;
      var sites=milSites(g.ci);if(!sites.length||aiTroopCountAll(g.ci)>=40)return;
      var tech=rsTechOf(g.ci),pl=milPlanClass('infantry',600,tech)||[{uid:'infantry',lv:1,comp:6}];
      milSpawn(g.ci,pl[0].uid,pl[0].lv,Math.max(3,pl[0].comp),sites[Math.floor(Math.random()*sites.length)],0);});
    return r;};
})();
