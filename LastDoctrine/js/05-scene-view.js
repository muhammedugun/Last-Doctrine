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
    uniforms:{uDay:{value:tDay},uHi:{value:hiTex},uSun:{value:SUN},uFog:{value:fogTex},uFogOn:{value:0},uSat:{value:0},uNight:{value:BLK},uSpec:{value:BLK},uCloud:{value:BLK},uCld:{value:0},uDet:{value:0}},
    vertexShader:'varying vec2 vUv;varying vec3 vW;varying vec3 vV;varying vec3 vP;void main(){vUv=uv;vW=mat3(modelMatrix)*normal;vV=normalize(normalMatrix*normal);vP=(modelMatrix*vec4(position,1.0)).xyz;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform sampler2D uFog;uniform float uFogOn;uniform sampler2D uDay;uniform sampler2D uHi;uniform vec3 uSun;uniform float uSat;uniform sampler2D uNight;uniform sampler2D uSpec;uniform sampler2D uCloud;uniform float uCld;uniform float uDet;varying vec2 vUv;varying vec3 vW;varying vec3 vV;varying vec3 vP;'+
      'float h21(vec2 p){return fract(sin(dot(p,vec2(127.1,311.7)))*43758.5453);}'+
      'float vn(vec2 p){vec2 i=floor(p),f=fract(p);f=f*f*(3.0-2.0*f);return mix(mix(h21(i),h21(i+vec2(1.0,0.0)),f.x),mix(h21(i+vec2(0.0,1.0)),h21(i+vec2(1.0,1.0)),f.x),f.y);}'+
      'void main(){vec3 N=normalize(vW);float d=dot(N,uSun);vec3 col;'+
      'if(uSat>0.5){'+
        'vec3 base=texture2D(uDay,vUv).rgb;float water=texture2D(uSpec,vUv).r;'+
        'float cl=texture2D(uCloud,vec2(vUv.x+uCld,vUv.y)).r;float cs=texture2D(uCloud,vec2(vUv.x+uCld-0.0022,vUv.y+0.0016)).r;'+
        'float det=vn(vUv*vec2(2600.0,1300.0))*0.6+vn(vUv*vec2(7800.0,3900.0))*0.4;'+
        'base*=1.0+(det-0.5)*0.42*uDet*(1.0-water);'+
        'base=pow(base*1.2,vec3(0.9));'+
        'float lit=smoothstep(-0.06,0.38,d);'+
        'col=base*(1.0-cs*0.38*lit)*mix(vec3(0.03,0.045,0.08),vec3(1.0),lit);'+
        'float tw=smoothstep(-0.22,0.0,d)*(1.0-smoothstep(0.0,0.26,d));col+=vec3(0.95,0.42,0.14)*tw*0.09*(0.3+dot(base,vec3(0.5)));'+
        'vec3 cc=vec3(0.97,0.98,1.0)*mix(vec3(0.045,0.055,0.085),vec3(1.0),lit);col=mix(col,cc,cl*0.9);'+
        'vec3 V=normalize(cameraPosition-vP);vec3 H=normalize(uSun+V);float sp=pow(max(dot(N,H),0.0),70.0)*water*lit*(1.0-cl);col+=vec3(1.0,0.92,0.8)*sp*0.6;'+
        'float nm=1.0-smoothstep(-0.14,0.06,d);float L=texture2D(uNight,vUv).r,Lg=texture2D(uNight,vUv,3.0).r;'+
        'col+=(vec3(1.0,0.8,0.5)*L*1.9+vec3(1.0,0.55,0.22)*Lg*1.6)*nm*(1.0-cl*0.85);'+
      '}else{col=texture2D(uDay,vUv).rgb*(0.7+0.3*smoothstep(-0.4,0.6,d));}'+
      'float f=pow(1.0-max(dot(normalize(vV),vec3(0.0,0.0,1.0)),0.0),3.0);col+=vec3(0.25,0.5,1.0)*f*0.4*smoothstep(-0.4,0.5,d);'+
      'vec3 hi=texture2D(uHi,vUv).rgb;float hs=clamp(hi.r*0.5+hi.g*0.22,0.0,0.6);col=mix(col,vec3(0.95,0.97,1.0),hs*0.55);col=mix(col,vec3(1.0,0.78,0.3),hi.b*0.30);'+
      'if(uFogOn>0.5){vec2 fg=texture2D(uFog,vUv).rg;col*=mix(0.42,mix(0.8,1.0,fg.r),fg.g);}gl_FragColor=vec4(col,1.0);}'
  }));
  spin.add(earth);earthMesh=earth;spin.add(makeBorders());

  var atmo=new THREE.Mesh(new THREE.SphereGeometry(1.07,64,48),new THREE.ShaderMaterial({
    uniforms:{uSun:{value:SUN}},side:THREE.BackSide,transparent:true,blending:THREE.AdditiveBlending,depthWrite:false,
    vertexShader:'varying vec3 vN;varying vec3 vW;void main(){vN=normalize(normalMatrix*normal);vW=normal;gl_Position=projectionMatrix*modelViewMatrix*vec4(position,1.0);}',
    fragmentShader:'uniform vec3 uSun;varying vec3 vN;varying vec3 vW;void main(){float i=pow(max(0.68-dot(vN,vec3(0.0,0.0,1.0)),0.0),3.5);'+
      'float s=mix(0.12,1.0,smoothstep(-0.4,0.5,dot(normalize(vW),uSun)));gl_FragColor=vec4(vec3(0.28,0.55,1.0)*i*2.2*s,1.0);}'
  }));
  scene.add(atmo);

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
var viewMode='pol',SATREADY=false,SATT={},BLK=new THREE.DataTexture(new Uint8Array([0,0,0,255]),1,1,THREE.RGBAFormat);BLK.needsUpdate=true;
var SUN0=SUN.clone(),sunV=new THREE.Vector3();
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
  u.uNight.value=sat?SATT.night:BLK;u.uSpec.value=sat?SATT.spec:BLK;u.uCloud.value=sat?SATT.cloud:BLK;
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
    satLoad(function(ok){bp.disabled=bs.disabled=false;bs.lastChild.textContent=t('satellite');if(ok){viewMode='sat';applyView();}});
    return;
  }
  viewMode=mode;applyView();
}
/* every frame: in satellite view rotate the sun by the game's own clock (tH, T0); when the game is paused or has not started the sun stands still too (sub-solar point = UTC time + seasonal tilt); drift the clouds */
function satFrame(){
  if(!earthMesh)return;
  if(viewMode!=='sat'){if(!SUN.equals(SUN0))SUN.copy(SUN0);return;}
  var hrs=tH,ms=T0+hrs*3600000,yr=new Date(ms).getUTCFullYear(),doy=(ms-Date.UTC(yr,0,1))/86400000,
      utc=(((ms%86400000)+86400000)%86400000)/3600000,DR=.017453293,
      la=-23.44*Math.cos(2*Math.PI*(doy+10)/365)*DR,lo=(12-utc)*15*DR,cl=Math.cos(la);
  spin.updateMatrixWorld(true);
  SUN.copy(sunV.set(cl*Math.cos(lo),Math.sin(la),-cl*Math.sin(lo))).transformDirection(spin.matrixWorld);
  var u=earthMesh.material.uniforms;u.uCld.value=(hrs*.0015)%1;u.uDet.value=ss(2.6,1.7,camera.position.z);
}
document.getElementById('vPol').addEventListener('click',function(){setView('pol');});
document.getElementById('vSat').addEventListener('click',function(){setView('sat');});
