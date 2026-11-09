const fs=require('fs');const {WORLD,landAt,km,lerp,clear}=require('./_lib.js');
global.window={};eval(fs.readFileSync(__dirname+'/../js/data/sea.js','utf8'));const D=window.SEA_DATA;
const N=D.n.length/2,nodes=[];for(let i=0;i<N;i++)nodes.push({lon:D.n[i*2]/100,lat:D.n[i*2+1]/100});
const adj=nodes.map(()=>[]);for(let i=0;i<D.e.length;i+=2){const a=D.e[i],b=D.e[i+1],L=km(nodes[a],nodes[b]);adj[a].push([b,L]);adj[b].push([a,L]);}
let bad=0;for(let i=0;i<D.e.length;i+=2)if(!clear(nodes[D.e[i]],nodes[D.e[i+1]]))bad++;
console.log('edges',D.e.length/2,'crossing land:',bad);
function dij(s){const d=new Float64Array(N).fill(1e18);d[s]=0;const h=[[0,s]];while(h.length){let bi=0;for(let q=1;q<h.length;q++)if(h[q][0]<h[bi][0])bi=q;const [dd,u]=h.splice(bi,1)[0];if(dd>d[u])continue;adj[u].forEach(([v,L])=>{if(dd+L<d[v]){d[v]=dd+L;h.push([d[v],v]);}});}return d;}
const byName={};WORLD.r.forEach((rg,r)=>{if(D.p[r]!==undefined)(byName[rg.n]||(byName[rg.n]=[])).push(r);});
function P(n){const l=byName[n];if(!l){console.log('  (no port: '+n+')');return null;}return D.p[l[0]];}
const tests=[['Attika','İstanbul–Sakarya–Kocaeli'],['İstanbul–Sakarya–Kocaeli','Odessa Oblastı'],['Attika','Split-Dalmaçya'],['Split-Dalmaçya','Dıraç ili'],['Riga','Kymenlaakso'],['Kymenlaakso','Norrbotten ili'],['Hamburg','Riga'],['Attika','Marsilya'],['Marsilya','Cebelitarık'],['Kuzey Ostrobothnia','Stockholm'],['Attika','Mısır'],['Doğu Bölgesi','Hürmüzgan Eyaleti'],['Kaliforniya','Teksas'],['Teksas','Florida'],['Gyeonggi','Nagasaki']];
console.log('names available sample:',Object.keys(byName).filter(n=>/Istanbul|İstanbul|Hamburg|Marsilya|Stockholm|Florida|Odessa|Aden|Mısır|Süveyş|Riga|Split|Attika|Dıraç/.test(n)).join(' | '));
tests.forEach(([a,b])=>{const pa=P(a),pb=P(b);if(pa==null||pb==null)return;const d=dij(pa)[pb],gc=km(nodes[pa],nodes[pb]);console.log(a,'->',b,d>1e17?'NO ROUTE':Math.round(d)+' km (great circle '+Math.round(gc)+', x'+(d/gc).toFixed(2)+')');});
