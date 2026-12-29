// Distinguish action availability from a legal road inventory.
import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {selectPose,weaponClass} from './sheets.mjs'
import {weapons} from './content.mjs'
const data=JSON.parse(readFileSync(new URL('../tools/updates/originals.json',import.meta.url)))
const lists={
  'Knife Hammer Rifle':[101],'Knife Spear Rifle':[105],'Knife Pistol SMG':[107],
  'Heavy Minigun Rocket':[109,121],
  'Knife Stick Hammer Spear Pistol SMG Rifle Heavy Minigun Rocket':[124,125,126,127],
  'Pistol Rifle':[128],'Knife SMG':[129],Spear:[130,141],'Knife Pistol':[131,132],
  'Stick SMG':[140],'Knife Spear':[144]
}
const swings={Knife:['Slash','Thrust','Throw'],Stick:['Thrust','Slash'],Hammer:['Thrust','Slash'],
  Spear:['Thrust','Throw'],Pistol:['Shot3'],SMG:['Shot3','Burst'],Rifle:['Shot3','Burst'],
  Heavy:['Shot3','Burst','Flame'],Minigun:['Burst'],Rocket:['Launch']}
const shots={m60:'Burst',flamer:'Flame',vindicatorMinigun:'Burst',rocketLauncher:'Launch',
  smg10:'Burst',pistol:'Shot3',spear:'Thrust',huntingRifle:'Shot3',combatShotgun:'Burst',ripper:'Thrust'}
let art=0,bindings=0
for(const [list,ids] of Object.entries(lists)){
  for(const id of ids){
    const [,skin,blocks]=data[id],groups={Body:{clips:{}}}
    for(const group of list.split(' ')){
      const clips={}
      groups[group]={clips}
      for(const name of ['Idle','Walk','Equip','Unequip','Dodge',...swings[group]]){
        const strip=blocks[group+'/'+name]
        assert(strip,skin+' '+group+' '+name)
        clips[name]=[strip[0],strip[5],0]
        art++
      }
      if(blocks[group+'/Shot']){
        assert(blocks[group+'/Shot2'])
        clips.Shot=clips.Shot2=[0,3]
      }
    }
    for(const [weapon,key] of Object.entries(shots)){
      const g=weaponClass(weapon)
      if(!groups[g])continue
      const t={skin,weapon}
      const a={kind:'npcShoot',weapon,attacker:t,t:.32,wind:.32,span:.88}
      const pose=()=>selectPose(t,a,groups,0,false).slice(0,2)
      assert.deepEqual(pose(),[g,key])
      if(groups[g].clips.Shot){
        a.t=0;assert.deepEqual(pose(),[g,'Shot'])
        a.t=.84;assert.deepEqual(pose(),[g,'Shot2'])
      }
      if(weapons.includes(weapon))bindings++
    }
  }
}
assert.deepEqual(Object.keys(data[116][2]).filter(k=>k.includes('/')),[])
console.log('PASS strips, equip, carry, stow and shot classes',{art,bindings})
