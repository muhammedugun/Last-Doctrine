var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
H.load();
var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;");
console.log('countries',ev('COUNTRIES.length'),'regions',ev('WORLD.r.length'),'AIL',ev('AIL.length'));
var t0=Date.now();
for(var i=0;i<24*30;i++){clock+=1000;ev('tickTime()');}
console.log('30 days ms',Date.now()-t0,'tH',ev('tH'),JSON.stringify(ev('GP.ai.state()')));
