/* ---------- UNIT VISUALS ----------
   Every troop on the map is drawn as a badge: a silhouette of its unit type (inline SVG, 32x24 viewBox, fill = currentColor),
   level pips, a small health bar and the component count. Badge colour comes from the owner relation class (me / al / en / ne, set in unitsRefresh);
   the doctrine colour is a small corner tab (data-doc). Overrides bLabel (04-units.js / 13-screens.js) and xpLabel (04e-transport.js). */
var UNIT_ICON=(function(){
  var W='<circle cx="8" cy="19" r="2.2"/><circle cx="14" cy="19" r="2.2"/><circle cx="20" cy="19" r="2.2"/><circle cx="26" cy="19" r="2.2"/>';
  var T='<path d="M3 17h26l-2 4H5z"/><circle cx="7" cy="19" r="1.4" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="12" cy="19" r="1.4" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="17" cy="19" r="1.4" fill="none" stroke="currentColor" stroke-width="1"/><circle cx="22" cy="19" r="1.4" fill="none" stroke="currentColor" stroke-width="1"/>';
  var man='<circle cx="16" cy="5" r="3"/><path d="M12 9.5h8l1.2 7H18V23h-1.8v-5h-.4v5H14v-6.5h-3.2z"/>';
  var heli=function(w){return '<path d="M7 12c0-3 3-5 7-5s6 2 6 5-3 4-7 4H9z"/><path d="M19 11h10v2H19z"/><path d="M28 8l2 5h-3z"/><rect x="4" y="5" width="22" height="1.3" rx=".6"/><rect x="13" y="6" width="2" height="2"/><path d="M8 19h14" stroke="currentColor" stroke-width="1.4"/><path d="M11 16v3M18 16v3" stroke="currentColor" stroke-width="1.2"/>'+(w||'');};
  return {
    infantry:man+'<rect x="20" y="11" width="9" height="1.6" rx=".8"/>',
    mechanized:'<path d="M3 17V13l4-4h12l4 4h6v4z"/><rect x="10" y="6" width="7" height="3" rx="1"/><rect x="16" y="6.8" width="9" height="1.3"/>'+W,
    air_assault:'<path d="M5 8a11 7 0 0 1 22 0z"/><path d="M6 8.5l9 8.5M26 8.5l-9 8.5M16 8.5V17" stroke="currentColor" stroke-width=".8" fill="none"/><circle cx="16" cy="16" r="1.8"/><path d="M13.5 18.5h5l.8 5h-1.6v-2.5h-.4v2.5h-1.4v-2.5h-.4v2.5h-1.6z"/>',
    special_forces:man+'<rect x="20" y="11" width="9" height="1.6" rx=".8"/><path d="M5 4l1.2 2.4 2.6.4-1.9 1.8.5 2.6L5 10l-2.4 1.2.5-2.6L1.2 6.8l2.6-.4z"/>',
    recon_vehicle:'<path d="M4 17v-4l4-3h10l5 4h5v3z"/><rect x="11" y="6" width="5" height="3.5" rx="1"/><path d="M22 10V3" stroke="currentColor" stroke-width="1"/>'+'<circle cx="9" cy="19" r="2.4"/><circle cx="23" cy="19" r="2.4"/>',
    light_tank:'<path d="M9 13h13l2 3H7z"/><rect x="21" y="13.8" width="9" height="1.4"/>'+T,
    tank:'<path d="M8 10h11l2 3h-1v3H6v-3z"/><rect x="20" y="10.6" width="11" height="1.6"/>'+T,
    tank_destroyer:'<path d="M4 17l3-5h13l3 5z"/><rect x="18" y="12.3" width="13" height="1.6"/>'+T,
    howitzer:'<path d="M3 20h22l-1-3H5z"/><path d="M9 16l16-11 1.6 2.2L11 17z"/><circle cx="9" cy="19" r="3"/><path d="M4 18l-2 4h4z"/>',
    mlrs:'<path d="M3 17h26v3H3z"/><rect x="3" y="13" width="7" height="4" rx="1"/><path d="M12 15l15-10 1.2 1.6L13 17zM15 17l14-9.5 1 1.5L16.5 18z"/>'+'<circle cx="8" cy="20" r="2"/><circle cx="16" cy="20" r="2"/><circle cx="25" cy="20" r="2"/>',
    air_defense:'<path d="M3 18h26v2H3z"/><path d="M11 17L9 6l2-.4 3 11zM15 17l-1-12 2.2-.1 1.6 12zM19 17l1-11 2 .4L23 17z"/><rect x="3" y="14" width="6" height="4" rx="1"/>'+'<circle cx="8" cy="20" r="2"/><circle cx="16" cy="20" r="2"/><circle cx="25" cy="20" r="2"/>',
    missile_launcher:'<path d="M3 18h26v2H3z"/><rect x="3" y="14" width="6" height="4" rx="1"/><path d="M12 17L22 3l2.6 1.8L26 9 15 17z"/><path d="M21 3l3-1 1 3z"/>'+'<circle cx="8" cy="20" r="2"/><circle cx="16" cy="20" r="2"/><circle cx="25" cy="20" r="2"/>',
    recon_heli:heli(),
    attack_heli:heli('<rect x="11" y="14" width="10" height="1.6"/><rect x="9" y="12.5" width="3" height="3" rx=".5"/><rect x="20" y="12.5" width="3" height="3" rx=".5"/>'),
    fighter:'<path d="M16 1l2 8 9 8v2.5l-9-3-.6 4.5 3 2.5V24h-8v-.5l3-2.5-.6-4.5-9 3V17l9-8z"/>',
    ground_support:'<path d="M15 1h2l1 8 12 3v3l-12-1-.5 6 3.5 2v1.5h-9V22l3.5-2-.5-6-12 1v-3l12-3z"/>',
    bomber:'<path d="M16 2l2 5 13 11v3l-9-3-1.5 3 1.5 2v1h-12v-1l1.5-2-1.5-3-9 3v-3l13-11z"/>',
    uav:'<path d="M15 3h2l.8 6L31 11v2l-13.2-.5-.4 7 2.6 2v1.5h-8V21.5l2.6-2-.4-7L1 13v-2l13.2-2z"/><path d="M9 14v3M23 14v3" stroke="currentColor" stroke-width="1.6"/>',
    uav_unarmed:'<path d="M15 3h2l.8 6L31 11v2l-13.2-.5-.4 7 2.6 2v1.5h-8V21.5l2.6-2-.4-7L1 13v-2l13.2-2z"/><circle cx="16" cy="8" r="1.6" fill="none" stroke="currentColor" stroke-width="1"/>',
    frigate:'<path d="M2 15h28l-4 6H6z"/><path d="M9 15v-4h9v4z"/><path d="M12 11V6h2v5zM20 15v-3h5v3z"/><rect x="18" y="9" width="7" height="1.4"/>',
    destroyer:'<path d="M1 15h30l-3 6H5z"/><path d="M7 15v-3h5v3zM13 15v-5h7v5zM22 15v-3h5v3z"/><path d="M16 10V4h1.6v6zM9 12V8h1.4v4z"/><rect x="23" y="9.6" width="5" height="1.4"/>',
    submarine:'<path d="M2 15c0-3 3-5 8-5h14c4 0 6 2 6 5s-2 5-6 5H10c-5 0-8-2-8-5z"/><path d="M13 10V5h5v5z"/><path d="M15 5V2h1.6v3z"/><path d="M29 12l3-3v9l-3-3z"/>',
    transport_ship:'<path d="M2 16h28l-4 5H6z"/><rect x="5" y="9" width="6" height="6"/><rect x="12" y="9" width="6" height="6"/><rect x="19" y="11" width="4" height="4"/><rect x="24" y="6" width="4" height="9"/>'
  };
})();
function unitIcon(uid){return '<svg viewBox="0 0 32 24" aria-hidden="true" fill="currentColor">'+(UNIT_ICON[uid]||UNIT_ICON.infantry)+'</svg>';}
function unitBadge(m,extra){
  var hp=Math.max(0,Math.min(100,100*m.hp/(m.max||1))),pips='';
  for(var i=0;i<Math.min(m.lv||1,5);i++)pips+='<b></b>';
  return '<em class="ic">'+unitIcon(m.uid)+'</em><u class="pp">'+pips+'</u><s class="hb"><i class="gh" style="width:'+hp.toFixed(0)+'%"></i><i style="width:'+hp.toFixed(0)+'%"></i></s>'+(extra||'');
}
bLabel=function(m){
  var u=unitOf(m.uid);
  if(m.xship){xpLabel(m);return;}
  m.el.innerHTML=unitBadge(m,(m.cp||1)>=2?'<i class="cpb">'+m.cp+'</i>':'');
  m.el.dataset.doc=doctrineOf(m.own);
  m.el.title=unitName(m.uid,m.lv,m.own)+' ('+u.n+') · '+doctrineName(doctrineOf(m.own))+TX(' · Seviye ',' · Level ')+m.lv+TX(' · bileşen ',' · components ')+(m.cp||1)+TX(' · can ',' · HP ')+fmtN(m.hp)+' / '+fmtN(m.max);
};
xpLabel=function(m){
  var u=unitOf(m.uid),n=(m.cargo||[]).length;
  m.el.innerHTML=unitBadge(m,'<i class="cpb">'+n+'</i>');
  m.el.title=u.n+TX(' · yük: ',' · cargo: ')+(n?xpCargoText(m):TX('boş','empty'))+TX(' · can ',' · HP ')+fmtN(m.hp)+' / '+fmtN(m.max);
};
UNITS_ON.forEach(function(m){bLabel(m);});
