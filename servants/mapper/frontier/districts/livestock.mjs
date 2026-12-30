// The closed C04 survey component, inside the original rail. Each succession
// of stops is a small patch of ground. An animal may wait indefinitely rather
// than seek a detour through the shop gate. Never consume a campaign RNG draw.
import {hex} from '../../world.mjs'

const patches=[
  [[107,150],[105,150],[104,152],[106,152]],
  [[97,157],[99,155],[97,157],[97,159]],
  [[102,156],[103,154],[102,156],[100,157]],
  [[108,156],[110,155],[109,153],[107,155]],
  [[100,162],[99,161],[101,161],[100,163]]
]
const starts=[4,1,2,5,4]
const delays=[4,9,1,13,6]
const names=['Dun cow','Range bull','Stock cow','Heifer','Pack brahmin']
const looks=[
  'Both noses are searching the same patch of dirt.',
  'A broad back, a pair of blunt horns on each head.',
  'Two mouths. Neither stops chewing for long.',
  'She keeps one eye on the shop gate.',
  'One head chews while the other keeps an eye on the road.'
]
const point=({x,y})=>({x,y})
export function herd(map,pack){
  return patches.map(([home],i)=>{
    const {x,y}=hex(map,...home),dir=starts[i]
    const id=i===4?'packBrahmin':'yardBrahmin'+i
    return {id,x,y,dir,_homeX:x,_homeY:y,_homeDir:dir,skin:'Brahmin',scale:.94,
      name:names[i],label:'Look at '+names[i],pen:i,
      get examine(){return i===4&&pack?.showWhen?.()?pack.examine:looks[i]},
      fieldSpec:{hp:30,ac:4,dt:0,dr:0,faction:'creature',skill:47,xp:0}}
  })
}

// Projected distance in lateral hex pitches. Allow room for both heads
// and reserve the next footprint before motion starts.
const gap=(a,b)=>Math.hypot((a.x-b.x)/84,(a.y-b.y)*Math.sqrt(.75)/32)
export function seatStock(animals,scene,at,records,zone){
  for(const a of animals){
    if(records?.[zone+':'+a.id]||gap(a,at)>=1.65)continue
    const free=patches[a.pen].map(q=>hex(scene.map,...q)).find(p=>
      gap(p,at)>=1.65&&animals.every(b=>b===a||gap(p,b)>=3))
    if(free)Object.assign(a,point(free))
  }
}
export function graze(scene,a,t,dt,held,people,player,steps,face){
  const i=a.pen,patch=patches[i]
  const g=t.grazing??={stop:0,wait:delays[i],phase:0,offset:i*.19}
  if(t.moved||t.hostile||t.dead||t.prone||t.ko||t.downed||t.hp<=0){
    delete g.next;delete g.walking
    return
  }
  a._movingPose=t.movingPose=0
  if(!g.next){
    if(held||(g.wait=Math.max(0,g.wait-dt))>0)return
    const from=scene.at(a)
    const target=hex(scene.map,...patch[(g.stop+1)%patch.length])
    if(!from||gap(from,target)>4){g.wait=4;return}
    if(gap(a,target)<.01){g.stop=(g.stop+1)%patch.length;g.wait=3;return}
    const to=from.near.filter(c=>c.near.length===6&&gap(c,target)<gap(from,target)-.1)
      .sort((x,y)=>gap(x,target)-gap(y,target))[0]
    if(!to||scene.trace(a,to,'move')){g.wait=2;return}
    g.next=point(to)
  }
  const to=g.next
  const blocked=p=>gap(to,p)<1.65||gap(a,p)<1.5
  if(blocked(player)||steps.some(blocked)||people().some(p=>{
    if(p===t||p.id===a.id)return false
    const d=p.skin==='Brahmin'?3:1.65
    return gap(to,p)<d||p.grazing?.next&&gap(to,p.grazing.next)<d||p.nextCell&&blocked(p.nextCell)
  })){
    // A new obstacle may arrive mid-step. Keep the hoof pin and the
    // reservation. Never round the creature back onto the preceding cell.
    if(!g.walking){delete g.next;g.wait=1.5+i*.3}
    return
  }
  const dx=to.x-a.x,dy=to.y-a.y,left=gap(a,to)
  const step=Math.min(left,dt*.84)
  if(left>.001){
    a.dir=t.dir=face(dx,dy)
    a.x+=dx*step/left;a.y+=dy*step/left
    g.phase=(g.phase+step)%1
    a._movingPose=t.movingPose=1+Math.floor(8*g.phase)
    g.walking=true
  }
  if(left<=step+.001){
    a.x=to.x;a.y=to.y
    delete g.next;delete g.walking
    if(gap(to,hex(scene.map,...patch[(g.stop+1)%patch.length]))<.01){
      g.stop=(g.stop+1)%patch.length
      g.wait=7+(i*7+g.stop*5)%13
      a._movingPose=t.movingPose=0
    }
  }
  t.x=a.x;t.y=a.y;t.cell=scene.at(t)
}

// Named single animals with no action, equipment, encounter or household
// binding. Keep their Examine text. The regional resident controller owns
// combat, wounds and revisit snapshots here, including an earlier empty visit.
const stockPosts=new Map([
  ['ox-meadow',new Map([['worn-0',1],['worn-1',4]])],
  ['elk-field',new Map([['worn-0',3]])],
  ['pens',new Map([['pair',5]])],
  ['scales-m',new Map([['ox',1]])]
])
export function fieldStock(map){
  const posts=stockPosts.get(map.id)
  if(!posts)return map
  const actors=map.actors.slice()
  const objects=map.objects.filter(o=>{
    if(!posts.has(o.id)||o.proto!=='team-ox'||!o.examine||!o.label||
        o.action||o.counter||o.prefab||o.container||o.detail||o.when)return true
    actors.push({id:'herd-'+map.id+'-'+o.id,name:o.label,examine:o.examine,
      x:o.x,y:o.y,dir:posts.get(o.id),skin:'Brahmin',scale:.94,hp:30,xp:0,
      faction:'creature',ai:'idle',skills:{unarmed:47}})
    return false
  })
  return {...map,actors,objects}
}
