import test from 'node:test'
import assert from 'node:assert/strict'
import {restoredCast} from './restored.mjs'

const img={naturalWidth:140,naturalHeight:64}
function sheet(sid,group,name) {
  const frames=Array.from({length:6},(_,d)=>Array.from({length:d===2?10:9},(_,i)=>[11*i,d*10,10,10,4,8]))
  return {sid,group,name,frames,page:name,width:140,height:64}
}
const output=[],ctx={drawImage:(...args)=>output.push(args)}
const actor={skin:'Brahmin'}
const herd={Brahmin:[sheet(102,'Body','Rise')]}
test('only a confirmed landing changes a pin, even across a blocked departure',async()=>{
  let decodes=0
  const view=restoredCast(herd,async()=>{decodes++;return img})
  const draw=(d,i)=>view.draw(actor,'Body','Rise',d,i,2,50,100,ctx)
  const commit=await view.prepare([actor,actor])
  assert.equal(draw(0,0),false)
  commit()
  assert.equal(draw(2,9),true)
  assert.deepEqual(output.at(-1),[img,99,20,10,10,46,92,10,10])
  for(let d=0;d<6;d++){
    assert.equal(draw(d,8),true)
    assert.equal(draw(d,9),d===2)
  }
  const leave=await view.prepare([])
  assert.ok(draw(0,0))
  leave()
  assert.equal(draw(0,0),false)
  ;(await view.prepare([actor]))()
  assert.equal(decodes,1)
})
test('broken optional discharge keeps the whole gesture on the original',async()=>{
  const t=Object.freeze({skin:'SuperMutant',weapon:'m60'})
  const bank=['Shot','Burst','Shot2','Idle'].map(name=>sheet(109,'Heavy',name))
  const view=restoredCast({SuperMutant:bank},async n=>{if(n==='Burst')throw Error();return img})
  ;(await view.prepare([t]))()
  assert.deepEqual(view.active(),['SuperMutant/Heavy/Idle'])
  for(const name of ['Shot','Burst','Shot2'])assert.equal(view.draw(t,'Heavy',name,2,0,1,2,5,ctx),false)
})
test('no borrowing bodies or weapon groups, malformed bounds fail closed',async()=>{
  const bank={...herd,Ghoul:[sheet(116,'Body','Walk'),sheet(105,'Knife','Slash')],
    GlowingGhoul:[sheet(105,'Body','Walk')],MutantLeather:[sheet(109,'Body','Idle')]}
  const view=restoredCast(bank,async()=>({...img,naturalHeight:1}))
  ;(await view.prepare(Object.keys(bank).map(skin=>({skin}))))()
  assert.deepEqual(view.active(),[])
})
test('a juvenile uses its supplied scale with identical source cells',async()=>{
  const t={skin:'Deathclaw'}
  const view=restoredCast({Deathclaw:[sheet(100,'Body','rear')]},async()=>img)
  ;(await view.prepare([t]))()
  for(const k of [1,.6]){
    assert.ok(view.draw(t,'Body','rear',4,5,k,0,0,ctx))
    assert.equal(output.at(-1).at(-1),5*k)
  }
})
