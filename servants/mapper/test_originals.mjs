// Optional argument points to the private originals directory.
import assert from 'node:assert/strict'
import {originalRoster} from './original_roster.mjs'
import {existsSync,readFileSync,statSync} from 'node:fs'
import {facing,frame,weaponClass,selectPose,originalCast} from './sheets.mjs'
const sheets=JSON.parse(readFileSync(new URL('../tools/updates/originals.json',import.meta.url)))
assert.equal(Object.keys(sheets).length,45)
assert.equal(new Set(Object.values(sheets).map(r=>r[0])).size,44)
assert.equal(sheets[135][0],sheets[136][0])
assert.equal(sheets[113][2]['Heavy/Flame'][5],29)
assert.equal(sheets[104][2].Punch[5],11)
assert.deepEqual(facing,['NE','E','SE','SW','W','NW'])
assert.equal(weaponClass('combatShotgun'),weaponClass('laserRifle'))
assert.equal(weaponClass('m60'),weaponClass('flamer'))
assert.notEqual(weaponClass('m60'),weaponClass('vindicatorMinigun'))
const gen=(n,k)=>[0,n,k,Array.from({length:6*n},(_,i)=>[0,i,0,1,1,0,1])]
const body={clips:{Idle:gen(2),Down:gen(1),Punch:gen(11,5)},pages:['test']}
const groups={Body:body}
for(let dir=0;dir<6;dir++)for(const [name,[,count]] of Object.entries(body.clips)){
  for(const u of [-1,0,.25,.99,1,2]){
    const f=frame(body,name,dir,u)
    assert.equal(Math.floor(f.cell[1]/count),dir)
  }
}
const t={skin:'Test',dir:2},a={kind:'npcPunch',attacker:t,t:.26,wind:.26,span:.76}
const [g,k,u]=selectPose(t,a,groups,0,false)
assert.equal(frame(groups[g],k,t.dir,u).key,5)
const profiles={Test:{id:1},TestB:{id:1}}
const clock={time:()=>0,reduced:()=>false,action:()=>a,height:()=>62}
const cast=originalCast(profiles,clock,4)
globalThis.fetch=async()=>({ok:true,json:()=>({groups,id:1,order:facing})})
globalThis.Image=class{naturalWidth=1;naturalHeight=1;async decode(){}}
await cast.prepare([t])
assert.equal(cast.sample(t).key,5)
body.clips.Hit=gen(4)
body.clips.RearHit=gen(5)
clock.rear=actor=>actor.dir===5
assert.equal(cast.sample({...t,hitT:.2}).name,'Hit')
assert.equal(cast.sample({...t,dir:5,hitT:.2}).name,'RearHit')
delete body.clips.RearHit
assert.equal(cast.sample({...t,dir:5,hitT:.2}).name,'Hit')
delete body.clips.Punch
assert.equal(cast.sample(t).name,'Idle')
assert.equal(cast.sample({...t,dead:true,fallT:.1}).name,'Down')
const landed=await cast.prepare([{skin:'TestB'}],true)
assert(cast.sample(t))
landed()
assert.deepEqual(cast.stats().groups,['TestB/Body'])
console.log('PASS identity, order, contact clock, missing poses, clipping and eviction')
if(process.argv[2]){
  const root=process.argv[2]
  let poses=0,actions=0,actors=0,pages=0
  for(const [id,[,skin,blocks]] of Object.entries(sheets)){
    if(!skin)continue
    // The source catalog includes additional bodies absent from M01.
    // Require every registered strip and inspect any extra sheets supplied.
    const path=root+'/'+skin+'.json'
    if(!Object.hasOwn(originalRoster,skin)&&!existsSync(path))continue
    const meta=JSON.parse(readFileSync(path))
    assert.equal(meta.id,+id)
    assert.deepEqual(meta.order,facing)
    actors++
    for(const [key,group] of Object.entries(meta.groups)){
      for(const p of group.pages){
        assert.ok(statSync(root+'/'+p).size>0)
        pages++
      }
      if(skin==='RoadLocal'&&key==='Body')
        assert.deepEqual(Object.keys(group.clips).sort(),Object.keys(blocks).sort())
      for(const [name,[block,n,cue,frames,edges]] of Object.entries(group.clips)){
        const record=blocks[(key==='Body'?'':key+'/')+name]
        // A08 added the wrapped Brahmin recovery after the source inventory.
        if(+id===102&&key==='Body'&&name==='Rise'){
          assert.deepEqual([block,n,edges],[7,9,[0,9,18,28,37,46,55]])
          assert.equal(frames.length,55)
        }else{
          assert.equal(record[0],block)
          assert.equal(record[5],n)
          assert.equal(frames.length,n*6)
        }
        assert.ok(cue===null||cue>=0&&cue<n)
        actions++
        for(let j=0;j<frames.length;j++){
          const [p,x,y,w,h,ox,oy]=frames[j]
          assert.ok(group.pages[p]&&x>0&&y>0&&w>0&&h>0&&x+w<2048&&y+h<2048)
          assert.ok(Number.isFinite(ox)&&Number.isFinite(oy))
          const d=edges?edges.findIndex(end=>end>j)-1:Math.floor(j/n)
          const offset=edges?edges[d]:d*n
          const count=edges?edges[d+1]-offset:n
          assert.equal(frame(group,name,d,(j-offset+.5)/count).cell,frames[j])
          poses++
        }
      }
    }
  }
  console.log('PASS private directional poses',{actors,actions,pages,poses})
}
