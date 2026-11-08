/* ---------- SEA ROUTE NETWORK (naval movement) ----------
   Ships move ONLY along sea route lines. Nodes = sea points of a SEA_STEP-degree grid (only where findRegion() < 0); an edge joins two
   neighbouring sea nodes when the straight line between them stays at sea. Every coastal province gets a "sea node" (SEA.port[r]): the nearest
   sea node to the province, reachable with or without a shipyard. Ships are not tied to a port: they may stop on any point of any line.
   A position on the network is {e: edge index, s: km from the edge's A end}; the target may be any such point (same as land troops).
   Built lazily on first use. Land troops keep using 04b-routes.js (they never use these lines). */
var SEA=null,SEA_STEP=3,SEA_LAT=78,SEA_PICK_PX=16,SEA_SHOW_KM=3500,SEA_VIEW={id:0,list:[]};
function isNavyUnit(uid){var u=unitOf(uid);return !!u&&u.k==='navy';}
/* fast land test: regions bucketed by bbox into 2-degree cells (findRegion scans every region and is far too slow for tens of thousands of samples) */
var SEA_B=null;
function seaLandAt(lon,lat){
  if(!SEA_B){SEA_B={};WORLD.r.forEach(function(rg,i){var b=rg.b;
    for(var x=Math.floor(b[0]/200);x<=Math.floor(b[2]/200);x++)for(var y=Math.floor(b[1]/200);y<=Math.floor(b[3]/200);y++)(SEA_B[x+'_'+y]||(SEA_B[x+'_'+y]=[])).push(i);});}
  var X=lon*100,Y=lat*100,L=SEA_B[Math.floor(lon/2)+'_'+Math.floor(lat/2)];if(!L)return false;
  for(var k=0;k<L.length;k++){var rg=WORLD.r[L[k]],b=rg.b;if(X<b[0]||X>b[2]||Y<b[1]||Y>b[3])continue;
    for(var p=0;p<rg.p.length;p++){var poly=rg.p[p];
      if(inRing(poly[0],X,Y)){var hole=false;for(var h=1;h<poly.length;h++)if(inRing(poly[h],X,Y)){hole=true;break;}if(!hole)return true;}}}
  return false;
}
/* narrow straits / canals the grid cannot resolve: chains of [lon,lat] points; each chain is linked to the nearest grid nodes at both ends */
var SEA_STRAITS=[
  [[-8,36],[-5.6,35.95],[-3,36.3]],
  [[15.5,36.2],[13,36.8],[11.6,37.4],[9.5,38.3],[7,38],[4.5,38.5]],                         /* Strait of Sicily */                                        /* Gibraltar */
  [[31,43],[29.2,41.3],[28.9,41.0],[27.5,40.7],[26.4,40.25],[25.5,39.8]],   /* Black Sea - Bosphorus - Marmara - Dardanelles - Aegean */
  [[32.5,32.8],[32.35,31.4],[32.4,30.4],[32.55,29.9],[33.3,28.3],[34.5,27]],/* Suez Canal: Mediterranean - Red Sea */
  [[41.5,14.5],[43.3,12.7],[45,12.2]],                                     /* Bab-el-Mandeb */
  [[51,27],[54,26.6],[56.4,26.4],[58.6,24.6]],                             /* Strait of Hormuz */
  [[7,57.8],[10.2,57.9],[11.3,57],[12,56],[12.7,55.6],[13.3,54.8],[16,55]],/* Skagerrak - Kattegat - Oresund - Baltic */
  [[-6,49],[-2,50],[1.4,50.8],[2.4,51.3],[2.8,52.5]],                      /* English Channel - Dover */
  [[94,6],[98,5.3],[100.4,3.3],[103.4,1.3],[104.6,1.1],[106.5,3]],         /* Malacca - Singapore */
  [[-80,10.6],[-79.9,9.35],[-79.55,8.95],[-79.5,8.1]],                     /* Panama Canal */
  [[-172,64],[-169,66],[-168,68.5]]                                        /* Bering */
];
function seaBuild(){
  if(SEA)return SEA;
  var nx=Math.round(360/SEA_STEP),ny=Math.floor(2*SEA_LAT/SEA_STEP)+1,id=[],nodes=[],i,j;
  for(i=0;i<nx;i++){id.push([]);for(j=0;j<ny;j++){var lo=-180+(i+.5)*SEA_STEP,la=-SEA_LAT+j*SEA_STEP;
    if(!seaLandAt(lo,la)){id[i][j]=nodes.length;nodes.push({lon:lo,lat:la});}else id[i][j]=-1;}}
  var edges=[],adj=nodes.map(function(){return[];}),grid={};
  function addEdge(a,b){var A=nodes[a],B=nodes[b],md=llLerp(A,B,.5);
    if(seaLandAt(md.lon,md.lat))return;
    var q1=llLerp(A,B,.25),q3=llLerp(A,B,.75);if(seaLandAt(q1.lon,q1.lat)||seaLandAt(q3.lon,q3.lat))return;
    var k=edges.length;edges.push({a:a,b:b,L:kmBetween(A,B)});adj[a].push({to:b,e:k});adj[b].push({to:a,e:k});
    var c=routeCell(md.lon,md.lat),key=c[0]*1000+c[1];(grid[key]||(grid[key]=[])).push(k);}
  for(i=0;i<nx;i++)for(j=0;j<ny;j++){var a=id[i][j];if(a<0)continue;
    [[1,0],[0,1],[1,1],[1,-1]].forEach(function(d){var ii=(i+d[0])%nx,jj=j+d[1];if(jj<0||jj>=ny)return;var b=id[ii][jj];if(b>=0)addEdge(a,b);});}
  function link(a,b){var A=nodes[a],B=nodes[b],md=llLerp(A,B,.5),k=edges.length;edges.push({a:a,b:b,L:kmBetween(A,B)});adj[a].push({to:b,e:k});adj[b].push({to:a,e:k});
    var c=routeCell(md.lon,md.lat),key=c[0]*1000+c[1];(grid[key]||(grid[key]=[])).push(k);}
  function nearestNode(pt,skip){var bd=1e18,bn=-1;for(var n=0;n<nodes.length;n++){if(skip&&skip.indexOf(n)>=0)continue;var d=kmBetween(pt,nodes[n]);if(d<bd){bd=d;bn=n;}}return bd<600?bn:-1;}
  SEA_STRAITS.forEach(function(ch){var ids=ch.map(function(pt){nodes.push({lon:pt[0],lat:pt[1]});adj.push([]);return nodes.length-1;});
    for(var q=0;q+1<ids.length;q++)link(ids[q],ids[q+1]);
    [[0,ids[0]],[ch.length-1,ids[ids.length-1]]].forEach(function(e){var nn=nearestNode({lon:ch[e[0]][0],lat:ch[e[0]][1]},ids);if(nn>=0)link(e[1],nn);});});
  /* connected components: ports prefer a node of a big component, so ships never start on an isolated pond */
  var comp=new Array(nodes.length),csz=[],cn=0;
  for(var n0=0;n0<nodes.length;n0++){if(comp[n0]!==undefined)continue;var st=[n0],cnt=0;comp[n0]=cn;
    while(st.length){var u=st.pop();cnt++;adj[u].forEach(function(x){if(comp[x.to]===undefined){comp[x.to]=cn;st.push(x.to);}});}csz.push(cnt);cn++;}
  var big=csz.indexOf(Math.max.apply(null,csz));
  /* coastal province -> nearest sea node (any node, even one with a short link); provinces with no node simply have no sea access */
  var port={};
  WORLD.r.forEach(function(_,r){if(typeof COASTAL!=='undefined'&&!COASTAL[r])return;
    var a=regAnchor(r),bd=1e18,bn=-1;
    for(var n=0;n<nodes.length;n++){if(!adj[n].length||csz[comp[n]]<30)continue;var dl=llDelta(a.lon,nodes[n].lon);if(Math.abs(dl)>12||Math.abs(nodes[n].lat-a.lat)>12)continue;
      var d=dl*dl*Math.cos(a.lat*.017453293)*Math.cos(a.lat*.017453293)+(nodes[n].lat-a.lat)*(nodes[n].lat-a.lat);if(d<bd){bd=d;bn=n;}}
    if(bn>=0)port[r]=bn;});
  SEA={nodes:nodes,edges:edges,adj:adj,grid:grid,port:port,comp:comp,csz:csz,big:big};return SEA;
}
function seaEdgePt(e,s){var E=SEA.edges[e];s=Math.max(0,Math.min(E.L,s));return llLerp(SEA.nodes[E.a],SEA.nodes[E.b],E.L>0?s/E.L:0);}
/* where a ship produced in province r appears: its sea node (falls back to the province anchor when it has none) */
function seaPortPoint(r){seaBuild();var n=SEA.port[r];return n===undefined?null:{lon:SEA.nodes[n].lon,lat:SEA.nodes[n].lat};}
/* nearest point of the sea network within maxKm: {e,s,lon,lat,d} or null */
function seaSnap(lon,lat,maxKm){
  seaBuild();var cl=Math.max(.15,Math.cos(lat*.017453293)),best=null,bd=1e18;
  SEA.edges.forEach(function(E,ei){
    var P=SEA.nodes[E.a],Q=SEA.nodes[E.b];
    var lim=maxKm/111+SEA_STEP*1.5;if(Math.abs(P.lat-lat)>lim||Math.abs(llDelta(lon,P.lon))*cl>lim)return; /* far edges are skipped (also avoids the +-180 wrap giving false hits) */
    var ax=llDelta(lon,P.lon)*cl,ay=P.lat-lat,bx=llDelta(lon,Q.lon)*cl,by=Q.lat-lat,vx=bx-ax,vy=by-ay,vv=vx*vx+vy*vy,
        u=vv>1e-12?Math.max(0,Math.min(1,-(ax*vx+ay*vy)/vv)):0,px=ax+vx*u,py=ay+vy*u,dd=px*px+py*py;
    if(dd<bd){bd=dd;best={e:ei,s:u*E.L};}});
  if(!best)return null;
  var pt=seaEdgePt(best.e,best.s),d=kmBetween({lon:lon,lat:lat},pt);if(d>maxKm)return null;
  best.lon=pt.lon;best.lat=pt.lat;best.d=d;return best;
}
function seaSub(e,s1,s2){var p=seaEdgePt(e,s2);return[{lon:p.lon,lat:p.lat}];}
/* shortest sea path between two network points -> waypoint list (without the start point) or null */
function seaPlan(A,B){
  seaBuild();var R=SEA,EA=R.edges[A.e],EB=R.edges[B.e];
  if(A.e===B.e)return seaSub(A.e,A.s,B.s);
  var dist={},prev={},done={},heap=[];
  function push(n,d){heap.push([d,n]);var i=heap.length-1;while(i>0){var p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;var t=heap[p];heap[p]=heap[i];heap[i]=t;i=p;}}
  function pop(){var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;var i=0,n=heap.length;for(;;){var l=2*i+1,r=l+1,m=i;if(l<n&&heap[l][0]<heap[m][0])m=l;if(r<n&&heap[r][0]<heap[m][0])m=r;if(m===i)break;var t=heap[m];heap[m]=heap[i];heap[i]=t;i=m;}}return top;}
  function seed(n,d){if(dist[n]===undefined||d<dist[n]){dist[n]=d;prev[n]=null;push(n,d);}}
  seed(EA.a,A.s);seed(EA.b,EA.L-A.s);
  var goalA=B.s,goalB=EB.L-B.s,bestTot=1e18,bestEnd=-1;
  while(heap.length){var it=pop(),n=it[1],d=it[0];if(done[n])continue;done[n]=1;if(d>=bestTot)break;
    if(n===EB.a&&d+goalA<bestTot){bestTot=d+goalA;bestEnd=n;}
    if(n===EB.b&&d+goalB<bestTot){bestTot=d+goalB;bestEnd=n;}
    R.adj[n].forEach(function(x){var nd=d+R.edges[x.e].L;if(dist[x.to]===undefined||nd<dist[x.to]){dist[x.to]=nd;prev[x.to]={from:n,e:x.e};push(x.to,nd);}});}
  if(bestEnd<0)return null;
  var chain=[],n=bestEnd;while(prev[n]){chain.push(prev[n]);n=prev[n].from;}chain.reverse();
  var out=seaSub(A.e,A.s,n===EA.a?0:EA.L);
  chain.forEach(function(st){var E=R.edges[st.e];out=out.concat(seaSub(st.e,0,st.from===E.a?E.L:0));});
  return out.concat(seaSub(B.e,0,B.s));
}
function seaMoveTo(m,snap){
  var from=seaSnap(m.lon,m.lat,2500);
  if(!from)return TX('Bu gemi deniz rota ağına ulaşamıyor.','This ship cannot reach the sea route network.');
  var wp=seaPlan(from,snap);
  if(!wp)return TX('Bu noktaya giden bir deniz rotası yok.','There is no sea route to that point.');
  if(from.d>.5)wp.unshift({lon:from.lon,lat:from.lat}); /* ship slightly off the line (e.g. produced in port): first join the network */
  wp=wp.filter(function(w,i){return kmBetween(i?wp[i-1]:m,w)>.005;});
  if(!wp.length){m.dest=null;m.path=null;return '';}
  m.path=wp;m.dest={lon:wp[wp.length-1].lon,lat:wp[wp.length-1].lat};return '';
}
function seaMoveClick(m,cx,cy){
  var p=pickLL(cx,cy);if(!p)return TX('Hedef gezegenin üzerinde olmalı.','The target must be on the planet.');
  var q=pickLL(cx+SEA_PICK_PX,cy)||pickLL(cx-SEA_PICK_PX,cy),tol=q?kmBetween(p,q):150;
  var sn=seaSnap(p.lon,p.lat,Math.max(15,tol));
  if(!sn)return TX('Gemiler yalnızca deniz rota çizgileri üzerinde hareket eder: bir rota çizgisinin üstüne tıkla.','Ships move only along sea route lines: click on a route line.');
  return seaMoveTo(m,sn);
}
/* sea lines shown while a ship is in move mode: edges near the ship */
function seaNetworkPath(m,Wd,Hd,zmin){
  seaBuild();
  if(SEA_VIEW.id!==m.id){SEA_VIEW.id=m.id;SEA_VIEW.list=[];
    SEA.edges.forEach(function(E,i){var A=SEA.nodes[E.a];if(Math.abs(A.lat-m.lat)<=SEA_SHOW_KM/111&&kmBetween(A,m)<=SEA_SHOW_KM)SEA_VIEW.list.push(i);});}
  var DR=.017453293,d='';
  SEA_VIEW.list.forEach(function(i){var E=SEA.edges[i],P=SEA.nodes[E.a],Q=SEA.nodes[E.b],pen=false;
    for(var j=0;j<=2;j++){var pt=llLerp(P,Q,j/2),lo=pt.lon*DR,la=pt.lat*DR,cl=Math.cos(la);
      uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
      if(uv3.z>zmin){uv3.project(camera);d+=(pen?'L':'M')+((uv3.x*.5+.5)*Wd).toFixed(0)+' '+((-uv3.y*.5+.5)*Hd).toFixed(0);pen=true;}else pen=false;}});
  return d;
}
