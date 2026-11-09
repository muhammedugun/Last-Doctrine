/* shared helpers for the sea tools: loads the map, land test, distances */
const fs=require('fs'),path=require('path'),root=path.join(__dirname,'..')+'/';
global.window={};
eval(fs.readFileSync(root+'js/data/world.js','utf8').replace('window.WORLD_DATA=','global.WORLD_DATA='));
const WORLD=global.WORLD=WORLD_DATA;
(function(){var A=WORLD.a.map(f=>{var o=new Array(f.length),x=0,y=0;for(var i=0;i<f.length;i+=2){x+=f[i];y+=f[i+1];o[i]=x;o[i+1]=y;}return o;});
  function seg(id){if(id>=0)return A[id];var a=A[~id],n=a.length,o=new Array(n);for(var i=0;i<n;i+=2){o[i]=a[n-2-i];o[i+1]=a[n-1-i];}return o;}
  WORLD.r.forEach(rg=>{rg.p=rg.q.map(poly=>poly.map(ring=>{var out=[];for(var k=0;k<ring.length;k++){var s=seg(ring[k]);for(var i=k?2:0;i<s.length;i++)out.push(s[i]);}
      var n=out.length;if(n>2&&out[0]===out[n-2]&&out[1]===out[n-1])out.length=n-2;return out;}));delete rg.q;
    var b=[1e9,1e9,-1e9,-1e9];rg.p.forEach(poly=>{var g=poly[0];for(var i=0;i<g.length;i+=2){if(g[i]<b[0])b[0]=g[i];if(g[i+1]<b[1])b[1]=g[i+1];if(g[i]>b[2])b[2]=g[i];if(g[i+1]>b[3])b[3]=g[i+1];}});rg.b=b;});})();
function inRing(g,X,Y){var c=false,n=g.length/2;for(var i=0,j=n-1;i<n;j=i++){var xi=g[i*2],yi=g[i*2+1],xj=g[j*2],yj=g[j*2+1];if((yi>Y)!==(yj>Y)&&X<(xj-xi)*(Y-yi)/(yj-yi)+xi)c=!c;}return c;}
const SB={};WORLD.r.forEach((rg,i)=>{var b=rg.b;for(var x=Math.floor(b[0]/200);x<=Math.floor(b[2]/200);x++)for(var y=Math.floor(b[1]/200);y<=Math.floor(b[3]/200);y++)(SB[x+'_'+y]||(SB[x+'_'+y]=[])).push(i);});
function landAt(lon,lat){var X=lon*100,Y=lat*100,L=SB[Math.floor(lon/2)+'_'+Math.floor(lat/2)];if(!L)return false;
  for(var k=0;k<L.length;k++){var rg=WORLD.r[L[k]],b=rg.b;if(X<b[0]||X>b[2]||Y<b[1]||Y>b[3])continue;
    for(var p=0;p<rg.p.length;p++){var poly=rg.p[p];if(inRing(poly[0],X,Y)){var hole=false;for(var h=1;h<poly.length;h++)if(inRing(poly[h],X,Y)){hole=true;break;}if(!hole)return true;}}}return false;}
const DR=.017453293;
function km(a,b){var la1=a.lat*DR,la2=b.lat*DR,s1=Math.sin((la2-la1)/2),s2=Math.sin((b.lon-a.lon)*DR/2),h=s1*s1+Math.cos(la1)*Math.cos(la2)*s2*s2;return 12742*Math.asin(Math.min(1,Math.sqrt(h)));}
function dl(a,b){var d=b-a;if(d>180)d-=360;if(d<-180)d+=360;return d;}
function lerp(p,q,t){var lo=p.lon+dl(p.lon,q.lon)*t;if(lo>180)lo-=360;if(lo<-180)lo+=360;return{lon:lo,lat:p.lat+(q.lat-p.lat)*t};}
/* a segment is clear when no sample (every ~6 km, same lon/lat interpolation the game draws) is on land */
function clear(A,B){var L=km(A,B),n=Math.max(2,Math.ceil(L/6));for(var i=0;i<=n;i++){var p=lerp(A,B,i/n);if(landAt(p.lon,p.lat))return false;}return true;}

module.exports={WORLD,landAt,km,dl,lerp,clear,DR,root};
