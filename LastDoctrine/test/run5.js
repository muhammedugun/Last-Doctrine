/* starting state test: node test/run5.js [Country] - diplomacy clean + initial military of every country */
var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
var errs=[];console.error=function(){errs.push([].slice.call(arguments).join(' '));};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
var me=process.argv[2]||'Türkiye';
ev("me=cIdx('"+me+"');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();");
console.log('state',JSON.stringify(ev('GP.startState()')));
var rows=ev("PLAY.filter(function(c){return OWNED[c]&&OWNED[c].length}).map(function(c){var o=GP.startMil(COUNTRIES[c].n);o.n=COUNTRIES[c].n;o.prov=OWNED[c].length;return o;})");
rows.sort(function(a,b){return b.strength-a.strength;});
console.log('countries',rows.length,'markers',ev('UNITS_ON.length'),'worldCap',ev('AIO.worldCap'));
rows.slice(0,22).forEach(function(r){console.log(r.n,'tier',r.tier,'x'+r.scale,'budget',r.budget,'strength',r.strength,'stacks',r.troops);});
console.log('...smallest',JSON.stringify(rows.slice(-3)));
var mx=Math.max.apply(null,rows.map(function(r){return r.troops;}));console.log('max stacks/country',mx,'zero-troop countries',rows.filter(function(r){return !r.troops;}).length);
/* class share check for Turkey and a landlocked country */
['Türkiye','Avusturya','Amerika Birleşik Devletleri','Nijer'].forEach(function(n){var o=ev("(function(){var c=cIdx('"+n+"'),s={},t=0;UNITS_ON.forEach(function(m){if(m.own!==c)return;var v=unitVal(m.uid,m.lv,m.cp),k=unitOf(m.uid).k;s[k]=(s[k]||0)+v;t+=v;});Object.keys(s).forEach(function(k){s[k]=Math.round(s[k]/t*100)+'%';});return s;})()");console.log(n,JSON.stringify(o));});
/* tick a few days: must not throw */
ev('tSpeed=2;');for(var i=0;i<24*5;i++){clock+=1000;ev('tickTime();for(var q=0;q<9;q++)aiTick();');}
console.log('after 5 days markers',ev('UNITS_ON.length'),'state',JSON.stringify(ev('GP.startState()')),'errors',errs.length,errs.slice(0,3));
