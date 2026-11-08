
var WORLD=window.WORLD_DATA; /* data lives in js/data/world.js */
/* map data is stored as shared, delta-encoded arcs (Natural Earth admin-1, dissolved to realistic first-level units) */
(function(){
  var A=WORLD.a.map(function(f){var o=new Array(f.length),x=0,y=0;for(var i=0;i<f.length;i+=2){x+=f[i];y+=f[i+1];o[i]=x;o[i+1]=y;}return o;});
  function seg(id){if(id>=0)return A[id];var a=A[~id],n=a.length,o=new Array(n);for(var i=0;i<n;i+=2){o[i]=a[n-2-i];o[i+1]=a[n-1-i];}return o;}
  WORLD.r.forEach(function(rg){
    rg.p=rg.q.map(function(poly){return poly.map(function(ring){
      var out=[];
      for(var k=0;k<ring.length;k++){var s=seg(ring[k]);for(var i=k?2:0;i<s.length;i++)out.push(s[i]);}
      var n=out.length;if(n>2&&out[0]===out[n-2]&&out[1]===out[n-1])out.length=n-2;
      return out;});});
    delete rg.q;});
  WORLD.b=WORLD.bi.map(function(i){return A[i];});
  WORLD.k=WORLD.ki.map(function(i){return A[i];});
  delete WORLD.a;delete WORLD.bi;delete WORLD.ki;
})();
var COUNTRIES=WORLD.c.map(function(c){return{n:c.n,c:c.t||'',p:c.p,g:c.g,r:[],b:[1e9,1e9,-1e9,-1e9]};});
var POLYS=[];
WORLD.r.forEach(function(rg){var C=COUNTRIES[rg.c];
  rg.p.forEach(function(poly){C.r.push(poly);POLYS.push(poly);
    var g=poly[0],b=C.b;
    for(var i=0;i<g.length;i+=2){if(g[i]<b[0])b[0]=g[i];if(g[i+1]<b[1])b[1]=g[i+1];if(g[i]>b[2])b[2]=g[i];if(g[i+1]>b[3])b[3]=g[i+1];}});});

WORLD.r.forEach(function(rg){var b=[1e9,1e9,-1e9,-1e9];
  rg.p.forEach(function(poly){var g=poly[0];
    for(var i=0;i<g.length;i+=2){if(g[i]<b[0])b[0]=g[i];if(g[i+1]<b[1])b[1]=g[i+1];if(g[i]>b[2])b[2]=g[i];if(g[i+1]>b[3])b[3]=g[i+1];}});
  rg.b=b;});

/* political map: every country gets its own colour; neighbours are kept as different as possible */
function countryColors(){
  var n=COUNTRIES.length,adj=[],i;for(i=0;i<n;i++)adj.push({});
  WORLD.kp.forEach(function(p){if(p[0]<0||p[1]<0)return;var a=WORLD.r[p[0]].c,b=WORLD.r[p[1]].c;if(a!==b){adj[a][b]=1;adj[b][a]=1;}});
  function hsl(h,s,l){var a=s*Math.min(l,1-l);function f(k){var t=(k+h/30)%12;return l-a*Math.max(-1,Math.min(t-3,9-t,1));}
    return[Math.round(f(0)*255),Math.round(f(8)*255),Math.round(f(4)*255)];}
  var pal=[];for(i=0;i<n+40;i++)pal.push(hsl((i*137.508)%360,.30+.16*((i*7)%5)/4,.30+.17*((i*3)%7)/6));
  var order=[];for(i=0;i<n;i++)order.push(i);
  order.sort(function(a,b){return Object.keys(adj[b]).length-Object.keys(adj[a]).length;});
  var used={},col=new Array(n);
  order.forEach(function(ci){
    var nb=Object.keys(adj[ci]).filter(function(k){return col[k];}).map(function(k){return col[k];}),best=-1,bd=-1;
    for(var p=0;p<pal.length;p++){if(used[p])continue;
      if(!nb.length){best=p;break;}
      var m=1e9;
      for(var q=0;q<nb.length;q++){var dr=pal[p][0]-nb[q][0],dg=pal[p][1]-nb[q][1],db=pal[p][2]-nb[q][2],dd=Math.sqrt(2*dr*dr+4*dg*dg+3*db*db);if(dd<m)m=dd;}
      if(m>bd){bd=m;best=p;}}
    used[best]=1;col[ci]=pal[best];});
  return col;
}
function makeTextures(){
  var W=Math.min(4096,renderer.capabilities.maxTextureSize||2048),H=W/2,cols=countryColors(),c=document.createElement('canvas');c.width=W;c.height=H;
  var x=c.getContext('2d');x.fillStyle='#1d3857';x.fillRect(0,0,W,H);x.lineJoin='round';x.lineWidth=1.6*W/2048;
  WORLD.r.forEach(function(rg){
    var k=cols[rg.c],css='rgb('+k[0]+','+k[1]+','+k[2]+')';x.fillStyle=css;x.strokeStyle=css;
    rg.p.forEach(function(poly){x.beginPath();
      poly.forEach(function(g){
        for(var i=0;i<g.length;i+=2){var px=(g[i]/100+180)/360*W,py=(90-g[i+1]/100)/180*H;if(i===0)x.moveTo(px,py);else x.lineTo(px,py);}
        x.closePath();});
      x.fill('evenodd');x.stroke();});});
  DAYX=x;DAYW=W;COLS=cols;return{day:c};
}

