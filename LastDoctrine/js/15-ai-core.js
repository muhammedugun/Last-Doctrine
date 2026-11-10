
var AI_BUDGET_MS=4,aiRest=0;
var AIC={
  grace:72,
  reach:3500,
  distUnit:1000,minDist:.15,
  taxK:.5,bldK:1,
  garrNorm:600,mainDef:.5,
  vulnMin:.25,vulnMax:4,warsK:.3,warsMax:3,lossK:.5,
  topN:3,scoreNorm:100,
  warThresh:1,peaceThresh:.4,allyThresh:.5,tradeThresh:.5,
  allyDutyK:1.6,threatK:1.3,allyShield:.2,allyOfAllyShield:.3,betrayAt:1.3,
  minWar:240,coolPeace:720,propCool:120,propTtl:72,
  warChance:.01,worldWars:40,
  maxAllies:3,
  small:3,smallK:1.5,peaceK:2,farKm:7000,farK:1.5,maxThrottle:4,
  cacheH:3,scan:24,perFrame:2,logMax:60
};
var AI_PERS={
  aggressive:   {n:'Saldırgan',e:'Aggressive',   d:'Savaş ilanına ve fetihe meyilli',e2:'Inclined toward declaring war and conquest',
                 war:1.4,conquest:1.3,unprov:1,  opp:1,  peace:.5, ally:.6, trade:.5, betray:.1, maxWars:3,econ:.8,mil:1.5,res:1},
  defensive:    {n:'Savunmacı',e:'Defensive',    d:'Ordusunu korur, kışkırtılmadan saldırmaz, ittifaka açık',e2:'Preserves its military, avoids unprovoked attacks, open to alliances',
                 war:.7,conquest:.8,unprov:.25, opp:.8, peace:1.4,ally:1.5,trade:1,  betray:0,  maxWars:1,econ:1,mil:1.2,res:1},
  merchant:     {n:'Tüccar',e:'Merchant',       d:'Ticarete ve ekonomiye odaklanır',e2:'Focuses on trade and the economy',
                 war:.6,conquest:.7,unprov:.4,   opp:1,  peace:1.3,ally:1,  trade:2,  betray:.02,maxWars:1,econ:1.6,mil:.7,res:1.2},
  opportunistic:{n:'Fırsatçı',e:'Opportunistic', d:'Zayıflamış ülkeleri hedefler, ittifakı bozmaya yatkın',e2:'Targets weakened nations; prone to breaking alliances',
                 war:1,conquest:1,unprov:.8,     opp:2,  peace:.8, ally:.8, trade:.8, betray:1,  maxWars:2,econ:1,mil:1,res:1}
};
var AI_IDS=Object.keys(AI_PERS);

var AIP={},AIW={},AIWST={},AIA={},AIT={},AILAST={},AIPC={},AIQ=[],AIS={},AIFAR={},AILOG=[],AIX={h:-1},AIQID=0,aiRot=0,AIL=[];
var AIMOD=[];
function aiRegister(id,hours,fn,throttle){AIMOD.push({id:id,h:hours,fn:fn,thr:throttle!==false});}
function aiPers(c){return AI_PERS[AIP[c]]||AI_PERS.defensive;}
function aiTX(a,b){return TX(a,b);}
function aiName(c){return COUNTRIES[c].n;}

function aiLive(c){return c>=0&&!DEAD[c]&&OWNED[c]&&OWNED[c].length>0;}
function aiAtWar(a,b){if(a===b||a<0||b<0)return false;if(a===me)return !!WAR[b];if(b===me)return !!WAR[a];return !!AIW[relKey(a,b)];}
function aiAllied(a,b){if(a===b||a<0||b<0)return false;if(a===me)return !!ALLY[b];if(b===me)return !!ALLY[a];return !!AIA[relKey(a,b)];}
function aiTrades(a,b){if(a===me)return !!TRADE[b];if(b===me)return !!TRADE[a];return !!AIT[relKey(a,b)];}
function aiPartners(map,c){var o=[];Object.keys(map).forEach(function(k){var q=k.split('|'),a=+q[0],b=+q[1];if(a===c&&aiLive(b))o.push(b);else if(b===c&&aiLive(a))o.push(a);});return o;}
function aiWarsOf(c){var o=aiPartners(AIW,c);if(c!==me){if(WAR[c]&&aiLive(me))o.push(me);}else Object.keys(WAR).forEach(function(k){if(WAR[k]&&aiLive(+k))o.push(+k);});return o;}
function aiAlliesOf(c){var o=aiPartners(AIA,c);if(c!==me){if(ALLY[c]&&aiLive(me))o.push(me);}else Object.keys(ALLY).forEach(function(k){if(ALLY[k]&&aiLive(+k))o.push(+k);});return o;}
function aiTradeCount(c){var n=aiPartners(AIT,c).length;if(c!==me&&TRADE[c])n++;return n;}

