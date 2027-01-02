import {replayConflict} from './loc02/revision/reproduce.mjs'
import {review} from './loc02/revision/review.mjs'
import {construction} from './loc02/revision/construction.mjs'
import {custom} from './loc03/block.mjs'
import {fieldStudy} from './loc02/benchmarks/build.mjs'
import {service} from './loc02/levels/service.mjs'
import {purposes} from '../mapper/loc02/programs.mjs'
import {standalone} from './loc02/architecture/parcel.mjs'
// Front door for the existing, detached survey generators. No installation or campaign writes.
import {choices,profiles} from '../mapper/location-brief.mjs'
import {context} from './loc02/inputs.mjs'
import {landscape} from './loc02/terrain.mjs'
import {spawnSync} from 'node:child_process'
import {createHash} from 'node:crypto'
import {mkdtempSync,rmSync,existsSync,mkdirSync,readFileSync,realpathSync,statSync,writeFileSync} from 'node:fs'
import {basename,dirname,join,resolve,sep} from 'node:path'
import {tmpdir} from 'node:os'
import {capabilities,specification} from '../mapper/location-spec.mjs'
import {fileURLToPath,pathToFileURL} from 'node:url'
import {prototypes} from '../mapper/world.mjs'
import {decode,audit} from '../mapper/project.mjs'
import {catalog} from './gen02/cli.mjs'

