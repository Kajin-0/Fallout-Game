// Source selectors, not scene data. Re-read the installed, unbound floor.
// A hex may own more than one image (mirror and bowl, pipe and dirt).
import * as W from './world.mjs'
import {capture} from './construction.mjs'

const run=(first,length,stride=1)=>Array.from({length},(_,i)=>first+i*stride)
const legacyParts={
  bed:['sv-i20-68','sv-s374-372','sv-s690-680'],
  line:['sv-s1193-1182','sv-w257-666','sv-w261-670','sv-w580-56','sv-w581-57','sv-w586-61','sv-w595-70'],
  office:['sv-i102-187','sv-s674-664'],
  clinic:['sv-s287-37'],
  tap:['sv-s244-4','sv-s673-663','sv-s676-666','sv-s680-670'],
  riser:['sv-s433-422','sv-s434-423-g'],
  post:['sv-i19-67','sv-r1393','sv-r1395','sv-r279','sv-r280','sv-r281','sv-r283','sv-r287','sv-r289','sv-r290','sv-r291','sv-r292','sv-s408-406','sv-s62-235','sv-w217-138','sv-w226-367','sv-w248-139','sv-w250-734','sv-w375-129','sv-w376-130','sv-w384-120','sv-w386-250','sv-w393-742','sv-w394-743','sv-w396-97','sv-w413-114','sv-w414-115'],
  bath:['sv-s624-614','sv-s628-618','sv-s629-619','sv-w879-879','sv-w880-880','sv-w881-881','sv-w882-882','sv-w883-883','sv-w884-884']
}
function reference(id,name,kind,site,origin,support,pins,count,roof){
  return {id:'study-'+id,pieces:legacyParts[id],name,kind,site,origin,support,pins,count,roof,level:0}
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
// Pin ranges are often shared with incidental litter or another fixture.
// An optional member list disambiguates them. Never copy those record IDs
// into the project. Reject incomplete groups, even on a matching floor.
function roofMember(study,o){
  if(!study.roof||o.group!==study.roof||!o.id.startsWith('cap-'))return false
  // A connected eave sometimes covers the entire block. Take only the
  // complete squares enclosed by the walls of this room.
  if(!study.clip)return true
  const [l,t,r,b]=study.clip,i=Number(o.id.slice(4))
  return i%100>=l&&i%100<r&&Math.floor(i/100)>=t&&Math.floor(i/100)<b
}
export function selectSource(study,map){
  const pins=new Set(study.pins.map(i=>surveyPin(i).join()))
  const ids=study.members&&new Set(study.members.map(n=>'survey-'+n))
  return map.objects.filter(o=>roofMember(study,o)||
    o.id.startsWith('survey-')&&(!ids||ids.has(o.id))&&pins.has([o.x,o.y].join()))
}

export function recover(study,map,reg){
  if(map?.survey?.source!==study.site||map.elevation!==study.level||map.district)return
  const source=selectSource(study,map)
  if(source.length!==study.count||!matches(study,source)||source.some(o=>!reg.get(o.proto)?.survey))return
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
  if(study.roof||study.ring||study.edge){
    const wall=study.ring||study.edge?.filter(i=>{
      const [x,y]=surveyPin(i)
      return source.some(o=>o.x===x&&o.y===y&&reg.get(o.proto).layer==="walls")
    })||[...run(18310,7),...run(18716,4,200),...run(19510,7).reverse(),...run(18510,4,200).reverse()]
    const index=wall.map(hex=>{
      const [x,y]=surveyPin(hex)
      return source.findIndex(o=>o.x===x&&o.y===y&&reg.get(o.proto).layer==='walls')
    })
    if(index.includes(-1))return
    d.perimeter=index
  }
  if(study.roof&&(d.floor.length!==(study.floorCount??15)||d.floor.some(t=>!reg.has(t[2]))))return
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

// Avoid reading an entire atlas or attaching all source definitions to a
// project. Only the active selection needs a materialized template.
function rectangle([a,b,c,d]){
  const edge=[...run(b*200+a,c-a),...run(b*200+c,d-b,200),
    ...run(d*200+c,c-a,-1),...run(d*200+a,d-b,-200)]
  return {edge,pins:run(b,d-b+1).flatMap(y=>run(y*200+a,c-a+1))}
}

export function descriptors(index){
  return index.map(([id,name,kind,scope,site,town,level,support,count,signature,pieces,box,points,roof,floorCount,members,clip])=>{
    const region=box&&rectangle(box)
    const pins=points||region.pins
    return {id,name,site,level,kind,scope,support,count,pieces,pins,roof,floorCount,members,clip,signature,
      origin:town+' · '+scope+' · L'+level,edge:region?.edge}
  })
}

function matches(study,source){
  if(study.signature==null)return true
  const index=new Map(study.pins.map(i=>[surveyPin(i).join(),i]))
  let value=2166136261
  for(const o of source){
    if(!o.id.startsWith('survey-'))continue
    const key=o.id+','+o.proto+','+index.get([o.x,o.y].join())+';'
    for(let i=0;i<key.length;i++)value=Math.imul(value^key.charCodeAt(i),16777619)
  }
  return (value>>>0)===study.signature
}

export function shelf(reg,read,index){
  const floors=new Map(),cache=new Map()
  function get(map,k,size,fn){
    if(map.has(k)){
      const v=map.get(k)
      map.delete(k);map.set(k,v)
      return v
    }
    const p=Promise.resolve().then(fn).catch(e=>{if(map.get(k)===p)map.delete(k);throw e})
    map.set(k,p)
    if(map.size>size)map.delete(map.keys().next().value)
    return p
  }
  function floor(s){
    return get(floors,s.site,3,()=>read(s.site.replaceAll('_','-'))).then(bundle=>bundle.maps.find(m=>m.elevation===s.level))
  }
  function resolve(s){
    return get(cache,s.id,32,async()=>{
      const d=recover(s,await floor(s),reg)
      if(!d)throw Error('Missing or changed parts in '+s.site+' · '+s.name)
      return d
    })
  }
  return {floor,resolve,items:[...studies,...descriptors(index)]}
}
