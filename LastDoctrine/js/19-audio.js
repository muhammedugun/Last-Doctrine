/* ---------- AUDIO (19-audio.js) ----------
   Fully procedural (Web Audio): no asset files. Sound effects + composed, shuffled orchestral war music.
   - Music: 9 hand-composed pieces (themes / chord progressions / orchestration live in the TRACKS table below).
     MENU set (3 pieces) plays on the country-select screen, GAME set (6 pieces) plays during a campaign. Each set is
     shuffled (no immediate repeat), with a short silence between pieces; switching screens crossfades to the other set.
     In-game the arrangement reacts to the war state: peace = pads + melody + light timpani, war = ostinato strings +
     snare + brass, active fighting = everything at full weight. Music muffles when paused.
   - SFX are hooked non-invasively by wrapping existing global functions (this file loads last).
   - Settings: master / music / effects volume + mute (settings dialog, top-bar speaker button, key N). Saved in localStorage 'ld_audio'.
   - Browsers block audio until the first user gesture: the context is created on the first pointer/key press.
   Console: SFX.play('capture'), SFX.state(), SFX.music.tracks, SFX.music.next(), SFX.music.play('ironDawn'). */
(function(){
var AC=window.AudioContext||window.webkitAudioContext;
var S={master:.8,music:.55,sfx:.9,mute:false};
try{var sv=JSON.parse(localStorage.getItem('ld_audio')||'null');if(sv)for(var k in S)if(typeof sv[k]===typeof S[k])S[k]=sv[k];}catch(e){}
function save(){try{localStorage.setItem('ld_audio',JSON.stringify(S));}catch(e){}}

var MTRIM=.38;   /* music headroom trim: keeps combat SFX audible over the score */
var ctx=null,master,comp,musicBus,musicFlt,sfxBus,revIn,nbuf,mRevIn,vibG,vibG2,ready=false;

/* ---------- engine ---------- */
function hz(m){return 440*Math.pow(2,(m-69)/12);}
function applyVol(){
  if(!ready)return;var t=ctx.currentTime;
  master.gain.setTargetAtTime(S.mute?0:S.master,t,.05);
  musicBus.gain.setTargetAtTime(S.music*MTRIM,t,.08);
  sfxBus.gain.setTargetAtTime(S.sfx,t,.05);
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
  osc.type=o.type||'sine';osc.frequency.setValueAtTime(o.f,t);
  if(o.f2)osc.frequency.exponentialRampToValueAtTime(o.f2,t+a+o.d);
  if(o.det)osc.detune.value=o.det;
  env(g,t,a,o.d,o.v==null?.3:o.v);
  if(o.lp){var fl=ctx.createBiquadFilter();fl.type='lowpass';fl.frequency.value=o.lp;osc.connect(fl);fl.connect(g);}else osc.connect(g);
  g.connect(o.bus||sfxBus);if(o.rev){var r=ctx.createGain();r.gain.value=o.rev;g.connect(r);r.connect(o.revBus||revIn);}
  osc.start(t);osc.stop(t+a+o.d+.06);
}
function noise(o){
  var t=o.t||ctx.currentTime,a=o.a||.003,src=ctx.createBufferSource(),fl=ctx.createBiquadFilter(),g=ctx.createGain();
  src.buffer=nbuf;src.loop=true;fl.type=o.type||'lowpass';fl.frequency.setValueAtTime(o.f,t);fl.Q.value=o.q||.8;
  if(o.f2)fl.frequency.exponentialRampToValueAtTime(o.f2,t+a+o.d);
  env(g,t,a,o.d,o.v==null?.3:o.v);src.connect(fl);fl.connect(g);g.connect(o.bus||sfxBus);
  if(o.rev){var r=ctx.createGain();r.gain.value=o.rev;g.connect(r);r.connect(o.revBus||revIn);}
  src.start(t,Math.random()*1.5);src.stop(t+a+o.d+.06);
}
function brass(m,t,d,v){tone({f:hz(m),type:'sawtooth',t:t,a:.05,d:d,v:v,lp:2000,rev:.5});tone({f:hz(m),type:'sawtooth',det:9,t:t,a:.06,d:d,v:v*.7,lp:1500,rev:.5});}
function bell(m,t,d,v){tone({f:hz(m),t:t,a:.003,d:d,v:v,rev:.7});tone({f:hz(m)*2.76,t:t,a:.003,d:d*.5,v:v*.25,rev:.7});}
function boom(t,v){tone({f:95,f2:34,t:t,d:.6,v:v,type:'sine'});noise({t:t,d:.25,f:420,f2:80,v:v*.7});}
function explode(sz,t){
  t=t||ctx.currentTime;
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
function play(name,v){
  if(!ready||S.mute||!FX[name]||document.hidden)return;
  if(COMBAT_SND[name]&&camera.position.z>COMBAT_SND_ZOOM)return;   /* combat sounds only when zoomed in */
  var now=performance.now(),mn=MIN[name]||0;if(now-(lastT[name]||-1e9)<mn)return;lastT[name]=now;
  try{FX[name](v);}catch(e){}
}

/* ---------- music ---------- */
var LOOK=.6,nextT=0,gapEnd=0,cur=null,tens=0,forceTens=null,lastId={menu:'',game:''},BAG={menu:[],game:[]};
function tension(){
  try{
    if(phase!=='play'||me<0)return 0;
    var fr=friendly(),fight=false,war=false;
    for(var k in WAR)if(WAR[k]){war=true;break;}
    if(war)for(var i=0;i<UNITS_ON.length&&!fight;i++){var m=UNITS_ON[i];if((m._fight||m._hit)&&fr.indexOf(m.own)>=0)fight=true;}
    return fight?1:war?.4:0;
  }catch(e){return 0;}
}

/* --- note helpers --- */
var PC={C:0,D:2,E:4,F:5,G:7,A:9,B:11};
function nn(s){var m=/^([A-G])([#b]?)(-?\d)$/.exec(s);return 12*(+m[3]+1)+PC[m[1]]+(m[2]==='#'?1:m[2]==='b'?-1:0);}
function bassMidi(r){return 31+(((r-31)%12)+12)%12;}                 /* root pitch class -> G1..F#2 */
var CT={m:[0,3,7],M:[0,4,7]};
function voicing(r,ty){var o=CT[ty].map(function(iv){return 60+((r+iv)%12);});o.sort(function(a,b){return a-b;});o.push(o[0]-12);return o;}

/* --- instrument voices (sustained): one filtered oscillator stack per note --- */
/* o: f,t, a(ttack) d(hold) r(elease) v, osc:[[type,detCents,freqMult,gain]], lp0->lp (filter sweep over fa), form:[f1,f2] (vowel), vib:1|2, rev */
function nt(T,o){
  var t=o.t,a=o.a||.01,d=o.d>0?o.d:.02,r=o.r||.2,end=t+a+d+r;
  var g=ctx.createGain(),gp=g.gain;gp.setValueAtTime(.0001,t);gp.linearRampToValueAtTime(o.v,t+a);gp.setValueAtTime(o.v,t+a+d);gp.exponentialRampToValueAtTime(.0001,end);
  var inp=ctx.createGain();
  (o.osc||[['sawtooth',0]]).forEach(function(s){
    var os=ctx.createOscillator();os.type=s[0];os.frequency.value=o.f*(s[2]||1);os.detune.value=s[1]||0;
    if(o.vib)(o.vib===2?vibG2:vibG).connect(os.detune);
    if(s[3]&&s[3]!==1){var og=ctx.createGain();og.gain.value=s[3];os.connect(og);og.connect(inp);}else os.connect(inp);
    os.start(t);os.stop(end+.05);
  });
  if(o.form){for(var i=0;i<2;i++){var b=ctx.createBiquadFilter();b.type='bandpass';b.frequency.value=o.form[i];b.Q.value=o.fq||4.5;inp.connect(b);b.connect(g);}}
  else if(o.lp){var fl=ctx.createBiquadFilter();fl.type='lowpass';fl.Q.value=o.q||.5;fl.frequency.setValueAtTime(o.lp0||o.lp,t);
    if(o.lp0)fl.frequency.linearRampToValueAtTime(o.lp,t+(o.fa||.15));inp.connect(fl);fl.connect(g);}
  else inp.connect(g);
  g.connect(T.bus);
  if(o.rev){var rs=ctx.createGain();rs.gain.value=o.rev;g.connect(rs);rs.connect(T.rev);}
}
var SAW='sawtooth';
var LV={   /* lead voices: (track bus, midi, start, duration, relative volume) */
  horn:function(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.09,d:d-.09,r:.35,v:v*.085,osc:[[SAW,-5],[SAW,6],['square',0,.5,.5]],lp0:450,lp:1700,fa:.22,vib:1,rev:.55});},
  brass:function(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.045,d:d-.045,r:.22,v:v*.085,osc:[[SAW,-8],[SAW,9],[SAW,0,2,.35]],lp0:700,lp:3400,fa:.12,q:1.1,rev:.45});},
  strings:function(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.14,d:d-.1,r:.45,v:v*.05,osc:[[SAW,-11],[SAW,0],[SAW,11]],lp:2600,vib:1,rev:.65});},
  cello:function(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.16,d:d-.1,r:.4,v:v*.11,osc:[[SAW,-4],[SAW,5],['triangle',0,.5,.8]],lp0:600,lp:1500,fa:.35,vib:2,rev:.55});},
  choir:function(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.38,d:Math.max(.05,d-.3),r:.8,v:v*.38,osc:[[SAW,-13],[SAW,0],[SAW,12]],form:(m%2?[470,820]:[760,1180]),fq:5,vib:1,rev:.9});},
  pluck:function(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.004,d:.01,r:Math.max(1.4,d+.9),v:v*.12,osc:[['triangle',0],['sine',3,2,.4],['sine',0,.5,.3]],rev:.95});}
};
function strPad(T,m,t,d,v,a){nt(T,{f:hz(m),t:t,a:a,d:d,r:1.3,v:v*.032,osc:[[SAW,-9],[SAW,8],['triangle',0]],lp:1250,vib:1,rev:.6});}
function choirPad(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:1.1,d:d,r:1.5,v:v*.3,osc:[[SAW,-12],[SAW,0],[SAW,12]],form:(m%2?[470,820]:[760,1180]),fq:5,vib:1,rev:.95});}
function bassN(T,m,t,d,v){nt(T,{f:hz(m),t:t,a:.06,d:d,r:.6,v:v*.17,osc:[['sine',0],[SAW,0,1,.35]],lp:300,rev:.15});}
function ostN(T,m,t,v,len){nt(T,{f:hz(m),t:t,a:.008,d:len,r:.09,v:v*.075,osc:[[SAW,-6],[SAW,6]],lp0:350,lp:1100,fa:.05,rev:.2});}

