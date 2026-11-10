var DIP={relStart:.4,warOnAlly:.3,noAid:.1,recover:.02,aidDays:30,aidRelPer:200,aidRelMax:10,stepKm:6};
var RELIAB={},AIDT={},DUTY={},dipMon=null,dipHr=-1;
function reliab(ci){var v=RELIAB[ci];return v===undefined?DIP.relStart:v;}
function reliAdd(ci,d){RELIAB[ci]=Math.max(0,Math.min(1,Math.round((reliab(ci)+d)*1e4)/1e4));}
function reliTxt(ci){return reliab(ci).toFixed(2);}

var RELC={max:50,decay:2,peaceFloor:-20,warEv:-50,warAllyEv:-20,noAidEv:-10,allyEv:10,aidCap:20,common:20,threatAt:-20,
  pers:{acc:0,counter:-25},W:{trade:20,peace:35,pass:50,ally:70},cnt:{ally:['pass','trade'],pass:['trade'],trade:[],peace:[]},
  persist:{ally:20,trade:3,pass:5}};
var AIDM={},dipAidGain=0;
function relKey(a,b){return a<b?a+'|'+b:b+'|'+a;}
function relClamp(v){return Math.max(-RELC.max,Math.min(RELC.max,v));}
function relEv(a,b){return REL[relKey(a,b)]||0;}
function relPersist(a,b){
  var o=a===me?b:(b===me?a:-1);if(o<0)return 0;
  return(ALLY[o]?RELC.persist.ally:0)+(TRADE[o]?RELC.persist.trade:0)+(PASS[o]?RELC.persist.pass:0);
}
function relScore(a,b){
  if(a===b||a<0||b<0)return 0;
  var o=a===me?b:(b===me?a:-1);if(o>=0&&atWar(o))return-RELC.max;
  return relClamp(relPersist(a,b)+relEv(a,b));
}
function relAddEv(a,b,d){
  if(a===b||a<0||b<0||!d)return;var k=relKey(a,b),v=relClamp((REL[k]||0)+d);
  if(v)REL[k]=v;else delete REL[k];
}
function relFloor(a,b,f){var sc=relScore(a,b);if(sc<f)relAddEv(a,b,f-sc);}
function relSetTotal(c,v){var k=relKey(me,c),e=relClamp(Math.round(v))-relPersist(me,c);e=relClamp(e);if(e)REL[k]=e;else delete REL[k];}
function relDecay(){
  Object.keys(REL).forEach(function(k){
    var q=k.split('|'),a=+q[0],b=+q[1],o=a===me?b:(b===me?a:-1);
    if(o>=0&&atWar(o))return;
    var v=REL[k];v=v>0?Math.max(0,v-RELC.decay):Math.min(0,v+RELC.decay);
    if(v)REL[k]=v;else delete REL[k];
  });
}
function relMigrate(old,meIdx){
  var out={};Object.keys(old||{}).forEach(function(k){
    if(k.indexOf('|')>=0){out[k]=old[k];return;}
    var v=relClamp(Math.round(old[k]));if(v)out[relKey(meIdx,+k)]=v;});
  return out;
}
function unitVal(uid,lv,cp){var u=unitOf(uid);return u?(cp||1)*u.c[0]*unitMult(lv||1):0;}
function milStrength(c){
  var s=0;
  UNITS_ON.forEach(function(m){
    if(m.own===c)s+=unitVal(m.uid,m.lv,m.cp);
    if(m.xship&&m.cargo)m.cargo.forEach(function(g){if(g.own===c)s+=unitVal(g.uid,g.lv,g.cp);});
  });
  return s;
}
function relMil(a,b){var x=milStrength(a),y=milStrength(b),t=x+y;return t>0?x/t:.5;}
function dipThreats(k){
  var out={};
  if(isAlly(k))Object.keys(WAR).forEach(function(x){if(WAR[x]&&!DEAD[+x])out[x]=1;});
  Object.keys(REL).forEach(function(key){
    var q=key.split('|'),a=+q[0],b=+q[1];if(a!==k&&b!==k)return;
    var o=a===k?b:a;if(!DEAD[o]&&relScore(k,o)<=RELC.threatAt)out[o]=1;});
  return out;
}
function dipCommonEnemy(a,b){
  var ta=dipThreats(a),tb=dipThreats(b);
  for(var x in ta)if(tb[x]&&+x!==a&&+x!==b)return RELC.common;
  return 0;
}
function dipPersuasion(kind,to,from){
  from=from===undefined?me:from;
  var R=reliab(from),ms=relMil(from,to),rs=relScore(from,to),ce=dipCommonEnemy(from,to),w=RELC.W[kind];
  return{p:100*R*(.5+ms)+rs+ce-w,R:R,ms:ms,rel:rs,ce:ce,w:w};
}
function dipVerdict(p){return p>=RELC.pers.acc?'accept':(p>=RELC.pers.counter?'counter':'reject');}
function dipCan(kind,c){
  if(kind==='peace')return atWar(c);
  if(atWar(c)||DEAD[c])return false;
  if(kind==='trade')return !TRADE[c]&&canTrade(c)&&tradeCount()<tradeLimit();
  if(kind==='pass')return !PASS[c];
  if(kind==='ally')return !ALLY[c];
  return false;
}
function dipCounterFor(kind,c,from){
  var alts=RELC.cnt[kind]||[];
  for(var i=0;i<alts.length;i++)if(dipCan(alts[i],c)&&dipPersuasion(alts[i],c,from).p>=RELC.pers.acc)return alts[i];
  return null;
}

