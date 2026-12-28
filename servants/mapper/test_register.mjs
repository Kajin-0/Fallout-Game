// Only test code loads the indexed script. The game never introspects a
// walkthrough to choose its own actions.
import assert from 'node:assert/strict'
import {existsSync,readFileSync,readdirSync} from 'node:fs'
import {index,owners,watches,provenance,exclusions} from './frontier/charter/register.mjs'
import {scenes} from './frontier/charter/story.mjs'
import {settlements} from './frontier/charter/settle.mjs'
const file=p=>new URL(p,import.meta.url)
const names=readdirSync(file('../../docs/story'))
const seen=new Set()
export function audit(root){
  const registered=Object.entries(root.dialogues).filter(([,body])=>body.charter).map(([id])=>id)
  const bindings=new Map(root.maps.map(m=>[m.id,new Set([...m.objects.map(o=>o.action?.dialogue),...m.actors.map(a=>a.dialogue)])]))
  const all=new Set([...bindings.values()].flatMap(set=>[...set]))
  assert.deepEqual(registered.sort(),Object.keys(scenes).sort())
  for(const id of registered)assert(all.has(id),'Unplaced '+id)
  for(const row of index){
    const {id,source:{book,anchor},needs,effects,other}=row
    for(const parent of row.parents)assert(seen.has(parent),id+' predecessor '+parent)
    assert(!seen.has(id)&&other&&needs,id)
    seen.add(id)
    for(const map of row.where)assert(bindings.has(map),id+' unplaced '+map)
    assert(row.where.some(map=>bindings.get(map).has(row.contact)),id+' subject '+row.contact)
    for(const test of row.tests)assert(existsSync(file('test_'+test+'.mjs')),test)
    for(const address of effects){
      const [owner,field]=address.split('.')
      assert(Object.hasOwn(owners,owner)&&field,address)
      if(owner==='k')assert(Object.hasOwn(root.tokens,field),address)
      if(owner==='j')assert(Object.hasOwn(root.quests,field),address)
    }
    const src=names.find(file=>file.startsWith(book+'_'))
    const text=readFileSync(file('../../docs/story/'+src),'utf8')
    assert(text.split('\n').some(s=>/^(#|\*\*)/.test(s)&&s.includes(anchor)),id+' section '+anchor)
  }
  for(const [item,fact] of Object.entries(provenance))assert(seen.has(fact)&&Object.hasOwn(root.tokens,item),item)
  assert.deepEqual(Object.keys(settlements).sort(),exclusions.find(([name])=>name==='settlement').slice(1).sort())
  for(const [act,beats] of Object.entries(watches)){
    assert.equal(new Set(beats).size,4)
    for(const post of beats)assert(registered.includes(post),act+' · '+post)
  }
  console.log('PASS',seen.size,'story checkpoints,',registered.length,'authorized responders placed,',Object.keys(provenance).length,'exhibits, four reliefs on four operations')
  seen.clear()
}