(function(){
  var h=hostile;hostile=function(a,b){if(a!==b&&a>=0&&b>=0&&a!==me&&b!==me&&AIW[relKey(a,b)])return true;return h(a,b);};
  var dm=dipMayEnter;dipMayEnter=function(a,b){if(a>=0&&b>=0&&a!==b&&a!==me&&b!==me&&AIA[relKey(a,b)])return true;return dm(a,b);};
  var rp=relPersist;relPersist=function(a,b){if(a!==me&&b!==me&&a>=0&&b>=0){var k=relKey(a,b);return(AIA[k]?RELC.persist.ally:0)+(AIT[k]?RELC.persist.trade:0);}return rp(a,b);};
  var rs=relScore;relScore=function(a,b){if(a!==me&&b!==me&&a>=0&&b>=0&&a!==b&&AIW[relKey(a,b)])return-RELC.max;return rs(a,b);};
  var di=dipIncident;dipIncident=function(a,b){if(a!==me&&b!==me&&a>=0&&b>=0&&a!==b){if(!aiAtWar(a,b)&&aiLive(a)&&aiLive(b))aiDeclareWar(a,b,'incident');return;}di(a,b);};
})();

function aiRefresh(force){
  var h=Math.floor(tH/AIC.cacheH);if(!force&&AIX.h===h)return AIX;
  var mil=new Array(COUNTRIES.length),garr={},i;for(i=0;i<mil.length;i++)mil[i]=0;
  UNITS_ON.forEach(function(m){
    var v=unitVal(m.uid,m.lv,m.cp);
    if(m.xship&&m.cargo)m.cargo.forEach(function(g){mil[g.own]+=unitVal(g.uid,g.lv,g.cp);});
    mil[m.own]+=v;
    if(m.xship||isNavyUnit(m.uid))return;
    var r=findRegion(m.lon,m.lat);if(r<0)return;
    var g=garr[r]||(garr[r]={});g[m.own]=(g[m.own]||0)+v;
  });
  AIX={h:h,mil:mil,garr:garr};return AIX;
}
function aiShare(a,b){var X=aiRefresh(),x=X.mil[a],y=X.mil[b];return x+y>0?x/(x+y):.5;}
function aiDef(r,o){var g=aiRefresh().garr[r],s=0;if(g)for(var k in g)if(+k===o||aiAllied(+k,o))s+=g[k];return s;}

