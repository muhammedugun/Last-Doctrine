/* i18n: language dictionary + settings. Loaded before boot. Use t('key') for any UI text. */
var I18N={
tr:{
title:'Geoplanetical: 3D dünya prototipi',canvas:'Etkileşimli 3D dünya',hint:'Döndürmek için sürükle, bilgi için bir bölgeye tıkla. Shift+sürükle: alan seç · Ctrl+tık: gruba ekle.',close:'Kapat',
country:'Ülke',continent:'Kıta',population:'Ülke nüfusu',gdp:'Ülke GSYİH’si',csize:'Ülke boyutu',mainSide:'Ana / yan eyalet',rtype:'Eyalet türü',vp:'Zafer puanı',slot:'Bina slotu',capture:'Ele geçirme süresi',
startWith:'Bu ülkeyle başla',startText:'Oyuna başlamak için bir ülke seç: haritada ülkeye tıkla ya da adını ara.',search:'Ülke ara…',searchLabel:'Ülke ara',
yourCountry:'Ülken: ',change:'Değiştir',money:'Para ',material:'Malzeme ',research:'Araştırma ',manpower:'İnsan Gücü ',trade:'Ticaret ',perWeek:'/hafta',
timeSpeed:'Zaman hızı',pause:'Duraklat',lostTitle:'Oyunu kaybettin',lostText:'Tüm eyaletlerini kaybettin.',newGame:'Yeni oyun',
viewMode:'Görünüm modu',political:'Siyasi',politicalTip:'Siyasi harita: her ülkenin kendi rengi',satellite:'Uydu',satelliteTip:'Uydu görüntüsü',
loading:'Gezegen oluşturuluyor…',threeFail:'Three.js yüklenemedi.',buildFail:'Gezegen oluşturulamadı: ',
settings:'Ayarlar',language:'Dil',
cities:'Şehirler',cityList:'Şehir listesi',buildQueue:'Yapım sırası',sortBy:'Sırala',sortName:'Ad',sortType:'Tür',sortFree:'Boş slot',zoomIn:'Yakınlaştır',zoomOut:'Uzaklaştır',fitCountry:'Ülkene git',m_money:'Para',m_mat:'Malzeme',m_rp:'Araştırma Puanı',m_man:'İnsan Gücü',m_trade:'Ticaret (haftalık)'
},
en:{
title:'Geoplanetical: 3D world prototype',canvas:'Interactive 3D world',hint:'Drag to rotate, click a region for info. Shift+drag: select an area · Ctrl+click: add to group.',close:'Close',
country:'Country',continent:'Continent',population:'Country population',gdp:'Country GDP',csize:'Country size',mainSide:'Main / side province',rtype:'Province type',vp:'Victory points',slot:'Building slots',capture:'Capture time',
startWith:'Start with this country',startText:'Pick a country to start: click it on the map or search by name.',search:'Search country…',searchLabel:'Search country',
yourCountry:'Your country: ',change:'Change',money:'Money ',material:'Materials ',research:'Research ',manpower:'Manpower ',trade:'Trade ',perWeek:'/week',
timeSpeed:'Game speed',pause:'Pause',lostTitle:'You lost the game',lostText:'You lost all your provinces.',newGame:'New game',
viewMode:'View mode',political:'Political',politicalTip:'Political map: each country in its own color',satellite:'Satellite',satelliteTip:'Satellite imagery',
loading:'Generating planet…',threeFail:'Failed to load Three.js.',buildFail:'Failed to generate planet: ',
settings:'Settings',language:'Language',
cities:'Cities',cityList:'City list',buildQueue:'Build queue',sortBy:'Sort by',sortName:'Name',sortType:'Type',sortFree:'Free slots',zoomIn:'Zoom in',zoomOut:'Zoom out',fitCountry:'Go to your country',m_money:'Money',m_mat:'Materials',m_rp:'Research Points',m_man:'Manpower',m_trade:'Trade (weekly)'
}};
var LANGS=[{id:'en',label:'English'},{id:'tr',label:'Türkçe'}];
var LANG=(function(){try{var s=localStorage.getItem('ld_lang');if(I18N[s])return s;}catch(e){}
  return /^tr/i.test(navigator.language||'')?'tr':'en';})();
