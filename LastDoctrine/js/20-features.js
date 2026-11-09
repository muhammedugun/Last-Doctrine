/* ---------- 20-features.js ----------
   1. red borders around countries at war with the player
   2. on-map capture progress bars
   3. news feed (journalistic items + generated illustrations)
   4. diplomacy actions inside the selected-province panel (renderProv in 10b-hud.js calls dipPanelHtml) */

/* ===== 1. war borders ===== */
var warGrp=null,warSig='';
function warBordersRefresh(){
  var play=phase==='play'&&me>=0,keys=play?Object.keys(WAR).filter(function(k){return WAR[k]&&!DEAD[k];}):[];
  var sig=keys.map(function(k){return k+':'+OWNED[k].length;}).join(',');
  if(sig===warSig&&(warGrp||!keys.length))return;
  warSig=sig;
  if(warGrp){spin.remove(warGrp);warGrp.userData.geo.dispose();warGrp=null;}
  if(!keys.length||!WORLD.bp)return;
  function en(r){return r>=0&&!!WAR[OWNER[r]]&&!DEAD[OWNER[r]];}
  var ch=[];
  /* the country's own outline (land borders + coast) ... */
  WORLD.k.forEach(function(q,k){var p=WORLD.kp[k];if(en(p[0])||en(p[1]))ch.push(q);});   /* kp holds REGION indices, not country indices: en() maps them through OWNER */
  /* ... plus the moving front line inside it, where conquered provinces meet the enemy's remaining ones */
  WORLD.b.forEach(function(q,k){var p=WORLD.bp[k];if(en(p[0])!==en(p[1]))ch.push(q);});
  if(!ch.length)return;
  var geo=new THREE.BufferGeometry();geo.setAttribute('position',new THREE.BufferAttribute(chainPositions(ch,1.0048),3));
  warGrp=thickLines(geo,[1,.13,.1],1,1,5);spin.add(warGrp);
}
setInterval(function(){try{warBordersRefresh();}catch(e){}},300);

/* ===== 2. capture progress bars (on the map, above the province centre) ===== */
var capEls={},capV=new THREE.Vector3();
function capDraw(){
  var host=document.getElementById('labels'),used={};
  if(phase==='play'&&me>=0&&host){
    spin.updateMatrixWorld(true);
    var Wd=window.innerWidth,Hd=window.innerHeight,zmin=1/camera.position.z+.04,DR=.017453293;
    for(var r=0;r<PROV.length;r++){
      var pv=PROV[r];if(!pv.capT)continue;
      if(!isAlly(pv.capT.by)&&!seenReg(r))continue;
      var a=regAnchor(r),lo=a.lon*DR,la=a.lat*DR,cl=Math.cos(la);
      capV.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
      var el=capEls[r];
      if(capV.z<=zmin){if(el&&el.style.display!=='none')el.style.display='none';used[r]=1;continue;}
      capV.project(camera);
      if(!el){el=capEls[r]=document.createElement('div');el.className='capb';el.innerHTML='<span class="tt"></span><div class="bar"><s></s></div>';host.appendChild(el);el._w=-1;}
      var tot=capTime(r),f=Math.max(0,Math.min(1,pv.capT.h/tot)),pc=Math.round(f*100),mine=isAlly(pv.capT.by);
      el.style.transform='translate('+((capV.x*.5+.5)*Wd).toFixed(1)+'px,'+((-capV.y*.5+.5)*Hd).toFixed(1)+'px) translate(-50%,20px)';
      el.style.display='block';used[r]=1;
      if(el._w!==pc||el._m!==mine){el._w=pc;el._m=mine;el.className='capb '+(mine?'mine':'foe');
        el.firstChild.textContent=pc+'% · '+Math.max(0,Math.ceil(tot-pv.capT.h))+TX(' sa',' h');el.lastChild.firstChild.style.width=pc+'%';}
    }
  }
  for(var k in capEls){if(!used[k]){var e2=capEls[k];if(e2.parentNode)e2.parentNode.removeChild(e2);delete capEls[k];}}
}
var _ul=updateLabels;updateLabels=function(){_ul();try{capDraw();}catch(e){}};

