/* ---------- UNIT PORTRAIT PHOTOS ----------
   Real photographs are used ONLY for the unit-card portrait (unitPortrait, used by 13b-troop-dock.js).
   Map markers use the flat unit icons (unitIcon, 13c-unit-icons.js).
   Files: img/units/<unitId>.jpg. Missing file -> the generic card icon fallback is kept. */
var UNIT_PHOTO_DIR='img/units/';
var UNIT_PHOTO_OK={};
/* files that really exist in img/units/ (add new photos here): missing ones are skipped silently instead of causing a 404 in the console */
var UNIT_PHOTO_HAVE={};'air_assault_e.jpg air_assault_w.jpg air_defense.jpg attack_heli.jpg bomber_e.jpg bomber_w.jpg destroyer_e.jpg destroyer_w.jpg fighter.jpg fighter_w.jpg frigate.jpg ground_support.jpg howitzer.jpg infantry.jpg infantry_w.jpg light_tank.jpg mechanized.jpg missile_launcher.jpg mlrs.jpg recon_heli_e.jpg recon_heli_w.jpg recon_vehicle.jpg special_forces.jpg submarine.jpg tank_destroyer_e.jpg tank_destroyer_w.jpg tank_e.jpg tank_w.jpg uav.jpg uav_unarmed_e.jpg uav_unarmed_w.jpg'.split(' ').forEach(function(f){UNIT_PHOTO_HAVE[UNIT_PHOTO_DIR+f]=true;});   /* url -> false once a load failed */
/* Files: img/units/<unitId>_w.jpg (Western) and <unitId>_e.jpg (Eastern). Fallback chain: doctrine file -> legacy <unitId>.jpg -> generic icon. */
function unitPhotoUrl(uid,doc){return UNIT_PHOTO_DIR+uid+(doc?'_'+doc:'')+'.jpg';}
(function(){
  window.unitPortrait=function(uid,fallbackHtml,own){
    var doc=(own!=null&&own>=0&&typeof doctrineOf==='function')?doctrineOf(own):'w';
    var chain=[unitPhotoUrl(uid,doc),unitPhotoUrl(uid)].filter(function(u){return UNIT_PHOTO_OK[u]!==false&&UNIT_PHOTO_HAVE[u];});
    if(!chain.length)return fallbackHtml;
    window.__upNext=window.__upNext||function(im){
      var l=(im.getAttribute('data-chain')||'').split('|').filter(Boolean);UNIT_PHOTO_OK[im.getAttribute('src')]=false;
      var n=l.shift();if(n&&UNIT_PHOTO_OK[n]!==false){im.setAttribute('data-chain',l.join('|'));im.src=n;}else im.outerHTML=im.getAttribute('data-fb');};
    return '<img class="uPhotoCard" alt="" draggable="false" src="'+chain[0]+'" data-chain="'+chain.slice(1).join('|')+'" onerror="__upNext(this)" data-fb="'+fallbackHtml.replace(/"/g,'&quot;')+'">';
  };
  /* map markers: flat icons instead of 3D figures/photos */
  unitBadge=function(m,extra){
    var hp=Math.max(0,Math.min(100,100*m.hp/(m.max||1))),pips='';
    for(var i=0;i<Math.min(m.lv||1,5);i++)pips+='<b></b>';
    return '<em class="ic">'+unitIcon(m.uid)+'</em><u class="pp">'+pips+'</u><s class="hb"><i class="gh" style="width:'+hp.toFixed(0)+'%"></i><i style="width:'+hp.toFixed(0)+'%"></i></s>'+(extra||'');
  };
  UNITS_ON.forEach(function(m){bLabel(m);});
})();
