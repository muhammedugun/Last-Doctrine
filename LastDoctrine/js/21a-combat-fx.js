/* ---------- COMBAT FEEL / "JUICE" ----------
   Visual feedback for the combat model (04f-combat.js). Everything here is cosmetic and uses real time, so it looks the same at every game speed.
   - hit flash:   a unit that takes damage flashes white and pops (damageTroop hook -> cfxOnDamage; fires for every damage source: rounds, missiles, air strikes)
   - muzzle:      cbRound calls cfxFire(attacker,target): muzzle flash + a short tracer towards the target (missile launchers keep their own lr effects, 21-long-range-fx.js)
   - impact:      spark burst + shock ring on the victim; floating damage number that drifts up and fades
   - chip bar:    the health bar of the badge (13c-unit-icons.js) has a lagging ghost bar (i.gh) that drains after the real bar (CSS transition)
   - death:       explosion ring + fireball + sparks + drifting smoke in the #routes SVG, and the destroyed icon (a clone of the badge) shrinks and spins away
   Effects live in CFX and are drawn into the #routes SVG every frame by cfxSvg() (called from unitsDraw, 03-fog-visibility.js), exactly like lrSvg(). */
var CFX=[],CFX_MAX=150,CFX_S='fill:none;stroke-dasharray:none;stroke-linecap:round;stroke-linejoin:round;';
function cfxVis(m){return !!m&&(m.shown||m.own===me);}
function cfxR(s,i){var x=Math.sin(s*127.1+i*311.7)*43758.5453;return x-Math.floor(x);}   /* stable pseudo-random 0..1 per effect and index */
function cfxEase(k){k=Math.max(0,Math.min(1,k));return 1-(1-k)*(1-k);}
function cfxDrop(e){if(e.box&&e.box.parentNode)e.box.parentNode.removeChild(e.box);e.box=null;}
function cfxPush(e){e.t0=performance.now();e.s=Math.random()*1000;CFX.push(e);if(CFX.length>CFX_MAX)cfxDrop(CFX.shift());}
function cfxBusy(){return CFX.length>0;}
function cfxClear(){CFX.forEach(cfxDrop);CFX=[];}
function cfxCirc(x,y,r,st){return '<circle cx="'+x.toFixed(1)+'" cy="'+y.toFixed(1)+'" r="'+Math.max(0,r).toFixed(1)+'" style="'+CFX_S+st+'"/>';}
function cfxLine(x1,y1,x2,y2,st){return '<path d="M'+x1.toFixed(1)+' '+y1.toFixed(1)+'L'+x2.toFixed(1)+' '+y2.toFixed(1)+'" style="'+CFX_S+st+'"/>';}

