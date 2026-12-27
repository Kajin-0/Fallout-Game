#!/usr/bin/env node
// An offline index of the authored text. No mirror, network requests or runtime assets.
import {readFileSync,existsSync} from 'node:fs'
import assert from 'node:assert/strict'
import {fileURLToPath} from 'node:url'
import {resolve} from 'node:path'

const doc=file=>new URL(file,import.meta.url)
const read=file=>readFileSync(doc(file),'utf8')
const links=s=>Array.from(s.matchAll(/\[([^\]]+)\]\(([^)]+)\)/g),m=>({title:m[1],href:m[2]}))
const section=(file,kind)=>read(file).split(/^## /m).slice(1).map((text,i)=>{
  const [title,...rest]=text.trim().split('\n')
  const id=kind==='place'?title.split(' ')[0]:'A'+String(i+1).padStart(2,'0')
  return {id,kind,title,body:rest.join('\n').trim(),file,links:links(text)}
})
const rows=read('README.md').split('\n').filter(s=>/^[A-Z]\d\d \| /.test(s))
export const records=rows.map(s=>{
  const [id,title,body,statusOrDescription,evidence]=s.split(' | ')
  const fields=evidence?{kind:id[0]==='C'?'chronology':'practice',status:body,
    body:statusOrDescription,evidence:evidence.split(' ')}:{kind:'source',body}
  return {id,title,...fields,file:'README.md',links:links(s)}
}).concat(section('places.md','place'),section('audit.md','audit'))

const types=new Set(['Established','Conditional','Selected continuity','Inference','Original','Disputed'])
export function check(){
  const byId=new Map(records.map(r=>[r.id,r]))
  assert.equal(records.length,byId.size,'IDs must be unique')
  const seen=new Set(),addresses=new Set(),pictures=new Set()
  for(const file of ['README.md','places.md','audit.md']){
    for(const {href} of links(read(file))){
      if(href.startsWith('https://')){
        const url=new URL(href)
        assert(!url.username&&!url.password&&url.pathname!=='/'&&url.hostname.includes('.'),href)
        addresses.add(href)
      }else{
        assert(!/^[/]|:/.test(href)&&existsSync(doc(href)),href)
      }
    }
  }
  for(const row of records){
    const {id,title,kind,body,status,evidence,links}=row
    assert(/^[A-Z]\d\d$/.test(id)&&title&&body,id)
    if(kind==='source'){
      assert(links.length&&/High|Medium|Low/.test(body),id)
    }else if(kind==='place'){
      assert.match(title,/^P\d\d · .+/)
      for(const key of ['Bearings','Views','Older core','Street economy','Selected continuity','Inference','Build','Check'])
        assert(body.includes('**'+key+'.** '),id+' lacks '+key)
      const views=links.filter(l=>l.href.endsWith('.jpg'))
      assert(views.length&&links.length>views.length,id)
      for(const {href} of views){
        assert(!pictures.has(href)&&href.includes('/fallout2/maps/'),href)
        pictures.add(href)
      }
    }else if(kind!=='audit'){
      assert(types.has(status)&&evidence.length,id)
      seen.add(status)
      for(const code of evidence)assert(['source','place'].includes(byId.get(code)?.kind),id+' -> '+code)
    }
  }
  for(let i=1;i<=15;i++)assert.equal(byId.get('P'+String(i).padStart(2,'0'))?.kind,'place')
  assert.deepEqual(seen,types)
  return {rows:byId.size,counts:Object.fromEntries(['source','chronology','practice','place','audit']
    .map(k=>[k,records.filter(r=>r.kind===k).length])),uniqueViews:pictures.size,externalReferences:addresses.size}
}
if(process.argv[1]&&resolve(process.argv[1])===fileURLToPath(import.meta.url)){
  const args=process.argv.slice(2)
  const stats=check()
  if(args.includes('--check')){
    console.log('IDs, classifications, evidence, local links and URL structure checked offline',stats)
  }else{
    const words=args.filter(s=>!s.startsWith('--')).join(' ').toLowerCase().split(/\s+/)
    const hits=records.filter(r=>{
      const haystack=[r.id,r.title,r.status,r.body,r.evidence?.join(' ')].join(' ').toLowerCase()
      return words.every(w=>haystack.includes(w))
    })
    if(args.includes('--json'))console.log(JSON.stringify(hits))
    else for(const r of hits)console.log([r.id,r.title,r.status].filter(Boolean).join(' · ')+'\n'+r.body+'\n'+(r.evidence?.join(' ')||'')+'\n')
    if(!hits.length)process.exitCode=1
  }
}
