/* ---------- WORLD / CAMERA JUICE ----------
   Province capture and loss (transferProvince, 06-interaction-start.js):
   - colour wipe: instead of an instant swap, the new owner's colour spreads over the province from its capture point (recolor is intercepted; the day texture is repainted in steps, then recolor() makes the final exact state)
   - border pulse + "+VP" popup (drawn into the #routes SVG through the CFX list of 21a-combat-fx.js) and a short camera nudge - for captures and losses of the PLAYER only
   Camera feel: a trauma-based shake (decays by itself, scales with blast size, falls off with the camera distance and for events on the far side of the globe) and a zoom punch (field-of-view kick)
   on war declarations, victory and defeat. Shake / punch are applied around the render of one frame (cfxCamPre / cfxCamPost, 11-main.js) so the unit overlay moves with the globe and no game logic sees the offsets.
   Tuning: window.CFX_CFG = {wipe:1, shake:1, punch:1, nudge:1} (0 switches a part off). prefers-reduced-motion switches shake, punch and nudge off. */
var CFX_CFG={wipe:1,shake:1,punch:1,nudge:1};
var cfxRM=(function(){try{return window.matchMedia('(prefers-reduced-motion: reduce)');}catch(e){return null;}})();
function cfxCalm(){return !!(cfxRM&&cfxRM.matches);}
function cfxCss(c,mix){mix=mix||0;return 'rgb('+Math.round(c[0]+(255-c[0])*mix)+','+Math.round(c[1]+(255-c[1])*mix)+','+Math.round(c[2]+(255-c[2])*mix)+')';}

/* ---- colour wipe ---- */
var WIPES=[],cfxWipeR=-1,WIPE_MAX=14,WIPE_STEP_MS=60;
function cfxWipeStart(r){
  var W=DAYW,H=W/2,a=regAnchor(r),ax=(a.lon+180)/360*W,ay=(90-a.lat)/180*H,R=8;
  WORLD.r[r].p.forEach(function(poly){poly.forEach(function(g){for(var i=0;i<g.length;i+=2){var px=(g[i]/100+180)/360*W,py=(90-g[i+1]/100)/180*H;R=Math.max(R,Math.hypot(px-ax,py-ay));}});});
  WIPES=WIPES.filter(function(w){return w.r!==r;});
  WIPES.push({r:r,ax:ax,ay:ay,R:R*1.03,col:COLS[OWNER[r]],t0:performance.now(),dur:Math.min(1500,650+R*3.2),last:0});
}
function cfxWipePath(r){
  var W=DAYW,H=W/2;DAYX.beginPath();
  WORLD.r[r].p.forEach(function(poly){poly.forEach(function(g){for(var i=0;i<g.length;i+=2){var px=(g[i]/100+180)/360*W,py=(90-g[i+1]/100)/180*H;if(i===0)DAYX.moveTo(px,py);else DAYX.lineTo(px,py);}DAYX.closePath();});});
}
function cfxWipeLayer(w,rad,css){   /* province filled with css, but only inside the circle of radius rad around the capture point */
  DAYX.save();DAYX.beginPath();DAYX.arc(w.ax,w.ay,rad,0,6.2832);DAYX.clip();
  DAYX.fillStyle=css;DAYX.strokeStyle=css;cfxWipePath(w.r);DAYX.fill('evenodd');DAYX.stroke();DAYX.restore();
}
function cfxWipeTick(now){
  if(!WIPES.length||!DAYX)return;var paint=false,keep=[];
  WIPES.forEach(function(w){
    var k=(now-w.t0)/w.dur;
    if(k>=1){_cfxRecolor(w.r);return;}                       /* final, exact state (also repaints the whole province edge) */
    keep.push(w);if(now-w.last<WIPE_STEP_MS)return;w.last=now;paint=true;
    var e=1-Math.pow(1-k,2.2),rad=w.R*e;
    cfxWipeLayer(w,rad,cfxCss(w.col,.55));                    /* bright leading rim ... */
    cfxWipeLayer(w,rad*.8,cfxCss(w.col,0));                   /* ... settling into the owner colour behind it */
  });
  WIPES=keep;if(paint||!keep.length)DAYTEX.needsUpdate=true;
}
var _cfxRecolor=recolor;
recolor=function(r){
  if(r===cfxWipeR&&CFX_CFG.wipe&&DAYX&&phase==='play'&&WIPES.length<WIPE_MAX){cfxWipeStart(r);return;}
  WIPES=WIPES.filter(function(w){return w.r!==r;});
  return _cfxRecolor.apply(this,arguments);
};
var _cfxReset=resetWorld;
resetWorld=function(){WIPES=[];cfxTrauma=0;cfxPunchE=null;return _cfxReset.apply(this,arguments);};

