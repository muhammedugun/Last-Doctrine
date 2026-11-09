/* ---------- Starting state: initial diplomacy + initial military (update "Initial National Data") ----------
   DIPLOMACY: every pair of countries starts at peace, relation score 0, no alliance, trade agreement or military access.
     (resetWorld / the game's own state already start empty; startDiplomacyClean() only makes the guarantee explicit and is the single place to touch.)
   MILITARY: strength (in the game's own unit "cost value", see milStrength in 14-diplomacy.js) = MIL.scale[country] x MIL.tierBudget[tier].
     - tier of the 15 largest military nations = MIL.TIER15 (manual); every other country = tier from its GDP (MIL.gdpTier).
     - MIL.scale = per-country multiplier (default 1.0). USA / Russia / China are cut hard, Turkey a little. ONE coefficient balances a nation.
     - Standard template (share of the strength): MIL.mix = 50% infantry, 20% armor, 10% long-range, 5% helicopters, 10% aircraft + UAV, 5% navy
       (navy only with a coastline).  A class a country has no technology for, or no coast for, is folded into infantry so the total stays the same.
     - Unit types inside a class follow MIL.pref (weights) but only types the country has researched (rsTechOf); the troop level = its research level.
   Everything is spawned with makeTroop as stacks (cp components), spread over the country's provinces (main provinces first, then by population).
   All numbers are placeholders for balancing. Console: GP.startMil('Türkiye') -> {tier,scale,budget,strength,troops}, GP.startState(). */
var MIL={
  /* military scale multiplier, by country name (data names). Not listed = 1.0 */
  scale:{'Amerika Birleşik Devletleri':.7,'Rusya':.75,'Çin Halk Cumhuriyeti':.7,'Hindistan':.8},
  /* military power tier 1..10 of the 15 largest military nations (2024, broadly) */
  TIER15:{'Amerika Birleşik Devletleri':10,'Rusya':9,'Çin Halk Cumhuriyeti':9,'Hindistan':8,'Güney Kore':7,'Birleşik Krallık':7,'Fransa':7,'Türkiye':7,
    'Ukrayna':7,'Pakistan':6,'İsrail':6,'İran':6,'Almanya':6,'Suudi Arabistan':6,'Kuzey Kore':6},
  /* all other countries: tier by GDP (million $); first row whose min the GDP reaches */
  gdpTier:[[1000000,5],[400000,4],[100000,3],[25000,2],[0,1]],
  /* strength budget per tier (cost-value units, same unit as milStrength) */
  tierBudget:[0,1000,1300,1700,2200,2800,3500,4300,5200,6200,7500],   /* compressed: top tier is only ~7x tier 1 (was 75x); Türkiye (t7) vs Syria (t2) = ~3.3x */
  /* share of the budget per class */
  mix:{infantry:.50,armor:.20,longrange:.10,heli:.05,aircraft:.10,navy:.05},
  /* unit preference weights inside a class (only researched types are used) */
  pref:{
    infantry:{infantry:60,mechanized:25,air_assault:10,special_forces:5},
    armor:{tank:40,light_tank:20,tank_destroyer:15,recon_vehicle:25},
    longrange:{howitzer:40,mlrs:25,air_defense:25,missile_launcher:10},
    heli:{attack_heli:60,recon_heli:40},
    aircraft:{fighter:50,ground_support:15,bomber:10,uav:15,uav_unarmed:10},
    navy:{frigate:50,destroyer:30,submarine:20}
  },
  /* Appendix A raised unit costs about 6-10x (e.g. tank 120 -> 900 Money); budgetK keeps the starting armies at a comparable size (PLACEHOLDER, balance here) */
  budgetK:3,   /* overall size of all starting armies (was 6, with a far steeper tier curve: Türkiye started ~10x Syria) */
  /* starting level-1 airbases by military tier: weak nations 1, mid 2, strong 3 (index = tier 1..10). Aircraft and helicopters are only ever placed on these. */
  airbases:[0,1,1,1,2,2,2,3,3,3,3],
  stackMax:12,      /* components per stack (a stack is one map marker) */
  stackMin:6,
  entCap:28,        /* soft cap of stacks per country: stacks grow instead of multiplying */
  aiExtraCap:300    /* AI worldCap (16-ai-ops.js) counts every marker; the starting troops are added on top so AI production is not blocked */
};
var MIL_LOG={};

