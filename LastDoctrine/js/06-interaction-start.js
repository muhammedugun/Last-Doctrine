/* ---------- interaction ---------- */
var pts=new Map(),lx=0,ly=0,vx=0,vy=0,pinch=0,dragging=false,touched=false,down=null;
function touch(){if(!touched){touched=true;hintEl.classList.add('off');}}
function zoom(f){camera.position.z=Math.min(ZMAX,Math.max(ZMIN,camera.position.z*f));}
/* zoom toward the point under the cursor: after the zoom the same surface point is rotated back under the cursor */
function llUnder(cx,cy){
  if(!earthMesh)return null;
  var r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);var hit=ray.intersectObject(earthMesh,false)[0];if(!hit)return null;
  tmp.copy(hit.point);spin.worldToLocal(tmp);tmp.normalize();
  return{lon:Math.atan2(-tmp.z,tmp.x),lat:Math.asin(tmp.y)};
}
function sceneUpd(){pivot.updateMatrixWorld(true);camera.updateMatrixWorld(true);}
function zoomAt(f,cx,cy){
  if(!(f<1)){zoom(f);return;}   /* only zooming IN follows the cursor; zooming out is the plain zoom */
  sceneUpd();var p1=llUnder(cx,cy);zoom(f);if(!p1)return;
  for(var i=0;i<4;i++){
    sceneUpd();var p2=llUnder(cx,cy);if(!p2)return;
    var dl=p2.lon-p1.lon;if(dl>Math.PI)dl-=2*Math.PI;else if(dl<-Math.PI)dl+=2*Math.PI;
    spin.rotation.y+=dl;
    pivot.rotation.x=Math.max(-1.3,Math.min(1.3,pivot.rotation.x+(p1.lat-p2.lat)));
  }
}

var ray=new THREE.Raycaster(),ndc=new THREE.Vector2(),tmp=new THREE.Vector3();
function pickAt(cx,cy){
  if(!earthMesh)return -1;
  var r=canvas.getBoundingClientRect();ndc.set((cx-r.left)/r.width*2-1,-((cy-r.top)/r.height)*2+1);
  ray.setFromCamera(ndc,camera);
  var hit=ray.intersectObject(earthMesh,false)[0];if(!hit)return -1;
  tmp.copy(hit.point);spin.worldToLocal(tmp);tmp.normalize();
  return findRegion(Math.atan2(-tmp.z,tmp.x)*57.29578,Math.asin(tmp.y)*57.29578);
}

var cType=document.getElementById('cType'),cVp=document.getElementById('cVp'),cSlot=document.getElementById('cSlot'),cSize=document.getElementById('cSize'),cMainN=document.getElementById('cMainN'),cCap=document.getElementById('cCap'),meVp=document.getElementById('meVp');
var card=document.getElementById('card'),cName=document.getElementById('cName'),cCont=document.getElementById('cCont'),
    cPop=document.getElementById('cPop'),cGdp=document.getElementById('cGdp'),cCountry=document.getElementById('cCountry');
var hoverIdx=-1,selIdx=-1,selLine=null;
function fmtPop(v){return v>0?Math.round(v).toLocaleString(LOCALE()):TX('bilinmiyor','unknown');}
function fmtGdp(m){if(!(m>0))return TX('bilinmiyor','unknown');var b=m/1000;
  return b>=1000?(b/1000).toLocaleString(LOCALE(),{maximumFractionDigits:1})+TX(' trilyon $',' trillion $'):Math.round(b).toLocaleString(LOCALE())+TX(' milyar $',' billion $');}
