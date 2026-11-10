var XP={uid:'transport_ship',lv:1,ports:20,landK:10,cacheMs:2000};
var XP_TREE={},XP_COMP=null,XP_CACHE=null;
function xpName(r){return r<0?TX('Açık deniz','open sea'):WORLD.r[r].n;}
function xpToast(txt){
  var e=document.getElementById('xpToast');if(!e){e=document.createElement('div');e.id='xpToast';document.body.appendChild(e);}
  e.textContent=txt;e.className='on';clearTimeout(xpToast._t);xpToast._t=setTimeout(function(){e.className='';},5000);
}
function xpComps(){
  if(XP_COMP)return XP_COMP;routeBuild();var c={},n=0;
  Object.keys(RT.adj).forEach(function(k){if(c[k]!==undefined)return;var st=[+k];c[k]=n;
    while(st.length){var u=st.pop();RT.adj[u].forEach(function(x){if(c[x.to]===undefined){c[x.to]=n;st.push(x.to);}});}n++;});
  return XP_COMP=c;
}
function xpCompOfSnap(sn){return xpComps()[RT.edges[sn.e].a];}
function xpSeaTree(n){
  if(XP_TREE[n])return XP_TREE[n];
  seaBuild();var N=SEA.nodes.length,dist=new Float64Array(N),prev=new Int32Array(N),done=new Uint8Array(N),heap=[],i;
  for(i=0;i<N;i++){dist[i]=Infinity;prev[i]=-1;}
  function push(d,v){heap.push([d,v]);var i=heap.length-1;while(i>0){var p=(i-1)>>1;if(heap[p][0]<=heap[i][0])break;var t=heap[p];heap[p]=heap[i];heap[i]=t;i=p;}}
  function pop(){var top=heap[0],last=heap.pop();if(heap.length){heap[0]=last;var i=0,n=heap.length;for(;;){var l=2*i+1,r=l+1,m=i;if(l<n&&heap[l][0]<heap[m][0])m=l;if(r<n&&heap[r][0]<heap[m][0])m=r;if(m===i)break;var t=heap[m];heap[m]=heap[i];heap[i]=t;i=m;}}return top;}
  dist[n]=0;push(0,n);
  while(heap.length){var it=pop(),u=it[1];if(done[u])continue;done[u]=1;
    SEA.adj[u].forEach(function(x){var nd=it[0]+SEA.edges[x.e].L;if(nd<dist[x.to]){dist[x.to]=nd;prev[x.to]=u;push(nd,x.to);}});}
  return XP_TREE[n]={dist:dist,prev:prev};
}
function xpSeaPath(tree,from,to){var out=[],n=to;while(n!==from&&n>=0){out.push({lon:SEA.nodes[n].lon,lat:SEA.nodes[n].lat});n=tree.prev[n];}return out.reverse();}
function xpLen(from,wp){var d=0,p=from;wp.forEach(function(w){d+=kmBetween(p,w);p=w;});return d;}
function xpWp(from,wp){return wp.filter(function(w,i){return kmBetween(i?wp[i-1]:from,w)>.005;});}
function xpPortProvinces(){
  seaBuild();var out=[];
  friendly().forEach(function(ci){(OWNED[ci]||[]).forEach(function(r){if(COASTAL[r]&&SEA.port[r]!==undefined&&bldOf(r,'port'))out.push(r);});});
  return out;
}
function xpSeaTarget(p){
  var cand=[],DR=.017453293,cl=Math.max(.2,Math.cos(p.lat*DR)),X=p.lon,Y=p.lat;
  routeBuild();
  WORLD.r.forEach(function(rg,r){if(!COASTAL[r]||!RT.adj[r])return;var b=rg.b,bx0=b[0]/100,by0=b[1]/100,bx1=b[2]/100,by1=b[3]/100,
    cx=Math.min(Math.max(X,bx0),bx1),cy=Math.min(Math.max(Y,by0),by1),dx=llDelta(X,cx)*cl,dy=cy-Y;cand.push([dx*dx+dy*dy,r]);});
  cand.sort(function(a,b){return a[0]-b[0];});
  var best=-1,bd=1e18;
  var scored=[];
  cand.slice(0,10).forEach(function(c){var rg=WORLD.r[c[1]],d=1e18;
    rg.p.forEach(function(poly){var g=poly[0];for(var i=0;i<g.length;i+=2){var k=kmBetween(p,{lon:g[i]/100,lat:g[i+1]/100});if(k<d)d=k;}});
    scored.push([d,c[1]]);});
  scored.sort(function(x,y){return x[0]-y[0];});
  for(var j=0;j<scored.length;j++){var a=regAnchor(scored[j][1]),sn=routeSnap(a.lon,a.lat,80);if(sn)return sn;}
  return null;
}
function xpPlan(m,from,T){
  seaBuild();routeBuild();var comps=xpComps(),cu=xpCompOfSnap(from),sp=sOf(m).sp,ssp=unitStats(XP.uid,XP.lv).sp,ct=xpCompOfSnap(T);
  var tr=findRegion(T.lon,T.lat),Ls=[];
  function landing(r){if(!COASTAL[r]||SEA.port[r]===undefined)return null;var a=regAnchor(r),sn=routeSnap(a.lon,a.lat,60);
    if(!sn||xpCompOfSnap(sn)!==ct)return null;var wp=routePlan(sn,T);if(!wp)return null;return{r:r,len:xpLen(a,xpWp(a,wp))};}
  if(tr>=0){var l0=landing(tr);if(l0)Ls=[l0];}
  if(!Ls.length){
    var near=[];WORLD.r.forEach(function(rg,r){if(!COASTAL[r]||SEA.port[r]===undefined)return;var b=rg.b,c={lon:(b[0]+b[2])/200,lat:(b[1]+b[3])/200};near.push([kmBetween(c,T),r]);});
    near.sort(function(a,b){return a[0]-b[0];});
    for(var i=0;i<near.length&&i<60&&Ls.length<XP.landK;i++){var l=landing(near[i][1]);if(l)Ls.push(l);}
  }
  if(!Ls.length)return{err:TX('Bu hedefin yakınında çıkarma yapılabilecek bir kıyı eyaleti yok.','There is no coastal province near that target where troops can land.')};
  var Ps=xpPortProvinces().filter(function(r){var a=regAnchor(r),sn=routeSnap(a.lon,a.lat,60);return sn&&xpCompOfSnap(sn)===cu;});
  if(!Ps.length)return{err:TX('Kullanılabilir liman yok: kara yoluyla ulaşılabilen kendi veya müttefik bir Liman / Tersane eyaleti gerekir. Önce kıyıdaki bir eyalette Liman inşa et.','No usable port: to cross the sea you need your own or an allied Port / Shipyard province reachable by land. Build a Port in a coastal province first.')};
  var lc=regAnchor(Ls[0].r);
  Ps=Ps.map(function(r){var a=regAnchor(r);return[kmBetween(m,a)/sp+kmBetween(a,lc)/ssp,r];}).sort(function(a,b){return a[0]-b[0];}).slice(0,XP.ports).map(function(x){return x[1];});
  var best=null;
  Ps.forEach(function(pr){
    var a=regAnchor(pr),sn=routeSnap(a.lon,a.lat,60),wp=routePlan(from,sn);if(!wp)return;wp=xpWp(m,wp);
    var tl=xpLen(m,wp)/sp,tree=xpSeaTree(SEA.port[pr]);
    Ls.forEach(function(L){var d=tree.dist[SEA.port[L.r]];if(!isFinite(d))return;
      var km=Math.max(d,kmBetween(a,regAnchor(L.r))),tot=tl+km/ssp+L.len/sp;
      if(!best||tot<best.tot)best={tot:tot,port:pr,landing:L.r,toPort:wp,tree:tree,d:d,km:km};});
  });
  if(!best)return{err:TX('Bu hedefe giden bir deniz yolu yok.','There is no sea route to that destination.')};
  return{port:best.port,landing:best.landing,toPort:best.toPort,sea:xpSeaPath(best.tree,SEA.port[best.port],SEA.port[best.landing]),final:{lon:T.lon,lat:T.lat},tot:best.tot,hold:Math.max(0,(best.km-best.d)/ssp)};
}
function xpCachedPlan(m,from,T,use){
  var key=m.id+'|'+m.lon.toFixed(3)+'|'+m.lat.toFixed(3)+'|'+T.lon.toFixed(3)+'|'+T.lat.toFixed(3),now=performance.now();
  if(XP_CACHE&&XP_CACHE.key===key&&now-XP_CACHE.at<XP.cacheMs){var c=XP_CACHE.plan;if(use)XP_CACHE=null;return c;}
  var pl=xpPlan(m,from,T);XP_CACHE=pl.err||use?null:{key:key,at:now,plan:pl};return pl;
}
function xpLandingOwner(m,cx,cy){
  if(!m||!isGroundUnit(m.uid))return -1;
  var t=groundClickTarget(m,cx,cy);if(t.err||t.sea)return -1;
  var from=routeSnap(m.lon,m.lat,40);if(!from||routePlan(from,t.sn))return -1;
  var pl=xpCachedPlan(m,from,t.sn);return pl.err?-1:OWNER[pl.landing];
}
function xpSeaOrder(m,sn){
  seaBuild();routeBuild();m.xp=null;
  var from=routeSnap(m.lon,m.lat,40);
  if(!from)return TX('Bu birlik rota ağı üzerinde değil, hareket edemez.','This troop is not on the route network and cannot move.');
  var cu=xpCompOfSnap(from),sp=sOf(m).sp,ssp=unitStats(XP.uid,XP.lv).sp,best=null;
  function plen(a,pts){var d=0,p=a;pts.forEach(function(w){d+=kmBetween(p,w);p=w;});return d;}
  xpPortProvinces().forEach(function(r){
    var a=regAnchor(r),ps=routeSnap(a.lon,a.lat,60);if(!ps||xpCompOfSnap(ps)!==cu)return;
    var wp=routePlan(from,ps,m);if(!wp)return;
    var nd=SEA.nodes[SEA.port[r]],f=seaSnap(nd.lon,nd.lat,1e9);if(!f)return;
    var sw=seaPlan(f,sn);if(!sw)return;
    var tot=plen(m,wp)/sp+plen(nd,sw)/ssp;
    if(!best||tot<best.tot)best={tot:tot,r:r,wp:wp,sw:sw};});
  if(!best)return xpPortProvinces().length?TX('Bu deniz noktasına giden bir deniz yolu yok.','There is no sea route to that point.'):TX('Kullanılabilir liman yok: kara yoluyla ulaşılabilen kendi veya müttefik bir Liman / Tersane eyaleti gerekir. Önce kıyıdaki bir eyalette Liman inşa et.','No usable port: to go to sea you need your own or an allied Port / Shipyard province reachable by land. Build a Port in a coastal province first.');
  m.xp={port:best.r,landing:-1,sea:best.sw,final:null,hold:0,seaKey:sn.lon.toFixed(2)+','+sn.lat.toFixed(2)};
  var a=regAnchor(best.r);
  if(!best.wp.length||kmBetween(m,a)<=CAP_CENTER_KM){m.dest=null;m.path=null;xpBoard(m);return '';}
  m.path=best.wp.map(function(w){return{lon:w.lon,lat:w.lat};});var e=m.path[m.path.length-1];m.dest={lon:e.lon,lat:e.lat};return '';
}
function xpOrder(m,from,T){
  var pl=xpCachedPlan(m,from,T,true);if(pl.err)return pl.err;
  m.xp={port:pl.port,landing:pl.landing,sea:pl.sea,final:pl.final,hold:pl.hold};
  if(!pl.toPort.length||kmBetween(m,regAnchor(pl.port))<=CAP_CENTER_KM){m.dest=null;m.path=null;xpBoard(m);return '';}
  m.path=pl.toPort.map(function(w){return{lon:w.lon,lat:w.lat};});var e=m.path[m.path.length-1];m.dest={lon:e.lon,lat:e.lat};return '';
}
function xpNote(m,txt){if(selU===m.id){troopMsg=txt;troopPanel(true);}else xpToast(txt);}
function xpBoard(m){
  var xp=m.xp;m.xp=null;if(!xp)return false;
  var r=xp.port,ow=OWNER[r];
  if(sideOf(m.own).indexOf(ow)<0||DEAD[ow]||!bldOf(r,'port')){xpNote(m,TX('Liman artık kullanılamıyor: nakliye iptal edildi.','The port is no longer usable: transport cancelled.'));return false;}
  var atSea=xp.landing<0,key=atSea?r+'>sea'+xp.seaKey:r+'>'+xp.landing,ship=UNITS_ON.find(function(x){return x.xship&&x.xkey===key&&x.xt===tH&&x.own===m.own;});
  if(!ship){
    var nd=SEA.nodes[SEA.port[r]],id=makeTroop(XP.uid,m.own,nd.lon,nd.lat,{lv:XP.lv});ship=troopOf(id);if(!ship)return false;
    ship.xship=1;ship.cargo=[];ship.xkey=key;ship.xt=tH;ship.xland=xp.landing;ship.shown=true;ship.xhold=xp.hold||0;
    ship.path=xp.sea.map(function(w){return{lon:w.lon,lat:w.lat};});
    if(ship.path.length){var e=ship.path[ship.path.length-1];ship.dest={lon:e.lon,lat:e.lat};}else{ship.path=null;if(!atSea)ship.xarrived=true;}
    if(atSea){ship.xland=-1;ship.xman=1;ship.xhold=0;}
  }
  ship.cargo.push({uid:m.uid,lv:m.lv,own:m.own,hp:m.hp,max:m.max,cp:m.cp||1,final:xp.final});
  var wasSel=selU===m.id;removeTroop(m.id);bLabel(ship);fogDirty=true;troopSig='';
  if(wasSel)selectUnit(ship.id);
  return true;
}
function xpUnload(ship){
  var a=regAnchor(ship.xland),cg=ship.cargo||[];
  cg.forEach(function(c){
    var id=makeTroop(c.uid,c.own,a.lon,a.lat,{lv:c.lv}),t=troopOf(id);if(!t)return;
    t.hp=c.hp;t.max=c.max;t.cp=c.cp;bLabel(t);
    var sn=routeSnap(c.final.lon,c.final.lat,60);if(sn)groundMoveTo(t,sn,true);
    if(!t.dest)mergeArrive(t);
  });
  removeTroop(ship.id);fogDirty=true;troopSig='';
}
function xpSunk(s){xpToast(TX('Nakliye gemisi batırıldı: gemideki '+(s.cargo||[]).length+' birlik kaybedildi.','Transport ship sunk: '+(s.cargo||[]).length+' troop(s) on board lost.'));}
function xpTick(dh){
  UNITS_ON.slice().forEach(function(s){
    if(!s.xship||UNITS_ON.indexOf(s)<0)return;
    if(!s.dest&&!s.xarrived&&!s.xman)s.xman=1;
    s.xcombat=!!s._hit;
    if(s.xarrived&&s.xhold>0)s.xhold-=dh;
    if(s.xarrived&&!(s.xhold>0)&&!s.xcombat)xpUnload(s);
  });
}
function xpCargoText(s){return (s.cargo||[]).map(function(c){return unitOf(c.uid).n+TX(' Sv.',' Lv.')+c.lv+(c.cp>1?' ×'+c.cp:'');}).join(', ');}
function xpLabel(m){var u=unitOf(m.uid),n=(m.cargo||[]).length;
  m.el.textContent='⚓ '+u.n.slice(0,3)+' ×'+n;
  m.el.title=u.n+TX(' · yük: ',' · cargo: ')+(n?xpCargoText(m):TX('boş','empty'))+TX(' · can ',' · HP ')+fmtN(m.hp)+' / '+fmtN(m.max);}

