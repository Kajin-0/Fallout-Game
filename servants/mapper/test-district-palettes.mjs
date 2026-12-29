import assert from 'node:assert/strict'
import {readFileSync} from 'node:fs'
import {join} from 'node:path'
import {palettes,options} from './district-palettes.mjs'

const load=name=>JSON.parse(readFileSync(join(process.argv[2],name+'.json')))
const base=new Set(load('catalog').pieces.map(p=>p.id))
const expanded=new Set([...base,...load('survey/pieces').map(p=>p.id)])
for(const room of palettes){
  const native=options(room,base)
  assert(native.size>6,room.room)
  assert.equal(options(room,new Set()).size,0)
  const all=options(room,expanded)
  for(const section of ['shell','surface','kit']){
    for(const slot of room[section].split(' ')){
      const [first,alt]=slot.split('|')
      assert(all.has(first),first)
      if(alt){
        assert(base.has(alt),alt)
        assert(options(room,new Set([alt])).has(alt))
      }
    }
  }
  console.log(room.room,native.size,all.size)
}

import {regional} from './regional-shelves.mjs'
const keys=new Set()
for(const room of [...palettes,...regional]){
  const key=room.district+'/'+room.room
  assert(!keys.has(key),key)
  keys.add(key)
}
for(const room of regional){
  assert(room.reference&&room.tip&&options(room,expanded).size>=2,room.district)
  assert.equal(options(room,base).size,0)
  for(const k of (room.shell+' '+room.surface+' '+room.kit).split(/\s+/).filter(Boolean))assert(expanded.has(k),k)
}
