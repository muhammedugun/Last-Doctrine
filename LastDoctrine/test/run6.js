/* victory test: node test/run6.js [Country] */
var H=require('./harness.js');H.sandbox.performance.now=function(){return 0;};H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
var me=process.argv[2]||'Türkiye';
ev("me=cIdx('"+me+"');phase='play';fogReset();timeStart();");
console.log(JSON.stringify(ev('GP.victory()')),'meVp',ev('meVp.textContent'));
['Lüksemburg','Amerika Birleşik Devletleri','Çin Halk Cumhuriyeti','Rusya','Hindistan'].forEach(function(n){var c=ev("cIdx('"+n+"')");if(c<0)return;console.log(n,'start',ev('startVp('+c+')'),'target',ev('victoryTarget('+c+')'));});
/* conquer provinces of other countries until target */
var r=ev("(function(){var t=victoryTarget(me),n=0,k=0;while(countryVp(me)<t&&k<WORLD.r.length){if(OWNER[k]!==me&&PROV[k].vp>=1){transferProvince(k,me);n++;if(countryVp(me)<t&&VICT.won)return 'EARLY';}k++;}return n+' provinces, vp '+countryVp(me)+', won '+VICT.won+', overlay hidden '+wonEl.hidden+', tOn '+tOn;})()");
console.log(r);
