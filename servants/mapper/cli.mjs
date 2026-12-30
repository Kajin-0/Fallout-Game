#!/usr/bin/env node
// Local, non-destructive commands use exactly the browser's transforms,
// document decoder, room builder and renderer. Output files must be new.
import {readFileSync,writeFileSync} from 'node:fs'
import {parseArgs} from 'node:util'
import {join,resolve} from 'node:path'
import {fileURLToPath} from 'node:url'
import {createRequire} from 'node:module'
import * as W from './world.mjs'
import * as X from './project.mjs'
import * as B from './construction.mjs'
import * as D from './drafting.mjs'
import * as Fit from './fit-out.mjs'
import {collection} from './frontier/districts/blocks.mjs'
import {village} from './village.mjs'
import {replaceIn} from './edit-index.mjs'

export function apply(source,base,ops){
  const root=structuredClone(source)
  X.ensure(Array.isArray(ops)&&ops.length<=2048,'Use a JSON list of edits')
  X.safeTree(ops)
  for(const op of ops){
    const m=X.page(root,op.map),reg=X.registry(base,root)
    X.ensure(m,'Unknown map '+op.map)
    const point=a=>W.project(m,...a)
    const obj=()=>{const o=m.objects.find(o=>o.id===op.id);X.ensure(o,'No object '+op.id);return o}
    switch(op.op){
      case 'map': X.addMap(root,base,op.id,op.title,op.width,op.height,op.level);break
      case 'link': X.link(root,op.a,op.b,op.options);break
      case 'unlink': X.unlink(root,m,op.id);break
      case 'spawn': m.spawn=op.cell;break
      case 'terrain': {
        X.ensure(reg.get(op.proto)?.layer==='terrain','Invalid terrain')
        for(const [k] of B.area(m,op.tool||'rectangle',op.points.map(point),op.width))
          m.terrain[k]=op.proto
        break
      }
      case 'room':
      case 'assembly': {
        const d=op.op==='room'?B.room(reg,op.settings):[...(root.assemblies||[]),...B.library(reg),...Fit.extended(reg),...collection(reg)].find(x=>x.id===op.pattern)
        X.ensure(d,'Unknown assembly '+op.pattern)
        B.instance(m,reg,d,point(op.at),{id:op.id,loose:op.loose})
        break
      }
      case 'road': {
        X.ensure(Array.isArray(op.points)&&op.points.length>=2&&op.points.length<=64&&op.points.every(a=>
          Array.isArray(a)&&a.length===2&&a.every(v=>Number.isFinite(v)&&Math.abs(v)<128)),'Choose 2–64 local turns')
        const {tiles}=Fit.gradeRoad(m,reg,op.points.map(point),op)
        X.ensure(tiles.size,'No road tiles in bounds')
        for(const [key,id] of tiles)m.terrain[key]=id
        break
      }
      case 'replace':replaceIn(root,reg,op);break
      case 'panel': B.insertPanel(m,reg,op.id,op.proto,op.door);break
      case 'wall': {
        const p=reg.get(op.proto)
        X.ensure(p?.axis,'Choose a wall')
        D.stamps(m,reg,p,D.wallRun(W.compilePlay(m,reg),p,point(op.from),point(op.to),false,1),op.settings)
        break
      }
      case 'place': m.objects.push({id:op.id,proto:op.proto,...(op.at?point(op.at):{x:op.x,y:op.y}),...op.fields});break
      case 'update': Object.assign(obj(),op.fields);break
      case 'remove': m.objects=m.objects.filter(o=>o.id!==op.id);break
      case 'person': {
        const {x,y}=W.hex(m,...op.cell)
        ;(m.actors??=[]).push({id:op.id,x,y,...op.fields})
        break
      }
      case 'prototype': (root.prototypes??={})[op.id]=op.defaults;break
      case 'content':
        X.ensure(X.isProject(root)&&['dialogues','tokens','quests','hero'].includes(op.section),'Invalid content section')
        root[op.section]={...root[op.section],...op.fields};break
      default: throw Error('Unknown edit '+op.op)
    }
  }
  return X.validate(root,base)
}