/* borders from Natural Earth admin-1: thin lines between regions, stronger lines for countries and coasts */
function chainPositions(chains,R){
  var pos=[],DR=.017453293;
  function V(lo,la){var c=Math.cos(la*DR);return[c*Math.cos(lo*DR)*R,Math.sin(la*DR)*R,-c*Math.sin(lo*DR)*R];}
  for(var q=0;q<chains.length;q++){var g=chains[q],n=g.length/2;
    for(var i=0;i<n-1;i++){var lo0=g[i*2]/100,la0=g[i*2+1]/100,lo1=g[i*2+2]/100,la1=g[i*2+3]/100;
      if(Math.abs(lo1-lo0)>180)continue;
      var s=Math.max(1,Math.ceil(Math.max(Math.abs(lo1-lo0),Math.abs(la1-la0))/2));
      for(var t=0;t<s;t++){
        var a=V(lo0+(lo1-lo0)*t/s,la0+(la1-la0)*t/s),b=V(lo0+(lo1-lo0)*(t+1)/s,la0+(la1-la0)*(t+1)/s);
        pos.push(a[0],a[1],a[2],b[0],b[1],b[2]);}}}
  return new Float32Array(pos);
}
var LINE_RES={value:new THREE.Vector2(window.innerWidth,window.innerHeight)};
function lineMat(rgb,alpha,floor){
  return new THREE.ShaderMaterial({
    uniforms:{uSun:{value:SUN},uCol:{value:new THREE.Vector3(rgb[0],rgb[1],rgb[2])},uA:{value:alpha},uMin:{value:floor},uOff:{value:new THREE.Vector2(0,0)},uRes:LINE_RES},
    transparent:true,depthWrite:false,
    vertexShader:'uniform vec2 uOff;uniform vec2 uRes;varying vec3 vW;void main(){vW=mat3(modelMatrix)*normalize(position);vec4 p=projectionMatrix*modelViewMatrix*vec4(position,1.0);p.xy+=uOff*2.0/uRes*p.w;gl_Position=p;}',
    fragmentShader:'uniform vec3 uSun;uniform vec3 uCol;uniform float uA;uniform float uMin;varying vec3 vW;void main(){float d=dot(normalize(vW),uSun);float l=uMin+(1.0-uMin)*smoothstep(-0.15,0.3,d);gl_FragColor=vec4(uCol*l,uA);}'
  });
}
function thickLines(geo,rgb,alpha,floor,order){
  var g=new THREE.Group();g.userData.geo=geo;
  [[0,0],[1,0],[0,1],[1,1]].forEach(function(o){
    var m=lineMat(rgb,alpha,floor);m.uniforms.uOff.value.set(o[0],o[1]);
    var l=new THREE.LineSegments(geo,m);l.renderOrder=order||0;g.add(l);});
  return g;
}
var regMat=null,ctyMat=null,ctyGrp=null,BORDER_A=.44;
/* zoom gates (camera distance, bigger = further out): province borders and main-province names appear only when zoomed in; tweak to taste */
var BORDER_ZOOM=[2.6,2.2],PLABEL_ZOOM=[2.4,2.0];
function makeBorders(){
  var grp=new THREE.Group();
  function mk(ch,R,mat){var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(chainPositions(ch,R),3));return new THREE.LineSegments(geo,mat);}
  regMat=lineMat([.04,.08,.14],.35,1);
  grp.add(mk(WORLD.b,1.0032,regMat));
  var kg=new THREE.BufferGeometry();kg.setAttribute('position',new THREE.BufferAttribute(chainPositions(WORLD.k,1.0036),3));
  ctyGrp=thickLines(kg,[.03,.06,.11],.9,1,1);grp.add(ctyGrp);
  return grp;
}