function milTier(ci){
  var c=COUNTRIES[ci],t=MIL.TIER15[c.n];if(t)return t;
  for(var i=0;i<MIL.gdpTier.length;i++)if(c.g>=MIL.gdpTier[i][0])return MIL.gdpTier[i][1];
  return 1;
}
function milScale(ci){var s=MIL.scale[COUNTRIES[ci].n];return s==null?1:s;}
function milBudget(ci){return Math.round(MIL.budgetK*milScale(ci)*MIL.tierBudget[milTier(ci)]);}

/* provinces of a country in placement order: main provinces first, then larger population first */
function milSites(ci){
  var a=(OWNED[ci]||[]).slice();
  a.sort(function(x,y){var mx=PROV[x]&&PROV[x].main?1:0,my=PROV[y]&&PROV[y].main?1:0;if(mx!==my)return my-mx;return provPop(y)-provPop(x);});
  return a;
}
function milCoastal(sites){return sites.filter(function(r){return !!seaPortPoint(r);});}

/* ---- starting airbases ----
   count = MIL.airbases[tier]; placed in the country's KEY (main) provinces: the most populous main province first, then the main provinces (among the most populous ones)
   that lie farthest from the bases already chosen, so a bigger air force is spread over the country. A country with no main province uses its biggest provinces. */