function t(k){return (I18N[LANG]&&I18N[LANG][k])||I18N.en[k]||k;}
/* applies data-i18n (text), data-i18n-aria, data-i18n-title, data-i18n-ph (placeholder) */
function applyLang(){
  document.documentElement.lang=LANG;document.title=t('title');
  [['data-i18n',null],['data-i18n-aria','aria-label'],['data-i18n-title','title'],['data-i18n-ph','placeholder']].forEach(function(p){
    var els=document.querySelectorAll('['+p[0]+']');
    for(var i=0;i<els.length;i++){var v=t(els[i].getAttribute(p[0]));if(p[1])els[i].setAttribute(p[1],v);else els[i].textContent=v;}
  });
  if(typeof onLangChange==='function')onLangChange();
}
function setLang(l){if(!I18N[l])return;LANG=l;try{localStorage.setItem('ld_lang',l);}catch(e){}applyLang();}
/* inline pair helper + locale + English names for the Turkish data tables (getters swap by LANG) */
function TX(tr,en){return LANG==='tr'?tr:en;}
function LOCALE(){return LANG==='tr'?'tr-TR':'en-US';}
var EN_NAMES={
 buildings:{industry:['Industrial Facility','Produces Materials'],finance:['Financial Center','Produces Money (in addition to tax income)'],research:['Research Center','Produces Research Points'],barracks:['Barracks','Produces infantry units'],armor_factory:['Armor Factory','Produces armored vehicles and long-range units'],airbase:['Air Base','Produces aircraft, UAVs and helicopters; base for aircraft and UAVs'],port:['Port / Shipyard','Produces naval units; land troops board transport ships here']},
 targets:{infantry:'Infantry',armor:'Armor',longrange:'Long-range',heli:'Helicopter',aircraft:'Aircraft/UAV',ship:'Ship',submarine:'Submarine'},
 classes:{infantry:'Infantry',armor:'Armored vehicles',longrange:'Long-range units',heli:'Helicopter',aircraft:'Aircraft',navy:'Navy'},
 units:{infantry:'Basic infantry',mechanized:'Mechanized infantry',air_assault:'Air assault infantry',special_forces:'Special forces',recon_vehicle:'Armored recon vehicle',light_tank:'Light tank',tank:'Main battle tank',tank_destroyer:'Tank destroyer',howitzer:'Howitzer',mlrs:'Multiple rocket launcher',air_defense:'Air defense system',missile_launcher:'Ballistic / hypersonic missile launcher',recon_heli:'Recon helicopter',attack_heli:'Attack helicopter',fighter:'Fighter',ground_support:'Ground support aircraft',bomber:'Strategic bomber',uav:'Armed UAV',uav_unarmed:'Unarmed UAV',frigate:'Frigate',destroyer:'Destroyer',submarine:'Submarine',transport_ship:'Transport ship'},
 income:['Low income','Lower-middle income','Upper-middle income','High income'],
 months:['January','February','March','April','May','June','July','August','September','October','November','December'],
 cont:{'Asya':'Asia','Avrupa':'Europe','Afrika':'Africa','Kuzey Amerika':'North America','Güney Amerika':'South America','Okyanusya':'Oceania','Antarktika':'Antarctica','Açık deniz':'Open sea'}
};
function i18nField(arr,field,get){arr.forEach(function(o,i){var e=get(o,i);if(e==null)return;var tr=o[field];
  Object.defineProperty(o,field,{get:function(){return LANG==='tr'?tr:e;},set:function(v){tr=v;},enumerable:true,configurable:true});});}
function applyEnNames(){
  i18nField(BUILDINGS,'n',function(o){var e=EN_NAMES.buildings[o.id];return e&&e[0];});
  i18nField(BUILDINGS,'d',function(o){var e=EN_NAMES.buildings[o.id];return e&&e[1];});
  i18nField(TARGETS,'n',function(o){return EN_NAMES.targets[o.id];});
  i18nField(UNIT_CLASSES,'n',function(o){return EN_NAMES.classes[o.id];});
  i18nField(UNITS,'n',function(o){return EN_NAMES.units[o.id];});
  i18nField(ECON.incomeGroups,'name',function(o,i){return EN_NAMES.income[i];});
}
function contName(v){return v?(LANG==='tr'?v:(EN_NAMES.cont[v]||v)):TX('bilinmiyor','unknown');}
