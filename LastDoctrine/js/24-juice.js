/* ---------- GAME FEEL / UI JUICE (24-juice.js) ----------
   1. Units: "acknowledge" squash-and-stretch + hop when an own troop starts moving (juiceUnitXf, called from unitsDraw in 03-fog-visibility.js)
   2. HUD counters: tweened numbers, green / red flash on gain / loss (drawRes wrapper)
   3. Floating "+N" popups from provinces when income lands (daily tick) and when the weekly trade payout lands
   4. Bump + gold ring on the building icon when construction / upgrade / unit production completes (data-bt attributes, 10b-hud.js)
   5. Staggered fade-in of list rows (cities list, building table, news)
   6. Count-up stats on the victory and defeat screens
   7. War / peace: red-edge (or calm) vignette pulse, slide-in banner, brief time-scale dip (juiceTime, used by tickTime in 07-time-economy.js)
   Tuning: window.JUICE_CFG = {slowmo:1, vignette:1, popups:1, hud:1} (0 switches a part off). prefers-reduced-motion switches motion off. */
var JUICE_CFG={slowmo:1,vignette:1,popups:1,hud:1};
var J={inc:null,peak:0,conq:0,lastDay:-1,lastPk:0,lastStg:0,slow:null,hud:{},pops:[],bumps:{},banT:0,banA:null,vigA:null};
function jCalm(){return typeof cfxCalm==='function'&&cfxCalm();}
function jEl(tag,id,host){var e=document.createElement(tag);if(id)e.id=id;(host||document.body).appendChild(e);return e;}
function jEsc(s){return String(s).replace(/[&<>"]/g,function(c){return{'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;'}[c];});}
var jLayer=jEl('div','fxl'),jVig=jEl('div','fxVig'),jBan=jEl('div','fxBanner');jLayer.setAttribute('aria-hidden','true');jVig.setAttribute('aria-hidden','true');jBan.setAttribute('role','status');jBan.hidden=true;
function jAnim(el,kf,o){try{return el.animate(kf,o);}catch(e){return null;}}

/* ================= 1. unit acknowledge squash & stretch ================= */
/* damped spring: squash first (anticipation), swing to a stretch with a small hop, settle. Returns a transform suffix appended after translate(-50%,-50%) (scales about the badge centre). */
function juiceUnitXf(m){
  if(m.own!==me||phase!=='play')return '';
  var now=performance.now(),mv=!!m.dest,dk=mv?(m.dest.lon.toFixed(2)+','+m.dest.lat.toFixed(2)):'';
  if(mv&&(!m._mv||(m._dk!==dk&&(m.id===selU||selG.indexOf(m.id)>=0))))m._ack=now+Math.random()*60;
  m._mv=mv;m._dk=dk;
  if(!m._ack||jCalm())return '';
  var t=(now-m._ack)/1000;if(t<0)return '';if(t>.55){m._ack=0;return '';}
  var d=Math.exp(-8*t),a=.24*d*Math.cos(24*t),hop=-7*d*Math.abs(Math.sin(12*t));
  return ' translateY('+hop.toFixed(2)+'px) scale('+(1+a).toFixed(3)+','+(1-a*1.15).toFixed(3)+')';
}

/* ================= 2. HUD counters: tween + flash ================= */
var JH=[['money','rMoney'],['mat','rMat'],['rp','rRp'],['man','rMan'],['trade','rTrade']];
function jTarget(k){
  if(k==='money')return ECO.money;if(k==='mat')return ECO.mat;if(k==='rp')return ECO.rp;if(k==='man')return ECO.man;
  return typeof tradeWeekly==='function'?tradeWeekly():0;
}
function jFlash(el,up){
  var c=up?'#7dffa0':'#ff6b5c',g=up?'rgba(111,224,138,.9)':'rgba(255,90,77,.9)';
  if(jCalm()){jAnim(el,[{color:c},{color:'#fff'}],{duration:1000,easing:'ease-out'});return;}   /* reduced motion: colour fade only, no scale / glow */
  jAnim(el,[{color:c,transform:'scale(1.24)',textShadow:'0 0 12px '+g},{color:'#fff',transform:'scale(1)',textShadow:'0 0 0 rgba(0,0,0,0)'}],{duration:up?720:620,easing:'cubic-bezier(.16,1,.3,1)'});
}
function jHudFrame(dt){
  if(!JUICE_CFG.hud)return;
  var play=phase==='play'&&me>=0&&tOn!==undefined;
  if(!play){J.hud={};return;}
  var dhF=(tPaused||!tOn)?0:dt*tSpeed*TIME_SCALE*juiceTime();
  var snap=tH<(J.lastTH||0)||J.hudMe!==me;J.lastTH=tH;J.hudMe=me;
  JH.forEach(function(p){
    var k=p[0],el=document.getElementById(p[1]);if(!el)return;
    var tg=jTarget(k),s=J.hud[k];
    if(!s||snap||jCalm()){s=J.hud[k]={shown:tg,last:tg,fl:0};}
    var d=tg-s.last;s.last=tg;
    if(Math.abs(d)>.4){
      var rate=(J.inc&&J.inc[k])||0,exp=Math.max(0,rate*dhF),now=performance.now();
      var up=d>0,big=up?d>Math.max(3,exp*4+1):true;
      if(k==='trade'||big){if(now-s.fl>240||s.up!==up){s.fl=now;s.up=up;jFlash(el,up);}}
    }
    s.shown+= (tg-s.shown)*(1-Math.exp(-dt*9));
    if(Math.abs(tg-s.shown)<.5)s.shown=tg;
    var txt=k==='trade'?'+'+fmtN(s.shown):k==='man'?fmtN(s.shown)+' / '+fmtN((J.inc&&J.inc.cap)||manCap(me)):fmtN(s.shown);
    if(el.textContent!==txt)el.textContent=txt;
  });
}
(function(){
  var dr=drawRes;drawRes=function(inc){if(inc)J.inc=inc;return dr.apply(this,arguments);};
})();

/* ================= 3. floating +N popups from provinces ================= */
function jProj(lon,lat){
  var DR=.017453293,lo=lon*DR,la=lat*DR,cl=Math.cos(la);
  uv3.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
  if(uv3.z<=1/camera.position.z+.02)return null;
  uv3.project(camera);return[(uv3.x*.5+.5)*window.innerWidth,(-uv3.y*.5+.5)*window.innerHeight];
}
function juicePop(r,txt,cls,delay,dy){
  if(!JUICE_CFG.popups||jCalm())return;
  var a=regAnchor(r);if(!jProj(a.lon,a.lat))return;
  if(J.pops.length>40)return;
  var el=document.createElement('span');el.className='fxp '+(cls||'');el.textContent=txt;el.style.display='none';jLayer.appendChild(el);
  J.pops.push({el:el,lon:a.lon,lat:a.lat,t0:performance.now()+(delay||0),dur:1700,dy:dy||0,vis:false});
}
function jPopFrame(now){
  for(var i=J.pops.length-1;i>=0;i--){
    var p=J.pops[i],t=now-p.t0;
    if(t<0)continue;
    if(t>p.dur){jLayer.removeChild(p.el);J.pops.splice(i,1);continue;}
    var P=jProj(p.lon,p.lat);
    if(!P){if(p.vis){p.el.style.display='none';p.vis=false;}continue;}
    var k=t/p.dur,rise=1-Math.pow(1-k,2.6),sc=k<.12?.5+4.2*k:k<.2?1.0+.2*(1-(k-.12)/.08):1,op=k<.7?1:1-(k-.7)/.3;
    p.el.style.transform='translate('+P[0].toFixed(1)+'px,'+(P[1]-14+p.dy-54*rise).toFixed(1)+'px) translate(-50%,-50%) scale('+sc.toFixed(3)+')';
    p.el.style.opacity=Math.max(0,op).toFixed(2);
    if(!p.vis){p.el.style.display='block';p.vis=true;}
  }
}
/* once per game day: the player's best-yielding provinces pay out */
function jIncomeDay(){
  if(me<0||DEAD[me]||!JUICE_CFG.popups)return;
  var rows=[];
  OWNED[me].forEach(function(r){var y=ctYield(r);if(y.money>0||y.mat>0)rows.push({r:r,m:y.money*24,t:y.mat*24});});
  if(!rows.length)return;
  rows.sort(function(a,b){return b.m-a.m;});
  var far=camera.position.z>1.9;
  if(far){var sm=0,st=0;rows.forEach(function(x){sm+=x.m;st+=x.t;});juicePop(rows[0].r,'+'+fmtN(sm),'money',0,0);if(st>=1)juicePop(rows[0].r,'+'+fmtN(st),'mat',140,18);return;}
  var n=0;
  for(var i=0;i<rows.length&&n<7;i++){var x=rows[i],a=regAnchor(x.r);if(!jProj(a.lon,a.lat))continue;
    juicePop(x.r,'+'+fmtN(x.m),'money',n*90,0);if(x.t>=1)juicePop(x.r,'+'+fmtN(x.t),'mat',n*90+140,18);n++;}
}
(function(){
  var wt=weeklyTrade;weeklyTrade=function(){
    var g=0;try{g=me>=0&&!DEAD[me]?tradeWeekly():0;}catch(e){}
    var r=wt.apply(this,arguments);
    try{if(g>0){var main=OWNED[me].filter(function(q){return PROV[q].main;})[0];juicePop(main!==undefined?main:OWNED[me][0],'+'+fmtN(g),'trade',0,-6);}}catch(e){}
    return r;};
})();

/* ================= 4. production-complete bump on the building icon ================= */
function juiceBump(r,bt){if(OWNER[r]!==me)return;J.bumps[r+':'+bt]={r:r,bt:bt,t0:performance.now()};}
function jBumpEl(el){
  if(jCalm()){jAnim(el,[{boxShadow:'0 0 0 2px rgba(255,210,122,.9)'},{boxShadow:'0 0 0 2px rgba(255,210,122,0)'}],{duration:1000,easing:'ease-out'});return;}
  jAnim(el,[{transform:'scale(1)',boxShadow:'0 0 0 0 rgba(255,210,122,.85)',filter:'brightness(1.9)'},
            {transform:'scale(1.3)',boxShadow:'0 0 0 6px rgba(255,210,122,.45)',filter:'brightness(1.5)',offset:.28},
            {transform:'scale(.94)',boxShadow:'0 0 0 12px rgba(255,210,122,.12)',filter:'brightness(1.15)',offset:.55},
            {transform:'scale(1.06)',boxShadow:'0 0 0 16px rgba(255,210,122,0)',filter:'brightness(1.05)',offset:.78},
            {transform:'scale(1)',boxShadow:'0 0 0 18px rgba(255,210,122,0)',filter:'brightness(1)'}],{duration:760,easing:'cubic-bezier(.3,.7,.3,1)'});
}
function jBumpFrame(now){
  var ks=Object.keys(J.bumps);if(!ks.length)return;
  ks.forEach(function(k){
    var b=J.bumps[k];
    if(now-b.t0>1800){delete J.bumps[k];return;}
    var els=document.querySelectorAll('[data-bt="'+b.bt+'"]'),hit=false;
    for(var i=0;i<els.length;i++){var e=els[i],er=e.hasAttribute('data-r')?+e.getAttribute('data-r'):selIdx;
      if(er!==b.r||e._bk===b.t0||e.offsetParent===null)continue;
      e._bk=b.t0;hit=true;jBumpEl(e);}
    var tab=document.getElementById('citiesTab');   /* drawer closed: pulse its handle instead */
    if(!b.tabDone&&tab&&citiesEl&&!citiesEl.classList.contains('open')&&!citiesEl.hidden){b.tabDone=1;jAnim(tab,[{filter:'brightness(2.2)',color:'#ffd27a'},{filter:'brightness(1)'}],{duration:900,easing:'ease-out'});}
    if(hit)b.done=1;
  });
}

/* ================= 5. staggered list rows ================= */
var STG=[
  {sel:'#citiesList>.cc,#citiesList>.cq',key:function(e){return ctTab+'|'+e.getAttribute('data-r');},seen:{}},
  {sel:'#bld .bmr',key:function(e,i){return selIdx+'|'+bTab+'|'+i;},seen:{}},
  {sel:'#news .nw',key:function(e,i){return 'n'+i;},seen:{}}
];
function jStagger(){
  STG.forEach(function(g){
    var els=document.querySelectorAll(g.sel),vis=[],i;
    for(i=0;i<els.length;i++)if(els[i].offsetParent!==null)vis.push(els[i]);
    if(!vis.length){g.seen={};return;}
    var n=0;
    vis.forEach(function(e,idx){var k=g.key(e,idx);if(e._st||g.seen[k]){e._st=1;return;}
      e._st=1;g.seen[k]=1;if(jCalm())return;
      jAnim(e,[{opacity:0,transform:'translateY(10px)'},{opacity:1,transform:'none'}],{duration:380,delay:Math.min(n,14)*38,easing:'cubic-bezier(.16,1,.3,1)',fill:'backwards'});n++;});
  });
}
function jStgReset(){STG[0].seen={};}
['citiesTabs','citiesDir','citiesTab'].forEach(function(id){var e=document.getElementById(id);if(e)e.addEventListener('click',jStgReset);});
(function(){var s=document.getElementById('citiesSort');if(s)s.addEventListener('change',jStgReset);})();

/* ================= 6. count-up on victory / defeat ================= */
function juiceCount(el,to,dur,delay,suffix){
  suffix=suffix||'';
  if(jCalm()||!(to>0)){el.textContent=fmtN(to)+suffix;return;}
  el.textContent='0'+suffix;var t0=performance.now()+delay;
  (function step(){var k=Math.max(0,(performance.now()-t0)/dur);
    if(k>=1){el.textContent=fmtN(to)+suffix;jAnim(el,[{transform:'scale(1.3)',color:'#ffd27a'},{transform:'scale(1)',color:'#fff'}],{duration:420,easing:'cubic-bezier(.34,1.56,.64,1)'});return;}
    var e=1-Math.pow(1-k,3);el.textContent=fmtN(Math.round(to*e))+suffix;requestAnimationFrame(step);})();
}
function jStats(box,before,rows){
  var old=box.querySelector('.fxStats');if(old)old.parentNode.removeChild(old);
  var d=document.createElement('div');d.className='fxStats';
  d.innerHTML=rows.map(function(r,i){return '<div style="animation-delay:'+(250+i*140)+'ms"><b data-i="'+i+'">0</b><small>'+jEsc(r.l)+'</small></div>';}).join('');
  box.insertBefore(d,before);
  rows.forEach(function(r,i){juiceCount(d.querySelector('[data-i="'+i+'"]'),r.v,1100,400+i*180,r.s);});
}
function jDays(){return Math.floor(tH/24);}
(function(){
  var wo=wonShow;wonShow=function(){var r=wo.apply(this,arguments);
    try{var box=document.getElementById('wonBox');
      jStats(box,box.querySelector('.wonB'),[{l:TX('Zafer puanı','Victory points'),v:countryVp(me),s:' / '+victoryTarget(me)},{l:TX('Eyalet','Provinces'),v:OWNED[me].length},{l:TX('Gün','Days'),v:jDays()},{l:TX('Fethedilen','Conquered'),v:J.conq}]);
      juiceVig('win');}catch(e){}return r;};
  var go=gameOver;gameOver=function(){var r=go.apply(this,arguments);
    try{var box=document.getElementById('overBox');
      jStats(box,document.getElementById('overBtn'),[{l:TX('Hayatta kalınan gün','Days survived'),v:jDays()},{l:TX('Fethedilen','Conquered'),v:J.conq},{l:TX('En çok eyalet','Peak provinces'),v:Math.max(J.peak,1)}]);
      juiceVig('lose');}catch(e){}return r;};
  var ts=timeStart;timeStart=function(){var r=ts.apply(this,arguments);J.conq=0;J.peak=OWNED[me]?OWNED[me].length:0;J.lastDay=0;J.hud={};J.pops.forEach(function(p){if(p.el.parentNode)p.el.parentNode.removeChild(p.el);});J.pops=[];return r;};
  var tp=transferProvince;transferProvince=function(r,to){
    var from=OWNER[r],ok=tp.apply(this,arguments);
    try{if(ok&&(to===me||from===me)&&phase==='play'){if(to===me&&from!==me)J.conq++;juiceSlow(.4,650);}}catch(e){}
    return ok;};
})();

/* ================= 7. war / peace moments ================= */
/* time-scale dip: quick drop to `min`, hold, ease back to 1. juiceTime() multiplies the game-time step (tickTime). */
function juiceSlow(min,dur){
  if(!JUICE_CFG.slowmo||jCalm())return;
  var now=performance.now();
  if(J.slow&&now-J.slow.t0<J.slow.dur){J.slow={t0:now,dur:Math.max(dur,J.slow.dur-(now-J.slow.t0)),min:Math.min(min,J.slow.min)};return;}
  J.slow={t0:now,dur:dur,min:min};
}
function juiceTime(){
  var s=J.slow;if(!s)return 1;
  var k=(performance.now()-s.t0)/s.dur;if(k>=1){J.slow=null;return 1;}
  if(k<.12){var a=k/.12;return 1-(1-s.min)*(1-Math.pow(1-a,3));}
  if(k<.45)return s.min;
  var b=(k-.45)/.55;return s.min+(1-s.min)*(b*b*(3-2*b));
}
var VIG={war:{c:'255,40,30',kf:[0,.95,.4,.85,.3,0],o:[0,.16,.38,.55,.75,1],dur:2000},
         peace:{c:'110,225,200',kf:[0,.7,.25,0],o:[0,.25,.6,1],dur:1700},
         win:{c:'255,205,110',kf:[0,.8,.3,0],o:[0,.2,.55,1],dur:1900},
         lose:{c:'120,0,0',kf:[0,.9,.55,.25,0],o:[0,.15,.45,.75,1],dur:2300}};
function juiceVig(kind){
  var v=VIG[kind];if(!v||!JUICE_CFG.vignette||jCalm())return;
  jVig.style.boxShadow='inset 0 0 170px 46px rgba('+v.c+',.62),inset 0 0 40px 6px rgba('+v.c+',.35)';
  if(J.vigA)J.vigA.cancel();
  J.vigA=jAnim(jVig,v.kf.map(function(op,i){return{opacity:op,offset:v.o[i]};}),{duration:v.dur,easing:'ease-in-out'});
}
function juiceBanner(kind,title,sub){
  clearTimeout(J.banT);if(J.banA)J.banA.cancel();
  jBan.className=kind;jBan.innerHTML='<b>'+jEsc(title)+'</b><small>'+jEsc(sub||'')+'</small>';jBan.hidden=false;
  if(jCalm()){J.banT=setTimeout(function(){jBan.hidden=true;},2600);return;}
  J.banA=jAnim(jBan,[{transform:'translate(-50%,-160%) scale(.92)',opacity:0},{transform:'translate(-50%,6%) scale(1.03)',opacity:1,offset:.7},{transform:'translate(-50%,0) scale(1)',opacity:1}],{duration:560,easing:'cubic-bezier(.2,.9,.3,1)',fill:'forwards'});
  J.banT=setTimeout(function(){
    J.banA=jAnim(jBan,[{transform:'translate(-50%,0) scale(1)',opacity:1},{transform:'translate(-50%,-140%) scale(.96)',opacity:0}],{duration:420,easing:'cubic-bezier(.5,0,.8,.4)',fill:'forwards'});
    if(J.banA)J.banA.onfinish=function(){jBan.hidden=true;};else jBan.hidden=true;
  },2700);
}
(function(){
  var sw=setWar;setWar=function(ci,on){
    var had=ci>=0&&!!WAR[ci],r=sw.apply(this,arguments);
    try{if(r&&phase==='play'&&tOn&&tH>.25&&ci>=0&&ci!==me){
      var nm=COUNTRIES[ci].n;
      if(on&&!had){juiceVig('war');juiceBanner('war',TX('SAVAŞ İLAN EDİLDİ','WAR DECLARED'),COUNTRIES[me].n+'  ×  '+nm);juiceSlow(.22,1200);}
      else if(!on&&had){juiceVig('peace');juiceBanner('peace',TX('BARIŞ','PEACE'),COUNTRIES[me].n+'  ·  '+nm);juiceSlow(.35,900);}
    }}catch(e){}
    return r;};
  var cs=cfxShake;cfxShake=function(amt){if(amt>=.3&&phase==='play')juiceSlow(.5,420+Math.min(300,amt*300));return cs.apply(this,arguments);};
})();

/* ================= frame hook (called from 11-main.js) ================= */
var jLast=0;
function juiceFrame(){
  var now=performance.now(),dt=Math.min(.1,(now-(jLast||now))/1000);jLast=now;
  if(phase!=='play'||me<0){if(J.pops.length)jPopFrame(now);return;}
  jHudFrame(dt);jPopFrame(now);jBumpFrame(now);
  if(now-J.lastStg>110){J.lastStg=now;jStagger();}
  if(now-J.lastPk>600){J.lastPk=now;if(OWNED[me])J.peak=Math.max(J.peak,OWNED[me].length);}
  if(tOn&&!tPaused){var day=jDays();if(J.lastDay<0)J.lastDay=day;if(day>J.lastDay){J.lastDay=day;try{jIncomeDay();}catch(e){}}}
}
