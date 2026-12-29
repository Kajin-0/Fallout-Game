import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {roadPages} from './road_models.mjs'

// Exercise the packed delivery manifest without shipping the private pixels.
const files=process.argv[2]
if(!files)throw Error('Supply the private completion pages directory')
const read=f=>JSON.parse(readFileSync(files+'/'+f))
const banks=read('manifest.json')
const dog={skin:'Dog',roadDog:true},rat={skin:'Rat'},gecko={skin:'Gecko'}
const held=[]
const g={drawImage:(page,...args)=>held.push([page.src,...args])}
for(const lost of [false,true]){
  const pages=roadPages(banks,async src=>{
    if(lost&&['115-3.webp','104-1.webp','120-0.webp'].includes(src))throw Error('Absent')
    return {src,naturalWidth:4096,naturalHeight:4096}
  })
  const commit=await pages.prepare([dog,rat,gecko])
  assert.deepEqual(pages.stats().actors,[])
  commit()
  const pose=(t,a,rear=false)=>{
    held.length=0
    return pages.response(t,1,0,0,g,a,false,()=>rear)
  }
  for(let dir=0;dir<6;dir++){
    for(const [base,n,side,sid] of [[dog,10,false,104],[dog,9,true,104],[rat,5,false,120],[rat,5,true,120]]){
      const t={...base,dir,prone:true,faceDown:side}
      const a={attacker:t,kind:'npcStand',span:1}
      for(let i=0;i<=n;i++){
        a.t=i/n
        assert(pose(t,a))
        assert.equal(held.length,lost?1:2)
        assert.equal(held.at(-1)[0],lost?sid+'-recover.webp':sid+(sid===104?'-1':'-0')+'.webp')
      }
    }
    const q={...dog,dir,hitT:.15}
    assert(pose(q,null,true))
    const rear=held.at(-1)
    assert(pose(q,null,false))
    assert.notDeepEqual(held.at(-1),rear)
    assert(!pose({...q,roadDog:false},null))
    const dead={...dog,dir,dead:true,faceDown:true}
    assert(pose(dead,null))
    assert(!pose({...dead,terminalPose:'Chopped'},null))
    assert(!pose({...dead,faceDown:false},null))
    for(const [key,n] of [['fallFront',3],['riseFront',12],['downFront',1]]){
      for(let i=0;i<n;i++)
        assert.equal(pages.draw({...gecko,dir},key,i,1,0,0,g,null),!lost)
    }
    assert(pages.draw({...gecko,dir},'idle',0,1,0,0,g,null))
  }
}
console.log('Ground controls, both impact sides, protected roles and per-page loss OK')
