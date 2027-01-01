import assert from 'node:assert/strict'
import * as W from '../../mapper/world.mjs'
import {pair} from '../../mapper/environment/plan.mjs'
import {seat} from '../gen02/modular/native.mjs'
import {boundary,inside,role} from './network.mjs'

// Endpoints own returns. A shared course is emitted once, even if two
// rooms abut. A vertical T is a straight piece with a co-seated return.
const corners={
  ES:['CNI2008'],SW:['CNI1000'],EN:['CORN000'],NW:['CNX2000'],
  ESW:['CNI2007'],ENW:['CNI2006'],
  ENS:['CNI2010','CNI2020'],NSW:['JDS1000','CNI2018']
}
export function lay(d,{lib,m,bill,origin,stock,native,pin,part,lot}){
  const {nodes,edges}=boundary(d),jamb=new Map(),front=new Map()
  for(const key of ['JDS1000/CNI2018/0/0','CNI2010/CNI2020/0/0','CNI2007/JAS1000/1/-1',
    'CNI2006/JCS1001/1/-1'])assert(lib.joins.has(key),'Missing native pairing '+key)
  const gates=[...d.gates],glazing=new Map()
  // A yard belongs to the same building. JBS starts at its anchor and
  // projects right. The JDD door frame projects left, like the JDS course
  // at the inn. Keep that register all the way to the two returns.
  const courtWall=(x,y)=>role(d,x,y)==='court'&&inside(role(d,x-1,y))
  if(d.court)for(const key of ['JDS1000/JDD1002/0/1','JDD1003/JDS1000/0/1'])
    assert(lib.joins.has(key),'Missing courtyard door join '+key)
  // Native three-piece rear lights, clear of returns and service jambs.
  for(const bay of d.bays){
    const clear=x=>nodes.get([x,0].join())==='EW'&&role(d,x,0)===bay.role&&
      !gates.some(g=>!g.y&&[g.x,g.x+1].includes(x))
    for(let x=1;x<d.width-1;x++)if(clear(x)&&clear(x+1)){
      for(let t=0;t<3;t++)glazing.set(x*2+t,'JAW100'+t)
      break
    }
  }
  const lights=new Map()
  for(const bay of d.bays){
    const y=bay.b+bay.d
    for(let x=bay.a+1;x+2<=bay.a+bay.w;x++){
      if(![x,x+1].every(k=>role(d,k,y-1)===bay.role&&role(d,k,y)==='street'&&
         nodes.get([k,y].join())==='EW'&&!gates.some(g=>g.y===y&&Math.abs(g.x-k)<=1)))continue
      for(let t=0;t<4;t++)lights.set([2*x-1+t,2*y].join(),'JCW100'+t)
      break
    }
  }
  for(const {x,y,axis,a,b,roles} of edges){
    const h=axis==='H',i=2*x+Number(h),j=2*y-Number(h)+Number(!h)
    const g=gates.find(p=>p.x===x&&p.y===y&&p.axis===axis)
    const cut=!inside(roles[h?1:0])
    for(const k of [a,b])if(cut)front.set(k,true)
    if(g){
      const code=h?'JCD':'JDD'
      assert(!jamb.has(a)&&!jamb.has(b),'Touching jambs')
      jamb.set(a,code+'1002')
      jamb.set(b,code+'1003')
      part(h?'sv-s408-406':'sv-s860-850',i,j,false,g.id)
    }else if(h){
      part(lights.get([i,2*y].join())||!y&&glazing.get(i)||(!inside(roles[0])?'JAS1000':'JCS1001'),i,j,cut)
      pin(i,j+1)
    }else if(['ES','ESW'].includes(nodes.get(a))&&inside(roles[1])){
      // A left-bearing course reaches back across this hidden stop.
      // A right-bearing JBS course instead needs its first visible half.
      pin(i,j)
    }else part(courtWall(x,y)?'JDS1000':!inside(roles[1])?'JBS1000':'JDS1001',i,j,cut)
  }
  for(const [k,s] of nodes){
    const [x,y]=k.split(',').map(Number)
    const labels=jamb.has(k)?[jamb.get(k)]:s==='EW'?[lights.get([2*x,2*y].join())||!y&&glazing.get(x*2)||(inside(role(d,x,y-1))?'JCS1000':'JAS1001')]:
      s==='NS'?[courtWall(x,y)?'JDS1001':inside(role(d,x,y))?'JDS1000':'JBS1002']:corners[s]
    assert(labels,'Unsupported junction '+s)
    for(const label of labels)part(label,2*x,2*y,!jamb.has(k)&&front.has(k))
  }
  for(const [y,row] of d.rows.entries())for(const [x,r] of row.entries()){
    if(!inside(r))continue
    const timber=['common','mess','office','sleep'].includes(r)
    const floor=timber?y%2?'CRBM004':'CRBM007':'CMT'+(1+x%2+2*(y%2))+'000'
    m.terrain[[origin[0]+x,origin[1]+y]]=stock(lib,floor,bill).proto
    const cap=timber?x%2?'PLK2000':'PLK1000':x<3&&y<3?'RUF200'+(3*y+x):'RUF100'+y%2
    const o=stock(lib,cap,bill)
    m.objects.push({...o,...seat(m,origin,2*x,2*y,true),id:'unit-cap-'+x+'-'+y,group:'unit'})
  }
  m.spawn=pair(W.hexAt(m,native(d.gates[0].x*2+1,d.height*2+6)))
  return {m,bill,lot}
}
