/* ---------- armed groups (2024 real-world scenario) ----------
   Non-state factions. They are appended to WORLD.c BEFORE 02-world.js builds COUNTRIES, so every per-country array (OWNER / OWNED / REG_OF / colours / AI tables) already has a slot for them.
   They own NO land in the classic scenario (REG_OF empty -> not playable, not in the country picker, not in the diplomacy list).
   In the 'real2024' scenario 23-groups.js transfers the listed provinces to them at game start.
   regs     = province (region) ids of WORLD.r that the group holds in 2024
   enemies  = countries the group is at war with (the host countries of its provinces are added automatically)
   sponsor  = country that backs the group as a proxy (alliance + periodic reinforcements), or null
   str      = army-strength multiplier, col = map colour
   Country names are the Turkish names of WORLD.c. Hamas, Hezbollah and the Houthis are intentionally NOT included. */
var GROUPS=[
  {n:'IŞİD (ISIS)',        regs:[1231,1223],  enemies:['Suriye','Irak','Türkiye','İran'],                sponsor:null,                           str:1.0,col:[38,38,38]},
  {n:'HTŞ (HTS)',          regs:[821],        enemies:['Suriye'],                                       sponsor:null,                           str:1.5,col:[96,92,36]},
  {n:'YPG',                regs:[814,816],    enemies:['Suriye','Türkiye'],                              sponsor:'Amerika Birleşik Devletleri',  str:1.6,col:[205,170,40]},
  {n:'PKK',                regs:[319],        enemies:['Türkiye','Irak'],                                sponsor:null,                           str:.9, col:[160,32,32]},
  {n:'TTP',                regs:[1196],       enemies:['Pakistan'],                                      sponsor:null,                           str:.9, col:[70,90,60]},
  {n:'AQAP',               regs:[1757,1758],  enemies:['Yemen','Suudi Arabistan'],                       sponsor:null,                           str:.8, col:[90,60,90]},
  {n:'Eş-Şebab (Al-Shabaab)',regs:[1743,34],  enemies:['Somali','Kenya','Etiyopya'],                     sponsor:null,                           str:1.0,col:[120,70,30]},
  {n:'Boko Haram / ISWAP', regs:[484,981],    enemies:['Nijerya','Kamerun','Çad','Nijer'],               sponsor:null,                           str:1.0,col:[60,60,100]},
  {n:'JNIM',               regs:[1010,1009,1348],enemies:['Mali','Burkina Faso','Nijer'],               sponsor:null,                           str:1.0,col:[110,50,50]}
];
(function(){
  var W=window.WORLD_DATA;
  GROUPS.forEach(function(g){
    g.ci=W.c.length;
    W.c.push({n:g.n,k:'GRP'+g.ci,p:1000000,g:2000,t:'Silahlı grup',z:0,area:1000});
  });
})();
