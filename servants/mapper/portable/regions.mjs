#!/usr/bin/env node
// Logical map dependencies before de-duplication. No game imagery is
// written by this command. Usage: node regions.mjs KIT/catalog.json
import {readFileSync,writeFileSync,mkdirSync} from 'node:fs'
import {dirname,join} from 'node:path'
import {createHash} from 'node:crypto'
import * as X from '../project.mjs'
import * as W from '../world.mjs'
import {outdoors,sectors} from '../frontier/camps.mjs'
import {compose} from '../frontier/world.mjs'
import {apronProject,districts} from '../frontier/apron.mjs'
import {describePages,plan} from '../motion.mjs'

const text=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const data=text('../../engine/frames.js')
const table=(k,src=data)=>JSON.parse(src.split('const '+k+'=')[1].split(';')[0])
const banks=describePages(table('humanSheets'),table('runSheets'))
const city=table('cityPages',text('../../engine/city-data.js'))
const identity=table('identitySources',text('../../engine/identity-data.js'))
const skins={...city,Dog:'art/dog.webp',Rat:'art/rat.webp',Radscorpion:'art/rad-adult.webp'}
const catalog=JSON.parse(readFileSync(process.argv[2],'utf8'))
const m01=process.argv.includes('--m01')
const read=name=>JSON.parse(readFileSync(join(dirname(process.argv[2]),name+'.json'),'utf8'))
const reg=W.prototypes(m01?{...catalog,pieces:catalog.pieces.concat(read('survey/pieces'))}:catalog)
const charter=process.argv.includes('--f06')
const destination=process.argv.indexOf('--prepare')
const dry=X.decode(text('../dry-wells.json'),reg)
async function release(){
  const {edition}=await import('../survey/edition.mjs')
  const {campaign}=await import('../frontier/current.mjs')
  const stock=read('charter-'+catalog.charterHash)
  return campaign(edition(stock,reg,read('survey/bound')))
}
const root=m01?await release():await compose(dry,reg)
if(!m01&&(charter||process.argv.includes('--f05'))){
  const {settlements}=await import('../frontier/districts/settlements.mjs')
  settlements(root,reg)
}
if(!m01&&charter){
  const {extend}=await import('../frontier/charter/index.mjs')
  extend(root,reg)
}
if(!m01)X.validate(root,reg)
if(destination>=0){
  // New directory only. The kit and the original project remain untouched.
  if(m01||!charter||!process.argv[destination+1])throw Error('Use --f06 --prepare NEW_DIRECTORY')
  const path=process.argv[destination+1],bytes=X.encode(root,reg)
  const tag=createHash('sha256').update(bytes).digest('hex')
  if(X.encode(X.decode(bytes,reg),reg)!==bytes)throw Error('Project did not round-trip')
  mkdirSync(path)
  writeFileSync(join(path,'charter-'+tag+'.json'),bytes,{flag:'wx'})
  writeFileSync(join(path,'catalog.json'),JSON.stringify({...catalog,charterHash:tag}),{flag:'wx'})
}
const legacy=['mile-nine','mile-nine-a','mile-nine-b'].map(f=>X.decode(text('../'+f+'.json'),reg))
const complete=X.registry(reg,root)
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const regions={}
const art=src=>'servants/'+src
const aliases={combatShotgun:'huntingRifle',laserRifle:'huntingRifle',throwingSpear:'spear',sharpenedSpear:'spear'}
function specialists(actors){
  const {hands}=plan(actors,null,[],null,{},k=>aliases[k]||k)
  return banks.filter(b=>!b.shared&&b.list==='human'&&hands.has(b.skin+'/'+b.kind)).map(b=>art(b.source))
}
function crew(actors,extra){
  const looks=[...new Set(actors.map(a=>a.skin||'Peasant'))].sort()
  const faces=[...new Set(actors.map(a=>a.appearance).filter(Boolean))].sort()
  // Creature pages are resolved by the installed animation bank. A
  // fabricated shift-*.webp would point at a nonexistent human sprite.
  const bank=s=>m01&&['Ghoul','Brahmin','SuperMutant'].includes(s)
  const originalBanks=looks.filter(bank).map(s=>art('art/originals/'+s+'.json'))
  const pages=looks.filter(s=>!bank(s)).map(s=>art(skins[s]||'art/shift-'+s+'.webp'))
  const heads=faces.map(f=>art(identity['ABCD'.indexOf(f)]))
  return {skin:looks,identity:faces,...(originalBanks.length?{originalBanks}:{}),static:[...new Set([...extra,...specialists(actors),...pages,...heads])].sort()}
}
// Survey projectArt is an archive provenance key, not an installed URL.
// Match render.mjs's bank slice and coat, including animated sources.
function images(p){
  if(!p.survey)return [p.projectArt?art(p.projectArt):'kit/'+p.art]
  return [p.sheet?'kit/survey/banks/'+p.sheet[0]:'kit/'+p.art,
    ...[p.extra?.art,p.loop?.art].filter(Boolean).map(v=>'kit/'+v)]
}
function add(map,base,kind,id=map.id,prefix='',people=map.actors||[]){
  const {pieces,sourceRGBA}=X.manifest(map,base)
  const kit=pieces.flatMap(k=>images(base.get(k)))
  regions[id]={kind,title:map.title,shape:hash(map),pieces,sourceRGBA,
    ...crew(people,kit),links:(map.exits||[]).map(e=>prefix+e.to)}
}
if(!m01)legacy.forEach((m,i)=>add(m,reg,'Mile Nine','workshop-'+['original','a','b'][i]))
if(!m01)for(const map of dry.maps)add(map,X.registry(reg,dry),'Dry Wells','dry-'+map.id,'dry-')
for(const map of root.maps)add(map,complete,'Frontier')
if(!m01&&(charter||process.argv.includes('--f05'))){
  const {wicket,forebay}=await import('../frontier/landmarks.mjs')
  const {den,klamath,hills,reno}=await import('../frontier/districts/studies.mjs')
  for(const study of [wicket,forebay,den,klamath,hills,reno]){
    const slice=study(reg)
    add(X.page(slice),X.registry(reg,slice),'Isolated study','study-'+slice.entry)
  }
}

