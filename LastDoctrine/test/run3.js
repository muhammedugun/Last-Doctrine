var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
var errs={};console.error=function(){var k=String(arguments[0])+' '+(arguments[1]&&arguments[1].stack?arguments[1].stack.split('\n').slice(0,3).join(' | '):String(arguments[1]));errs[k]=(errs[k]||0)+1;};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;");
function step(n){for(var i=0;i<n;i++){clock+=1000;ev('tickTime();for(var q=0;q<9;q++)aiTick();');}}
var A=process.argv[2]||'Almanya',B=process.argv[3]||'Polonya';
ev("AIC.warChance=0;"); /* no random wars: only the forced one */
step(24*8);
ev("GP.ai.set('"+A+"','aggressive');GP.ai.set('"+B+"','defensive');");
console.log('before',A,JSON.stringify(ev("GP.ai.econ('"+A+"')")).slice(0,400),'|',B,JSON.stringify(ev("GP.ai.units('"+B+"')")));
console.log('declare',ev("GP.ai.war('"+A+"','"+B+"')"));
var t0=Date.now();
for(var d=1;d<=14;d++){step(24);
 console.log('day+'+d,'ms',Date.now()-t0,'owned',A,ev("OWNED[cIdx('"+A+"')].length"),B,ev("OWNED[cIdx('"+B+"')].length"),'tasksA',JSON.stringify(ev("GP.ai.tasks('"+A+"')")),'tasksB',JSON.stringify(ev("GP.ai.tasks('"+B+"')")),'unitsA',JSON.stringify(ev("GP.ai.units('"+A+"')")).slice(0,160));}
console.log('wars',JSON.stringify(ev("GP.ai.wars()")));
console.log('log',JSON.stringify(ev("GP.ai.log().slice(-8)")));
console.log('errors',JSON.stringify(errs).slice(0,1500));
