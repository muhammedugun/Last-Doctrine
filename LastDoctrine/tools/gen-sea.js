#!/usr/bin/env node
/* Offline generator of the sea route network -> ../js/data/sea.js
   Usage: node tools/gen-sea.js        (takes a few minutes; the game only loads the result)
   Network = 3-degree open-sea lattice (every edge verified land-free with ~6 km sampling) + hand-placed strait chains
           + one "coastal port node" per coastal province, linked by verified straight sea segments to the network and to neighbouring port nodes
   so coastal lanes follow the real coasts and enclosed seas (Adriatic, Baltic, Gulf, Red Sea ...) are reachable. */
const fs=require('fs'),path=require('path');
const {WORLD,landAt,km,dl,lerp,clear,DR,root}=require('./_lib.js');
const STEP=3,LAT=78,nx=360/STEP,ny=Math.floor(2*LAT/STEP)+1;
const nodes=[],edges=[],eset=new Set();
function addEdge(a,b,force){if(a===b)return false;var k=a<b?a+'_'+b:b+'_'+a;if(eset.has(k))return false;if(!force&&!clear(nodes[a],nodes[b]))return false;eset.add(k);edges.push([a,b]);return true;}
/* 1. open-sea lattice */
const id=[];
for(var i=0;i<nx;i++){id.push([]);for(var j=0;j<ny;j++){var lo=-180+(i+.5)*STEP,la=-LAT+j*STEP;if(!landAt(lo,la)){id[i][j]=nodes.length;nodes.push({lon:lo,lat:la,t:0});}else id[i][j]=-1;}}
for(var i=0;i<nx;i++)for(var j=0;j<ny;j++){var a=id[i][j];if(a<0)continue;[[1,0],[0,1],[1,1],[1,-1]].forEach(d=>{var ii=(i+d[0])%nx,jj=j+d[1];if(jj<0||jj>=ny)return;var b=id[ii][jj];if(b>=0)addEdge(a,b);});}
console.log('lattice',nodes.length,'nodes',edges.length,'edges');
/* 2. straits / canals / enclosed seas: chains of [lon,lat]; consecutive points are always linked (these are deliberate water passages), the chain ends join the nearest lattice nodes */
const CHAINS=JSON.parse(fs.readFileSync(__dirname+'/sea-chains.json','utf8'));
const grid={};function gkey(lon,lat){return Math.floor((lon+180)/2)*1000+Math.floor((lat+90)/2);}
function gadd(n){var k=gkey(nodes[n].lon,nodes[n].lat);(grid[k]||(grid[k]=[])).push(n);}
nodes.forEach((_,n)=>gadd(n));
function near(pt,maxKm,pred){var out=[],r=Math.ceil(maxKm/111/2*1.6)+1,cx=Math.floor((pt.lon+180)/2),cy=Math.floor((pt.lat+90)/2);
  for(var x=cx-r;x<=cx+r;x++)for(var y=cy-r;y<=cy+r;y++){var xx=((x%180)+180)%180,L=grid[xx*1000+y];if(!L)continue;L.forEach(n=>{if(pred&&!pred(n))return;var d=km(pt,nodes[n]);if(d<=maxKm)out.push([d,n]);});}
  out.sort((a,b)=>a[0]-b[0]);return out;}

/* water-path refinement: chain points that sit on land in the map data are moved to the nearest water, and a chain segment that crosses land is rerouted around it
   (A* on a 0.1-degree water grid, then simplified). Segments that cannot be rerouted (real canals / straits narrower than the map resolution) stay as they are. */
