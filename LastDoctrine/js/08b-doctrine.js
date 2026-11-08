/* ---- doctrines and unit level names ----
   Two doctrines: 'w' (Western) and 'e' (Eastern). Every country has ONE fixed doctrine (no selection screen, nobody chooses):
   the player's country and AI countries use their own country's doctrine. Doctrine only changes names / look of units; stats are shared.
   Country table (Appendix B equivalent): DOC_EAST below, keyed by the country name used in WORLD data. Any country NOT listed = Western. */
/* Appendix B: the countries listed here use the Eastern doctrine (ISO codes of the map data, WORLD.c[].k); every other country is Western.
   DOC_ALIAS maps spec codes that differ in the map data (South Sudan SSD -> SDS); DOC_DEP lets a dependent territory follow its sovereign (Hong Kong / Macau -> China). */
var DOC_EAST=['BLR','RUS','SRB','ARM','CHN','PRK','IRN','IRQ','SYR','YEM','AFG','IND','PAK','BGD','LKA','NPL','BTN','MMR','LAO','KHM','VNM','MNG','KAZ','KGZ','TJK','TKM','UZB','PSX',
  'DZA','LBY','SDN','SSD','ERI','ETH','AGO','ZWE','ZMB','MOZ','NAM','TZA','UGA','BDI','MLI','BFA','NER','TCD','CAF','COG','GNQ','GIN','MRT','MDG','VEN','CUB','NIC','BOL'];
var DOC_ALIAS={SSD:'SDS'},DOC_DEP={HKG:'CHN',MAC:'CHN'};
var DOC_EAST_SET={};DOC_EAST.forEach(function(k){DOC_EAST_SET[DOC_ALIAS[k]||k]=1;});
function doctrineOf(ci){var c=WORLD.c[ci],k=c&&c.k;if(k&&DOC_DEP[k])k=DOC_DEP[k];return k&&DOC_EAST_SET[k]?'e':'w';}
function doctrineName(d){return d==='e'?TX('Doğu doktrini','Eastern doctrine'):TX('Batı doktrini','Western doctrine');}
/* per unit id: [Lv.1, Lv.2, Lv.3] for each doctrine (proper designations, same in all languages) */
var UNIT_LV={
 infantry:{w:['M4A1 Rifle Squad','M27 IAR Squad','XM7 Rifle Squad'],e:['AK-74M Squad','AK-12 Squad','Ratnik-3 Squad']},
 mechanized:{w:['M2A2 Bradley','M2A3 Bradley','M2A4E1 Bradley'],e:['BMP-2','BMP-3','T-15 Armata']},
 air_assault:{w:['UH-60L Assault','UH-60M Assault','HH-60W Assault'],e:['Mi-8T Assault','Mi-8AMTSh Assault','Mi-171Sh Assault']},
 special_forces:{w:['Green Berets','Delta Force','JSOC Task Force'],e:['Spetsnaz GRU','Spetsnaz Alfa','Spetsnaz SSO']},
 recon_vehicle:{w:['M1127 Stryker RV','Ajax','Ajax Block 2'],e:['BRDM-2','BRM-3K Rys','Tigr-M Recon']},
 light_tank:{w:['AMX-10RC','Centauro II','M10 Booker'],e:['PT-76B','2S25 Sprut-SD','ZTQ-15']},
 tank:{w:['M1A1 Abrams','M1A2 Abrams','M1A3 Abrams'],e:['T-72B3','T-90M','T-14 Armata']},
 tank_destroyer:{w:['M1134 Stryker ATGM','Jaguar 1','Jaguar 2'],e:['9P149 Shturm-S','9P157 Khrizantema-S','Kornet-D1']},
 howitzer:{w:['M109A6 Paladin','M109A7 Paladin','PzH 2000'],e:['2S3 Akatsiya','2S19 Msta-S','2S35 Koalitsiya']},
 mlrs:{w:['M270 MLRS','M142 HIMARS','M270A2 MLRS'],e:['BM-21 Grad','BM-27 Uragan','BM-30 Smerch']},
 air_defense:{w:['Patriot PAC-2','Patriot PAC-3','Patriot PAC-3 MSE'],e:['S-300PS','S-400 Triumf','S-500 Prometey']},
 missile_launcher:{w:['MGM-140 ATACMS','PrSM','LRHW Dark Eagle'],e:['OTR-21 Tochka','9K720 Iskander-M','DF-17 Hypersonic']},
 recon_heli:{w:['OH-58D Kiowa','MH-6M Little Bird','Bell 360 Invictus'],e:['Mi-2','Ka-226','Z-19']},
 attack_heli:{w:['AH-64D Apache','AH-64E Apache','AH-64E V6 Apache'],e:['Mi-24P','Mi-28N','Ka-52M']},
 fighter:{w:['F-15C Eagle','F-22A Raptor','F-47 NGAD'],e:['Su-27SM','Su-35S','Su-57']},
 ground_support:{w:['A-10A Thunderbolt','A-10C Thunderbolt II','F-15EX Eagle II'],e:['Su-25','Su-25SM3','Su-34']},
 bomber:{w:['B-52H Stratofortress','B-1B Lancer','B-21 Raider'],e:['Tu-95MS','Tu-160M','PAK DA']},
 uav:{w:['MQ-1C Gray Eagle','MQ-9A Reaper','XQ-58 Valkyrie'],e:['Orion','Altius-M','S-70 Okhotnik']},
 uav_unarmed:{w:['RQ-7 Shadow','RQ-4A Global Hawk','RQ-180'],e:['Orlan-10','Forpost-R','Orlan-30']},
 frigate:{w:['FFG-7 Perry','FREMM','Constellation'],e:['Krivak III','Admiral Grigorovich','Admiral Gorshkov']},
 destroyer:{w:['Arleigh Burke Fl.I','Arleigh Burke Fl.IIA','Arleigh Burke Fl.III'],e:['Sovremenny','Udaloy II','Lider']},
 submarine:{w:['Los Angeles','Virginia','Virginia Block V'],e:['Kilo (877)','Kilo (636.3)','Yasen-M']}
};
/* name of a unit type at a level for a country's doctrine; ci<0 or unknown unit = generic name */
function unitName(uid,lv,ci){var u=unitOf(uid),e=UNIT_LV[uid];if(!u)return uid;if(!e||ci==null||ci<0)return u.n;
  return e[doctrineOf(ci)][Math.min(Math.max(Math.floor(+lv)||1,1),MAX_LVL)-1];}
/* map label: doctrine colour edge (CSS data-doc) + level pips; model name is the unit's appearance */
function unitLabel(m){return unitName(m.uid,m.lv,m.own).slice(0,16)+' '+'▪'.repeat(m.lv||1);}
