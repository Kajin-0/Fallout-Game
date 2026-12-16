'use strict';
// 0–2 come from the first row of remasters, 3–5 from the second.
// The station's own tag is stamped directly in the interface.
const goods = {
  shot: {name:'Stimpak', cell:0, verb:'USE', heal:25, kind:'Medical', description:'Restores up to 25 HP. The needle is clean and the seal is intact.'},
  super: {name:'Super Stimpak', cell:4, verb:'USE', heal:60, kind:'Medical', description:'Restores up to 60 HP. A scuffed leather cuff holds the injector in place.'},
  soda: {name:'Nuka-Cola', cell:1, verb:'DRINK', heal:5, kind:'Drink', description:'Still fizzy after all these years. Restores up to 5 HP.'},
  wrench: {name:'Wrench', cell:2, verb:'USE', kind:'Tool', description:'Use it to turn the leaking handwheel without losing 10 HP.'},
  radio: {name:'Field radio', cell:5, verb:'TUNE', kind:'Electronics', description:'The speaker crackles on the station frequency. Tune in for news and clues.'},
  key: {name:'Station key', cell:3, verb:'USE', kind:'Access', description:'Unlock the handwheel or access the terminal once the main pump is primed.'},
  tag: {name:'Service tag', verb:'READ', kind:'Maintenance', description:'A drop of water marks the reserve line. The reverse is stamped 6 BAR.'}
};
function newLoadout(){
  return {hp:65,maxHP:90,ac:25,held:'shot',spare:'radio',bag:{shot:2,radio:1},searched:false};
}
function order(s){return Object.keys(goods).filter(id=>s.bag[id]>0)}
function equip(s,id){
  if(!s.bag[id]||s.held===id)return;
  if(s.bag[s.held])s.spare=s.held;
  s.held=id;
}
function cycle(s){equip(s,s.spare)}
function consume(s,id){
  if(!s.bag[id])return 'You have none left.';
  const item=goods[id];
  if(!item.heal)return 'This item is reusable.';
  if(s.hp>=s.maxHP)return 'Already at full health.';
  const gain=Math.min(s.maxHP-s.hp,item.heal);
  s.hp+=gain;
  s.bag[id]--;
  if(s.bag[id]===0){
    if(s.held===id)s.held=s.spare;
    if(!s.bag[s.spare]||s.spare===s.held)s.spare=order(s).find(k=>k!==s.held)||s.held;
  }
  return item.name+' · +'+gain+' HP.';
}
function takeCache(s){
  if(s.searched)return false;
  s.searched=true;
  Object.assign(s.bag,{soda:1,wrench:1,super:1});
  equip(s,'wrench');return true;
}
function prime(s,tool){
  if(!s.key||s.primed||tool&&!s.bag.wrench)return false;
  s.primed=true;
  if(!tool)s.hp-=Math.max(0,35-s.ac);
  return true;
}