/* picking: which country contains this lon/lat */
function inRing(g,X,Y){var c=false,n=g.length/2;
  for(var i=0,j=n-1;i<n;j=i++){var xi=g[i*2],yi=g[i*2+1],xj=g[j*2],yj=g[j*2+1];
    if((yi>Y)!==(yj>Y)&&X<(xj-xi)*(Y-yi)/(yj-yi)+xi)c=!c;}
  return c;
}
function findCountry(lon,lat){
  var X=lon*100,Y=lat*100;
  for(var i=0;i<COUNTRIES.length;i++){var c=COUNTRIES[i],b=c.b;
    if(X<b[0]||X>b[2]||Y<b[1]||Y>b[3])continue;
    for(var p=0;p<c.r.length;p++){var poly=c.r[p];
      if(inRing(poly[0],X,Y)){var hole=false;
        for(var h=1;h<poly.length;h++)if(inRing(poly[h],X,Y)){hole=true;break;}
        if(!hole)return i;}}}
  return -1;
}

/* findRegion: regions are bucketed by bounding box into 2-degree cells (built lazily); a lookup only tests the regions of one cell, in region order (same result as a full scan) */
var FR_B=null;
function frBuild(){
  FR_B={};
  WORLD.r.forEach(function(rg,i){var b=rg.b;
    for(var x=Math.floor(b[0]/200);x<=Math.floor(b[2]/200);x++)for(var y=Math.floor(b[1]/200);y<=Math.floor(b[3]/200);y++)(FR_B[x+'_'+y]||(FR_B[x+'_'+y]=[])).push(i);});
}
function findRegion(lon,lat){
  if(!FR_B)frBuild();
  var X=lon*100,Y=lat*100,L=FR_B[Math.floor(lon/2)+'_'+Math.floor(lat/2)];
  if(!L)return -1;
  for(var k=0;k<L.length;k++){var i=L[k],rg=WORLD.r[i],b=rg.b;
    if(X<b[0]||X>b[2]||Y<b[1]||Y>b[3])continue;
    for(var p=0;p<rg.p.length;p++){var poly=rg.p[p];
      if(inRing(poly[0],X,Y)){var hole=false;
        for(var h=1;h<poly.length;h++)if(inRing(poly[h],X,Y)){hole=true;break;}
        if(!hole)return i;}}}
  return -1;
}

/* highlight map: red = selected, green = hovered (read by the earth shader) */
var HW=2048,HH=1024,hiC=document.createElement('canvas');hiC.width=HW;hiC.height=HH;
var hiX=hiC.getContext('2d');hiX.fillStyle='#000';hiX.fillRect(0,0,HW,HH);
var hiTex=new THREE.CanvasTexture(hiC),earthMesh=null;
function fillCountry(i,color){
  var c={r:WORLD.r[i].p};hiX.fillStyle=color;
  c.r.forEach(function(poly){hiX.beginPath();
    poly.forEach(function(g){
      for(var k=0;k<g.length;k+=2){var px=(g[k]/100+180)/360*HW,py=(90-g[k+1]/100)/180*HH;if(k===0)hiX.moveTo(px,py);else hiX.lineTo(px,py);}
      hiX.closePath();});
    hiX.fill('evenodd');});
}
