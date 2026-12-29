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