function redrawHi(){
  hiX.globalCompositeOperation='source-over';hiX.fillStyle='#000';hiX.fillRect(0,0,HW,HH);
  hiX.globalCompositeOperation='lighter';
  if(phase==='play'&&me>=0)OWNED[me].forEach(function(r){if(PROV[r].main)fillCountry(r,'#0000ff');});
  if(hoverIdx>=0&&!same(hoverIdx,selIdx))fillAny(hoverIdx,'#00ff00');
  if(selIdx>=0)fillAny(selIdx,'#ff0000');
  hiX.globalCompositeOperation='source-over';hiTex.needsUpdate=true;
}
var lastProv=-1;
function chooseRegion(i){
  selIdx=i;
  if(selLine){spin.remove(selLine);selLine.userData.geo.dispose();selLine=null;}
  if(i<0){card.hidden=true;provEl.hidden=true;lastProv=-1;}
  else{
    var ch=[];
    WORLD.b.forEach(function(q,k){var p=WORLD.bp[k];if(p[0]===i||p[1]===i)ch.push(q);});
    WORLD.k.forEach(function(q,k){var p=WORLD.kp[k];if(p[0]===i||p[1]===i)ch.push(q);});
    var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(chainPositions(ch,1.0055),3));
    selLine=thickLines(geo,[.55,.88,1],.95,.6,2);spin.add(selLine);
    card.hidden=true;
    if(i!==lastProv){lastProv=i;provOpen=OWNER[i]!==me;}
    renderProv(true);renderBuild(true);renderTrade(true);
  }
  redrawHi();
}
function hover(i){if(i===hoverIdx)return;hoverIdx=i;canvas.classList.toggle('pick',i>=0);redrawHi();}
/* ---------- game start: the player picks a country ---------- */
var phase='select',me=-1,pend=-1,meLine=null,fly=null,ANCH=[];
var REG_OF=COUNTRIES.map(function(){return[];});WORLD.r.forEach(function(rg,i){REG_OF[rg.c].push(i);});
/* province system: main / side provinces. All provinces start without buildings. */
/* CAPTURE TIME (balancing): two constants, game hours. CAP_MAIN = home/main province, CAP_SIDE = side province. At x1 speed 1 game hour = 2 real seconds (48 s / 24 s). Independent of troop count.
   Main 24, side 12. Only main provinces get a name label on the map; a side province's name shows in the card when clicked. */