function xpPortHint(){
  try{if(xpPortProvinces().length)return '';}catch(e){return '';}
  return TX(' ⚠ Limanın yok: kara birlikleri denizi geçemez. Önce kıyıdaki bir eyalette Liman / Tersane inşa et.',' ⚠ You have no Port or Shipyard: land troops cannot cross the sea. Build one in a coastal province first.');
}
function xpShipClick(m,cx,cy){
  if(m.xcombat)return TX('Nakliye gemisi çatışmada.','The transport ship is in combat.');
  var p=pickLL(cx,cy);if(!p)return TX('Hedef gezegenin üzerinde olmalı.','The target must be on the planet.');
  seaBuild();var r=findRegion(p.lon,p.lat);
  if(r>=0){
    if(!COASTAL[r]||SEA.port[r]===undefined)return TX('Çıkarma için kıyıdaki bir eyalete tıkla.','Click a coastal province to land the cargo.');
    var nd=SEA.nodes[SEA.port[r]],sn=seaSnap(nd.lon,nd.lat,1e9);if(!sn)return TX('Deniz rotası bulunamadı.','No sea route found.');
    var e=seaMoveTo(m,sn);if(e)return e;
    var a=regAnchor(r),fs=routeSnap(a.lon,a.lat,60),fin=fs?{lon:fs.lon,lat:fs.lat}:{lon:a.lon,lat:a.lat};
    (m.cargo||[]).forEach(function(cg){cg.final=fin;});
    m.xland=r;m.xkey='manual'+m.id;m.xman=0;m.xhold=0;m.xarrived=!m.dest;
  }else{
    var e2=seaMoveClick(m,cx,cy);if(e2)return e2;
    m.xman=1;m.xarrived=false;m.xhold=0;
  }
  bLabel(m);troopSig='';return '';
}