var MIL_AB={};
function milAirbaseSites(ci,sites){
  var n=Math.min(MIL.airbases[milTier(ci)]||1,sites.length),mains=sites.filter(function(r){return PROV[r].main;}),pool=(mains.length?mains:sites).slice(0,Math.max(n,8)),out=[];
  if(!pool.length)return out;
  out.push(pool[0]);
  while(out.length<n&&out.length<pool.length){
    var best=-1,bd=-1;
    pool.forEach(function(r){if(out.indexOf(r)>=0)return;var a=regAnchor(r),d=1e18;out.forEach(function(o){var k=kmBetween(a,regAnchor(o));if(k<d)d=k;});if(d>bd){bd=d;best=r;}});
    if(best<0)break;out.push(best);
  }
  return out;
}
function milPlaceAirbases(ci,sites){
  var list=milAirbaseSites(ci,sites);
  list.forEach(function(r){if(!bldOf(r,'airbase'))PROV[r].buildings.push({t:'airbase',l:1,q:[],p:0});});
  MIL_AB[ci]=list;return list;
}
/* per class: [{uid,lv,comp}] given a class budget and the country's technology */
function milPlanClass(cls,budget,tech){
  var pref=MIL.pref[cls],ids=Object.keys(pref).filter(function(u){return unitOf(u)&&(tech[u]|0)>=1;});
  if(!ids.length||!(budget>0))return null;
  var tw=0;ids.forEach(function(u){tw+=pref[u];});
  var out=[];
  ids.forEach(function(u){
    var lv=Math.min(Math.max(tech[u]|0,1),MAX_LVL),per=unitOf(u).c[0]*unitMult(lv),comp=Math.round(budget*pref[u]/tw/per);
    if(comp>0)out.push({uid:u,lv:lv,comp:comp});
  });
  if(!out.length){                                    /* budget too small for the weighted mix: one cheapest-fitting best-weighted unit */
    var u=ids.slice().sort(function(a,b){return pref[b]-pref[a];})[0],lv=Math.min(Math.max(tech[u]|0,1),MAX_LVL);
    out.push({uid:u,lv:lv,comp:Math.max(1,Math.round(budget/(unitOf(u).c[0]*unitMult(lv))))});
  }
  return out;
}
/* place one stack of `comp` components of `uid` in province r */
function milSpawn(ci,uid,lv,comp,r,k){
  var a=regAnchor(r),lon=a.lon,lat=a.lat;
  if(isNavyUnit(uid)){var sp=seaPortPoint(r);if(!sp)return -1;lon=sp.lon;lat=sp.lat;}
  else if(!isGroundUnit(uid)&&k){var ang=k*2.399963,rad=.02*Math.sqrt(k);lon+=rad*Math.cos(ang)/Math.max(.2,Math.cos(a.lat*.017453293));lat=Math.max(-89,Math.min(89,lat+rad*Math.sin(ang)));}
  var id=makeTroop(uid,ci,lon,lat,{lv:lv}),m=troopOf(id);if(!m)return -1;
  if(comp>1){m.cp=comp;m.hp*=comp;m.max*=comp;bLabel(m);}
  if(m.base&&isJet(m))m.baseR=r;
  return id;
}
function milBuild(ci){
  var budget=milBudget(ci),tech=rsTechOf(ci),sites=milSites(ci);
  if(!(budget>0)||!sites.length)return{tier:milTier(ci),scale:milScale(ci),budget:budget,troops:0};
  var coast=milCoastal(sites),bases=milPlaceAirbases(ci,sites),share={},cls,lost=0;
  Object.keys(MIL.mix).forEach(function(k){share[k]=MIL.mix[k];});
  /* classes that cannot exist (no coast / no technology) fold into infantry */
  var plans={};
  Object.keys(share).forEach(function(k){
    if(k==='navy'&&!coast.length){share.infantry+=share[k];share[k]=0;return;}
    var p=milPlanClass(k,budget*share[k],tech);
    if(!p&&k!=='infantry'){share.infantry+=share[k];share[k]=0;return;}
    plans[k]=p;
  });
  plans.infantry=milPlanClass('infantry',budget*share.infantry,tech)||[{uid:'infantry',lv:1,comp:Math.max(1,Math.round(budget*share.infantry/30))}];
  /* stack size so the whole country stays near MIL.entCap markers */
  var total=0,types=0;Object.keys(plans).forEach(function(k){if(plans[k])plans[k].forEach(function(o){total+=o.comp;types++;});});
  var size=Math.min(MIL.stackMax*4,Math.max(MIL.stackMin,Math.ceil(total/Math.max(1,MIL.entCap-types))));
  var n=0,off=0;
  Object.keys(plans).forEach(function(k){
    if(!plans[k])return;
    var pool=k==='navy'?coast:(k==='aircraft'||k==='heli')?bases:sites;   /* aircraft and helicopters start only in provinces that have an airbase */
    plans[k].forEach(function(o){
      var stacks=Math.max(1,Math.ceil(o.comp/size)),left=o.comp;
      for(var i=0;i<stacks&&left>0;i++){
        var c=Math.ceil(left/(stacks-i)),r=pool[(off+i)%pool.length];
        if(milSpawn(ci,o.uid,o.lv,c,r,Math.floor((off+i)/pool.length))>=0)n++;
        left-=c;
      }
      off+=stacks;
    });
    off+=1;
  });
  return{tier:milTier(ci),scale:milScale(ci),budget:budget,troops:n};
}
/* explicit clean diplomatic slate (nothing is stored per pair: absence of an entry = peace / 0) */
function startDiplomacyClean(){
  WAR={};ALLY={};TRADE={};REL={};if(typeof PASS!=='undefined')PASS={};
  if(typeof AIW!=='undefined'){AIW={};AIA={};AIT={};}
  if(typeof RELIAB!=='undefined')RELIAB={};
}
function startMilitary(){
  startDiplomacyClean();
  MIL_LOG={};var tot=0;
  PLAY.forEach(function(c){if(!OWNED[c]||!OWNED[c].length)return;var r=milBuild(c);MIL_LOG[c]=r;tot+=r.troops;});
  if(typeof AIO!=='undefined')AIO.worldCap=Math.max(AIO.worldCap,UNITS_ON.length+MIL.aiExtraCap);
  fogDirty=true;
  return tot;
}
/* runs on every new game (timeStart). A loaded save clears and rebuilds the units afterwards (loadGame -> unitsClear), so nothing doubles. */
(function(){var ts=timeStart;timeStart=function(){ts();startMilitary();};})();

(function(){
  var cn=function(n){return COUNTRIES.findIndex(function(x){return x.n===n;});};
  window.GP.startMil=function(n){var c=cn(n);if(c<0)return null;var o={tier:milTier(c),scale:milScale(c),budget:milBudget(c),strength:Math.round(milStrength(c)),troops:aiTroopCountAll(c)};return o;};
  window.GP.startState=function(){
    var pairs=function(m){return Object.keys(m||{}).length;};
    return{war:pairs(WAR)+pairs(window.AIW),ally:pairs(ALLY)+pairs(window.AIA),trade:pairs(TRADE)+pairs(window.AIT),access:pairs(PASS),rel:pairs(REL),markers:UNITS_ON.length};
  };
})();
function aiTroopCountAll(c){var n=0;UNITS_ON.forEach(function(m){if(m.own===c&&!m.xship)n++;});return n;}
