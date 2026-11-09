/* ---------- TRANSPORT SHIPS (automatic sea crossing for ground troops) ----------
   There are no transport aircraft. Transport ships are FREE: not produced, bought or researched, not on the production list (the UNITS row 'transport_ship'
   carries `free:1` and only holds the stats). The system provides them; the player never loads, unloads or steers them.
   Trigger: a ground troop gets a target it cannot reach by land (another landmass), or the click is on open sea (-> nearest coastal province, see groundClickTarget).
     1. xpPlan picks the (own/allied PORT province, landing coastal province) pair with the shortest TOTAL time: land leg to the port + sea leg + land leg to the target.
        No usable port -> the order is refused with a warning text.
     2. The troop walks to the port province's capital (m.xp = plan). On arrival xpBoard loads it instantly onto a ship (the troop leaves the map, it lives in ship.cargo).
        Troops that board at the same port, for the same landing, at the same game time share ONE ship (xkey + xt). No capacity limit.
     3. The ship (a normal navy troop with m.xship=1) sails along the sea route network (04c) to the landing province's sea node.
     4. On arrival xpUnload puts every cargo troop at the landing province's capital instantly (any coastal province, enemy or not, no port needed); each continues over land
        to its target. The ship then disappears.
   Combat (xpTick): an enemy armed ship that can engage the transport (canEngage) puts it in combat: it takes damage every tick and cannot unload while in combat
   (it keeps sailing; on arrival it waits until the combat is over). Destroyed ship = cargo lost.
   Warning: only the LANDING counts for the military passage warning (13-screens.js), never the sea movement (xpLandingOwner).
   Constants here; ship stats = UNITS row 'transport_ship' (08-production.js). */
