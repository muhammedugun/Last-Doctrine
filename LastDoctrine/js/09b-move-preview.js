/* ---------- MOVE PREVIEW ----------
   While a troop is in move mode the route network is NOT shown. The player only sees the route from the troop to the cursor
   (the same path the move order would take). Ordering / pathfinding logic is unchanged: the preview uses the same planners
   (routePlan / seaPlan) and the same click-target rules (groundClickTarget / seaSnap) without issuing any order. */
var MVP={x:-1,y:-1,dirty:false,pts:null,id:0,at:0};
function mvpMove(e){MVP.x=e.clientX;MVP.y=e.clientY;MVP.dirty=true;}
canvas.addEventListener('pointermove',mvpMove);
/* keep the preview alive while the cursor is over a unit icon (DOM overlay) */
document.getElementById('units').addEventListener('pointermove',mvpMove);
canvas.addEventListener('pointerleave',function(e){
  var rt=e.relatedTarget;if(rt&&rt.closest&&rt.closest('#units'))return;   /* moved onto a unit icon: keep the preview */
  MVP.pts=null;MVP.dirty=false;MVP.ctr=null;});
document.getElementById('units').addEventListener('pointerleave',function(e){
  var rt=e.relatedTarget;if(rt===canvas||(rt&&rt.closest&&rt.closest('#units')))return;MVP.pts=null;MVP.dirty=false;MVP.ctr=null;});
function movePreviewPts(m,cx,cy){
  var p=pickLL(cx,cy);if(!p)return null;
  if(isGroundUnit(m.uid)){
    var t=groundClickTarget(m,cx,cy);if(t.err)return null;
    var from=routeSnap(m.lon,m.lat,40);if(!from)return null;
    var wp=routePlan(from,t.sn,m);
    return [m].concat(wp&&wp.length?wp:[{lon:t.sn.lon,lat:t.sn.lat}]);   /* no land route (sea crossing): straight hint */
  }
  if(isNavyUnit(m.uid)){
    var q=pickLL(cx+SEA_PICK_PX,cy)||pickLL(cx-SEA_PICK_PX,cy),tol=q?kmBetween(p,q):150,sn=seaSnap(p.lon,p.lat,Math.max(15,tol));
    if(!sn)return null;var f=seaSnap(m.lon,m.lat,2500);if(!f)return null;
    var sw=seaPlan(f,sn);if(!sw)return null;
    return [m].concat(f.d>.5?[{lon:f.lon,lat:f.lat}]:[],sw);
  }
  if(bDomainOk(m,p.lon,p.lat))return null;
  return [m,{lon:p.lon,lat:p.lat}];
}
function movePreviewSvg(Wd,Hd,zmin){
  var m=mvId?troopOf(mvId):null;
  if(!m||m.own!==me||!m.shown){MVP.pts=null;MVP.id=0;return '';}
  var now=performance.now();
  if(MVP.id!==m.id){MVP.id=m.id;MVP.dirty=true;}
  if(MVP.dirty||(m.dest&&now-MVP.at>250)){
    if(MVP.x>=0&&now-MVP.at>30||MVP.dirty&&MVP.x>=0){MVP.pts=movePreviewPts(m,MVP.x,MVP.y);MVP.at=now;MVP.dirty=false;}
  }
  /* province centre highlight: the point a ground order really targets (capture only starts there) */
  var ctr='';
  if(MVP.x>=0&&isGroundUnit(m.uid)){
    var cp=pickLL(MVP.x,MVP.y),cr=cp?findRegion(cp.lon,cp.lat):-1;
    if(cr>=0){var an=regAnchor(cr),DR0=.017453293,lo0=an.lon*DR0,la0=an.lat*DR0,cl0=Math.cos(la0);
      uv3.set(cl0*Math.cos(lo0),Math.sin(la0),-cl0*Math.sin(lo0)).applyMatrix4(spin.matrixWorld);
      if(uv3.z>zmin){uv3.project(camera);var cx0=((uv3.x*.5+.5)*Wd).toFixed(1),cy0=((-uv3.y*.5+.5)*Hd).toFixed(1);
        ctr='<circle class="pc o" cx="'+cx0+'" cy="'+cy0+'" r="13"/><circle class="pc i" cx="'+cx0+'" cy="'+cy0+'" r="4.5"/><path class="pc x" d="M'+(cx0-19)+' '+cy0+'H'+(cx0-9)+'M'+(+cx0+9)+' '+cy0+'H'+(+cx0+19)+'M'+cx0+' '+(cy0-19)+'V'+(cy0-9)+'M'+cx0+' '+(+cy0+9)+'V'+(+cy0+19)+'"/>';}}
  }
  var pts=MVP.pts;if(!pts||pts.length<2)return ctr;
  pts[0]=m;
  var DR=.017453293,d='',pen=false,last=null;
  for(var k=0;k<pts.length-1;k++){var P=pts[k],Q=pts[k+1],dl=llDelta(P.lon,Q.lon),N=Math.max(1,Math.min(32,Math.ceil(kmBetween(P,Q)/100)));
    for(var i=(k?1:0);i<=N;i++){var t=i/N,lo=(P.lon+dl*t)*DR,la=(P.lat+(Q.lat-P.lat)*t)*DR,cl=Math.cos(la);
      uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
      if(uv3.z>zmin){uv3.project(camera);var X=((uv3.x*.5+.5)*Wd).toFixed(1),Y=((-uv3.y*.5+.5)*Hd).toFixed(1);d+=(pen?'L':'M')+X+' '+Y;pen=true;last=[X,Y];}else pen=false;}}
  if(!d)return ctr;
  return ctr+'<path class="pv u" d="'+d+'"/><path class="pv" d="'+d+'"/>'+(last?'<circle class="pv" cx="'+last[0]+'" cy="'+last[1]+'" r="4.5"/>':'');
}
