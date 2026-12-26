#!/usr/bin/env node
// Logical map dependencies before de-duplication. No game imagery is
// written by this command. Usage: node regions.mjs KIT/catalog.json
import {readFileSync} from 'node:fs'
import {createHash} from 'node:crypto'
import * as X from '../project.mjs'
import * as W from '../world.mjs'
import {compose} from '../frontier/world.mjs'
import {describePages,plan} from '../motion.mjs'
const text=name=>readFileSync(new URL(name,import.meta.url),'utf8')
const data=text('../../engine/frames.js')
const table=k=>JSON.parse(data.split('const '+k+'=')[1].split(';')[0])
const banks=describePages(table('humanSheets'),table('runSheets'))
const reg=W.prototypes(JSON.parse(readFileSync(process.argv[2],'utf8')))
const dry=X.decode(text('../dry-wells.json'),reg)
const root=await compose(dry,reg)
X.validate(root,reg)
const legacy=['mile-nine','mile-nine-a','mile-nine-b'].map(f=>X.decode(text('../'+f+'.json'),reg))
const complete=X.registry(reg,root)
const hash=v=>createHash('sha256').update(JSON.stringify(v)).digest('hex')
const regions={}
for(const map of [...legacy,...root.maps]){
  const base=legacy.includes(map)?reg:complete
  const id=legacy.includes(map)?'workshop-'+['original','a','b'][legacy.indexOf(map)]:map.id
  const {pieces,sourceRGBA,skins}=X.manifest(map,base)
  const aliases={combatShotgun:'huntingRifle',laserRifle:'huntingRifle',throwingSpear:'spear'}
  const {hands}=plan(map.actors,null,[],null,{},k=>aliases[k]||k)
  const crew=banks.filter(b=>!b.shared&&b.list==='human'&&hands.has(b.skin+'/'+b.kind))
  const iam=new Set((map.actors||[]).map(a=>a.appearance).filter(Boolean))
  const kit=pieces.map(k=>'kit/'+base.get(k).art)
  regions[id]={title:map.title,shape:hash(map),skin:skins,identity:[...iam],pieces,sourceRGBA,
    static:[...kit,...crew.map(b=>'servants/'+b.source)],links:(map.exits||[]).map(e=>e.to)}
}
const shared=banks.filter(b=>b.shared).map(b=>'servants/'+b.source)
const optional=banks.filter(b=>!b.shared).map(b=>'servants/'+b.source)
console.log(JSON.stringify({revision:root.revision,regions,shared,optional}))