function aiProdValue(r,o){
  var v=provTax(r,o)*AIC.taxK;
  PROV[r].buildings.forEach(function(b){v+=(b.l||1)*AIC.bldK;});
  return v;
}
function aiVuln(ci,o,pers){
  var X=aiRefresh(),eps=100,ratio=Math.max(AIC.vulnMin,Math.min(AIC.vulnMax,(X.mil[ci]+eps)/(X.mil[o]+eps)));
  var others=aiWarsOf(o).filter(function(x){return x!==ci;}).length;
  var lost=Math.max(0,1-OWNED[o].length/Math.max(1,REG_OF[o].length));
  var v=ratio*(1+AIC.warsK*Math.min(AIC.warsMax,others))*(1+AIC.lossK*lost);
  return Math.pow(v,pers.opp);
}
function aiProvScore(ci,r,distKm,vuln){
  var o=OWNER[r],P=aiPers(ci),pv=PROV[r];
  var dist=Math.max(AIC.minDist,distKm/AIC.distUnit);
  var def=1+aiDef(r,o)/AIC.garrNorm+(pv.main?AIC.mainDef:0);
  if(vuln===undefined)vuln=aiVuln(ci,o,P);
  return(pv.vp+aiProdValue(r,o))*vuln/(dist*def)*P.conquest;
}
function aiAnchors(ci){return OWNED[ci].map(function(r){return regAnchor(r);});}
var AINC={};
function aiNearCached(ci,anc,r){
  var c=AINC[ci],sig=OWNED[ci].length+':'+OWNED[ci][0];
  if(!c||c.sig!==sig||tH-c.h>72)c=AINC[ci]={sig:sig,h:tH,d:{}};
  var v=c.d[r];if(v===undefined)v=c.d[r]=aiNearKm(anc,regAnchor(r));return v;
}
function aiNearKm(anchors,a){
  var best=1e9,DR=.017453293,ca=Math.cos(a.lat*DR),i,p,dy,dl,cm;
  for(i=0;i<anchors.length;i++){p=anchors[i];
    dy=p.lat-a.lat;if(dy<0)dy=-dy;if(dy*111.2>=best)continue;
    dl=p.lon-a.lon;if(dl<0)dl=-dl;if(dl>180)dl=360-dl;
    if(p._c===undefined)p._c=Math.cos(p.lat*DR);cm=p._c<ca?p._c:ca;
    if(12742*Math.asin(Math.min(1,cm*Math.sin(dl*DR/2)))>=best)continue;
    var d=kmBetween(p,a);if(d<best)best=d;}
  return best;
}
function aiTargets(ci){
  var anc=aiAnchors(ci),P=aiPers(ci),out=[];
  for(var o=0;o<COUNTRIES.length;o++){
    if(o===ci||!aiLive(o))continue;
    var vuln=aiVuln(ci,o,P),sc=[],near=1e9;
    OWNED[o].forEach(function(r){
      var d=aiNearCached(ci,anc,r);if(d<near)near=d;
      if(d>AIC.reach)return;
      sc.push({r:r,d:d,s:aiProvScore(ci,r,d,vuln)});
    });
    if(!sc.length)continue;
    sc.sort(function(x,y){return y.s-x.s;});var top=sc.slice(0,AIC.topN),sum=0;top.forEach(function(t){sum+=t.s;});
    out.push({c:o,near:near,score:sum/AIC.scoreNorm,prov:top});
  }
  out.sort(function(a,b){return b.score-a.score;});
  return out;
}

function aiProvoked(ci,o){return relScore(ci,o)<=RELC.threatAt||aiAlliesOf(ci).some(function(a){return aiAtWar(a,o);});}
function aiWarUtil(ci,t,raw){
  var o=t.c,P=aiPers(ci),u=t.score*P.war;
  if(!aiProvoked(ci,o))u*=P.unprov;
  u*=Math.max(.5,Math.min(1.5,1-relScore(ci,o)/100));
  if(aiAlliesOf(ci).some(function(a){return aiAtWar(a,o);}))u*=AIC.allyDutyK;
  if(aiAlliesOf(o).some(function(a){return aiAtWar(a,ci);})||relScore(ci,o)<=RELC.threatAt)u*=AIC.threatK;
  if(!raw){
    if(aiAllied(ci,o))u*=AIC.allyShield;
    else if(aiAlliesOf(ci).some(function(a){return aiAllied(a,o);}))u*=AIC.allyOfAllyShield;
  }
  return u;
}
function aiPeaceUtil(ci,o){
  var P=aiPers(ci),share=aiShare(ci,o),lost=Math.max(0,1-OWNED[ci].length/Math.max(1,REG_OF[ci].length));
  return P.peace*(1.4-1.8*share+AIC.peaceK*lost+.15*aiWarsOf(ci).length);
}
function aiAllyUtil(ci,o){
  var P=aiPers(ci),X=aiRefresh(),partner=X.mil[o]+X.mil[ci]>0?X.mil[o]/(X.mil[o]+X.mil[ci]):.5;
  var u=P.ally*(.25+(dipCommonEnemy(ci,o)?.5:0)+(aiWarsOf(ci).length?.2:0)+.4*partner);
  return u*Math.max(.3,1+relScore(ci,o)/100);
}
function aiTradeUtil(ci,o,near){
  var P=aiPers(ci),a=weeklyTax(ci),b=weeklyTax(o),size=Math.max(.2,Math.min(2,b/(a+1)));
  return P.trade*size*Math.max(.3,1+relScore(ci,o)/100)/(1+near/3000);
}
function aiWants(kind,t,f,near){
  if(kind==='peace')return aiPeaceUtil(t,f)>=AIC.peaceThresh;
  if(kind==='ally')return aiAllyUtil(t,f)>=AIC.allyThresh&&aiAlliesOf(t).length<AIC.maxAllies;
  if(kind==='trade')return aiTradeUtil(t,f,near||0)>=AIC.tradeThresh&&aiTradeCount(t)<slotLimit('trade',mainCount(t));
  return false;
}

