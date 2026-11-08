/* mock-AudioContext smoke test: every SFX + music scheduler must run without throwing. node test/audio.js */
var H=require('./harness.js');var vm=require('vm');
function node(){return new Proxy(function(){},{get:function(t,k){if(k==='then')return undefined;if(k==='value'||k==='frequency'||k==='gain'||k==='Q'||k==='detune'||k==='threshold'||k==='ratio'||k==='attack'||k==='release')return P();if(k==='getChannelData')return function(){return new Float32Array(48000*3);};return function(){return node();};},set:function(){return true;}});}
function P(){return new Proxy({},{get:function(t,k){return function(){};},set:function(){return true;}});}
var errs=0;
H.sandbox.AudioContext=function(){var c=node();return new Proxy(c,{get:function(t,k){if(k==='currentTime')return H.sandbox.__t||0;if(k==='state')return'running';if(k==='sampleRate')return 48000;if(k==='destination')return node();if(k==='createBuffer')return function(ch,len){return{getChannelData:function(){return new Float32Array(len);}};};return function(){return node();};},set:function(){return true;}});};
H.sandbox.MutationObserver=function(){this.observe=function(){};};
H.sandbox.setInterval=function(f){H.sandbox.__sched=f;return 1;};
H.load();
function ev(s){return vm.runInContext(s,H.ctx);}
ev('SFX.init()');console.log('state',JSON.stringify(ev('SFX.state()')));
ev('SFX.fx').forEach(function(n){try{ev("SFX.raw['"+n+"'](.7)");}catch(e){errs++;console.log('FAIL',n,e.message);}});
for(var i=0;i<200;i++){H.sandbox.__t=i*.5;try{H.sandbox.__sched();}catch(e){errs++;console.log('SCHED FAIL',e.message);break;}}
/* every composed track, at peace / war / fighting, plus shuffle + set switching */
H.sandbox.__t=1000;
ev('SFX.music.tracks').forEach(function(id){
  [0,.4,1].forEach(function(tn){
    var tr0=ev("SFX.music._defs.filter(function(t){return t.id==='"+id+"'})[0].set");ev("phase='"+(tr0==='game'?'play':'select')+"'");
    ev('SFX.music.tension('+tn+')');ev("SFX.music.play('"+id+"')");
    var tr=ev("SFX.music._defs.filter(function(t){return t.id==='"+id+"'})[0]"),secs=tr.sd*tr.total+.7,t=H.sandbox.__t+1;
    for(var x=0;x<secs/.1;x++){H.sandbox.__t=t+x*.1;try{H.sandbox.__sched();}catch(e){errs++;console.log('TRACK FAIL',id,e.message);x=1e9;}}
    if(ev('SFX.music.now()')!==null){errs++;console.log('  FAIL: '+id+' still playing after its length');}
  });
});
/* shuffle: 40 plays per set must never repeat back-to-back */
['select','play'].forEach(function(ph){
  ev("phase='"+ph+"'");var seq=[];
  for(var k=0;k<40;k++){ev('SFX.music.next()');H.sandbox.__t+=3;for(var x=0;x<30;x++){H.sandbox.__t+=.1;H.sandbox.__sched();}seq.push(ev('SFX.music.now()'));}
  var rep=0;for(var q=1;q<seq.length;q++)if(seq[q]===seq[q-1])rep++;
  console.log(ph+': '+Object.keys(seq.reduce(function(a,b){a[b]=1;return a;},{})).length+' distinct tracks, repeats='+rep);if(rep)errs++;
});
console.log(errs?'ERRORS '+errs:'audio smoke OK');
