/* ---------- ROUTE NETWORK (ground movement) ----------
   Ground troops (class infantry / armor / longrange) move ONLY along route lines between provinces.
   - Nodes = province centres (regAnchor). An edge joins two ADJACENT provinces (shared province or country border arc) and is a polyline
     centre A -> point on the shared border -> centre B, so routes cross borders exactly on the border.
   - A position on the network is {e: edge index, s: km from the edge's A end}. A troop may stand on a node (province centre) OR anywhere on an edge
     (e.g. a few km before a province: recon, ambush, taking position). The destination may be any such point.
   - Clicking while giving a move order is valid only within ROUTE_PICK_PX pixels of a route line; the nearest point on the line becomes the target.
   - The path (m.path = list of waypoints) is the shortest route over the network (Dijkstra) from the troop's current point to the target point.
   Air and naval troops are unchanged (free movement). */
var RT=null,RT_CELL=2,ROUTE_PICK_PX=16,ROUTE_NEAR_KM=3,ROUTE_SHOW_KM=3500,RT_VIEW={id:0,list:[]};
function isGroundUnit(uid){var u=unitOf(uid);return !!u&&(u.k==='infantry'||u.k==='armor'||u.k==='longrange');}
function llDelta(a,b){var d=b-a;if(d>180)d-=360;if(d<-180)d+=360;return d;}
function llLerp(p,q,t){var lo=p.lon+llDelta(p.lon,q.lon)*t;if(lo>180)lo-=360;if(lo<-180)lo+=360;return{lon:lo,lat:p.lat+(q.lat-p.lat)*t};}
function routeCell(lon,lat){return[Math.min(179,Math.max(0,Math.floor((lon+180)/RT_CELL))),Math.min(89,Math.max(0,Math.floor((lat+90)/RT_CELL)))];}
function routeBuild(){
  if(RT)return RT;
  var edges=[],by={};
  function add(arcs,pairs){
    for(var k=0;k<arcs.length;k++){var p=pairs[k],a=p[0],b=p[1];if(a<0||b<0||a===b)continue;
      var key=a<b?a+'_'+b:b+'_'+a,n=arcs[k].length/2,o=by[key];if(o&&o.n>=n)continue;
      var mi=Math.floor(n/2),E={a:Math.min(a,b),b:Math.max(a,b),n:n,mid:{lon:arcs[k][mi*2]/100,lat:arcs[k][mi*2+1]/100}};
      if(o){edges[o.i]=E;o.n=n;}else{by[key]={i:edges.length,n:n};edges.push(E);}}}
  add(WORLD.b,WORLD.bp);add(WORLD.k,WORLD.kp);
  var adj={},grid={};
  edges.forEach(function(E,i){
    var A=regAnchor(E.a),B=regAnchor(E.b);
    E.pts=[{lon:A.lon,lat:A.lat},E.mid,{lon:B.lon,lat:B.lat}];
    var l1=kmBetween(E.pts[0],E.pts[1]),l2=kmBetween(E.pts[1],E.pts[2]);E.len=[0,l1,l1+l2];E.L=l1+l2;
    (adj[E.a]||(adj[E.a]=[])).push({to:E.b,e:i});(adj[E.b]||(adj[E.b]=[])).push({to:E.a,e:i});
    var seen={};
    for(var sg=0;sg<2;sg++){var p=E.pts[sg],q=E.pts[sg+1],st=Math.max(1,Math.ceil(Math.max(Math.abs(llDelta(p.lon,q.lon)),Math.abs(q.lat-p.lat))/(RT_CELL/2)));
      for(var j=0;j<=st;j++){var pt=llLerp(p,q,j/st),c=routeCell(pt.lon,pt.lat),key=c[0]*1000+c[1];
        if(!seen[key]){seen[key]=1;(grid[key]||(grid[key]=[])).push(i);}}}
  });
  RT={edges:edges,adj:adj,grid:grid};return RT;
}
function routeEdgePt(e,s){var E=RT.edges[e];s=Math.max(0,Math.min(E.L,s));
  if(s<=E.len[1]){return llLerp(E.pts[0],E.pts[1],E.len[1]>0?s/E.len[1]:0);}
  var l=E.len[2]-E.len[1];return llLerp(E.pts[1],E.pts[2],l>0?(s-E.len[1])/l:1);}
