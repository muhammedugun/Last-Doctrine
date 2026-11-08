var H=require('./harness.js');var clock=0;var fs0=Date.now();H.sandbox.performance.now=function(){return clock+(Date.now()-fs0);};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();");
var S=+process.argv[2]||8;ev("tSpeed="+S+";");
// warm up 20 game days at speed 2 so AI builds up
ev("tSpeed=4");for(var i=0;i<1500;i++){clock+=16;fs0=Date.now();ev('tickTime()');}
ev("tSpeed="+S+";");
// wrap hot functions with timers
ev("var PF={};['cbScan','moveTroops','cbRound','advanceCapture','aiTick','dipTick','dpProcess','aiEconTick','advanceProduction','income','fogDraw'].forEach(function(n){if(typeof window[n]!=='function'&&typeof eval(n)!=='function')return;var o=eval(n);var w=function(){var t=Date.now();var r=o.apply(this,arguments);PF[n]=(PF[n]||0)+Date.now()-t;PF[n+'#']=(PF[n+'#']||0)+1;return r;};eval(n+'=w');});");
var t0=Date.now(),N=600,mx=0;for(var i=0;i<N;i++){clock+=16;fs0=Date.now();var a=Date.now();ev("tickTime()");mx=Math.max(mx,Date.now()-a);}console.log("max frame ms",mx);
console.log('speed',S,'ms/frame',((Date.now()-t0)/N).toFixed(2),'units',ev('UNITS_ON.length'));
console.log(ev('JSON.stringify(PF)'));