/* ===== 3. news ===== */
var NEWS=[],NSEQ=0,nSnap=null,nUnread=0,lastAggr={};
var _dw=dipDeclareWar;dipDeclareWar=function(c,aggr){lastAggr[c]=aggr===undefined?me:aggr;return _dw.apply(this,arguments);};
SC_ICO.nw='<path d="M4 5h13v14H6a2 2 0 0 1-2-2zM17 9h3v8a2 2 0 0 1-2 2M7 9h7M7 12h7M7 15h4"/>';
var nwM=scModal('news'),nwBtn=scSideBtn('nw',TX('Haberler','News'),function(){nwM.o.hidden=false;nUnread=0;nwRender(true);nwBadge();nwToast.hidden=true;});
var nwToast=scEl('div',null,null,document.body);nwToast.id='newsToast';nwToast.hidden=true;var nwTT=0;
nwToast.onclick=function(){nwBtn.click();};
function nwBadge(){nwBtn.setAttribute('data-n',nUnread>0?String(Math.min(nUnread,99)):'');}
function nCol(c){var k=COLS&&COLS[c];return k?'rgb('+k[0]+','+k[1]+','+k[2]+')':'#7a8a99';}
function nDate(t){return new Date(T0+Math.floor(t)*3600000).toLocaleDateString(LOCALE(),{day:'numeric',month:'long',year:'numeric',timeZone:'UTC'});}
function nPush(o){o.id=++NSEQ;o.t=tH;NEWS.unshift(o);if(NEWS.length>80)NEWS.pop();nUnread++;nwBadge();nShowToast(o);if(!nwM.o.hidden)nwRender(true);}
function nShowToast(o){
  if(!nwM.o.hidden)return;
  var x=nText(o);nwToast.innerHTML='<div class="nti">'+nSvg(o)+'</div><div class="ntx"><small>'+esc(x.tag)+'</small><b>'+esc(x.head)+'</b></div>';
  nwToast.hidden=false;clearTimeout(nwTT);nwTT=setTimeout(function(){nwToast.hidden=true;},9000);
}
/* article text (built at display time so a language change applies to old items too) */
function nText(o){
  var A=o.a>=0?COUNTRIES[o.a].n:'',B=o.b>=0?COUNTRIES[o.b].n:'',R=o.r>=0?WORLD.r[o.r].n:'',d=nDate(o.t),v=o.id%2,tag,head,body;
  function T(tr,en){return LANG==='tr'?tr:en;}
  function F(s){return s.replace(/\{A\}/g,A).replace(/\{B\}/g,B).replace(/\{R\}/g,R).replace(/\{D\}/g,d).replace(/\{N\}/g,o.n!=null?o.n:'').replace(/\{U\}/g,o.u||'');}
  switch(o.k){
  case 'war':tag=T('SAVAŞ','WAR');
    head=F(v?T('Savaş patlak verdi: {A}, {B} ülkesine karşı harekette','War breaks out as {A} moves against {B}'):T('{A} savaş ilan etti: hedef {B} ülkesi','{A} declares war on {B}'));
    body=F(T('{A}, {D} tarihinde {B} ülkesine resmen savaş ilan etti. İki ülke arasındaki ticaret ve ittifak bağları derhal kesildi; sınır birliklerinin hareketlendiği bildirildi. Dünya başkentleri gerilimin tırmanmasını yakından izliyor.','{A} formally declared war on {B} on {D}. Trade and alliance ties between the two were cut at once, and frontier units were reported moving toward the border. Capitals around the world are watching for escalation.'));break;
  case 'peace':tag=T('BARIŞ','PEACE');
    head=F(v?T('Silahlar sustu: {A} ve {B} ateşkeste uzlaştı','Guns fall silent as {A} and {B} agree to stop fighting'):T('{A} ve {B} çatışmaları sonlandırdı','{A} and {B} bring hostilities to an end'));
    body=F(T('Taraflar {D} tarihinde barış üzerinde anlaştı; sınırlar mevcut hâliyle kalıyor. Diplomatik kaynaklar anlaşmanın kırılgan olduğunu, ancak ilk adımın atıldığını belirtti.','The two sides agreed to peace on {D}, and borders stay where they are. Diplomatic sources called the deal fragile but said the first step has been taken.'));break;
  case 'capture':tag=o.main?T('CEPHE · KİLİT EYALET','FRONT · KEY PROVINCE'):T('CEPHE','FRONT');
    head=F(o.main?(v?T('{R} düştü: kilit eyalet {A} denetiminde','{R} falls: key province now under {A} control'):T('{R} eyaleti {A} denetimine geçti','{A} seizes the key province of {R}')):(v?T('{A} birlikleri {R} eyaletini aldı','{A} troops take {R}'):T('{R} eyaleti el değiştirdi','{R} changes hands')));
    body=F(T('{D} tarihinde {A} kara birlikleri, eyalet merkezini çatışmasız tutarak {R} ({B} ülkesi) üzerindeki denetimi ele aldı. {B} ülkesinin elinde {N} eyalet kaldı.','On {D}, {A} ground forces took control of {R} ({B}) after holding the provincial centre unchallenged. {B} is left with {N} provinces.'));break;
  case 'fall':tag=T('SON DAKİKA','BREAKING');
    head=F(T('{B} ülkesi çöktü: son eyalet {A} denetimine geçti','{B} collapses as its last province falls to {A}'));
    body=F(T('{B} ülkesi tüm eyaletlerini kaybederek haritadan silindi. Son eyaleti {R} idi; {A} yönetimi bölgede denetimi sağladığını duyurdu.','{B} has lost every province and vanishes from the map. Its last holding was {R}; {A} announced that it now controls the area.'));break;
  case 'ally':tag=T('DİPLOMASİ','DIPLOMACY');
    head=F(T('{A} ve {B} ittifak kurdu','{A} and {B} seal an alliance'));
    body=F(T('İki ülke karşılıklı savunma taahhüdünde bulundu; askeri planlamacıların bilgi paylaşacağı belirtildi. Analistler bölgesel dengelerin değişebileceğini söylüyor.','The two countries pledged mutual defence, and military planners are expected to share information. Analysts say regional balances could shift.'));break;
  case 'allyend':tag=T('DİPLOMASİ','DIPLOMACY');
    head=F(T('{A} ve {B} arasındaki ittifak sona erdi','The {A}–{B} alliance is over'));
    body=F(T('{D} tarihinde ittifak resmen bozuldu. Yetkililer gerekçe açıklamadı; gözlemciler ilişkilerde soğuma bekliyor.','The alliance was formally dissolved on {D}. Officials gave no reason, and observers expect relations to cool.'));break;
  case 'trade':tag=T('EKONOMİ','ECONOMY');
    head=F(T('{A} ve {B} ticaret anlaşması imzaladı','{A} and {B} sign trade agreement'));
    body=F(T('Anlaşma iki ülke arasında düzenli bir gelir akışı sağlayacak. İş dünyası kararı olumlu karşıladı.','The deal is set to bring a steady flow of income to both sides. Business groups welcomed the decision.'));break;
  case 'tradeend':tag=T('EKONOMİ','ECONOMY');
    head=F(T('{A} ve {B} ticaret anlaşmasını bitirdi','{A} and {B} end their trade agreement'));
    body=F(T('{D} tarihinde ticaret anlaşması sona erdi; haftalık gelir akışı durdu.','The trade agreement ended on {D}, and the weekly flow of income has stopped.'));break;
  case 'pass':tag=T('DİPLOMASİ','DIPLOMACY');
    head=F(T('{B} ülkesi {A} birliklerine geçiş izni verdi','{B} grants {A} military passage'));
    body=F(T('Karar, {A} birliklerinin {B} topraklarından geçebileceği anlamına geliyor. Komşu başkentlerde karar dikkatle izleniyor.','The decision lets {A} units cross {B} territory. Neighbouring capitals are following it closely.'));break;
  case 'research':tag=T('SAVUNMA','DEFENCE');
    head=F(T('{A}, yeni sistemi hizmete aldı: {U}','{A} fields new system: {U}'));
    body=F(T('Savunma yetkilileri mühendislerin {U} üzerindeki çalışmayı tamamladığını doğruladı. Sistemin üretime hazır olduğu belirtildi.','Defence officials confirmed that engineers have finished work on the {U}. The system is said to be ready for production.'));break;
  default:tag=T('GÜNDEM','TODAY');
    head=F(T('{A} yeni dönemde dümende','{A} takes the helm'));
    body=F(T('{D} itibarıyla yeni yönetim görevi devraldı; ilk önceliği ordusunu, ekonomisini ve diplomasisini toparlamak olacak.','As of {D}, a new government is in charge; its first priority is to pull its army, economy and diplomacy together.'));
  }
  return{tag:tag,head:head,body:body,date:d};
}
/* generated illustrations (inline SVG, country colours) */
function nSvg(o){
  var s=o.id*7919+13;function rnd(){s=(s*16807)%2147483647;return s/2147483647;}
  var ca=nCol(o.a>=0?o.a:me),cb=nCol(o.b>=0?o.b:o.a),g='g'+o.id,W=320,H=170,x='<svg viewBox="0 0 '+W+' '+H+'" preserveAspectRatio="xMidYMid slice" xmlns="http://www.w3.org/2000/svg">';
  function sky(t,b){return '<defs><linearGradient id="'+g+'" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="'+t+'"/><stop offset="1" stop-color="'+b+'"/></linearGradient></defs><rect width="'+W+'" height="'+H+'" fill="url(#'+g+')"/>';}
  function flag(px,py,c,k,tilt){return '<g transform="translate('+px+','+py+') rotate('+(tilt||0)+') scale('+(k||1)+')"><rect x="-1" y="0" width="2.4" height="44" fill="#1b1b1b"/><path d="M1 2q10-5 20 0t20 0v17q-10 5-20 0t-20 0z" fill="'+c+'" stroke="rgba(0,0,0,.4)" stroke-width=".8"/></g>';}
  function sky2(y,col,n,hmax,gap){var r='',px=-4;while(px<W){var w=10+rnd()*22,h=12+rnd()*hmax;if(rnd()<(gap||0)){px+=w;continue;}r+='<rect x="'+px.toFixed(0)+'" y="'+(y-h).toFixed(0)+'" width="'+w.toFixed(0)+'" height="'+(h+H).toFixed(0)+'" fill="'+col+'"/>';px+=w+1;}return r;}
  function tank(px,py,k,c){return '<g transform="translate('+px+','+py+') scale('+k+')" fill="'+c+'"><rect x="-15" y="0" width="30" height="7" rx="3.5"/><rect x="-9" y="-6" width="17" height="6" rx="1.5"/><rect x="6" y="-4.5" width="19" height="2.2"/></g>';}
  function man(px,py,c){return '<g transform="translate('+px+','+py+')" fill="'+c+'"><circle cx="0" cy="-12" r="2.6"/><rect x="-2.4" y="-9.5" width="4.8" height="9"/><rect x="-1.6" y="-0.5" width="1.4" height="6"/><rect x="0.4" y="-0.5" width="1.4" height="6"/><rect x="2" y="-9" width="9" height="1.4"/></g>';}
  function smoke(px,py,n,c){var r='';for(var i=0;i<n;i++)r+='<circle cx="'+(px+rnd()*16-8+i*3).toFixed(0)+'" cy="'+(py-i*13).toFixed(0)+'" r="'+(7+i*3.2).toFixed(0)+'" fill="'+c+'" opacity="'+(.5-i*.07).toFixed(2)+'"/>';return r;}
  function stars(n){var r='';for(var i=0;i<n;i++)r+='<circle cx="'+(rnd()*W).toFixed(0)+'" cy="'+(rnd()*H*.55).toFixed(0)+'" r="'+(.5+rnd()*.9).toFixed(1)+'" fill="#fff" opacity="'+(.4+rnd()*.5).toFixed(2)+'"/>';return r;}
  switch(o.k){
  case 'war':
    x+=sky('#1b0a0c','#a3380f')+'<circle cx="'+(60+rnd()*200)+'" cy="118" r="46" fill="#ff8a2a" opacity=".35"/>'+sky2(128,'#140808',0,38,.12)+smoke(70,110,5,'#3a2a28')+smoke(240,112,4,'#2c2020')
      +'<rect y="134" width="'+W+'" height="40" fill="#0d0606"/>'+tank(88,138,1.3,'#050303')+tank(236,140,1.1,'#050303')+flag(40,70,ca,1,-6)+flag(284,70,cb,1,6);break;
  case 'peace':
    x+=sky('#233a63','#f6b56a')+'<circle cx="160" cy="112" r="26" fill="#ffe3a0"/><path d="M0 128q60-26 120-8t110-6 90 10v46H0z" fill="#26402f"/><path d="M0 146q80-18 170-4t150-6v34H0z" fill="#1b2f23"/>'
      +flag(78,84,ca,.9,-4)+flag(242,84,cb,.9,4)+'<g transform="translate(160,66)"><ellipse cx="0" cy="0" rx="13" ry="6.5" fill="#fff"/><path d="M-3-2q-12-16-26-14 8 8 14 18zM3-2q12-16 26-14-8 8-14 18z" fill="#f2f6ff"/><circle cx="12" cy="-3" r="4.2" fill="#fff"/><path d="M16-3l6 1.5-6 1.2z" fill="#e7a53a"/><path d="M-10 4q-13 5-20 14" stroke="#e8f0ff" stroke-width="3" fill="none"/><path d="M10 6q8 8 6 18" stroke="#5fae5b" stroke-width="2" fill="none"/></g>';break;
  case 'capture':
    x+=sky('#6aa3d6','#d8e8d0')+'<path d="M0 116q70-28 130-10t110-14 80 12v66H0z" fill="#5e7f3e"/><path d="M0 138q90-16 170-4t150-8v44H0z" fill="#46622f"/><path d="M96 134q64-70 128 0z" fill="#6f8f46"/>'
      +flag(160,66,ca,1.5,0)+flag(60,126,cb,.9,78)+man(124,138,'#1b2614')+man(142,141,'#1b2614')+man(196,139,'#1b2614')+man(212,142,'#1b2614')+tank(262,146,1,'#1b2614')+'<circle cx="250" cy="34" r="16" fill="#fff6c8" opacity=".9"/>';
    if(o.main)x+='<rect x="0" y="0" width="'+W+'" height="5" fill="'+ca+'"/>';break;
  case 'fall':
    x+=sky('#1c1f26','#6c5a58')+stars(18)+sky2(132,'#0e0f13',0,52,.28)+smoke(120,118,6,'#2b2b30')+smoke(210,122,5,'#26262b')+'<rect y="140" width="'+W+'" height="40" fill="#0a0a0d"/>'
      +flag(160,100,cb,1.1,64)+'<path d="M0 150q80-8 160-2t160-6v28H0z" fill="#07070a"/>';break;
  case 'ally':
    x+=sky('#122443','#3d6aa8')+stars(24)+'<circle cx="160" cy="95" r="44" fill="none" stroke="rgba(255,255,255,.18)" stroke-width="1.2"/><ellipse cx="160" cy="95" rx="44" ry="16" fill="none" stroke="rgba(255,255,255,.14)"/><ellipse cx="160" cy="95" rx="16" ry="44" fill="none" stroke="rgba(255,255,255,.14)"/>'
      +'<circle cx="144" cy="96" r="24" fill="none" stroke="'+ca+'" stroke-width="7"/><circle cx="176" cy="96" r="24" fill="none" stroke="'+cb+'" stroke-width="7"/>'+flag(50,92,ca,.9,-5)+flag(262,92,cb,.9,5)+'<rect y="146" width="'+W+'" height="30" fill="#0b1830"/>';break;
  case 'allyend':
    x+=sky('#1a2230','#56606e')+'<path d="M144 96a24 24 0 1 1 0 .1z" fill="none" stroke="'+ca+'" stroke-width="7" transform="translate(-26,0)"/><path d="M176 96a24 24 0 1 1 0 .1z" fill="none" stroke="'+cb+'" stroke-width="7" transform="translate(26,0)"/><path d="M160 54l-8 38 12 8-10 40" stroke="#fff" stroke-width="2.4" fill="none" opacity=".8"/><rect y="148" width="'+W+'" height="30" fill="#10151d"/>';break;
  case 'trade':case 'tradeend':
    x+=sky('#f0b87a','#3f78a8')+'<circle cx="236" cy="62" r="24" fill="#ffe9b0" opacity=".95"/><rect y="118" width="'+W+'" height="60" fill="#1f4f78"/><path d="M0 128q40-6 80 0t80 0 80 0 80 0v6H0z" fill="#2a669a"/>'
      +'<path d="M54 118h212l-18 18H72z" fill="#14212e"/>'+[0,1,2,3,4,5].map(function(i){return '<rect x="'+(78+i*28)+'" y="'+(100)+'" width="26" height="18" fill="'+(i%2?cb:ca)+'" stroke="rgba(0,0,0,.4)"/>';}).join('')+[1,2,3,4].map(function(i){return '<rect x="'+(92+i*28)+'" y="82" width="26" height="18" fill="'+(i%2?ca:cb)+'" stroke="rgba(0,0,0,.4)"/>';}).join('')+'<rect x="238" y="70" width="18" height="48" fill="#cfd6de"/>'
      +(o.k==='tradeend'?'<path d="M40 40L280 150" stroke="#ff5a4d" stroke-width="5" opacity=".9"/>':'');break;
  case 'pass':
    x+=sky('#8fb4d8','#e6e0c8')+'<path d="M0 118q80-20 160-6t160-6v70H0z" fill="#7c8a58"/><path d="M130 170l24-58h12l24 58z" fill="#6d6e72"/><rect x="120" y="96" width="82" height="7" fill="#e9e9e9"/><path d="M120 96h14v7h-14zM148 96h14v7h-14zM176 96h14v7h-14z" fill="#d23c2f"/><rect x="116" y="84" width="6" height="40" fill="#333"/>'+flag(40,76,ca,.9,0)+flag(272,76,cb,.9,0);break;
  case 'research':
    x+=sky('#070d1f','#1b3b63')+stars(40)+'<path d="M0 138q90-26 170-8t150-4v50H0z" fill="#0b1626"/><rect x="118" y="96" width="84" height="44" fill="#16263d"/><rect x="128" y="104" width="10" height="10" fill="'+ca+'"/><rect x="148" y="104" width="10" height="10" fill="'+ca+'" opacity=".7"/><rect x="168" y="104" width="10" height="10" fill="'+ca+'"/><rect x="186" y="104" width="10" height="10" fill="'+ca+'" opacity=".6"/>'
      +'<path d="M232 140V92" stroke="#9fb4cf" stroke-width="3"/><path d="M212 90q20 24 40 0z" fill="#cdd9e8"/><circle cx="232" cy="82" r="3" fill="'+ca+'"/><path d="M80 138v-30M80 108l-10 30M80 108l10 30" stroke="#9fb4cf" stroke-width="2.4" fill="none"/>';break;
  default:
    x+=sky('#050a18','#10315e')+stars(36)+'<circle cx="160" cy="98" r="52" fill="#13427a" stroke="rgba(160,200,255,.45)" stroke-width="1.5"/><path d="M118 80q20-14 40-4t30 18-12 20-30 6-24-18z" fill="#3b7a46" opacity=".9"/><path d="M164 112q14-4 22 8t-6 22-14-10z" fill="#3b7a46" opacity=".9"/><circle cx="148" cy="96" r="6" fill="'+ca+'" stroke="#fff" stroke-width="1.6"/><circle cx="148" cy="96" r="14" fill="none" stroke="'+ca+'" stroke-width="1.4" opacity=".7"/>';
  }
  return x+'</svg>';
}
function nwRender(force){
  if(nwM.o.hidden)return;
  var sig=NEWS.length+':'+(NEWS[0]?NEWS[0].id:0)+':'+LANG;if(!force&&sig===nwM._sig)return;nwM._sig=sig;
  nwM.t.textContent=TX('Haberler','News');
  if(!NEWS.length){nwM.b.innerHTML='<p class="dim">'+TX('Henüz haber yok. Dünyada bir şey olduğunda burada görünecek.','No news yet. Events will appear here as they happen.')+'</p>';return;}
  nwM.b.innerHTML=NEWS.map(function(o){var x=nText(o);return '<article class="nw k-'+o.k+'"><div class="nwi">'+nSvg(o)+'</div><div class="nwt"><small><em>'+esc(x.tag)+'</em> · '+esc(x.date)+'</small><h3>'+esc(x.head)+'</h3><p>'+esc(x.body)+'</p></div></article>';}).join('');
}
function nwScan(){
  var play=phase==='play'&&me>=0;
  if(!play){nSnap=null;if(NEWS.length){NEWS=[];nUnread=0;nwBadge();nwM._sig='';}nwToast.hidden=true;if(!nwM.o.hidden)nwM.o.hidden=true;return;}
  if(nSnap&&(nSnap.me!==me||tH<nSnap.tH-.5))nSnap=null;
  var cur={me:me,tH:tH,war:{},ally:{},trade:{},pass:{},dead:{},owner:OWNER.slice(),rs:Object.keys(RS.done).length,rsMe:RS.me};
  [['war',WAR],['ally',ALLY],['trade',TRADE],['pass',PASS],['dead',DEAD]].forEach(function(p){Object.keys(p[1]).forEach(function(k){if(p[1][k])cur[p[0]][k]=1;});});
  if(!nSnap){nSnap=cur;NEWS=[];nUnread=0;nwBadge();nwM._sig='';nPush({k:'start',a:me,b:-1,r:-1});nUnread=0;nwBadge();return;}
  var p=nSnap,k;
  var chg=[];for(var r=0;r<OWNER.length;r++)if(OWNER[r]!==p.owner[r])chg.push(r);
  if(chg.length>6){nSnap=cur;return;}   /* a save was loaded: resync silently */
  for(k in cur.war)if(!p.war[k]){var ag=lastAggr[k]!==undefined?lastAggr[k]:me;nPush({k:'war',a:ag,b:ag===me?+k:me,r:-1});}
  for(k in p.war)if(!cur.war[k]&&!cur.dead[k])nPush({k:'peace',a:me,b:+k,r:-1});
  chg.forEach(function(r){var to=OWNER[r],from=p.owner[r];nPush({k:'capture',a:to,b:from,r:r,main:!!PROV[r].main,n:OWNED[from].length});
    if(DEAD[from]&&!p.dead[from])nPush({k:'fall',a:to,b:from,r:r});});
  for(k in cur.ally)if(!p.ally[k])nPush({k:'ally',a:me,b:+k,r:-1});
  for(k in p.ally)if(!cur.ally[k]&&!cur.dead[k]&&!cur.war[k])nPush({k:'allyend',a:me,b:+k,r:-1});
  for(k in cur.trade)if(!p.trade[k])nPush({k:'trade',a:me,b:+k,r:-1});
  for(k in p.trade)if(!cur.trade[k]&&!cur.dead[k]&&!cur.war[k])nPush({k:'tradeend',a:me,b:+k,r:-1});
  for(k in cur.pass)if(!p.pass[k])nPush({k:'pass',a:me,b:+k,r:-1});
  cur.rsKeys=RS.done?Object.assign({},RS.done):{};
  if(p.rsKeys&&cur.rsMe===p.rsMe&&cur.rs>p.rs&&cur.rs-p.rs<=2){
    Object.keys(cur.rsKeys).forEach(function(key){if(p.rsKeys[key])return;var q=key.split(':'),u=unitOf(q[0]);if(u)nPush({k:'research',a:me,b:-1,r:-1,u:unitName(q[0],+q[1],me)});});}
  nSnap=cur;
}
setInterval(function(){try{nwScan();nwRender(false);}catch(e){}},450);