/* --- percussion (T carries the track bus / music reverb) --- */
function P(T,o){o.bus=T.bus;o.revBus=T.rev;return o;}
var DR={
  taiko:function(T,t,v){tone(P(T,{f:105,f2:38,t:t,d:.6,v:v*.55,rev:.35}));tone(P(T,{f:190,f2:80,t:t,d:.16,v:v*.18,type:'triangle'}));noise(P(T,{t:t,d:.1,f:600,f2:120,v:v*.2}));},
  timp:function(T,t,v,f){tone(P(T,{f:f*1.3,f2:f,t:t,a:.004,d:1.1,v:v*.5,rev:.5}));noise(P(T,{t:t,d:.07,f:320,f2:90,v:v*.2,rev:.3}));},
  snare:function(T,t,v){noise(P(T,{t:t,d:.12,f:2100,type:'bandpass',q:.8,v:v*.2,rev:.15}));noise(P(T,{t:t,d:.05,f:6500,type:'highpass',v:v*.07}));tone(P(T,{f:210,f2:150,t:t,d:.07,v:v*.1,type:'triangle'}));},
  tick:function(T,t,v){noise(P(T,{t:t,d:.022,f:7000,type:'highpass',v:v*.06}));tone(P(T,{f:2400,t:t,d:.018,v:v*.025}));},
  swell:function(T,t,dur,v){noise(P(T,{t:t,a:dur,d:.7,f:3500,type:'highpass',q:.6,v:v*.07,rev:.5}));},
  crash:function(T,t,v){noise(P(T,{t:t,a:.006,d:2.4,f:3000,type:'highpass',q:.5,v:v*.11,rev:.5}));},
  boom:function(T,t,v){tone(P(T,{f:54,f2:30,t:t,a:.02,d:2.8,v:v*.38,rev:.6}));}
};
/* drum patterns: one char per 16th step, digit = velocity 1-9, '.' = rest. e2: kick only on even bars. */
var PAT={
  march:{k:'9.......7.......',s:'.1.1.4.1.1.1.4.2',t:'',kv:'taiko'},
  drive:{k:'9.5.9.5.9.5.9.5.',s:'....5.......5...',t:'.3.3.3.3.3.3.3.3',kv:'taiko'},
  heart:{k:'8.......4.......',s:'',t:'',kv:'timp'},
  waltz:{k:'9...........',s:'....3...3...',t:'',kv:'timp'},
  sparse:{k:'7...............',s:'',t:'....2.......2...',kv:'timp',e2:1},
  epic:{k:'9.......9.5.....',s:'....4.......4...',t:'',kv:'taiko'},
  swell:{k:'8...............',s:'',t:'',kv:'timp',e2:1},
  radar:{k:'',s:'',t:'..2...2...2...2.',kv:'timp'},
  dirge:{k:'6...............',s:'',t:'',kv:'timp',e2:1}
};
var OST={pulse:'r.r.r.r.r.r.r.f.',gallop:'r.rrr.rrr.rrr.rr',waltz:'r...f...f...',drone:'r...............'};