var VP_MAIN=5,VP_SIDE=1,SLOT_MAIN=5,SLOT_SIDE=2,CAP_MAIN=24,CAP_SIDE=12,SIZE_NAME=['Küçük','Orta','Büyük'],SIZE_EN=['Small','Medium','Large'];
var PROV=WORLD.r.map(function(rg){var m=!!rg.m;return{main:m,vp:m?VP_MAIN:VP_SIDE,slots:m?SLOT_MAIN:SLOT_SIDE,cap:m?CAP_MAIN:CAP_SIDE,buildings:[],cons:[],pen:null,capT:null};});
/* ownership: every province belongs to one country; VP of a country = sum of the VP of the provinces it owns */
var OWNER=WORLD.r.map(function(rg){return rg.c;}),OWNED=REG_OF.map(function(a){return a.slice();}),DEAD=[],DAYX=null,DAYW=0,COLS=null,DAYTEX=null,overEl=document.getElementById('over');
function countryVp(ci){var t=0;OWNED[ci].forEach(function(r){t+=PROV[r].vp;});return t;}
function recolor(r){
  if(!DAYX)return;
  var k=COLS[OWNER[r]],css='rgb('+k[0]+','+k[1]+','+k[2]+')',W=DAYW,H=W/2;
  DAYX.fillStyle=css;DAYX.strokeStyle=css;
  WORLD.r[r].p.forEach(function(poly){DAYX.beginPath();
    poly.forEach(function(g){for(var i=0;i<g.length;i+=2){var px=(g[i]/100+180)/360*W,py=(90-g[i+1]/100)/180*H;if(i===0)DAYX.moveTo(px,py);else DAYX.lineTo(px,py);}DAYX.closePath();});
    DAYX.fill('evenodd');DAYX.stroke();});
  DAYTEX.needsUpdate=true;
}
/* outline of everything a country owns (borders between its own provinces are left out) */
function ownLines(ci){
  var ch=[];function own(i){return i>=0&&OWNER[i]===ci;}
  [[WORLD.b,WORLD.bp],[WORLD.k,WORLD.kp]].forEach(function(d){d[0].forEach(function(q,k){var p=d[1][k];if(own(p[0])!==own(p[1]))ch.push(q);});});
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(chainPositions(ch,1.0048),3));
  return thickLines(geo,[1,.82,.35],.95,.7,2);
}
function gameOver(){tOn=false;overEl.hidden=false;}
function refreshOwn(){
  if(me<0)return;fogDirty=true;updateLimits();
  meVp.textContent=countryVp(me);
  if(meLine){spin.remove(meLine);meLine.userData.geo.dispose();meLine=null;}
  if(!OWNED[me].length)gameOver();else{meLine=ownLines(me);spin.add(meLine);}
  if(selIdx>=0)chooseRegion(selIdx);else redrawHi();
}
/* province r changes hands: its VP goes with it, it joins the new owner, a country with no provinces left is gone */
function transferProvince(r,to){
  if(phase!=='play'||r<0||DEAD[to])return false;
  var from=OWNER[r];if(from===to)return false;
  /* completed buildings stay exactly as they are (same type, same level, no damage) and pass to the new owner, who runs them under their own
     economy, research and doctrine. Only unfinished work is lost: construction/upgrades in progress and unit queues (no refund).
     The province gets a temporary efficiency penalty (ECON.conquestPenalty: 50%, -10 points per whole game day; applies to tax, building output, manpower and unit production).
     Buildings are limited only by the province's slots (main 5 / side 2), never per country; a conquered main province also counts
     as a main province of the new owner (mainCount -> trade-deal and research-slot thresholds, see updateLimits). */
  PROV[r].cons=[];PROV[r].buildings.forEach(function(o){o.q=[];o.p=0;});PROV[r].pen={el:0}; /* fresh 50% penalty; a previous penalty is replaced */
  OWNER[r]=to;OWNED[from]=OWNED[from].filter(function(x){return x!==r;});OWNED[to].push(r);
  PROV[r].capT=null;
  if(!OWNED[from].length){DEAD[from]=1;delete WAR[from];delete ALLY[from];
    UNITS_ON.filter(function(m){return m.own===from;}).forEach(function(m){removeTroop(m.id);});}
  recolor(r);bldSig=null;resShown='';refreshOwn();return true;
}
function resetWorld(){
  WORLD.r.forEach(function(rg,i){if(OWNER[i]!==rg.c){OWNER[i]=rg.c;recolor(i);}});
  OWNED=REG_OF.map(function(a){return a.slice();});DEAD=[];
  PROV.forEach(function(p){p.buildings=[];p.cons=[];p.pen=null;p.capT=null;});ECO.money=0;ECO.mat=0;ECO.rp=0;ECO.man=0;resShown='';bldSig=null;TRADE={};WAR={};REL={};PERM={};trdSig=null;unitsClear();ALLY={};
}
document.getElementById('overBtn').addEventListener('click',function(){document.getElementById('meChange').click();});
/* test hook until conquest exists in the UI: GP.transfer('Liège','Türkiye') */
window.GP={relation:function(cn,v){var c=COUNTRIES.findIndex(function(x){return x.n===cn;});if(c<0||c===me)return false;relSetTotal(c,+v||0);tradeChanged();return true;},war:function(cn,on){var c=COUNTRIES.findIndex(function(x){return x.n===cn;});return setWar(c,on!==false);},peace:function(cn){return this.war(cn,false);},trade:function(cn){var c=COUNTRIES.findIndex(function(x){return x.n===cn;});return signTrade(c);},transfer:function(rn,cn){var r=WORLD.r.findIndex(function(g){return g.n===rn;}),c=COUNTRIES.findIndex(function(x){return x.n===cn;});return r>=0&&c>=0?transferProvince(r,c):false;}};
/* test hooks (troops): GP.spawn('tank','Rusya',37.6,55.7,{lv:2}) -> id; GP.damage(id,500); GP.removeUnit(id); GP.units()
   others: GP.ally('Almanya') / GP.ally('Almanya',false); GP.spawn('tank','Rusya',37.6,55.7) -> id; GP.moveUnit(id,lon,lat); GP.removeUnit(id); GP.units() */