function nearestWater(p,maxD){if(!landAt(p[0],p[1]))return p;for(var r=.1;r<=maxD;r+=.1)for(var a=0;a<360;a+=15){var q=[p[0]+r*Math.cos(a*DR)/Math.max(.3,Math.cos(p[1]*DR)),p[1]+r*Math.sin(a*DR)];if(!landAt(q[0],q[1]))return q;}return p;}
function waterPath(A,B){
  var G=.1,x0=Math.min(A.lon,B.lon)-1.5,x1=Math.max(A.lon,B.lon)+1.5,y0=Math.min(A.lat,B.lat)-1.5,y1=Math.max(A.lat,B.lat)+1.5,W=Math.ceil((x1-x0)/G),H=Math.ceil((y1-y0)/G),cache={};
  function wet(i,j){var k=i*10000+j;if(cache[k]===undefined)cache[k]=!landAt(x0+(i+.5)*G,y0+(j+.5)*G);return cache[k];}
  var si=Math.floor((A.lon-x0)/G),sj=Math.floor((A.lat-y0)/G),ti=Math.floor((B.lon-x0)/G),tj=Math.floor((B.lat-y0)/G);
  var open=[[0,si,sj]],g={},prev={},cl=Math.cos((A.lat+B.lat)/2*DR);g[si*10000+sj]=0;
  while(open.length){var bi=0;for(var q=1;q<open.length;q++)if(open[q][0]<open[bi][0])bi=q;var cur=open.splice(bi,1)[0],ci=cur[1],cj=cur[2],ck=ci*10000+cj;
    if(ci===ti&&cj===tj)break;if(cur[0]-Math.hypot((ci-ti)*cl,cj-tj)>g[ck]+1e-9)continue;
    for(var di=-1;di<=1;di++)for(var dj=-1;dj<=1;dj++){if(!di&&!dj)continue;var ni=ci+di,nj=cj+dj;if(ni<0||nj<0||ni>=W||nj>=H||!wet(ni,nj))continue;
      var nk=ni*10000+nj,ng=g[ck]+Math.hypot(di*cl,dj);if(g[nk]===undefined||ng<g[nk]){g[nk]=ng;prev[nk]=ck;open.push([ng+Math.hypot((ni-ti)*cl,nj-tj),ni,nj]);}}}
  var tk=ti*10000+tj;if(g[tk]===undefined)return null;
  var pts=[],k=tk;while(k!==undefined){var i=Math.floor(k/10000),j=k%10000;pts.push({lon:x0+(i+.5)*G,lat:y0+(j+.5)*G});k=prev[k];}pts.reverse();
  /* simplify: keep a waypoint only when the straight line to the next kept one would touch land */
  var out=[A],at=0;while(at<pts.length-1){var far=at+1;for(var f=pts.length-1;f>at;f--){if(clear(out[out.length-1],pts[f])){far=f;break;}}out.push(pts[far]);at=far;}
  out[out.length-1]=B;return out;}
function refineChain(ch){
  var pts=ch.pts.map(p=>nearestWater(p,.6));var res=[pts[0]];
  for(var q=0;q+1<pts.length;q++){var A={lon:pts[q][0],lat:pts[q][1]},B={lon:pts[q+1][0],lat:pts[q+1][1]};
    if(!clear(A,B)){var wp=waterPath(A,B);if(wp&&wp.length>2)for(var w=1;w<wp.length-1;w++)res.push([Math.round(wp[w].lon*100)/100,Math.round(wp[w].lat*100)/100]);}
    res.push(pts[q+1]);}
  return res;}
const chainReport=[];
CHAINS.forEach(ch=>{var n0=ch.pts.length;ch.pts=refineChain(ch);if(ch.pts.length!==n0)console.log('  refined',ch.name,n0,'->',ch.pts.length,'points');});
CHAINS.forEach(ch=>{var ids=ch.pts.map(pt=>{nodes.push({lon:Math.round(pt[0]*100)/100,lat:Math.round(pt[1]*100)/100,t:1});var n=nodes.length-1;gadd(n);return n;});
  for(var q=0;q+1<ids.length;q++){addEdge(ids[q],ids[q+1],true);}
  if(!ch.isolated)[0,ids.length-1].forEach(e=>{var n=ids[e],c=near(nodes[n],ch.reach||700,m=>nodes[m].t<=1&&ids.indexOf(m)<0),ok=0;
    for(var k=0;k<c.length&&ok<2;k++)if(addEdge(n,c[k][1],false))ok++;
    if(!ok&&c.length)addEdge(n,c[0][1],true);
    if(!ok)chainReport.push(ch.name+' end '+e+(c.length?' forced to lattice':' NOT LINKED'));});
  /* also warn if the chain itself crosses land */
  var bad=0;for(var q=0;q+1<ids.length;q++)if(!clear(nodes[ids[q]],nodes[ids[q+1]]))bad++;if(bad)chainReport.push(ch.name+': '+bad+' chain segment(s) cross land in the map data (kept on purpose)');});
console.log('chains done',nodes.length,'nodes',edges.length,'edges');chainReport.forEach(x=>console.log('  !',x));
/* components */
function comps(){var adj=nodes.map(()=>[]);edges.forEach(e=>{adj[e[0]].push(e[1]);adj[e[1]].push(e[0]);});var comp=new Array(nodes.length).fill(-1),csz=[],cn=0;
  for(var s=0;s<nodes.length;s++){if(comp[s]>=0)continue;var st=[s],c=0;comp[s]=cn;while(st.length){var u=st.pop();c++;adj[u].forEach(v=>{if(comp[v]<0){comp[v]=cn;st.push(v);}});}csz.push(c);cn++;}
  var big=csz.indexOf(Math.max.apply(null,csz));return{comp,csz,big,adj};}