function dipDeclareWar(c,aggr){
  if(phase!=='play'||c<0||c===me||DEAD[c]||atWar(c))return false;
  aggr=aggr===undefined?me:aggr;
  var wasAlly=!!ALLY[c],target=aggr===me?c:me,affected=[];
  if(target===me)Object.keys(ALLY).forEach(function(k){if(ALLY[k]&&!DEAD[+k])affected.push(+k);});
  else if(wasAlly)Object.keys(ALLY).forEach(function(k){if(+k!==c&&ALLY[k]&&!DEAD[+k])affected.push(+k);});
  setWar(c,true);delete PASS[c];delete DUTY[c];
  relAddEv(aggr,target,RELC.warEv);
  affected.forEach(function(x){if(x!==aggr)relAddEv(aggr,x,RELC.warAllyEv);});
  if(wasAlly&&aggr===me)reliAdd(me,-DIP.warOnAlly);
  return true;
}
function dipMayEnter(a,b){
  if(a<0||b<0||a===b)return true;
  if(isAlly(a)&&isAlly(b))return true;
  if(hostile(a,b))return true;
  return a===me&&!!PASS[b];
}
function dipIncident(a,b){
  var enemy=a===me?b:(b===me?a:-1);if(enemy<0||atWar(enemy)||DEAD[enemy])return;
  dipDeclareWar(enemy,a);
  xpToast(TX('Sınır ihlali: '+COUNTRIES[a].n+' birlikleri '+COUNTRIES[b].n+' topraklarına girdi. Savaş başladı!',COUNTRIES[a].n+' units entered '+COUNTRIES[b].n+'. War has begun!'));
}

