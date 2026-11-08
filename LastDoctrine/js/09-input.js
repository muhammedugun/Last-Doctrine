document.getElementById('cClose').addEventListener('click',function(){choose(-1);});
window.addEventListener('keydown',function(e){if(e.key==='Escape'){selectUnit(0);choose(-1);}});

canvas.addEventListener('pointerdown',function(e){
  fly=null;canvas.setPointerCapture(e.pointerId);pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(pts.size===1)down={x:e.clientX,y:e.clientY,moved:false};else if(down)down.moved=true;
  dragging=true;lx=e.clientX;ly=e.clientY;vx=vy=0;pinch=0;
});
canvas.addEventListener('pointermove',function(e){
  if(!pts.has(e.pointerId)){if(e.pointerType==='mouse')hover(pickAt(e.clientX,e.clientY));return;}
  pts.set(e.pointerId,{x:e.clientX,y:e.clientY});
  if(down&&Math.hypot(e.clientX-down.x,e.clientY-down.y)>5){down.moved=true;touch();}
  if(pts.size>=2){var a=Array.from(pts.values()),d=Math.hypot(a[0].x-a[1].x,a[0].y-a[1].y);if(pinch)zoom(pinch/d);pinch=d;return;}
  var k=.0034*Math.max(.03,camera.position.z-1)/2.4,dx=e.clientX-lx,dy=e.clientY-ly;lx=e.clientX;ly=e.clientY;
  vx=dx*k;vy=dy*k;spin.rotation.y+=vx;pivot.rotation.x=Math.max(-1.3,Math.min(1.3,pivot.rotation.x+vy));
});
function up(e){
  var had=pts.has(e.pointerId);pts.delete(e.pointerId);
  if(pts.size===0){dragging=false;
    if(had&&down&&!down.moved&&e.type==='pointerup'){touch();if(fireId)fireClick(e.clientX,e.clientY);else if(mvId)troopMoveClick(e.clientX,e.clientY);else choose(pickAt(e.clientX,e.clientY));}
    down=null;}
  pinch=0;
}
canvas.addEventListener('pointerup',up);canvas.addEventListener('pointercancel',up);
function onWheel(e){e.preventDefault();fly=null;touch();zoom(Math.exp(e.deltaY*.0012));}
canvas.addEventListener('wheel',onWheel,{passive:false});
/* unit icons are DOM overlays: forward wheel to the map so zooming works while the cursor is over a unit */
document.getElementById('units').addEventListener('wheel',onWheel,{passive:false});

function resize(){var w=window.innerWidth,h=window.innerHeight;renderer.setSize(w,h,false);camera.aspect=w/h;camera.updateProjectionMatrix();LINE_RES.value.set(w,h);}
window.addEventListener('resize',resize);resize();

/* country name labels: HTML overlay, projected onto the globe every frame */