/* ---- capture / loss ---- */
var _cfxTransfer=transferProvince;
transferProvince=function(r,to){
  var from=OWNER[r],ok;
  cfxWipeR=r;try{ok=_cfxTransfer.apply(this,arguments);}finally{cfxWipeR=-1;}
  if(ok){try{cfxCapture(r,from,to);}catch(e){}}
  return ok;
};
function cfxRings(r){
  var out=[];
  WORLD.r[r].p.forEach(function(poly){poly.forEach(function(g){var n=g.length/2;if(n<3||out.length>=24)return;var st=Math.max(1,Math.ceil(n/180)),ring=[];
    for(var i=0;i<n;i+=st)ring.push(lrVec(g[i*2]/100,g[i*2+1]/100));out.push(ring);});});
  return out;
}
function cfxCapture(r,from,to){
  if(to!==me&&from!==me)return;
  var gain=to===me,a=regAnchor(r),vp=PROV[r].vp;
  cfxPush({k:'pulse',rings:cfxRings(r),col:gain?COLS[me]:COLS[to],gain:gain,dur:2000});
  cfxPush({k:'vp',V:lrVec(a.lon,a.lat),txt:(gain?'+':'−')+vp+' VP',name:WORLD.r[r].n,gain:gain,dur:2200});
  cfxNudge(a.lon,a.lat);
}
function cfxPulseSvg(e,t,Wd,Hd,zmin){
  var env=t<1700?1:Math.max(0,1-(t-1700)/300),beat=.5+.5*Math.sin(t/620*6.2832-1.5708),core=e.gain?'#ffffff':'#ffd2cb',glow=cfxCss(e.col,.35),h='';
  e.rings.forEach(function(ring){
    var d='',pen=false,full=true;
    ring.forEach(function(v,i){var P=lrPt(v,1,Wd,Hd,zmin);if(P){d+=(pen?'L':'M')+P[0].toFixed(1)+' '+P[1].toFixed(1);pen=true;}else{pen=false;full=false;}});
    if(!d)return;if(full)d+='Z';
    h+='<path d="'+d+'" style="'+CFX_S+(full?'fill:'+glow+';fill-opacity:'+(.16*beat*env).toFixed(3)+';':'')+'stroke:'+glow+';stroke-width:'+(6+6*beat).toFixed(1)+';stroke-opacity:'+(.35*env*(.4+.6*beat)).toFixed(2)+'"/>'
     +'<path d="'+d+'" style="'+CFX_S+'stroke:'+core+';stroke-width:'+(1.6+1.4*beat).toFixed(1)+';stroke-opacity:'+(.95*env*(.55+.45*beat)).toFixed(2)+'"/>';
  });
  return h;
}
/* "+VP" popup: called from cfxSvg for kind 'vp' */
function cfxVpSvg(e,t,x,y){
  var p=t/e.dur,up=1-Math.pow(1-p,2.4),op=p<.6?1:1-(p-.6)/.4,sc=t<180?1.7-.7*(t/180):1,col=e.gain?'#8dffb0':'#ff7a6b',fs=(26*sc).toFixed(1);
  return '<text x="'+x.toFixed(1)+'" y="'+(y-18-58*up).toFixed(1)+'" text-anchor="middle" style="font:700 '+fs+'px \'Space Grotesk\',system-ui,sans-serif;fill:'+col+';stroke:#0b1626;stroke-width:4.5px;paint-order:stroke;stroke-linejoin:round;opacity:'+Math.max(0,op).toFixed(2)+'">'+e.txt+'</text>'
   +'<text x="'+x.toFixed(1)+'" y="'+(y-2-58*up).toFixed(1)+'" text-anchor="middle" style="font:600 12px \'Space Grotesk\',system-ui,sans-serif;fill:#fff;stroke:#0b1626;stroke-width:3px;paint-order:stroke;stroke-linejoin:round;opacity:'+(Math.max(0,op)*.9).toFixed(2)+'">'+(e.name||'').replace(/&/g,'&amp;').replace(/</g,'&lt;')+'</text>';
}

/* ---- camera nudge: a short ease towards the province (reuses the 'fly' easing of 11-main.js; at most ~17 degrees, zoom unchanged) ---- */
function cfxNudge(lon,lat){
  if(!CFX_CFG.nudge||cfxCalm()||phase!=='play'||dragging)return;
  var DR=.017453293,ty=-Math.PI/2-lon*DR,tx=Math.max(-1.3,Math.min(1.3,lat*DR)),dy=wrap(ty-spin.rotation.y),dx=tx-pivot.rotation.x,d=Math.hypot(dy,dx);
  if(d<.02)return;var f=Math.min(.45,.3/d);
  fly={y:spin.rotation.y+dy*f,x:pivot.rotation.x+dx*f,z:camera.position.z};
}