function dipLerp(a,b,f){var dl=b.lon-a.lon;if(dl>180)dl-=360;if(dl<-180)dl+=360;var lon=a.lon+dl*f;if(lon>180)lon-=360;if(lon<-180)lon+=360;return{lon:lon,lat:a.lat+(b.lat-a.lat)*f};}
function dipOwnerAt(p){var r=findRegion(p.lon,p.lat);return r<0?-1:OWNER[r];}
function dipEnters(start,wps,stepKm){
  stepKm=stepKm||DIP.stepKm;var out=[],a={lon:start.lon,lat:start.lat},last=dipOwnerAt(a);
  for(var i=0;i<wps.length;i++){
    var b=wps[i],n=Math.max(1,Math.ceil(kmBetween(a,b)/stepKm)),pf=0;
    for(var k=1;k<=n;k++){var f=k/n,o=dipOwnerAt(dipLerp(a,b,f));
      if(o>=0&&o!==last){out.push({c:o,seg:i,a:a,b:b,f0:pf,f1:f});last=o;}
      pf=f;}
    a=b;}
  return out;
}
function dipPreview(m,cx,cy){
  var out=[];
  function scan(wps){dipEnters(m,wps).forEach(function(e){if(e.c!==m.own&&!dipMayEnter(m.own,e.c)&&out.indexOf(e.c)<0)out.push(e.c);});}
  if(isGroundUnit(m.uid)){
    var t=groundClickTarget(m,cx,cy);if(t.err||t.sea)return out;
    var from=routeSnap(m.lon,m.lat,40);if(!from)return out;
    var wp=routePlan(from,t.sn,m);
    if(wp){scan(wp);return out;}
    var pl=xpCachedPlan(m,from,t.sn);if(pl.err)return out;
    scan(pl.toPort);
    var lo=OWNER[pl.landing];if(lo!==m.own&&!dipMayEnter(m.own,lo)&&out.indexOf(lo)<0)out.push(lo);
    try{var la=regAnchor(pl.landing),ls=routeSnap(la.lon,la.lat,60),lw=ls&&routePlan(ls,t.sn);
      if(lw)dipEnters(la,lw).forEach(function(e){if(e.c!==m.own&&!dipMayEnter(m.own,e.c)&&out.indexOf(e.c)<0)out.push(e.c);});}catch(err){}
    return out;
  }
  if(isJet(m)||isHeli(m)){
    var p=pickLL(cx,cy);if(!p||bDomainOk(m,p.lon,p.lat))return out;
    if(isJet(m)&&kmBetween(m.base||m,p)>airRangeKm(m))return out;
    scan([p]);
  }
  return out;
}
var pwM=scModal('passwarn'),pwPend=null;
function pwClose(){pwM.o.hidden=true;pwPend=null;}
(function(){var base=troopMoveClick;
  troopMoveClick=function(cx,cy){
    var m=troopOf(mvId),list=m&&m.own===me&&!m.xship&&!isNavyUnit(m.uid)?dipPreview(m,cx,cy):[];
    if(!list.length){base(cx,cy);return;}
    pwPend={id:m.id,cx:cx,cy:cy};pwM.t.textContent=TX('Askeri geçiş uyarısı','Military passage warning');
    var nm=list.map(function(c){return esc(COUNTRIES[c].n);}).join(', ');
    pwM.b.innerHTML='<p>'+TX(nm+' topraklarına girmek üzeresin; bu ülkeyle savaşta değilsin ve askeri geçiş iznin yok. Birlik sınırı geçerse savaş otomatik olarak başlar. Onaylarsan birlik hedefe doğru ilerler; sınıra varmadan başka bir emir vererek geri çekebilirsin.',
      'This order enters '+nm+', a country you are not at war with and have no military access to. If the unit crosses the border, a war starts automatically. If you confirm, the unit keeps moving; give it another order before it enters to withdraw it.')+'</p><div class="offs"><button type="button" id="pwOk">'+TX('Onayla','Confirm')+'</button><button type="button" id="pwNo" class="red">'+TX('İptal et','Cancel')+'</button></div>';
    pwM.o.hidden=false;
    document.getElementById('pwOk').onclick=function(){var p=pwPend;pwClose();if(p&&mvId===p.id)base(p.cx,p.cy);};
    document.getElementById('pwNo').onclick=function(){pwClose();mvId=0;troopMsg='';canvas.classList.remove('mv');troopPanel(true);};
  };})();

function dipBorderCheck(){
  if(phase!=='play')return;
  UNITS_ON.slice().forEach(function(m){
    if(m.xship||isNavyUnit(m.uid))return;
    if(m._dx!==undefined&&Math.abs(m.lon-m._dx)+Math.abs(m.lat-m._dy)<.01)return;
    m._dx=m.lon;m._dy=m.lat;
    var o=dipOwnerAt(m);
    if(m._ctry===undefined){m._ctry=o;return;}
    if(o<0||o===m._ctry)return;
    m._ctry=o;
    if(!dipMayEnter(m.own,o))dipIncident(m.own,o);
  });
}
(function(){var mt=moveTroops;moveTroops=function(dh){mt(dh);dipBorderCheck();};})();
(function(){var xu=xpUnload;xpUnload=function(ship){var o=OWNER[ship.xland],own=ship.own;if(o>=0&&!dipMayEnter(own,o))dipIncident(own,o);xu(ship);};})();

function dipCutPath(m,c){
  var wps=m.path&&m.path.length?m.path:(m.dest?[m.dest]:null);if(!wps)return false;
  var ev=null,all=dipEnters(m,wps);for(var i=0;i<all.length;i++)if(all[i].c===c){ev=all[i];break;}
  if(!ev)return false;
  var lo=ev.f0,hi=ev.f1;for(var k=0;k<12;k++){var mid=(lo+hi)/2;if(dipOwnerAt(dipLerp(ev.a,ev.b,mid))===c)hi=mid;else lo=mid;}
  var p=dipLerp(ev.a,ev.b,lo),np=wps.slice(0,ev.seg);np.push(p);
  np=np.filter(function(w,i){return kmBetween(i?np[i-1]:m,w)>.005;});
  if(m.xp)m.xp=null;
  if(!np.length){m.dest=null;m.path=null;}else{m.path=np;m.dest={lon:np[np.length-1].lon,lat:np[np.length-1].lat};}
  return true;
}
function dipTurnBack(c){
  var n=0;
  UNITS_ON.slice().forEach(function(m){
    if(m.own!==me||UNITS_ON.indexOf(m)<0)return;
    if(m.xship){
      if(OWNER[m.xland]!==c)return;var port=+String(m.xkey).split('>')[0],pp=isNaN(port)?null:seaPortPoint(port);if(!pp)return;
      var a=regAnchor(port);m.xland=port;m.xkey=port+'>'+port;m.xarrived=false;m.xhold=0;(m.cargo||[]).forEach(function(cg){cg.final={lon:a.lon,lat:a.lat};});
      var sw=seaSnap(pp.lon,pp.lat,1e9),e=sw?seaMoveTo(m,sw):'x';if(e||!m.dest){m.path=null;m.dest=null;m.xarrived=true;}
      n+=(m.cargo||[]).length;return;}
    if(isNavyUnit(m.uid)||!m.dest)return;
    if(isJet(m)){
      var ev=dipEnters(m,[m.dest]).filter(function(e){return e.c===c;})[0];if(ev){m.cont=false;airReturn(m);n++;}return;}
    if(dipCutPath(m,c)){n++;if(!m.dest)mergeArrive(m);}
  });
  fogDirty=true;troopSig='';
  return n;
}

