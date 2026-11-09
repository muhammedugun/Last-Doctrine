/* ---------- scenario "2024 world" ----------
   SCEN = 'classic' (the original clean start) | 'real2024' (chosen in the main menu, 12-main-menu.js).
   In real2024, right after the clean diplomatic slate (startMilitary -> startDiplomacyClean) the real-world state of 2024 is seeded:
   - wars (Russia-Ukraine, Israel-Palestine), alliances (NATO + main bilateral treaties), trade partners;
   - trust: SB[key] = baseline relation score of a pair. It acts as a PERSISTENT term of relScore (via relPersist), so the monthly event decay
     (relDecay) never erases it; wars/alliances/aid still change the score on top of it (total clamped to -50..+50).
   Pairs involving the player live in WAR / ALLY / TRADE, AI-vs-AI pairs in AIW / AIA / AIT (see 15-ai-core.js). Country names are the Turkish names of WORLD.c. */
var SB={},SBN={};   /* SBN[c] = countries that have a baseline with c (index of SB, so lookups do not scan every pair) */
var SCN_NATO=['Amerika Birleşik Devletleri','Kanada','Birleşik Krallık','Fransa','Almanya','İtalya','İspanya','Portekiz','Hollanda','Belçika','Lüksemburg','Danimarka','Norveç','İzlanda','Türkiye','Yunanistan','Polonya','Çek Cumhuriyeti','Macaristan','Slovakya','Slovenya','Hırvatistan','Romanya','Bulgaristan','Arnavutluk','Kuzey Makedonya','Karadağ','Estonya','Letonya','Litvanya','Finlandiya','İsveç'];
var SCN_WARS=[['Rusya','Ukrayna'],['İsrail','Filistin']];
var SCN_ALLY=[['Amerika Birleşik Devletleri','İsrail'],['Amerika Birleşik Devletleri','Japonya'],['Amerika Birleşik Devletleri','Güney Kore'],['Amerika Birleşik Devletleri','Filipinler'],
  ['Amerika Birleşik Devletleri','Avustralya'],['Avustralya','Yeni Zelanda'],['Japonya','Avustralya'],['Rusya','Beyaz Rusya'],['Rusya','Kuzey Kore'],['Çin Halk Cumhuriyeti','Kuzey Kore'],
  ['Türkiye','Azerbaycan'],['Yunanistan','Kıbrıs Cumhuriyeti'],['Türkiye','Kuzey Kıbrıs Türk Cumhuriyeti']];
var SCN_TRADE=[['Amerika Birleşik Devletleri','Kanada'],['Amerika Birleşik Devletleri','Meksika'],['Amerika Birleşik Devletleri','Japonya'],['Amerika Birleşik Devletleri','Güney Kore'],
  ['Almanya','Fransa'],['Almanya','Hollanda'],['Almanya','Polonya'],['Çin Halk Cumhuriyeti','Rusya'],['Çin Halk Cumhuriyeti','Güney Kore'],['Çin Halk Cumhuriyeti','Japonya'],
  ['Hindistan','Rusya'],['Türkiye','Almanya'],['Türkiye','Rusya'],['Suudi Arabistan','Çin Halk Cumhuriyeti'],['Birleşik Arap Emirlikleri','Hindistan'],['Birleşik Krallık','Fransa']];