// List the installation union for each kind of wild ground. A play visit
// streams just the pieces used in that sector. Never preload the union.
outdoors(root,complete)
const ground=new Map()
for(const [id,type] of sectors(root.routes)){
  const m=X.page(root,id),all=ground.get(type)||{title:m.title,pieces:new Set(),shapes:[]}
  for(const k of X.manifest(m,complete).pieces)all.pieces.add(k)
  all.shapes.push(hash(m))
  ground.set(type,all)
}
for(const [type,all] of ground){
  const pieces=[...all.pieces].sort(),shape=hash(all.shapes)
  const sourceRGBA=pieces.reduce((n,k)=>{
    const [w,h]=complete.get(k).pixels||[0,0]
    return n+w*h*4
  },0)
  regions['ground-'+type]={title:all.title,kind:'Wilderness union',addresses:all.shapes.length,
    shape,pieces,sourceRGBA,links:[],...crew([],pieces.flatMap(k=>images(complete.get(k))))}
}

// Include the district art and the exact additional specialist pages that
// runtime.js pins for synchronous original district crossings. Load this
// checkout's declarative lists only. No imported game or save is executed.
globalThis.window=globalThis
await import('../../data/zones.js')
await import('../../data/npcs.js')
const sheet=text('../../engine/modules.js').split('const NPC_COMBAT_SPECS = {')[1].split('\n};')[0]
const arms=new Map([...sheet.matchAll(/^\s*(\w+):\s*\{.*?\bweapon:\s*(?:'(\w+)'|null)/gm)].map(m=>[m[1],m[2]]))
if(!arms.has('keeper')||!arms.has('innerGateGuard'))throw Error('Recheck the district loadout table')
function cast(z){
  const people=[...(z.zoneActors||[])]
  if(z.id==='outerCourtyard')people.push(...SERVANTS_TENANTS.zoneActors)
  if(z.id==='processingGate')people.push(SERVANTS_NPCS.keeper,...SERVANTS_NPCS.stations,SERVANTS_NPCS.walker)
  return people.map(a=>({...a,weapon:arms.get(a.id)}))
}
const pinned=[]
for(const z of Object.values(SERVANTS_ZONES)){
  const sources=new Set()
  JSON.stringify(z,(key,value)=>{
    if(typeof value==='string'&&value.startsWith('art/'))sources.add(art(value))
    return value
  })
  if(z.dogStops)sources.add(art('art/dog.webp'))
  const key='district-'+z.id
  const roster=cast(z)
  regions[key]={kind:'District',title:z.title,shape:hash(z),
    ...crew(roster,sources),world:!!z.exits?.some(e=>e.kind==='world'),
    links:(z.exits||[]).filter(e=>e.to).map(e=>'district-'+e.to)}
  pinned.push(...roster.slice(0,(z.zoneActors?.length||0)+(z.id==='outerCourtyard'?SERVANTS_TENANTS.zoneActors.length:0)))
}
const apron=m01?{maps:[]}:apronProject(reg)
for(const [i,m] of apron.maps.entries()){
  const district=districts[i]
  const z=SERVANTS_ZONES[district]
  const id='pilot-'+m.id
  add(m,X.registry(reg,apron),'Pilot',id,'pilot-',cast(z))
  const pilot=regions[id]
  if(z.dogStops&&!pilot.static.includes(art('art/dog.webp')))pilot.static.push(art('art/dog.webp'))
  pilot.world=regions['district-'+district].world
  pilot.links=regions['district-'+district].links.map(v=>{
    const index=districts.indexOf(v.slice('district-'.length))
    return index<0?v:'pilot-'+apron.maps[index].id
  })
}
for(const m of root.maps.filter(m=>m.district)){
  const z=SERVANTS_ZONES[m.district]
  if(!z){regions[m.id].kind='Act I district';continue}
  const original=regions['district-'+m.district],scene=regions[m.id]
  const party=crew(cast(z),[...scene.static,...original.static])
  Object.assign(scene,party,{kind:'Act I district',world:original.world})
}
// Raw district cast lists supply motion banks above. The only
// navigable records in an M01 inventory belong to the actual project.
if(m01)for(const z of Object.keys(SERVANTS_ZONES))delete regions['district-'+z]
for(const [id,group] of Object.entries(regions)){
  if(!group.links.every(k=>Object.hasOwn(regions,k)))throw Error('Unknown dependency link in '+id)
}
const shared=banks.filter(b=>b.shared).map(b=>art(b.source))
const optional=banks.filter(b=>!b.shared).map(b=>art(b.source))
const districtMotion=specialists(pinned)
console.log(JSON.stringify({revision:root.revision,regions,shared,optional,districtMotion}))