function aiLog(txt,show){
  AILOG.push({h:Math.floor(tH),t:txt});if(AILOG.length>AIC.logMax)AILOG.shift();
  if(show&&typeof xpToast==='function')xpToast(txt);
}
function aiRel(a,b){return a===me||b===me||isAlly(a)||isAlly(b);}
function aiDeclareWar(a,b,why){
  if(phase!=='play'||a===b||!aiLive(a)||!aiLive(b)||aiAtWar(a,b))return false;
  var k=relKey(a,b),ok;
  if(b===me){ok=dipDeclareWar(a,a);if(ok)AIWST[k]=tH;
    if(ok)aiLog(aiName(a)+aiTX(' sana savaş ilan etti!',' declared war on you!'),true);return ok;}
  if(a===me)return false;
  AIW[k]=1;AIWST[k]=tH;delete AIA[k];delete AIT[k];
  relAddEv(a,b,RELC.warEv);
  aiAlliesOf(b).forEach(function(x){if(x!==a&&x!==me)relAddEv(a,x,RELC.warAllyEv);});
  AIQ=AIQ.filter(function(q){return q.from!==a&&q.from!==b;});
  aiLog(aiName(a)+aiTX(', '+aiName(b)+' ülkesine savaş ilan etti.',' declared war on '+aiName(b)+'.')+(why==='incident'?aiTX(' (sınır ihlali)',' (border incident)'):''),aiRel(a,b));
  return true;
}
function aiMakePeace(a,b){
  var k=relKey(a,b);
  if(a===me||b===me){var o=a===me?b:a;if(!WAR[o])return false;setWar(o,false);relFloor(me,o,RELC.peaceFloor);dipTurnBack(o);}
  else{if(!AIW[k])return false;delete AIW[k];relFloor(a,b,RELC.peaceFloor);}
  AILAST[k]=tH;delete AIWST[k];
  aiLog(aiName(a)+' – '+aiName(b)+aiTX(': barış yapıldı.',': peace made.'),aiRel(a,b));
  return true;
}
function aiMakeAlly(a,b){
  var k=relKey(a,b);
  if(a===me||b===me){var o=a===me?b:a;if(WAR[o]||ALLY[o])return false;ALLY[o]=1;fogDirty=true;relAddEv(me,o,RELC.allyEv);}
  else{if(AIW[k]||AIA[k])return false;AIA[k]=1;relAddEv(a,b,RELC.allyEv);}
  aiLog(aiName(a)+' & '+aiName(b)+aiTX(': ittifak kuruldu.',': alliance formed.'),aiRel(a,b));
  return true;
}
function aiBreakAlly(a,b){
  var k=relKey(a,b);
  if(a===me||b===me){var o=a===me?b:a;if(!ALLY[o])return false;delete ALLY[o];fogDirty=true;}
  else{if(!AIA[k])return false;delete AIA[k];}
  relAddEv(a,b,-RELC.allyEv);if(a!==me)reliAdd(a,-DIP.noAid);
  aiLog(aiName(a)+aiTX(', '+aiName(b)+' ittifakını bozdu.',' broke the alliance with '+aiName(b)+'.'),aiRel(a,b));
  return true;
}
function aiMakeTrade(a,b){
  var k=relKey(a,b);
  if(a===me||b===me){var o=a===me?b:a;if(!dipCan('trade',o))return false;signTrade(o);}
  else{if(AIT[k]||AIW[k])return false;AIT[k]=1;}
  aiLog(aiName(a)+' & '+aiName(b)+aiTX(': ticaret anlaşması.',': trade deal.'),aiRel(a,b));
  return true;
}
function aiApply(kind,a,b){return kind==='peace'?aiMakePeace(a,b):kind==='ally'?aiMakeAlly(a,b):kind==='trade'?aiMakeTrade(a,b):false;}

