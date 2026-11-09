/* ---------- fog of war ----------
   Three states: undiscovered (pitch black), discovered but not currently visible (faded/grey), visible (full colour).
   Vision sources: owned provinces plus an FOG_KM buffer, and points added with FOG.sight(id,lon,lat,km) (unit sight range 'vr').
   Discovered area is remembered for the whole game. The fog is redrawn whenever the sources change (conquest/loss). */
var FW=2048,FH=1024,FOG_KM=150,fogOn=false,fogDirty=false,SIGHT={},seenData=null,REGA={};
function mkC(){var c=document.createElement('canvas');c.width=FW;c.height=FH;return c;}
var visC=mkC(),expC=mkC(),fogC=mkC(),visX=visC.getContext('2d',{willReadFrequently:true}),expX=expC.getContext('2d',{willReadFrequently:true}),fogX=fogC.getContext('2d'),fogTex=new THREE.CanvasTexture(fogC);
function fclr(x){x.globalCompositeOperation='source-over';x.fillStyle='#000';x.fillRect(0,0,FW,FH);}
fclr(visX);fclr(expX);fclr(fogX);
function seeReg(x,i,col,bw){x.fillStyle=col;x.strokeStyle=col;x.lineJoin='round';x.lineWidth=bw;
  WORLD.r[i].p.forEach(function(poly){x.beginPath();poly.forEach(function(g){
    for(var k=0;k<g.length;k+=2){var px=(g[k]/100+180)/360*FW,py=(90-g[k+1]/100)/180*FH;if(k===0)x.moveTo(px,py);else x.lineTo(px,py);}x.closePath();});
    x.fill('evenodd');if(bw>0)x.stroke();});}
function seePt(x,s,col){x.fillStyle=col;var la=s.lat*Math.PI/180,ry=s.km/111/180*FH,rx=Math.min(s.km/(111*Math.max(.05,Math.cos(la)))/360*FW,FW/2),px=(s.lon+180)/360*FW,py=(90-s.lat)/180*FH;
  [-FW,0,FW].forEach(function(o){x.beginPath();x.ellipse(px+o,py,rx,ry,0,0,6.2832);x.fill();});}
function seenAt(lon,lat){if(!fogOn||!seenData)return true;var px=Math.min(FW-1,Math.max(0,Math.floor((lon+180)/360*FW))),py=Math.min(FH-1,Math.max(0,Math.floor((90-lat)/180*FH)));return seenData[(py*FW+px)*4+1]>0;}
function seenReg(i){if(!fogOn||isAlly(OWNER[i]))return true;var a=REGA[i]||(REGA[i]=anchorInside(i,anchorOf(WORLD.r[i].p,WORLD.r[i].b)));return seenAt(a.lon,a.lat);}
/* province ownership, borders and city/province names are not affected by fog: labels are always visible */
function fogLabels(){[LABELS,PLABELS].forEach(function(arr){arr.forEach(function(L){L.el.classList.remove('fogd');});});}
function fogDraw(){fogDirty=false;if(!fogOn)return;fclr(visX);
  var bw=2*FOG_KM/111*FW/360;
  friendly().forEach(function(ci){OWNED[ci].forEach(function(r){seeReg(visX,r,'#f00',bw);seeReg(expX,r,'#0f0',bw);});});
  for(var k in SIGHT){seePt(visX,SIGHT[k],'#f00');seePt(expX,SIGHT[k],'#0f0');}
  UNITS_ON.forEach(function(m){if(isAlly(m.own)&&givesSight(m)){var s={lon:m.lon,lat:m.lat,km:sOf(m).vr};seePt(visX,s,'#f00');seePt(expX,s,'#0f0');}});
  fogX.globalCompositeOperation='source-over';fogX.filter='blur(2px)';fogX.drawImage(expC,0,0);
  fogX.globalCompositeOperation='lighter';fogX.drawImage(visC,0,0);fogX.globalCompositeOperation='source-over';fogX.filter='none';
  fogTex.needsUpdate=true;seenData=expX.getImageData(0,0,FW,FH).data;visData=visX.getImageData(0,0,FW,FH).data;fogLabels();unitsRefresh();}
function fogReset(){fclr(expX);SIGHT={};fogOn=true;if(earthMesh)earthMesh.material.uniforms.uFogOn.value=1;fogDirty=true;}
function fogOff(){fogOn=false;seenData=null;visData=null;if(earthMesh)earthMesh.material.uniforms.uFogOn.value=0;fogLabels();}

/* ---------- alliances and unit visibility ----------
   Enemy troops are visible only while inside our OWN or an allied sight area (discovered but not currently visible area hides them and leaves no trace).
   Allies share vision: allied provinces (+FOG_KM buffer) and the sight range (vr) of allied units are added to ours.
   Province ownership, borders and labels are independent of fog; only units are hidden. */
