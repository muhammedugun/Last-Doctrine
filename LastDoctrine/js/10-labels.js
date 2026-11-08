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
    var a=anchorOf(rg.p,rg.b),lo=a.lon*DR,la=a.lat*DR,cl=Math.cos(la),el=document.createElement('span');
    el.className='pv';el.textContent=rg.n;host.appendChild(el);
    PLABELS.push({x:cl*Math.cos(lo),y:Math.sin(la),z:-cl*Math.sin(lo),area:a.area,w:rg.n.length*5.8+8,el:el,vis:false});
  });
  PL_ORDER=PLABELS.map(function(_,i){return i;}).sort(function(a,b){return PLABELS[b].area-PLABELS[a].area;});
}
initLabels();initProvLabels();