/* ---- shake (trauma model) and zoom punch ---- */
var cfxTrauma=0,cfxPunchE=null,cfxLast=0,cfxOff=null,cfxLastWar=0;
function cfxShake(amt,lon,lat){
  if(!CFX_CFG.shake||cfxCalm()||!(amt>0))return;
  var z=camera.position.z,f=1/(1+Math.pow((z-ZMIN)/.9,2));         /* close camera: full strength, far camera: faint */
  if(lon!==undefined&&lat!==undefined){var P=lrPt(lrVec(lon,lat),1,window.innerWidth,window.innerHeight,1/z+.02);if(!P)f*=.2;}   /* far side of the globe: barely felt */
  cfxTrauma=Math.min(.9,cfxTrauma+amt*f*CFX_CFG.shake);
}
function cfxPunch(a){if(!CFX_CFG.punch||cfxCalm())return;cfxPunchE={t0:performance.now(),a:a*CFX_CFG.punch};}
function cfxCamPre(){
  var now=performance.now(),dt=Math.min(.1,(now-(cfxLast||now))/1000);cfxLast=now;cfxOff=null;
  cfxWipeTick(now);
  cfxTrauma=Math.max(0,cfxTrauma-dt*1.5);
  var a=Math.pow(cfxTrauma,1.5),pn=0;
  if(cfxPunchE){var s=(now-cfxPunchE.t0)/1000;if(s>.9)cfxPunchE=null;else pn=cfxPunchE.a*Math.min(1,s/.05)*Math.exp(-6*s)*Math.cos(13*s);}
  if(a<.0008&&Math.abs(pn)<.0008)return;
  var t=now/1000,H=window.innerHeight,fov=camera.fov,k=Math.tan(fov*.00872665)*camera.position.z/(H/2),amp=22*a,   /* amp: pixels at full trauma */
      ox=amp*(Math.sin(t*47.3)+.5*Math.sin(t*91.7+1.3))/1.5*k,oy=amp*(Math.sin(t*53.1+2.1)+.5*Math.sin(t*83.9))/1.5*k,roll=a*.012*Math.sin(t*39.7+.6);
  cfxOff={x:ox,y:oy,rz:camera.rotation.z,fov:fov,pn:pn!==0};
  camera.position.x+=ox;camera.position.y+=oy;camera.rotation.z+=roll;
  if(pn!==0){camera.fov=fov*(1-pn);camera.updateProjectionMatrix();}
}
function cfxCamPost(){
  var o=cfxOff;if(!o)return;cfxOff=null;
  camera.position.x-=o.x;camera.position.y-=o.y;camera.rotation.z=o.rz;
  if(o.pn){camera.fov=o.fov;camera.updateProjectionMatrix();}
}

/* ---- event hooks ---- */
(function(){
  var ml=mslLand;mslLand=function(){
    var now=performance.now(),due=MSL_PEND.filter(function(p){return p.due<=now;});
    var r=ml.apply(this,arguments);
    try{due.forEach(function(p){cfxShake(.45*Math.min(1.6,p.R/25),p.c.lon,p.c.lat);});}catch(e){}return r;};   /* missile impact: strength follows the blast radius */
  var as=airStrike;airStrike=function(m){
    var r=as.apply(this,arguments);
    try{var b=!!unitOf(m.uid).bomb;if(cfxVis(m))cfxShake(b?.38*Math.min(1.6,aoeRadius(m)/20):.12,m.lon,m.lat);}catch(e){}return r;};
  var np=nPush;nPush=function(o){var r=np.apply(this,arguments);try{if(o&&o.k==='war')cfxWar();}catch(e){}return r;};   /* war declared by or against the player */
  var sw=setWar;setWar=function(ci,on){var r=sw.apply(this,arguments);try{if(r&&on)cfxWar();}catch(e){}return r;};
  var wo=wonShow;wonShow=function(){var r=wo.apply(this,arguments);try{cfxPunch(.09);cfxShake(.3);}catch(e){}return r;};
  var go=gameOver;gameOver=function(){var r=go.apply(this,arguments);try{cfxPunch(.12);cfxShake(.45);}catch(e){}return r;};
})();
function cfxWar(){var n=performance.now();if(n-cfxLastWar<1500)return;cfxLastWar=n;cfxPunch(.07);cfxShake(.12);}
