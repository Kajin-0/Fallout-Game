import assert from 'node:assert/strict'
import {seat} from '../../gen02/modular/native.mjs'

// CAVBRAC5 in KLARATCV is a cap across three full squares, drawn from
// the far side. It shares the front pin, never the back wall's collision.
// Take both mortises and the header from one observed support.
export function timber(g,batch){
  const {m,reg,proof}=g
  const source=batch.site('klaratcv')
  const find=(p,name)=>source.objects.find(o=>o.x===p.x&&o.y===p.y&&reg.get(o.proto)?.label===name)
  let parts
  for(const beam of source.objects.filter(o=>reg.get(o.proto)?.label==='CAVBRAC5')){
    const north={x:beam.x-3*84,y:beam.y-3*64}
    const post=find(north,'CA082'),foot=find(beam,'CA055')
    const next=find({x:north.x+42,y:north.y-32},'CA006')
    if(post&&next&&foot&&!beam.solid&&!beam.sight){
      parts={beam,post,foot,next}
      break
    }
  }
  assert(parts,'Unwitnessed beam seat')
  const at=new Map(proof.endpoints.map(a=>[a.at.join(),a]))
  const pieces=new Map(m.objects.map(o=>[o.id,o]))
  const pairs=[]
  for(const {width,rect:[u,v,w,h]}of proof.strokes.filter(a=>a.rect[2]>a.width)){
    if(width!==3||h!==width)continue
    const free=(x,y,state)=>[-1,0,1].every(i=>at.get([x+i,y].join())?.state===state)
    const targets=[]
    for(let x=u+1;x<u+w-1;x++)
      if(free(x,v,12)&&free(x,v+h,3))targets.push(x)
    if(!targets.length)continue
    const x=targets[targets.length>>1]
    const [post,mid]=at.get([x,v].join()).parts
    const [foot]=at.get([x,v+h].join()).parts
    const anchor=seat(m,[x,v+h],0,0)
    const installed=[]
    for(const [id,model]of [[post,parts.post],[mid,parts.next],[foot,parts.foot]]){
      const o=pieces.get(id)
      assert.equal(o.x-anchor.x,model.x-parts.beam.x)
      assert.equal(o.y-anchor.y,model.y-parts.beam.y)
      assert(o.solid===model.solid&&o.sight===model.sight,'Changed contact')
      installed.push({id,proto:model.proto,from:o.proto})
      o.proto=model.proto
    }
    const id='brace-'+x+'-'+(v+h)
    m.objects.push({id,proto:parts.beam.proto,...anchor,solid:false,sight:false})
    pairs.push({id,installed,source:source.id,span:h})
  }
  proof.braces=pairs
}