var XP={uid:'transport_ship',lv:1,ports:20,landK:10,cacheMs:2000};
var XP_TREE={},XP_COMP=null,XP_CACHE=null;
function xpName(r){return WORLD.r[r].n;}
function xpToast(txt){
  var e=document.getElementById('xpToast');if(!e){e=document.createElement('div');e.id='xpToast';document.body.appendChild(e);}
  e.textContent=txt;e.className='on';clearTimeout(xpToast._t);xpToast._t=setTimeout(function(){e.className='';},5000);
}
/* land components of the route network: two route points are connected by land iff they share a component */
function xpComps(){
  if(XP_COMP)return XP_COMP;routeBuild();var c={},n=0;
  Object.keys(RT.adj).forEach(function(k){if(c[k]!==undefined)return;var st=[+k];c[k]=n;
    while(st.length){var u=st.pop();RT.adj[u].forEach(function(x){if(c[x.to]===undefined){c[x.to]=n;st.push(x.to);}});}n++;});
  return XP_COMP=c;
}
function xpCompOfSnap(sn){return xpComps()[RT.edges[sn.e].a];}
/* single-source shortest sea distances from a sea node (cached per port node): {dist, prev} */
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
/* waypoints (without the start node) from sea node `from` to sea node `to` */
function xpSeaPath(tree,from,to){var out=[],n=to;while(n!==from&&n>=0){out.push({lon:SEA.nodes[n].lon,lat:SEA.nodes[n].lat});n=tree.prev[n];}return out.reverse();}
function xpLen(from,wp){var d=0,p=from;wp.forEach(function(w){d+=kmBetween(p,w);p=w;});return d;}
function xpWp(from,wp){return wp.filter(function(w,i){return kmBetween(i?wp[i-1]:from,w)>.005;});}
/* own or allied provinces that have a Port / Shipyard and a sea node */
function xpPortProvinces(){
  seaBuild();var out=[];
  friendly().forEach(function(ci){(OWNED[ci]||[]).forEach(function(r){if(COASTAL[r]&&SEA.port[r]!==undefined&&bldOf(r,'port'))out.push(r);});});
  return out;
}
/* "dragging to a sea point": the coastal province closest to that point (distance to the province's outline) -> its capital as a route point, or null */
function xpSeaTarget(p){
  var cand=[],DR=.017453293,cl=Math.max(.2,Math.cos(p.lat*DR)),X=p.lon,Y=p.lat;
  WORLD.r.forEach(function(rg,r){if(!COASTAL[r])return;var b=rg.b,bx0=b[0]/100,by0=b[1]/100,bx1=b[2]/100,by1=b[3]/100,
    cx=Math.min(Math.max(X,bx0),bx1),cy=Math.min(Math.max(Y,by0),by1),dx=llDelta(X,cx)*cl,dy=cy-Y;cand.push([dx*dx+dy*dy,r]);});
  cand.sort(function(a,b){return a[0]-b[0];});
  var best=-1,bd=1e18;
  cand.slice(0,10).forEach(function(c){var rg=WORLD.r[c[1]],d=1e18;
    rg.p.forEach(function(poly){var g=poly[0];for(var i=0;i<g.length;i+=2){var k=kmBetween(p,{lon:g[i]/100,lat:g[i+1]/100});if(k<d)d=k;}});
    if(d<bd){bd=d;best=c[1];}});
  if(best<0)return null;
  var a=regAnchor(best);return routeSnap(a.lon,a.lat,80);
}
/* the best (port, landing) plan for troop m (standing at route point `from`) to reach route point T. {err} or {port,landing,toPort,sea,final,tot} */
function xpPlan(m,from,T){
  seaBuild();routeBuild();var comps=xpComps(),cu=xpCompOfSnap(from),sp=sOf(m).sp,ssp=unitStats(XP.uid,XP.lv).sp,ct=xpCompOfSnap(T);
  /* landing candidates: the target's own province when it is coastal, else the coastal provinces nearest the target on the same landmass */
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
  /* port candidates: own / allied port provinces reachable by land from the troop */
  var Ps=xpPortProvinces().filter(function(r){var a=regAnchor(r),sn=routeSnap(a.lon,a.lat,60);return sn&&xpCompOfSnap(sn)===cu;});
  if(!Ps.length)return{err:TX('Kullanılabilir liman yok: kara yoluyla ulaşılabilen kendi veya müttefik bir Liman / Tersane eyaleti gerekir. Önce kıyıdaki bir eyalette Liman inşa et.','No usable port: to cross the sea you need your own or an allied Port / Shipyard province reachable by land. Build a Port in a coastal province first.')};
  var lc=regAnchor(Ls[0].r);
  Ps=Ps.map(function(r){var a=regAnchor(r);return[kmBetween(m,a)/sp+kmBetween(a,lc)/ssp,r];}).sort(function(a,b){return a[0]-b[0];}).slice(0,XP.ports).map(function(x){return x[1];});
  var best=null;
  Ps.forEach(function(pr){
    var a=regAnchor(pr),sn=routeSnap(a.lon,a.lat,60),wp=routePlan(from,sn);if(!wp)return;wp=xpWp(m,wp);
    var tl=xpLen(m,wp)/sp,tree=xpSeaTree(SEA.port[pr]);
    Ls.forEach(function(L){var d=tree.dist[SEA.port[L.r]];if(!isFinite(d))return;
      var km=Math.max(d,kmBetween(a,regAnchor(L.r))),tot=tl+km/ssp+L.len/sp; /* the 3-degree sea grid can give a zero-length sea leg: never faster than the straight line */
      if(!best||tot<best.tot)best={tot:tot,port:pr,landing:L.r,toPort:wp,tree:tree,d:d,km:km};});
  });
  if(!best)return{err:TX('Bu hedefe giden bir deniz yolu yok.','There is no sea route to that destination.')};
  return{port:best.port,landing:best.landing,toPort:best.toPort,sea:xpSeaPath(best.tree,SEA.port[best.port],SEA.port[best.landing]),final:{lon:T.lon,lat:T.lat},tot:best.tot,hold:Math.max(0,(best.km-best.d)/ssp)};
}
/* the same click is planned twice (warning preview, then the order): keep the last SUCCESSFUL plan briefly; an order consumes it (xpOrder), errors are never cached */
function xpCachedPlan(m,from,T,use){
  var key=m.id+'|'+m.lon.toFixed(3)+'|'+m.lat.toFixed(3)+'|'+T.lon.toFixed(3)+'|'+T.lat.toFixed(3),now=performance.now();
  if(XP_CACHE&&XP_CACHE.key===key&&now-XP_CACHE.at<XP.cacheMs){var c=XP_CACHE.plan;if(use)XP_CACHE=null;return c;}
  var pl=xpPlan(m,from,T);XP_CACHE=pl.err||use?null:{key:key,at:now,plan:pl};return pl;
}
/* owner of the landing province if clicking (cx,cy) would send this troop across the sea, else -1 (used by the military passage warning) */
function xpLandingOwner(m,cx,cy){
  if(!m||!isGroundUnit(m.uid))return -1;
  var t=groundClickTarget(m,cx,cy);if(t.err)return -1;
  var from=routeSnap(m.lon,m.lat,40);if(!from||routePlan(from,t.sn))return -1;
  var pl=xpCachedPlan(m,from,t.sn);return pl.err?-1:OWNER[pl.landing];
}
/* give the order: walk to the port capital (or board at once when already there). returns '' or an error text */
function xpOrder(m,from,T){
  var pl=xpCachedPlan(m,from,T,true);if(pl.err)return pl.err;
  m.xp={port:pl.port,landing:pl.landing,sea:pl.sea,final:pl.final,hold:pl.hold};
  if(!pl.toPort.length||kmBetween(m,regAnchor(pl.port))<=CAP_CENTER_KM){m.dest=null;m.path=null;xpBoard(m);return '';}
  m.path=pl.toPort.map(function(w){return{lon:w.lon,lat:w.lat};});var e=m.path[m.path.length-1];m.dest={lon:e.lon,lat:e.lat};return '';
}
function xpNote(m,txt){if(selU===m.id){troopMsg=txt;troopPanel(true);}else xpToast(txt);}
/* the troop is at the port capital: load it (instantly) onto the ship of this port / landing / game time, creating the ship when needed. returns true when boarded */
function xpBoard(m){
  var xp=m.xp;m.xp=null;if(!xp)return false;
  var r=xp.port,ow=OWNER[r];
  if(sideOf(m.own).indexOf(ow)<0||DEAD[ow]||!bldOf(r,'port')){xpNote(m,TX('Liman artık kullanılamıyor: nakliye iptal edildi.','The port is no longer usable: transport cancelled.'));return false;}
  var key=r+'>'+xp.landing,ship=UNITS_ON.find(function(x){return x.xship&&x.xkey===key&&x.xt===tH&&x.own===m.own;});
  if(!ship){
    var nd=SEA.nodes[SEA.port[r]],id=makeTroop(XP.uid,m.own,nd.lon,nd.lat,{lv:XP.lv});ship=troopOf(id);if(!ship)return false;
    ship.xship=1;ship.cargo=[];ship.xkey=key;ship.xt=tH;ship.xland=xp.landing;ship.shown=true;ship.xhold=xp.hold||0; /* xhold: extra hours off the coast after the last waypoint (see xpPlan) */
    ship.path=xp.sea.map(function(w){return{lon:w.lon,lat:w.lat};});
    if(ship.path.length){var e=ship.path[ship.path.length-1];ship.dest={lon:e.lon,lat:e.lat};}else{ship.path=null;ship.xarrived=true;}
  }
  ship.cargo.push({uid:m.uid,lv:m.lv,own:m.own,hp:m.hp,max:m.max,cp:m.cp||1,final:xp.final});
  var wasSel=selU===m.id;removeTroop(m.id);bLabel(ship);fogDirty=true;troopSig='';
  if(wasSel)selectUnit(ship.id);
  return true;
}
/* the ship has reached the landing province and is not in combat: everyone steps ashore at the province capital and walks on to its target */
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
/* the ship was sunk by the combat model: the cargo is lost */
function xpSunk(s){xpToast(TX('Nakliye gemisi batırıldı: gemideki '+(s.cargo||[]).length+' birlik kaybedildi.','Transport ship sunk: '+(s.cargo||[]).length+' troop(s) on board lost.'));}
/* every tick: unloading (not while in combat) */
function xpTick(dh){
  UNITS_ON.slice().forEach(function(s){
    if(!s.xship||UNITS_ON.indexOf(s)<0)return;
    if(!s.dest&&!s.xarrived&&!s.xman)s.xman=1;             /* order cancelled with Stop: hold at sea */
    s.xcombat=!!s._hit;                                    /* attacked: damage is dealt by the general combat model (04f-combat.js) */
    if(s.xarrived&&s.xhold>0)s.xhold-=dh;                  /* still approaching the landing coast */
    if(s.xarrived&&!(s.xhold>0)&&!s.xcombat)xpUnload(s);
  });
}
function xpCargoText(s){return (s.cargo||[]).map(function(c){return unitOf(c.uid).n+TX(' Sv.',' Lv.')+c.lv+(c.cp>1?' ×'+c.cp:'');}).join(', ');}
/* map label / tooltip of a transport ship: anchor + cargo count */
function xpLabel(m){var u=unitOf(m.uid),n=(m.cargo||[]).length;
  m.el.textContent='⚓ '+u.n.slice(0,3)+' ×'+n;
  m.el.title=u.n+TX(' · yük: ',' · cargo: ')+(n?xpCargoText(m):TX('boş','empty'))+TX(' · can ',' · HP ')+fmtN(m.hp)+' / '+fmtN(m.max);}

/* hint shown when a land troop enters move mode and the player has no usable Port / Shipyard (sea crossings need one) */
function xpPortHint(){
  try{if(xpPortProvinces().length)return '';}catch(e){return '';}
  return TX(' ⚠ Limanın yok: kara birlikleri denizi geçemez. Önce kıyıdaki bir eyalette Liman / Tersane inşa et.',' ⚠ You have no Port or Shipyard: land troops cannot cross the sea. Build one in a coastal province first.');
}
/* manual control of a loaded transport ship (player order):
   click a coastal province -> sail to its coast and land the cargo there; click a sea route line -> sail there and hold (xman) until given a new order */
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
