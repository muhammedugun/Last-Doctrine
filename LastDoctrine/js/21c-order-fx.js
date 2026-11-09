/* ---------- ORDER FEEDBACK ----------
   An accepted move order (groundMoveTo / seaMoveTo / airMoveTo return no error) now gives visible feedback, not only a sound:
   - destination ripple: three expanding rings + a dot at the destination (kind 'rip' in the CFX list of 21a-combat-fx.js, drawn into #routes)
   - the route line draws itself in from the unit to the destination (routeDrawFrac, used by unitsDraw in 03-fog-visibility.js)
   - selecting a unit gives its badge a short pulse (expanding glow ring + icon pop)
   Own units only; real time (same at every game speed). */
var ORD_DRAW_MS=520;
function routeDrawFrac(m){
  var t=performance.now()-(m._ordT||-1e9);if(t>=ORD_DRAW_MS)return 1;
  var k=Math.max(0,t/ORD_DRAW_MS);return 1-Math.pow(1-k,3);
}
var cfxLastRip={t:0,lon:1e9,lat:1e9};
function cfxOrdered(m){
  if(!m||m.own!==me||!m.dest)return;
  m._ordT=performance.now();
  var n=m._ordT,d=m.dest;
  if(n-cfxLastRip.t<200&&Math.abs(cfxLastRip.lon-d.lon)<.05&&Math.abs(cfxLastRip.lat-d.lat)<.05)return;   /* a group order: one ripple per point */
  cfxLastRip={t:n,lon:d.lon,lat:d.lat};
  cfxPush({k:'rip',V:lrVec(d.lon,d.lat),atk:m.task==='attack',dur:900});
}
['groundMoveTo','seaMoveTo','airMoveTo'].forEach(function(nm){
  var o=eval(nm);if(typeof o!=='function')return;
  var w=function(){var r=o.apply(this,arguments);try{if(!r)cfxOrdered(arguments[0]);}catch(e){}return r;};
  eval(nm+'=w');
});
function cfxRipSvg(e,t,x,y){
  var col=e.atk?'#ff6b5e':'#8cc0f5',h='',i;
  for(i=0;i<3;i++){var d0=i*130,k=(t-d0)/620;if(k<=0||k>=1)continue;var q=1-Math.pow(1-k,2.4);
    h+=cfxCirc(x,y,4+30*q,'stroke:'+col+';stroke-width:'+(3*(1-k)+.6).toFixed(1)+';stroke-opacity:'+(.95*(1-k)).toFixed(2));}
  if(t<260){var k2=t/260;h+=cfxCirc(x,y,2+9*(1-k2),'fill:rgba(255,255,255,'+(.9*(1-k2)).toFixed(2)+')');}      /* flash at the moment of the order */
  var dot=t<700?1:Math.max(0,1-(t-700)/200);
  h+=cfxCirc(x,y,3.2,'fill:'+col+';fill-opacity:'+(.95*dot).toFixed(2)+';stroke:#fff;stroke-width:1.2;stroke-opacity:'+dot.toFixed(2));
  return h;
}
/* ---- selection pulse ---- */
var _cfxSel=selectUnit;
selectUnit=function(id){
  var prev=selU,r=_cfxSel.apply(this,arguments);
  try{if(id&&selU===id&&prev!==id)cfxSelPulse(troopOf(id));}catch(e){}
  return r;
};
function cfxSelPulse(m){
  if(!m||!m.el||!m.vis||!m.el.animate)return;
  m.el.animate([{boxShadow:'0 0 0 0 rgba(255,210,122,.95),0 2px 5px rgba(0,0,0,.55)'},{boxShadow:'0 0 0 16px rgba(255,210,122,0),0 2px 5px rgba(0,0,0,.55)'}],{duration:480,easing:'ease-out'});
  var ic=m.el.querySelector('em.ic');if(ic)ic.animate([{transform:'scale(1.35)'},{transform:'scale(.94)',offset:.55},{transform:'scale(1)'}],{duration:340,easing:'ease-out'});
}