function dipAid(c,res,amt){
  amt=Math.floor(+amt);
  if(phase!=='play'||c<0||c===me||DEAD[c]||!(amt>0))return TX('Geçersiz yardım.','Invalid aid.');
  if(atWar(c))return TX('Savaştaki bir ülkeye yardım gönderilemez.','You cannot send aid to a country you are at war with.');
  var key=res==='mat'?'mat':'money';
  if(ECO[key]<amt)return TX('Yeterli kaynak yok.','Not enough resources.');
  ECO[key]-=amt;AIDT[c]=tH;if(DUTY[c]!==undefined)DUTY[c]=tH;
  dipAidGain=dipAidRel(c,amt);
  resShown='';drawRes();tradeChanged();return '';
}
function dipAidRel(c,amt){
  var daily=taxIncome(c)*24,e=amt>=daily*7?10:(amt>=daily*3?6:(amt>=daily?3:0));
  var mi=dipMonthIdx(),r=AIDM[c];if(!r||r.m!==mi)r=AIDM[c]={m:mi,s:0};
  e=Math.max(0,Math.min(e,RELC.aidCap-r.s));r.s+=e;
  if(e)relAddEv(me,c,e);
  return e;
}

function dipMonthIdx(){var d=new Date(T0+Math.floor(tH)*3600000);return d.getUTCFullYear()*12+d.getUTCMonth();}
function dipTick(){
  if(!tOn||tPaused||phase!=='play')return;
  var mi=dipMonthIdx();if(dipMon===null||mi<dipMon)dipMon=mi;
  while(dipMon<mi){dipMon++;COUNTRIES.forEach(function(x,i){reliAdd(i,DIP.recover);});relDecay();}
  var h=Math.floor(tH);if(h===dipHr)return;dipHr=h;
  var atw=cbHasWar(),where={};
  if(atw)UNITS_ON.forEach(function(m){if(m.own!==me||m.xship||isNavyUnit(m.uid))return;var o=dipOwnerAt(m);if(o>=0)where[o]=1;});
  Object.keys(ALLY).forEach(function(k){var a=+k;
    if(!ALLY[a]||DEAD[a]||!atw){delete DUTY[a];return;}
    if(DUTY[a]===undefined)DUTY[a]=tH;
    if(where[a])DUTY[a]=tH;
    if(tH-DUTY[a]>=DIP.aidDays*24){DUTY[a]=tH;reliAdd(me,-DIP.noAid);relAddEv(me,a,RELC.noAidEv);
      xpToast(TX(COUNTRIES[a].n+' savaşta ama yardım göndermedin: güvenilirlik −'+DIP.noAid.toFixed(2),COUNTRIES[a].n+' is at war and got no assistance: reliability −'+DIP.noAid.toFixed(2)));}
  });
}
(function(){var tt=tickTime;tickTime=function(){tt();dipTick();};})();
(function(){var rw=resetWorld;resetWorld=function(){rw();RELIAB={};AIDT={};DUTY={};AIDM={};dipMon=null;dipHr=-1;};})();
Object.assign(window.GP,{
  reliability:function(cn,v){var c=cn==null?me:cIdx(cn);if(c<0)return -1;if(v!==undefined)RELIAB[c]=Math.max(0,Math.min(1,+v));return reliab(c);},
  aid:function(cn,res,amt){var c=cIdx(cn);return c<0?'no such country':dipAid(c,res,amt)||'ok';},
  persuasion:function(cn,kind){var c=cIdx(cn);if(c<0)return 'no such country';var r=dipPersuasion(kind||'ally',c);r.verdict=dipVerdict(r.p);return r;},
  milStrength:function(cn){var c=cn==null?me:cIdx(cn);return c<0?-1:Math.round(milStrength(c));}
});
