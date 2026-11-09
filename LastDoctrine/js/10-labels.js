var LABELS=[],LABEL_ORDER=[];
/* label anchor for a set of polygons: centroid of the biggest group of touching pieces (so overseas parts do not pull the label away) */
function anchorOf(polys,bb){
  var DR=.017453293,P=[],tot=0;
  polys.forEach(function(poly){
    var g=poly[0],n=g.length/2,la=0,i,j;for(i=0;i<n;i++)la+=g[i*2+1];
    var k=Math.cos(la/n/100*DR),A=0,cx=0,cy=0,b=[1e9,1e9,-1e9,-1e9];
    for(i=0,j=n-1;i<n;j=i++){
      var x0=g[j*2]/100*k,y0=g[j*2+1]/100,x1=g[i*2]/100*k,y1=g[i*2+1]/100,cr=x0*y1-x1*y0;A+=cr;cx+=(x0+x1)*cr;cy+=(y0+y1)*cr;
      var lo=g[i*2]/100,lt=g[i*2+1]/100;if(lo<b[0])b[0]=lo;if(lt<b[1])b[1]=lt;if(lo>b[2])b[2]=lo;if(lt>b[3])b[3]=lt;}
    A*=.5;var area=Math.abs(A)*12309;tot+=area;
    if(Math.abs(A)>1e-9)P.push({a:area,lon:cx/(6*A)/k,lat:cy/(6*A),b:b});
  });
  var best=null;
  if(P.length){
    var par=P.map(function(_,i){return i;});
    var find=function(x){while(par[x]!==x){par[x]=par[par[x]];x=par[x];}return x;};
    for(var u=0;u<P.length;u++)for(var v=u+1;v<P.length;v++){
      var p=P[u].b,q=P[v].b,e=.2;
      if(p[0]-e<q[2]&&p[2]+e>q[0]&&p[1]-e<q[3]&&p[3]+e>q[1])par[find(u)]=find(v);}
    var G={};
    P.forEach(function(pc,i){var r=find(i),g=G[r]||(G[r]={a:0,x:0,y:0});g.a+=pc.a;g.x+=pc.a*pc.lon;g.y+=pc.a*pc.lat;});
    for(var key in G){var g=G[key];if(!best||g.a>best.a)best=g;}
    best={lon:best.x/best.a,lat:best.y/best.a};
  }
  if(!best)best={lon:(bb[0]+bb[2])/200,lat:(bb[1]+bb[3])/200};
  return{lon:best.lon,lat:best.lat,area:tot};
}
/* a province centre must lie INSIDE its own province (a plain centroid of a crescent / multi-island / bay-wrapping province can fall in the sea or in a neighbour,
   which made capture impossible). If the centroid is not inside region r, pick the interior point farthest from the border, preferring the one nearest the centroid. */
