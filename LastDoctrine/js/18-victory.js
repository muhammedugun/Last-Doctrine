/* ---------- Victory condition (update "Victory Condition") ----------
   The player wins on reaching the target victory points:  Target = min(starting score x 4, 35% of the world's total victory points).
   - Starting score = VP of the country's ORIGINAL provinces (REG_OF, never changes), so the target is fixed for the whole game and needs no save data.
   - World total = sum of all province VP (fixed values: main 5 / side 1), calculated once when the map is generated (this file load).
   - Checked every time ownership changes (refreshOwn). Stops the clock and shows a victory window: New game / Keep playing (no second trigger).
   - HUD: "Victory points: owned / target". Console: GP.victory() -> {start,target,world,have,cap}. Constants: VICT. */
var VICT={mult:4,worldShare:.35,won:false};
var WORLD_VP=PROV.reduce(function(s,p){return s+p.vp;},0);
function startVp(ci){var t=0;REG_OF[ci].forEach(function(r){t+=PROV[r].vp;});return t;}
function victoryTarget(ci){return Math.min(startVp(ci)*VICT.mult,Math.floor(WORLD_VP*VICT.worldShare));}
function victoryText(){return me>=0?countryVp(me)+' / '+victoryTarget(me):'0';}
var wonEl=(function(){
  var d=document.createElement('div');d.id='won';d.hidden=true;
  d.innerHTML='<div id="wonBox"><h2></h2><p></p><div class="wonB"><button id="wonKeep" type="button"></button><button id="wonNew" type="button"></button></div></div>';
  document.body.appendChild(d);return d;
})();
function wonShow(){
  var h=wonEl.querySelector('h2'),p=wonEl.querySelector('p');
  h.textContent=TX('Oyunu kazandın!','You won the game!');
  p.textContent=TX('Zafer puanı hedefine ulaştın: ','You reached the victory point target: ')+countryVp(me)+' / '+victoryTarget(me)+'.';
  document.getElementById('wonKeep').textContent=TX('Oynamaya devam et','Keep playing');
  document.getElementById('wonNew').textContent=TX('Yeni oyun','New game');
  wonEl.hidden=false;tOn=false;
}
function victoryCheck(){
  if(phase!=='play'||me<0||VICT.won||DEAD[me]||!OWNED[me].length)return false;
  if(countryVp(me)<victoryTarget(me))return false;
  VICT.won=true;wonShow();return true;
}
document.getElementById('wonKeep').addEventListener('click',function(){wonEl.hidden=true;tOn=true;});
document.getElementById('wonNew').addEventListener('click',function(){wonEl.hidden=true;document.getElementById('meChange').click();});
(function(){
  var rf=refreshOwn;refreshOwn=function(){rf();if(me>=0){meVp.textContent=victoryText();victoryCheck();}};
  var rw=resetWorld;resetWorld=function(){rw();VICT.won=false;wonEl.hidden=true;};
  var ts=timeStart;timeStart=function(){ts();VICT.won=false;meVp.textContent=victoryText();};
  window.GP.victory=function(){return{start:me>=0?startVp(me):0,target:me>=0?victoryTarget(me):0,world:WORLD_VP,cap:Math.floor(WORLD_VP*VICT.worldShare),have:me>=0?countryVp(me):0,won:VICT.won};};
})();
