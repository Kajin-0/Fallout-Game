import assert from 'node:assert/strict'
import {boundary,inside,draw,version} from '../../plan01/network.mjs'
import {uses,restricted} from '../../../mapper/loc02/programs.mjs'
import {sha} from '../inputs.mjs'

// Working objects are listed first. The palette is confined to the pinned
// P10 seat kit. None of these labels creates a service or a resident.
const equipment={
  bedding:['Bedroll','BED5','BOXES2','CHAR03'],
  kitchen:['Cookstove','SSTOVE2','TABLE7','CHAR03','BOKCAS6'],
  bedroom:['Bed','BED5','DRESR1','CHAR03'],
  bunks:['Bunks','BED5','BED6','BOXES4'],
  guest:['Guest bed','BED6','DRESR1','CHAR01'],
  lobby:['Mail table','TABLE7','BOKCAS3','CHAR03'],
  receiving:['Work table','TABLE6','BOXES1','CHAR03'],
  pantry:['Dry goods','BOXES2','BARREL3','BOKCAS6'],
  bar:['Bar counter','LTABLE2','BOKCAS3','CHAR01','CHAR03'],
  casks:['Barrel store','BARREL3','BOXES2','BARREL'],
  counter:['Counter','LTABLE2','LOCKER6','BOKCAS3','CHAR01'],
  stock:['Goods','BOXES1','BOXES2','BARREL3'],
  reception:['Guest ledger','DESK2','BOKCAS3','CHAR03'],
  linen:['Linen chest','DRESR1','BOXES1','CHAR03'],
  records:['Records desk','DESK1','BOKCAS6','CHAR03'],
  bench:['Repair bench','TBLMETL2','LOCKER6','BARREL','BOXES4'],
  parts:['Parts locker','LOCKER2','BOXES2','BARREL3'],
  office:['Desk','DESK1','BOKCAS6','CHAR03'],
  dispatch:['Dispatch desk','DESK2','BOXES2','CHAR01'],
  freight:['Consignment','BOXES4','BARREL3','BOXES2','BOXES1'],
  assay:['Ore table','TBLMETL2','BOXES4','CHAR03','BARREL'],
  triage:['Triage desk','DESK1','CHAR01','CHAR03','BOKCAS6'],
  drugs:['Medicine locker','LOCKER2','BOXES2','BOKCAS3'],
  ward:['Recovery cot','BED5','BED6','CHAR03'],
  intake:['Duty desk','DESK2','CHAR03','BOKCAS6'],
  evidence:['Evidence locker','LOCKER2','BOXES4','BOKCAS3'],
  watch:['Watch desk','DESK1','CHAR03','LOCKER6'],
  cell:['Cell bunk','BED5','CHAR03'],
  armory:['Armory locker','LOCKER2','BOXES4','BOXES2']
}
const designs={branch:'A',elbow:'B',recess:'C',court:'D'}
const range=n=>Array.from({length:n},(_,i)=>i)
const matrix=(w,h,seat)=>range(h).map(y=>range(w).map(x=>seat(x,y)))
const outside='street'
const style=r=>{
  const [label,...parts]=equipment[r]
  return {label,parts,examine:label+'. The contact surface is worn smooth.'}
}
// Secondary buildings use the same walls, native bay sizes and work proofs.
// No overnight capacity or public deliveries are implied by these services.
const catalog={...uses,
  // A small working front keeps the route to a private bed off the street.
  'clerk-quarters':['Clerk quarters',['wide','deep'],['records','bedroom']],
  'repair-quarters':['Mechanic quarters',['wide','deep'],['bench','bedroom']],
  'cook-quarters':['Cook quarters',['wide','deep'],['kitchen','bedroom']],
  cookhouse:['Cookhouse',['side','rear','wing'],['kitchen','pantry']],
  weighhouse:['Receiving office',['side','rear'],['receiving','records']],
  shed:['Tool shed',['single','notch'],['bench']],
  pantry:['Root store',['single','notch'],['pantry']],
  records:['Registry',['single','notch'],['records']],
  shopfloor:['Assembly room',['side','rear'],['bench','office']],
  depot:['Freight shed',['single','notch'],['freight']]
}
export function formFor(program,seed){
  assert(Object.hasOwn(catalog,program)&&Number.isInteger(seed)&&seed>=0&&seed<=0xffffffff,'Bad program or seed')
  const a=catalog[program][1]
  return a[seed%a.length]
}