const here=dirname(fileURLToPath(import.meta.url))
const read=f=>JSON.parse(readFileSync(f,'utf8'))
const sha=f=>createHash('sha256').update(readFileSync(f)).digest('hex')
const git=(cwd,...args)=>spawnSync('git',args,{cwd,encoding:'utf8',env:{...process.env,LC_ALL:'C'}})
const recipes=[
  ['site','paved crossroads yard dirt rock wood',271501,'loc01/cli.mjs','Detached PLAN01 building, light fittings and ENV01 surroundings.'],
  ['terrain','road wood rock yard bank',227404,'env01/example.mjs','Outdoor drafts. Inspect material edges and spacing.'],
  ['highway','stores',270101,'gen01/cli.mjs','Control plus amber, ochre and slate.'],
  ['settlement','hamlet mine caravan',271101,'gen01/settlement/cli.mjs','One district. Terrain transfer is experimental.'],
  ['city','hamlet mine caravan',271101,'gen01/city/cli.mjs','Three linked districts. Test road crossings.'],
  ['plan','A B C D home shop workshop street ladder stairs',271501,'plan01/cli.mjs','Room networks, mixed street or branching workshop with cellar.'],
  ['building','home shop workshop compound',271501,'gen02/modular/cli.mjs','Detached timber bays with one public entrance.'],
  ['cellar','ladder stairs',271501,'vert01/cli.mjs','Workshop, lower floor and gated hatch.'],
  ['native','KEY',null,'gen02/cli.mjs','One reviewed P10 form. Choose KEY with catalog.']
].map(([family,choices,exampleSeed,script,scope])=>({
  family,choices:choices.split(' '),exampleSeed,script,scope,
  needsLibrary:['site','plan','building','cellar','native'].includes(family)
}))
const usage=`node servants/tools/locations.mjs list | doctor | catalog | check PROJECT.json
  capabilities [2] | preview < spec.json | revise < request.json
  reproduce < diagnosis.json
  author NEW_DIRECTORY < location-v2.json
  build FAMILY/CHOICE SEED NEW_DIRECTORY
  build native/KEY NEW_DIRECTORY
Set KIT to the private survey kit. Plan, building, cellar and native also use P10_MANIFEST.
Example: node servants/tools/locations.mjs build terrain/road 227404 /private/new-road
See docs/locations/AUTHORING.md for setup and in-game review.`
function requireThat(ok,message){if(!ok)throw Error(message)}
function kitPath(){
  requireThat(process.env.KIT,'Set KIT to the verified M01 kit directory')
  return realpathSync(process.env.KIT)
}
function libraryPath(){
  requireThat(process.env.P10_MANIFEST,'Set P10_MANIFEST to the reviewed manifest.json beside projects/')
  return realpathSync(process.env.P10_MANIFEST)
}
function loadRegistry(kit){
  const base=read(join(kit,'catalog.json'))
  base.pieces.push(...read(join(kit,'survey/pieces.json')))
  return prototypes(base)
}
function forms(manifest){
  return catalog(manifest).map(d=>({key:d.key,source:d.ref,role:d.role,tier:d.tier,rooms:d.proof.rooms}))
}
function doctor(){
  const kit=kitPath()
  loadRegistry(kit)
  requireThat(statSync(join(kit,'survey/sites')).isDirectory(),'Missing survey sites')
  const result={node:process.version,registry:'loaded',library:'unset',recipes:recipes.filter(r=>!r.needsLibrary).map(r=>r.family)}
  if(process.env.P10_MANIFEST){
    const path=libraryPath(),items=catalog(path)
    requireThat(items.length===99,'Expected the 99 reviewed P10 projects')
    for(const d of items)requireThat(sha(join(dirname(path),'projects',d.key+'.json'))===d.sha,'Changed source '+d.key)
    result.library={reviewed:items.length,sha256:sha(path)}
    requireThat(result.library.sha256==='49b525e4c62a5dec0acc5bac9a1c7233afbb0780232b6d52e86160ff888fd781','Unsupported P10 revision')
    result.recipes=recipes.map(r=>r.family)
  }
  return result
}
function check(file,registry){
  const project=decode(readFileSync(file,'utf8'),registry)
  return {file,sha256:sha(file),...audit(project,registry)}
}
function parse(args){
  const [id='',...values]=args,[family,choice,...more]=id.split('/')
  const recipe=recipes.find(r=>r.family===family),native=family==='native'
  requireThat(recipe&&choice&&!more.length&&(native?/^[a-z0-9-]+$/.test(choice):recipe.choices.includes(choice)),
    'Unknown recipe. Run list or catalog.')
  requireThat(values.length===(native?1:2)&&values.at(-1),usage)
  const seed=native?null:values[0]
  requireThat(native||(/^(0|[1-9][0-9]*)$/.test(seed)&&Number(seed)<=0xffffffff),'Expected a decimal seed from 0 to 4294967295')
  return {recipe,id,choice,seed,output:resolve(values.at(-1))}
}
function invocation(family,key,seed,kit,library){
  switch(family){
    case 'terrain':return [[kit,key,seed,'project.json'],['project.json']]
    case 'highway':return [[kit,'drafts',seed],['control','amber','ochre','slate'].map(k=>'drafts/'+k+'.json')]
    case 'settlement':return [[kit,'drafts',seed,key],['drafts/'+key+'/project.json']]
    case 'city':return [[kit,'drafts',key,seed],['drafts/'+seed+'/'+key+'/project.json']]
    case 'native':return [['place',library,kit,key,'project.json'],['project.json']]
    case 'site':
    case 'plan':
    case 'building':
    case 'cellar':return [[kit,library,key,seed,'draft'],['draft/project.json']]
  }
}
function build(args,settings){
  const {recipe,id,choice,seed,output}=parse(args)
  const kit=kitPath(),library=recipe.needsLibrary?libraryPath():null
  if(recipe.family==='native')requireThat(forms(library).some(x=>x.key===choice),'Unreviewed native key')
  const parent=realpathSync(dirname(output)),out=join(parent,basename(output))
  const probe=git(parent,'rev-parse','--git-dir')
  requireThat(probe.status===128&&probe.stderr.includes('not a git repository'),
    'Use a private output parent outside Git. Git must be available to check this.')
  for(const source of [kit,library&&dirname(library)].filter(Boolean))
    requireThat(out!==source&&!out.startsWith(source+sep),'Keep drafts separate from kit and library inputs')
  requireThat(!existsSync(out),'Output exists. Choose a new draft directory.')
  const reg=loadRegistry(kit)
  const [params,files]=invocation(recipe.family,choice,seed,kit,library)
  const revision=git(here,'rev-parse','HEAD').stdout?.trim()||null
  const trackedChanges=revision?Boolean(git(here,'status','--porcelain','-uno').stdout.trim()):null
  const receipt={schema:1,recipe:id,seed:seed===null?null:Number(seed),revision,trackedChanges,node:process.version,
    catalog:sha(join(kit,'catalog.json')),survey:sha(join(kit,'survey/pieces.json')),
    library:library?sha(library):null,scope:recipe.scope}
  mkdirSync(out,{mode:0o700})
  const save=(name,data)=>writeFileSync(join(out,name),data,{flag:'wx',mode:0o600})
  try{
    const run=spawnSync(process.execPath,[join(here,recipe.script),...params],{cwd:out,input:settings?JSON.stringify(settings):'',encoding:'utf8',maxBuffer:8*1024*1024})
    save('generator.log',(run.stdout||'')+(run.stderr||''))
    if(run.error)throw run.error
    requireThat(run.status===0,'Generator refused or failed. See generator.log and any refusal records.')
    const projects=files.map(file=>({...check(join(out,file),reg),file}))
    save('audit.json',JSON.stringify(projects,null,2)+'\n')
    requireThat(projects.every(p=>!p.errors.length),'Project failed Mapper audit. See audit.json.')
    const result={...receipt,status:'draft',...(settings?{site:settings}:{}),projects:projects.map(p=>({file:p.file,id:p.id,sha256:p.sha256,maps:p.maps.length,warnings:p.warnings.length}))}
    save('build.json',JSON.stringify(result,null,2)+'\n')
    return {output:out,...result}
  }catch(error){
    save('failure.json',JSON.stringify({...receipt,error:error.message},null,2)+'\n')
    throw Error(out+' — '+error.message)
  }
}
// Same dispatch, replay proofs and survey-aware audit as build. The preview
// caller controls only the small specification. A process owns its scratch
// directory so cancellation can dispose of all generator intermediates.
export function generateLocation(input,cache){
  const spec=specification(input)
  if(spec.version===2){
    const ctx=cache||context(kitPath(),process.env.P10_MANIFEST)
    if(spec.recipe==='study/custom')return custom(ctx,spec)
    if(spec.recipe.startsWith('study/'))return fieldStudy(ctx,spec)
    if(spec.recipe==='facility/service')return service(ctx,spec)
    if(spec.recipe==='town/mine')return construction(ctx,spec)
    if(spec.recipe==='parcel/build')return standalone(ctx,spec)
    return landscape(ctx,spec)
  }
  const temp=mkdtempSync(join(tmpdir(),'mapper-location-'))
  try{
    const out=join(temp,'trial')
    const result=build([spec.recipe,String(spec.seed),out],spec.site)
    const [item]=result.projects
    const capability=capabilities.find(c=>c.recipe===spec.recipe)
    requireThat(result.projects.length===1&&item.maps===capability.maps,'Unexpected project count')
    const text=readFileSync(join(out,item.file),'utf8')
    const [report]=read(join(out,'audit.json'))
    return {spec,text,sha256:item.sha256,report}
  }finally{rmSync(temp,{recursive:true,force:true})}
}
// CLI only. Neither the source editor nor a brief can choose the output path.
// Construct and audit in memory before making even the output directory.
function author(input,output){
  const spec=specification(input),kit=kitPath()
  requireThat(spec.version===2,'Use build for v1 recipes.')
  const parent=realpathSync(dirname(resolve(output))),out=join(parent,basename(resolve(output)))
  const probe=git(parent,'rev-parse','--git-dir')
  requireThat(probe.status===128&&probe.stderr.includes('not a git repository'),'Keep projects outside Git.')
  for(const source of [kit,process.env.P10_MANIFEST&&dirname(libraryPath())].filter(Boolean))
    requireThat(out!==source&&!out.startsWith(source+sep),'Keep drafts separate from kit and library.')
  requireThat(!existsSync(out),'Output exists. Use a new directory.')
  const {text,report,manifest,fields}=generateLocation(spec)
  mkdirSync(out,{mode:0o700})
  const save=(key,body)=>writeFileSync(join(out,key+'.json'),typeof body==='string'?body:JSON.stringify(body)+'\n',
    {flag:'wx',mode:0o600})
  save('brief',spec)
  save('manifest',manifest)
  if(fields)save('fields',fields)
  save('audit',report)
  save('project',text)
  return {id:report.id,sha256:manifest.sha256,maps:report.maps.length,
    warnings:report.warnings,output:out}
}
export function reviseLocation(input,cache){
  return review(cache||context(kitPath(),process.env.P10_MANIFEST),input)
}

