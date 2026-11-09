/* ---------- AUDIO (19-audio.js) ----------
   Sound effects are procedural (Web Audio). Music plays the mp3 files in /audio.
   - Music: MENU set = "Ashes Over Nations 2" (main menu / country select). GAME set = the other 5 tracks (Ashes Over Nations 1,
     Dominion's Siege 1+2, Last Hour of Empires 1+2), shuffled with no immediate repeat and a short silence between tracks.
     Switching screens crossfades. Music is muffled (quieter) when the game is paused. To change tracks edit the TRACKS table.
   - SFX are hooked non-invasively by wrapping existing global functions (this file loads last).
   - Settings: master / music / effects volume + mute (settings dialog, top-bar speaker button, key N). Music player: prev / pause / next buttons in the top bar (keys , M .). Saved in localStorage 'ld_audio'.
   - Browsers block audio until the first user gesture: the context is created on the first pointer/key press.
   Console: SFX.play('capture'), SFX.state(), SFX.music.tracks, SFX.music.next(), SFX.music.play('dominionsSiege1'). */
(function(){
var AC=window.AudioContext||window.webkitAudioContext;
var S={master:.8,music:.55,sfx:.9,mute:false,mpause:false};
try{var sv=JSON.parse(localStorage.getItem('ld_audio')||'null');if(sv)for(var k in S)if(typeof sv[k]===typeof S[k])S[k]=sv[k];}catch(e){}
function save(){try{localStorage.setItem('ld_audio',JSON.stringify(S));}catch(e){}}

var MTRIM=.38;   /* music headroom trim: keeps combat SFX audible over the score */
var pj=1,vj=1,rg=1,CB=null;   /* per-play pitch / volume jitter, reverb-send scale, spatial bus (set by play(), read by tone/noise) */
var ctx=null,master,comp,musicBus,musicFlt,sfxBus,revIn,nbuf,mRevIn,vibG,vibG2,ready=false;

/* ---------- engine ---------- */
function hz(m){return 440*Math.pow(2,(m-69)/12);}
function applyVol(){
  if(!ready)return;var t=ctx.currentTime;
  master.gain.setTargetAtTime(S.mute?0:S.master,t,.05);
  musicBus.gain.setTargetAtTime(S.music*MTRIM,t,.08);
  sfxBus.gain.setTargetAtTime(S.sfx,t,.05);
  try{vtick();}catch(e){}
}
function init(){
  if(ctx||!AC)return;
  try{ctx=new AC();}catch(e){ctx=null;return;}
  comp=ctx.createDynamicsCompressor();comp.threshold.value=-14;comp.ratio.value=4;comp.attack.value=.005;comp.release.value=.25;
  master=ctx.createGain();master.connect(comp);comp.connect(ctx.destination);
  musicFlt=ctx.createBiquadFilter();musicFlt.type='lowpass';musicFlt.frequency.value=16000;
  musicBus=ctx.createGain();musicFlt.connect(musicBus);musicBus.connect(master);
  sfxBus=ctx.createGain();sfxBus.connect(master);
  /* shared white-noise buffer */
  nbuf=ctx.createBuffer(1,ctx.sampleRate*2,ctx.sampleRate);
  var d=nbuf.getChannelData(0);for(var i=0;i<d.length;i++)d[i]=Math.random()*2-1;
  /* reverb: generated decaying-noise impulse */
  var len=Math.floor(ctx.sampleRate*2.4),ir=ctx.createBuffer(2,len,ctx.sampleRate);
  for(var c=0;c<2;c++){var ch=ir.getChannelData(c);for(var j=0;j<len;j++)ch[j]=(Math.random()*2-1)*Math.pow(1-j/len,2.6);}
  var conv=ctx.createConvolver();conv.buffer=ir;revIn=ctx.createGain();revIn.gain.value=1;
  var revOut=ctx.createGain();revOut.gain.value=.38;revIn.connect(conv);conv.connect(revOut);revOut.connect(master);
  /* music reverb: long, dark hall (own convolver, so it follows the music volume / pause muffle) */
  var mlen=Math.floor(ctx.sampleRate*3.6),mir=ctx.createBuffer(2,mlen,ctx.sampleRate);
  for(var mc=0;mc<2;mc++){var mch=mir.getChannelData(mc),lp=0;for(var mj=0;mj<mlen;mj++){lp+=((Math.random()*2-1)-lp)*.42;mch[mj]=lp*Math.pow(1-mj/mlen,2.2);}}
  var mconv=ctx.createConvolver();mconv.buffer=mir;mRevIn=ctx.createGain();mRevIn.gain.value=1;
  var mOut=ctx.createGain();mOut.gain.value=.7;mRevIn.connect(mconv);mconv.connect(mOut);mOut.connect(musicFlt);
  /* shared vibrato LFO (cents) for sustained string / horn / choir voices */
  var lfo=ctx.createOscillator();lfo.type='sine';lfo.frequency.value=5.1;
  vibG=ctx.createGain();vibG.gain.value=9;vibG2=ctx.createGain();vibG2.gain.value=20;lfo.connect(vibG);lfo.connect(vibG2);lfo.start();
  ready=true;applyVol();
  setInterval(sched,100);
}
function resume(){if(ctx&&ctx.state==='suspended'&&!document.hidden)ctx.resume();}
['pointerdown','keydown','touchstart'].forEach(function(ev){window.addEventListener(ev,function(){init();resume();},true);});
document.addEventListener('visibilitychange',function(){if(!ctx)return;if(document.hidden)ctx.suspend();else ctx.resume();});

/* ---------- synth helpers ---------- */
function env(g,t,a,d,v){g.gain.setValueAtTime(.0001,t);g.gain.linearRampToValueAtTime(v,t+a);g.gain.exponentialRampToValueAtTime(.0001,t+a+d);}
function tone(o){
  var t=o.t||ctx.currentTime,a=o.a||.005,osc=ctx.createOscillator(),g=ctx.createGain(),out=g;
  osc.type=o.type||'sine';osc.frequency.setValueAtTime(o.f*pj,t);
  if(o.f2)osc.frequency.exponentialRampToValueAtTime(o.f2*pj,t+a+o.d);
  if(o.det)osc.detune.value=o.det;
  env(g,t,a,o.d,(o.v==null?.3:o.v)*vj);
  if(o.lp){var fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;osc.connect(fl);fl.connect(g);}else osc.connect(g);
  g.connect(o.bus||CB||sfxBus);if(o.rev){var r=ctx.createGain();r.gain.value=o.rev*rg;g.connect(r);r.connect(o.revBus||revIn);}
  osc.start(t);osc.stop(t+a+o.d+.06);
}
function noise(o){
  var t=o.t||ctx.currentTime,a=o.a||.003,src=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=nbuf;src.loop=true;fl.type=o.type||'lowpass';fl.frequency.setValueAtTime(o.f*pj,t);fl.Q.value=o.q||.8;
  if(o.f2)fl.frequency.exponentialRampToValueAtTime(o.f2*pj,t+a+o.d);
  env(g,t,a,o.d,(o.v==null?.3:o.v)*vj);src.connect(fl);fl.connect(g);g.connect(o.bus||CB||sfxBus);
  if(o.rev){var r=ctx.createGain();r.gain.value=o.rev*rg;g.connect(r);r.connect(o.revBus||revIn);}
  src.start(t,Math.random()*1.5);src.stop(t+a+o.d+.06);
}
function brass(m,t,d,v){tone({f:hz(m),type:'sawtooth',t:t,a:.05,d:d,v:v,lp:2000,rev:.5});tone({f:hz(m),type:'sawtooth',det:9,t:t,a:.06,d:d,v:v*.7,lp:1500,rev:.5});}
function bell(m,t,d,v){tone({f:hz(m),t:t,a:.003,d:d,v:v,rev:.7});tone({f:hz(m)*2.76,t:t,a:.003,d:d*.5,v:v*.25,rev:.7});}
function boom(t,v){tone({f:95,f2:34,t:t,d:.6,v:v,type:'sine'});noise({t:t,d:.25,f:420,f2:80,v:v*.7});}
function explode(sz,t){
  t=t||ctx.currentTime;
  if(sz>=.7)duck(.38*Math.min(1,sz),Math.max(0,(t-ctx.currentTime)*1000));
  noise({t:t,d:.25+.7*sz,f:2600*(.5+sz),f2:90,v:.5*sz+.1,rev:.35});
  tone({f:120,f2:34,t:t,d:.3+.4*sz,v:.55*sz+.1});
  for(var i=0;i<2+Math.round(sz*3);i++)noise({t:t+.05+Math.random()*.45*sz,d:.05+Math.random()*.08,f:3000,type:'highpass',v:.06});
}
function shots(n,v){var t=ctx.currentTime;for(var i=0;i<n;i++)noise({t:t+Math.random()*.28,d:.045,f:1700+Math.random()*900,type:'bandpass',q:1.2,v:v});}

/* ---------- sound effects ---------- */
var FX={
  click:function(){tone({f:1500,f2:1000,d:.03,type:'triangle',v:.08});},
  select:function(){tone({f:520,d:.06,type:'triangle',v:.12});tone({f:780,t:ctx.currentTime+.05,d:.08,type:'triangle',v:.12});},
  unit:function(){var t=ctx.currentTime;noise({d:.03,f:3500,type:'highpass',v:.06});tone({f:880,d:.05,type:'square',v:.05,lp:2500});tone({f:1175,t:t+.07,d:.06,type:'square',v:.05,lp:2500});},
  move:function(){var t=ctx.currentTime;noise({d:.025,f:3000,type:'highpass',v:.05});tone({f:960,d:.05,type:'square',v:.06,lp:2800});tone({f:960,t:t+.1,d:.05,type:'square',v:.06,lp:2800});},
  deny:function(){tone({f:150,f2:110,d:.16,type:'sawtooth',v:.12,lp:700});},
  cancel:function(){tone({f:600,f2:300,d:.12,type:'triangle',v:.12});},
  queue:function(){var t=ctx.currentTime;tone({f:660,d:.06,type:'triangle',v:.13});tone({f:990,t:t+.06,d:.08,type:'triangle',v:.13});},
  build:function(){var t=ctx.currentTime;[0,.17,.34].forEach(function(o,i){noise({t:t+o,d:.07,f:900,f2:200,v:.35});tone({f:150-i*10,f2:70,t:t+o,d:.09,v:.35});tone({f:1900+i*150,t:t+o,d:.18,v:.05,rev:.3});});},
  upgrade:function(){var t=ctx.currentTime;[0,4,7,12].forEach(function(n,i){tone({f:hz(62+n),t:t+i*.07,d:.14,type:'triangle',v:.14,rev:.2});});noise({d:.1,f:1400,f2:300,v:.2});},
  built:function(){var t=ctx.currentTime;boom(t,.3);[69,73,76].forEach(function(n,i){bell(n,t+.05+i*.1,.9,.14);});},
  ready:function(){var t=ctx.currentTime;tone({f:hz(60),t:t,d:.12,type:'square',v:.07,lp:1800});tone({f:hz(67),t:t+.12,d:.25,type:'square',v:.07,lp:1800,rev:.3});bell(79,t+.12,.7,.1);},
  rsStart:function(){tone({f:300,f2:1100,d:.35,type:'sine',v:.16,rev:.4});noise({d:.3,f:500,f2:4000,type:'bandpass',q:2,v:.07});},
  rsDone:function(){var t=ctx.currentTime;[74,78,81,86].forEach(function(n,i){bell(n,t+i*.09,1.1,.15);});},
  hit:function(v){explode(.25+.5*(v||.5));},
  gun:function(v){shots(3,.12+.1*(v||.5));},
  destroyed:function(){var t=ctx.currentTime;explode(1,t);noise({t:t+.1,d:1.1,f:260,f2:50,v:.35});},
  strike:function(){noise({d:.45,f:500,f2:3200,type:'bandpass',q:1.5,v:.2});explode(.8,ctx.currentTime+.4);},
  capture:function(){var t=ctx.currentTime;[62,69,74,78].forEach(function(n,i){brass(n,t+i*.13,.35,.11);});brass(74,t+.55,1.1,.13);brass(78,t+.55,1.1,.1);boom(t,.25);},
  lost:function(){var t=ctx.currentTime;[50,47,43].forEach(function(n,i){brass(n,t+i*.35,.7,.12);});tone({f:hz(44),t:t,d:1.6,type:'sine',v:.3});},
  war:function(){var t=ctx.currentTime;brass(50,t,1.3,.15);brass(56,t,1.3,.12);boom(t,.5);boom(t+.45,.45);boom(t+.9,.55);},
  peace:function(){var t=ctx.currentTime;bell(74,t,1.6,.16);bell(81,t+.25,1.8,.14);bell(86,t+.5,2,.12);},
  trade:function(){var t=ctx.currentTime;tone({f:1568,d:.15,v:.14,rev:.2});tone({f:2093,t:t+.08,d:.35,v:.14,rev:.3});noise({t:t,d:.05,f:6000,type:'highpass',v:.05});},
  start:function(){var t=ctx.currentTime;boom(t,.5);brass(50,t,1.6,.14);brass(57,t+.05,1.6,.12);brass(62,t+.1,1.6,.1);},
  pause:function(){tone({f:520,f2:260,d:.18,type:'triangle',v:.14});},
  resume:function(){tone({f:260,f2:520,d:.18,type:'triangle',v:.14});},
  speed:function(v){var f=420+(v||1)*70;tone({f:f,d:.05,type:'triangle',v:.13});tone({f:f*1.5,t:ctx.currentTime+.04,d:.06,type:'triangle',v:.1});},
  victory:function(){var t=ctx.currentTime,m=[62,66,69,74];
    m.forEach(function(n,i){brass(n,t+i*.2,.5,.13);});
    [62,66,69,74,78].forEach(function(n){brass(n,t+.95,2.4,.1);});
    boom(t,.5);boom(t+.95,.6);[86,90,93,98].forEach(function(n,i){bell(n,t+1+i*.12,2.2,.1);});},
  defeat:function(){var t=ctx.currentTime;[62,60,58,57].forEach(function(n,i){brass(n,t+i*.7,1.1,.12);});
    tone({f:55,t:t,d:3.4,type:'sine',v:.32});boom(t,.5);boom(t+1.4,.35);}
};
var MIN={click:25,select:60,unit:60,move:80,hit:140,gun:110,destroyed:90,strike:100,ready:250,speed:60,deny:120,built:300,war:1500,peace:1500,capture:600,lost:600};
var lastT={};
var COMBAT_SND={hit:1,gun:1,destroyed:1,strike:1},COMBAT_SND_ZOOM=2.2;   /* camera distance above which combat sounds are silent */
/* repeated sounds get a small random pitch (+-p) and volume (down to 1-v) each time so they stop sounding machine-gunned */
var RND={click:[.07,.18],select:[.04,.1],unit:[.05,.14],move:[.05,.14],deny:[.04,.12],queue:[.03,.1],cancel:[.04,.1],speed:[.03,.1],gun:[.12,.3],hit:[.1,.25],destroyed:[.06,.15],strike:[.05,.12]};
/* where a world point sits relative to the view: gain (centre loud, edges quiet, far side muffled), stereo pan, low-pass cutoff */
var sv=null;
function spatial(p){
  if(!sv)sv=new THREE.Vector3();
  var DR=.017453293,lo=p.lon*DR,la=p.lat*DR,cl=Math.cos(la),z=camera.position.z;
  sv.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo)).applyMatrix4(spin.matrixWorld);
  var back=sv.z<=1/z+.02;sv.project(camera);
  var d=Math.min(2,Math.hypot(sv.x,sv.y*.85)),zg=1-.45*Math.min(1,Math.max(0,(z-1.3)/.9)),g=(1-.6*Math.min(1,d/1.2))*zg;
  if(d>1)g*=Math.max(0,1-(d-1)*1.4);
  if(back)g*=.2;
  return{g:g,pan:Math.max(-.9,Math.min(.9,sv.x*.9)),lp:back?900:Math.max(1800,16000-d*9000)};
}
function play(name,v,pos){
  if(!ready||S.mute||!FX[name]||document.hidden)return;
  if(COMBAT_SND[name]&&camera.position.z>COMBAT_SND_ZOOM)return;   /* combat sounds only when zoomed in */
  var sp=pos&&COMBAT_SND[name]?spatial(pos):null;
  if(sp&&sp.g<.04)return;                                            /* too far away to hear */
  var now=performance.now(),mn=MIN[name]||0;if(now-(lastT[name]||-1e9)<mn)return;lastT[name]=now;
  var rn=RND[name];if(rn){pj=1+(Math.random()*2-1)*rn[0];vj=1-Math.random()*rn[1];}
  if(sp){
    var g=ctx.createGain(),out=g;g.gain.value=sp.g;rg=sp.g;
    var lp=ctx.createBiquadFilter();lp.type='lowpass';lp.frequency.value=sp.lp;g.connect(lp);out=lp;
    if(ctx.createStereoPanner){var pn=ctx.createStereoPanner();pn.pan.value=sp.pan;out.connect(pn);out=pn;}
    out.connect(sfxBus);CB=g;
  }
  try{FX[name](v);}catch(e){}
  pj=vj=rg=1;CB=null;
}