function aiPropose(ci,o,kind,near){
  var ck=kind+'|'+relKey(ci,o);if((AIPC[ck]||-1e9)>tH)return false;
  AIPC[ck]=tH+AIC.propCool;
  var p=dipPersuasion(kind,o,ci);if(dipVerdict(p.p)!=='accept')return false;
  if(o===me){
    if(AIQ.some(function(q){return q.from===ci&&q.kind===kind;}))return false;
    AIQ.push({id:++AIQID,kind:kind,from:ci,t0:tH});aiPropNotify();return false;
  }
  if(!aiWants(kind,o,ci,near))return false;
  return aiApply(kind,ci,o);
}
function aiPropValid(q){
  if(!aiLive(q.from))return false;
  if(q.kind==='peace')return atWar(q.from);
  if(q.kind==='ally')return !ALLY[q.from]&&!atWar(q.from);
  if(q.kind==='trade')return dipCan('trade',q.from);
  return false;
}
function aiPropName(k){return k==='peace'?aiTX('Barış','Peace'):k==='ally'?aiTX('İttifak','Alliance'):aiTX('Ticaret anlaşması','Trade deal');}
var aiPM=null,aiPBtn=null;
function aiPropUI(){
  if(aiPM||typeof scModal!=='function')return;
  SC_ICO.pr='<path d="M4 5h16v11H9l-5 4z"/><path d="M8 9h8M8 12h5"/>';
  aiPM=scModal('aiprop');aiPM.t.textContent=aiTX('Teklifler','Proposals');
  aiPBtn=scSideBtn('pr',aiTX('Gelen teklifler','Incoming proposals'),function(){aiPropRender();aiPM.o.hidden=false;});
  aiPM.b.addEventListener('click',function(e){
    var t=e.target.closest('[data-pa]');if(!t)return;
    var id=+t.getAttribute('data-id'),q=AIQ.find(function(x){return x.id===id;});
    if(q&&t.getAttribute('data-pa')==='yes'&&aiPropValid(q))aiApply(q.kind,me,q.from);
    AIQ=AIQ.filter(function(x){return x.id!==id;});aiPropRender();
  });
}
function aiPropRender(){
  if(!aiPM)return;
  AIQ=AIQ.filter(function(q){return tH-q.t0<AIC.propTtl&&aiPropValid(q);});
  var h='';
  AIQ.forEach(function(q){h+='<div class="ir"><span><b>'+esc(aiName(q.from))+'</b> – '+esc(aiPropName(q.kind))+'</span><span><button type="button" data-pa="yes" data-id="'+q.id+'">'+aiTX('Kabul','Accept')+'</button> <button type="button" class="red" data-pa="no" data-id="'+q.id+'">'+aiTX('Reddet','Decline')+'</button></span></div>';});
  aiPM.b.innerHTML=h||'<p class="dim">'+aiTX('Bekleyen teklif yok.','No pending proposals.')+'</p>';
  if(aiPBtn)aiPBtn.classList.toggle('pend',AIQ.length>0);
}
function aiPropNotify(){
  aiPropUI();aiPropRender();
  var q=AIQ[AIQ.length-1];if(q&&typeof xpToast==='function')xpToast(aiName(q.from)+aiTX(' bir teklif gönderdi: ',' sent a proposal: ')+aiPropName(q.kind));
}

