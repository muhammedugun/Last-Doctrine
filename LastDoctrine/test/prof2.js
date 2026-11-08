var H=require('./harness.js');var clock=0;var fs0=Date.now();H.sandbox.performance.now=function(){return clock+(Date.now()-fs0);};
H.sandbox.rt=function(){return Number(process.hrtime.bigint())/1e6;};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=4");
for(var i=0;i<1500;i++){clock+=16;fs0=Date.now();ev('tickTime()');}
ev("tSpeed=8");
ev("var PF={};AIMOD.forEach(function(m){var o=m.fn;m.fn=function(c){var t=rt();var r=o.apply(this,arguments);PF[m.id]=(PF[m.id]||0)+rt()-t;PF[m.id+'#']=(PF[m.id+'#']||0)+1;return r;};});"+
"var o2=findRegion;findRegion=function(a,b){var t=rt();var r=o2(a,b);PF.findRegion=(PF.findRegion||0)+rt()-t;PF['fr#']=(PF['fr#']||0)+1;return r;};");
var t0=Date.now();for(var i=0;i<300;i++){clock+=16;fs0=Date.now();ev('tickTime()');}
console.log('ms/frame',(Date.now()-t0)/300);var P=JSON.parse(ev('JSON.stringify(PF)'));Object.keys(P).forEach(function(k){if(k.slice(-1)!=='#')console.log(k,P[k].toFixed(0)+'ms',P[k+'#'||'fr#']||P['fr#']);});