/* --- the compositions ---
   prog: 8 chords (one bar each) [root midi, 'm'|'M']; tA/tB: 8-bar themes, bars split by '|', tokens 'step:note:lengthIn16ths'.
   form: i=intro A=theme A B=theme B(full band) C=break(theme A, strings/choir) o=outro; every section is 8 bars.
   a/b/c: lead voices [name, octave shift, volume]; 'ost' arrives with war (intensity), 'bs' is the brass-layer shift. */
var TRACKS=[
 /* ===== MENU ===== */
 {id:'lastDoctrine',name:'The Last Doctrine',set:'menu',bpm:66,spb:16,form:'iABACBo',I:.6,drums:'swell',ost:'drone',choirB:1,
  prog:[[35,'m'],[31,'M'],[38,'M'],[33,'M'],[35,'m'],[31,'M'],[40,'m'],[42,'M']],
  tA:'0:F#4:12 12:D4:4|0:B4:8 8:D5:8|0:A4:12 12:F#4:4|0:E4:8 8:A4:8|0:F#4:8 8:B4:8|0:G4:8 8:D5:8|0:G4:8 8:B4:8|0:C#5:12 12:A#4:4',
  tB:'0:B4:16|0:D5:8 8:B4:8|0:F#5:8 8:D5:8|0:E5:8 8:C#5:8|0:D5:8 8:F#5:8|0:G5:8 8:D5:8|0:B4:8 8:E5:8|0:F#5:8 8:A#4:8',
  a:[['horn',0,1]],b:[['choir',0,1],['horn',-12,.7]],c:[['strings',12,.9]]},
 {id:'warRoom',name:'War Room',set:'menu',bpm:76,spb:16,form:'iABACo',I:.5,drums:'radar',ost:'drone',
  prog:[[38,'m'],[39,'M'],[38,'m'],[34,'M'],[38,'m'],[39,'M'],[31,'m'],[33,'M']],
  tA:'0:A4:2 6:D5:2 10:F5:2 14:D5:2|0:G5:2 6:Bb4:2 10:Eb5:2 14:G5:2|0:A4:2 6:D5:2 10:F5:2 14:A5:2|0:F5:2 6:D5:2 10:Bb4:2 14:D5:2|0:A4:2 6:D5:2 10:F5:2 14:D5:2|0:G5:2 6:Bb5:2 10:Eb5:2 14:G5:2|0:G4:2 6:Bb4:2 10:D5:2 14:G5:2|0:E5:2 6:C#5:2 10:A4:2 14:E5:2',
  tB:'0:D5:12 12:C5:4|0:Bb4:16|0:A4:8 8:D5:8|0:D5:16|0:F5:12 12:E5:4|0:G5:16|0:D5:8 8:Bb4:8|0:C#5:16',
  a:[['pluck',0,1]],b:[['strings',0,1],['pluck',12,.6]],c:[['cello',0,1]]},
 {id:'fallenColours',name:'Fallen Colours',set:'menu',bpm:60,spb:16,form:'iABCo',I:.5,drums:'dirge',ost:'drone',choirB:1,
  prog:[[41,'m'],[37,'M'],[32,'M'],[39,'M'],[41,'m'],[37,'M'],[34,'m'],[36,'M']],
  tA:'0:C4:12 12:Db4:4|0:Db4:8 8:F4:8|0:C4:8 8:Eb4:8|0:Bb3:12 12:G3:4|0:C4:8 8:F4:8|0:Db4:8 8:Ab4:8|0:F4:8 8:Db4:8|0:E4:8 8:G4:8',
  tB:'0:F4:8 8:Ab4:8|0:Ab4:12 12:F4:4|0:Eb5:12 12:C5:4|0:Bb4:8 8:G4:8|0:C5:8 8:F5:8|0:F5:12 12:Ab4:4|0:Db5:8 8:F5:8|0:G5:8 8:E5:8',
  a:[['cello',0,1]],b:[['choir',0,1]],c:[['strings',12,.9]]},
 /* ===== IN-GAME ===== */
 {id:'ironDawn',name:'Iron Dawn',set:'game',bpm:92,spb:16,form:'iABCABo',drums:'march',ost:'pulse',fill:1,
  prog:[[38,'m'],[38,'m'],[34,'M'],[34,'M'],[41,'M'],[36,'M'],[43,'m'],[33,'M']],
  tA:'0:D4:6 6:F4:2 8:A4:6 14:G4:2|0:A4:8 8:F4:4 12:D4:4|0:Bb4:6 6:A4:2 8:F4:6 14:D4:2|0:F4:8 8:G4:4 12:A4:4|0:C5:6 6:A4:2 8:F4:6 14:A4:2|0:G4:8 8:E4:4 12:G4:4|0:Bb4:6 6:A4:2 8:G4:4 12:D4:4|0:C#5:8 8:E5:4 12:A4:4',
  tB:'0:D5:8 8:A4:4 12:D5:4|0:F5:8 8:E5:4 12:D5:4|0:D5:6 6:F5:2 8:E5:4 12:D5:4|0:D5:8 8:C5:4 12:Bb4:4|0:A4:6 6:C5:2 8:F5:8|0:E5:6 6:D5:2 8:C5:8|0:Bb4:4 4:D5:4 8:G5:8|0:F5:4 4:E5:4 8:C#5:4 12:E5:4',
  a:[['horn',0,1]],b:[['brass',0,1],['horn',-12,.6]],c:[['strings',12,.9]]},
 {id:'steelAdvance',name:'Steel Advance',set:'game',bpm:118,spb:16,form:'iABCAB',drums:'drive',ost:'gallop',fill:1,
  prog:[[40,'m'],[40,'m'],[36,'M'],[38,'M'],[40,'m'],[40,'m'],[36,'M'],[35,'M']],
  tA:'0:B4:4 4:B4:2 6:E5:2 8:G5:8|0:F#5:4 4:E5:4 8:B4:8|0:G4:4 4:C5:2 6:E5:2 8:G5:8|0:F#5:4 4:D5:4 8:A4:8|0:B4:4 4:B4:2 6:E5:2 8:G5:8|0:A5:4 4:G5:4 8:E5:8|0:E5:4 4:G5:2 6:C6:2 8:B5:8|0:D#5:4 4:F#5:4 8:B5:8',
  tB:'0:E5:2 2:E5:2 4:G5:4 8:B5:4 12:A5:4|0:G5:2 2:F#5:2 4:E5:4 8:F#5:8|0:E5:2 2:E5:2 4:G5:4 8:C6:4 12:B5:4|0:A5:2 2:F#5:2 4:D5:4 8:F#5:4 12:A5:4|0:G5:4 4:B5:4 8:E6:8|0:D6:4 4:B5:4 8:G5:8|0:C6:4 4:B5:4 8:G5:4 12:E5:4|0:D#5:4 4:F#5:4 8:B5:8',
  a:[['strings',0,1],['horn',-12,.5]],b:[['brass',-12,1],['strings',0,.8]],c:[['choir',0,1]]},
 {id:'ashesFront',name:'Ashes of the Front',set:'game',bpm:64,spb:16,form:'iABCo',drums:'heart',ost:'drone',choirB:1,
  prog:[[33,'m'],[41,'M'],[36,'M'],[31,'M'],[33,'m'],[41,'M'],[38,'m'],[40,'M']],
  tA:'0:E4:12 12:D4:4|0:C4:8 8:A3:8|0:E4:8 8:G4:8|0:D4:12 12:B3:4|0:C4:8 8:E4:6 14:D4:2|0:A3:8 8:C4:8|0:D4:8 8:F4:8|0:E4:8 8:G#4:8',
  tB:'0:A4:12 12:G4:4|0:A4:8 8:C5:8|0:G4:8 8:E4:4 12:G4:4|0:B4:12 12:A4:4|0:C5:8 8:E5:8|0:C5:12 12:A4:4|0:D5:8 8:F5:8|0:E5:8 8:B4:8',
  a:[['cello',0,1]],b:[['choir',0,1],['horn',-12,.6]],c:[['strings',12,.9]]},
 {id:'siegeHymn',name:'Siege Hymn',set:'game',bpm:72,spb:12,form:'iABCAo',drums:'waltz',ost:'waltz',
  prog:[[36,'m'],[36,'m'],[32,'M'],[32,'M'],[41,'m'],[31,'M'],[36,'m'],[31,'M']],
  tA:'0:C4:8 8:Eb4:4|0:G4:8 8:F4:4|0:Eb4:8 8:Ab4:4|0:G4:4 4:Eb4:4 8:C4:4|0:F4:8 8:Ab4:4|0:G4:8 8:B4:4|0:C5:8 8:G4:4|0:D5:6 6:B4:6',
  tB:'0:G4:12|0:C5:8 8:Bb4:4|0:C5:8 8:Eb5:4|0:Eb5:12|0:C5:8 8:Ab4:4|0:D5:8 8:B4:4|0:Eb5:6 6:D5:2 8:C5:4|0:D5:12',
  a:[['horn',0,1]],b:[['choir',0,1],['brass',-12,.7]],c:[['strings',12,.9]]},
 {id:'nightWatch',name:'Night Watch',set:'game',bpm:56,spb:16,form:'iABCo',drums:'sparse',ost:'drone',
  prog:[[42,'m'],[31,'M'],[42,'m'],[40,'M'],[42,'m'],[31,'M'],[33,'M'],[37,'M']],
  tA:'0:C#5:2 8:F#5:6|0:G5:2 8:D5:6|0:C#5:2 8:A4:6|0:B4:2 8:E5:6|0:F#5:2 8:C#5:6|0:D5:2 8:G5:6|0:E5:2 8:A5:6|0:G#5:2 8:E5:6',
  tB:'0:C#5:16|0:D5:16|0:C#5:8 8:A4:8|0:B4:16|0:A5:16|0:G5:8 8:D5:8|0:E5:8 8:C#6:8|0:G#5:16',
  a:[['pluck',0,1]],b:[['strings',0,1],['pluck',12,.5]],c:[['cello',0,1]]},
 {id:'bannerFallen',name:'Banner of the Fallen',set:'game',bpm:100,spb:16,form:'iABCABo',drums:'epic',ost:'pulse',fill:1,choirB:1,
  prog:[[31,'m'],[39,'M'],[34,'M'],[41,'M'],[31,'m'],[39,'M'],[36,'m'],[38,'M']],
  tA:'0:G4:4 4:D5:4 8:G5:8|0:G5:4 4:F5:2 6:Eb5:2 8:Bb4:8|0:Bb4:4 4:D5:4 8:F5:8|0:F5:4 4:E5:2 6:D5:2 8:C5:8|0:G4:4 4:D5:4 8:G5:8|0:Bb5:4 4:G5:4 8:Eb5:8|0:C5:4 4:Eb5:4 8:G5:4 12:C6:4|0:A5:4 4:F#5:4 8:D5:8',
  tB:'0:D5:8 8:G5:8|0:G5:8 8:Bb5:8|0:F5:8 8:D5:8|0:A5:8 8:F5:4 12:C5:4|0:D5:8 8:G5:8|0:Eb5:6 6:G5:2 8:Bb5:8|0:C6:8 8:Eb6:8|0:D6:4 4:C6:4 8:A5:8',
  a:[['brass',0,1]],b:[['choir',0,1],['brass',-12,.9]],c:[['strings',12,.9]]}
];
/* compile: step length, themes -> lookup by step-in-section */
TRACKS.forEach(function(tr){
  tr.sd=60/tr.bpm/4;tr.total=tr.form.length*8*tr.spb;
  function parse(str){var map={};str.split('|').forEach(function(bar,bi){bar.split(' ').forEach(function(tk){var p=tk.split(':');(map[bi*tr.spb+(+p[0])]=map[bi*tr.spb+(+p[0])]||[]).push([nn(p[1]),+p[2]]);});});return map;}
  tr.MA=parse(tr.tA);tr.MB=parse(tr.tB);tr.pat=PAT[tr.drums];tr.ostp=OST[tr.ost];
});

