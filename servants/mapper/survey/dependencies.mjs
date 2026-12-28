// Supplement the unchanged districts' manifest with the files actually
// read by the two survey modes. Keep this output with the local installation.
// Usage: node survey/dependencies.mjs INSTALLATION > PRIVATE_REPORT.json
import {readFileSync,statSync} from 'node:fs'
import {resolve,relative,sep} from 'node:path'
import {createHash} from 'node:crypto'
import {edition} from './edition.mjs'
import {finishes} from './finishes.mjs'
import * as W from '../world.mjs'
import * as X from '../project.mjs'

if(!process.argv[2])throw Error('Pass the installation directory, not the source checkout.')
const root=resolve(process.argv[2])
const files=new Map()
const local=path=>{
  const key=relative(root,resolve(root,path)).split(sep).join('/')
  if(!key||key.split('/').includes('..')||key.includes('\\'))throw Error('Unsafe dependency')
  return key
}
const read=path=>JSON.parse(readFileSync(resolve(root,local(path))))
const aliases=read('ART-ALIASES.json')
const kit=id=>read('kit/'+id+'.json')
const catalog=kit('catalog'),index=kit('survey/index')
const rows=finishes(catalog,kit('survey/pieces'),false)
const reg=W.prototypes({...catalog,pieces:catalog.pieces.concat(rows)})
const stock=readFileSync(resolve(root,local('kit/charter-'+catalog.charterHash+'.json')))
const patch=kit('survey/bound')
if(createHash('sha256').update(stock).digest('hex')!==patch.stock)throw Error('Wrong stock journey')
const project=edition(X.decode(stock.toString(),reg),reg,patch)

function record(path,group){
  const key=local(aliases[local(path)]||path)
  if(!files.has(key)){
    const file=resolve(root,key)
    if(!statSync(file).isFile())throw Error('Not an asset: '+key)
    const bytes=readFileSync(file)
    files.set(key,{sha256:createHash('sha256').update(bytes).digest('hex'),bytes:bytes.byteLength})
  }
  group.add(key)
}
function floor(map,registry){
  const inventory=X.manifest(map,registry)
  const set=new Set()
  function include(p){
    if(p.coat){
      include(p.coat.base)
      include(p.coat.paint)
    }else if(p.sheet)record('kit/survey/banks/'+p.sheet[0],set)
    else if(!p.survey&&p.projectArt)record('servants/'+p.projectArt,set)
    else record('kit/'+p.art,set)
    if(p.loop)record('kit/'+p.loop.art,set)
  }
  let printBytes=0
  for(const id of inventory.pieces){
    include(registry.get(id))
    const cut=index.vaultPrints?.[id]
    if(cut?.sheet){
      record('kit/survey/banks/'+cut.sheet[0],set)
      printBytes+=4*cut.pixels[0]*cut.pixels[1]
    }
  }
  return {id:map.id,level:map.elevation,images:inventory.pieces.length,
    rawBytes:inventory.sourceRGBA+printBytes,installed:[...set].reduce((n,k)=>n+files.get(k).bytes,0),
    dependencies:[...set].sort()}
}

const districts=X.registry(reg,project)
const fields=project.maps.filter(m=>m.survey).map(m=>floor(m,districts))
const levels=[],studies=[]
for(const {id} of [...index.sites,...index.studies]){
  const site=kit('survey/sites/'+id)
  if(site.id!==id)throw Error('Mismatched project')
  const source=X.registry(reg,site)
  for(const map of site.maps)(map.survey?levels:studies).push(floor(map,source))
}
const total=[...files.values()].reduce((a,b)=>a+b.bytes,0)
console.log(JSON.stringify({version:1,stock:patch.stock,total,files:Object.fromEntries(files),fields,levels,studies}))
