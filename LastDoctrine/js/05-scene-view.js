/* ---------- scene ---------- */
var canvas=document.getElementById('c');
var renderer=new THREE.WebGLRenderer({canvas:canvas,antialias:true});
renderer.setPixelRatio(Math.min(window.devicePixelRatio||1,2));
renderer.setClearColor(0x03050b,1);
var scene=new THREE.Scene();
var ZMIN=1.025,ZMAX=3.0;
var camera=new THREE.PerspectiveCamera(45,1,.005,200);
camera.position.z=3.0;
var SUN=new THREE.Vector3(1,.3,.7).normalize();

var pivot=new THREE.Group();pivot.rotation.set(0,0,0);scene.add(pivot);
var spin=new THREE.Group();spin.rotation.y=-2.18;pivot.add(spin);

function build(tex){
  var aniso=renderer.capabilities.getMaxAnisotropy();
  var tDay=DAYTEX=new THREE.CanvasTexture(tex.day);tDay.anisotropy=renderer.capabilities.getMaxAnisotropy();

  var earth=new THREE.Mesh(new THREE.SphereGeometry(1,96,64),new THREE.ShaderMaterial({
    uniforms:{uDay:{value:tDay},uHi:{value:hiTex},uSun:{value:SUN},uFog:{value:fogTex},uFogOn:{value:0},uSat:{value:0},uNight:{value:BLK},uSpec:{value:BLK},uCloud:{value:BLK},uCld:{value:0},uDet:{value:0},uLit:{value:0}},
    vertexShader:'varying vec2 vUv;varying vec3 vW;varying vec3 vV;varying vec3 vP;void main(){vUv=uv;vW=mat3(modelMatrix)*normal;vV=normalize(normalMatrix*normal);vP=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform sampler2D uFog;uniform float uFogOn;uniform sampler2D uDay;uniform sampler2D uHi;uniform vec3 uSun;uniform float uSat;uniform sampler2D uNight;uniform sampler2D uSpec;uniform sampler2D uCloud;uniform float uCld;uniform float uDet;uniform float uLit;varying vec2 vUv;varying vec3 vW;varying vec3 vV;varying vec3 vP;'+
      'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'+
      'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}'+
      'void main(){vec3 N=normalize(vW);float d=dot(N,uSun);vec3 col;'+
      'if(uSat>0.5){'+
        'vec3 base=texture2D(uDay,vUv).rgb;float water=texture2D(uSpec,vUv).r;'+
        'float cl=texture2D(uCloud,vec2(vUv.x+uCld,vUv.y)).r;float cs=texture2D(uCloud,vec2(vUv.x+uCld-0.0022,vUv.y+0.0016)).r;'+
        'float det=vn(vUv*vec2(2600.0,1300.0))*0.6+vn(vUv*vec2(7800.0,3900.0))*0.4;'+
        'base*=1.0+(det-0.5)*0.42*uDet*(1.0-water);'+
        'base=pow(base*1.2,vec3(0.9));'+
        'float lit=smoothstep(-0.12,0.46,d);lit=lit*lit*(3.0-2.0*lit);'+
        'col=base*(1.0-cs*0.38*lit)*mix(vec3(0.03,0.045,0.08),vec3(1.0),lit);'+
        'float tw=smoothstep(-0.22,0.0,d)*(1.0-smoothstep(0.0,0.26,d));col+=vec3(0.95,0.42,0.14)*tw*0.09*(0.3+dot(base,vec3(0.5)));'+
        'vec3 cc=vec3(0.97,0.98,1.0)*mix(vec3(0.045,0.055,0.085),vec3(1.0),lit);col=mix(col,cc,cl*0.9);'+
        'vec3 V=normalize(cameraPosition-vP);vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.0),70.0)*water*lit*(1.0-cl);col+=vec3(1.0,0.92,0.8)*sp*0.6;'+
        'float nm=1.0-smoothstep(-0.22,0.08,d);float L=texture2D(uNight,vUv).r,Lg=texture2D(uNight,vUv,3.0).r;'+
        'col+=(vec3(1.0,0.8,0.5)*L*1.9+vec3(1.0,0.55,0.22)*Lg*1.6)*nm*(1.0-cl*0.85);'+
      '}else{float dl=smoothstep(-0.45,0.55,d);dl=dl*dl*(3.0-2.0*dl);col=texture2D(uDay,vUv).rgb*(0.58+0.42*dl);'+
        'float nmP=1.0-smoothstep(-0.24,0.1,d);float LP=texture2D(uNight,vUv).r,LgP=texture2D(uNight,vUv,3.0).r;col+=(vec3(1.0,0.8,0.5)*LP*1.3+vec3(1.0,0.55,0.22)*LgP*1.0)*nmP*uLit;}'+
      'float f=pow(1.0-max(dot(normalize(vV),vec3(0.0,0.0,1.0)),0.0),3.0);col+=vec3(0.25,0.5,1.0)*f*0.4*smoothstep(-0.4,0.5,d);'+
      'vec3 hi=texture2D(uHi,vUv).rgb;float hs=clamp(hi.r*0.5+hi.g*0.22,0.0,0.6);col=mix(col,vec3(0.95,0.97,1.0),hs*0.55);col=mix(col,vec3(1.0,0.78,0.3),hi.b*0.30);'+
      'if(uFogOn>0.5){vec2 fg=texture2D(uFog,vUv).rg;col*=mix(0.42,mix(0.8,1.0,fg.r),fg.g);}gl_FragColor=vec4(col,1.0);}'
  }));
  spin.add(earth);earthMesh=earth;spin.add(makeBorders());

  var atmo=new THREE.Mesh(new THREE.SphereGeometry(1.07,64,48),new THREE.ShaderMaterial({
    uniforms:{uSun:{value:SUN}},side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(normalMatrix*normal);vW=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 uSun;varying vec3 vN;varying vec3 vW;void main(){float c=max(0.68-dot(vN,vec3(0.0,0.0,1.0)),0.0);float i=pow(c,3.5),halo=pow(c,1.7)*0.32;'+
      'float sd=dot(normalize(vW),uSun);float s=mix(0.1,1.0,smoothstep(-0.45,0.55,sd));float tw=exp(-pow(sd/0.24,2.0));'+
      'vec3 col=mix(vec3(0.28,0.55,1.0),vec3(1.0,0.56,0.32),tw*0.5);gl_FragColor=vec4(col*(i*2.2+halo)*s,1.0);}'
  }));
  scene.add(atmo);

  /* drifting cloud shell for the political view (procedural 3D noise, lit by the sun, fades out when zoomed in so it never hides the map you play on) */
  cloudMesh=new THREE.Mesh(new THREE.SphereGeometry(1.011,64,48),new THREE.ShaderMaterial({
    uniforms:{uSun:{value:SUN},uA:{value:0}},transparent:true,depthWrite:false,
    vertexShader:'varying vec3 vL;varying vec3 vN;void main(){vL=normalize(position);vN=normalize(mat3(modelMatrix)*normal);gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 uSun;uniform float uA;varying vec3 vL;varying vec3 vN;'+
      'float h3(vec3 p){p=fract(p*0.3183099+0.1);p*=17.0;return fract(p.x*p.y*p.z*(p.x+p.y+p.z));}'+
      'float n3(vec3 x){vec3 i=floor(x),f=fract(x);f=f*f*(3.0-2.0*f);'+
        'return mix(mix(mix(h3(i),h3(i+vec3(1.0,0.0,0.0)),f.x),mix(h3(i+vec3(0.0,1.0,0.0)),h3(i+vec3(1.0,1.0,0.0)),f.x),f.y),'+
                   'mix(mix(h3(i+vec3(0.0,0.0,1.0)),h3(i+vec3(1.0,0.0,1.0)),f.x),mix(h3(i+vec3(0.0,1.0,1.0)),h3(i+vec3(1.0,1.0,1.0)),f.x),f.y),f.z);}'+
      'float fbm(vec3 p){float a=0.5,s=0.0;for(int k=0;k<4;k++){s+=a*n3(p);p*=2.03;a*=0.5;}return s;}'+
      'void main(){float c=smoothstep(0.5,0.8,fbm(vL*3.4));float d=dot(normalize(vN),uSun);float lit=smoothstep(-0.2,0.4,d);'+
        'vec3 col=mix(vec3(0.1,0.12,0.18),vec3(1.0),lit);gl_FragColor=vec4(col,c*uA*(0.3+0.7*lit));}'
  }));
  cloudMesh.renderOrder=1;spin.add(cloudMesh);

  var sp=new Float32Array(1800*3);
  for(var i=0;i<1800;i++){var u=Math.random()*2-1,t=Math.random()*6.2831853,r=Math.sqrt(1-u*u),R=60+Math.random()*20;
    sp[i*3]=r*Math.cos(t)*R;sp[i*3+1]=u*R;sp[i*3+2]=r*Math.sin(t)*R;}
  var sg=new THREE.BufferGeometry();sg.setAttribute('position',new THREE.BufferAttribute(sp,3));
  scene.add(new THREE.Points(sg,new THREE.PointsMaterial({color:0xbfd0ee,size:.18,sizeAttenuation:true,transparent:true,opacity:.8})));
}

/* ---------- view mode: political (country colours) / satellite ----------
   Political mode is the current game texture (DAYTEX, repainted on conquest) with fixed lighting.
   Satellite mode uses four embedded textures (NASA based: day, night lights, ocean mask, clouds); they are decoded lazily on first use.
   In satellite mode the sun follows the game clock and date: day/night cycle + seasons, with city lights in populated areas at night. */
var cloudMesh=null,viewMode='pol',SATREADY=false,SATT={},BLK=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);BLK.needsUpdate=true;
var SUN0=SUN.clone(),sunV=new THREE.Vector3(),sunT=new THREE.Vector3(),sunEase={from:null,t0:0,dur:1500};
function sunEaseStart(){sunEase.from=SUN.clone();sunEase.t0=performance.now();}
function sunApply(tg){
  var e=sunEase;
  if(e.from){var k=(performance.now()-e.t0)/e.dur;
    if(k>=1||(typeof cfxCalm==='function'&&cfxCalm())){e.from=null;SUN.copy(tg);}
    else{k=k*k*(3-2*k);SUN.copy(e.from).lerp(tg,k);if(SUN.lengthSq()<1e-4)SUN.copy(tg);SUN.normalize();}
  }else SUN.copy(tg);
}
function satLoad(cb){
  if(SATREADY)return cb(true);
  var src=window.SATIMG,keys=['day','night','spec','cloud'],left=keys.length,ok=true;
  if(!src)return cb(false);
  keys.forEach(function(k){
    var im=new Image();
    im.onload=function(){var t=new THREE.Texture(im);t.needsUpdate=true;t.anisotropy=renderer.capabilities.getMaxAnisotropy();
      if(k==='cloud')t.wrapS=THREE.RepeatWrapping;SATT[k]=t;if(!--left){SATREADY=ok;cb(ok);}};
    im.onerror=function(){if(k==='day')ok=false;SATT[k]=BLK;if(!--left){SATREADY=ok;cb(ok);}};
    im.src=src[k];
  });
}
function applyView(){
  if(!earthMesh)return;
  var sat=viewMode==='sat',u=earthMesh.material.uniforms;
  u.uDay.value=sat?SATT.day:DAYTEX;u.uSat.value=sat?1:0;
  u.uNight.value=(sat||SATREADY)?(SATT.night||BLK):BLK;u.uSpec.value=sat?SATT.spec:BLK;u.uCloud.value=sat?SATT.cloud:BLK;
  /* in satellite view borders are drawn in a light colour so they stay readable on the dark ground */
  regMat.uniforms.uCol.value.set(sat?.85:.04,sat?.9:.08,sat?1:.14);BORDER_A=sat?.34:.44;
  if(ctyGrp)ctyGrp.children.forEach(function(l){l.material.uniforms.uCol.value.set(sat?.96:.03,sat?.96:.06,sat?.9:.11);l.material.uniforms.uA.value=sat?.75:.9;});
  document.getElementById('vPol').setAttribute('aria-pressed',String(!sat));
  document.getElementById('vSat').setAttribute('aria-pressed',String(sat));
}
function setView(mode){
  var bp=document.getElementById('vPol'),bs=document.getElementById('vSat');
  if(mode===viewMode)return;
  if(mode==='sat'&&!SATREADY){
    bp.disabled=bs.disabled=true;bs.lastChild.textContent=TX('Yükleniyor…','Loading…');
    satLoad(function(ok){bp.disabled=bs.disabled=false;bs.lastChild.textContent=t('satellite');if(ok){sunEaseStart();viewMode='sat';applyView();}});
    return;
  }
  sunEaseStart();viewMode=mode;applyView();
}
/* every frame: in satellite view rotate the sun by the game's own clock (tH, T0); when the game is paused or has not started the sun stands still too (sub-solar point = UTC time + seasonal tilt); drift the clouds */
function satFrame(){
  if(!earthMesh)return;
  var calm=typeof cfxCalm==='function'&&cfxCalm(),uE=earthMesh.material.uniforms,cz=camera.position.z;
  uE.uLit.value+=(((SATREADY&&SATT.night&&SATT.night!==BLK)?1:0)-uE.uLit.value)*.03;   /* night-side city lights fade in once their texture is decoded */
  if(cloudMesh){var ca=viewMode==='sat'?0:.42*ss(1.5,2.4,cz);cloudMesh.material.uniforms.uA.value=ca;cloudMesh.visible=ca>.01;if(!calm)cloudMesh.rotation.y+=.00004;}
  if(viewMode!=='sat'){sunApply(SUN0);return;}
  var hrs=tH,ms=T0+hrs*3600000,yr=new Date(ms).getUTCFullYear(),doy=(ms-Date.UTC(yr,0,1))/86400000,
      utc=(((ms%86400000)+86400000)%86400000)/3600000,DR=.017453293,
      la=-23.44*Math.cos(2*Math.PI*(doy+10)/365)*DR,lo=(12-utc)*15*DR,cl=Math.cos(la);
  spin.updateMatrixWorld(true);
  sunT.copy(sunV.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo))).transformDirection(spin.matrixWorld);sunApply(sunT);
  var u=earthMesh.material.uniforms;u.uCld.value=(hrs*.0015)%1;u.uDet.value=ss(2.6,1.7,camera.position.z);
}
document.getElementById('vPol').addEventListener('click',function(){setView('pol');});
document.getElementById('vSat').addEventListener('click',function(){setView('sat');});

/* political view gets night-side city lights too: decode the satellite textures quietly in the background once the globe exists */
(function(){var n=0;(function w(){if(!earthMesh){if(n++<200)setTimeout(w,300);return;}setTimeout(function(){satLoad(function(ok){if(ok)applyView();});},4000);})();})();
