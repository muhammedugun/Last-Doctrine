var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
var errs={};var ce=console.error;console.error=function(){var k=String(arguments[0])+' '+(arguments[1]&&arguments[1].stack?arguments[1].stack.split('\n').slice(0,3).join(' | '):'');errs[k]=(errs[k]||0)+1;};
H.load();
var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;");
var days=+process.argv[2]||60;var t0=Date.now();
var MAXMS=+process.env.MAXMS||1e9;for(var i=0;i<24*days&&Date.now()-t0<MAXMS;i++){clock+=1000;ev('tickTime();for(var q=0;q<9;q++)aiTick();');
 if(i%24==0&&i)console.log('day',i/24,'ms',Date.now()-t0,JSON.stringify(ev('GP.ai.state()')),'units',ev('UNITS_ON.length'));}
console.log('total ms',Date.now()-t0);
console.log('errors',JSON.stringify(errs,null,1).slice(0,3000));
['Rusya','Çin','Almanya','Brezilya','Hindistan','Fransa','Amerika Birleşik Devletleri'].forEach(function(n){try{console.log(n,JSON.stringify(ev("GP.ai.pers('"+n+"').id")),JSON.stringify(ev("GP.ai.econ('"+n+"')")),JSON.stringify(ev("GP.ai.units('"+n+"')")));}catch(e){console.log(n,'err',e.message);}});