function aiStrategy(ci){
  if(!aiLive(ci)||ci===me||phase!=='play')return;
  var P=aiPers(ci),wars=aiWarsOf(ci),T=null;
  wars.forEach(function(o){
    var k=relKey(ci,o);if(tH-(AIWST[k]||0)<AIC.minWar)return;
    if(aiPeaceUtil(ci,o)>=AIC.peaceThresh)aiPropose(ci,o,'peace');
  });
  T=aiTargets(ci);
  if(P.betray>0)aiAlliesOf(ci).forEach(function(a){
    var t=T.find(function(x){return x.c===a;});if(!t)return;
    if(aiWarUtil(ci,t,true)>=AIC.warThresh*AIC.betrayAt&&Math.random()<P.betray*.5)aiBreakAlly(ci,a);
  });
  if(tH>=AIC.grace&&aiWarsOf(ci).length<P.maxWars){
    var best=null,bu=0;
    T.forEach(function(t){
      var k=relKey(ci,t.c);
      if(aiAtWar(ci,t.c)||tH-(AILAST[k]||-1e9)<AIC.coolPeace)return;
      if(isAlly(ci)&&isAlly(t.c))return;
      var u=aiWarUtil(ci,t);if(u>bu){bu=u;best=t;}
    });
    if(best&&bu>=AIC.warThresh&&Object.keys(AIW).length<AIC.worldWars&&Math.random()<AIC.warChance*Math.min(3,bu/AIC.warThresh))aiDeclareWar(ci,best.c);
  }
  if(aiAlliesOf(ci).length<AIC.maxAllies){
    var ba=null,au=0;
    T.forEach(function(t){
      if(aiAtWar(ci,t.c)||aiAllied(ci,t.c))return;
      var u=aiAllyUtil(ci,t.c);if(u>au){au=u;ba=t;}
    });
    if(ba&&au>=AIC.allyThresh)aiPropose(ci,ba.c,'ally',ba.near);
  }
  if(aiTradeCount(ci)<slotLimit('trade',mainCount(ci))){
    var bt=null,tu=0;
    T.forEach(function(t){
      if(aiAtWar(ci,t.c)||aiTrades(ci,t.c))return;
      var u=aiTradeUtil(ci,t.c,t.near);if(u>tu){tu=u;bt=t;}
    });
    if(bt&&tu>=AIC.tradeThresh)aiPropose(ci,bt.c,'trade',bt.near);
  }
}
aiRegister('strategy',24,aiStrategy,true);

function aiAssign(c){
  var g=incomeGroup(c).k,vp=countryVp(c);
  var w={aggressive:.25+(vp>40?.15:0),defensive:.3+(vp<15?.15:0),merchant:.25+(g>=.75?.2:0),opportunistic:.2+(g<=.5?.1:0)};
  var sum=0;AI_IDS.forEach(function(id){sum+=w[id];});
  var x=Math.random()*sum;for(var i=0;i<AI_IDS.length;i++){x-=w[AI_IDS[i]];if(x<=0)return AI_IDS[i];}
  return AI_IDS[0];
}
function aiCenter(c){var b=COUNTRIES[c].b;return{lon:(b[0]+b[2])/200,lat:(b[1]+b[3])/200};}
function aiThrottle(ci){
  var m=1;
  if(!aiWarsOf(ci).length)m*=AIC.peaceK;
  if(OWNED[ci].length<AIC.small)m*=AIC.smallK;
  if(AIFAR[ci])m*=AIC.farK;
  return Math.min(m,AIC.maxThrottle);
}
function aiInit(){
  AIP={};AIW={};AIWST={};AIA={};AIT={};AILAST={};AIPC={};AIQ=[];AIS={};AIFAR={};AILOG=[];AIX={h:-1};AINC={};aiRot=0;
  AIL=PLAY.filter(function(c){return c!==me&&OWNED[c]&&OWNED[c].length>0;});
  var mc=aiCenter(me);
  AIL.forEach(function(c){
    AIP[c]=aiAssign(c);AIS[c]={};
    AIMOD.forEach(function(m){AIS[c][m.id]=tH+Math.random()*m.h;});
    AIFAR[c]=kmBetween(aiCenter(c),mc)>AIC.farKm;
  });
  aiPropRender();
}
function aiTick(){
  if(!tOn||tPaused||phase!=='play'||!AIL.length)return;
  if(aiRest>0){aiRest--;return;}
  var runs=0,n=AIL.length,scan=Math.min(AIC.scan,n),t0=performance.now();
  for(var i=0;i<scan&&runs<AIC.perFrame;i++){
    if(runs&&performance.now()-t0>AI_BUDGET_MS)break;
    var c=AIL[aiRot=(aiRot+1)%n];
    if(!aiLive(c)||c===me)continue;
    var S=AIS[c]||(AIS[c]={});
    for(var j=0;j<AIMOD.length;j++){
      var m=AIMOD[j];if(S[m.id]===undefined)S[m.id]=tH+Math.random()*m.h;
      if(tH<S[m.id])continue;
      if(runs&&performance.now()-t0>AI_BUDGET_MS){i=scan;break;}
      S[m.id]=tH+m.h*(m.thr?aiThrottle(c):1)*Math.max(1,tSpeed/2);
      try{m.fn(c);}catch(e){if(window.console)console.error('AI '+m.id+' '+aiName(c),e);}
      runs++;
    }
  }
  var spent=performance.now()-t0;if(spent>AI_BUDGET_MS)aiRest=Math.min(12,Math.floor(spent/AI_BUDGET_MS)-1);
  var hr=Math.floor(tH);if(hr!==aiTick._h){aiTick._h=hr;if(hr%6===0)aiPropRender();}
}
(function(){var tt=tickTime;tickTime=function(){tt();aiTick();};})();
(function(){var ts=timeStart;timeStart=function(){ts();aiInit();};})();
(function(){var rw=resetWorld;resetWorld=function(){rw();AIP={};AIW={};AIWST={};AIA={};AIT={};AILAST={};AIPC={};AIQ=[];AIS={};AIL=[];AIX={h:-1};aiPropRender();};})();

