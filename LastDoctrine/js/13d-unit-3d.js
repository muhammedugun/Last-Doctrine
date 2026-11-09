/* ---------- 3D-LOOK UNIT FIGURES ----------
   Replaces the flat badge icons ON THE MAP with shaded, model-like figures (soldier, truck, tank, jet, ship...) that stand on a ground shadow,
   with a small team-colour flag (colour from the me/al/en/ne class via --uf). Menu/production icons (unitIcon) are untouched. */
var unitFig;
(function(){
  var d=document.createElementNS('http://www.w3.org/2000/svg','svg');
  d.setAttribute('width','0');d.setAttribute('height','0');d.style.position='absolute';
  function g(id,a,b,c){return '<linearGradient id="'+id+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+a+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient>';}
  d.innerHTML='<defs>'+g('uOl','#a9b97c','#56663f')+g('uOd','#6f7f52','#34402a')+g('uDk','#5b6052','#262a22')+g('uMt','#c3c9c8','#5f6767')+g('uTn','#cdb88a','#8a7650')+g('uSk','#f0c9a0','#c48f66')+g('uBk','#3d4038','#15170f')+g('uSea','#aab4b9','#4d5a60')+g('uAir','#b9c1c4','#58636a')+
    '<radialGradient id="uSh"><stop offset="0" stop-color="#000" stop-opacity=".55"/><stop offset="1" stop-color="#000" stop-opacity="0"/></radialGradient></defs>';
  document.body.appendChild(d);
  var SH=function(rx){return '<ellipse cx="24" cy="35" rx="'+(rx||15)+'" ry="3.6" fill="url(#uSh)"/>';};
  var FL='<path d="M38 4v15" stroke="#222" stroke-width="1.2"/><path d="M38.4 4.4h8l-2 2.6 2 2.6h-8z" style="fill:var(--uf,#fff)" stroke="#111" stroke-width=".5"/>';
  var wheel=function(x,y,r){return '<circle cx="'+x+'" cy="'+y+'" r="'+r+'" fill="url(#uBk)" stroke="#0c0d09" stroke-width=".6"/><circle cx="'+x+'" cy="'+y+'" r="'+(r*.42)+'" fill="#8b9088"/>';};
  var track=function(x1,x2,y){return '<rect x="'+x1+'" y="'+y+'" width="'+(x2-x1)+'" height="6" rx="3" fill="url(#uBk)" stroke="#0c0d09" stroke-width=".6"/>'+[0,1,2,3,4].map(function(i){return '<circle cx="'+(x1+4+i*(x2-x1-8)/4)+'" cy="'+(y+3)+'" r="1.7" fill="#7d8378"/>';}).join('');};
  var soldier=function(dark,extra){var b=dark?'uDk':'uOl',p=dark?'uBk':'uOd';return '<path d="M20 22l-1.5 11h4l1-8 1 8h4L27 22z" fill="url(#'+p+')" stroke="#1d2218" stroke-width=".5"/><rect x="18" y="32.5" width="5.5" height="2.5" rx="1" fill="#15170f"/><rect x="25" y="32.5" width="5.5" height="2.5" rx="1" fill="#15170f"/>'+
    '<path d="M17 12.5q7-3 14 0l1.4 11.5H15.6z" fill="url(#'+b+')" stroke="#1d2218" stroke-width=".6"/><rect x="19" y="17" width="4.2" height="4.5" rx=".8" fill="#2c3323"/><rect x="24.8" y="17" width="4.2" height="4.5" rx=".8" fill="#2c3323"/>'+
    '<path d="M16 14l-2.5 8 3 .8 2.6-7zM32 14l3 5.5-3 2-2.8-6z" fill="url(#'+b+')" stroke="#1d2218" stroke-width=".5"/>'+
    '<circle cx="24" cy="9.4" r="3.6" fill="url(#uSk)"/><path d="M19.6 9.6q.2-6 4.4-6t4.4 6q-4.4-2.2-8.8 0z" fill="url(#'+b+')" stroke="#1d2218" stroke-width=".6"/><path d="M19.2 9.8h9.6" stroke="#1d2218" stroke-width=".9"/>'+
    '<path d="M11 24.5l23-8.5 1 2.4-23 8.5z" fill="url(#uBk)" stroke="#000" stroke-width=".4"/><path d="M34 16l5-1.8.7 2-5 1.8z" fill="#222"/>'+(extra||'');};
  var truck='<path d="M5 29V19h17v10z" fill="url(#uTn)" stroke="#3a3322" stroke-width=".6"/><path d="M5 19l3-3h14l-0 3z" fill="#e2d1a6"/><path d="M22 29v-8l3-3h8l3 4v7z" fill="url(#uOl)" stroke="#1d2218" stroke-width=".6"/><path d="M26 19.5h6l2 3.5h-8z" fill="#7fa6b8" stroke="#1d2218" stroke-width=".4"/>'+wheel(11,30,3.6)+wheel(18,30,3.6)+wheel(31,30,3.6);
  var apc='<path d="M5 28V20l4-4h18l6 5h5v7z" fill="url(#uOl)" stroke="#1d2218" stroke-width=".7"/><path d="M9 16h18l2 2H7z" fill="#c9d69b"/><rect x="14" y="11" width="9" height="5" rx="1.5" fill="url(#uOd)" stroke="#1d2218" stroke-width=".6"/><rect x="22" y="12" width="11" height="1.6" fill="#222"/>'+wheel(10,30,3.6)+wheel(18,30,3.6)+wheel(26,30,3.6)+wheel(34,30,3.6);
  var turretTank=function(big){return track(5,39,28)+'<path d="M7 28v-5l4-3h22l4 3v5z" fill="url(#uOl)" stroke="#1d2218" stroke-width=".7"/><path d="M11 20h22l2 2H9z" fill="#c9d69b"/><path d="M15 20v-4l3-3h10l3 3v4z" fill="url(#uOd)" stroke="#1d2218" stroke-width=".7"/><rect x="28" y="'+(big?15:16)+'" width="'+(big?18:14)+'" height="'+(big?2.4:2)+'" rx="1" fill="url(#uDk)" stroke="#000" stroke-width=".4"/><circle cx="22" cy="14.5" r="2" fill="#2c3323"/>';};
  var rocketTruck=function(n){var r='';for(var i=0;i<n;i++)r+='<path d="M'+(13+i*4.2)+' 22L'+(25+i*4.2)+' 6l2.4 1.6L'+(16+i*4.2)+' 23z" fill="url(#uMt)" stroke="#2c3030" stroke-width=".5"/>';return '<path d="M4 29v-6h34v6z" fill="url(#uOl)" stroke="#1d2218" stroke-width=".6"/><rect x="4" y="17" width="8" height="7" rx="1.5" fill="url(#uOd)" stroke="#1d2218" stroke-width=".6"/>'+r+wheel(9,30,3.4)+wheel(18,30,3.4)+wheel(28,30,3.4)+wheel(36,30,3.4);};
  var heli=function(att){return '<ellipse cx="24" cy="20" rx="9" ry="6" fill="url(#uDk)" stroke="#111" stroke-width=".6"/><path d="M30 19h14v2.4H30z" fill="url(#uDk)" stroke="#111" stroke-width=".5"/><path d="M42 14l2.6 6.4h-3z" fill="#2c3030"/><path d="M17 19q0-5 5-5h2q3 0 4 5z" fill="#8fb4c4" stroke="#111" stroke-width=".5"/><rect x="3" y="11" width="36" height="1.5" rx=".7" fill="#202420" opacity=".85"/><rect x="22.8" y="12" width="2.4" height="4" fill="#202420"/><path d="M14 28h20M18 25v3M30 25v3" stroke="#111" stroke-width="1.4"/>'+(att?'<rect x="12" y="23" width="9" height="2" fill="#15170f"/><rect x="27" y="23" width="9" height="2" fill="#15170f"/>':'');};
  var jet=function(w){return '<path d="M24 3l2.4 10 15 11v3l-12-3.5-.6 5.4 3.4 3V34H17v-1.1l3.4-3-.6-5.4-12 3.5v-3l15-11z" fill="url(#uAir)" stroke="#2a3238" stroke-width=".7"/><path d="M24 4l1.2 8h-2.4z" fill="#6f7c84"/><path d="M22.6 10.5h2.8l.6 6h-4z" fill="#7fa6b8"/>'+(w||'');};
  var ship=function(len,tw){return '<path d="M2 24h44l-6 9H8z" fill="url(#uSea)" stroke="#2a3238" stroke-width=".7"/><path d="M2 24h44l-1.2 1.8H3.2z" fill="#8a2f2f"/>'+tw;};
  var F={
    infantry:soldier(0),
    special_forces:soldier(1,'<path d="M24 2l1 2h2l-1.6 1.4.6 2-2-1.2-2 1.2.6-2L21 4h2z" fill="#ffd27a"/>'),
    air_assault:soldier(0,'<path d="M10 4q14-7 28 0z" fill="#e8e8e0" stroke="#555" stroke-width=".6"/><path d="M12 4l9 6M36 4l-9 6" stroke="#555" stroke-width=".6"/>'),
    mechanized:apc,
    recon_vehicle:'<path d="M5 28v-8l5-4h15l6 5h6v7z" fill="url(#uTn)" stroke="#3a3322" stroke-width=".7"/><path d="M10 16h15l1.5 2H8z" fill="#e6d7ae"/><rect x="13" y="12" width="6" height="4" rx="1" fill="url(#uDk)"/><path d="M30 17V6" stroke="#222" stroke-width="1"/>'+wheel(11,30,3.8)+wheel(33,30,3.8),
    light_tank:turretTank(0),tank:turretTank(1),
    tank_destroyer:track(5,39,28)+'<path d="M6 28v-5l5-5h20l5 5v5z" fill="url(#uOl)" stroke="#1d2218" stroke-width=".7"/><path d="M11 18h20l2 2H9z" fill="#c9d69b"/><rect x="26" y="19" width="19" height="2.4" rx="1" fill="url(#uDk)" stroke="#000" stroke-width=".4"/>',
    howitzer:'<path d="M12 31l-8 4M12 31l-5-6" stroke="#222" stroke-width="2"/><path d="M10 21l26-16 2 3L13 26z" fill="url(#uDk)" stroke="#000" stroke-width=".5"/><path d="M9 29v-8h14v8z" fill="url(#uOl)" stroke="#1d2218" stroke-width=".6"/>'+wheel(16,30,4),
    mlrs:rocketTruck(3),air_defense:rocketTruck(3),missile_launcher:rocketTruck(1),
    recon_heli:heli(0),attack_heli:heli(1),
    fighter:jet(),ground_support:jet('<rect x="10" y="22" width="3" height="5" fill="#222"/><rect x="35" y="22" width="3" height="5" fill="#222"/>'),
    bomber:'<path d="M24 3l2.6 6 19 14v4l-12-3-1.6 5 2 3.6V34H14v-.4l2-3.6-1.6-5-12 3v-4l19-14z" fill="url(#uAir)" stroke="#2a3238" stroke-width=".7"/>',
    uav:'<path d="M23 8h2l.8 6L44 18v2l-18-1-.5 9 3 2.6V34H19v-3.4l3-2.6-.5-9L4 20v-2l18.2-4z" fill="url(#uAir)" stroke="#2a3238" stroke-width=".6"/>',
    uav_unarmed:'<path d="M23 8h2l.8 6L44 18v2l-18-1-.5 9 3 2.6V34H19v-3.4l3-2.6-.5-9L4 20v-2l18.2-4z" fill="url(#uAir)" stroke="#2a3238" stroke-width=".6"/><circle cx="24" cy="12" r="1.8" fill="#222"/>',
    frigate:ship(0,'<path d="M13 24v-6h14v6z" fill="url(#uSea)" stroke="#2a3238" stroke-width=".6"/><path d="M19 18v-8h2v8zM29 24v-4h8v4z" fill="#8c979c" stroke="#2a3238" stroke-width=".5"/><rect x="31" y="15" width="9" height="1.6" fill="#333"/>'),
    destroyer:ship(0,'<path d="M8 24v-4h8v4zM17 24v-8h10v8zM29 24v-5h9v5z" fill="url(#uSea)" stroke="#2a3238" stroke-width=".6"/><path d="M22 16V6h1.8v10z" fill="#8c979c"/><rect x="33" y="14" width="9" height="1.6" fill="#333"/>'),
    submarine:'<path d="M3 26c0-5 5-8 12-8h18c6 0 10 3 10 8s-4 8-10 8H15C8 34 3 31 3 26z" fill="url(#uDk)" stroke="#111" stroke-width=".7"/><path d="M18 18v-7h8v7z" fill="url(#uDk)" stroke="#111" stroke-width=".6"/><path d="M22 11V5h1.6v6z" fill="#222"/>',
    transport_ship:ship(0,'<rect x="7" y="15" width="8" height="9" fill="#b9573f" stroke="#222" stroke-width=".5"/><rect x="16" y="15" width="8" height="9" fill="#3f6fb9" stroke="#222" stroke-width=".5"/><rect x="25" y="17" width="6" height="7" fill="#c9a23f" stroke="#222" stroke-width=".5"/><rect x="34" y="10" width="6" height="14" fill="url(#uMt)" stroke="#222" stroke-width=".5"/>')
  };
  var AIR={fighter:1,ground_support:1,bomber:1,uav:1,uav_unarmed:1,recon_heli:1,attack_heli:1};
  unitFig=function(uid){
    var f=F[uid]||F.infantry;
    return '<svg viewBox="0 0 48 40" aria-hidden="true">'+(AIR[uid]?'<ellipse cx="24" cy="37" rx="13" ry="2.6" fill="url(#uSh)" opacity=".7"/><g transform="translate(0,-3)">':SH(uid==='infantry'||uid==='special_forces'||uid==='air_assault'?9:17)+'<g>')+f+'</g>'+FL+'</svg>';
  };
  unitBadge=function(m,extra){
    var hp=Math.max(0,Math.min(100,100*m.hp/(m.max||1))),pips='';
    for(var i=0;i<Math.min(m.lv||1,5);i++)pips+='<b></b>';
    return '<em class="ic">'+unitFig(m.uid)+'</em><u class="pp">'+pips+'</u><s class="hb"><i class="gh" style="width:'+hp.toFixed(0)+'%"></i><i style="width:'+hp.toFixed(0)+'%"></i></s>'+(extra||'');
  };
  UNITS_ON.forEach(function(m){bLabel(m);});
})();
