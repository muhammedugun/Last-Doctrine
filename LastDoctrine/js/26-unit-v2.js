var UNIT_V2={tank:1,light_tank:1,tank_destroyer:1,recon_vehicle:1,mechanized:1,infantry:1,air_assault:1,special_forces:1,howitzer:1,mlrs:1,air_defense:1,missile_launcher:1,
  recon_heli:1,attack_heli:1,fighter:1,ground_support:1,bomber:1,uav:1,uav_unarmed:1,frigate:1,destroyer:1,submarine:1};
var V2={t:0,parts:[],trails:[],wrecks:[],drawn:false,W:0,H:0,dpr:1,cv:null,cx:null,err:0};
var V2_LOD=[1.7,1.28];
var ISO={K:.65,AIR:13,TH:{trk:[5,3],whl:[4.5,2.6],inf:[4,0],heli:[3,0],jet:[2,0],ship:[4,2],sub:[3,0]},WALL:{g:'#3d4a2d',sf:'#252c1d',n:'#43525f',a:'#6b7581'},WK:{inf:{g:'#657548',sf:'#3a4232'}},F:{},defs:null};
function isoG(a){return Math.atan2(Math.sin(a)/ISO.K,Math.cos(a));}
function isoD(a){var g=isoG(a);return Math.hypot(Math.cos(g),ISO.K*Math.sin(g));}
function isoV(h,al,sd){var g=isoG(h),c=Math.cos(g),n=Math.sin(g);return[al*c-sd*n,ISO.K*(al*n+sd*c)];}
function isoHH(sp){return (ISO.TH[sp.k]||[4,0])[0];}
function isoTT(sp){return sp.tur?(ISO.TH[sp.k]||[4,2])[1]:0;}
function isoLift(sp,air){return (air?ISO.AIR:0)+isoHH(sp)+isoTT(sp)*.6;}
function isoFilter(h,col){
  h=Math.max(1,Math.round(h));var id='isoF'+h+col.replace(/[^0-9a-z]/gi,'');
  if(!ISO.F[id]){
    if(!ISO.defs){var sv=document.createElementNS('http://www.w3.org/2000/svg','svg');sv.setAttribute('width','0');sv.setAttribute('height','0');sv.style.position='absolute';
      sv.innerHTML='<defs></defs>';document.body.appendChild(sv);ISO.defs=sv.firstChild;}
    var b='<feFlood flood-color="'+col+'"/><feComposite in2="SourceAlpha" operator="in" result="sil"/>',m='',i;
    for(i=1;i<=h;i++)b+='<feOffset in="sil" dy="'+i+'" result="o'+i+'"/>';
    for(i=h;i>=1;i--)m+='<feMergeNode in="o'+i+'"/>';
    var t=document.createElementNS('http://www.w3.org/2000/svg','svg');
    t.innerHTML='<filter id="'+id+'" filterUnits="userSpaceOnUse" x="-44" y="-44" width="88" height="96" color-interpolation-filters="sRGB">'+b+'<feMorphology in="SourceAlpha" operator="erode" radius=".7" result="er"/><feComposite in="SourceAlpha" in2="er" operator="out" result="rim"/><feFlood flood-color="#fff" flood-opacity=".4"/><feComposite in2="rim" operator="in" result="rimc"/><feMerge>'+m+'<feMergeNode in="SourceGraphic"/><feMergeNode in="rimc"/></feMerge></filter>';
    ISO.defs.appendChild(t.firstChild);ISO.F[id]=1;
  }
  return id;
}
function isoGT(h,bk){return 'scale(1,'+ISO.K+') rotate('+(isoG(h)*57.29578).toFixed(1)+')'+(bk?' scale(1,'+(1-.24*Math.abs(bk)).toFixed(3)+')':'');}
function isoNear(m,sp,pal,vb){
  var st=m._v2st||{h:-Math.PI/2,t:-Math.PI/2,bk:0},hh=isoHH(sp),th=isoTT(sp),wc=(ISO.WK[sp.k]&&ISO.WK[sp.k][sp.pal])||ISO.WALL[sp.pal]||ISO.WALL.g,pv=sp.piv||[0,0],air=!!sp.sh&&isAirborne(m),lf=air?ISO.AIR:0,o=isoV(st.h,pv[0],pv[1]),s='';
  if(sp.sh)s+='<div class="v2shw"><svg class="v2shd"'+vb+'<g class="isoS" transform="'+isoGT(st.h,st.bk)+'">'+sp.hull(V2_SHD,false)+'</g></svg></div>';
  s+='<div class="v2kick"><svg class="v2hull"'+vb+'<g class="isoHL" style="transform:translateY('+(-(lf+hh))+'px)" filter="url(#'+isoFilter(hh,wc)+')"><g class="isoH" transform="'+isoGT(st.h,st.bk)+'">'+sp.hull(pal,true)+'</g></g></svg>';
  if(sp.tur)s+='<svg class="v2tur"'+vb+'<g class="isoTL" style="transform:translateY('+(-(lf+hh+th))+'px)" filter="url(#'+isoFilter(th,wc)+')"><g class="isoP" transform="translate('+o[0].toFixed(2)+' '+o[1].toFixed(2)+')"><g class="isoT" transform="'+isoGT(st.t)+'"><g transform="translate('+(-pv[0])+' '+(-pv[1])+')">'+sp.tur(pal,true)+'</g></g></g></g></svg>';
  return s+'</div>';
}
function isoApply(e,sp,st,air){
  var hh=isoHH(sp),th=isoTT(sp),lf=air?ISO.AIR:0,gh=isoGT(st.h,st.bk);
  if(e.iH)e.iH.setAttribute('transform',gh);
  if(e.iS)e.iS.setAttribute('transform',gh);
  if(e.iHL)e.iHL.style.transform='translateY('+(-(lf+hh))+'px)';
  if(e.iT){var pv=sp.piv||[0,0],o=isoV(st.h,pv[0],pv[1]);
    e.iP.setAttribute('transform','translate('+o[0].toFixed(2)+' '+o[1].toFixed(2)+')');
    e.iT.setAttribute('transform',isoGT(st.t));
    e.iTL.style.transform='translateY('+(-(lf+hh+th))+'px)';}
}
function v2ok(m){return !!m&&!!UNIT_V2[m.uid]&&!!V2_SPEC[m.uid]&&!m.xship;}
function v2calm(){return typeof cfxCalm==='function'&&cfxCalm();}
function v2lod(){return ss(V2_LOD[0],V2_LOD[1],camera.position.z);}
var V2_SZ=[.54,.6,.4,1.8];
function v2sc(){var z=Math.max(.005,camera.position.z-1);return Math.min(V2_SZ[3],Math.max(V2_SZ[2],V2_SZ[0]*Math.pow(z,-V2_SZ[1])));}
function v2Ang(a,b){var d=b-a;while(d>Math.PI)d-=6.2831853;while(d<-Math.PI)d+=6.2831853;return d;}
function v2St(m){return m._v2st||(m._v2st={h:-Math.PI/2,t:-Math.PI/2,aim:0,aimUntil:0,nd:0,ns:0,nc:0,bk:0,os:0,mvT:0,pl:null});}
var v2v=new THREE.Vector3();
function v2P(lon,lat){
  var DR=.017453293,lo=lon*DR,la=lat*DR,cl=Math.cos(la);
  v2v.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
  if(v2v.z<=1/camera.position.z+.02)return null;
  v2v.project(camera);return[(v2v.x*.5+.5)*window.innerWidth,(-v2v.y*.5+.5)*window.innerHeight];
}
(function(){
  var d=document.createElementNS('http://www.w3.org/2000/svg','svg');d.setAttribute('width','0');d.setAttribute('height','0');d.style.position='absolute';
  function g(id,a,b){return '<linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';}
  d.innerHTML='<defs>'+g('v2H','#8d9e66','#4a5836')+g('v2T','#9aab72','#56663d')+g('v2G','#6a7552','#2c3223')+
    g('v2NH','#9aa9b6','#5b6b7b')+g('v2NT','#b3c0cb','#74838f')+g('v2AH','#c4cbd1','#838c96')+g('v2AT','#d3d9de','#929ba4')+
    '<radialGradient id="v2F"><stop offset="0" stop-color="#fff2b0" stop-opacity=".95"/><stop offset=".4" stop-color="#ff9a3c" stop-opacity=".8"/><stop offset="1" stop-color="#ff5a1c" stop-opacity="0"/></radialGradient></defs>';
  document.body.appendChild(d);
})();
var V2_PAL={hull:'url(#v2H)',deck:'#3d482f',edge:'#1d2218',glac:'#b6c78a',trk:'#1b1d18',tread:'#737a68',dark:'#2a3322',tur:'url(#v2T)',gun:'url(#v2G)',glass:'#9fd0e8',tc:'var(--tc)',cloth:'#6b7a4a'};
var V2_PAL_SF=Object.assign({},V2_PAL,{cloth:'#2f3629',dark:'#1d2219'});
var V2_PAL_N={hull:'url(#v2NH)',deck:'#62727f',edge:'#18222b',glac:'#dbe6ee',trk:'#26303a',tread:'#8a98a6',dark:'#2c3743',tur:'url(#v2NT)',gun:'#46535f',glass:'#a6d6ee',tc:'var(--tc)',cloth:'#000'};
var V2_PAL_A={hull:'url(#v2AH)',deck:'#7a838d',edge:'#262b31',glac:'#eef2f5',trk:'#2d3238',tread:'#9aa3ac',dark:'#3a4048',tur:'url(#v2AT)',gun:'#4c535b',glass:'#8ccbe8',tc:'var(--tc)',cloth:'#000'};
var V2_DEAD={hull:'#3a3a35',deck:'#1d1d1a',edge:'#0c0c0a',glac:'#55554e',trk:'#111110',tread:'#2a2a27',dark:'#151513',tur:'#2f2f2b',gun:'#1b1b19',glass:'#1a1a18',tc:'var(--tc)',cloth:'#262622'};
var V2_SHD=(function(){var o={};Object.keys(V2_DEAD).forEach(function(k){o[k]='#000';});return o;})();
var V2_PALS={g:V2_PAL,sf:V2_PAL_SF,n:V2_PAL_N,a:V2_PAL_A};
function v2K(p){var e=p.edge;return{
  R:function(x,y,w,h,f,rx){return '<rect x="'+x+'" y="'+y+'" width="'+w+'" height="'+h+'"'+(rx?' rx="'+rx+'"':'')+' fill="'+f+'" stroke="'+e+'" stroke-width=".55"/>';},
  P:function(d,f){return '<path d="'+d+'" fill="'+f+'" stroke="'+e+'" stroke-width=".7" stroke-linejoin="round"/>';},
  C:function(x,y,r,f){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="'+f+'" stroke="'+e+'" stroke-width=".5"/>';},
  E:function(x,y,rx,ry,f){return '<ellipse cx="'+x+'" cy="'+y+'" rx="'+rx+'" ry="'+ry+'" fill="'+f+'" stroke="'+e+'" stroke-width=".5"/>';},
  L:function(d,w){return '<path d="'+d+'" fill="none" stroke="'+e+'" stroke-width="'+(w||.6)+'"/>';}};}
function v2Pg(a){return 'M'+a.map(function(q){return q[0]+' '+q[1];}).join('L')+'Z';}
function v2Mr(a){return a.map(function(q){return [q[0],-q[1]];}).reverse();}
function v2Pair(k,a,f){return k.P(v2Pg(a),f)+k.P(v2Pg(v2Mr(a)),f);}
function v2Sc(s,x){return '<g transform="scale('+s+')">'+x+'</g>';}
function v2TrackSvg(y,p,live){return '<rect x="-17.5" y="'+y+'" width="35" height="6.4" rx="2.8" fill="'+p.trk+'" stroke="#080908" stroke-width=".6"/><path'+(live?' class="trk"':'')+' d="M-15.5 '+(y+3.2)+'H15.5" fill="none" stroke="'+p.tread+'" stroke-width="3.8" stroke-dasharray="1.7 1.5"/>';}
function v2HullSvg(p,live){
  var L='',i;for(i=0;i<4;i++)L+='M'+(-13+i*2.4)+' -4.6v9.2';
  return '<rect x="-18.5" y="-13" width="37" height="26" rx="6.5" fill="#000" opacity=".2"/>'+v2TrackSvg(-12.6,p,live)+v2TrackSvg(6.2,p,live)+
    '<path d="M-16 -7.7H11L17 -3.7V3.7L11 7.7H-16Z" fill="'+p.hull+'" stroke="'+p.edge+'" stroke-width=".8" stroke-linejoin="round"/>'+
    '<path d="M11 -7.7L17 -3.7V3.7L11 7.7Z" fill="'+p.glac+'" opacity=".45"/>'+
    '<rect x="-14.6" y="-5.8" width="10.4" height="11.6" rx="1" fill="'+p.deck+'" stroke="'+p.edge+'" stroke-width=".5"/><path d="'+L+'" stroke="'+p.edge+'" stroke-width=".6" fill="none"/>'+
    '<rect x="12.2" y="-1.7" width="3.4" height="3.4" rx=".8" fill="'+p.dark+'"/>'+
    '<rect x="-16.2" y="-7.7" width="2.2" height="15.4" fill="'+p.tc+'" stroke="'+p.edge+'" stroke-width=".4"/>';
}
function v2TurSvg(p,gun,len){
  len=len||16;
  return (gun?'<g class="gun"><rect x="5" y="-2.1" width="6.5" height="4.2" rx="1" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".5"/><rect x="9" y="-1.3" width="'+len+'" height="2.6" rx=".8" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".5"/><rect x="'+(5.2+len)+'" y="-1.9" width="3.8" height="3.8" rx=".8" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".4"/></g>':'')+
    '<path d="M-9.5 -6.4L2 -7.4L9.2 -4.4L10.8 0L9.2 4.4L2 7.4L-9.5 6.4L-11.4 0Z" fill="'+p.tur+'" stroke="'+p.edge+'" stroke-width=".8" stroke-linejoin="round"/>'+
    '<path d="M2 -7.4L9.2 -4.4L10.8 0L9.2 4.4L2 7.4Z" fill="#fff" opacity=".1"/>'+
    '<circle cx="-3.4" cy="-2.7" r="2.3" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".6"/><circle cx="-3.6" cy="3" r="1.9" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".6"/>'+
    '<rect x="3.2" y="-5.6" width="3" height="2.7" rx=".6" fill="'+p.dark+'"/><path d="M-8.4 3.6L-13 8.4" stroke="'+p.edge+'" stroke-width=".7"/>'+
    '<circle cx="-7.4" cy="0" r="1.7" fill="'+p.tc+'" stroke="'+p.edge+'" stroke-width=".5"/>';
}
function v2HullLight(p,l){return v2Sc(.84,v2HullSvg(p,l));}
function v2TurLight(p,l){return v2Sc(.82,v2TurSvg(p,true,10));}
function v2HullTD(p,l){var k=v2K(p);return v2Sc(.9,v2HullSvg(p,l))+k.P('M-12 -6.4H8L14.5 -3.4V3.4L8 6.4H-12Z',p.tur)+k.R(-9,-3.6,7,7.2,p.dark,1.4)+k.R(-13.4,-6.4,1.8,12.8,p.tc);}
function v2TurTD(p){var k=v2K(p);return '<g class="gun"><rect x="9" y="-1.4" width="21" height="2.8" rx=".8" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".5"/><rect x="27" y="-2" width="4.4" height="4" rx=".8" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".4"/></g>'+k.R(5,-3.2,6,6.4,p.dark,1.2)+k.C(-3,-2,1.8,p.dark);}
function v2HullMech(p,l){var k=v2K(p);return v2Sc(.9,v2HullSvg(p,l))+k.C(-9,-2.8,1.8,p.dark)+k.C(-9,2.8,1.8,p.dark)+k.L('M-14.6 -4.6V4.6',.7);}
function v2TurMech(p){var k=v2K(p);return '<g class="gun"><rect x="5" y="-.9" width="10" height="1.8" rx=".5" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".45"/></g>'+k.R(-3.6,-6.2,6.8,2.4,p.dark,.6)+k.P('M-5.5 -4L3 -4.4L6.2 -2.4V2.4L3 4.4L-5.5 4Z',p.tur)+k.C(-2,0,1.5,p.dark);}
function v2HullHow(p,l){return v2Sc(.95,v2HullSvg(p,l));}
function v2TurHow(p){var k=v2K(p);return '<g class="gun"><rect x="3" y="-2.6" width="7" height="5.2" rx="1" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".5"/><rect x="8" y="-1.6" width="21" height="3.2" rx=".8" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".5"/><rect x="26.4" y="-2.5" width="4.2" height="5" rx=".8" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".4"/></g>'+
  k.P('M-12 -8L4 -8.6L9.4 -5.4V5.4L4 8.6L-12 8Z',p.tur)+k.C(-5,-3.6,2,p.dark)+k.C(-5,3.6,2,p.dark)+k.R(-12,-8,2,16,p.tc)+k.L('M2 -8.4V8.4',.6);}
function v2Wh(p,live,x,y){return '<rect x="'+x+'" y="'+y+'" width="7" height="3.6" rx="1.7" fill="'+p.trk+'" stroke="#080908" stroke-width=".5"/><path'+(live?' class="wh"':'')+' d="M'+(x+1)+' '+(y+1.8)+'H'+(x+6)+'" fill="none" stroke="'+p.tread+'" stroke-width="2" stroke-dasharray="1.2 1.1"/>';}
function v2Truck(p,l,xs,cab){
  var k=v2K(p),s='',x0=xs[0]-1.5,xe=cab-1.5;
  xs.forEach(function(x){s+=v2Wh(p,l,x,-11.6)+v2Wh(p,l,x,8);});
  return '<rect x="'+(x0-1)+'" y="-12.4" width="'+(cab-x0+10)+'" height="24.8" rx="5" fill="#000" opacity=".16"/>'+s+
    k.P('M'+x0+' -7.2H'+xe+'L'+(xe+3)+' -6V6L'+xe+' 7.2H'+x0+'Z',p.hull)+
    k.P('M'+cab+' -6.4H'+(cab+6)+'L'+(cab+8.6)+' -4V4L'+(cab+6)+' 6.4H'+cab+'Z',p.tur)+k.R(cab+5.4,-4.8,2.2,9.6,p.glass,.6)+k.R(x0,-7.2,2,14.4,p.tc);
}
function v2HullRecon(p,l){
  var k=v2K(p);
  return '<rect x="-17" y="-12" width="34" height="24" rx="5" fill="#000" opacity=".16"/>'+v2Wh(p,l,-12.5,-10.4)+v2Wh(p,l,-12.5,6.8)+v2Wh(p,l,5.5,-10.4)+v2Wh(p,l,5.5,6.8)+
    k.P('M-15.5 -6.6H8L15 -3.6V3.6L8 6.6H-15.5Z',p.hull)+k.P('M7.5 -5.2L12 -2.8V2.8L7.5 5.2Z',p.glass)+k.R(-13,-4.4,9,8.8,p.deck,1)+k.R(-15.5,-6.6,2,13.2,p.tc)+k.L('M-9 -6.6V-9.6M-9 6.6V9.6',.5);
}
function v2TurRecon(p){var k=v2K(p);return '<g class="gun"><rect x="2" y="-.8" width="9" height="1.6" rx=".5" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".45"/></g>'+k.C(-1,0,4.6,p.tur)+k.R(-5.5,-3.4,3,2.4,p.dark,.5)+k.L('M-5 3.6L-9 6.6',.7);}
function v2HullMLRS(p,l){return v2Truck(p,l,[-14,-4,6],9);}
function v2TurMLRS(p){var k=v2K(p),s='',i;for(i=0;i<3;i++)s+=k.R(-13,-6.6+i*4.5,19,3.6,p.gun,1.2)+k.C(6.2,-4.8+i*4.5,1.5,p.dark);
  return k.C(-3,0,6.4,p.dark)+k.R(-14,-8.2,23,16.4,p.deck,1.4)+'<g class="gun">'+s+'</g>'+k.R(-14,-8.2,2.2,16.4,p.tc);}
function v2HullAD(p,l){return v2Truck(p,l,[-14,-4,6],9);}
function v2TurAD(p){var k=v2K(p),s='',i;for(i=0;i<4;i++)s+=k.R(-8,-8+i*4.2,19,3.2,p.gun,1)+k.P('M11 '+(-8+i*4.2)+'L14 '+(-6.4+i*4.2)+'L11 '+(-4.8+i*4.2)+'Z',p.glac);
  return k.C(-3,0,6.8,p.dark)+k.R(-11,-9.2,22,18.4,p.deck,1.4)+'<g class="gun">'+s+'</g>'+k.R(-11,-9.2,2,18.4,p.tc)+
    '<g class="rad" style="transform-origin:-8px 0px"><rect x="-8.8" y="-5.6" width="1.8" height="11.2" rx=".6" fill="'+p.glac+'" stroke="'+p.edge+'" stroke-width=".4"/><path d="M-8 0H-3" stroke="'+p.edge+'" stroke-width=".5"/></g>'+k.C(-8,0,1.2,p.dark);}
function v2HullML(p,l){return v2Truck(p,l,[-17,-9,-1,7],11);}
function v2TurML(p){var k=v2K(p);
  return k.R(-17,-7,26,14,p.dark,2)+'<g class="gun">'+k.R(-19,-4.8,36,9.6,p.tur,3.4)+k.L('M-12 -4.8V4.8M-6 -4.8V4.8M0 -4.8V4.8M6 -4.8V4.8',.5)+k.R(-6,-4.8,2.6,9.6,p.tc)+
    k.P('M17 -4.8Q24 0 17 4.8Z',p.glac)+k.R(-19,-3,2,6,p.dark)+'</g>';}
function v2Man(p,x,y,ph){
  var k=v2K(p);
  return '<g transform="translate('+x+' '+y+')"><g class="sw'+(ph?' b':'')+'">'+k.R(-4,-2,2.6,4,p.tc,.8)+k.E(0,0,2.3,4.6,p.cloth)+k.C(.8,0,2.1,p.dark)+'<rect x="1.8" y="1.4" width="9" height="1.3" rx=".5" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".35"/></g></g>';
}
function v2HullInf(p){return v2Man(p,5,0,0)+v2Man(p,-5,-8,1)+v2Man(p,-5,8,1);}
function v2HullAA(p){var k=v2K(p);return k.L('M-15 -7L-10 0L-15 7',1.1)+k.L('M-12 -5L-8 0L-12 5',.6)+v2Man(p,5,0,0)+v2Man(p,-4,-8,1)+v2Man(p,-4,8,1);}
function v2HullSF(p){var k=v2K(p);return v2Man(p,6,-4.5,0)+v2Man(p,-5,5,1)+k.P('M-12 -9L-10.6 -6.6L-8 -6.2L-9.9 -4.4L-9.4 -1.8L-12 -3L-14.6 -1.8L-14.1 -4.4L-16 -6.2L-13.4 -6.6Z',p.tc);}
function v2Rot(p,live,len,blades,cx){
  var s='',i;for(i=0;i<blades;i++)s+='<rect x="'+(-len)+'" y="-.8" width="'+(len*2)+'" height="1.6" rx=".6" fill="'+p.dark+'" opacity=".92" transform="rotate('+(i*180/blades)+')"/>';
  return '<g'+(live?' class="rot"':'')+' style="transform-origin:'+(cx||0)+'px 0px"><circle r="'+len+'" fill="'+p.glac+'" opacity=".12"/>'+s+'<circle r="2.1" fill="'+p.dark+'" stroke="'+p.edge+'" stroke-width=".5"/></g>';
}
function v2HullRH(p,l){
  var k=v2K(p);
  return k.R(-20,-1,14,2,p.hull,.8)+k.P('M-20 -1L-22.4 -4.6L-18.4 -4.6L-15.4 -1Z',p.hull)+'<g'+(l?' class="rot"':'')+' style="transform-origin:-20.4px 0px"><rect x="-20.8" y="-3.2" width=".9" height="6.4" fill="'+p.dark+'"/></g>'+
    k.L('M-7 -6.4H8M-7 6.4H8M-3 -6.4V-4M-3 6.4V4M5 -6.4V-4M5 6.4V4',.9)+
    k.P('M11 0Q10 -4.5 3 -4.8L-7 -3.7L-9.4 0L-7 3.7L3 4.8Q10 4.5 11 0Z',p.hull)+k.P('M10 0Q9.2 -3.3 4.4 -3.8L3.4 0L4.4 3.8Q9.2 3.3 10 0Z',p.glass)+k.C(10.4,0,1.8,p.dark)+k.R(-9.8,-3.7,2,7.4,p.tc)+
    v2Rot(p,l,21,2,0);
}
function v2HullAH(p,l){
  var k=v2K(p);
  return k.R(-21,-.9,13,1.8,p.hull,.7)+k.P('M-20 -.9L-22.6 -4.4L-19.2 -4.4L-16.8 -.9Z',p.hull)+'<g'+(l?' class="rot"':'')+' style="transform-origin:-20.8px 0px"><rect x="-21.2" y="-3" width=".9" height="6" fill="'+p.dark+'"/></g>'+
    k.R(-2.4,-10.4,5,20.8,p.hull,1)+k.R(-1.6,-11,5.4,2.8,p.dark,.8)+k.R(-1.6,8.2,5.4,2.8,p.dark,.8)+k.R(2.6,-10.4,1.8,1.2,p.glac)+k.R(2.6,9.2,1.8,1.2,p.glac)+
    k.P('M14 0Q13 -3.1 5 -3.5L-8 -3.1L-10 0L-8 3.1L5 3.5Q13 3.1 14 0Z',p.hull)+
    k.P('M12.4 0Q11.6 -2 8.4 -2.2L7.2 0L8.4 2.2Q11.6 2 12.4 0Z',p.glass)+k.P('M5.8 -2.3L1.6 -2.7L0 0L1.6 2.7L5.8 2.3Z',p.glass)+
    k.R(13.4,-.5,5,1,p.dark,.4)+k.R(-9.4,-3,2,6,p.tc)+v2Rot(p,l,21,4,0);
}
function v2HullFighter(p){
  var k=v2K(p);
  return v2Pair(k,[[10,-2.4],[-6,-17.5],[-10.5,-17.5],[-9.5,-3]],p.hull)+v2Pair(k,[[-12,-2.8],[-18.5,-8.8],[-21,-8.8],[-19.4,-2.6]],p.hull)+
    k.P('M23.5 0L17 -1.8L6 -2.9L-14 -3L-20 -2.1L-20 2.1L-14 3L6 2.9L17 1.8Z',p.tur)+k.R(5,-4,6,1.5,p.dark,.5)+k.R(5,2.5,6,1.5,p.dark,.5)+k.E(11,0,4.2,1.5,p.glass)+
    k.R(-21,-2.4,2.2,1.9,p.dark,.4)+k.R(-21,.5,2.2,1.9,p.dark,.4)+k.R(-10.5,-17.5,4,1.3,p.tc)+k.R(-10.5,16.2,4,1.3,p.tc)+k.L('M18 0H-12',.4);
}
function v2HullGS(p){
  var k=v2K(p);
  return v2Pair(k,[[6,-2.6],[3,-20.5],[-3,-20.5],[-4.5,-2.8]],p.hull)+v2Pair(k,[[-15,-3],[-17,-11.5],[-22,-11.5],[-20,-3]],p.hull)+
    k.E(-12,-5.6,6.6,2.4,p.tur)+k.E(-12,5.6,6.6,2.4,p.tur)+k.C(-18.4,-5.6,1.5,p.dark)+k.C(-18.4,5.6,1.5,p.dark)+
    k.P('M21.5 0L17 -2.3L5 -2.9L-10 -2.7L-19 -1.5L-19 1.5L-10 2.7L5 2.9L17 2.3Z',p.hull)+k.E(12,0,3.8,1.7,p.glass)+k.R(20.4,-.5,3.2,1,p.dark,.3)+
    k.R(-1.6,-10,3.6,1.9,p.dark,.5)+k.R(-1.6,8.1,3.6,1.9,p.dark,.5)+k.R(-1.6,-15,3.6,1.9,p.dark,.5)+k.R(-1.6,13.1,3.6,1.9,p.dark,.5)+k.R(-3,-20.5,6,1.3,p.tc)+k.R(-3,19.2,6,1.3,p.tc);
}
function v2HullBomber(p){return v2Sc(.9,v2HullBomber0(p));}
function v2HullBomber0(p){
  var k=v2K(p),s='';
  [[2,8.6],[-1.5,14.6]].forEach(function(q){s+=k.E(q[0],-q[1],4.6,1.8,p.dark)+k.E(q[0],q[1],4.6,1.8,p.dark);});
  return v2Pair(k,[[-20,-1.6],[-22.5,-9],[-25,-9],[-24,-1.6]],p.hull)+v2Pair(k,[[8,-1.6],[-4,-24.4],[-9,-24.4],[-15,-2]],p.hull)+s+
    k.P('M26 0L22 -1.7L-22 -1.9L-26 0L-22 1.9L22 1.7Z',p.tur)+k.E(18,0,3.4,1.2,p.glass)+k.R(-9,-24.4,5,1.3,p.tc)+k.R(-9,23.1,5,1.3,p.tc)+k.L('M-8 0H16',.4);
}
function v2HullUAV(p,l,armed){
  var k=v2K(p),s='';
  if(armed)s=k.R(-.8,-9.4,2.6,1.2,p.dark,.4)+k.R(-.8,8.2,2.6,1.2,p.dark,.4)+k.R(-.8,-14.4,2.6,1.2,p.dark,.4)+k.R(-.8,13.2,2.6,1.2,p.dark,.4);
  return v2Pair(k,[[4,-1.7],[1.8,-23],[-1.8,-23],[-3.6,-1.7]],p.hull)+s+v2Pair(k,[[-12,-1],[-19,-8.2],[-21.6,-7.2],[-16.6,-.5]],p.hull)+
    k.P('M19.5 0Q17.4 -2.1 11 -2.3L-13 -1.4L-17 0L-13 1.4L11 2.3Q17.4 2.1 19.5 0Z',p.tur)+k.C(14,0,2.3,p.dark)+k.R(-23,-.7,2,1.4,p.dark,.3)+
    '<g'+(l?' class="rot"':'')+' style="transform-origin:-23.4px 0px"><rect x="-23.8" y="-4" width=".9" height="8" fill="'+p.dark+'"/></g>'+k.R(-1.8,-23,3.6,1.1,p.tc)+k.R(-1.8,21.9,3.6,1.1,p.tc);
}
function v2HullUAVA(p,l){return v2HullUAV(p,l,true);}
function v2HullUAVU(p,l){return v2Sc(.92,v2HullUAV(p,l,false))+v2K(p).C(8,0,1.5,p.glass);}
function v2HullFrigate(p){
  var k=v2K(p);
  return k.P('M24 0L18 -4.8L-18 -5.4L-23.5 -4.2L-23.5 4.2L-18 5.4L18 4.8Z',p.hull)+k.P('M20 0L16 -3.2L-18.5 -3.8L-21 -2.6L-21 2.6L-18.5 3.8L16 3.2Z',p.deck)+
    k.C(-15.5,0,3.4,p.dark)+k.L('M-17.5 -1.6V1.6M-13.5 -1.6V1.6M-17.5 0H-13.5',.6)+k.P('M-6 -3.4H7L9.6 -1.8V1.8L7 3.4H-6Z',p.tur)+k.R(6,-2.6,1.6,5.2,p.glass,.4)+
    k.R(-11.4,-2.2,4.4,4.4,p.dark,1)+k.R(10.4,-1.9,2.4,1.8,p.glac,.3)+k.R(10.4,.1,2.4,1.8,p.glac,.3)+k.C(0,0,1.3,p.dark)+k.L('M0 0V-5',.5)+k.R(-23.5,-4.2,2.2,8.4,p.tc);
}
function v2TurFrigate(p){var k=v2K(p);return '<g class="gun"><rect x="15" y="-.8" width="6" height="1.6" rx=".5" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".45"/></g>'+k.C(15,0,3.1,p.tur)+k.C(14.4,0,1,p.dark);}
function v2HullDestroyer(p){
  var k=v2K(p),s='',i;
  for(i=0;i<3;i++)s+=k.R(-23+i*2.7,-2.5,2.2,1.9,p.glac,.3)+k.R(-23+i*2.7,.6,2.2,1.9,p.glac,.3);
  return k.P('M25.5 0L19 -5.6L-19 -6.2L-25 -4.8L-25 4.8L-19 6.2L19 5.6Z',p.hull)+k.P('M21.5 0L17 -3.8L-19.5 -4.4L-22.5 -3L-22.5 3L-19.5 4.4L17 3.8Z',p.deck)+s+
    k.P('M-9 -4.2H8L11 -2.2V2.2L8 4.2H-9Z',p.tur)+k.R(-4.6,-2.6,10,5.2,p.hull,1)+k.R(4,-2.2,1.6,4.4,p.glass,.4)+k.R(-16,-2.8,4.6,5.6,p.dark,1)+k.R(-11.4,-2.2,2.6,4.4,p.dark,.8)+
    k.C(0,0,1.4,p.dark)+k.L('M0 0V-5.4',.5)+k.C(-17.4,0,2.2,p.tur)+k.R(-23.4,-.7,6,1.4,p.gun,.4)+k.R(-25,-4.8,2.2,9.6,p.tc);
}
function v2TurDestroyer(p){var k=v2K(p);return '<g class="gun"><rect x="16" y="-.9" width="7" height="1.8" rx=".5" fill="'+p.gun+'" stroke="'+p.edge+'" stroke-width=".45"/></g>'+k.C(16,0,3.3,p.tur)+k.C(15.4,0,1.1,p.dark);}
function v2HullSub(p){
  var k=v2K(p);
  return v2Pair(k,[[-19,-2.4],[-24.6,-8.6],[-21.6,-8.6],[-15,-2.4]],p.dark)+v2Pair(k,[[7,-4.6],[9,-8.4],[11.4,-8.4],[11.6,-4.6]],p.dark)+
    k.P('M24 0Q22.4 -4.8 14 -5.2L-14 -5.2Q-23 -4 -25.4 -1.4L-25.4 1.4Q-23 4 -14 5.2L14 5.2Q22.4 4.8 24 0Z',p.hull)+k.L('M-21 0H20',.5)+k.R(-14.6,-5,2,10,p.tc)+
    k.R(2,-2.8,10,5.6,p.tur,2.4)+k.C(8,0,1,p.dark)+k.L('M5 0V-1M6 0H11',.4)+k.R(-26.6,-.8,1.6,1.6,p.dark,.4);
}
var V2_FR='<rect x="-8.5" y="-5.5" width="17" height="11" rx="1"/>',V2_XX='<path d="M-8.5 -5.5L8.5 5.5M8.5 -5.5L-8.5 5.5"/>',V2_OV='<ellipse rx="5.6" ry="3.2"/>',
    V2_AF='<path d="M-8.5 5.5V1A8.5 8 0 0 1 8.5 1V5.5Z"/>',V2_BT='<path d="M-6.5 -4.4L6.5 4.4V-4.4L-6.5 4.4Z"/>',
    V2_TX=function(t,y,fs){return '<text y="'+y+'"'+(fs?' style="font-size:'+fs+'px"':'')+'>'+t+'</text>';};
var V2_SPEC={
  tank:{k:'trk',pal:'g',hull:v2HullSvg,tur:function(p){return v2TurSvg(p,true);},mz:25,mzf:17,rear:15,fx:'gun',tr:9,sm:1,sym:V2_FR+V2_OV},
  light_tank:{k:'trk',pal:'g',hull:v2HullLight,tur:v2TurLight,mz:16.5,mzf:15,rear:13,fx:'gun',tr:11,sm:.8,kick:2,sym:V2_FR+'<ellipse rx="4" ry="2.4"/><circle cy="-9.2" r="1" fill="#fff" stroke="none"/>'},
  tank_destroyer:{k:'trk',pal:'g',hull:v2HullTD,tur:v2TurTD,mz:31,mzf:17,rear:14,fx:'gun',tr:8,sm:1.1,kick:3,fixed:1,sym:V2_FR+V2_OV+'<path d="M-8.5 5.5L0 -5.5L8.5 5.5"/>'},
  recon_vehicle:{k:'whl',pal:'g',hull:v2HullRecon,tur:v2TurRecon,mz:11,mzf:14,rear:15,fx:'gun',tr:13,sm:.3,kick:1.2,rc:2,sym:V2_FR+'<path d="M-8.5 5.5L8.5 -5.5"/><ellipse rx="3" ry="1.8"/>'},
  mechanized:{k:'trk',pal:'g',hull:v2HullMech,tur:v2TurMech,mz:15,mzf:15,rear:14,fx:'gun',tr:10,sm:.5,kick:1.4,rc:2.4,sym:V2_FR+V2_XX+V2_OV},
  infantry:{k:'inf',pal:'g',hull:v2HullInf,mz:12,mzf:15,rear:9,fx:'rifle',tr:14,fixed:1,sm:0,kick:.8,dust:[.5,.2],wf:5,wl:4500,sym:V2_FR+V2_XX},
  air_assault:{k:'inf',pal:'g',hull:v2HullAA,mz:12,mzf:15,rear:9,fx:'rifle',tr:14,fixed:1,sm:0,kick:.8,dust:[.5,.2],wf:5,wl:4500,sym:V2_FR+V2_XX+'<path d="M-6 8.4Q0 13.6 6 8.4"/>'},
  special_forces:{k:'inf',pal:'sf',hull:v2HullSF,mz:13,mzf:15,rear:9,fx:'rifle',tr:16,fixed:1,sm:0,kick:.8,dust:[.45,.18],wf:5,wl:4500,sym:V2_FR+'<text y="3.5" style="font-size:9.5px">SF</text>'},
  howitzer:{k:'trk',pal:'g',hull:v2HullHow,tur:v2TurHow,mz:30,mzf:17,rear:16,fx:'blast',tr:7,sm:2,kick:4,rc:6,sym:V2_FR+'<circle r="2.6" fill="#fff" stroke="none"/>'},
  mlrs:{k:'whl',pal:'g',hull:v2HullMLRS,tur:v2TurMLRS,piv:[-3,0],mz:8,mzf:15,rear:17,fx:'salvo',tr:8,sm:1,kick:2.4,rc:3,sym:V2_FR+'<circle r="2.6" fill="#fff" stroke="none"/><path d="M0 -2.6V-5.5"/>'},
  air_defense:{k:'whl',pal:'g',hull:v2HullAD,tur:v2TurAD,piv:[-3,0],mz:12,mzf:15,rear:17,fx:'sam',tr:8,sm:1,kick:1.6,rc:2.4,sym:V2_FR+'<path d="M-6.4 5.5A6.4 6.4 0 0 1 6.4 5.5"/>'},
  missile_launcher:{k:'whl',pal:'g',hull:v2HullML,tur:v2TurML,piv:[-2,0],mz:22,mzf:17,rear:20,fx:'tel',tr:6,sm:2,kick:3,sym:V2_FR+'<path d="M0 4.6V-4.2M-2.6 -1.8L0 -4.8L2.6 -1.8M-3 4.6H3"/>'},
  recon_heli:{k:'heli',pal:'a',hull:v2HullRH,sh:1,bank:.5,mz:13,mzf:15,rear:6,fx:'heli',tr:6,sm:.3,hp:6,dust:[1.1,.14],smk:-8,sym:V2_BT+V2_TX('R',11.4,7)},
  attack_heli:{k:'heli',pal:'a',hull:v2HullAH,sh:1,bank:.55,mz:18,mzf:15,rear:6,fx:'heli',rk:1,tr:6,sm:.4,hp:9,dust:[1.2,.16],smk:-8,sym:V2_BT+V2_TX('A',11.4,7)},
  fighter:{k:'jet',pal:'a',hull:v2HullFighter,sh:1,bank:1,mz:16,mzf:15,rear:20,fx:'air',tr:5,hp:9,trl:[-3.2,3.2],tx:21,smk:-14,sym:V2_AF+V2_TX('F',3.6,8.6)},
  ground_support:{k:'jet',pal:'a',hull:v2HullGS,sh:1,bank:.8,mz:16,mzf:15,rear:20,fx:'air',tr:4.5,hp:11,trl:[-5.6,5.6],tx:20,smk:-14,sym:V2_AF+V2_TX('A',3.6,8.6)},
  bomber:{k:'jet',pal:'a',hull:v2HullBomber,sh:1,bank:.6,mz:16,mzf:15,rear:22,fx:'air',tr:3,hp:0,trl:[-8.6,8.6,-14.6,14.6],tx:19,smk:-16,sym:V2_AF+V2_TX('B',3.6,8.6)},
  uav:{k:'jet',pal:'a',hull:v2HullUAVA,sh:1,bank:.9,mz:14,mzf:15,rear:20,fx:'air',tr:5,hp:11,trl:[],tx:0,smk:-12,sym:V2_AF+V2_TX('UA',3.6,7.2)},
  uav_unarmed:{k:'jet',pal:'a',hull:v2HullUAVU,sh:1,bank:.9,mz:14,mzf:15,rear:20,fx:'air',tr:5,hp:0,trl:[],tx:0,smk:-12,sym:V2_AF+V2_TX('U',3.6,8.6)},
  frigate:{k:'ship',pal:'n',hull:v2HullFrigate,tur:v2TurFrigate,piv:[15,0],mz:21,mzf:15,rear:20,bow:22,hw:5,fx:'ship',tr:3,sm:1.6,kick:1.2,rc:3,plate:'ci',wf:8,wl:7000,smk:-10,sym:'<circle r="8.2"/>'+V2_TX('FF',3,7.6)},
  destroyer:{k:'ship',pal:'n',hull:v2HullDestroyer,tur:v2TurDestroyer,piv:[16,0],mz:23,mzf:15,rear:22,bow:24,hw:5.6,fx:'ship',tr:2.6,sm:2,kick:1.4,rc:3.4,plate:'ci',wf:9,wl:7000,smk:-12,sym:'<circle r="8.2"/>'+V2_TX('DD',3,7.6)},
  submarine:{k:'sub',pal:'n',hull:v2HullSub,mz:22,mzf:15,rear:24,bow:23,hw:4.6,fx:'torp',tr:3,sm:0,plate:'ci',wf:0,wl:6000,smk:-6,sym:'<path d="M-8.5 -4H8.5A8.5 8.5 0 0 1 -8.5 -4Z"/>'}
};
function v2Pal(sp){return V2_PALS[sp.pal]||V2_PAL;}
var V2_FLAGS={TUR:{b:'#e30a17',x:'c'},USA:{h:['#b22234','#fff','#b22234','#fff','#b22234'],c:'#3c3b6e'},GBR:{h:['#012169','#fff','#c8102e','#fff','#012169']},FRA:{v:['#0055a4','#fff','#ef4135']},DEU:{h:['#000','#dd0000','#ffce00']},
  ITA:{v:['#009246','#fff','#ce2b37']},ESP:{h:['#aa151b','#f1bf00','#f1bf00','#aa151b']},RUS:{h:['#fff','#0039a6','#d52b1e']},UKR:{h:['#0057b7','#ffd700']},BLR:{h:['#c8313e','#c8313e','#4aa657']},POL:{h:['#fff','#dc143c']},
  NOR:{b:'#ba0c2f',x:'n'},SWE:{b:'#006aa7',x:'n',xc:'#fecc00'},FIN:{b:'#fff',x:'n',xc:'#003580'},DNK:{b:'#c8102e',x:'n',xc:'#fff'},NLD:{h:['#ae1c28','#fff','#21468b']},BEL:{v:['#000','#fdda24','#ef3340']},
  GRC:{h:['#0d5eaf','#fff','#0d5eaf','#fff','#0d5eaf']},ROU:{v:['#002b7f','#fcd116','#ce1126']},BGR:{h:['#fff','#00966e','#d62612']},HUN:{h:['#ce2939','#fff','#477050']},CZE:{h:['#fff','#d7141a'],c:'#11457e'},
  CHN:{b:'#de2910',x:'s'},JPN:{b:'#fff',x:'d',xc:'#bc002d'},KOR:{b:'#fff',x:'d',xc:'#cd2e3a'},PRK:{h:['#024fa2','#fff','#ed1c27','#ed1c27','#fff','#024fa2']},IND:{h:['#ff9933','#fff','#138808']},PAK:{b:'#01411c',x:'s'},
  IRN:{h:['#239f40','#fff','#da0000']},IRQ:{h:['#ce1126','#fff','#000']},ISR:{h:['#fff','#0038b8','#fff','#fff','#0038b8','#fff']},SAU:{b:'#006c35',x:'s'},EGY:{h:['#ce1126','#fff','#000']},SYR:{h:['#ce1126','#fff','#000']},
  AZE:{h:['#00b5e2','#ef3340','#509e2f']},ARM:{h:['#d90012','#0033a0','#f2a800']},GEO:{b:'#fff',x:'n',xc:'#ff0000'},CAN:{v:['#d52b1e','#fff','#fff','#d52b1e']},MEX:{v:['#006847','#fff','#ce1126']},BRA:{b:'#009c3b',x:'d',xc:'#ffdf00'},
  ARG:{h:['#74acdf','#fff','#74acdf']},AUS:{b:'#012169',x:'s'},LTU:{h:['#fdb913','#006a44','#c1272d']},LVA:{h:['#9e3039','#fff','#9e3039']},EST:{h:['#0072ce','#000','#fff']},SRB:{h:['#c6363c','#0c4076','#fff']},
  AUT:{h:['#ed2939','#fff','#ed2939']},CHE:{b:'#d52b1e',x:'n',xc:'#fff'},PRT:{v:['#006600','#006600','#ff0000','#ff0000','#ff0000']},KAZ:{b:'#00afca',x:'s'},ZAF:{h:['#de3831','#fff','#002395']}};
function v2Flag(own){
  var c=WORLD.c[own],k=c&&c.k||'',f=V2_FLAGS[k],W=20,H=13,r='';
  if(!f)return '<span class="v2fl v2fl0">'+(k?k.slice(0,3):'?')+'</span>';
  if(f.b)r+='<rect width="20" height="13" fill="'+f.b+'"/>';
  if(f.h){var n=f.h.length;f.h.forEach(function(col,i){r+='<rect y="'+(i*H/n)+'" width="20" height="'+(H/n+.2)+'" fill="'+col+'"/>';});}
  if(f.v){var m=f.v.length;f.v.forEach(function(col,i){r+='<rect x="'+(i*W/m)+'" width="'+(W/m+.2)+'" height="13" fill="'+col+'"/>';});}
  if(f.c)r+='<rect width="9" height="'+(f.h&&f.h.length===5?7:13)+'" fill="'+f.c+'"/>';
  if(f.x==='n')r+='<rect x="5" width="3.4" height="13" fill="'+(f.xc||'#fff')+'"/><rect y="4.8" width="20" height="3.4" fill="'+(f.xc||'#fff')+'"/>';
  if(f.x==='d')r+='<circle cx="10" cy="6.5" r="3.6" fill="'+(f.xc||'#ffdf00')+'"/>';
  if(f.x==='c')r+='<circle cx="9" cy="6.5" r="3.6" fill="#fff"/><circle cx="10" cy="6.5" r="2.9" fill="#e30a17"/>';
  if(f.x==='s')r+='<circle cx="5" cy="4" r="2.2" fill="#ffde00"/>';
  return '<svg class="v2fl" viewBox="0 0 20 13" aria-hidden="true">'+r+'</svg>';
}
function v2Badge(m){
  var sp=V2_SPEC[m.uid],pal=v2Pal(sp),pc=Math.max(0,Math.min(100,100*m.hp/(m.max||1))),col=pc>60?'#6fe08a':pc>30?'#ffc24a':'#ff5a4d',p=pc.toFixed(1),cp=m.cp||1,vb=' viewBox="-26 -26 52 52" aria-hidden="true">';
  return '<div class="v2"><svg class="v2rg" viewBox="-32 -32 64 64" aria-hidden="true"><g transform="scale(1,'+ISO.K+')"><circle class="rb" r="21"/><circle class="ri" r="19.4"/>'+
      '<g transform="rotate(-90)"><circle class="at" r="25.5" pathLength="100"/><circle class="gh" r="25.5" pathLength="100" style="stroke-dasharray:'+p+' 100"/><circle class="hp" r="25.5" pathLength="100" style="stroke:'+col+';stroke-dasharray:'+p+' 100"/></g>'+
      '<g class="sl"><circle r="29.6"/></g></g></svg>'+
    '<svg class="v2far" viewBox="-32 -32 64 64" aria-hidden="true">'+(sp.plate==='ci'?'<circle class="pl" r="15.2"/>':'<path class="pl" d="M15.5 0L7.75 13.4H-7.75L-15.5 0L-7.75 -13.4H7.75Z"/>')+'<g class="sy2" transform="translate(-13.6 -10.2) scale(.85)">'+(UNIT_ICON[m.uid]||UNIT_ICON.infantry)+'</g></svg>'+
    '<div class="v2near">'+isoNear(m,sp,pal,vb)+'</div></div>'+
    '<div class="v2b"><div class="v2tag">'+v2Flag(m.own)+'<svg class="v2ti" viewBox="0 0 32 24" aria-hidden="true" fill="currentColor">'+(UNIT_ICON[m.uid]||UNIT_ICON.infantry)+'</svg>'+(cp>=2?'<b class="v2cnt">'+cp+'</b>':'')+'</div></div>';
}
var _v2ub=unitBadge;
unitBadge=function(m,extra){return v2ok(m)?v2Badge(m):_v2ub.apply(this,arguments);};
var _v2bl=bLabel;
bLabel=function(m){_v2bl.apply(this,arguments);if(v2ok(m))m.el.dataset.v2='1';else if(m.el.dataset.v2)delete m.el.dataset.v2;};

function v2Size(){
  var d=Math.min(window.devicePixelRatio||1,2),W=window.innerWidth,H=window.innerHeight;
  V2.dpr=d;V2.W=W;V2.H=H;V2.cv.width=Math.round(W*d);V2.cv.height=Math.round(H*d);
}
(function(){
  var cv=document.createElement('canvas');cv.id='v2fx';cv.setAttribute('aria-hidden','true');
  unitsEl.parentNode.insertBefore(cv,unitsEl);V2.cv=cv;V2.cx=cv.getContext('2d');
  window.addEventListener('resize',v2Size);v2Size();
})();
function v2Cap(){if(V2.parts.length>380)V2.parts.splice(0,V2.parts.length-380);}
function v2Els(m){
  var e=m._v2e;if(e&&e.root.isConnected&&m.el.contains(e.root))return e;
  var r=m.el.querySelector('.v2');if(!r){m._v2e=null;return null;}
  return m._v2e={root:r,near:r.querySelector('.v2near'),far:r.querySelector('.v2far'),kick:r.querySelector('.v2kick'),hull:r.querySelector('.v2hull'),tur:r.querySelector('.v2tur'),shd:r.querySelector('.v2shd'),gun:r.querySelector('.gun'),iH:r.querySelector('.isoH'),iHL:r.querySelector('.isoHL'),iS:r.querySelector('.isoS'),iP:r.querySelector('.isoP'),iT:r.querySelector('.isoT'),iTL:r.querySelector('.isoTL'),last:{}};
}
function v2VP(m){return m.vlon!=null?{lon:m.vlon,lat:m.vlat}:m;}
function v2Dir(m,vp){
  var w=(m.path&&m.path.length)?m.path[0]:m.dest;if(!w)return null;
  var dl=w.lon-vp.lon;if(dl>180)dl-=360;if(dl<-180)dl+=360;
  var dt=w.lat-vp.lat,n=Math.hypot(dl,dt);if(n<1e-6)return null;
  var k=Math.min(1,.3/n),A=v2P(vp.lon,vp.lat),B=v2P(vp.lon+dl*k,vp.lat+dt*k);if(!A||!B)return null;
  var dx=B[0]-A[0],dy=B[1]-A[1];if(dx*dx+dy*dy<1e-4)return null;return Math.atan2(dy,dx);
}
function v2Part(vp,o){o.lon=vp.lon;o.lat=vp.lat;if(o.t0==null)o.t0=performance.now();if(o.add==null)o.add=false;V2.parts.push(o);}
function v2Dust(m,vp,st,sc,sp){
  var cx=Math.cos(st.h),sy=Math.sin(st.h),back=sp.rear*sc,d=sp.dust||[1,.34],i,j,n=sp.k==='heli'?1:2;
  for(i=0;i<n;i++){j=(Math.random()-.5)*10*sc;
    v2Part(vp,{ox:isoV(st.h,-back,j)[0],oy:isoV(st.h,-back,j)[1],vx:-cx*7+(Math.random()-.5)*8,vy:-sy*7-4+(Math.random()-.5)*8,life:800+Math.random()*600,r0:2.5*sc*d[0],r1:(8+Math.random()*5)*sc*d[0],a:d[1],c:'178,160,124'});}
  v2Cap();
}
function v2Wake(vp,st,sc,sp){
  var cx=Math.cos(st.h),sy=Math.sin(st.h),px=-sy,py=cx,sub=sp.k==='sub',a=sub?.24:.52,hw=sp.hw*sc,bw=sp.bow*sc,rr=sp.rear*sc,s,j;
  for(s=-1;s<=1;s+=2){
    v2Part(vp,{ox:isoV(st.h,bw,s*hw*.7)[0],oy:isoV(st.h,bw,s*hw*.7)[1],vx:px*s*10+(Math.random()-.5)*4,vy:py*s*10+(Math.random()-.5)*4,life:1000+Math.random()*500,r0:1.5*sc,r1:(sub?3:4.6)*sc,a:a,c:'232,244,252'});
    j=(Math.random()-.5)*hw*.6;
    v2Part(vp,{ox:isoV(st.h,-rr*.8,s*hw*.35+j)[0],oy:isoV(st.h,-rr*.8,s*hw*.35+j)[1],vx:px*s*3,vy:py*s*3,life:1700+Math.random()*700,r0:2.2*sc,r1:(sub?5:8)*sc,a:a*.8,c:'226,240,250'});}
  if(sub&&Math.random()<.35)v2Part(vp,{ox:isoV(st.h,bw*.4,0)[0]+(Math.random()-.5)*8,oy:isoV(st.h,bw*.4,0)[1]+(Math.random()-.5)*8,vx:0,vy:-6,life:900,r0:1*sc,r1:2*sc,a:.5,c:'235,248,255'});
  v2Cap();
}
function v2Contrail(vp,st,sc,sp){
  var cx=Math.cos(st.h),sy=Math.sin(st.h),px=-sy,py=cx;
  sp.trl.forEach(function(y){v2Part(vp,{ox:isoV(st.h,-sp.tx*sc,y*sc)[0],oy:isoV(st.h,-sp.tx*sc,y*sc)[1]-ISO.AIR*sc,vx:(Math.random()-.5)*2,vy:(Math.random()-.5)*2,life:2100+Math.random()*500,r0:1.9*sc,r1:4.4*sc,a:.4,c:'246,249,252'});});
  v2Cap();
}
function v2Smoke(m,vp,st,sc,pc,sp){
  var cx=Math.cos(st.h),sy=Math.sin(st.h),j=(Math.random()-.5)*8*sc,back=-(sp.smk!=null?sp.smk:-7),g=Math.round(38+Math.random()*34),dark=pc<25,air=sp.k==='jet'||sp.k==='heli';
  v2Part(vp,{ox:isoV(st.h,-back*sc,j)[0],oy:isoV(st.h,-back*sc,j)[1]-(air?ISO.AIR*sc:3),vx:(air?-cx*6:4)+(Math.random()-.5)*6,vy:(air?-sy*6:-(14+Math.random()*10)),life:1300+Math.random()*700,r0:3*sc,r1:(11+Math.random()*5)*sc,a:dark?.62:.48,c:g+','+g+','+(g+4)});
  if(dark&&Math.random()<.55)v2Part(vp,{ox:isoV(st.h,-back*.7*sc,j)[0],oy:isoV(st.h,-back*.7*sc,j)[1]-(air?ISO.AIR*sc:2),vx:(Math.random()-.5)*8,vy:-(20+Math.random()*18),life:320+Math.random()*260,r0:2.6*sc,r1:.4*sc,a:.95,c:'255,150,50',add:true});
  v2Cap();
}
function v2Flash(vp,ox,oy,r,life,t0){v2Part(vp,{ox:ox,oy:oy,vx:0,vy:0,t0:t0,life:life||150,r0:r,r1:r*.35,a:.95,c:'255,205,120',add:true});}
function v2Ring(vp,sc,n,spd,a){
  var i,an;for(i=0;i<n;i++){an=i/n*6.2832+Math.random()*.5;v2Part(vp,{ox:Math.cos(an)*8*sc,oy:Math.sin(an)*8*sc*ISO.K,vx:Math.cos(an)*spd,vy:Math.sin(an)*spd*ISO.K,life:700+Math.random()*400,r0:3*sc,r1:(9+Math.random()*4)*sc,a:a||.34,c:'178,160,124'});}
  v2Cap();
}
function v2DrawTrail(tr,now,cx){
  var t=now-tr.t0;if(t<0)return;
  var A=v2P(tr.A.lon,tr.A.lat),B=v2P(tr.B.lon,tr.B.lat);if(!A||!B)return;
  var dx=B[0]-A[0],dy=B[1]-A[1],dist=Math.hypot(dx,dy);if(dist<24||dist>900)return;
  var ux=dx/dist,uy=dy/dist,off=tr.off||0,sx=A[0]+ux*tr.mz-uy*off,sy=A[1]+uy*tr.mz+ux*off-(tr.my||0),ex=B[0]-uy*off*.15,ey=B[1]+ux*off*.15,vx=ex-sx,vy=ey-sy,L=Math.hypot(vx,vy);if(L<6)return;
  ux=vx/L;uy=vy/L;
  var fl=tr.tp?Math.min(1100,260+L*1.6):tr.rk?Math.min(320,110+L*.5):Math.min(240,70+L*.5),hk=Math.min(1,t/fl),
      fade=t<fl*.6?1:Math.max(0,1-(t-fl*.6)/(tr.dur-fl*.6)),hx=sx+ux*L*hk,hy=sy+uy*L*hk;
  cx.lineCap='round';
  if(tr.tp){cx.setLineDash([2,4]);cx.strokeStyle='rgba(225,242,252,'+(.75*fade).toFixed(3)+')';cx.lineWidth=2;cx.beginPath();cx.moveTo(sx,sy);cx.lineTo(hx,hy);cx.stroke();cx.setLineDash([]);
    if(hk<1){cx.fillStyle='rgba(255,255,255,.9)';cx.beginPath();cx.arc(hx,hy,2.2,0,6.2832);cx.fill();}return;}
  cx.strokeStyle='rgba(205,205,210,'+((tr.rk?.5:.34)*fade*(tr.sm==null?1:tr.sm)).toFixed(3)+')';cx.lineWidth=(tr.rk?3:2)+3*(1-fade);
  cx.beginPath();cx.moveTo(sx,sy);cx.lineTo(hx,hy);cx.stroke();
  if(hk<1){var tl=Math.max(0,hk-(tr.rk?.5:.35)),tx=sx+ux*L*tl,ty=sy+uy*L*tl,g=cx.createLinearGradient(tx,ty,hx,hy);
    g.addColorStop(0,'rgba(255,170,70,0)');g.addColorStop(1,'rgba(255,214,130,.9)');cx.strokeStyle=g;cx.lineWidth=tr.rk?3.2:2.4;cx.beginPath();cx.moveTo(tx,ty);cx.lineTo(hx,hy);cx.stroke();}
}
function v2Draw(now){
  var cx=V2.cx;if(!cx)return;
  if(!V2.parts.length&&!V2.trails.length){if(V2.drawn){cx.setTransform(1,0,0,1,0,0);cx.clearRect(0,0,V2.cv.width,V2.cv.height);V2.drawn=false;}return;}
  cx.setTransform(V2.dpr,0,0,V2.dpr,0,0);cx.clearRect(0,0,V2.W,V2.H);V2.drawn=true;
  if(camera.position.z>UNIT_ICON_ZOOM){V2.parts.length=0;V2.trails.length=0;return;}
  cx.globalCompositeOperation='source-over';
  V2.trails=V2.trails.filter(function(t){return now-t.t0<t.dur;});V2.trails.forEach(function(t){v2DrawTrail(t,now,cx);});
  V2.parts=V2.parts.filter(function(p){return now-p.t0<p.life;});
  V2.parts.forEach(function(p){
    var k=(now-p.t0)/p.life;if(k<0)return;
    var P=v2P(p.lon,p.lat);if(!P)return;
    var t=(now-p.t0)/1000,x=P[0]+p.ox+p.vx*t,y=P[1]+p.oy+p.vy*t,r=Math.max(.1,p.r0+(p.r1-p.r0)*(1-(1-k)*(1-k))),a=p.a*(1-k)*Math.min(1,k/.12),
        gr=cx.createRadialGradient(x,y,0,x,y,r);
    gr.addColorStop(0,'rgba('+p.c+','+a.toFixed(3)+')');gr.addColorStop(.6,'rgba('+p.c+','+(a*.7).toFixed(3)+')');gr.addColorStop(1,'rgba('+p.c+',0)');
    cx.globalCompositeOperation=p.add?'lighter':'source-over';cx.fillStyle=gr;cx.beginPath();cx.arc(x,y,r,0,6.2832);cx.fill();
  });
  cx.globalCompositeOperation='source-over';
}
function v2Wreck(m){
  if(typeof unitsEl==='undefined'||!unitsEl)return;
  var sp=V2_SPEC[m.uid],st=m._v2st||{h:-Math.PI/2},cls=(/\b(me|al|en|ne)\b/.exec(m.el.className)||['','ne'])[1],g=isoG(st.h),gd=g*57.29578,el=document.createElement('div'),vp=v2VP(m),
      pv=sp.piv||[0,0],ca=Math.cos(g),sa=Math.sin(g),px=pv[0]*ca-pv[1]*sa,py=pv[0]*sa+pv[1]*ca,wf=sp.wf==null?12:sp.wf,hh=isoHH(sp),sink=sp.k==='ship'||sp.k==='sub',
      tur=sp.tur?'<g transform="translate('+(px+5).toFixed(1)+' '+(py-8).toFixed(1)+') rotate('+(gd+38).toFixed(1)+') translate('+(-pv[0])+' '+(-pv[1])+')">'+sp.tur(V2_DEAD,true)+'</g>':'';
  el.className='v2wreck '+cls;
  el.innerHTML='<svg viewBox="-32 -32 64 64" aria-hidden="true"><g transform="scale(1,'+ISO.K+')">'+(sink?'<circle r="22" fill="rgba(10,20,30,.4)"/>':'<circle r="20.5" fill="rgba(0,0,0,.45)"/>')+
    '<circle r="21" fill="none" stroke="var(--tc)" stroke-opacity=".5" stroke-width="1.6" stroke-dasharray="3 3"/></g>'+
    '<g transform="translate(0 '+(-hh)+')" filter="url(#'+isoFilter(hh,'#0b0b0a')+')"><g transform="scale(1,'+ISO.K+')"><g transform="rotate('+gd.toFixed(1)+')">'+sp.hull(V2_DEAD,false)+'</g>'+tur+'</g></g>'+
    (wf?'<g transform="translate(0 '+(-hh)+')"><circle class="wf" r="'+wf+'" fill="url(#v2F)"/></g>':'')+'</svg>';
  unitsEl.appendChild(el);
  V2.wrecks.push({el:el,lon:vp.lon,lat:vp.lat,t0:performance.now(),life:sp.wl||9000,ns:0,sink:sink,smoke:wf>0&&sp.k!=='inf'});
}
function v2WrecksFrame(now,sc,calm){
  V2.wrecks=V2.wrecks.filter(function(w){
    var t=now-w.t0;
    if(t>w.life){if(w.el.parentNode)w.el.parentNode.removeChild(w.el);return false;}
    var P=camera.position.z<=UNIT_ICON_ZOOM?v2P(w.lon,w.lat):null;
    if(!P){w.el.style.display='none';return true;}
    var k=t/w.life,op=(k<.62?1:1-(k-.62)/.38)*Math.min(1,Math.max(0,(t-220)/380)),fi=k<.5?1:Math.max(0,1-(k-.5)/.35),ws=w.sink?sc*(1-.2*k):sc;
    w.el.style.display='block';
    w.el.style.transform='translate('+P[0].toFixed(1)+'px,'+P[1].toFixed(1)+'px) translate(-50%,-50%) scale('+ws.toFixed(3)+')';
    w.el.style.opacity=op.toFixed(2);w.el.style.setProperty('--fi',fi.toFixed(2));
    if(!calm&&w.smoke&&now>w.ns&&k<.8&&t>300){w.ns=now+(k<.4?85:170);var g=Math.round(30+Math.random()*30);
      V2.parts.push({lon:w.lon,lat:w.lat,ox:(Math.random()-.5)*10*sc,oy:-3,vx:4+(Math.random()-.5)*6,vy:-(14+Math.random()*12),t0:now,life:1500+Math.random()*800,r0:4*sc,r1:(13+Math.random()*6)*sc,a:.6*(1-k),c:g+','+g+','+(g+3),add:false});v2Cap();}
    if(!calm&&w.sink&&now>w.ns&&k<.7){w.ns=now+260;V2.parts.push({lon:w.lon,lat:w.lat,ox:(Math.random()-.5)*20*sc,oy:(Math.random()-.5)*12*sc,vx:0,vy:-4,t0:now,life:1000,r0:1.5*sc,r1:4*sc,a:.45,c:'230,244,252',add:false});v2Cap();}
    return true;
  });
}

function v2Frame(){
  var now=performance.now(),dt=Math.min(.1,Math.max(0,(now-V2.t)/1000));V2.t=now;
  var calm=v2calm(),lod=v2lod(),sc=v2sc(),q=Math.round(sc*100),
      run=!(typeof tPaused!=='undefined'&&tPaused)&&!(typeof tOn!=='undefined'&&!tOn);
  if(camera.position.z<=UNIT_ICON_ZOOM)UNITS_ON.forEach(function(m){
    if(!m.vis||!v2ok(m))return;
    var sp=V2_SPEC[m.uid],e=v2Els(m);if(!e)return;
    var L=e.last,st=v2St(m),vp=v2VP(m),air=!!sp.sh&&isAirborne(m),orb=false,rate,bt=0;
    if(L.q!==q){L.q=q;m.el.style.setProperty('--sc',sc.toFixed(3));m.el.style.setProperty('--lod',lod.toFixed(2));
      e.near.style.opacity=1;e.near.style.display='';e.far.style.display='none';   }
    if(air!==L.air){L.air=air;e.root.classList.toggle('air',air);}
    var mv=!!m.dest&&run&&!cbStops(m);
    if(mv!==L.mv){L.mv=mv;e.root.classList.toggle('mv',mv);}
    var tg=mv?v2Dir(m,vp):null;
    if(mv)st.mvT=now;
    if(sp.sh&&air&&!m.dest&&m.vlon!=null){
      orb=true;
      if(st.pl){var A=v2P(st.pl[0],st.pl[1]),B=v2P(vp.lon,vp.lat);
        if(A&&B){var ox=B[0]-A[0],oy=B[1]-A[1];if(ox*ox+oy*oy>1){tg=Math.atan2(oy,ox);st.pl=[vp.lon,vp.lat];st.mvT=now;}}}
      else st.pl=[vp.lon,vp.lat];
    }else st.pl=null;
    if(sp.fixed&&now<st.aimUntil)tg=st.aim;
    var h0=st.h;
    if(tg!==null)st.h+=v2Ang(st.h,tg)*(1-Math.exp(-dt*(calm?80:sp.tr)));
    if(st.h>Math.PI)st.h-=6.2831853;else if(st.h<-Math.PI)st.h+=6.2831853;
    rate=dt>0?v2Ang(h0,st.h)/dt:0;
    if(sp.bank&&air&&!calm){if(orb){if(Math.abs(rate)>.03)st.os=rate>0?1:-1;bt=.6*(st.os||1);}else bt=Math.max(-1,Math.min(1,rate/1.6));bt*=sp.bank;}
    st.bk+=(bt-st.bk)*(1-Math.exp(-dt*4));if(Math.abs(st.bk)<.005)st.bk=0;
    var hk=(st.h*57.29578).toFixed(1)+'|'+st.bk.toFixed(2);
    if(L.hk!==hk){L.hk=hk;L.iso=1;}
    if(e.tur){
      if(sp.fixed)st.t=st.h;else st.t+=v2Ang(st.t,now<st.aimUntil?st.aim:st.h)*(1-Math.exp(-dt*(calm?80:12)));
      if(st.t>Math.PI)st.t-=6.2831853;else if(st.t<-Math.PI)st.t+=6.2831853;
      if(L.t==null||Math.abs(v2Ang(L.t,st.t))>.004){L.t=st.t;L.iso=1;}
    }
    if(L.iso||L.lf!==air){L.iso=0;L.lf=air;isoApply(e,sp,st,air);}
    if(!calm&&lod>.2){
      if(mv&&now>st.nd){
        if(sp.k==='ship'||sp.k==='sub'){st.nd=now+60;v2Wake(vp,st,sc,sp);}
        else if(sp.k==='heli'){st.nd=now+90;v2Dust(m,vp,st,sc,sp);}
        else if(sp.k!=='jet'){st.nd=now+(sp.k==='inf'?85:55);v2Dust(m,vp,st,sc,sp);}
      }
      if(air&&sp.trl&&sp.trl.length&&now>st.nc&&(mv||now-st.mvT<450)){st.nc=now+32;v2Contrail(vp,st,sc,sp);}
      var pc=100*m.hp/(m.max||1);
      if(pc<50&&sp.k!=='inf'&&now>st.ns){st.ns=now+(pc<25?70:130);v2Smoke(m,vp,st,sc,pc,sp);}
    }
  });
  v2WrecksFrame(now,sc,calm);v2Draw(now);
}
var _v2ud=unitsDraw;
unitsDraw=function(){var r=_v2ud.apply(this,arguments);try{v2Frame();}catch(e){if(!V2.err){V2.err=1;console.error('unit marker v2:',e);}}return r;};

function v2Aim(m,sp,st,ang,now,hold){
  var d;st.aim=ang;st.aimUntil=now+(hold||1600);
  if(sp.fixed){d=v2Ang(st.h,ang);if(Math.abs(d)>.25)st.h=ang-(d>0?.25:-.25);}
  else if(sp.tur){d=v2Ang(st.t,ang);if(Math.abs(d)>.25)st.t=ang-(d>0?.25:-.25);}
}
function v2Rocket(va,A,ang,mz,i,sc,off,sm){
  var d=i*85;
  V2.trails.push({A:{lon:va.lon,lat:va.lat},B:A,mz:mz,t0:performance.now()+d,dur:1500,rk:1,off:off,sm:sm,my:V2._ly||0});
}
var _v2cf=cfxFire;
cfxFire=function(a,t){
  var n0=CFX.length;_v2cf.apply(this,arguments);
  try{if(v2ok(a)&&t&&(cfxVis(a)||cfxVis(t)))v2Fire(a,t,n0);}catch(e){}
};
function v2Fire(a,t,n0){
  var sp=V2_SPEC[a.uid],st=v2St(a),va=v2VP(a),A=v2P(va.lon,va.lat),B=v2P(t.lon,t.lat);if(!A||!B)return;
  var ang=Math.atan2(B[1]-A[1],B[0]-A[0]),lod=v2lod(),sc=v2sc(lod),mz=sp.mz*isoD(ang)*sc,ly=isoLift(sp,!!sp.sh&&isAirborne(a))*sc,now=performance.now(),i,cx=Math.cos(ang),sy=Math.sin(ang),px=-sy,py=cx,tp={lon:t.lon,lat:t.lat},fx=sp.fx,sm=sp.sm==null?1:sp.sm;
  v2Aim(a,sp,st,ang,now);V2._ly=ly;
  var ev=CFX[CFX.length-1];if(CFX.length>n0&&ev&&ev.k==='muz'){ev.mz=mz;ev.my=ly;}
  if(fx==='torp'&&CFX.length>n0&&ev&&ev.k==='muz')CFX.pop();
  if(v2calm())return;
  v2Recoil(a,sp,ang);
  if(fx==='torp'){
    V2.trails.push({A:{lon:va.lon,lat:va.lat},B:tp,mz:mz,my:ly,t0:now,dur:2000,tp:1});
    for(i=0;i<5;i++)v2Part(va,{ox:cx*mz+(Math.random()-.5)*8,oy:sy*mz-ly+(Math.random()-.5)*8,vx:cx*10,vy:sy*10,t0:now+i*40,life:900,r0:1.4*sc,r1:4*sc,a:.55,c:'235,248,255'});
    return;
  }
  if(fx==='salvo'){
    for(i=0;i<6;i++){v2Rocket(va,tp,ang,mz,i,sc,(i-2.5)*3.4,.9);v2Flash(va,cx*mz+px*(i%3-1)*4,sy*mz-ly+py*(i%3-1)*4,4.5*sc,170,now+i*85);}
    for(i=0;i<6;i++)v2Part(va,{ox:-cx*10*sc,oy:-sy*10*sc-ly,vx:-cx*(16+i*4)+(Math.random()-.5)*14,vy:-sy*(16+i*4)+(Math.random()-.5)*14,t0:now+i*80,life:900,r0:4*sc,r1:12*sc,a:.45,c:'215,215,220'});
    v2Ring(va,sc,6,14,.3);v2Cap();return;
  }
  if(fx==='sam'){
    v2Rocket(va,tp,ang,mz,0,sc,0,1);v2Flash(va,cx*mz,sy*mz-ly,6*sc,200,now);
    for(i=0;i<5;i++)v2Part(va,{ox:cx*mz*.8,oy:sy*mz*.8-2-ly,vx:-cx*8+(Math.random()-.5)*10,vy:-10-Math.random()*10,t0:now+i*50,life:900+i*100,r0:3.5*sc,r1:(10+i*2)*sc,a:.5,c:'225,225,230'});
    v2Cap();return;
  }
  if(fx==='heli'){
    if(sp.rk){for(i=0;i<2;i++){var s=i?1:-1;v2Rocket(va,tp,ang,mz*.6,i,sc,s*sp.hp*sc*.9,.8);v2Flash(va,cx*8*sc+px*s*sp.hp*sc,sy*8*sc-ly+py*s*sp.hp*sc,4*sc,160,now+i*85);}}
    v2Flash(va,cx*mz,sy*mz-ly,3.6*sc,120,now);
    V2.trails.push({A:{lon:va.lon,lat:va.lat},B:tp,mz:mz,my:ly,t0:now,dur:700,sm:.5});v2Cap();return;
  }
  if(fx==='rifle'){V2.trails.push({A:{lon:va.lon,lat:va.lat},B:tp,mz:mz,my:ly,t0:now,dur:420,sm:.35});return;}
  V2.trails.push({A:{lon:va.lon,lat:va.lat},B:tp,mz:mz,my:ly,t0:now,dur:950,sm:fx==='ship'?1.1:1});
  var n=Math.round(3*sm);
  for(i=0;i<n;i++)v2Part(va,{ox:cx*mz,oy:sy*mz-ly,vx:cx*(16+i*8)+(Math.random()-.5)*10,vy:sy*(16+i*8)+(Math.random()-.5)*10-4,t0:now+i*30,life:520+i*120,r0:3*sc,r1:(8+i*2)*sc*Math.min(1.6,.7+sm*.4),a:.5,c:'220,220,225'});
  if(fx==='blast'){v2Ring(va,sc,8,18,.38);v2Flash(va,cx*mz,sy*mz-ly,8*sc,160,now);}
  if(fx==='ship'&&Math.random()<.35){
    v2Rocket(va,tp,ang,5*sc,0,sc,0,1);for(i=0;i<4;i++)v2Part(va,{ox:cx*2,oy:sy*2-4,vx:(Math.random()-.5)*10,vy:-12-Math.random()*8,t0:now+i*45,life:1000,r0:3*sc,r1:10*sc,a:.5,c:'232,232,236'});
  }
  v2Cap();
}
function v2Recoil(a,sp,ang){
  var e=v2Els(a);if(!e)return;
  var rc=sp.rc==null?4.5:sp.rc,kk=(sp.kick==null?2.6:sp.kick)*isoD(ang);
  if(e.gun&&e.gun.animate&&rc)e.gun.animate([{transform:'translateX('+(-rc)+'px)'},{transform:'translateX('+(-rc*.22)+'px)',offset:.25},{transform:'translateX(0)'}],{duration:340,easing:'ease-out'});
  if(e.kick.animate&&kk)e.kick.animate([{transform:'translate('+(-Math.cos(ang)*kk).toFixed(2)+'px,'+(-Math.sin(ang)*kk).toFixed(2)+'px)'},{transform:'translate(0,0)'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});
}
var _v2lr=lrAdd;
lrAdd=function(m,c){_v2lr.apply(this,arguments);try{if(v2ok(m)&&c)v2Tel(m,c);}catch(e){}};
function v2Tel(m,c){
  var sp=V2_SPEC[m.uid],st=v2St(m),va=v2VP(m),A=v2P(va.lon,va.lat),B=v2P(c.lon,c.lat);if(!A||!B)return;
  var ang=Math.atan2(B[1]-A[1],B[0]-A[0]),sc=v2sc(v2lod()),now=performance.now(),e=v2Els(m),cx=Math.cos(ang),sy=Math.sin(ang),i,ly=isoLift(sp,false)*sc,dM=isoD(ang);
  v2Aim(m,sp,st,ang,now,2400);if(v2calm())return;
  if(e&&e.gun&&e.gun.animate)e.gun.animate([{transform:'scaleX(1)'},{transform:'scaleX(.8)',offset:.18},{transform:'scaleX(.8)',offset:.7},{transform:'scaleX(1)'}],{duration:1500,easing:'ease-in-out'});
  if(e&&e.kick.animate)e.kick.animate([{transform:'translate('+(-cx*4*dM).toFixed(1)+'px,'+(-sy*4*dM).toFixed(1)+'px)'},{transform:'translate(0,0)'}],{duration:500,easing:'ease-out'});
  v2Flash(va,0,-ly,12*sc,260,now+200);
  for(i=0;i<12;i++)v2Part(va,{ox:-cx*14*sc*dM+(Math.random()-.5)*10,oy:-sy*14*sc*dM-ly+(Math.random()-.5)*10,vx:-cx*(10+i*3)+(Math.random()-.5)*16,vy:-sy*(10+i*3)-4+(Math.random()-.5)*16,t0:now+200+i*55,life:1400+i*60,r0:4*sc,r1:(14+i)*sc,a:.55,c:'228,228,232'});
  v2Ring(va,sc,10,22,.4);v2Cap();
}
var _v2af=afxAdd;
afxAdd=function(a,t,bomb){_v2af.apply(this,arguments);try{if(v2ok(a)&&t)v2Air(a,t,bomb);}catch(e){}};
function v2Air(a,t,bomb){
  var sp=V2_SPEC[a.uid],st=v2St(a),va=v2VP(a),A=v2P(va.lon,va.lat),B=v2P(t.lon,t.lat);if(!A||!B||v2calm())return;
  var ang=Math.atan2(B[1]-A[1],B[0]-A[0]),sc=v2sc(v2lod()),now=performance.now(),cx=Math.cos(st.h),sy=Math.sin(st.h),s=Math.random()<.5?-1:1,i,hp=(sp.hp||0)*sc,LY=(isAirborne(a)?ISO.AIR:0)*sc,ow=isoV(st.h,0,s*hp);
  if(bomb){for(i=0;i<4;i++)v2Part(va,{ox:isoV(st.h,-i*5*sc,0)[0],oy:isoV(st.h,-i*5*sc,0)[1]-LY,vx:0,vy:0,t0:now+i*140,life:700,r0:2.5*sc,r1:6*sc,a:.45,c:'70,72,78'});}
  else{v2Flash(va,ow[0],ow[1]-LY,5*sc,170,now);
    for(i=0;i<4;i++)v2Part(va,{ox:ow[0]-cx*i*2,oy:ow[1]-LY-sy*i*2,vx:-cx*10,vy:-sy*10,t0:now+i*40,life:900,r0:2*sc,r1:7*sc,a:.5,c:'236,236,240'});}
  v2Cap();
}
var _v2cl=cfxFlash;
cfxFlash=function(m){
  if(!v2ok(m)||!m.el||!m.vis)return _v2cl.apply(this,arguments);
  var e=v2Els(m);if(!e||!e.root.animate)return;
  if(v2calm()){e.root.animate([{filter:'brightness(2)'},{filter:'none'}],{duration:400});return;}
  var rg=e.root.querySelector('.v2rg');
  if(rg)rg.animate([{transform:'scale(1.2)',filter:'brightness(3)'},{transform:'scale(1)',filter:'none'}],{duration:260,easing:'cubic-bezier(.2,.9,.3,1)'});
  [e.near,e.far].forEach(function(x){x.animate([{filter:'brightness(3)'},{filter:'none'}],{duration:230,easing:'ease-out'});});
};
var _v2cg=cfxGhost;
cfxGhost=function(m,startPct){
  if(!v2ok(m)||!m.el)return _v2cg.apply(this,arguments);
  var g=m.el.querySelector('circle.gh');if(!g)return;
  var np=cfxPct(m),s=Math.max(np,startPct);
  g.style.transition='none';g.style.strokeDasharray=s.toFixed(1)+' 100';void g.getBoundingClientRect();
  g.style.transition='';g.style.strokeDasharray=np.toFixed(1)+' 100';m._ghT=performance.now();m._v2gs=s;
};
var _v2cn=cfxGhostNow;
cfxGhostNow=function(m){
  if(!v2ok(m))return _v2cn.apply(this,arguments);
  var now=performance.now();if(!m._ghT||now-m._ghT>1200)return 0;
  var s=m._v2gs||0,np=cfxPct(m),k=Math.max(0,Math.min(1,(now-m._ghT-400)/600));return s-(s-np)*k;
};
var _v2cd=cfxDeath;
cfxDeath=function(m){
  if(!v2ok(m)||!m.el)return _v2cd.apply(this,arguments);
  var keep=m.vis;m.vis=false;try{_v2cd.call(this,m);}finally{m.vis=keep;}
  v2Wreck(m);
};
function v2Reset(){V2.wrecks.forEach(function(w){if(w.el.parentNode)w.el.parentNode.removeChild(w.el);});V2.wrecks=[];V2.parts=[];V2.trails=[];}
var _v2uc=unitsClear;
unitsClear=function(){v2Reset();return _v2uc.apply(this,arguments);};
UNITS_ON.forEach(function(m){bLabel(m);});