Object.assign(window.GP,{
  ally:function(cn,on){var c=cIdx(cn);if(phase!=='play'||c<0||c===me||DEAD[c])return false;if(on===false){delete ALLY[c];}else{if(WAR[c])return false;ALLY[c]=1;}fogDirty=true;return true;},
  spawn:function(uid,cn,lon,lat,opt){var c=cn==null?me:cIdx(cn);if(phase!=='play'||!unitOf(uid)||c<0||DEAD[c])return -1;return makeTroop(uid,c,lon,lat,opt);},
  moveUnit:function(id,lon,lat){var m=UNITS_ON.find(function(x){return x.id===id;});if(!m)return false;m.lon=+lon;m.lat=+lat;fogDirty=true;return true;},
  mission:function(id,on){var m=UNITS_ON.find(function(x){return x.id===id;});if(!m)return false;m.mission=on!==false;fogDirty=true;return true;},
  dest:function(id,lon,lat){var m=UNITS_ON.find(function(x){return x.id===id;});if(!m)return false;if(lon==null){m.dest=null;m.path=null;return true;}return !moveTroopTo(m,lon,lat);},
  canAttack:function(a,t){var A=UNITS_ON.find(function(x){return x.id===a;}),T=UNITS_ON.find(function(x){return x.id===t;});if(!A||!T)return null;var u=sOf(A),d=kmBetween(A,T);return{distKm:Math.round(d*10)/10,inRange:d<=u.ar,area:u.fm==='a',detected:detectedBy(A.own,T),canAttack:canEngage(A,T)};},
  fighters:function(ids,t){var T=UNITS_ON.find(function(x){return x.id===t;});if(!T)return [];return fighters(UNITS_ON.filter(function(x){return ids.indexOf(x.id)>=0;}),T).map(function(x){return x.id;});},
  select:function(id){selectUnit(id||0);return selU;},
  damage:function(id,amt){return damageTroop(id,amt);},
  selected:function(){return selU;},
  removeUnit:function(id){return removeTroop(id);},
  units:function(){return UNITS_ON.map(function(m){return{id:m.id,unit:m.uid,country:COUNTRIES[m.own].n,lon:m.lon,lat:m.lat,visible:!!m.shown,mission:!!m.mission,sight:givesSight(m),lv:m.lv,hp:Math.round(m.hp),max:Math.round(m.max)};});}
});
function playable(ci){var c=COUNTRIES[ci];return REG_OF[ci].length>0&&c.p>0&&c.g>0&&c.c!=='Antarktika'&&c.c!=='Açık deniz';}
function same(a,b){return a===b||(phase==='select'&&a>=0&&b>=0&&WORLD.r[a].c===WORLD.r[b].c);}
function fillAny(i,col){if(phase==='select')REG_OF[WORLD.r[i].c].forEach(function(r){fillCountry(r,col);});else fillCountry(i,col);}
function wrap(d){d=d%(2*Math.PI);if(d>Math.PI)d-=2*Math.PI;if(d<-Math.PI)d+=2*Math.PI;return d;}
function ctyLines(ci,R,rgb,floor){
  var ch=[];WORLD.k.forEach(function(q,k){var p=WORLD.kp[k];
    if((p[0]>=0&&WORLD.r[p[0]].c===ci)||(p[1]>=0&&WORLD.r[p[1]].c===ci))ch.push(q);});
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(chainPositions(ch,R),3));
  return thickLines(geo,rgb,.95,floor,2);
}
function flyTo(ci){var a=ANCH[ci];if(!a)return;var s=Math.sqrt(a.area)/6371;
  fly={y:-Math.PI/2-a.lon*.017453293,x:Math.max(-1.3,Math.min(1.3,a.lat*.017453293)),z:Math.max(1.75,Math.min(3.2,1.75+1.9*s))};}
var startEl=document.getElementById('start'),qEl=document.getElementById('q'),listEl=document.getElementById('list'),
    goBtn=document.getElementById('go'),cNote=document.getElementById('cNote'),
    meEl=document.getElementById('me'),meName=document.getElementById('meName');
