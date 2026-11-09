/* ---------- ACCESSIBILITY: motion + screen shake (25-access.js) ----------
   Reduce motion: "System" follows the OS setting (prefers-reduced-motion), "Reduced" / "Full" override it. It is the single source for cfxCalm()
   (21b-world-fx.js, used by the camera effects, 24-juice.js and the atmosphere): when reduced there is no shake, zoom punch, camera nudge, slow-mo,
   vignette pulse, popups, spring bounces, count/tween animation or cloud drift; hit and number flashes become a calm colour fade; CSS panel motion is switched off.
   Screen shake: its own on/off switch (also turns off the zoom punch). Saved in localStorage 'ld_a11y'. */
var A11Y={motion:'auto',shake:true};
try{var _a=JSON.parse(localStorage.getItem('ld_a11y')||'null');if(_a){if(['auto','reduce','full'].indexOf(_a.motion)>=0)A11Y.motion=_a.motion;if(typeof _a.shake==='boolean')A11Y.shake=_a.shake;}}catch(e){}
function a11ySave(){try{localStorage.setItem('ld_a11y',JSON.stringify(A11Y));}catch(e){}}
function a11yReduced(){return A11Y.motion==='reduce'||(A11Y.motion==='auto'&&!!(cfxRM&&cfxRM.matches));}
cfxCalm=function(){return a11yReduced();};
function a11yApply(){
  document.documentElement.setAttribute('data-motion',a11yReduced()?'reduce':'full');
  CFX_CFG.shake=A11Y.shake?1:0;CFX_CFG.punch=A11Y.shake?1:0;
  if(!A11Y.shake||a11yReduced()){cfxTrauma=0;cfxPunchE=null;}
  var g;
  g=document.getElementById('a11yMotion');if(g)Array.prototype.forEach.call(g.children,function(b){b.setAttribute('aria-pressed',String(b.getAttribute('data-v')===A11Y.motion));});
  g=document.getElementById('a11yShake');if(g)Array.prototype.forEach.call(g.children,function(b){b.setAttribute('aria-pressed',String((b.getAttribute('data-v')==='on')===A11Y.shake));});
}
if(cfxRM){var _chg=function(){a11yApply();};if(cfxRM.addEventListener)cfxRM.addEventListener('change',_chg);else if(cfxRM.addListener)cfxRM.addListener(_chg);}
Object.assign(I18N.en,{a11y:'Accessibility',motionLbl:'Reduce motion',motAuto:'System',motReduce:'Reduced',motFull:'Full',shakeLbl:'Screen shake',on:'On',off:'Off'});
Object.assign(I18N.tr,{a11y:'Erişilebilirlik',motionLbl:'Hareketi azalt',motAuto:'Sistem',motReduce:'Azaltılmış',motFull:'Tam',shakeLbl:'Ekran sarsıntısı',on:'Açık',off:'Kapalı'});
(function(){
  var box=document.getElementById('setBox');if(!box)return;
  var w=document.createElement('div');w.id='a11yBox';
  function seg(id,lbl,opts){return '<div class="setRow"><span id="'+id+'L" data-i18n="'+lbl+'">'+t(lbl)+'</span><div class="segOpts" id="'+id+'" role="group" aria-labelledby="'+id+'L">'+
    opts.map(function(o){return '<button type="button" data-v="'+o[0]+'" data-i18n="'+o[1]+'">'+t(o[1])+'</button>';}).join('')+'</div></div>';}
  w.innerHTML='<div class="setRow sndHead"><span data-i18n="a11y">'+t('a11y')+'</span></div>'+
    seg('a11yMotion','motionLbl',[['auto','motAuto'],['reduce','motReduce'],['full','motFull']])+
    seg('a11yShake','shakeLbl',[['on','on'],['off','off']]);
  box.appendChild(w);
  w.addEventListener('click',function(e){var b=e.target.closest('button[data-v]');if(!b)return;
    if(b.parentNode.id==='a11yMotion')A11Y.motion=b.getAttribute('data-v');else A11Y.shake=b.getAttribute('data-v')==='on';
    a11ySave();a11yApply();});
})();
a11yApply();

/* hit flash: a calm red outline fade instead of the white strobe when motion is reduced */
(function(){var cf=cfxFlash;cfxFlash=function(m){
  if(cfxCalm()){var el=m&&m.el;if(el&&m.vis&&el.animate)el.animate([{boxShadow:'0 0 0 3px rgba(255,120,100,.9)'},{boxShadow:'0 0 0 3px rgba(255,120,100,0)'}],{duration:500});return;}
  return cf.apply(this,arguments);};})();