function trackNow(c,t){
  var tr=c.tr,n=c.n,spb=tr.spb,sd=tr.sd,bar=Math.floor(n/spb),pos=n%spb,sec=tr.form.charAt(Math.floor(bar/8)),bi=bar%8,ch=tr.prog[bi],T=c.T,I=c.I,bl=spb*sd,sIn=bi*spb+pos;
  var root=ch[0],bm=bassMidi(root),war=I>=.5,last=(Math.floor(bar/8)===tr.form.length-1);
  /* harmony: strings pad + bass on each bar */
  if(pos===0){
    var pv=sec==='i'||sec==='o'?.8:1;
    voicing(root,ch[1]).forEach(function(m){strPad(T,m,t,bl*.8,pv,Math.min(1.7,bl*.4));});
    bassN(T,bm,t,bl*.75,sec==='i'?.7:1);
    if(sec==='C'||(tr.choirB&&sec==='B')||(tr.id==='lastDoctrine'&&sec==='A'&&bi>=4))voicing(root,ch[1]).slice(0,3).forEach(function(m){choirPad(T,m,t,bl*.8,sec==='C'?.9:.7);});
    if(sec==='i'&&bi%4===0)DR.boom(T,t,.8);
    if((sec==='A'||sec==='B')&&bi===0)DR.crash(T,t,sec==='B'?1:.6);
    if(sec==='o'&&bi===0)DR.boom(T,t,.8);
  }
  /* percussion */
  var pt=tr.pat,vs=.45+.55*I;
  if(pt&&sec!=='o'&&sec!=='i'){
    var ch1=function(str){var c=str.charAt(pos%str.length);return c==='.'||!c?0:(+c)/9;};
    var e2ok=!pt.e2||bi%2===0,kv=pt.k?ch1(pt.k):0;
    if(kv&&e2ok&&pos<pt.k.length){if(pt.kv==='timp')DR.timp(T,t,kv*vs,hz(bm+12));else DR.taiko(T,t,kv*vs);}
    if(sec!=='C'){
      var sv=pt.s?ch1(pt.s):0;if(sv&&(war||sec==='B'))DR.snare(T,t,sv*vs);
      var tv=pt.t?ch1(pt.t):0;if(tv)DR.tick(T,t,tv*vs);
    }
  }
  if(sec==='i'&&pt&&pt.t&&bi>=4){var tv2=pt.t.charAt(pos%pt.t.length);if(tv2!=='.')DR.tick(T,t,(+tv2)/9*.6);}   /* intro: ticks only, builds the tension */
  /* build-up fill before sections change */
  if(tr.fill&&bi===7&&(sec==='A'||sec==='B')){
    if(pos===0)DR.swell(T,t,bl*.95,vs);
    if(pos>=spb-4){var fv=(.35+(pos-(spb-4))*.2)*vs;DR.snare(T,t,fv);if(pos===spb-1)DR.taiko(T,t,.8*vs);}
  }
  /* ostinato (strings) — joins when at war / fighting */
  if(tr.ostp&&(sec==='A'||sec==='B')&&war&&tr.ost!=='drone'){
    var oc=tr.ostp.charAt(pos%tr.ostp.length);
    if(oc!=='.'){var om=bm+12+(oc==='f'?7:oc==='o'?12:0);ostN(T,om,t,(.5+.5*I)*(pos%4===0?1:.7),sd*1.2);}
  }
  /* melody */
  var mp=null,vv=null,sh=0;
  if(sec==='A'){mp=tr.MA;vv=tr.a;}else if(sec==='B'){mp=tr.MB;vv=tr.b;}else if(sec==='C'){mp=tr.MA;vv=tr.c;}
  if(mp&&mp[sIn]){
    var evs=mp[sIn];
    evs.forEach(function(ev){
      vv.forEach(function(L,i){
        if(i>0&&sec==='B'&&!war&&tr.set==='game')return;      /* layered doubling joins with the war state */
        LV[L[0]](T,ev[0]+L[1],t,Math.max(.12,ev[1]*sd*.96),L[2]*(.7+.3*I));
      });
    });
  }
}

