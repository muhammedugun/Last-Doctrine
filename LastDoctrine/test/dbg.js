var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;");
for(var i=0;i<24*14;i++){clock+=1000;ev('tickTime();for(var q=0;q<9;q++)aiTick();');}
console.log(ev(`(function(){var c=cIdx('Hindistan'),e=AIE[c],P=aiPers(c);
 var out=[];OWNED[c].forEach(function(r){PROV[r].buildings.forEach(function(b){if(b.t==='barracks')out.push([WORLD.r[r].n,b.l,b.q.length]);});});
 var o={l:1};var p=aiPickUnit(c,e,'barracks',o,1e9);
 return JSON.stringify({bar:out,pick:p&&p.u.id,done:Object.keys(e.done).length,mat:e.mat,man:e.man,cap:aiTroopCount(c),tech:JSON.stringify(rsTechOf(c)).slice(0,200)});})()`));
console.log(ev(`(function(){var c=cIdx('Hindistan'),e=AIE[c],P=aiPers(c),out=[];
 OWNED[c].forEach(function(r){PROV[r].buildings.forEach(function(b){if(b.t==='barracks')out.push([WORLD.r[r].n,b.l,b.q.length,b.p]);});});
 var before=aiTroopCount(c);aiRefresh(true);var sp=aiProduce(c,e,P,1e9);
 return JSON.stringify({bar:out,spent:sp,capLimit:AIO.unitCapBase+AIO.unitCapPer*OWNED[c].length,troops:before,mat:e.mat,money:e.money,man:e.man,unitsOn:UNITS_ON.length,stage:AIS[c]});})()`));
