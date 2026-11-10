var MIL={
  scale:{'Amerika Birleşik Devletleri':.7,'Rusya':.75,'Çin Halk Cumhuriyeti':.7,'Hindistan':.8},
  TIER15:{'Amerika Birleşik Devletleri':10,'Rusya':9,'Çin Halk Cumhuriyeti':9,'Hindistan':8,'Güney Kore':7,'Birleşik Krallık':7,'Fransa':7,'Türkiye':7,
    'Ukrayna':7,'Pakistan':6,'İsrail':6,'İran':6,'Almanya':6,'Suudi Arabistan':6,'Kuzey Kore':6},
  gdpTier:[[1000000,5],[400000,4],[100000,3],[25000,2],[0,1]],
  tierBudget:[0,1000,1300,1700,2200,2800,3500,4300,5200,6200,7500],
  mix:{infantry:.50,armor:.20,longrange:.10,heli:.05,aircraft:.10,navy:.05},
  pref:{
    infantry:{infantry:60,mechanized:25,air_assault:10,special_forces:5},
    armor:{tank:40,light_tank:20,tank_destroyer:15,recon_vehicle:25},
    longrange:{howitzer:40,mlrs:25,air_defense:25,missile_launcher:10},
    heli:{attack_heli:60,recon_heli:40},
    aircraft:{fighter:50,ground_support:15,bomber:10,uav:15,uav_unarmed:10},
    navy:{frigate:50,destroyer:30,submarine:20}
  },
  budgetK:3,
  airbases:[0,1,1,1,2,2,2,3,3,3,3],
  stackMax:12,
  stackMin:6,
  entCap:28,
  aiExtraCap:300
};
var MIL_LOG={};

function milTier(ci){
  var c=COUNTRIES[ci],t=MIL.TIER15[c.n];if(t)return t;
  for(var i=0;i<MIL.gdpTier.length;i++)if(c.g>=MIL.gdpTier[i][0])return MIL.gdpTier[i][1];
  return 1;
}
function milScale(ci){var s=MIL.scale[COUNTRIES[ci].n];return s==null?1:s;}
function milBudget(ci){return Math.round(MIL.budgetK*milScale(ci)*MIL.tierBudget[milTier(ci)]);}

function milSites(ci){
  var a=(OWNED[ci]||[]).slice();
  a.sort(function(x,y){var mx=PROV[x]&&PROV[x].main?1:0,my=PROV[y]&&PROV[y].main?1:0;if(mx!==my)return my-mx;return provPop(y)-provPop(x);});
  return a;
}
function milCoastal(sites){return sites.filter(function(r){return !!seaPortPoint(r);});}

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
var PORTS={mid:200000,big:1000000},MIL_PORT={},ISL=null;
function isIslandCountry(ci){
  if(!ISL){ISL={};WORLD.kp.forEach(function(p){if(p[0]<0||p[1]<0)return;var a=WORLD.r[p[0]].c,b=WORLD.r[p[1]].c;if(a!==b){ISL[a]=1;ISL[b]=1;}});}
  return !ISL[ci];
}
function milPortCount(ci){
  var a=(WORLD.c[ci]&&WORLD.c[ci].area)||0,n=a>=PORTS.big?3:a>=PORTS.mid?2:1;
  return isIslandCountry(ci)?Math.max(1,n):n;
}
function milPlacePorts(ci,sites){
  var coast=milCoastal(sites).filter(function(r){return COASTAL[r];}),n=Math.min(milPortCount(ci),coast.length),out=[];
  if(!n){MIL_PORT[ci]=out;return out;}
  var mains=coast.filter(function(r){return PROV[r].main;}),pool=mains.length>=n?mains:coast;
  out.push(pool[0]);
  while(out.length<n){
    var best=-1,bd=-1;
    coast.forEach(function(r){if(out.indexOf(r)>=0)return;var a=regAnchor(r),d=1e18;out.forEach(function(o){var k=kmBetween(a,regAnchor(o));if(k<d)d=k;});if(PROV[r].main&&mains.length>=n)d*=1.5;if(d>bd){bd=d;best=r;}});
    if(best<0)break;out.push(best);
  }
  out.forEach(function(r){if(!bldOf(r,'port')&&usedSlots(PROV[r])<PROV[r].slots)PROV[r].buildings.push({t:'port',l:1,q:[],p:0});});
  MIL_PORT[ci]=out.filter(function(r){return !!bldOf(r,'port');});return MIL_PORT[ci];
}
function milPlanClass(cls,budget,tech){
  var pref=MIL.pref[cls],ids=Object.keys(pref).filter(function(u){return unitOf(u)&&(tech[u]|0)>=1;});
  if(!ids.length||!(budget>0))return null;
  var tw=0;ids.forEach(function(u){tw+=pref[u];});
  var out=[];
  ids.forEach(function(u){
    var lv=Math.min(Math.max(tech[u]|0,1),MAX_LVL),per=unitOf(u).c[0]*unitMult(lv),comp=Math.round(budget*pref[u]/tw/per);
    if(comp>0)out.push({uid:u,lv:lv,comp:comp});
  });
  if(!out.length){
    var u=ids.slice().sort(function(a,b){return pref[b]-pref[a];})[0],lv=Math.min(Math.max(tech[u]|0,1),MAX_LVL);
    out.push({uid:u,lv:lv,comp:Math.max(1,Math.round(budget/(unitOf(u).c[0]*unitMult(lv))))});
  }
  return out;
}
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
  var coast=milCoastal(sites),bases=milPlaceAirbases(ci,sites),ports=milPlacePorts(ci,sites),share={},cls,lost=0;
  if(ports.length)coast=ports;
  Object.keys(MIL.mix).forEach(function(k){share[k]=MIL.mix[k];});
  var plans={};
  Object.keys(share).forEach(function(k){
    if(k==='navy'&&!coast.length){share.infantry+=share[k];share[k]=0;return;}
    var p=milPlanClass(k,budget*share[k],tech);
    if(!p&&k!=='infantry'){share.infantry+=share[k];share[k]=0;return;}
    plans[k]=p;
  });
  plans.infantry=milPlanClass('infantry',budget*share.infantry,tech)||[{uid:'infantry',lv:1,comp:Math.max(1,Math.round(budget*share.infantry/30))}];
  var total=0,types=0;Object.keys(plans).forEach(function(k){if(plans[k])plans[k].forEach(function(o){total+=o.comp;types++;});});
  var size=Math.min(MIL.stackMax*4,Math.max(MIL.stackMin,Math.ceil(total/Math.max(1,MIL.entCap-types))));
  var n=0,off=0;
  Object.keys(plans).forEach(function(k){
    if(!plans[k])return;
    var pool=k==='navy'?coast:(k==='aircraft'||k==='heli')?bases:sites;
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