/* nearest point of the network within maxKm of lon/lat: {e,s,lon,lat,d} or null */
function routeSnap(lon,lat,maxKm){
  routeBuild();
  var c=routeCell(lon,lat),cl=Math.max(.15,Math.cos(lat*.017453293)),
      rl=Math.min(60,Math.ceil(maxKm/111/RT_CELL)+1),ro=Math.min(90,Math.ceil(maxKm/(111*cl)/RT_CELL)+1),seen={},best=null,bd=1e18;
  for(var dx=-ro;dx<=ro;dx++)for(var dy=-rl;dy<=rl;dy++){
    var cx=((c[0]+dx)%180+180)%180,cy=c[1]+dy;if(cy<0||cy>89)continue;
    var L=RT.grid[cx*1000+cy];if(!L)continue;
    for(var q=0;q<L.length;q++){var ei=L[q];if(seen[ei])continue;seen[ei]=1;
      var E=RT.edges[ei];
      for(var sg=0;sg<2;sg++){var P=E.pts[sg],Q=E.pts[sg+1],
          ax=llDelta(lon,P.lon)*cl,ay=P.lat-lat,bx=llDelta(lon,Q.lon)*cl,by=Q.lat-lat,vx=bx-ax,vy=by-ay,vv=vx*vx+vy*vy,
          u=vv>1e-12?Math.max(0,Math.min(1,-(ax*vx+ay*vy)/vv)):0,px=ax+vx*u,py=ay+vy*u,dd=px*px+py*py;
        if(dd<bd){bd=dd;best={e:ei,s:E.len[sg]+u*(E.len[sg+1]-E.len[sg])};}}}}
  if(!best)return null;
  var pt=routeEdgePt(best.e,best.s),d=kmBetween({lon:lon,lat:lat},pt);if(d>maxKm)return null;
  best.lon=pt.lon;best.lat=pt.lat;best.d=d;return best;
}
/* waypoints along edge e from distance s1 (exclusive) to s2 (inclusive); the border vertex is included when it lies in between */
function routeSub(e,s1,s2){var E=RT.edges[e],out=[],v=E.len[1];
  if((s1<v&&s2>v)||(s1>v&&s2<v))out.push({lon:E.mid.lon,lat:E.mid.lat});
  var p=routeEdgePt(e,s2);out.push({lon:p.lon,lat:p.lat});return out;}
/* shortest path between two network points -> waypoint list (without the start point), or null when not connected */
/* PASS_PEN: extra cost (km) for every province a player's troop would have to enter WITHOUT permission (no alliance / military access / war).
   Huge on purpose: the planner first minimises the number of such provinces, then the distance. If every route needs permission, the shortest of them is used. */
