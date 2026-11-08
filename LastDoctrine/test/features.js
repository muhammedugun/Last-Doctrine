var H=require('./harness.js');var clock=0;H.sandbox.performance.now=function(){return clock;};
H.load();var vm=require('vm');function ev(s){return vm.runInContext(s,H.ctx);}
ev("me=cIdx('Türkiye');phase='play';fogReset();var ss=startStock(me);ECO.money=ss.money;ECO.mat=ss.mat;ECO.rp=ss.rp;ECO.man=ss.man;timeStart();tSpeed=2;");
var g=ev('cIdx("Yunanistan")');
console.log('greece idx',g);
ev('nwScan()');console.log('news after start',ev('NEWS.length'),ev('nText(NEWS[0]).head'));
ev('dipDeclareWar('+g+')');ev('nwScan()');console.log('war news',ev('NEWS[0].k'),ev('nText(NEWS[0]).head'));
ev('warBordersRefresh()');console.log('war border group',ev('!!warGrp'));
var r=ev('OWNED['+g+'][0]');ev('transferProvince('+r+','+ev('me')+')');ev('nwScan()');console.log('capture news',ev('NEWS[0].k'),ev('nText(NEWS[0]).head'));
console.log('svg len',ev('nSvg(NEWS[0]).length'));
['war','peace','capture','fall','ally','allyend','trade','tradeend','pass','research','start'].forEach(function(k){ev("nSvg({id:5,k:'"+k+"',a:me,b:"+g+",r:"+r+",main:true,u:'X'});nText({id:5,t:0,k:'"+k+"',a:me,b:"+g+",r:"+r+",n:2,u:'X'})");});
ev("LANG='tr'");console.log(ev('nText(NEWS[0]).body'));ev("LANG='en'");
ev('PROV['+r+'].capT=null;PROV['+(ev('OWNED['+g+'][0]'))+'].capT={by:me,h:3}');
ev('capDraw()');
var o=ev('OWNED['+g+'][0]');ev('selIdx='+o);console.log('dip html ok',ev('dipPanelHtml('+g+')').length>100);
ev('dpOffer("trade",'+g+')');console.log('msg',ev('dpMsg'));
console.log('movePreview ok',typeof ev('movePreviewSvg'));
console.log('ZMIN',ev('ZMIN'),'ZMAX',ev('ZMAX'));

console.log('keys',ev('JSON.stringify(Object.keys(WAR))'),'bp',ev('!!WORLD.bp'),ev('WORLD.bp&&WORLD.bp.length'),'sig',ev('warSig'));
console.log('chains', ev("(function(){var n=0;function en(r){return r>=0&&!!WAR[OWNER[r]]&&!DEAD[OWNER[r]];}WORLD.b.forEach(function(q,k){var p=WORLD.bp[k];if(en(p[0])!==en(p[1]))n++;});return n;})()"));
console.log('OK');process.exit(0);