async function browser(root,active,baseURL,options,play) {
  const url=new URL(baseURL)
  X.ensure(url.protocol==='http:'&&['localhost','127.0.0.1'].includes(url.hostname),'Serve the mapper locally')
  const {chromium}=createRequire(import.meta.url)('playwright')
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']})
  const errors=[]
  try{
    const m=X.page(root,active)
    X.ensure(m,'No such map')
    const p=await b.newPage({viewport:play?{width:1536,height:960}:{width:m.width,height:m.height}})
    p.on('pageerror',e=>errors.push(e.message))
    await p.route('**/*',r=>{
      const u=new URL(r.request().url())
      if(/^https?:/.test(u.protocol)&&u.origin!==url.origin){errors.push('External request');return r.abort()}
      if(u.pathname.endsWith('/proof.html'))return r.fulfill({contentType:'text/html',body:'<style>body{margin:0}iframe{border:0;width:100%;height:100%}</style><main></main>'})
      return r.continue()
    })
    await p.goto(new URL('proof.html',url).href)
    await p.evaluate(async({root,active,options,play})=>{
      const X=await import('./project.mjs'),W=await import('./world.mjs'),R=await import('./render.mjs')
      const map=X.page(root,active)
      const kit=await R.loadKit({lazy:true})
      kit.reg=X.registry(kit.reg,root)
      await kit.prepare?.(X.manifest(map,kit.reg).pieces)
      if(play){
        const {mount}=await import('./play.mjs')
        await mount(document.querySelector('main'),root,kit,()=>{},map.id)
      }else{
        const canvas=R.surface(map.width,map.height)
        document.querySelector('main').append(canvas)
        const g=canvas.getContext('2d'),scene=W.compilePlay(map,kit.reg)
        R.artwork(scene,kit.art).draw(g,options.cut)
        if(options.mask)(await import('./viewport.mjs')).diagnostic(g,scene,1,options.mask)
      }
    },{root,active,options,play})
    let state
    if(play){
      const f=p.frames().find(frame=>frame.url().includes('playtest.html'))
      state=await f.evaluate(()=>{
        const m=SERVANTS_ZONES[ACTIVE_ZONE_ID].mapper
        return {zone:ACTIVE_ZONE_ID,start:[player.cell.col,player.cell.row],occupied:m.scene.at(player)===player.cell,
          cells:activeGrid().length,renderer:ready&&document.querySelector('#scene').width>0}
      })
      X.ensure(state.zone==='mapper-'+m.id&&state.occupied&&state.renderer&&state.cells>1,'Failed runtime '+JSON.stringify(state))
    }
    X.ensure(!errors.length,errors.join(' · '))
    return {state,bytes:await p.screenshot({type:'png'})}
  }finally{await b.close()}
}
const string={type:'string'},flag={type:'boolean'}
const usage='node cli.mjs village OUT --seed 227404 | create OUT | edit IN OPS OUT | validate IN | inspect IN | manifest IN | render IN OUT.png | playcheck IN [OUT.png] --kit DIRECTORY [--map ID] [--url LOCAL_MAPPER_URL] [--cut] [--mask move]'
async function main(){
  const {values:o,positionals:[task,file,a,b]}=parseArgs({allowPositionals:true,options:{
    kit:string,id:string,seed:string,title:string,map:string,cut:flag,url:string,mask:string,help:flag
  }})
  if(o.help||!task)return console.log(usage)
  X.ensure(o.kit&&file,usage)
  const base=W.prototypes(JSON.parse(readFileSync(join(o.kit,'catalog.json'),'utf8')))
  const save=(out,data)=>{X.ensure(out,'Specify a new output file');writeFileSync(out,data,{flag:'wx'})}
  if(task==='village'){
    const doc=village(base,Number(o.seed??227404))
    const report=X.audit(doc,base)
    X.ensure(!report.errors.length,report.errors.join(', '))
    save(file,X.encode(doc,base))
    return
  }
  if(task==='create'){
    const doc=X.create(o.id||'outpost',o.title||'New settlement',W.newLocation(base))
    save(file,X.encode(doc,base));return
  }
  const doc=X.decode(readFileSync(file,'utf8'),base)
  const report=X.audit(doc,base)
  const print=data=>console.log(JSON.stringify(data,null,2))
  switch(task){
    case 'validate':
      print(report)
      if(report.errors.length)process.exitCode=1
      break
    case 'inspect': print({...report,entry:doc.entry,quests:Object.keys(doc.quests||{}),
      links:X.documents(doc).flatMap(m=>(m.exits||[]).map(e=>[m.id,e.id,e.to,e.target]))});break
    case 'edit': save(b,X.encode(apply(doc,base,JSON.parse(readFileSync(a,'utf8'))),base));break
    case 'manifest': print(X.documents(doc).map(m=>X.manifest(m,base)));break
    case 'render':
    case 'playcheck': {
      const result=await browser(doc,o.map,o.url||'http://127.0.0.1:8175/mapper/',o,task==='playcheck')
      if(a||task==='render')save(a,result.bytes)
      if(result.state)print(result.state)
      break
    }
    default:throw Error(usage)
  }
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url))main().catch(e=>{
  console.error(e.message);process.exitCode=1
})