/* ---------- music (audio files in /audio) ---------- */
var LOOK=.6,gapEnd=0,cur=null,tens=0,forceTens=null,lastId={menu:'',game:''},BAG={menu:[],game:[]};
var TRACKS=[
  {id:'ashesOverNations2',name:'Ashes Over Nations 2',set:'menu',src:'audio/ashes-over-nations-2.mp3'},
  {id:'ashesOverNations1',name:'Ashes Over Nations 1',set:'game',src:'audio/ashes-over-nations-1.mp3'},
  {id:'dominionsSiege1',name:"Dominion's Siege 1",set:'game',src:'audio/dominions-siege-1.mp3'},
  {id:'dominionsSiege2',name:"Dominion's Siege 2",set:'game',src:'audio/dominions-siege-2.mp3'},
  {id:'lastHourOfEmpires1',name:'Last Hour of Empires 1',set:'game',src:'audio/last-hour-of-empires-1.mp3'},
  {id:'lastHourOfEmpires2',name:'Last Hour of Empires 2',set:'game',src:'audio/last-hour-of-empires-2.mp3'}
];
var MUFFLE=.3,mufMul=1,LIVE=[];
function baseVol(){return S.mute?0:Math.min(1,S.master*S.music);}
/* per-track fade multiplier f -> tgt; volume = baseVol * muffle * f */
var duckMul=1,duckTgt=1,duckUntil=0;
/* big explosion: the music dips (fast attack, ~0.7 s release) so the blast reads over the score */
function duck(amt,delayMs){setTimeout(function(){duckTgt=Math.min(duckTgt,1-amt);duckUntil=Math.max(duckUntil,performance.now()+420+amt*600);},delayMs||0);}
function vtick(){
  var dt=.05;if(performance.now()>duckUntil)duckTgt=1;duckMul+=(duckTgt-duckMul)*(duckTgt<duckMul?.45:.07);
  var bv=baseVol()*mufMul*duckMul;
  for(var i=LIVE.length-1;i>=0;i--){
    var c=LIVE[i];
    if(c.f<c.tgt)c.f=Math.min(c.tgt,c.f+dt/(c.rate||1));else if(c.f>c.tgt)c.f=Math.max(c.tgt,c.f-dt/(c.rate||1));
    try{c.el.volume=Math.max(0,Math.min(1,bv*c.f));}catch(e){}
    if(c.dead&&c.f<=0){try{c.el.pause();c.el.removeAttribute('src');c.el.load();}catch(e){}LIVE.splice(i,1);}
  }
}
setInterval(vtick,50);
function startTrack(want){
  var b=BAG[want];
  if(!b.length){
    b=TRACKS.filter(function(x){return x.set===want;});
    for(var i=b.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=b[i];b[i]=b[j];b[j]=x;}
    if(b.length>1&&b[b.length-1].id===lastId[want]){var y=b[0];b[0]=b[b.length-1];b[b.length-1]=y;}   /* never repeat the previous piece */
    BAG[want]=b;
  }
  return beginTrack(b.pop());
}
var HIST=[],noHist=false,mPaused=!!S.mpause,saved=null;
function beginTrack(tr,seek){
  var el=new Audio();el.preload='auto';el.src=tr.src;el.volume=0;
  var c={tr:tr,el:el,f:0,tgt:1,rate:2.2,dead:false};
  lastId[tr.set]=tr.id;
  if(!noHist&&HIST[HIST.length-1]!==tr)HIST.push(tr);if(HIST.length>30)HIST.shift();
  el.onended=function(){
    if(cur!==c)return;
    cur=null;c.dead=true;c.tgt=0;c.f=0;
    gapEnd=ctx.currentTime+(tr.set==='menu'?1.5+Math.random()*2:3+Math.random()*5);
  };
  el.onerror=function(){if(cur!==c)return;cur=null;c.dead=true;c.tgt=0;c.f=0;gapEnd=ctx.currentTime+5;};
  if(seek){try{el.currentTime=seek;}catch(e){}}
  LIVE.push(c);cur=c;
  if(!mPaused){var p=el.play();if(p&&p.catch)p.catch(function(){if(cur===c){cur=null;c.dead=true;c.f=0;gapEnd=ctx.currentTime+2;}});}
  return c;
}
function fadeOut(c,secs){c.tgt=0;c.rate=secs||1;c.dead=true;}
function sched(){
  if(!ready||mPaused)return;
  var t0=ctx.currentTime;
  if(document.hidden){LIVE.forEach(function(c){try{c.el.pause();}catch(e){}});return;}
  else if(cur&&cur.el.paused&&!cur.el.ended&&!cur.dead){try{var p=cur.el.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}
  var muffled=false;try{muffled=phase==='play'&&(tPaused||!tOn);}catch(e){}
  mufMul+=((muffled?MUFFLE:1)-mufMul)*.2;
  var want='menu';try{if(phase==='play')want='game';}catch(e){}
  if(cur&&cur.tr.set!==want){fadeOut(cur,1.6);cur=null;gapEnd=t0+1.0;}            /* screen changed: crossfade to the other set */
  if(!cur){if(t0<gapEnd)return;startTrack(want);}
}
var MUSIC={
  tracks:TRACKS.map(function(t){return t.id;}),
  now:function(){return cur?cur.tr.name:null;},
  next:function(){if(!ready)return;mPaused=false;S.mpause=false;saved=null;if(cur){fadeOut(cur,1.2);cur=null;}gapEnd=ctx.currentTime+.3;},
  prev:function(){if(!ready)return;mPaused=false;S.mpause=false;saved=null;
    var tr=null;
    if(HIST.length>1){HIST.pop();tr=HIST[HIST.length-1];}else tr=cur?cur.tr:HIST[0];
    if(!tr)return;if(cur){fadeOut(cur,1.0);cur=null;}
    noHist=true;beginTrack(tr);noHist=false;},
  pause:function(){if(!ready||mPaused)return;mPaused=true;S.mpause=true;
    if(cur){saved={tr:cur.tr};try{cur.el.pause();}catch(e){}}},
  resume:function(){if(!mPaused)return;mPaused=false;S.mpause=false;saved=null;
    if(cur){try{var p=cur.el.play();if(p&&p.catch)p.catch(function(){});}catch(e){}}},
  toggle:function(){if(mPaused)MUSIC.resume();else MUSIC.pause();},
  paused:function(){return mPaused;},
  play:function(id){if(!ready)return false;var tr=TRACKS.filter(function(t){return t.id===id;})[0];if(!tr)return false;
    mPaused=false;S.mpause=false;saved=null;if(cur){fadeOut(cur,1.2);cur=null;}beginTrack(tr);return true;},
  tension:function(v){forceTens=v;},
  _look:function(s){LOOK=s;},_tick:function(){sched();},_defs:TRACKS
};

/* ---------- settings UI ---------- */
var I=I18N;
I.en.sound='Sound';I.tr.sound='Ses';I.en.volMaster='Master';I.tr.volMaster='Genel';I.en.volMusic='Music';I.tr.volMusic='Müzik';I.en.volSfx='Effects';I.tr.volSfx='Efekt';
I.en.muteTip='Mute / unmute (N)';I.tr.muteTip='Sesi aç / kapat (N)';
var muteBtn=document.createElement('button');
muteBtn.id='muteBtn';muteBtn.type='button';muteBtn.setAttribute('data-i18n-aria','muteTip');muteBtn.setAttribute('data-i18n-title','muteTip');
document.body.appendChild(muteBtn);
function drawMute(){
  muteBtn.innerHTML=S.mute
    ?'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4zM22 9l-6 6M16 9l6 6"/></svg>'
    :'<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M11 5L6 9H3v6h3l5 4zM15.5 8.5a5 5 0 0 1 0 7M18.5 5.5a9 9 0 0 1 0 13"/></svg>';
  muteBtn.setAttribute('aria-pressed',S.mute);
  var row=document.getElementById('sndMute');if(row)row.setAttribute('aria-pressed',S.mute);
}
function setMute(on){S.mute=on;save();applyVol();drawMute();if(!on)play('click');}
muteBtn.onclick=function(){init();resume();setMute(!S.mute);};
window.addEventListener('keydown',function(e){
  if(e.key!=='n'&&e.key!=='N')return;if(e.ctrlKey||e.metaKey||e.altKey)return;
  var tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;
  init();resume();setMute(!S.mute);
});
(function(){
  var box=document.getElementById('setBox');if(!box)return;
  var wrap=document.createElement('div');wrap.id='sndBox';
  var h='<div class="setRow sndHead"><span data-i18n="sound">Sound</span><button id="sndMute" type="button" data-i18n-aria="muteTip" aria-label="Mute"></button></div>';
  [['master','volMaster'],['music','volMusic'],['sfx','volSfx']].forEach(function(r){
    h+='<label class="setRow sndRow"><span data-i18n="'+r[1]+'">'+r[0]+'</span><input type="range" min="0" max="100" step="1" data-snd="'+r[0]+'" value="'+Math.round(S[r[0]]*100)+'" aria-label="'+r[0]+'"></label>';
  });
  wrap.innerHTML=h;box.appendChild(wrap);
  var inputs=wrap.querySelectorAll('input[data-snd]');
  for(var i=0;i<inputs.length;i++)(function(inp){
    function paint(){inp.style.setProperty('--p',inp.value+'%');}paint();
    inp.addEventListener('input',function(){S[inp.getAttribute('data-snd')]=inp.value/100;paint();if(S.mute){S.mute=false;drawMute();}applyVol();});
    inp.addEventListener('change',function(){save();if(inp.getAttribute('data-snd')!=='music')play('select');});
  })(inputs[i]);
  document.getElementById('sndMute').onclick=function(){init();resume();setMute(!S.mute);};
})();
drawMute();

/* ---------- music player (prev / pause / next) ---------- */
I.en.mPrev='Previous track';I.tr.mPrev='Önceki parça';I.en.mNext='Next track';I.tr.mNext='Sonraki parça';
I.en.mPause='Pause music';I.tr.mPause='Müziği duraklat';I.en.mPlay='Play music';I.tr.mPlay='Müziği başlat';
var mp=document.createElement('div');mp.id='musicPlayer';mp.setAttribute('role','group');
var IC={
  prev:'<path d="M6 5v14M19 5L9 12l10 7z" fill="currentColor"/>',
  next:'<path d="M18 5v14M5 5l10 7-10 7z" fill="currentColor"/>',
  pause:'<path d="M8 5v14M16 5v14"/>',
  play:'<path d="M7 4l13 8-13 8z" fill="currentColor"/>'
};
function ib(id,k,lbl){return '<button type="button" id="'+id+'" data-i18n-aria="'+lbl+'" data-i18n-title="'+lbl+'" aria-label="'+lbl+'"><svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg></button>';}
mp.innerHTML=ib('mPrevB','prev','mPrev')+ib('mPlayB','pause','mPause')+ib('mNextB','next','mNext')+'<span id="mTitle" aria-live="off"></span>';
document.body.appendChild(mp);
var mPlayB=mp.querySelector('#mPlayB'),mTitle=mp.querySelector('#mTitle');
function drawMp(){
  var p=MUSIC.paused(),k=p?'play':'pause',l=p?'mPlay':'mPause',L=(I[document.documentElement.lang]||I.en)[l]||I.en[l];
  mPlayB.innerHTML='<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">'+IC[k]+'</svg>';
  mPlayB.setAttribute('data-i18n-aria',l);mPlayB.setAttribute('data-i18n-title',l);mPlayB.setAttribute('aria-label',L);mPlayB.title=L;
  mPlayB.setAttribute('aria-pressed',p);
  var n=MUSIC.now();mTitle.textContent=p?(saved?saved.tr.name:''):(n||'');mTitle.title=mTitle.textContent;mp.title=mTitle.textContent;
}
function mact(fn){return function(){init();resume();fn();save();drawMp();};}
mp.querySelector('#mPrevB').onclick=mact(function(){MUSIC.prev();});
mp.querySelector('#mNextB').onclick=mact(function(){MUSIC.next();});
mPlayB.onclick=mact(function(){MUSIC.toggle();});
window.addEventListener('keydown',function(e){
  if(e.ctrlKey||e.metaKey||e.altKey)return;var tg=e.target&&e.target.tagName;if(tg==='INPUT'||tg==='TEXTAREA')return;
  if(e.key==='.'||e.key===','||e.key==='m'||e.key==='M'){init();resume();
    if(e.key==='.')MUSIC.next();else if(e.key===',')MUSIC.prev();else MUSIC.toggle();save();drawMp();}
});
setInterval(drawMp,600);drawMp();

/* ---------- game hooks (wrap existing globals) ---------- */
function mine(m){try{return m&&(friendly().indexOf(m.own)>=0||m.shown);}catch(e){return false;}}
function wrapFn(name,fn){try{var o=eval(name);if(typeof o!=='function')return;var w=fn(o);eval(name+'=w');}catch(e){}}
function after(name,cb){wrapFn(name,function(o){return function(){var a=arguments,r=o.apply(this,a);try{cb(r,a);}catch(e){}return r;};});}

/* player actions: success sound, failure buzz */
[['buildAt','build'],['upgradeAt','upgrade'],['queueUnit','queue'],['rsStart','rsStart']].forEach(function(p){
  after(p[0],function(r){play(r?p[1]:'deny');});
});
after('cancelUnit',function(r){if(r)play('cancel');});
after('rsCancel',function(r){if(r)play('cancel');});
after('signTrade',function(r){if(r)play('trade');});
after('cancelTrade',function(r){if(r)play('cancel');});
after('setWar',function(r,a){if(r)play(a[1]?'war':'peace');});
after('setSpeed',function(r,a){play('speed',a[0]);});
after('togglePause',function(){play(tPaused?'pause':'resume');});
after('timeStart',function(){play('start');});
after('gameOver',function(){play('defeat');});
after('wonShow',function(){play('victory');});
after('choose',function(r,a){if(a[0]>=0)play('select');});
after('selectUnit',function(r,a){if(a[0]&&selU===a[0])play('unit');});
after('spawnAtRegion',function(){play('ready');});
/* move orders: troopMoveClick leaves move mode (mvId=0) when the order is accepted */
wrapFn('troopMoveClick',function(o){return function(){var was=mvId,r=o.apply(this,arguments);try{if(was)play(mvId?'deny':'move');}catch(e){}return r;};});
/* province changes hands */
wrapFn('transferProvince',function(o){return function(r,to){var from=OWNER[r],ok=o.apply(this,arguments);
  try{if(ok){if(to===me)play('capture');else if(from===me)play('lost');}}catch(e){}return ok;};});
/* units destroyed */
wrapFn('damageTroop',function(o){return function(id){var m=troopOf(id),r=o.apply(this,arguments);
  try{if(r&&m&&m.hp<=.0001&&mine(m))play('destroyed',undefined,{lon:m.lon,lat:m.lat});}catch(e){}return r;};});
/* combat rounds: gunfire / explosions only for fights involving the player's side or units currently visible */
wrapFn('cbRound',function(o){return function(){var r=o.apply(this,arguments);
  try{var n=0,big=0,bg=-1,best=null;UNITS_ON.forEach(function(a){if(!a._cb||!a._cb.length)return;
    if(mine(a)||a._cb.some(function(e){return mine(e.x);})){n++;var q=spatial(a).g;if(q>bg){bg=q;best=a;}if(a._cb.length>1||(a.cp||1)>3||sOf(a).fm==='a')big++;}});
    if(n){var v=Math.min(1,n/5),P=best?{lon:best.lon,lat:best.lat}:null;play(big?'hit':'gun',v,P);if(big&&Math.random()<.5)play('gun',v,P);}}catch(e){}return r;};});
wrapFn('airStrike',function(o){return function(m){var r=o.apply(this,arguments);try{if(mine(m))play('strike',undefined,{lon:m.lon,lat:m.lat});}catch(e){}return r;};});
/* construction / research finished (advanceProduction runs every frame) */
(function(){
  var lvSum=-1,rsN=-1;
  function bsum(){var s=0;if(me<0||!OWNED[me])return 0;OWNED[me].forEach(function(r){PROV[r].buildings.forEach(function(b){s+=b.l;});});return s;}
  wrapFn('advanceProduction',function(o){return function(dh){
    var r=o.apply(this,arguments);
    try{var s=bsum(),n=Object.keys(RS.done).length;
      if(lvSum>=0&&s>lvSum)play('built');if(rsN>=0&&n>rsN)play('rsDone');lvSum=s;rsN=n;}catch(e){}
    return r;};});
  wrapFn('resetWorld',function(o){return function(){lvSum=-1;rsN=-1;return o.apply(this,arguments);};});
})();
/* generic UI click tick */
document.addEventListener('click',function(e){
  var el=e.target&&e.target.closest&&e.target.closest('button,li,[data-rs],[data-tab]');
  if(el&&el.id!=='muteBtn'&&el.id!=='sndMute')play('click');
},true);

window.SFX={init:init,play:play,music:MUSIC,state:function(){return{ready:ready,ctx:ctx&&ctx.state,tension:tens,vol:S,track:MUSIC.now()};},fx:Object.keys(FX),raw:FX};
applyLang();
})();
