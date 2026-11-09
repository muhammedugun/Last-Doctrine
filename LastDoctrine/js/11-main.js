applyEnNames();
/* ---------- go ---------- */
setTimeout(function(){
  try{build(makeTextures());}catch(err){loadEl.textContent=t('buildFail')+err.message;return;}
  loadEl.classList.add('off');
  (function frame(){
    requestAnimationFrame(frame);
    if(!dragging){
      spin.rotation.y+=vx;pivot.rotation.x=Math.max(-1.3,Math.min(1.3,pivot.rotation.x+vy));vx*=.92;vy*=.92;
    }
    if(fly){var fy=wrap(fly.y-spin.rotation.y),fx=fly.x-pivot.rotation.x,fz=fly.z-camera.position.z;
      spin.rotation.y+=fy*.08;pivot.rotation.x+=fx*.08;camera.position.z+=fz*.08;vx=vy=0;
      if(Math.abs(fy)+Math.abs(fx)+Math.abs(fz)<.003)fly=null;}
    if(regMat){var bd=ss(BORDER_ZOOM[0],BORDER_ZOOM[1],camera.position.z);regMat.uniforms.uA.value=BORDER_A*bd;regMat.visible=bd>.003;}
    if(fogDirty)fogDraw();
    satFrame();
    if(typeof cfxCamPre==='function')cfxCamPre();   /* shake / zoom punch / province wipe (21b-world-fx.js): applied only around this frame's render + overlays */
    renderer.render(scene,camera);
    tickTime();updateLabels();unitsDraw();troopPanel();hudTick();
    if(typeof juiceFrame==='function')juiceFrame();
    if(typeof cfxCamPost==='function')cfxCamPost();
  })();
},60);

/* re-render open panels and cached text after a language change */
function langRefresh(){
  try{
    STATS_C={};troopSig='';bldSig=null;trdSig=null;resShown='';
    drawClock();syncSpd();
    UNITS_ON.forEach(function(m){bLabel(m);});
    if(selIdx>=0){if(phase==='select')pickCountry(selIdx);else chooseRegion(selIdx);}
    if(phase!=='select')drawRes();
    if(!listEl.hidden)renderList();
    provSig='';citiesSig='';renderProv(true);
  }catch(e){}
}