function startTrack(want,t0){
  var b=BAG[want];
  if(!b.length){
    b=TRACKS.filter(function(x){return x.set===want;});
    for(var i=b.length-1;i>0;i--){var j=Math.floor(Math.random()*(i+1)),x=b[i];b[i]=b[j];b[j]=x;}
    if(b.length>1&&b[b.length-1].id===lastId[want]){var y=b[0];b[0]=b[b.length-1];b[b.length-1]=y;}   /* never repeat the previous piece */
    BAG[want]=b;
  }
  return beginTrack(b.pop(),t0);
}
function beginTrack(tr,t0){
  var bus=ctx.createGain(),rev=ctx.createGain();bus.gain.setValueAtTime(.0001,t0);bus.gain.linearRampToValueAtTime(1,t0+2.2);
  bus.connect(musicFlt);rev.connect(mRevIn);rev.gain.value=1;
  lastId[tr.set]=tr.id;
  cur={tr:tr,n:0,T:{bus:bus,rev:rev},I:.5};nextT=t0;return cur;
}
function fadeOut(c,secs){
  var t=ctx.currentTime,g=c.T.bus.gain;try{g.cancelScheduledValues(t);g.setValueAtTime(Math.max(.0001,g.value||1),t);g.linearRampToValueAtTime(.0001,t+secs);}catch(e){}
  setTimeout(function(){try{c.T.bus.disconnect();c.T.rev.disconnect();}catch(e){}},(secs+1)*1000);
}
function sched(){
  if(!ready||ctx.state!=='running')return;
  var t0=ctx.currentTime;
  tens+=((forceTens!=null?forceTens:tension())-tens)*.1;
  var muffled=false;try{muffled=phase==='play'&&(tPaused||!tOn);}catch(e){}
  musicFlt.frequency.setTargetAtTime(muffled?500:16000,t0,.25);
  var want='menu';try{if(phase==='play')want='game';}catch(e){}
  if(cur&&cur.tr.set!==want){fadeOut(cur,1.6);cur=null;gapEnd=t0+1.0;}            /* screen changed: crossfade to the other set */
  if(!cur){if(t0+LOOK<gapEnd)return;startTrack(want,Math.max(gapEnd,t0+.1));}
  if(nextT<t0-1)nextT=t0+.05;
  cur.I=cur.tr.I!=null?cur.tr.I:.35+.65*tens;
  while(cur&&nextT<t0+LOOK){
    var tr=cur.tr;
    trackNow(cur,nextT);cur.n++;nextT+=tr.sd;
    if(cur.n===tr.total-2*tr.spb){var g=cur.T.bus.gain;try{g.setValueAtTime(1,nextT);g.linearRampToValueAtTime(.0001,nextT+2*tr.spb*tr.sd);}catch(e){}}
    if(cur.n>=tr.total){var c0=cur;cur=null;gapEnd=nextT+(tr.set==='menu'?1.5+Math.random()*2:3+Math.random()*5);setTimeout(function(){try{c0.T.bus.disconnect();c0.T.rev.disconnect();}catch(e){}},9000);}
  }
}
var MUSIC={
  tracks:TRACKS.map(function(t){return t.id;}),
  now:function(){return cur?cur.tr.name:null;},
  next:function(){if(!ready)return;if(cur){fadeOut(cur,1.2);cur=null;}gapEnd=ctx.currentTime+.8;},
  play:function(id){if(!ready)return false;var tr=TRACKS.filter(function(t){return t.id===id;})[0];if(!tr)return false;
    if(cur){fadeOut(cur,1.2);cur=null;}beginTrack(tr,ctx.currentTime+.8);return true;},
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
  try{if(r&&m&&m.hp<=.0001&&mine(m))play('destroyed');}catch(e){}return r;};});
/* combat rounds: gunfire / explosions only for fights involving the player's side or units currently visible */
wrapFn('cbRound',function(o){return function(){var r=o.apply(this,arguments);
  try{var n=0,big=0;UNITS_ON.forEach(function(a){if(!a._cb||!a._cb.length)return;
    if(mine(a)||a._cb.some(function(e){return mine(e.x);})){n++;if(a._cb.length>1||(a.cp||1)>3||sOf(a).fm==='a')big++;}});
    if(n){var v=Math.min(1,n/5);play(big?'hit':'gun',v);if(big&&Math.random()<.5)play('gun',v);}}catch(e){}return r;};});
wrapFn('airStrike',function(o){return function(m){var r=o.apply(this,arguments);try{if(mine(m))play('strike');}catch(e){}return r;};});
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