/* ---- muzzle flash + tracer (called by cbRound once per firing unit, before damage is applied) ---- */
function cfxFire(a,t){
  if(!a||!t||!(cfxVis(a)||cfxVis(t)))return;
  var big=sOf(a).fm==='a'||isNavyUnit(a.uid)||a.uid==='tank'||a.uid==='tank_destroyer';
  cfxPush({k:'muz',V:lrVec(a.lon,a.lat),B:lrVec(t.lon,t.lat),big:big,dur:300});
}
/* ---- air-launched weapons (04d-air.js): missile with smoke trail, or a stick of falling bombs, flying from the circling aircraft to the target ---- */
function afxAdd(a,t,bomb){
  if(!(cfxVis(a)||t.shown||t.own===me))return;
  var km=kmBetween(a,t);
  var v=airVis(a);cfxPush({k:'air',V:lrVec(v.lon,v.lat),B:lrVec(t.lon,t.lat),bomb:bomb,fl:airFlightMs(a,t),dur:airFlightMs(a,t)+500});
}
function afxHit(c,bomb,R){cfxPush({k:'imp',V:lrVec(c.lon,c.lat),big:!!bomb,dur:bomb?700:480});}
/* ---- hit flash (Web Animations: restarts instantly, no class juggling / forced reflow) ---- */
function cfxFlash(m){
  var el=m.el;if(!el||!m.vis||!el.animate)return;
  el.animate([{backgroundColor:'#fff',borderColor:'#fff',boxShadow:'0 0 16px 5px rgba(255,255,255,.95)'},{}],{duration:230,easing:'ease-out'});
  var ic=el.querySelector('em.ic');if(ic)ic.animate([{transform:'scale(1.4)',filter:'brightness(3)'},{}],{duration:230,easing:'cubic-bezier(.2,.9,.3,1)'});
}
/* ---- chip damage: the ghost bar starts where the health was and drains after the real bar ---- */
function cfxPct(m){return Math.max(0,Math.min(100,100*m.hp/(m.max||1)));}
function cfxGhostNow(m){   /* current visual width (%) of the ghost bar if it is still draining from a recent hit */
  var g=m.el&&m.el.querySelector('i.gh');if(!g||!m._ghT||performance.now()-m._ghT>1200)return 0;
  var w=g.getBoundingClientRect().width,p=g.parentNode.getBoundingClientRect().width;return p>0?100*w/p:0;
}
function cfxGhost(m,startPct){
  var g=m.el&&m.el.querySelector('i.gh');if(!g)return;
  var np=cfxPct(m),s=Math.max(np,startPct);
  g.style.width=s.toFixed(1)+'%';void g.offsetWidth;g.style.width=np.toFixed(1)+'%';m._ghT=performance.now();
}
/* ---- death: clone of the badge shrinks / spins, ring + smoke in the SVG ---- */
function cfxDeath(m){
  var box=null;
  if(m.vis&&m.el&&camera.position.z<=UNIT_ICON_ZOOM&&typeof unitsEl!=='undefined'&&unitsEl){
    box=document.createElement('div');box.className='cfxd';
    var c=m.el.cloneNode(true),tr=/translate\([^)]*\)/.exec(m.el.style.transform||'');
    c.classList.remove('sel');c.removeAttribute('title');c.style.transform='translate(-50%,-50%)';c.style.display='block';c.style.pointerEvents='none';c.classList.add('dying');
    if(tr)box.style.transform=tr[0];box.appendChild(c);unitsEl.appendChild(box);
  }
  var navy=isNavyUnit(m.uid),air=isAirborne(m);
  cfxPush({k:'die',V:lrVec(m.lon,m.lat),R:24+4*Math.min(m.cp||1,6)+(navy?8:0),navy:navy,air:air,box:box,dur:1700});
}
/* ---- the damageTroop hook ---- */
function cfxOnDamage(m,amount,pre,ghost0,hp0,dead){
  if(!cfxVis(m))return;
  var dealt=Math.min(amount,hp0),big=dealt>=.25*(m.max||hp0)||dead;
  cfxPush({k:'imp',V:lrVec(m.lon,m.lat),big:big,dur:480});
  cfxPush({k:'num',V:lrVec(m.lon,m.lat),txt:'-'+Math.max(1,Math.round(dealt)),sz:big?19:14,dx:(Math.random()-.5)*34,
    col:dead?'#ffd27a':m.own===me?'#ff7a6b':isAlly(m.own)?'#ffb08a':'#fff3b0',dur:dead?1300:1000});
  if(dead)cfxDeath(m);
  else{cfxFlash(m);cfxGhost(m,Math.max(pre,ghost0));}
}
var _cfxDamage=damageTroop;
damageTroop=function(id,amount){
  var m=troopOf(id),a=+amount;
  if(!m||!(a>0))return _cfxDamage.apply(this,arguments);
  var pre=cfxPct(m),g0=cfxGhostNow(m),hp0=m.hp,r=_cfxDamage.apply(this,arguments);
  try{cfxOnDamage(m,a,pre,g0,hp0,UNITS_ON.indexOf(m)<0);}catch(e){}
  return r;
};
var _cfxClear=unitsClear;
unitsClear=function(){cfxClear();return _cfxClear.apply(this,arguments);};