/* trust baselines "A|B|value" (-50..+50); Russia / Ukraine vs NATO are filled by a rule below, the lines here override it */
var SCN_REL=('Rusya|Ukrayna|-30;İsrail|Filistin|-30;Amerika Birleşik Devletleri|Rusya|-35;Amerika Birleşik Devletleri|Çin Halk Cumhuriyeti|-20;Amerika Birleşik Devletleri|İran|-45;Amerika Birleşik Devletleri|Kuzey Kore|-45;'
 +'Amerika Birleşik Devletleri|Venezuela|-25;Amerika Birleşik Devletleri|Küba|-30;Amerika Birleşik Devletleri|Suriye|-25;Amerika Birleşik Devletleri|Çin Cumhuriyeti|25;Amerika Birleşik Devletleri|Suudi Arabistan|20;Amerika Birleşik Devletleri|Hindistan|15;'
 +'Amerika Birleşik Devletleri|Ukrayna|25;Birleşik Krallık|Ukrayna|30;Polonya|Ukrayna|25;Almanya|Ukrayna|20;Estonya|Ukrayna|30;Letonya|Ukrayna|30;Litvanya|Ukrayna|30;Macaristan|Ukrayna|-5;Slovakya|Ukrayna|0;Türkiye|Ukrayna|25;'
 +'Rusya|Polonya|-30;Rusya|Estonya|-35;Rusya|Letonya|-35;Rusya|Litvanya|-35;Rusya|Finlandiya|-25;Rusya|İsveç|-25;Rusya|Birleşik Krallık|-30;Rusya|Almanya|-25;Rusya|Romanya|-25;Rusya|Macaristan|-5;Rusya|Slovakya|-5;Rusya|Türkiye|-5;'
 +'Rusya|Gürcistan|-25;Rusya|Moldova|-20;Rusya|Ermenistan|-10;Rusya|Japonya|-25;Rusya|İran|25;Rusya|Çin Halk Cumhuriyeti|35;Rusya|Hindistan|25;Rusya|Suriye|25;Rusya|Sırbistan|25;Rusya|Kuzey Kore|30;Rusya|Beyaz Rusya|35;'
 +'Beyaz Rusya|Ukrayna|-35;Beyaz Rusya|Polonya|-25;Beyaz Rusya|Litvanya|-20;Beyaz Rusya|Letonya|-15;'
 +'Çin Halk Cumhuriyeti|Çin Cumhuriyeti|-40;Çin Halk Cumhuriyeti|Filipinler|-25;Çin Halk Cumhuriyeti|Hindistan|-20;Çin Halk Cumhuriyeti|Japonya|-15;Çin Halk Cumhuriyeti|Vietnam|-5;Çin Halk Cumhuriyeti|İran|15;Çin Halk Cumhuriyeti|Pakistan|30;Çin Cumhuriyeti|Japonya|15;'
 +'İsrail|İran|-45;İsrail|Lübnan|-40;İsrail|Yemen|-35;İsrail|Suriye|-30;İsrail|Irak|-20;İsrail|Türkiye|-25;İsrail|Ürdün|-10;İsrail|Mısır|5;İsrail|Birleşik Arap Emirlikleri|10;İsrail|Fas|10;İsrail|Suudi Arabistan|-5;'
 +'İran|Suudi Arabistan|-10;İran|Birleşik Arap Emirlikleri|-5;İran|Suriye|30;İran|Irak|10;İran|Katar|10;İran|Kuzey Kore|10;'
 +'Hindistan|Pakistan|-35;Pakistan|Afganistan|-20;Ermenistan|Azerbaycan|-30;Türkiye|Azerbaycan|40;Türkiye|Yunanistan|-10;Türkiye|Kıbrıs Cumhuriyeti|-20;Türkiye|Suriye|-25;Türkiye|Katar|25;Türkiye|Kuzey Kıbrıs Türk Cumhuriyeti|40;'
 +'Yunanistan|Kıbrıs Cumhuriyeti|30;Kuzey Kıbrıs Türk Cumhuriyeti|Kıbrıs Cumhuriyeti|-10;Kuzey Kore|Güney Kore|-45;Kuzey Kore|Japonya|-35;Japonya|Güney Kore|5;'
 +'Sırbistan|Kosova|-35;Mısır|Etiyopya|-20;Etiyopya|Eritre|-10;Ruanda|Demokratik Kongo Cumhuriyeti|-35;Fas|Cezayir|-30;Venezuela|Guyana|-30;Suriye|Lübnan|-5').split(';');
