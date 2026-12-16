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
  tag: {name:'Service tag', verb:'READ', kind:'Maintenance', description:'A drop of water marks the reserve line. The reverse is stamped 6 BAR.'},
  tail: {name:'Scorpion tail', verb:'INSPECT', kind:'Barter', weight:20, value:10, equippable:false,
    description:'A heavy, armored radscorpion tail. The venom sac is still intact. A doctor could use it to make an antidote.'}
};
function newLoadout(){
  return {hp:65,maxHP:90,ac:25,hands:[null,null],active:0,bag:{shot:2,radio:1},searched:false};
}
function order(s){return Object.keys(goods).filter(id=>s.bag[id]>0)}
// A hand points to one stack. Moving a stack never changes its quantity.
function handAction(s,index=s.active){
  return s.hands[index] ?? (index===0?'punch':'kick');
}
function equip(s,id,index=s.active){
  if((index!==0&&index!==1)||!Object.hasOwn(goods,id)||goods[id].equippable===false||!(s.bag[id]>0))return false;
  if(s.hands[1-index]===id)s.hands[1-index]=null;
  s.hands[index]=id;
  s.active=index;
  return true;
}
function unequip(s,index=s.active){
  if((index!==0&&index!==1)||s.hands[index]===null)return false;
  s.hands[index]=null;
  s.active=index;
  return true;
}
function cycle(s){s.active=1-s.active}
function consume(s,id){
  if(!Object.hasOwn(goods,id)||!(s.bag[id]>0))return 'You have none left.';
  const item=goods[id];
  if(!item.heal)return 'This item is reusable.';
  if(s.hp>=s.maxHP)return 'Already at full health.';
  const gain=Math.min(s.maxHP-s.hp,item.heal);
  s.hp+=gain;
  s.bag[id]--;
  if(s.bag[id]===0){
    const index=s.hands.indexOf(id);
    if(index!==-1)s.hands[index]=null;
  }
  return item.name+' · +'+gain+' HP.';
}
function takeCache(s){
  if(s.searched)return false;
  s.searched=true;
  Object.assign(s.bag,{soda:1,wrench:1,super:1});
  return true;
}
function prime(s,tool){
  if(!s.key||s.primed||tool&&!s.bag.wrench)return false;
  s.primed=true;
  if(!tool)s.hp-=Math.max(0,35-s.ac);
  return true;
}