/* ===== 4. diplomacy block for the selected-province panel ===== */
var dipC=-1;
function dipPanelHtml(c){
  if(c!==dipC){dipC=c;dpMsg='';dpPendCnt=null;}
  var war=atWar(c),rel=relation(c);
  function ir(a,b){return '<div class="ir"><span>'+a+'</span><b>'+b+'</b></div>';}
  var h='<div class="dpd dipc">'+ir(TX('İlişki','Relation'),rel)+'<div class="pb"><u style="width:'+(rel+RELC.max)+'%"></u></div>'+ir(TX('Güvenilirlik (karşı taraf)','Reliability (them)'),reliTxt(c))+dpPersHtml(c)
    +'<div class="offs">'+(war?'<button type="button" data-o="peace">'+TX('Barış teklif et','Propose peace')+'</button>'
      :'<button type="button" data-o="trade">'+(TRADE[c]?TX('Ticareti bitir','End trade deal'):TX('Ticaret anlaşması','Trade deal'))+'</button><button type="button" data-o="ally">'+(ALLY[c]?TX('İttifakı bitir','End alliance'):TX('İttifak teklifi','Alliance'))+'</button><button type="button" data-o="pass">'+(PASS[c]?TX('Geçiş iznini geri al','Revoke passage'):TX('Askeri geçiş izni','Military passage'))+'</button><button type="button" class="red" data-o="war">'+TX('Savaş ilan et','Declare war')+'</button>')+'</div>'
    +dpCntHtml(c)+(war?'':dpAidHtml(c))+(dpMsg?'<p class="msg">'+esc(dpMsg)+'</p>':'')+'</div>';
  return h;
}
provEl.addEventListener('pointerdown',function(){provHeld=true;});
['pointerup','pointercancel'].forEach(function(n){window.addEventListener(n,function(){setTimeout(function(){provHeld=false;},0);},true);});
provEl.addEventListener('click',function(e){
  var t=e.target.closest('[data-o],[data-ar],[data-aa]');if(!t)return;
  var c=selIdx>=0?OWNER[selIdx]:-1;if(c<0||c===me)return;
  dpSel=c;
  if(t.hasAttribute('data-ar'))dpAid.res=t.getAttribute('data-ar');
  else if(t.hasAttribute('data-aa'))dpAid.amt=+t.getAttribute('data-aa');
  else dpOffer(t.getAttribute('data-o'),c);
  provSig='';renderProv(true);
});