function scnPair(s){var q=s.split('|');return[cIdx(q[0]),cIdx(q[1]),+q[2]];}
function scnLive(c){return c>=0&&typeof aiLive==='function'&&aiLive(c);}
function scnBase(a,b){return SCEN==='real2024'&&a!==b&&a>=0&&b>=0?(SB[relKey(a,b)]||0):0;}
function scnApply(){
  SB={};SBN={};var nato=SCN_NATO.map(cIdx).filter(scnLive),n,i,j;
  /* baselines: NATO members trust each other (+8), Russia distrusts NATO (-20), Ukraine trusts it (+15); explicit pairs override */
  for(i=0;i<nato.length;i++)for(j=i+1;j<nato.length;j++)SB[relKey(nato[i],nato[j])]=8;
  var ru=cIdx('Rusya'),ua=cIdx('Ukrayna');
  nato.forEach(function(c){if(scnLive(ru))SB[relKey(ru,c)]=-20;if(scnLive(ua))SB[relKey(ua,c)]=15;});
  SCN_REL.forEach(function(s){var p=scnPair(s);if(scnLive(p[0])&&scnLive(p[1]))SB[relKey(p[0],p[1])]=Math.max(-RELC.max,Math.min(RELC.max,p[2]));});
  Object.keys(SB).forEach(function(k){var q=k.split('|'),a=+q[0],b=+q[1];(SBN[a]||(SBN[a]=[])).push(b);(SBN[b]||(SBN[b]=[])).push(a);});
  function wr(a,b){var k=relKey(a,b);if(a===me||b===me){var o=a===me?b:a;WAR[o]=1;delete TRADE[o];delete ALLY[o];}else{AIW[k]=1;AIWST[k]=tH;delete AIA[k];delete AIT[k];}}
  function al(a,b){var k=relKey(a,b);if(aiAtWar(a,b))return;if(a===me||b===me)ALLY[a===me?b:a]=1;else AIA[k]=1;}
  function tr(a,b){var k=relKey(a,b);if(aiAtWar(a,b))return;
    if(a===me||b===me){var o=a===me?b:a;if(canTrade(o)&&!TRADE[o]&&tradeCount()<tradeLimit())TRADE[o]=1;}else AIT[k]=1;}
  function each(list,fn){list.forEach(function(p){var a=cIdx(p[0]),b=cIdx(p[1]);if(scnLive(a)&&scnLive(b)&&a!==b)fn(a,b);});}
  each(SCN_WARS,wr);
  each(SCN_ALLY,al);
  for(i=0;i<nato.length;i++)for(j=i+1;j<nato.length;j++)al(nato[i],nato[j]);
  each(SCN_TRADE,tr);
  if(typeof tradeChanged==='function')tradeChanged();
  AIVER++;fogDirty=true;
  if(typeof xpToast==='function')xpToast(TX('2024 dünya senaryosu: ilişkiler gerçek dünyayı yansıtıyor.','2024 world scenario: relations mirror the real world.'));
}
/* aiPartners() scanned and split EVERY pair key on each call; with the NATO mesh (~500 alliances) the AI called it thousands of times per decision cycle.
   Now: a per-map neighbour index, rebuilt only after a diplomatic change (AIVER is bumped by the functions that change AIW / AIA / AIT; a re-assigned map is a new object = cache miss). */
var AIVER=0,AIPCACHE=new WeakMap();
aiPartners=function(map,c){
  var e=AIPCACHE.get(map);
  if(!e||e.v!==AIVER){var idx={};
    Object.keys(map).forEach(function(k){var i=k.indexOf('|'),a=+k.slice(0,i),b=+k.slice(i+1);(idx[a]||(idx[a]=[])).push(b);(idx[b]||(idx[b]=[])).push(a);});
    e={v:AIVER,idx:idx};AIPCACHE.set(map,e);}
  var l=e.idx[c],o=[];if(l)for(var j=0;j<l.length;j++)if(aiLive(l[j]))o.push(l[j]);
  return o;
};
['aiDeclareWar','aiMakePeace','aiMakeAlly','aiBreakAlly','aiMakeTrade'].forEach(function(n){
  var f=window[n];if(typeof f!=='function')return;
  window[n]=function(){var r=f.apply(this,arguments);AIVER++;return r;};
});
/* the baseline is a persistent term of the relation score, so it does not decay */
(function(){
  var rp=relPersist;relPersist=function(a,b){return rp(a,b)+scnBase(a,b);};
  /* a country the baseline puts at <= threatAt is a "threat" too (common enemy rule of the persuasion formula) */
  var dt=dipThreats;dipThreats=function(k){var out=dt(k);
    if(SCEN==='real2024'&&SBN[k])SBN[k].forEach(function(o){if(!DEAD[o]&&relScore(k,o)<=RELC.threatAt)out[o]=1;});
    return out;};
  var sm=startMilitary;startMilitary=function(){var r=sm();SB={};SBN={};if(SCEN==='real2024')scnApply();return r;};
  var rw=resetWorld;resetWorld=function(){rw();SB={};SBN={};};
  /* save / load: the scenario and the AI-vs-AI diplomacy state travel with the save */
  var sg=snapGame;snapGame=function(){var o=sg();o.scen=SCEN;o.ai={w:AIW,a:AIA,t:AIT,ws:AIWST};return o;};
  var lg=loadGame;loadGame=function(s){
    var d=null,prev=SCEN;try{d=JSON.parse(localStorage.getItem('ld_save_'+s));}catch(e){}
    if(d&&playable(d.me))SCEN=d.scen||'classic';
    lg(s);
    if(phase!=='play'){SCEN=prev;return;}
    if(d&&d.ai){AIW=d.ai.w||{};AIA=d.ai.a||{};AIT=d.ai.t||{};AIWST=d.ai.ws||{};AIVER++;}
  };
  Object.assign(window.GP,{scenario:function(v){if(v==='classic'||v==='real2024')SCEN=v;return SCEN;},trust:function(a,b){var x=cIdx(a),y=cIdx(b);return x<0||y<0?'no such country':relScore(x,y);}});
})();

