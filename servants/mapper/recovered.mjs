// Source selectors, not scene data. Re-read the installed, unbound floor.
// A hex may own more than one image (mirror and bowl, pipe and dirt).
import * as W from './world.mjs'
import {capture} from './construction.mjs'

const run=(first,length,stride=1)=>Array.from({length},(_,i)=>first+i*stride)
function reference(id,name,kind,site,origin,support,pins,count,roof){
  return {id:'study-'+id,name,kind,site,origin,support,pins,count,roof,level:0}
}
const court='vctyctyd'
export const studies=[
  reference('clinic','Ward bed row','Medical',court,'Courtyard clinic',
    'Four beds. Keep the open long side clear for treatment.',run(13085,4,800),4),
  reference('bath','Sink, mirror and toilet','Sanitary','vctydwtn','Downtown residential bay',
    'Civic backing included. The mirror shares the sink pin. Join to a partition on the open side.',
    [...run(9874,6),10076,10077],9),
  reference('line','Return main and louvres','Industrial','gecktunl','Gecko tunnels',
    'Both elbows close against a backing wall. Leave the valve aisle free.',
    [...run(13885,9),...run(14085,9)],20),
  reference('bed','Bed, dresser and pot','Residential','gecksetl','Gecko settlement',
    'Place in the far corner. Keep the near side clear.',[20522,20719,20519],3),
  reference('tap','Three seats and table','Commercial',court,'Courtyard bar',
    'Keep the empty serving side facing the aisle.',[18072,18272,18274,18472],4),
  reference('office','Clerk desk and chair','Government','vctycocl','Council offices',
    'Keep the chair side free for staff. No inventory travels with the desk.',[26125,26127],2),
  reference('riser','Field riser and soil collar','Exterior',court,'Courtyard field edge',
    'Stand on bare earth. Both pieces use the same pin.',[16250],2),
  reference('post','Timber post with fitted door','Architecture',court,'Courtyard field post',
    'Enclosed booth with desk, chair, door, floor and roof. Keep the approach free.',
    [...run(18310,7),...run(18510,4,200),...run(18716,4,200),...run(19510,7),18911,18913],39,'eave-42-45')
]

// Old map indices count west. Test the absolute pin before resolving any
// members to avoid pulling nearby containers or joining a different layer.
export function surveyPin(hex){
  const east=199-hex%200,u=east>>1,row=Math.floor(hex/200)
  return [411+126*u+84*(east&1)+42*row,3584+32*(row-u)]
}
export function recover(study,map,reg){
  if(map?.survey?.source!==study.site||map.elevation!==study.level||map.district)return
  const pins=new Set(study.pins.map(i=>surveyPin(i).join()))
  const source=map.objects.filter(o=>study.roof&&o.group===study.roof&&o.id.startsWith('cap-')||
    o.id.startsWith('survey-')&&pins.has([o.x,o.y].join()))
  if(source.length!==study.count||source.some(o=>!reg.get(o.proto)?.survey))return
  const objects=source.map((src,i)=>{
    const {proto,x,y}=src
    const o={id:'part-'+(i+1),proto,x,y}
    for(const field of ['offset','multiHex','solid','sight','depth','pivot','foot','slope','scale']){
      if(Object.hasOwn(src,field))o[field]=structuredClone(src[field])
    }
    if(src.door)o.door={open:!!src.door.open}
    if(study.roof&&reg.get(proto).layer!=='props')o.group='hut'
    return o
  })
  if(objects.some(o=>o.door&&!reg.has(W.leafId(o,reg.get(o.proto)))))return
  const d=capture(map,objects,study.id,study.name,!!study.roof,reg)
  // Only a native yard needs additional joins. Its movement lattice does
  // not coincide with the scaled wall pins. Do not resample the survey.
  if(study.roof){
    const wall=[...run(18310,7),...run(18716,4,200),...run(19510,7).reverse(),...run(18510,4,200).reverse()]
    const index=wall.map(hex=>{
      const [x,y]=surveyPin(hex)
      return source.findIndex(o=>o.x===x&&o.y===y&&reg.get(o.proto).layer==='walls')
    })
    if(index.includes(-1))return
    d.perimeter=index
  }
  if(study.roof&&(d.floor.length!==15||d.floor.some(t=>!reg.has(t[2]))))return
  return {...d,study,family:study.kind+' · '+study.origin}
}

// One pending read per installed floor. Retain only the small clean templates.
export async function examples(reg,load){
  const sets=[],missing=[]
  for(const site of new Set(studies.map(s=>s.site))){
    let maps
    try{({maps}=await load(site))}catch{maps=[]}
    for(const s of studies.filter(s=>s.site===site)){
      const d=recover(s,maps?.find(m=>m.elevation===s.level),reg)
      if(d)sets.push(d)
      else missing.push(s.name)
    }
  }
  return {sets,missing}
}
