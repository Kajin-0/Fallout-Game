// ENV01 handoff v1. A headless client of the normal authoring API.
// Only the built-in detached examples are accepted. No arbitrary project input.
import assert from 'node:assert/strict'
import {readFileSync,writeFileSync} from 'node:fs'
import {join,resolve} from 'node:path'
import {pathToFileURL} from 'node:url'
import {createHash} from 'node:crypto'
import * as W from '../../mapper/world.mjs'
import * as X from '../../mapper/project.mjs'
import {examples,example} from '../../mapper/environment/layouts.mjs'
import {compiler,compose,checkGraph,sources} from '../../mapper/environment/compose.mjs'
import {detached} from '../../mapper/environment/plan.mjs'

export function recipe(profile,value){
  assert(Object.hasOwn(examples,profile),'Choose road, wood, rock, yard or bank')
  const seed=Number(value)
  assert(/^(0|[1-9]\d*)$/.test(String(value))&&Number.isInteger(seed)&&seed<=0xffffffff,'Expected an unsigned 32-bit decimal seed')
  return {profile,seed}
}

export function draft(kit,profile,value){
  const options=recipe(profile,value)
  const read=file=>JSON.parse(readFileSync(join(kit,file+'.json'),'utf8'))
  const catalog=read('catalog')
  catalog.pieces.push(...read('survey/pieces'))
  const reg=W.prototypes(catalog),site=examples[profile].source
  const donors=Object.fromEntries([...new Set([site,...sources])].map(id=>
    [id,read('survey/sites/survey-'+id).maps[0]]))
  const make=compiler(reg,donors),root=example(reg,profile,donors[site])
  const [input]=root.maps,bare=X.encode(root,reg)
  assert(detached(input))
  const generate=m=>compose(m,reg,make,options)
  const encode=map=>X.encode({...root,maps:[map]},reg)
  const {plan,map,stats}=generate(input)
  assert.equal(X.encode(root,reg),bare)
  for(const [k,t] of plan.tiles)if(!t.paint)assert.equal(map.terrain[k],input.terrain[k],k)
  assert.deepEqual(map.objects.slice(0,input.objects.length),input.objects)
  for(const k of ['spawn','actors','exits','survey'])assert.deepEqual(map[k],input[k])
  const text=encode(map),opened=X.decode(text,reg)
  const scene=W.compilePlay(opened.maps[0],reg)
  checkGraph(plan,scene,map.landscapeInput)
  const report=X.audit(opened,reg)
  assert.deepEqual(report.errors,[])
  const hash=s=>createHash('sha256').update(s).digest('hex')
  for(const bytes of [X.encode(opened,reg),encode(generate(input).map),encode(generate(opened.maps[0]).map)])
    assert.equal(hash(bytes),hash(text),'Reopen or replay drift')
  return {text,summary:{version:1,...options,source:site,input:hash(bare),sha256:hash(text),
    groups:stats.groups,members:stats.parts,changedFloors:stats.tiles,veto:stats.veto,
    routeHexes:plan.route.size,workFaces:plan.faces.size,reachable:scene.cells.length,
    assets:X.manifest(map,reg).pieces.length,warnings:report.warnings}}
}

if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href){
  const [kit,profile,value,out,...rest]=process.argv.slice(2)
  assert(out&&!rest.length,'node example.mjs KIT PROFILE SEED NEW_PRIVATE_FILE')
  const {text,summary}=draft(kit,profile,value)
  writeFileSync(out,text,{flag:'wx',mode:0o600})
  console.log(JSON.stringify(summary))
}