// A layout can search its own partitions. Its immutable parameters (purpose,
// form and seed) cannot change. All solids are emitted by PLAN01 masonry.
export function design(program,form,seed,attempt=0){
  formFor(program,seed)
  const [title,forms,roles,delivery]=catalog[program]
  // Boarding rooms are an internal contract. The berth count belongs to
  // the signed form so a post-build bed or door change fails replay.
  const berths=program==='shack'&&typeof form==='string'&&/^crew-[1-7]$/.test(form)?Number(form.slice(-1)):0
  assert((forms.includes(form)||berths>0)&&Number.isInteger(attempt)&&attempt>=0&&attempt<16,'Incompatible envelope')
  const pick=(field,n)=>parseInt(sha(['parcel-1',seed,program,form,attempt,field]).slice(0,8),16)%n
  const w=(a,n)=>a+pick('width',n),h=(a,n)=>a+pick('depth',n)
  const [p,a,b]=roles,ref=title+' · '+seed
  let links=[[outside,p],...roles.slice(1).map(r=>[p,r])],rows
  if(berths){
    rows=matrix(w(berths>5?6:5,2),5,()=>p)
  }else if(form==='wide'){
    rows=matrix(6,5,i=>(i<3)===!!pick('hand',2)?p:a)
  }else if(form==='deep'){
    rows=matrix(5,6,(i,j)=>j<3?a:p)
  }else if(designs[form]){
    const source=draw(designs[form],seed,attempt)
    const role=r=>inside(r)?roles[source.bays.findIndex(e=>e.role===r)]:r
    rows=source.rows.map(row=>row.map(role))
    links=source.links.map(l=>l.map(role))
  }else if(form==='single'||form==='notch'){
    const x=w(5,4),y=h(5,4),u=2+pick('porch',x-4),v=2+pick('lean',y-4)
    rows=matrix(x,y,(i,j)=>form==='notch'&&i>=x-u&&j>=y-v?outside:p)
  }else if(form==='rear'){
    const depth=h(7,5),back=3+pick('stock',depth-6)
    rows=matrix(w(6,5),depth,(i,j)=>j<back?a:p)
  }else if(form==='side'||form==='wing'){
    const left=5+pick('spine',3),depth=h(6,4)
    const inset=form==='side'?0:1+pick('annex',depth-4)
    rows=matrix(left+w(4,3),depth,(i,j)=>i<left?p:j<depth-inset?a:outside)
  }else if(form==='fork'||form==='tee'){
    const left=5+pick('left',3),right=5+pick('right',3),depth=h(9,4),back=4+pick('partition',depth-8)
    const inset=form==='tee'
    const lo=inset?2+pick('inset',left-4):0,hi=left+right-(inset?2+pick('return',right-4):0)
    rows=matrix(left+right,depth,(i,j)=>j<back?i<left?a:b:i<lo||i>=hi?outside:p)
  }else{
    assert(['attached','stagger'].includes(form))
    const left=w(4,2),mid=5+pick('lobby',2),right=4+pick('right',2),depth=h(7,4)
    const step=form==='stagger',end=depth-(step?1+pick('cut',depth-5):0)
    const tail=depth-(step?1+pick('tail',depth-5):0)
    rows=matrix(left+mid+right,depth,(i,j)=>i<left?j<end?a:outside:i<left+mid?p:j<tail?b:outside)
  }
  if(delivery&&!links.some(([u,v])=>u===outside&&v===delivery))links.push([outside,delivery])
  const bays=roles.map(role=>{
    const cells=rows.flatMap((row,y)=>row.flatMap((r,x)=>r===role?[[x,y]]:[]))
    const X=cells.map(c=>c[0]),Y=cells.map(c=>c[1]),u=Math.min(...X),v=Math.min(...Y)
    assert(cells.length>=12,'Unusable room '+role)
    return {role,a:u,b:v,w:Math.max(...X)-u+1,d:Math.max(...Y)-v+1,area:cells.length,station:berths?{
      label:'Crew bed',examine:'A numbered frame and a thin blanket.',
      parts:[...range(berths).map(j=>(j+seed)%2?'BED5':'BED6'),'DRESR1']
    }:style(role)}
  })
  const d={version,brief:program,program,form,ref,seed,attempt,width:rows[0].length,height:rows.length,
    area:bays.reduce((n,r)=>n+r.area,0),bays,rows,links,court:form==='court'}
  const {edges,nodes}=boundary(d)
  const bare=k=>['EW','NS'].includes(nodes.get(k))
  const claimed=new Set()
  d.gates=links.map(([from,to],i)=>{
    const service=from===outside&&i!==0
    const id=i===0?'entry':service?'service':'pass-'+i
    // A ring court puts linen at the street corner. Its loading door
    // opens on a second frontage, clear of the intake and guest wing.
    const face=service&&!d.court?0:d.height
    const options=edges.filter(e=>e.roles.includes(from)&&e.roles.includes(to)&&bare(e.a)&&bare(e.b)&&
      !claimed.has(e.a)&&!claimed.has(e.b)&&(from!==outside||e.axis==='H'&&e.y===face))
    assert(options.length,'No free jamb span '+from+'/'+to)
    const {x,y,axis,a,b}=options[pick(id,options.length)]
    claimed.add(a);claimed.add(b)
    return {id,from,to,x,y,axis,access:service?'delivery':to===restricted[program]?'staff':
      ['bedroom','bunks','guest'].includes(to)?'private':from===outside?'public':'internal'}
  })
  return d
}