let C=comps();console.log('components after lattice+chains:',C.csz.filter(x=>x>=3).sort((a,b)=>b-a).join(','));
const label=C.comp.slice();const BIG=C.big,csz0=C.csz;
/* 3. coastal provinces -> port node */
const COASTAL=WORLD.r.map(()=>false);
[WORLD.bp,WORLD.kp].forEach(a=>a.forEach(p=>{if(p[0]<0&&p[1]>=0)COASTAL[p[1]]=true;else if(p[1]<0&&p[0]>=0)COASTAL[p[0]]=true;}));
function anchor(r){var rg=WORLD.r[r],a=0,x=0,y=0,tot=0;rg.p.forEach(poly=>{var g=poly[0],n=g.length/2,cx=0,cy=0;for(var i=0;i<n;i++){cx+=g[i*2];cy+=g[i*2+1];}x+=cx/100;y+=cy/100;tot+=n;});return{lon:x/tot,lat:y/tot};}
const OFFS=[[1,0],[-1,0],[0,1],[0,-1],[.7,.7],[.7,-.7],[-.7,.7],[-.7,-.7]];
function candidates(r){var rg=WORLD.r[r],an=anchor(r),seen={},out=[];
  rg.p.forEach(poly=>{var g=poly[0],n=g.length/2,stp=Math.max(1,Math.floor(n/500));
    for(var i=0;i<n;i+=stp){var lo=g[i*2]/100,la=g[i*2+1]/100;if(Math.abs(la)>LAT)continue;
      [.2,.5,.9].forEach(D=>{for(var d=0;d<8;d++){var p={lon:lo+OFFS[d][0]*D/Math.max(.2,Math.cos(la*DR)),lat:la+OFFS[d][1]*D};if(p.lon>180)p.lon-=360;if(p.lon<-180)p.lon+=360;
        if(landAt(p.lon,p.lat))continue;
        var k=Math.round(p.lon*3)+'_'+Math.round(p.lat*3);if(seen[k])break;seen[k]=1;out.push({lon:p.lon,lat:p.lat,d:km(p,an)+D*60});break;}});}});
  out.sort((a,b)=>a.d-b.d);return out;}
const port={},spurAt=[];
function tryPlace(r,cand,allowed,reach){
  cand={lon:Math.round(cand.lon*100)/100,lat:Math.round(cand.lat*100)/100};if(landAt(cand.lon,cand.lat))return false;
  var c=near(cand,reach,m=>allowed(m)),links=[];
  for(var k=0;k<c.length&&links.length<3&&k<14;k++){if(clear(cand,nodes[c[k][1]]))links.push(c[k][1]);}
  if(!links.length)return false;
  cand={lon:Math.round(cand.lon*100)/100,lat:Math.round(cand.lat*100)/100};if(landAt(cand.lon,cand.lat))return false;nodes.push({lon:cand.lon,lat:cand.lat,t:2,r:r});var n=nodes.length-1;label[n]=label[links[0]];gadd(n);
  links.forEach(m=>addEdge(n,m,true));port[r]=n;return true;}
const coastList=[];WORLD.r.forEach((rg,r)=>{if(COASTAL[r]&&rg.p.length)coastList.push(r);});
const cands={};coastList.forEach(r=>cands[r]=candidates(r));
let pending=coastList.slice(),prog=true,pass=1;
function runPass(allowed,reach){var left=[],got=0;pending.forEach(r=>{var ok=false,cl=cands[r];for(var k=0;k<cl.length&&k<150&&!ok;k++)ok=tryPlace(r,cl[k],allowed,reach);if(ok)got++;else left.push(r);});pending=left;return got;}
const allowBig=m=>label[m]===BIG;
while(prog){var g=runPass(allowBig,500);console.log('port pass: placed',g,'pending',pending.length);prog=g>0&&pending.length>0;}
/* provinces on enclosed waters that are not part of the world ocean (Caspian ...): accept a decent sea body */
const allowSea=m=>label[m]===BIG||csz0[label[m]]>=8;
prog=true;while(prog){var g2=runPass(allowSea,600);console.log('port pass (inner seas): placed',g2,'pending',pending.length);prog=g2>0&&pending.length>0;}
console.log('no port (treated as not coastal):',pending.length);
/* 4. coastal lanes: every port node also joins its nearest neighbours (ports and lattice) over verified sea, so coastal traffic hugs the coast */
const ports=Object.keys(port).map(r=>port[r]);
ports.forEach(n=>{var c=near(nodes[n],320,m=>m!==n&&label[m]===label[n]),ok=0;for(var k=0;k<c.length&&ok<3&&k<10;k++)if(addEdge(n,c[k][1],false))ok++;});
C=comps();console.log('final components >=3:',C.csz.filter(x=>x>=3).sort((a,b)=>b-a).join(','),'| nodes',nodes.length,'edges',edges.length);
const out={n:[],e:[],p:{},nc:pending.slice()};
nodes.forEach(n=>{out.n.push(Math.round(n.lon*100),Math.round(n.lat*100));});
edges.forEach(e=>{out.e.push(e[0],e[1]);});
for(var r in port)out.p[r]=port[r];
fs.writeFileSync(root+'js/data/sea.js','window.SEA_DATA='+JSON.stringify(out)+';\n');
console.log('wrote js/data/sea.js',Math.round(fs.statSync(root+'js/data/sea.js').size/1024)+' KB');
fs.writeFileSync(path.join(__dirname,'_nopor.json'),JSON.stringify(pending.map(r=>WORLD.r[r].n+' / '+WORLD.c[WORLD.r[r].c].n)));