function main([cmd,...args]){
  if(!cmd||cmd==='--help')return console.log(usage)
  requireThat(Number(process.versions.node.split('.')[0])>=22,'Use Node 22 or newer')
  if(cmd==='capabilities'&&args.length===1&&args[0]==='2')return {choices,profiles,purposes}
  if(cmd==='author'&&args.length===1)return author(JSON.parse(readFileSync(0,'utf8')),args[0])
  if(cmd==='capabilities'&&!args.length)return capabilities
  if(cmd==='reproduce'&&!args.length)return replayConflict(context(kitPath(),process.env.P10_MANIFEST),JSON.parse(readFileSync(0,'utf8')))
  if(cmd==='revise'&&!args.length)return reviseLocation(JSON.parse(readFileSync(0,'utf8')))
  if(cmd==='preview'&&!args.length)return generateLocation(JSON.parse(readFileSync(0,'utf8')))
  if(cmd==='list'&&!args.length)return recipes
  if(cmd==='doctor'&&!args.length)return doctor()
  if(cmd==='catalog'&&!args.length)return forms(libraryPath())
  if(cmd==='build')return build(args)
  if(cmd==='check'&&args.length===1){
    const result=check(resolve(args[0]),loadRegistry(kitPath()))
    if(result.errors.length)process.exitCode=1
    return result
  }
  throw Error(usage)
}
if(process.argv[1]&&import.meta.url===pathToFileURL(resolve(process.argv[1])).href)try{
  process.umask(0o077)
  const result=main(process.argv.slice(2))
  if(result)console.log(JSON.stringify(result,null,process.argv[2]==='revise'?0:2))
}catch(error){console.error(error.message);process.exitCode=1}
