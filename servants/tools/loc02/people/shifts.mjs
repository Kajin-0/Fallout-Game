import assert from 'node:assert/strict'
import {currentShift} from '../../../mapper/rotations.mjs'

// Stable company rolls. Ordinary names chosen from the checked historical
// sample. Work titles live on the role field. The same crew can be followed
// across a repair, refit or new season without depending on placement order.
const rolls={
  caravan:['Sergio','Hilda','Leroy','Lucia'],
  saloon:['Nadine','Jasper','Elvin'],
  clinic:['Octavia','Etta','Blair'],
  repair:['Gladys','Emory','Miguel','Vincent'],
  cut:['Simon','Alene','Pablo','Sterling'],
  scales:['Melinda','Odelia','Carlton'],
  store:['Noreen','Enrique'],
  sheriff:['Virgil','Rosalinda','Bridget','Isidro'],
  lodging:['Adell','Constance','Arthur'],
  house:['Daisy','Benton','Everett'],
  salvage:['Roxanna','Darcy','Clayton','Harmon','Jillian']
}
const women=new Set('Hilda Lucia Nadine Octavia Etta Gladys Alene Melinda Odelia Noreen Rosalinda Bridget Adell Constance Daisy Roxanna Darcy Jillian'.split(' '))

export function identify(job,rng,entry,layout){
  const name=entry?.name??rolls[job.lot]?.[job.order]
  assert(name,'Missing approved roster entry for '+job.id)
  const patrol=job.role==='watch'
  const trade=['trade','food'].includes(job.service)
  const manual=['bench','delivery','receiving','yard'].includes(job.role)
  // Assign a registered floor key to every sleeping worker. The legacy
  // skirt and vest walks have no matching rest phase on the installed bank.
  const options=(entry?.female??women.has(name))?patrol?['LongHairJacket']:['Vault13Female','LongHairJacket']:
    patrol?['Metal','Leather']:manual?['Peasant','PrimitiveMale','Jacket']:['Jacket','Peasant']
  const female=entry?.female??women.has(name)
  // Keep sleepers on registered floor poses. Dispatch, food and repair
  // work have different clothing requirements from haulage or patrol.
  const wardrobe=!layout||patrol?options:female?
    (manual||job.service==='care'?['Vault13Female','LongHairJacket']:['LongHairJacket','Vault13Female']):
    job.role==='bench'?['Leather','Jacket','Peasant']:
    manual?['PrimitiveMale','Peasant','Jacket']:trade?['Jacket','Leather']:['Jacket','Peasant','Leather']
  const skin=wardrobe[rng.get('outfit/'+job.id)%wardrobe.length]
  const faction=entry?.faction||(patrol||job.lot==='sheriff'?'watch':
    ['cut','scales','repair'].includes(job.lot)?'union':
    ['saloon','store','caravan'].includes(job.lot)?'factors':'residents')
  const workPlan={post:job.post,bed:job.bed.id,...(job.service&&job.service!=='relief'&&{service:job.service})}
  return {id:job.id,name,role:job.title,skin,ai:patrol?'guard':trade?'merchant':'idle',faction,workPlan,
    examine:job.title+' at '+job.lot+'.'}
}

export function schedule(job,stagger){
  const shifts=[]
  function at(minute,kind,cell,line){
    shifts.push({at:minute,kind,...(cell&&{cell}),...(line&&{line})})
  }
  const {bed,position,meal,role,round,service}=job
  // A watch desk inside a guard post has a fixed public side. Only the
  // outdoor watch has surveyed patrol stops.
  if(role==='watch'&&job.patrol){
    if(service==='relief'){
      at(360,'sleep',bed.cell)
      at(1020,'meal',meal)
      at(1080,'work',position)
      at(1200,'patrol')
      at(1320,'work',position)
      at(100,'patrol')
      at(220,'work',position)
    }else{
      at(305+stagger,'meal',meal)
      at(360,'work',position)
      at(525,'patrol')
      at(580,'work',position)
      at(830,'patrol')
      at(940,'work',position)
      at(1080,'home',bed.cell)
      at(1270,'sleep',bed.cell)
    }
  }else{
    const late=job.lot==='saloon'
    const start=(late?510:385)+stagger
    const lunch=(late?945:715)+stagger
    // The first jobs are receiving and loading. Stores open when the clerk
    // actually reaches the desk. The meal break shuts all paid operations.
    at(start,'work',position)
    if(round){
      at(start+75,'shop',round)
      at(start+120,'work',position)
      at(lunch+150,'shop',round)
      at(lunch+205,'work',position)
    }
    at(lunch,'meal',meal)
    at(lunch+55,'work',position)
    at((late?1290:1030)+stagger,'home',bed.cell)
    at((late?1370:1270)+stagger,'sleep',bed.cell)
  }
  for(const s of shifts){
    if(s.kind==='sleep')s.dir=bed.dir
    if(s.kind==='work'&&job.facing!=null)s.dir=job.facing
  }
  return shifts.sort((a,b)=>a.at-b.at)
}

// A work slot and a bed are independent resources. Test the cyclic day at
// every change point, not just at the exported clock hour.
export function reservations(actors){
  const ids=new Set(),beds=new Set(),names=new Set(),cuts=new Set([0])
  for(const a of actors){
    assert(!ids.has(a.id)&&!names.has(a.name),'Duplicate identity '+a.id)
    ids.add(a.id);names.add(a.name)
    if(a.workPlan.bed){
      assert(!beds.has(a.workPlan.bed),'Shared bed '+a.workPlan.bed)
      beds.add(a.workPlan.bed)
    }
    assert(a.shifts.length&&a.shifts.every((s,i)=>!i||s.at>a.shifts[i-1].at),'Invalid roster '+a.id)
    for(const s of a.shifts)cuts.add(s.at)
  }
  for(const time of cuts){
    const occupied=new Set(),jobs=new Set()
    for(const a of actors){
      const s=currentShift(a,time)
      for(const h of s.kind==='patrol'?a.patrol:[s.cell]){
        assert(h&&!occupied.has(String(h)),'Simultaneous claims at '+time+' on '+h)
        occupied.add(String(h))
      }
      if(s.kind==='work'){
        assert(!jobs.has(a.workPlan.post),'Overlapping watch at '+time)
        jobs.add(a.workPlan.post)
      }
    }
  }
  return {changes:cuts.size,beds:beds.size,posts:new Set(actors.map(a=>a.workPlan.post)).size}
}