function anchorInside(r,a){
  var rg=WORLD.r[r];if(!rg||!rg.p.length)return a;
  if(findRegion(a.lon,a.lat)===r)return a;
  var best=null,pts=[],maxS=0,DR=.017453293;
  rg.p.forEach(function(poly){
    var b=[1e9,1e9,-1e9,-1e9],g=poly[0],i;
    for(i=0;i<g.length;i+=2){if(g[i]<b[0])b[0]=g[i];if(g[i+1]<b[1])b[1]=g[i+1];if(g[i]>b[2])b[2]=g[i];if(g[i+1]>b[3])b[3]=g[i+1];}
    var N=64,k=Math.cos((b[1]+b[3])/200*DR);
    for(var ix=0;ix<N;ix++)for(var iy=0;iy<N;iy++){
      var X=b[0]+(b[2]-b[0])*(ix+.5)/N,Y=b[1]+(b[3]-b[1])*(iy+.5)/N;
      if(findRegion(X/100,Y/100)!==r)continue;
      var d=1e18;
      poly.forEach(function(ring){var n=ring.length/2;
        for(var q=0,j=n-1;q<n;j=q++){var x0=(ring[j*2]-X)*k,y0=ring[j*2+1]-Y,x1=(ring[q*2]-X)*k,y1=ring[q*2+1]-Y,vx=x1-x0,vy=y1-y0,vv=vx*vx+vy*vy,
            u=vv>0?Math.max(0,Math.min(1,-(x0*vx+y0*vy)/vv)):0,px=x0+vx*u,py=y0+vy*u,dd=px*px+py*py;if(dd<d)d=dd;}});
      pts.push({lon:X/100,lat:Y/100,s:Math.sqrt(d)});if(Math.sqrt(d)>maxS)maxS=Math.sqrt(d);}
  });
  pts.forEach(function(q){if(q.s>=maxS*.9){var dl=(q.lon-a.lon)*Math.cos(a.lat*DR),dt=q.lat-a.lat,dd=dl*dl+dt*dt;if(!best||dd<best.dd)best={lon:q.lon,lat:q.lat,dd:dd};}});
  if(!best){ /* tiny province: try the vertices themselves, nudged slightly inwards */
    var g0=rg.p[0][0];for(var i=0;i<g0.length&&!best;i+=2){var lo=g0[i]/100,la=g0[i+1]/100;if(findRegion(lo,la)===r)best={lon:lo,lat:la};}
  }
  return best?{lon:best.lon,lat:best.lat,area:a.area}:a;
}
function labelAnchors(){return COUNTRIES.map(function(c){return anchorOf(c.r,c.b);});}
function initLabels(){
  var DR=.017453293,host=document.getElementById('labels'),an=ANCH=labelAnchors();
  an.forEach(function(a,i){
    var c=COUNTRIES[i],lo=a.lon*DR,la=a.lat*DR,cl=Math.cos(la),el=document.createElement('span');
    el.textContent=c.n;host.appendChild(el);
    LABELS.push({x:cl*Math.cos(lo),y:Math.sin(la),z:-cl*Math.sin(lo),area:a.area,w:c.n.length*6.4+4,el:el,vis:false});
  });
  LABEL_ORDER=LABELS.map(function(_,i){return i;}).sort(function(a,b){return LABELS[b].area-LABELS[a].area;});
}
var lv=new THREE.Vector3();
function updateLabels(){
  if(!LABELS.length)return;
  spin.updateMatrixWorld(true);
  var Wd=window.innerWidth,Hd=window.innerHeight,cz=camera.position.z;
  var pxw=Hd/(2*Math.tan(camera.fov*Math.PI/360)*(cz-1)),placed=[],zmin=1/cz+.1,pd=ss(PLABEL_ZOOM[0],PLABEL_ZOOM[1],cz),cf=1-ss(0,.5,pd);
  for(var q=0;q<LABEL_ORDER.length;q++){
    var L=LABELS[LABEL_ORDER[q]],show=false,op=1,sx=0,sy=0;
    lv.set(L.x,L.y,L.z).applyMatrix4(spin.matrixWorld);
    if(lv.z>zmin){
      var cpx=Math.sqrt(L.area)/6371*pxw*Math.sqrt(lv.z);
      op=ss(zmin,zmin+.2,lv.z)*ss(.65,1,cpx/L.w)*cf*(DEAD[LABEL_ORDER[q]]?0:1);
      if(op>.02){
        lv.project(camera);sx=(lv.x*.5+.5)*Wd;sy=(-lv.y*.5+.5)*Hd;
        var x0=sx-L.w/2,x1=sx+L.w/2,y0=sy-8,y1=sy+8,hit=false;
        for(var p=0;p<placed.length;p++){var r=placed[p];if(x0<r[1]&&x1>r[0]&&y0<r[3]&&y1>r[2]){hit=true;break;}}
        if(!hit){placed.push([x0,x1,y0,y1]);show=true;}
      }
    }
    if(show){
      L.el.style.transform='translate('+sx.toFixed(1)+'px,'+sy.toFixed(1)+'px) translate(-50%,-50%)';
      L.el.style.opacity=op.toFixed(2);
      if(!L.vis){L.el.style.display='block';L.vis=true;}
    }else if(L.vis){L.el.style.display='none';L.vis=false;}
  }
  /* main-province names: only when zoomed in, biggest provinces get placement priority */
  var ps=ss(.3,1,pd),pl=[];
  for(var q2=0;q2<PL_ORDER.length;q2++){
    var PL=PLABELS[PL_ORDER[q2]],on=false,o2=0,px=0,py=0;
    if(ps>.02){
      lv.set(PL.x,PL.y,PL.z).applyMatrix4(spin.matrixWorld);
      if(lv.z>zmin){
        o2=ss(zmin,zmin+.2,lv.z)*ps;
        lv.project(camera);px=(lv.x*.5+.5)*Wd;py=(-lv.y*.5+.5)*Hd;
        if(px>-PL.w&&px<Wd+PL.w&&py>-20&&py<Hd+20){
          var a0=px-PL.w/2,a1=px+PL.w/2,b0=py-7,b1=py+7,hit2=false;
          for(var m=0;m<pl.length;m++){var r2=pl[m];if(a0<r2[1]&&a1>r2[0]&&b0<r2[3]&&b1>r2[2]){hit2=true;break;}}
          if(!hit2){pl.push([a0,a1,b0,b1]);on=true;}
        }
      }
    }
    if(on){
      PL.el.style.transform='translate('+px.toFixed(1)+'px,'+py.toFixed(1)+'px) translate(-50%,-50%)';
      PL.el.style.opacity=o2.toFixed(2);
      if(!PL.vis){PL.el.style.display='block';PL.vis=true;}
    }else if(PL.vis){PL.el.style.display='none';PL.vis=false;}
  }
}
var PLABELS=[],PL_ORDER=[];
function initProvLabels(){
  var DR=.017453293,host=document.getElementById('labels');
  WORLD.r.forEach(function(rg,i){
    if(!PROV[i].main)return;
    var a=regAnchor(i),lo=a.lon*DR,la=a.lat*DR,cl=Math.cos(la),el=document.createElement('span');
    el.className='pv';el.textContent=rg.n;host.appendChild(el);
    PLABELS.push({x:cl*Math.cos(lo),y:Math.sin(la),z:-cl*Math.sin(lo),area:a.area,w:rg.n.length*5.8+8,el:el,vis:false});
  });
  PL_ORDER=PLABELS.map(function(_,i){return i;}).sort(function(a,b){return PLABELS[b].area-PLABELS[a].area;});
}
initLabels();initProvLabels();
