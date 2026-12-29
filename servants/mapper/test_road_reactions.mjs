import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {runInNewContext} from 'node:vm'
import {selectPose,frame} from './sheets.mjs'

const src=readFileSync(new URL('../engine/modules.js',import.meta.url),'utf8')
const contact=src.slice(src.indexOf('function counterReaction('),src.indexOf('function advanceEnemyQueue('))
const observer={x:0,y:0}
let calls=0
const hit=runInNewContext(contact+'\nroadImpact',{
  player:observer,toward:x=>x-1,maleMotion:{settle:()=>calls++}
})
const pairs=['SuperMutant','MutantLeather','Ghoul','GlowingGhoul','Brahmin','Gecko','Deathclaw']
for(const skin of pairs)for(let dir=0;dir<6;dir++)for(let rel=0;rel<6;rel++){
  const other={x:(dir+rel)%6+1,y:0},t={skin,dir,x:0,y:0}
  const rear=[2,3,4].includes(rel)
  hit.flash(t,other)
  assert.equal(t.hitT,.28)
  assert.equal(t.faceDown,undefined)
  observer.x=(other.x+2)%6+1
  assert.equal(hit.rear(t),rear)
  hit.settle(t,other)
  assert.equal(t.downDir,dir)
  assert.equal(t.faceDown,rear)
  t.prone=true
  hit.settle(t,observer)
  assert.equal(t.faceDown,rear)
  hit.flash(t,observer)
  assert.equal(hit.rear(t),!rear)
}
assert.equal(calls,pairs.length*72)
for(const skin of ['VaultFemale','Vault13Female','Vault','FireGecko','Child']){
  const t={skin,x:1,y:2}
  hit.settle(t,observer)
  assert.equal(t.faceDown,undefined)
}
for(const skin of ['SuperMutant','MutantLeather'])for(let d=0;d<6;d++){
  const t={skin,weapon:'rocketLauncher',dir:d}
  const shot={attacker:t,weapon:t.weapon,kind:'npcShoot',wind:.32,span:.88}
  const clips={}
  for(const [name,n] of [['Shot',5],['Launch',8],['Shot2',6]])
    clips[name]=[0,n,name==='Launch'?2:null,Array.from({length:n*6},(_,i)=>[i])]
  const groups={Body:{clips:{}},Rocket:{clips}}
  const seen=new Set()
  for(let ms=0;ms<=880;ms++){
    shot.t=ms/1000
    const [g,name,u]=selectPose(t,shot,groups,0,false)
    const f=frame(groups[g],name,d,u)
    assert.equal(f.cell[0],d*clips[name][1]+f.key)
    if(ms===320)assert.deepEqual([name,f.key],['Launch',2])
    if(ms<320&&name==='Launch')assert(f.key<2)
    seen.add(name+f.key)
  }
  assert.equal(seen.size,19)
}
console.log('Impact orientation, preserved landings, launcher order and cue OK')

const wrapped={clips:{Rise:[7,9,null,Array.from({length:55},(_,i)=>[i]),[0,9,18,28,37,46,55]]}}
let ordinal=0
for(const [dir,n] of [9,9,10,9,9,9].entries()){
  for(let k=0;k<n;k++)
    assert.equal(frame(wrapped,'Rise',dir,(k+.5)/n).cell[0],ordinal++)
  assert.equal(frame(wrapped,'Rise',dir,1).cell[0],ordinal-1)
}
assert.equal(ordinal,55)
console.log('All wrapped Brahmin keys and endpoint clamps OK')