function pickCountry(ri){
  var ci=ri>=0?WORLD.r[ri].c:-1;pend=ci;selIdx=ri;
  if(selLine){spin.remove(selLine);selLine.userData.geo.dispose();selLine=null;}
  if(ci<0){card.hidden=true;redrawHi();return;}
  var c=COUNTRIES[ci],ok=playable(ci);
  selLine=ctyLines(ci,1.0055,[.55,.88,1],.6);spin.add(selLine);
  card.classList.add('sel');cName.textContent=c.n;cCont.textContent=contName(c.c);cPop.textContent=fmtPop(c.p);cGdp.textContent=fmtGdp(c.g);
  var nm=0;REG_OF[ci].forEach(function(r){if(PROV[r].main)nm++;});cSize.textContent=(LANG==='tr'?SIZE_NAME:SIZE_EN)[WORLD.c[ci].z||0];cMainN.textContent=nm+' / '+(REG_OF[ci].length-nm);
  document.getElementById('cDocT').textContent=TX('Doktrin','Doctrine');document.getElementById('cDoc').textContent=doctrineName(doctrineOf(ci));
  goBtn.hidden=!ok;cNote.textContent=ok?'':TX('Bu bölge oyunda seçilemez.','This region cannot be selected in the game.');
  card.hidden=false;redrawHi();
}
function choose(i){
  if(typeof selectUnit==='function')selectUnit(0);
  if(phase==='select'){pickCountry(i);if(i>=0)flyTo(WORLD.r[i].c);}else chooseRegion(i);
}
function renderList(){
  var q=qEl.value.trim().toLocaleLowerCase(LANG),r=PLAY.filter(function(i){return !q||COUNTRIES[i].n.toLocaleLowerCase(LANG).indexOf(q)>=0;}).slice(0,8);
  listEl.innerHTML='';
  r.forEach(function(i){var li=document.createElement('li');li.textContent=COUNTRIES[i].n;
    li.addEventListener('click',function(){pickFromList(i);});listEl.appendChild(li);});
  if(!r.length){var n=document.createElement('li');n.className='none';n.textContent=TX('Sonuç yok','No results');listEl.appendChild(n);}
  listEl.hidden=false;
}
function pickFromList(ci){qEl.value=COUNTRIES[ci].n;listEl.hidden=true;pickCountry(REG_OF[ci][0]);flyTo(ci);touch();}
var PLAY=COUNTRIES.map(function(_,i){return i;}).filter(playable).sort(function(a,b){return COUNTRIES[a].n.localeCompare(COUNTRIES[b].n,'tr');});
qEl.addEventListener('input',renderList);qEl.addEventListener('focus',renderList);
qEl.addEventListener('keydown',function(e){if(e.key==='Enter'){var f=listEl.querySelector('li:not(.none)');if(f)f.click();}});
document.addEventListener('pointerdown',function(e){if(!startEl.contains(e.target))listEl.hidden=true;});
goBtn.addEventListener('click',function(){
  if(pend<0||!playable(pend))return;
  me=pend;phase='play';fogReset();var ss0=startStock(me);ECO.money=ss0.money;ECO.mat=ss0.mat;ECO.rp=ss0.rp;ECO.man=ss0.man;resShown='';drawRes();chooseRegion(-1);
  card.classList.remove('sel');goBtn.hidden=true;cNote.textContent='';startEl.hidden=true;listEl.hidden=true;
  meLine=ownLines(me);spin.add(meLine);
  meName.textContent=COUNTRIES[me].n;meVp.textContent=countryVp(me);meEl.hidden=false;timeStart();
});
document.getElementById('meChange').addEventListener('click',function(){
  chooseRegion(-1);phase='select';fogOff();resetWorld();overEl.hidden=true;
  if(meLine){spin.remove(meLine);meLine.userData.geo.dispose();meLine=null;}
  me=-1;meEl.hidden=true;timeStop();qEl.value='';startEl.hidden=false;pickCountry(-1);
});