var PASS_PEN=20000;
function routePlan(A,B,mv){
  routeBuild();var R=RT,EA=R.edges[A.e],EB=R.edges[B.e];
  if(A.e===B.e)return routeSub(A.e,A.s,B.s);
  var here=-1,pen={};
  if(mv&&mv.own===me&&typeof dipMayEnter==='function')here=findRegion(mv.lon,mv.lat);
  function np(n){if(here<0&&!(mv&&mv.own===me&&typeof dipMayEnter==='function'))return 0;if(n===here)return 0;if(pen[n]===undefined){var o=OWNER[n];pen[n]=(o===mv.own||dipMayEnter(mv.own,o))?0:PASS_PEN;}return pen[n];}
  var dist={},prev={},done={},heap=[];
  function push(n,d){heap.push([d,n]);var i=heap.length-1;while(i>0){var p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;var t=heap[p];heap[p]=heap[i];heap[i]=t;i=p;}}
  function pop(){var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;var i=0,n=heap.length;for(;;){var l=2*i+1,r=l+1,m=i;if(l<n&&heap[l][0]<heap[m][0])m=l;if(r<n&&heap[r][0]<heap[m][0])m=r;if(m===i)break;var t=heap[m];heap[m]=heap[i];heap[i]=t;i=m;}}return top;}
  function seed(n,d){if(dist[n]===undefined||d<dist[n]){dist[n]=d;prev[n]=null;push(n,d);}}
  seed(EA.a,A.s+np(EA.a));seed(EA.b,EA.L-A.s+np(EA.b));
  var goalA=B.s,goalB=EB.L-B.s,bestTot=1e18,bestEnd=-1;
  while(heap.length){var it=pop(),n=it[1],d=it[0];if(done[n])continue;done[n]=1;if(d>=bestTot)break;
    if(n===EB.a&&d+goalA<bestTot){bestTot=d+goalA;bestEnd=n;}
    if(n===EB.b&&d+goalB<bestTot){bestTot=d+goalB;bestEnd=n;}
    (R.adj[n]||[]).forEach(function(x){var nd=d+R.edges[x.e].L+np(x.to);if(dist[x.to]===undefined||nd<dist[x.to]){dist[x.to]=nd;prev[x.to]={from:n,e:x.e};push(x.to,nd);}});}
  if(bestEnd<0)return null;
  var chain=[],n=bestEnd;while(prev[n]){chain.push(prev[n]);n=prev[n].from;}chain.reverse();
  var startNode=n,out=routeSub(A.e,A.s,startNode===EA.a?0:EA.L);
  chain.forEach(function(st){var E=R.edges[st.e],from=st.from===E.a?0:E.L,to=st.from===E.a?E.L:0;out=out.concat(routeSub(st.e,from,to));});
  out=out.concat(routeSub(B.e,bestEnd===EB.a?0:EB.L,B.s));
  return out;
}
/* order a ground troop to the given network point; returns '' or an error text.
   No land route to the point (another landmass) -> automatic sea transport (04e-transport.js: xpOrder). noXp = never use a ship (troops that just landed). */
function groundMoveTo(m,snap,noXp){
  m.xp=null;
  var from=routeSnap(m.lon,m.lat,40);
  if(!from)return TX('Bu birlik rota ağı üzerinde değil, hareket edemez.','This troop is not on the route network and cannot move.');
  var wp=routePlan(from,snap,m);
  if(!wp)return noXp?TX('Bu noktaya giden bir kara rotası yok.','There is no land route to that point.'):xpOrder(m,from,snap);
  wp=wp.filter(function(w,i){return kmBetween(i?wp[i-1]:m,w)>.005;});
  if(!wp.length){m.dest=null;m.path=null;return '';}
  m.path=wp;m.dest={lon:wp[wp.length-1].lon,lat:wp[wp.length-1].lat};return '';
}
/* generic move command (UI and console API): ground = snapped to the nearest route point, others = free */
function moveTroopTo(m,lon,lat){
  if(isGroundUnit(m.uid)){var sn=routeSnap(lon,lat,1e9);if(!sn)return TX('Rota ağında hedef bulunamadı.','No route point found.');return groundMoveTo(m,sn);}
  if(isJet(m)||isHeli(m))return airMoveTo(m,lon,lat);
  if(isNavyUnit(m.uid)){var sw=seaSnap(lon,lat,1e9);if(!sw)return TX('Deniz rotası bulunamadı.','No sea route found.');return seaMoveTo(m,sw);}
  m.path=null;m.dest={lon:+lon,lat:+lat};return '';
}
/* the target of a click while a ground troop is in move mode: {sn} (a route point) or {err}.
   The click must hit a route line, OR be on open sea: then the target is the coastal province closest to that point (xpSeaTarget). */
