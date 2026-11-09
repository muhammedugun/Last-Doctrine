/* Main menu / title screen. Shown on load over the slowly spinning globe.
   New game -> country select; Continue / Load -> reuses loadGame() from 13-screens.js. Esc in country select returns here. */
var mmEl=document.createElement('div');mmEl.id='mainMenu';mmEl.setAttribute('role','dialog');mmEl.setAttribute('aria-labelledby','mmTitle');
document.body.appendChild(mmEl);
var mmView='home',mmMsg='',SCEN='classic';   /* scenario: 'classic' | 'real2024' (see 22-scenario-2024.js) */
function mmSaves(){var a=[];[1,2,3].forEach(function(s){var d=null;try{d=JSON.parse(localStorage.getItem('ld_save_'+s));}catch(e){}
  if(d&&typeof COUNTRIES!=='undefined'&&COUNTRIES[d.me])a.push({s:s,d:d});});return a;}
function mmRender(){
  var sv=mmSaves(),h='<div class="mmBox"><h1 id="mmTitle">Geoplanetical</h1><p class="mmSub">'+TX('Son Doktrin','The Last Doctrine')+'</p>';
  if(mmView==='home'){
    var last=sv.slice().sort(function(a,b){return b.d.ts-a.d.ts;})[0];
    h+='<div class="mmBtns"><button type="button" class="pri" data-m="new">'+TX('Yeni oyun','New game')+'</button>'
      +'<button type="button" data-m="cont"'+(last?'':' disabled')+'>'+TX('Devam et','Continue')+(last?'<small>'+esc(COUNTRIES[last.d.me].n)+'</small>':'')+'</button>'
      +'<button type="button" data-m="load"'+(sv.length?'':' disabled')+'>'+TX('Oyun yükle','Load game')+'</button>'
      +'<button type="button" data-m="set">'+TX('Ayarlar','Settings')+'</button></div>';
  }else if(mmView==='scen'){
    h+='<h2>'+TX('Senaryo seç','Choose scenario')+'</h2><div class="mmBtns">'
      +'<button type="button" class="pri" data-sc="classic">'+TX('Mevcut senaryo','Current scenario')+'<small>'+TX('Temiz sayfa: savaş ve ittifak yok','Clean slate: no wars or alliances')+'</small></button>'
      +'<button type="button" data-sc="real2024">'+TX('2024 dünya senaryosu','2024 world scenario')+'<small>'+TX('Gerçek 2024 ilişkileri: savaşlar, ittifaklar, güven','Real 2024 relations: wars, alliances, trust')+'</small></button>'
      +'<button type="button" data-m="back">'+TX('Geri','Back')+'</button></div>';
  }else{
    h+='<h2>'+TX('Oyun yükle','Load game')+'</h2><div class="mmSaves">';
    sv.forEach(function(x){var d=x.d;
      h+='<button type="button" data-ld="'+x.s+'"><b>'+esc(COUNTRIES[d.me].n)+'</b><span>'+new Date(Date.UTC(2024,0,1)+Math.floor(d.tH)*3600000).toISOString().slice(0,10)+' · '+esc(new Date(d.ts).toLocaleString(LOCALE()))+'</span></button>';});
    h+='</div><div class="mmBtns"><button type="button" data-m="back">'+TX('Geri','Back')+'</button></div>';
  }
  if(mmMsg)h+='<p class="mmMsg">'+esc(mmMsg)+'</p>';
  mmEl.innerHTML=h+'</div>';
  var f=mmEl.querySelector('button:not([disabled])');if(f&&!mmEl.hidden)f.focus({preventScroll:true});
}
function mmShow(v){mmView=v||'home';mmMsg='';mmEl.hidden=false;document.body.classList.add('inmenu');mmRender();}
function mmHide(){mmEl.hidden=true;document.body.classList.remove('inmenu');}
function mmLoad(s){
  loadGame(s);
  if(phase==='play'){mmHide();}else{mmMsg=TX('Kayıt yüklenemedi.','Could not load save.');mmRender();}
}
mmEl.addEventListener('click',function(e){var b=e.target.closest('button');if(!b||b.disabled)return;
  if(b.hasAttribute('data-ld')){mmLoad(+b.getAttribute('data-ld'));return;}
  if(b.hasAttribute('data-sc')){SCEN=b.getAttribute('data-sc');mmHide();return;}
  var m=b.getAttribute('data-m');
  if(m==='new'){mmView='scen';mmRender();}
  else if(m==='cont'){var l=mmSaves().sort(function(a,b){return b.d.ts-a.d.ts;})[0];if(l)mmLoad(l.s);}
  else if(m==='load'){mmView='load';mmRender();}
  else if(m==='back'){mmView='home';mmRender();}
  else if(m==='set')toggleSettings(true);
});
/* Esc: load list -> home; country select -> main menu (not while settings/modals are open) */
window.addEventListener('keydown',function(e){
  if(e.key!=='Escape'||!setEl.hidden||document.querySelector('.modal:not([hidden])'))return;
  if(!mmEl.hidden){if(mmView!=='home'){mmView='home';mmRender();}return;}
  if(phase==='select'&&!/INPUT/.test(e.target.tagName)){mmShow();}
});
/* "Main menu" button inside the in-game menu */
(function(){var o=gmM.b;
  new MutationObserver(function(){var offs=o.querySelector('.offs');if(!offs||offs.querySelector('[data-mm]'))return;
    var b=document.createElement('button');b.type='button';b.setAttribute('data-mm','1');b.textContent=TX('Ana menü','Main menu');offs.insertBefore(b,offs.firstChild);}).observe(o,{childList:true});
  o.addEventListener('click',function(e){var b=e.target.closest('[data-mm]');if(!b)return;e.stopPropagation();
    scClose(gmM.o);if(phase==='play')document.getElementById('meChange').click();mmShow();},true);})();
/* language change re-renders */
var _mmLR=langRefresh;langRefresh=function(){_mmLR();if(!mmEl.hidden)mmRender();};
/* slow idle rotation behind the menu */
(function spinIdle(){requestAnimationFrame(spinIdle);if(!mmEl.hidden&&!document.hidden)spin.rotation.y+=.0014;})();
mmShow();
