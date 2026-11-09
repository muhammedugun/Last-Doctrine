/* ---------- LONG-RANGE STRIKE EFFECTS (missile launchers) ----------
   When a missile launcher's salvo lands (cbRound), lrAdd() starts an effect that is drawn into the #routes SVG every frame (03-fog-visibility.js, unitsDraw):
   launch flash -> missile flying along a raised great-circle arc with a glowing trail -> impact flash, shock ring and the real blast radius (AOE_R) on the ground.
   Effects use real time (not game time), so they look the same at every game speed. A queued manual fire order shows a pulsing target reticle until the salvo goes off. */
var LRFX=[],LR_MAX=24;
function lrVec(lon,lat){var DR=.017453293,lo=lon*DR,la=lat*DR,cl=Math.cos(la);return[cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)];}
/* point on the great circle a->b at fraction f (unit vectors a, b; w = angle between them) */
function lrSlerp(a,b,w,f){
  if(w<1e-6)return a.slice();
  var s=Math.sin(w),k1=Math.sin((1-f)*w)/s,k2=Math.sin(f*w)/s;
  return[a[0]*k1+b[0]*k2,a[1]*k1+b[1]*k2,a[2]*k1+b[2]*k2];
}
/* flight time (ms, real time) of a salvo from m to point c - the same formula the effect uses; damage is applied when the missile lands */
function lrFlightMs(m,c){
  var A=lrVec(m.lon,m.lat),B=lrVec(c.lon,c.lat),dot=Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])),km=Math.acos(dot)*6371;
  return m.lv>=3?600+km*.28:900+km*.55;
}
function lrAdd(m,c){
  var a={lon:m.lon,lat:m.lat},b={lon:c.lon,lat:c.lat};
  if(!(m.shown||(m._cb&&m._cb[0]&&m._cb[0].x.shown)||m.own===me))return;      /* only strikes the player can see */
  var A=lrVec(a.lon,a.lat),B=lrVec(b.lon,b.lat),dot=Math.max(-1,Math.min(1,A[0]*B[0]+A[1]*B[1]+A[2]*B[2])),w=Math.acos(dot),km=w*6371,hyp=m.lv>=3;
  LRFX.push({t0:performance.now(),A:A,B:B,w:w,a:a,b:b,R:aoeRadius(m),fl:hyp?600+km*.28:900+km*.55,hi:hyp?.03+w*.22:.04+w*.55,hyp:hyp,own:m.own});
  if(LRFX.length>LR_MAX)LRFX.shift();
  try{if(typeof play==='function')play('strike');}catch(e){}
}
function lrPt(v,s,Wd,Hd,zmin){
  uv3.set(v[0],v[1],v[2]).applyMatrix4(spin.matrixWorld);if(uv3.z<=zmin)return null;
  uv3.set(v[0]*s,v[1]*s,v[2]*s).applyMatrix4(spin.matrixWorld).project(camera);
  return[(uv3.x*.5+.5)*Wd,(-uv3.y*.5+.5)*Hd];
}
/* radius in pixels of a ground circle of km kilometres around lon/lat */
function lrRadiusPx(lon,lat,km,P,Wd,Hd,zmin){
  var q=lrPt(lrVec(lon,Math.max(-89.9,Math.min(89.9,lat+(lat>0?-1:1)*km/111.2))),1,Wd,Hd,zmin);
  return q?Math.max(6,Math.hypot(q[0]-P[0],q[1]-P[1])):12;
}
var LR_S='fill:none;stroke-dasharray:none;stroke-linecap:round;stroke-linejoin:round;';
function lrSvg(Wd,Hd,zmin){
  var now=performance.now(),h='';
  /* queued manual fire orders: pulsing reticle with the blast radius at the chosen point */
  UNITS_ON.forEach(function(m){
    if(!m.fireAt||m.own!==me)return;
    var P=lrPt(lrVec(m.fireAt.lon,m.fireAt.lat),1,Wd,Hd,zmin);if(!P)return;
    var r=lrRadiusPx(m.fireAt.lon,m.fireAt.lat,aoeRadius(m),P,Wd,Hd,zmin),p=.5+.5*Math.sin(now/180),x=P[0].toFixed(1),y=P[1].toFixed(1);
    h+='<circle cx="'+x+'" cy="'+y+'" r="'+r.toFixed(1)+'" style="'+LR_S+'fill:rgba(255,70,50,'+(.06+.06*p).toFixed(2)+');stroke:#ff4d3d;stroke-width:1.6;stroke-dasharray:6 5"/>'
      +'<circle cx="'+x+'" cy="'+y+'" r="'+(7+3*p).toFixed(1)+'" style="'+LR_S+'stroke:#fff;stroke-width:1.8;stroke-dasharray:none"/>'
      +'<path d="M'+(P[0]-14)+' '+P[1]+'H'+(P[0]+14)+'M'+P[0]+' '+(P[1]-14)+'V'+(P[1]+14)+'" style="'+LR_S+'stroke:#ff4d3d;stroke-width:1.8;stroke-dasharray:none"/>';
  });
  LRFX=LRFX.filter(function(e){return now-e.t0<e.fl+1800;});
  LRFX.forEach(function(e){
    var t=now-e.t0,f=Math.min(1,t/e.fl),col=e.hyp?'#9fe8ff':'#ffb347';
    /* launch flash */
    var L=lrPt(e.A,1,Wd,Hd,zmin);
    if(L&&t<500){var q=t/500;h+='<circle cx="'+L[0].toFixed(1)+'" cy="'+L[1].toFixed(1)+'" r="'+(5+16*q).toFixed(1)+'" style="'+LR_S+'fill:rgba(255,230,160,'+(.8*(1-q)).toFixed(2)+');stroke:#fff;stroke-width:1.5;stroke-opacity:'+(1-q).toFixed(2)+'"/>';}
    /* flight: glowing trail + bright head on a raised arc */
    if(t<e.fl+350){
      var pts=[],n=22,f0=Math.max(0,f-.45),fade=t>e.fl?1-(t-e.fl)/350:1;
      for(var i=0;i<=n;i++){var g=f0+(f-f0)*i/n,v=lrSlerp(e.A,e.B,e.w,g),P=lrPt(v,1+e.hi*Math.sin(Math.PI*g),Wd,Hd,zmin);if(P)pts.push(P);}
      if(pts.length>1){var d='M'+pts.map(function(p){return p[0].toFixed(1)+' '+p[1].toFixed(1);}).join('L');
        h+='<path d="'+d+'" style="'+LR_S+'stroke:'+col+';stroke-width:6;stroke-opacity:'+(.28*fade).toFixed(2)+'"/>'
         +'<path d="'+d+'" style="'+LR_S+'stroke:#fff;stroke-width:2;stroke-opacity:'+(.95*fade).toFixed(2)+'"/>';
        var H=pts[pts.length-1];if(f<1)h+='<circle cx="'+H[0].toFixed(1)+'" cy="'+H[1].toFixed(1)+'" r="4.5" style="'+LR_S+'fill:#fff;stroke:'+col+';stroke-width:3"/>';}
    }
    /* impact: flash, expanding shock ring, ground blast radius */
    if(t>=e.fl){
      var P2=lrPt(e.B,1,Wd,Hd,zmin);
      if(P2){var k=(t-e.fl)/1800,r=lrRadiusPx(e.b.lon,e.b.lat,e.R,P2,Wd,Hd,zmin),x=P2[0].toFixed(1),y=P2[1].toFixed(1),inv=Math.max(0,1-k);
        h+='<circle cx="'+x+'" cy="'+y+'" r="'+(r*Math.min(1,k*2.2)).toFixed(1)+'" style="'+LR_S+'fill:rgba(255,120,40,'+(.30*inv).toFixed(2)+');stroke:#ffb347;stroke-width:2.4;stroke-opacity:'+(.9*inv).toFixed(2)+'"/>'
         +'<circle cx="'+x+'" cy="'+y+'" r="'+(4+r*.45*Math.min(1,k*3)).toFixed(1)+'" style="'+LR_S+'fill:rgba(255,250,220,'+(.95*Math.max(0,1-k*2.5)).toFixed(2)+')"/>'
         +'<circle cx="'+x+'" cy="'+y+'" r="'+(r*Math.min(1,k*1.4)).toFixed(1)+'" style="'+LR_S+'stroke:#fff;stroke-width:1.4;stroke-opacity:'+(.7*inv).toFixed(2)+'"/>';}
    }
  });
  return h;
}