function groundClickTarget(m,cx,cy){
  var p=pickLL(cx,cy);if(!p)return{err:TX('Hedef gezegenin üzerinde olmalı.','The target must be on the planet.')};
  var q=pickLL(cx+ROUTE_PICK_PX,cy)||pickLL(cx-ROUTE_PICK_PX,cy),tol=q?kmBetween(p,q):150;
  var sn=routeSnap(p.lon,p.lat,Math.max(8,tol));
  if(sn){
    /* a click near a province centre targets the centre itself (capture only starts exactly on the centre) */
    var cr=findRegion(sn.lon,sn.lat),E=RT.edges[sn.e],cands=[E.a,E.b];if(cr>=0&&cands.indexOf(cr)<0)cands.push(cr);
    var bestC=-1,bdC=Math.max(tol*1.5,12);
    cands.forEach(function(r){var d=Math.min(kmBetween(p,regAnchor(r)),kmBetween(sn,regAnchor(r)));if(d<=bdC){bdC=d;bestC=r;}});
    if(bestC>=0){var a=regAnchor(bestC),cs=routeSnap(a.lon,a.lat,60);if(cs)return{sn:cs};}
    return{sn:sn};}
  if(findRegion(p.lon,p.lat)<0){var ss=xpSeaTarget(p);if(ss)return{sn:ss};}
  return{err:TX('Kara birlikleri yalnızca rota çizgileri üzerinde hareket eder: bir rota çizgisinin üstüne (denizi geçmek için denize ya da karşı kıyıya) tıkla.','Land troops move only along route lines: click on a route line (or on the sea / the far coast to cross the sea).')};
}
function groundMoveClick(m,cx,cy){
  var t=groundClickTarget(m,cx,cy);if(t.err)return t.err;
  return groundMoveTo(m,t.sn);
}
function routeRemain(m){var d=0,p=m;(m.path||[m.dest]).forEach(function(w){d+=kmBetween(p,w);p=w;});return d;}
/* where is this ground troop? (cached, the panel asks every frame) */
function routeLocText(m){
  var now=performance.now();if(m._lt!==undefined&&now-m._ltAt<400)return m._lt;
  var sn=routeSnap(m.lon,m.lat,40),tx='';
  if(sn){var E=RT.edges[sn.e],ra=WORLD.r[E.a].n,rb=WORLD.r[E.b].n;
    if(sn.s<ROUTE_NEAR_KM)tx=TX('Eyalette: ','In province: ')+ra;
    else if(E.L-sn.s<ROUTE_NEAR_KM)tx=TX('Eyalette: ','In province: ')+rb;
    else tx=TX('Yolda: ','On the road: ')+ra+' – '+rb+' ('+fmtN(Math.min(sn.s,E.L-sn.s))+TX(' km eyalete',' km from province')+')';}
  m._lt=tx;m._ltAt=now;return tx;
}
/* network lines shown while a ground troop is in move mode: only edges near the troop (clicks are valid everywhere on the network) */
function routeNetworkPath(m,Wd,Hd,zmin){
  routeBuild();
  if(RT_VIEW.id!==m.id){RT_VIEW.id=m.id;RT_VIEW.list=[];
    RT.edges.forEach(function(E,i){if(kmBetween(E.pts[1],m)<=ROUTE_SHOW_KM)RT_VIEW.list.push(i);});}
  var DR=.017453293,d='';
  RT_VIEW.list.forEach(function(i){var E=RT.edges[i],pen=false;
    for(var sg=0;sg<2;sg++){var P=E.pts[sg],Q=E.pts[sg+1],st=Math.max(1,Math.min(24,Math.ceil(Math.max(Math.abs(llDelta(P.lon,Q.lon)),Math.abs(Q.lat-P.lat))/1.5)));
      for(var j=(sg?1:0);j<=st;j++){var pt=llLerp(P,Q,j/st),lo=pt.lon*DR,la=pt.lat*DR,cl=Math.cos(la);
        uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
        if(uv3.z>zmin){uv3.project(camera);d+=(pen?'L':'M')+((uv3.x*.5+.5)*Wd).toFixed(0)+' '+((-uv3.y*.5+.5)*Hd).toFixed(0);pen=true;}else pen=false;}}});
  return d;
}
