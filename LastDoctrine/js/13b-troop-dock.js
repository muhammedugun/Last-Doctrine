/* ---------- Selected troop dock (bottom-centre, reference-game style) ----------
   Replaces troopPanel (04-units.js + 13-screens.js extras).
   Layout:  [action icons]
            title bar (name | class)                                   [x]
            portrait + HP | stat icons | component slots | activity / location        */
var TD_ICO={
  infantry:'<circle cx="12" cy="6" r="3"/><path d="M12 9v6M7 21l5-6 5 6M6 12l6-2 6 2"/>',
  armor:'<rect x="3" y="13" width="18" height="5" rx="2.5"/><path d="M7 13v-3h7l3 3M13 10l8-3"/>',
  longrange:'<path d="M3 18h12M5 18l9-8 3 2M14 10l6-4M6 21a1.5 1.5 0 1 0 0-.01M13 21a1.5 1.5 0 1 0 0-.01"/>',
  heli:'<path d="M3 5h18M12 5v4M7 12a5 4 0 0 1 10 0v2H7zM17 13h4M9 18h6"/>',
  aircraft:'<path d="M12 3l2 7 7 3v2l-7-1-1 5 2 1v1l-3-1-3 1v-1l2-1-1-5-7 1v-2l7-3z"/>',
  navy:'<path d="M3 15h18l-3 5H6zM7 15V9h10v6M12 9V4"/>',
  speed:'<path d="M13 4l7 8-7 8M4 4l7 8-7 8"/>',
  attack:'<path d="M4 20l9-9M13 11l5-5h3v3l-5 5zM6 18l-2 2"/>',
  defense:'<path d="M12 3l8 3v6c0 5-3.5 8-8 9-4.5-1-8-4-8-9V6z"/>',
  range:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 2v4M12 18v4M2 12h4M18 12h4"/>',
  sight:'<path d="M2 12s4-7 10-7 10 7 10 7-4 7-10 7S2 12 2 12z"/><circle cx="12" cy="12" r="3"/>',
  move:'<path d="M5 12h14M13 6l6 6-6 6"/>',
  stop:'<rect x="6" y="6" width="12" height="12" rx="1.5"/>',
  cancel:'<path d="M6 6l12 12M18 6L6 18"/>',
  rtb:'<path d="M3 11l9-8 9 8M5 10v10h14V10M10 20v-5h4v5"/>',
  loop:'<path d="M4 12a8 8 0 0 1 14-5l2-2v6h-6l2-2a5 5 0 0 0-9 3M20 12a8 8 0 0 1-14 5l-2 2v-6h6l-2 2a5 5 0 0 0 9-3"/>',
  stats:'<path d="M4 20V10M10 20V4M16 20v-8M22 20H2"/>',
  split:'<path d="M12 3v7M12 10l-6 5v6M12 10l6 5v6"/>',
  pin:'<path d="M12 21s-6-5.5-6-11a6 6 0 0 1 12 0c0 5.5-6 11-6 11z"/><circle cx="12" cy="10" r="2"/>',
  target:'<circle cx="12" cy="12" r="8"/><circle cx="12" cy="12" r="3"/><path d="M12 1v5M12 18v5M1 12h5M18 12h5"/>',
  bolt:'<path d="M13 2L5 14h6l-1 8 8-12h-6z"/>'
};
function tdI(k){return '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+(TD_ICO[k]||'')+'</svg>';}
function tdMax(a){var v=0;(a||[]).forEach(function(x){if(x>v)v=x;});return v;}
/* tooltip text: per target class values (zeros left out) */
function tdTip(arr){return TARGETS.map(function(t,i){return arr[i]?t.n+': '+fmtKm(Math.round(arr[i]*10)/10):'';}).filter(Boolean).join('\n');}
var tdSplitN=1,tdSplitOpen=false,tdSplitFor=0;
function tdBtn(parent,ico,label,fn,opt){
  opt=opt||{};var b=document.createElement('button');b.type='button';b.className='tdb'+(opt.on?' on':'')+(opt.warn?' warn':'');
  b.innerHTML=tdI(ico);b.title=label;b.setAttribute('aria-label',label);if(opt.dis)b.disabled=true;
  b.addEventListener('click',function(){fn();});parent.appendChild(b);return b;
}
function troopPanel(force){
  if(!troopEl)return;
  var m=selU?troopOf(selU):null;
  if(!m||!m.shown){if(!troopEl.hidden){troopEl.hidden=true;troopSig='';}document.body.classList.remove('troopOpen');return;}
  var u=sOf(m),own=m.own===me&&phase==='play',ally=isAlly(m.own),cp=m.cp||1,know=own||ally;
  if(tdSplitFor!==m.id){tdSplitFor=m.id;tdSplitOpen=false;scMsg='';}
  var sig=[m.id,m.lv,Math.ceil(m.hp),Math.ceil(m.max),cp,own,ally,!!m.dest,!!m.mission,!!m.rtb,!!m.cont,m.task||'',airSig(m),mvId===m.id,fireId===m.id,isAuto(m),!!m.fireAt,selG.join(','),atWar(m.own)?1:0,troopMsg,scMsg,tdSplitOpen,tdSplitN,
    (m._fight?1:0)+''+(m._hit?1:0)+(m._blk?1:0),m.xship?(m.cargo||[]).length+':'+(m.xman?1:0)+':'+(m.xcombat?1:0)+':'+(m.xarrived?Math.ceil(m.xhold||0):''):'',m.xp?m.xp.port+'>'+m.xp.landing:''].join('|');
  if(force||sig!==troopSig||troopEl.hidden){
    troopSig=sig;troopEl.innerHTML='';troopEl.hidden=false;document.body.classList.add('troopOpen');
    var cls=u.k==='aircraft'||u.k==='heli'?u.k:(isNavyUnit(m.uid)?'navy':u.k);
    /* 1. action strip above the dock */
    var acts=bk('div',null,'tdActs');
    if(own){
      tdBtn(acts,mvId===m.id?'cancel':'move',mvId===m.id?TX('İptal','Cancel'):TX('Hareket','Move'),function(){
        mvId=mvId===m.id?0:m.id;if(mvId)fireId=0;
        troopMsg=mvId?(isGroundUnit(m.uid)?TX('Hedef için bir rota çizgisine tıkla (şehir olması gerekmez). Denizi geçmek için denize ya da karşı kıyıya tıkla: nakliye gemisi otomatik gelir.','Click a route line to choose a target (it need not be a city). To cross the sea, click the sea or the far coast: a transport ship is arranged automatically.')+xpPortHint():m.xship?TX('Gemiyi denizde bir noktaya göndermek için bir deniz rota çizgisine, yükü karaya çıkarmak için bir kıyı eyaletine tıkla.','Click a sea route line to sail there and hold, or a coastal province to land the cargo.'):isNavyUnit(m.uid)?TX('Hedef için bir deniz rota çizgisine tıkla.','Click a sea route line to choose a target.'):TX('Hedefi seçmek için haritaya tıkla.','Click the map to choose a target.')):'';
        canvas.classList.toggle('mv',!!mvId);troopPanel(true);},{on:mvId===m.id});
      if(m.uid==='missile_launcher'){
        tdBtn(acts,fireId===m.id?'cancel':'target',fireId===m.id?TX('Atışı iptal et','Cancel fire'):m.fireAt?TX('Atış emri verildi (iptal için tıkla)','Fire order queued (click to cancel)'):TX('Ateş et: hedef seç','Fire: choose target'),function(){
          if(m.fireAt&&fireId!==m.id){m.fireAt=null;troopMsg='';troopPanel(true);return;}
          fireId=fireId===m.id?0:m.id;if(fireId)mvId=0;
          troopMsg=fireId?TX('Hedef için haritada düşman bir devlete ya da birliğe tıkla (menzil: ','Click an enemy state or unit on the map (range: ')+fmtN(u.ar)+' km).':'';
          canvas.classList.toggle('mv',!!fireId);troopPanel(true);},{on:fireId===m.id||!!m.fireAt});
        tdBtn(acts,'bolt',TX('Otomatik ateş: ','Auto-fire: ')+(isAuto(m)?TX('açık','on'):TX('kapalı','off')),function(){var v=!isAuto(m);grpMembers().concat([m]).forEach(function(g){if(g.uid==='missile_launcher'){g.auto=v;if(v)g.fireAt=null;}});troopPanel(true);},{on:isAuto(m)});}
      var GM=grpMembers();if(GM.indexOf(m)<0)GM=[m];
      if(GM.some(function(g){return g.dest;}))tdBtn(acts,'stop',TX('Durdur','Stop'),function(){GM.forEach(function(g){if(isJet(g)&&g.mission)airAbort(g);else{g.dest=null;g.path=null;}});troopPanel(true);},{warn:true});
      if(u.k==='aircraft'){
        if(m.mission)tdBtn(acts,'rtb',TX('Üsse dön','Return to base'),function(){airAbort(m);troopPanel(true);});
        tdBtn(acts,'loop',TX('Sürekli görev: ','Continuous mission: ')+(m.cont?TX('açık','on'):TX('kapalı','off')),function(){m.cont=!m.cont;troopPanel(true);},{on:!!m.cont});}
      if(cp>=2)tdBtn(acts,'split',m.dest?TX('Bölmek için birlik durmalı','Troop must be stationary to split'):TX('Böl','Split'),function(){tdSplitOpen=!tdSplitOpen;troopPanel(true);},{on:tdSplitOpen,dis:!!m.dest});
    }
    tdBtn(acts,'stats',TX('İstatistik','Stats'),function(){stOpen(m.uid);});
    troopEl.appendChild(acts);
    /* 2. title bar */
    var hd=bk('div',null,'tdHead');
    hd.appendChild(bk('b',unitName(m.uid,m.lv,m.own).toUpperCase()));hd.appendChild(bk('span',u.n+' · '+unitClass(u)));
    var x=bk('button','×');x.type='button';x.id='troopX';x.className='tdX';x.setAttribute('aria-label',t('close'));x.addEventListener('click',function(){selectUnit(0);});hd.appendChild(x);
    troopEl.appendChild(hd);
    var body=bk('div',null,'tdBody');
    /* 3. portrait + HP */
    var pt=bk('div',null,'tdPort'),art=bk('div',null,'tdArt');art.innerHTML=(typeof unitPortrait==='function')?unitPortrait(m.uid,tdI(cls),m.own):tdI(cls);
    var lv=bk('em',TX('Sv.','Lv.')+m.lv+' / '+MAX_LVL);lv.className='tdLv';art.appendChild(lv);
    var dc=bk('i',doctrineName(doctrineOf(m.own)));dc.className='tdDoc';art.appendChild(dc);pt.appendChild(art);
    var hp=bk('div',null,'tdHp'),fl=bk('i');var ratio=Math.max(0,Math.min(1,m.hp/m.max));fl.style.width=(ratio*100).toFixed(1)+'%';fl.className=ratio<.34?'lo':ratio<.67?'mid':'';
    hp.appendChild(fl);hp.appendChild(bk('b',know?fmtN(m.hp)+'/'+fmtN(m.max)+' HP':Math.round(ratio*100)+'%'));pt.appendChild(hp);
    body.appendChild(pt);
    /* 4. stat column */
    var st=bk('div',null,'tdStats');
    function stat(ico,val,tip){var r=bk('div',null,'tdSt');r.title=tip||'';r.innerHTML=tdI(ico)+'<b>'+val+'</b>';st.appendChild(r);}
    stat('speed',fmtKm(u.sp),TX('Hız (km/sa)','Speed (km/h)'));
    stat('attack',fmtKm(Math.round(tdMax(compAtk(m))*10)/10),TX('Saldırı (hedef sınıfına göre)\n','Attack (per target class)\n')+tdTip(compAtk(m)));
    stat('defense',fmtKm(Math.round(tdMax(u.df)*10)/10),TX('Savunma (saldıran sınıfa göre)\n','Defense (per attacker class)\n')+tdTip(u.df));
    stat('range',u.k==='heli'?'∞':fmtKm(u.k==='aircraft'?(u.mr||0):u.ar),u.k==='aircraft'?TX('Menzil (üsten, km)','Range from base (km)'):u.k==='heli'?TX('Menzil: sınırsız · pistsiz','Range: unlimited · no base needed'):TX('Saldırı menzili (km)','Attack range (km)'));
    stat('sight',fmtKm(u.vr),TX('Görüş (km)','Sight (km)')+' · '+fireName(u));
    body.appendChild(st);
    /* 5. component slots */
    var sl=bk('div',null,'tdSlots'),SL=12,shown=Math.min(cp,SL);
    if(cp===1){var s1=bk('div',null,'tdSlot full');s1.innerHTML=tdI(cls);s1.title=unitName(m.uid,m.lv,m.own);sl.appendChild(s1);}
    else{var s2=bk('div',null,'tdSlot full');s2.innerHTML=tdI(cls)+'<small>×'+cp+'</small>';s2.title=TX('Bileşen sayısı: ','Components: ')+cp;sl.appendChild(s2);}
    for(var i=1;i<SL;i++)sl.appendChild(bk('div',null,'tdSlot'));
    if(cp>1&&own&&tdSplitOpen&&!m.dest){
      tdSplitN=scClamp(tdSplitN,1,cp-1);
      var sp=bk('div',null,'tdSplit'),lab=bk('span',null),rg=document.createElement('input');rg.type='range';rg.min=1;rg.max=cp-1;rg.value=tdSplitN;
      var h0=scSplitHp(m,tdSplitN);lab.textContent=TX('Böl: ','Split: ')+tdSplitN+' / '+(cp-tdSplitN)+' · '+fmtN(h0[0])+' / '+fmtN(h0[1])+' HP';
      rg.oninput=function(){tdSplitN=+rg.value;var h=scSplitHp(m,tdSplitN);lab.textContent=TX('Böl: ','Split: ')+tdSplitN+' / '+(cp-tdSplitN)+' · '+fmtN(h[0])+' / '+fmtN(h[1])+' HP';};
      var ok=bk('button',TX('Onayla','Confirm'));ok.type='button';ok.onclick=function(){scSplit(m,tdSplitN);tdSplitOpen=false;troopSig='';troopPanel(true);};
      sp.appendChild(lab);sp.appendChild(rg);sp.appendChild(ok);sl.appendChild(sp);
    }
    body.appendChild(sl);
    /* 6. activity / location */
    var ac=bk('div',null,'tdInfo');
    function info(ico,title,id){var r=bk('div',null,'tdRow');r.innerHTML=tdI(ico)+'<div><span>'+title+'</span><b'+(id?' id="'+id+'"':'')+'></b></div>';ac.appendChild(r);return r;}
    info('bolt',TX('Şu Anki Faaliyet','Current Activity'),'troopAct');
    info('pin',TX('Şu Anki Konum','Current Location'),'troopPos');
    var own_=bk('div',null,'tdOwn');own_.textContent=COUNTRIES[m.own].n+(own?TX(' (sen)',' (you)'):ally?TX(' (müttefik)',' (ally)'):atWar(m.own)?TX(' (savaşta)',' (at war)'):'');ac.appendChild(own_);
    if(m.xship&&know)ac.appendChild(bk('small',TX('Yük: ','Cargo: ')+(m.cargo&&m.cargo.length?xpCargoText(m):TX('boş','empty'))+' · '+TX('Çıkarma: ','Landing: ')+(m.xman?TX('denizde bekliyor','holding at sea'):xpName(m.xland))+(m.xarrived&&m.xhold>0?TX(' · yanaşıyor: ',' · approaching: ')+hrs(m.xhold):'')+(m.xcombat?TX(' · ÇATIŞMADA',' · IN COMBAT'):'')));
    if(m.xp&&know)ac.appendChild(bk('small',TX('Deniz yolculuğu: ','Sea transit: ')+xpName(m.xp.port)+' → '+xpName(m.xp.landing)));
    if(own&&grpMembers().length>1)ac.appendChild(bk('small',TX('Grup: ','Group: ')+grpMembers().length+TX(' birlik seçili · emirler hepsine uygulanır',' units selected · orders apply to all'),'tdMsg'));
    if(troopMsg)ac.appendChild(bk('small',troopMsg,'tdMsg'));
    if(scMsg)ac.appendChild(bk('small',scMsg,'tdMsg'));
    body.appendChild(ac);
    troopEl.appendChild(body);
  }
  /* live text (updated in place) */
  var pe=document.getElementById('troopPos'),ae=document.getElementById('troopAct');
  if(pe||ae){
    var act='',loc='';
    if(m.dest&&know){var d=routeRemain(m);act=TX('Hareket halinde · hedefe ','Moving · to target ')+fmtN(d)+' km · '+hrs(d/u.sp);}
    else act=know?(m.dest?TX('Hareket halinde','Moving'):TX('Beklemede','Standing by')):'—';
    if(know&&(isJet(m)||isHeli(m))){var at2=airStatusText(m);if(at2)act+=' · '+at2;}
    var ct=cbStatusText(m);if(ct)act+=(know?' · ':'')+ct;
    if(know&&isGroundUnit(m.uid)){var lt=routeLocText(m);if(lt)loc=lt;}
    if(!loc)loc=know?'—':TX('Bilinmiyor','Unknown');
    if(pe&&pe.textContent!==loc)pe.textContent=loc;
    if(ae&&ae.textContent!==act)ae.textContent=act;
  }
}