/* ---------- fog of war: faster redraw (matters when the player has many allies, e.g. Türkiye = NATO) ----------
   The original fogDraw() re-stroked every province of every friendly country on two canvases and drew 3 ellipses per allied unit, on EVERY redraw (up to 5x per second);
   with ~33 allies that was ~450 ms per redraw. Now:
   - the province layer (ours + allies) is drawn once into an off-screen canvas and only re-drawn when the friendly set or any province owner changes (FOGV);
     the "discovered" canvas is cumulative, so it only needs the province layer when that layer changes;
   - all sight circles go into ONE path per canvas;
   - redraws are rate-limited relative to their own cost (a redraw may use at most ~25 % of the time), the fog stays "dirty" until the next allowed redraw. */
var FOGV=0,FOGC={sig:'',c:null,x:null,next:0};
(function(){
  var tp=transferProvince;transferProvince=function(){FOGV++;return tp.apply(this,arguments);};
  var rw2=resetWorld;resetWorld=function(){rw2();FOGC.sig='';FOGC.next=0;};
  var fr=fogReset;fogReset=function(){FOGC.sig='';FOGC.next=0;return fr.apply(this,arguments);};
})();
function fogPath(x,list,col){
  x.fillStyle=col;x.beginPath();
  list.forEach(function(s){
    var la=s.lat*Math.PI/180,ry=s.km/111/180*FH,rx=Math.min(s.km/(111*Math.max(.05,Math.cos(la)))/360*FW,FW/2),px=(s.lon+180)/360*FW,py=(90-s.lat)/180*FH;
    [-FW,0,FW].forEach(function(o){x.moveTo(px+o+rx,py);x.ellipse(px+o,py,rx,ry,0,0,6.2832);});
  });
  x.fill();
}
fogDraw=function(){
  if(!fogOn){fogDirty=false;return;}
  var t0=performance.now();if(t0<FOGC.next)return;           /* too soon: stay dirty, draw later */
  fogDirty=false;
  var bw=2*FOG_KM/111*FW/360,fr=friendly(),sig=fr.join(',')+'|'+FOGV+'|'+FOG_KM;
  if(FOGC.sig!==sig){                                          /* province layer changed */
    if(!FOGC.c){FOGC.c=mkC();FOGC.x=FOGC.c.getContext('2d');}
    FOGC.x.clearRect(0,0,FW,FH);
    fr.forEach(function(ci){OWNED[ci].forEach(function(r){seeReg(FOGC.x,r,'#f00',bw);seeReg(expX,r,'#0f0',bw);});});
    FOGC.sig=sig;
  }
  fclr(visX);visX.drawImage(FOGC.c,0,0);
  var pts=[];for(var k in SIGHT)pts.push(SIGHT[k]);
  UNITS_ON.forEach(function(m){if(isAlly(m.own)&&givesSight(m))pts.push({lon:m.lon,lat:m.lat,km:sOf(m).vr});});
  if(pts.length){fogPath(visX,pts,'#f00');fogPath(expX,pts,'#0f0');}
  fogX.globalCompositeOperation='source-over';fogX.filter='blur(2px)';fogX.drawImage(expC,0,0);
  fogX.globalCompositeOperation='lighter';fogX.drawImage(visC,0,0);fogX.globalCompositeOperation='source-over';fogX.filter='none';
  fogTex.needsUpdate=true;seenData=expX.getImageData(0,0,FW,FH).data;visData=visX.getImageData(0,0,FW,FH).data;fogLabels();unitsRefresh();
  var c=performance.now()-t0;FOGC.next=performance.now()+Math.max(0,3*c-200);   /* movement already asks for a redraw every 200 ms; above that, wait 3x the cost */
};

