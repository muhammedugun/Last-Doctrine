document.getElementById('cClose').addEventListener('click',function(){choose(-1);});
window.addEventListener('keydown',function(e){if(e.key==='Escape'){selectUnit(0);choose(-1);}});

/* AREA SELECTION: hold Shift and drag a rectangle on the map to select all your own troops whose icons are inside it (Shift+Ctrl adds to the current group). */
var mq=null,mqEl=document.createElement('div');mqEl.id='mq';mqEl.hidden=true;document.body.appendChild(mqEl);
function mqDraw(){var x=Math.min(mq.x0,mq.x1),y=Math.min(mq.y0,mq.y1);mqEl.style.cssText='left:'+x+'px;top:'+y+'px;width:'+Math.abs(mq.x1-mq.x0)+'px;height:'+Math.abs(mq.y1-mq.y0)+'px';mqEl.hidden=false;}
function mqEnd(apply,add){
  var q=mq;mq=null;mqEl.hidden=true;
  if(!apply||!q||Math.abs(q.x1-q.x0)<6||Math.abs(q.y1-q.y0)<6)return;
  var x0=Math.min(q.x0,q.x1),x1=Math.max(q.x0,q.x1),y0=Math.min(q.y0,q.y1),y1=Math.max(q.y0,q.y1);
  spin.updateMatrixWorld(true);var Wd=window.innerWidth,Hd=window.innerHeight,DR=.017453293,ids=[];
  UNITS_ON.forEach(function(m){
    if(m.own!==me||!m.shown||!m.vis||m.xship)return;
    var lo=m.lon*DR,la=m.lat*DR,cl=Math.cos(la);uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);uv3.project(camera);
    var sx=(uv3.x*.5+.5)*Wd,sy=(-uv3.y*.5+.5)*Hd;
    if(sx>=x0&&sx<=x1&&sy>=y0&&sy<=y1)ids.push(m.id);});
  if(add)grpMembers().forEach(function(m){if(ids.indexOf(m.id)<0)ids.unshift(m.id);});
  if(!ids.length){troopMsg='';return;}
  grpSet(ids);
}
canvas.addEventListener('pointerdown',function(e){
  if(e.shiftKey&&e.button===0&&phase==='play'&&!mvId&&!fireId){fly=null;mq={id:e.pointerId,x0:e.clientX,y0:e.clientY,x1:e.clientX,y1:e.clientY};canvas.setPointerCapture(e.pointerId);touch();return;}
  fly=null;canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===1)down={x:e.clientX,y:e.clientY,moved:false};else if(down)down.moved=true;
  dragging=true;lx=e.clientX;ly=e.clientY;vx=vy=0;pinch=0;
});
canvas.addEventListener('pointermove',function(e){
  if(mq&&e.pointerId===mq.id){mq.x1=e.clientX;mq.y1=e.clientY;mqDraw();return;}
  if(!pts.has(e.pointerId)){if(e.pointerType==='mouse')hover(pickAt(e.clientX,e.clientY));return;}
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down.moved=true;touch();}
  if(pts.size>=2){var a=Array.from(pts.values()),d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch)zoomAt(pinch/d,(a[0].x+a[1].x)/2,(a[0].y+a[1].y)/2);pinch=d;return;}
  var k=.0034*Math.max(.03,camera.position.z-1)/2.4,dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;
  vx=dx*k;vy=dy*k;spin.rotation.y+=vx;pivot.rotation.x=Math.max(-1.3,Math.min(1.3,pivot.rotation.x+vy));
});
function up(e){
  if(mq&&e.pointerId===mq.id){mqEnd(e.type==='pointerup',e.ctrlKey||e.metaKey);return;}
  var had=pts.has(e.pointerId);pts.delete(e.pointerId);
  if(pts.size===0){dragging=false;
    if(had&&down&&!down.moved&&e.type==='pointerup'){touch();if(fireId)fireClick(e.clientX,e.clientY);else if(mvId)troopMoveClick(e.clientX,e.clientY);else choose(pickAt(e.clientX,e.clientY));}
    down=null;}
  pinch=0;
}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
function onWheel(e){e.preventDefault();fly=null;touch();zoomAt(Math.exp(e.deltaY*.0012),e.clientX,e.clientY);}
canvas.addEventListener('wheel',onWheel,{passive:false});
/* unit icons are DOM overlays: forward wheel to the map so zooming works while the cursor is over a unit */
document.getElementById('units').addEventListener('wheel',onWheel,{passive:false});

function resize(){var w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();LINE_RES.value.set(w,h);}
window.addEventListener('resize',resize);resize();

/* country name labels: HTML overlay, projected onto the globe every frame */
