import {version as network,draw as design} from '../../plan01/network.mjs'
import {design as parcel} from '../../loc02/architecture/program.mjs'
import {lay} from '../../plan01/masonry.mjs'
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {pair,detached,name} from '../../../mapper/environment/plan.mjs'
import {hash} from '../../gen01/stop.mjs'
import {seat} from './native.mjs'

export const version='gen02/bays-1'
const briefs={
  home:['common','sleep'],
  shop:['trade','stock'],
  workshop:['repair','parts','office'],
  compound:['intake','mess','sleep','stock']
}
export const studies=Object.keys(briefs)
export function draw(brief,seed){
  assert(Object.hasOwn(briefs,brief)&&Number.isSafeInteger(seed)&&seed>=0,'Unknown draw')
  const pick=(stream,n)=>parseInt(hash([version,brief,seed,stream]).slice(0,8),16)%n
  const depth={home:6,shop:5,workshop:7,compound:8}[brief]+pick('depth',2)
  const steps={home:[0,2],shop:[0,0],workshop:[0,1,2],compound:[0,seed%2,2,4]}[brief]
  let width=0
  const bays=briefs[brief].map((role,k)=>{
    const a=width,w=(k===0?6:4)+pick('span'+k,2),d=depth-steps[k]
    width+=w
    return {role,a,w,d,window:1+pick('light'+k,w-2),gate:k?3+2*pick('door'+k,d-3):3+2*pick('entry',w-2)}
  })
  return {version,brief,seed,width,height:depth,bays,ref:brief+' '+seed}
}
const edge=['JCD1002/sv-s408-406/1/-1','sv-s408-406/JCD1003/1/1',
  'JDD1002/sv-s860-850/0/1','sv-s860-850/JDD1003/0/1','CNI2007/JAS1000/1/-1',
  'JAS1000/CNI2007/1/1','CNI2018/JCS1001/1/-1','JDS1000/CNI2018/0/0']
export function stock(lib,name,bill,accept){
  const options=lib.parts.get(name)
  const rec=accept?options?.find(({o})=>accept(o)):options?.[0]
  assert(rec,'Missing donor '+name)
  const {o,source,part,ref,i,j}=rec
  bill[name]??={source,part,ref,i,j,count:0}
  bill[name].count++
  return structuredClone(o)
}
export function shell(lib,input,d,origin=[38,38]){
  const {reg}=lib.ctx
  assert.deepEqual(d,d.program?parcel(d.program,d.form,d.seed,d.attempt):
    d.version===network?design(d.brief,d.seed,d.attempt,d.lot):draw(d.brief,d.seed),'Unsupported course or transform')
  assert(origin.length===2&&origin.every(Number.isInteger),'Translation only')
  assert(detached(input)&&!input.objects.length&&!input.survey.pins.length&&!input.landscape&&
    !input.actors.length&&!input.exits.length,'Empty detached pad only')
  for(const k of edge)assert(lib.joins.has(k),'Unwitnessed join '+k)
  const m=structuredClone(input),bill={},[u,v]=origin,{width,height,bays}=d
  const i=m.landscapeInput||{}
  const protectedTiles=new Set([...(i.lock||[]),...(i.brushLocks||[]),...Object.keys(i.zones||{}),
    ...[m.spawn,...(i.keep||[]),...(i.routes||[]).flat(),...(i.sight||[]).flat(),...(i.work||[]),...(i.crossings||[])]
      .map(h=>W.address(m,W.hex(m,...h)))])
  const lot=[]
  for(let x=-1;x<=width+1;x++)for(let y=-2;y<=height+4;y++){
    const k=[u+x,v+y].join()
    assert(m.terrain[k]&&!protectedTiles.has(k)&&/^edg/.test(name(reg,m.terrain[k])),'Protected or missing substrate')
    lot.push(k)
  }
  const native=(i,j)=>seat(m,origin,i,j)
  const pin=(i,j)=>m.survey.pins.push(pair(W.hexAt(m,native(i,j))))
  const part=(label,i,j,cut=false,leaf=null)=>{
    const o=stock(lib,label,bill)
    assert(!o.fitting&&!o.scale&&!o.action&&!!o.door===!!leaf,'Invalid hardware')
    delete o.cutaway
    delete o.group
    if(cut&&!leaf){o.cutaway=true;o.group='unit'}
    if(leaf)assert(reg.has(reg.get(o.proto).opened),'Missing leaf state')
    m.objects.push({...o,...native(i,j),id:'unit-'+(leaf||[label.toLowerCase(),i,j+1].join('-'))})
  }
  if(d.version===network)return lay(d,{lib,m,bill,origin,stock,native,pin,part,lot})
  // Each bay owns its left junction. Alternate the horizontal header and hidden support.
  for(const [k,{role,a,w,d:depth,window,gate}] of bays.entries()){
    const x=2*a,y=2*depth
    part(k?'CNI2007':'CNI2008',x,0)
    pin(x,1)
    for(let j=2;j<2*(k?bays[k-1].d:depth);j++){
      if(k&&Math.abs(j-gate)<=1){
        part(['JDD1002','sv-s860-850','JDD1003'][j-gate+1],x,j,false,j===gate?'pass-'+k:null)
      }else part(j%2?'JDS1001':'JDS1000',x,j,!k||j>y)
    }
    if(!k)part('CORN000',0,y,true)
    else if(depth===bays[k-1].d)part('CNI2006',x,y,true)
    else{
      part('CNI2018',x,y,true)
      part('CNX2000',x,2*bays[k-1].d,true)
    }
    for(let t=1;t<2*w;t++){
      const odd=t%2,light=t-2*window
      part(light>=0&&light<3?'JAW100'+light:odd?'JAS1000':'JAS1001',x+t,-odd)
      if(odd)pin(x+t,0)
      if(!k&&Math.abs(t-gate)<=1){
        part(['JCD1002','sv-s408-406','JCD1003'][t-gate+1],t,y-odd,false,t===gate?'entry':null)
      }else{
        const glaze=k&&t>=3&&t<=6
        part(glaze?'JCW100'+(t-3):odd?'JCS1001':'JCS1000',x+t,y-odd,true)
        if(odd)pin(x+t,y)
      }
    }
    const wood=['common','sleep','office','mess'].includes(role)
    for(let z=0;z<w;z++)for(let r=0;r<depth;r++){
      const p=a+z
      const floor=wood?(r%2?'CRBM004':'CRBM007'):'CMT'+(1+z%2+2*(r%2))+'000'
      m.terrain[[u+p,v+r]]=stock(lib,floor,bill).proto
      const plank=d.brief==='home'||d.brief==='compound'&&k>1
      const cap=plank?(p%2?'PLK2000':'PLK1000'):
        z<3&&r<3?'RUF200'+(3*r+z):'RUF100'+(r%2)
      const o=stock(lib,cap,bill)
      m.objects.push({...o,...seat(m,origin,2*p,2*r,true),id:'unit-cap-'+p+'-'+r,group:'unit'})
    }
  }
  const right=width*2,last=bays.at(-1).d*2
  part('CNI1000',right,0)
  part('CNX2000',right,last,true)
  for(let t=1;t<last;t++)part(t%2?'JBS1000':'JBS1002',right,t)
  m.spawn=pair(W.hexAt(m,native(bays[0].gate,height*2+6)))
  return {m,bill,lot}
}
