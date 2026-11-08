var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
var errs={};console.error=function(){var k=String(arguments[0])+' '+(arguments[1]&&arguments[1].stack?arguments[1].stack.split('\n').slice(0,3).join(' | '):String(arguments[1]));errs[k]=(errs[k]||0)+1;};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;AIC.warChance=0;");
function step(n){for(var i=0;i<n;i++){clock+=1000;ev('tickTime();for(var q=0;q<9;q++)aiTick();');}}
step(24*10);
var A='Birleşik Krallık',B='Fransa';
ev("GP.ai.set('"+A+"','aggressive');");
console.log('A units',JSON.stringify(ev("GP.ai.units('"+A+"')")).slice(0,300));
console.log('war',ev("GP.ai.war('"+A+"','"+B+"')"));
step(24*10);
console.log('owned',ev("OWNED[cIdx('"+A+"')].length"),ev("OWNED[cIdx('"+B+"')].length"),'tasks',JSON.stringify(ev("GP.ai.tasks('"+A+"')")));
console.log('A units',JSON.stringify(ev("GP.ai.units('"+A+"')")).slice(0,300));
console.log('air/navy mission', ev("UNITS_ON.filter(function(m){return m.own===cIdx('"+A+"')&&(isJet(m)||isNavyUnit(m.uid)||m.xship||isHeli(m))}).map(function(m){return m.uid+(m.mission?'M':'')+(m.dest?'D':'')+(m.xship?'X':'')}).join(',')"));
// save/load roundtrip
var before=JSON.stringify(ev("AIE[cIdx('"+A+"')].money|0"));
ev("saveGame&&saveGame(1)");
console.log('save keys',ev("typeof saveGame"),ev("Object.keys(localStorage._d).join(',')"));
console.log('errors',JSON.stringify(errs).slice(0,1200));
console.log(ev(`(function(){var c=cIdx('${A}');aiRefresh(true);var o=aiObjectives(c);var g=UNITS_ON.filter(function(m){return m.own===c&&isGroundUnit(m.uid)});
var ports=OWNED[c].filter(function(r){return bldOf(r,'port')}).length;
var m=g[0],res=[];if(m&&o.length){o.slice(0,3).forEach(function(x){var a=regAnchor(x.r),sn=routeSnap(a.lon,a.lat,60),from=routeSnap(m.lon,m.lat,40);var wp=sn&&from?routePlan(from,sn):0;var pl=wp?null:xpCachedPlan(m,from,sn);res.push([WORLD.r[x.r].n,!!wp,pl&&pl.err,pl&&!pl.err&&aiPathOk(m,pl.toPort)]);});}
return JSON.stringify({obj:o.length,ground:g.length,ports:ports,res:res,blk:AIOS[c]&&AIOS[c].blk});})()`));
// save/load roundtrip
var m0=ev("Math.round(AIE[cIdx('"+A+"')].money)");ev("saveGame(1)");step(24*3);ev("loadGame(1)");
console.log('money saved',m0,'after load',ev("Math.round(AIE[cIdx('"+A+"')].money)"),'tH',ev('tH'),'errors',JSON.stringify(errs).slice(0,600));