var ALLY={},UNITS_ON=[],UID=0,visData=null,unitsEl=document.getElementById('units'),uv3=new THREE.Vector3();
function isAlly(ci){return me>=0&&(ci===me||(!!ALLY[ci]&&!DEAD[ci]));}
function friendly(){var a=[];if(me>=0){a.push(me);for(var k in ALLY)if(ALLY[k]&&!DEAD[+k])a.push(+k);}return a;}
/* currently visible? (not merely discovered) */
function visNow(lon,lat){if(!fogOn||!visData)return true;var px=Math.min(FW-1,Math.max(0,Math.floor((lon+180)/360*FW))),py=Math.min(FH-1,Math.max(0,Math.floor((90-lat)/180*FH)));return visData[(py*FW+px)*4]>0;}
/* sight source: every troop sees up to vr from its own position; only aircraft and UAVs idle on the ground at an Airbase (class 'aircraft') give no sight. Helicopters always do; aircraft/UAVs on a mission do. */
function givesSight(m){return unitOf(m.uid).k!=='aircraft'||!!m.mission;}
var selU=0,selG=[],routesEl=document.getElementById('routes');
/* GROUP SELECTION: selG = ids of a multi-selection (>=2, own troops); selU stays the primary troop shown in the dock. selectUnit() always clears the group. */
function grpClass(){UNITS_ON.forEach(function(x){x.el.classList.toggle('sel',x.id===selU||selG.indexOf(x.id)>=0);});}
function selectUnit(id){var m=id?UNITS_ON.find(function(x){return x.id===id;}):null;selU=m&&m.shown?m.id:0;selG=[];UNITS_ON.forEach(function(x){x.el.classList.toggle('sel',x.id===selU);});mvId=0;if(typeof fireId!=='undefined')fireId=0;troopMsg='';if(canvas)canvas.classList.remove('mv');troopPanel(true);}
function unitSeen(m){return isAlly(m.own)||(isAirIha(m)?airDetects(me,m):visNow(m.lon,m.lat));}
function unitsRefresh(){UNITS_ON.forEach(function(m){m.shown=unitSeen(m);m.el.className=(m.own===me?'me':isAlly(m.own)?'al':atWar(m.own)?'en':'ne')+(m.id===selU||selG.indexOf(m.id)>=0?' sel':'');if(!m.shown&&m.vis){m.el.style.display='none';m.vis=false;}});if(selU){var s=UNITS_ON.find(function(x){return x.id===selU;});if(!s||!s.shown)selectUnit(0);}}
function unitsClear(){selU=0;selG=[];if(routesEl)routesEl.innerHTML='';UNITS_ON.forEach(function(m){if(m.el.parentNode)m.el.parentNode.removeChild(m.el);});UNITS_ON=[];}
/* camera distance above which unit icons are hidden entirely (zoom range 1.025 .. 3.0; start view 3.0) */
var UNIT_ICON_ZOOM=2.6;
function unitsDraw(){
  if(!UNITS_ON.length&&!(typeof cfxBusy==='function'&&cfxBusy())){if(routesEl&&routesEl.innerHTML)routesEl.innerHTML='';return;}
  spin.updateMatrixWorld(true);var Wd=window.innerWidth,Hd=window.innerHeight,zmin=1/camera.position.z+.02,DR=.017453293;
  UNITS_ON.forEach(function(m){
    var on=false;
    if(m.shown&&camera.position.z<=UNIT_ICON_ZOOM){var vp=m.vlon!=null?{lon:m.vlon,lat:m.vlat}:m,lo=vp.lon*DR,la=vp.lat*DR,cl=Math.cos(la);uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
      if(uv3.z>zmin){uv3.project(camera);m.el.style.transform='translate('+((uv3.x*.5+.5)*Wd).toFixed(1)+'px,'+((-uv3.y*.5+.5)*Hd).toFixed(1)+'px) translate(-50%,-50%)'+(typeof juiceUnitXf==='function'?juiceUnitXf(m):'');on=true;}}
    if(on&&!m.vis){m.el.style.display='block';m.vis=true;}else if(!on&&m.vis){m.el.style.display='none';m.vis=false;}
  });
  /* route lines: only for visible (shown) troops; the route of a foreign troop outside our sight is not drawn */
  var h='';
  /* move mode: no network lines; only the route from the troop up to the cursor is previewed (09b-move-preview.js) */
  h+=movePreviewSvg(Wd,Hd,zmin);
  UNITS_ON.forEach(function(m){
    if(!m.shown||!m.dest)return;
    var d='',pen=false,pts=[m].concat(m.path&&m.path.length?m.path:[m.dest]);
    /* a fresh order draws the line in from the unit (routeDrawFrac, 21c-order-fx.js): only the first fr of the route length is drawn */
    var fr=typeof routeDrawFrac==='function'?routeDrawFrac(m):1,lim=0,cum=0,tip=null;
    if(fr<1){for(var q=0;q<pts.length-1;q++)lim+=kmBetween(pts[q],pts[q+1]);lim*=fr;}
    for(var k=0;k<pts.length-1;k++){var P=pts[k],Q=pts[k+1],dl=llDelta(P.lon,Q.lon),N=Math.max(2,Math.min(32,Math.ceil(kmBetween(P,Q)/100))),tmax=1;
      if(fr<1){var L=kmBetween(P,Q);if(k&&cum>=lim)break;tmax=L>0?Math.max(0,Math.min(1,(lim-cum)/L)):1;cum+=L;}
      for(var i=(k?1:0);i<=N;i++){var t=Math.min(i/N,tmax),lo=(P.lon+dl*t)*DR,la=(P.lat+(Q.lat-P.lat)*t)*DR,cl=Math.cos(la);
        uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
        if(uv3.z>zmin){uv3.project(camera);var sx=(uv3.x*.5+.5)*Wd,sy=(-uv3.y*.5+.5)*Hd;d+=(pen?'L':'M')+sx.toFixed(1)+' '+sy.toFixed(1);pen=true;tip=[sx,sy];}else pen=false;
        if(t>=tmax&&tmax<1)break;}}
    if(d)h+='<path d="'+d+'" stroke="'+(m.own===me?'#8cc0f5':isAlly(m.own)?'#8fe0a8':'#f0a0a0')+'"/>';
    if(fr<1&&tip)h+='<circle cx="'+tip[0].toFixed(1)+'" cy="'+tip[1].toFixed(1)+'" r="4" style="fill:#fff;stroke:#8cc0f5;stroke-width:2;stroke-dasharray:none"/>';   /* bright head of the line while it draws in */
  });
  /* range rings of the selected troop: attack range (ar, red dashed) and vision range (vr, blue) */
  var sm=selU?UNITS_ON.find(function(x){return x.id===selU;}):null;
  if(sm&&sm.shown){var su=sOf(sm);if(su){h+=rangeRing(sm,su.vr,'vr',Wd,Hd,zmin);if(su.ar>0)h+=rangeRing(sm,su.ar,'ar',Wd,Hd,zmin);
    if(su.mn>0)h+=rangeRing(sm,su.mn,'mn',Wd,Hd,zmin);   /* minimum range: dead zone the unit cannot fire into */
    /* operational range of an airplane/UAV: max distance from its base (m.base), centred on the base */
    if(isJet(sm)&&su.mr>0&&sm.base)h+=rangeRing(sm.base,su.mr,'mr',Wd,Hd,zmin);}}
  if(typeof lrSvg==='function')h+=lrSvg(Wd,Hd,zmin);
  if(typeof cfxSvg==='function')h+=cfxSvg(Wd,Hd,zmin);   /* combat juice: muzzle flashes, impacts, damage numbers, explosions (21a-combat-fx.js) */
  if(routesEl.innerHTML!==h)routesEl.innerHTML=h;
}
/* geodesic circle of radius km around a troop, projected onto the screen; parts behind the globe are skipped (no fill then) */
function rangeRing(m,km,cls,Wd,Hd,zmin){
  var DR=.017453293,la1=m.lat*DR,lo1=m.lon*DR,ang=km/6371,N=Math.max(48,Math.min(120,Math.ceil(km/25))),d='',pen=false,full=true,sa=Math.sin(ang),ca=Math.cos(ang);
  for(var i=0;i<=N;i++){var b=i/N*6.283185307,la=Math.asin(Math.sin(la1)*ca+Math.cos(la1)*sa*Math.cos(b)),lo=lo1+Math.atan2(Math.sin(b)*sa*Math.cos(la1),ca-Math.sin(la1)*Math.sin(la)),cl=Math.cos(la);
    uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
    if(uv3.z>zmin){uv3.project(camera);d+=(pen?'L':'M')+((uv3.x*.5+.5)*Wd).toFixed(1)+' '+((-uv3.y*.5+.5)*Hd).toFixed(1);pen=true;}else{pen=false;full=false;}}
  return d?'<path class="rg '+cls+(full?' f':'')+'" d="'+d+(full?'Z':'')+'"/>':'';
}
function cIdx(n){return COUNTRIES.findIndex(function(x){return x.n===n;});}