/* ---------- 2024 AI objectives ----------
   In real2024 each AI country gets a real-world strategic goal on top of its personality (the goal only biases the existing utility code, nothing is hard-coded):
   - 'take'    : provinces of the listed countries score x(1+k) as conquest targets, and the AI treats them as provoked (the unprov damper is skipped).
   - 'contain' : while the listed rival is actively at war with Ukraine or any NATO member, the rival's provinces score x(1+k) and the AI accepts alliances more readily.
   Israel -> control of the Middle East | Russia -> take Ukraine | NATO / European states -> keep Russia away from Europe. */
var SCN_GOAL_ME=['Filistin','Lübnan','Suriye','Irak','Yemen','İran'];   /* hostile / contested neighbours; Egypt and Jordan (peace treaties) are left out */
var SCN_EU=['Birleşik Krallık','Fransa','Almanya','İtalya','İspanya','Portekiz','Hollanda','Belçika','Lüksemburg','Danimarka','Norveç','İzlanda','Polonya','Çek Cumhuriyeti',
  'Slovakya','Slovenya','Hırvatistan','Romanya','Bulgaristan','Estonya','Letonya','Litvanya','Finlandiya','İsveç','Yunanistan','Macaristan','Ukrayna','Moldova'];
var SCN_GOALS={'İsrail':{pers:'aggressive',take:SCN_GOAL_ME,k:.8},'Rusya':{pers:'aggressive',take:['Ukrayna'],k:2}};
SCN_EU.forEach(function(n){SCN_GOALS[n]={pers:n==='Ukrayna'?'defensive':null,contain:'Rusya',k:.5};});
var SCN_GOALC={};   /* country index -> goal, built in scnGoalsApply */
function scnGoalsApply(){
  SCN_GOALC={};
  Object.keys(SCN_GOALS).forEach(function(n){var c=cIdx(n),g=SCN_GOALS[n];if(!scnLive(c))return;
    var o={k:g.k,take:{},contain:-1};
    (g.take||[]).forEach(function(t){var x=cIdx(t);if(x>=0)o.take[x]=1;});
    if(g.contain)o.contain=cIdx(g.contain);
    SCN_GOALC[c]=o;
    if(g.pers&&AI_PERS[g.pers]&&c!==me)AIP[c]=g.pers;});
  /* European states without an explicit personality lean defensive-or-opportunistic, never merchants, so they actually build up against Russia */
  Object.keys(SCN_GOALC).forEach(function(c){if(SCN_GOALC[c].contain>=0&&c!==String(me)&&AIP[c]==='merchant')AIP[c]='defensive';});
}
/* is the rival an active threat to Europe? (at war with Ukraine or any European / NATO state) */
function scnThreatActive(rv){
  if(rv<0||!aiLive(rv))return false;
  return aiWarsOf(rv).some(function(w){return SCN_GOALC[w]&&SCN_GOALC[w].contain===rv;});
}
function scnGoalK(ci,o){
  if(SCEN!=='real2024')return 0;var g=SCN_GOALC[ci];if(!g)return 0;
  if(g.take[o])return g.k;
  if(g.contain===o&&scnThreatActive(o))return g.k;
  return 0;
}
(function(){
  var ps=aiProvScore;aiProvScore=function(ci,r,distKm,vuln){var s=ps(ci,r,distKm,vuln),k=scnGoalK(ci,OWNER[r]);return k?s*(1+k):s;};
  var wu=aiWarUtil;aiWarUtil=function(ci,t,raw){
    var u=wu(ci,t,raw);
    if(SCEN==='real2024'){var g=SCN_GOALC[ci];
      if(g&&g.take[t.c]&&!aiProvoked(ci,t.c))u/=Math.max(.01,aiPers(ci).unprov);}   /* a declared goal is its own provocation */
    return u;};
  var ai=aiInit;aiInit=function(){var r=ai.apply(this,arguments);if(SCEN==='real2024')scnGoalsApply();return r;};
  var sa=scnApply;scnApply=function(){sa();scnGoalsApply();};
  var aa=aiAllyUtil;
  if(typeof aa==='function')aiAllyUtil=function(ci,o){var u=aa(ci,o),g=SCN_GOALC[ci];
    if(SCEN==='real2024'&&g&&g.contain>=0&&SCN_GOALC[o]&&SCN_GOALC[o].contain===g.contain)u*=1.3;return u;};
  Object.assign(window.GP,{goals:function(cn){var c=cIdx(cn);return c<0?'no such country':(SCN_GOALC[c]||'none');}});
})();
