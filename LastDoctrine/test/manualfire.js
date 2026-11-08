var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;");
ev("unitsClear();var E=cIdx('Yunanistan');if(E<0)E=cIdx('Yunanistan');WAR[E]=true;cbHC=null;"+
 "var rg=WORLD.r.findIndex(function(r,i){return OWNER[i]===E;});var a=regAnchor(rg);"+
 "var L=makeTroop('missile_launcher',me,a.lon+3,a.lat,{lv:3});var T=makeTroop('tank',E,a.lon,a.lat,{lv:1});");
function hp(){return ev("troopOf(T)?troopOf(T).hp:-1");}
var h0=hp();console.log('enemy hp',h0,'launcher manual?',ev('isManualFire(troopOf(L))'));
for(var i=0;i<6;i++){clock+=1000;ev('tickTime()');}
console.log('after 6 ticks, no order:',hp(),hp()===h0?'OK (no auto fire)':'FAIL');
ev("troopOf(L).fireAt={lon:troopOf(T).lon,lat:troopOf(T).lat};");
for(var i=0;i<4;i++){clock+=1000;ev('tickTime()');}
var h1=hp();console.log('after fire order:',h1,h1<h0?'OK (damaged)':'FAIL','order cleared:',ev('!troopOf(L).fireAt'));
for(var i=0;i<4;i++){clock+=1000;ev('tickTime()');}
console.log('no re-fire:',hp()===h1?'OK':'FAIL');
ev("troopOf(L).auto=true;");
for(var i=0;i<4;i++){clock+=1000;ev('tickTime()');}
console.log('auto on:',hp()<h1?'OK (auto fires)':'FAIL');
// click flow: fire mode + clicking the enemy
ev("var tt=troopOf(T);troopOf(L).auto=false;troopOf(L).fireAt=null;pickLL=function(){return{lon:tt.lon,lat:tt.lat};};fireId=L;");
ev("fireClick(0,0);");
console.log('fireClick queued order:',ev('!!troopOf(L).fireAt'),'fire mode ended:',ev('fireId===0'),ev('troopMsg'));
ev("pickLL=function(){return{lon:troopOf(L).lon+20,lat:troopOf(L).lat};};troopOf(L).fireAt=null;fireId=L;fireClick(0,0);");
console.log('out of range rejected:',ev('!troopOf(L).fireAt'),ev('troopMsg'));
ev("LRFX=[];var u0=troopOf(L);u0.fireAt={lon:troopOf(T).lon,lat:troopOf(T).lat};");
for(var i=0;i<3;i++){clock+=1000;ev('tickTime()');}
console.log('effects created:',ev('LRFX.length'));