(function(){
  var sg=snapGame;snapGame=function(){var d=sg();d.ai={p:AIP,w:AIW,wst:AIWST,a:AIA,t:AIT,last:AILAST,pc:AIPC,q:AIQ,qid:AIQID};return d;};
  var lg=loadGame;loadGame=function(s){
    lg(s);if(phase!=='play')return;
    var d;try{d=JSON.parse(localStorage.getItem('ld_save_'+s));}catch(e){}
    if(!d||!d.ai)return;
    var a=d.ai;AIP=a.p||AIP;AIW=a.w||{};AIWST=a.wst||{};AIA=a.a||{};AIT=a.t||{};AILAST=a.last||{};AIPC=a.pc||{};AIQ=a.q||[];AIQID=a.qid||0;
    AIL.forEach(function(c){if(!AIP[c])AIP[c]=aiAssign(c);});
    aiPropRender();
  };
})();

window.GP.ai={
  pers:function(cn){var c=cIdx(cn);if(c<0)return 'no such country';var P=aiPers(c);return{id:AIP[c],name:P.e,weights:P};},
  set:function(cn,id){var c=cIdx(cn);if(c<0||!AI_PERS[id])return false;AIP[c]=id;return true;},
  targets:function(cn,n){var c=cn==null?-1:cIdx(cn);if(c<0)return 'no such country';aiRefresh(true);
    return aiTargets(c).slice(0,n||5).map(function(t){return{country:aiName(t.c),nearKm:Math.round(t.near),score:+t.score.toFixed(3),warUtil:+aiWarUtil(c,t).toFixed(3),
      provinces:t.prov.map(function(p){return WORLD.r[p.r].n+' '+p.s.toFixed(2)+' ('+Math.round(p.d)+' km)';})};});},
  run:function(cn){var c=cIdx(cn);if(c<0)return 'no such country';aiRefresh(true);aiStrategy(c);return 'ok';},
  wars:function(){return Object.keys(AIW).map(function(k){var q=k.split('|');return aiName(+q[0])+' x '+aiName(+q[1]);});},
  allies:function(){return Object.keys(AIA).map(function(k){var q=k.split('|');return aiName(+q[0])+' & '+aiName(+q[1]);});},
  trades:function(){return Object.keys(AIT).length;},
  war:function(a,b){var x=cIdx(a),y=cIdx(b);return x<0||y<0?'no such country':aiDeclareWar(x,y);},
  peace:function(a,b){var x=cIdx(a),y=cIdx(b);return x<0||y<0?'no such country':aiMakePeace(x,y);},
  log:function(){return AILOG.map(function(l){return 'h'+l.h+' '+l.t;});},
  queue:function(){return AIQ.map(function(q){return aiName(q.from)+': '+q.kind;});},
  state:function(){var cnt={};AI_IDS.forEach(function(id){cnt[id]=0;});AIL.forEach(function(c){cnt[AIP[c]]++;});
    return{countries:AIL.length,personalities:cnt,aiWars:Object.keys(AIW).length,aiAlliances:Object.keys(AIA).length,aiTrades:Object.keys(AIT).length,pending:AIQ.length};}
};
