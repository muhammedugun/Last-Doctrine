/* headless harness: loads the game scripts in a vm with a universal fake DOM / THREE (no rendering). Usage: node test/harness.js */
var fs=require('fs'),vm=require('vm'),path=require('path');
var root=path.join(__dirname,'..');
function fake(name){
  var store={};
  var f=function(){return fake('ret');};
  return new Proxy(f,{
    get:function(t,k){
      if(k==='then')return undefined;
      if(k===Symbol.toPrimitive)return function(){return 0;};
      if(k==='length')return 0;
      if(k in store)return store[k];
      if(k==='style'||k==='classList'||k==='dataset'||k==='userData'||k==='uniforms'||k==='position'||k==='rotation'||k==='scale'||k==='matrixWorld'||k==='geometry'||k==='material')return store[k]=fake(k);
      if(k==='hidden')return false;
      if(k==='querySelectorAll'||k==='getElementsByTagName')return function(){return [];};
      if(k==='getBoundingClientRect')return function(){return{left:0,top:0,width:800,height:600};};
      if(k==='getContext')return function(){return fake('ctx');};
      return fake(String(k));
    },
    set:function(t,k,v){store[k]=v;return true;},
    apply:function(){return fake('ret');},
    construct:function(){return fake('new');}
  });
}
var win={};
var sandbox={console:console,performance:{now:function(){return Date.now();}},Date:Date,Math:Math,JSON:JSON,
  setTimeout:function(fn){return 0;},setInterval:function(){return 0;},clearInterval:function(){},clearTimeout:function(){},requestAnimationFrame:function(){},
  localStorage:{_d:{},getItem:function(k){return this._d[k]||null;},setItem:function(k,v){this._d[k]=String(v);},removeItem:function(k){delete this._d[k];}},
  navigator:{language:'en',languages:['en']},
  Float64Array:Float64Array,Int32Array:Int32Array,Uint8Array:Uint8Array,Uint8ClampedArray:Uint8ClampedArray,Float32Array:Float32Array,Uint16Array:Uint16Array,Uint32Array:Uint32Array,Int16Array:Int16Array,Int8Array:Int8Array,ArrayBuffer:ArrayBuffer,
  Image:function(){return fake('img');},
  document:null};
sandbox.window=sandbox;sandbox.self=sandbox;sandbox.globalThis=sandbox;
sandbox.document=fake('document');
sandbox.THREE=fake('THREE');
sandbox.addEventListener=function(){};
sandbox.innerWidth=1280;sandbox.innerHeight=720;
var ctx=vm.createContext(sandbox);
var html=fs.readFileSync(path.join(root,'index.html'),'utf8');
var re=/<script src="([^"]+)"><\/script>/g,m,files=[];
while((m=re.exec(html)))if(m[1].indexOf('http')!==0)files.push(m[1]);
var upto=process.env.UPTO||'';
var code='';
files.forEach(function(f){
  if(f.indexOf('satimg')>=0){return;}
  code+='\n/*@@'+f+'*/\n'+fs.readFileSync(path.join(root,f),'utf8');
});
sandbox.__files=files;
module.exports={ctx:ctx,sandbox:sandbox,files:files,load:function(extra){
  var all=code+(extra||'');
  vm.runInContext(all,ctx,{filename:'game.js'});
  return ctx;
}};
if(require.main===module){try{module.exports.load();console.log('loaded OK');}catch(e){console.log('LOAD FAIL',e&&e.stack||e);}}