/* ---- drawing: returns SVG markup for #routes; also positions the dying badges ---- */
function cfxSvg(Wd,Hd,zmin){
  if(!CFX.length)return '';
  var now=performance.now(),h='';
  CFX=CFX.filter(function(e){if(now-e.t0<e.dur)return true;cfxDrop(e);return false;});
  CFX.forEach(function(e){
    var t=now-e.t0;
    if(e.k==='pulse'){h+=cfxPulseSvg(e,t,Wd,Hd,zmin);return;}   /* province border pulse (21b-world-fx.js) */
    var P=lrPt(e.V,1,Wd,Hd,zmin);
    if(e.box){if(!P||t>650)e.box.style.display='none';else{e.box.style.display='';e.box.style.transform='translate('+P[0].toFixed(1)+'px,'+P[1].toFixed(1)+'px)';}
      if(t>700)cfxDrop(e);}
    if(!P)return;
    var x=P[0],y=P[1],k,i;
    if(e.k==='muz'){
      var Q=lrPt(e.B,1,Wd,Hd,zmin),sz=e.big?1.5:1,ang=Q?Math.atan2(Q[1]-y,Q[0]-x):e.s,ca=Math.cos(ang),sa=Math.sin(ang),mx=x+ca*15,my=y+sa*15;
      if(t<140){k=t/140;
        h+=cfxCirc(mx,my,(4+8*k)*sz,'fill:rgba(255,236,170,'+(.9*(1-k)).toFixed(2)+')');
        for(i=-1;i<=1;i++){var aa=ang+i*.55,L=(9+14*k)*sz*(i?.7:1);h+=cfxLine(mx,my,mx+Math.cos(aa)*L,my+Math.sin(aa)*L,'stroke:#fff3c4;stroke-width:'+(2.2*(1-k)+.6).toFixed(1)+';stroke-opacity:'+(1-k).toFixed(2));}}
      if(Q){var dx=Q[0]-mx,dy=Q[1]-my,dist=Math.hypot(dx,dy);
        if(dist>24&&dist<900){var fl=Math.min(240,70+dist*.5),tk=Math.min(1,t/fl),hd=tk,tl=Math.max(0,tk-.28),fade=t<fl?1:Math.max(0,1-(t-fl)/(e.dur-fl));
          h+=cfxLine(mx+dx*tl,my+dy*tl,mx+dx*hd,my+dy*hd,'stroke:#ffe39a;stroke-width:2.2;stroke-opacity:'+(.95*fade).toFixed(2))
           +cfxLine(mx+dx*tl,my+dy*tl,mx+dx*hd,my+dy*hd,'stroke:#fff;stroke-width:.9;stroke-opacity:'+fade.toFixed(2));}}
    }else if(e.k==='air'){
      var Q2=lrPt(e.B,1,Wd,Hd,zmin);if(!Q2)return;
      var f=Math.min(1,t/e.fl),n2=e.bomb?4:1;
      for(i=0;i<n2;i++){
        var f2=e.bomb?Math.max(0,Math.min(1,(t-i*140)/(e.fl-n2*140+140))):f;if(f2<=0||f2>=1)continue;
        var ex=e.bomb?f2*f2:f2,bx=x+(Q2[0]-x)*ex,by=y+(Q2[1]-y)*ex+(e.bomb?-Math.sin(Math.PI*f2)*0:0),tl=Math.max(0,ex-(e.bomb?.18:.3)),
            tx=x+(Q2[0]-x)*tl,ty=y+(Q2[1]-y)*tl,sc=e.bomb?1+1.2*Math.sin(Math.PI*f2):1;
        h+=cfxLine(tx,ty,bx,by,'stroke:rgba(230,230,235,.55);stroke-width:'+(e.bomb?2.5:3.5)+';stroke-opacity:'+(1-f2*.5).toFixed(2));
        h+=cfxLine(tx,ty,bx,by,'stroke:'+(e.bomb?'#ffd27a':'#ffb347')+';stroke-width:1.6');
        h+=cfxCirc(bx,by,(e.bomb?3.2:3)*sc,'fill:'+(e.bomb?'#2b2f36':'#fff')+';stroke:'+(e.bomb?'#ffd27a':'#ff8a3d')+';stroke-width:1.6');}
      if(t<220)h+=cfxCirc(x,y,4+10*t/220,'fill:rgba(255,236,170,'+(.8*(1-t/220)).toFixed(2)+')');   /* launch flash at the aircraft */
    }else if(e.k==='imp'){
      k=t/e.dur;var q=cfxEase(k),sz=e.big?1.55:1,inv=1-k;
      if(k<.35)h+=cfxCirc(x,y,(5+9*sz)*Math.min(1,k*5),'fill:rgba(255,246,206,'+(.95*(1-k/.35)).toFixed(2)+')');
      h+=cfxCirc(x,y,4+16*sz*q,'stroke:#ffb347;stroke-width:'+(2.4*inv+.4).toFixed(1)+';stroke-opacity:'+(.9*inv).toFixed(2));
      var n=e.big?9:6;
      for(i=0;i<n;i++){var an=cfxR(e.s,i)*6.2832,sp=.6+cfxR(e.s,i+20)*.7,r0=5+19*sz*q*sp,r1=r0+7*inv*sz;
        h+=cfxLine(x+Math.cos(an)*r0,y+Math.sin(an)*r0,x+Math.cos(an)*r1,y+Math.sin(an)*r1,'stroke:'+(i%3?'#ffd27a':'#fff')+';stroke-width:1.7;stroke-opacity:'+inv.toFixed(2));}
    }else if(e.k==='num'){
      var p=t/e.dur,up=cfxEase(p),op=p<.55?1:1-(p-.55)/.45,sc=t<140?1.45-.45*(t/140):1;
      h+='<text x="'+(x+e.dx*up).toFixed(1)+'" y="'+(y-24-32*up).toFixed(1)+'" text-anchor="middle" style="font:700 '+(e.sz*sc).toFixed(1)+'px \'Space Grotesk\',system-ui,sans-serif;fill:'+e.col+';stroke:#0b1626;stroke-width:3.2px;paint-order:stroke;stroke-linejoin:round;opacity:'+Math.max(0,op).toFixed(2)+'">'+e.txt+'</text>';
    }else if(e.k==='rip'){h+=cfxRipSvg(e,t,x,y);
    }else if(e.k==='vp'){h+=cfxVpSvg(e,t,x,y);
    }else if(e.k==='die'){
      var R=e.R,ringCol=e.navy?'#bfe6ff':'#ffb347',g0=e.navy?150:55;
      /* smoke puffs: drift up, grow, fade (drawn first = underneath) */
      for(i=0;i<7;i++){var d0=70+i*90,life=1000+cfxR(e.s,i)*500;
        if(t>d0&&t<d0+life){k=(t-d0)/life;var al=(1-k)*.55*Math.min(1,k/.12),g=Math.round(g0+cfxR(e.s,i+9)*40),
          cx=x+(cfxR(e.s,i+3)-.5)*R*.9+(cfxR(e.s,i+5)-.4)*22*k,cy=y-6-k*(24+cfxR(e.s,i+7)*26),r=6+cfxR(e.s,i+1)*5+(13+cfxR(e.s,i+2)*9)*cfxEase(k);
          h+=cfxCirc(cx,cy,r,'fill:rgba('+g+','+g+','+(g+6)+','+al.toFixed(2)+')')+cfxCirc(cx-r*.2,cy-r*.25,r*.55,'fill:rgba('+(g+45)+','+(g+45)+','+(g+50)+','+(al*.5).toFixed(2)+')');}}
      /* core flash + fireball */
      if(t<240){k=t/240;h+=cfxCirc(x,y,R*(.35+.3*k),'fill:rgba(255,252,228,'+(.95*(1-k)).toFixed(2)+')');}
      if(t<560){k=t/560;h+=cfxCirc(x,y,R*(.3+.55*cfxEase(k)),'fill:rgba('+(e.navy?'170,215,255':'255,140,40')+','+(.6*(1-k)).toFixed(2)+')');}
      /* shock rings */
      if(t<620){k=t/620;h+=cfxCirc(x,y,R*(.25+.95*cfxEase(k)),'stroke:'+ringCol+';stroke-width:'+(5*(1-k)+.8).toFixed(1)+';stroke-opacity:'+(.95*(1-k)).toFixed(2));}
      if(t>90&&t<700){k=(t-90)/610;h+=cfxCirc(x,y,R*(.2+1.3*cfxEase(k)),'stroke:#fff;stroke-width:'+(1.8*(1-k)+.4).toFixed(1)+';stroke-opacity:'+(.75*(1-k)).toFixed(2));}
      /* debris sparks */
      if(t<650){k=t/650;var inv2=1-k;
        for(i=0;i<10;i++){var an2=cfxR(e.s,i+40)*6.2832,d=R*(.35+(.9+cfxR(e.s,i+50)*.6)*cfxEase(k));
          h+=cfxLine(x+Math.cos(an2)*d,y+Math.sin(an2)*d,x+Math.cos(an2)*(d+9*inv2),y+Math.sin(an2)*(d+9*inv2),'stroke:'+(i%2?'#ffcf7a':'#ff8a3d')+';stroke-width:2;stroke-opacity:'+inv2.toFixed(2));}}
    }
  });
  return h;
}
