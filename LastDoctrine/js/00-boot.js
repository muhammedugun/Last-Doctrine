/* Geoplanetical boot: shared DOM handles + Three.js guard */
var loadEl=document.getElementById('load'),hintEl=document.getElementById('hint');
if(!window.THREE){loadEl.textContent=t('threeFail');throw new Error(t('threeFail'));}
/* settings menu */
var setEl=document.getElementById('settings'),langOpts=document.getElementById('langOpts');
function onLangChange(){
  langOpts.innerHTML='';
  LANGS.forEach(function(l){var b=document.createElement('button');b.type='button';b.textContent=l.label;b.setAttribute('aria-pressed',l.id===LANG);
    b.onclick=function(){setLang(l.id);};langOpts.appendChild(b);});
  if(typeof langRefresh==='function')langRefresh();
}
function toggleSettings(on){setEl.hidden=!on;}
document.getElementById('setBtn').onclick=function(){toggleSettings(setEl.hidden);};
document.getElementById('setClose').onclick=function(){toggleSettings(false);};
setEl.addEventListener('click',function(e){if(e.target===setEl)toggleSettings(false);});
window.addEventListener('keydown',function(e){if(e.key==='Escape'&&!setEl.hidden){toggleSettings(false);e.stopImmediatePropagation();}},true);
applyLang();
