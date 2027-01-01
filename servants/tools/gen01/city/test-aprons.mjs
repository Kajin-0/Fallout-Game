// Pure projection controls. Use test-streets for complete signed projects.
import assert from 'node:assert/strict'
import * as W from '../../../mapper/world.mjs'
import {frontage,roadCover} from '../../../mapper/road-grids.mjs'
import {land,street} from '../../../mapper/survey/apron.mjs'
import {lattice} from '../../../mapper/survey/grid.mjs'

const reg=new Map([['dust',{label:'edg2002'}],['sea',{label:'SEAS1'}]])
const field={origin:[327,3589],hexY:0,streetBounds:[28,33,69,74],survey:{pins:[]},terrain:{}}
for(let i=20;i<78;i++)for(let j=25;j<83;j++)field.terrain[[i,j]]='dust'
const floor=lattice(field,[]).floor
const plan={map:field,reg}
for(const side of ['N','S'])for(const turn of [0,8]){
  const design={turn,span:23,offset:3,inset:5}
  const {grid,landing}=frontage(field,side,design)
  const tiles=grid.map(h=>W.hex(field,...h))
  const e={side,tiles,street:true,link:{frontage:design}}
  const paint=()=>street(plan,e,[],null,null,p=>W.address(field,p))
  const cells=roadCover(field,side,design,p=>!!field.terrain[W.address(field,p)])
  assert.equal(land([...cells.values()]).length,1,'hole or disconnected wing')
  const {hit}=paint()
  assert(!hit(W.hex(field,...landing)))
  const out=(t,n)=>({x:t.x+n*42*(side==='N'?-1:1),y:t.y+n*32*(side==='N'?-1:1)})
  const across=(t,k)=>({x:t.x+126*k,y:t.y-32*k})
  const corner=tiles[22-turn]
  for(const t of tiles){
    assert(hit(t),[side,turn,t.col,t.row,W.address(field,t),String(W.unproject(field,t))].join())
    const lip=tiles.indexOf(t)<23-turn
    for(let i=1;i<=8;i++){
      const p=lip?out(t,i*2):across(t,i)
      assert(hit(p),'missing outer course')
      if(turn&&lip&&t===corner)for(let j=1;j<=8;j++)assert(hit(across(p,j)))
    }
    assert(!hit(lip?out(t,18):across(t,9)))
  }
  assert(!hit(across(out(tiles[0],4),-1)))
  assert.equal(hit(across(out(corner,4),2)),!!turn)
  for(const t of cells.values())if(floor.has([t.col,t.row].join()))
    assert(tiles.some(p=>p.x===t.x&&p.y===t.y),'spill into playable field')
  const mid=tiles[6],hole=W.address(field,out(mid,6))
  for(const id of ['sea',undefined]){
    if(id)field.terrain[hole]=id
    else delete field.terrain[hole]
    const clipped=paint()
    assert(clipped.hit(out(mid,2)))
    assert(!clipped.hit(out(mid,6)))
    assert(!clipped.hit(out(mid,12)),'resumed beyond missing floor')
  }
  field.terrain[hole]='dust'
  const old=street({...plan,map:{...field,streetBounds:undefined}},e,[],null,null,p=>W.address(field,p))
  assert(!old.hit)
}
console.log('Directed lanes, both outer corners, dry floor, backing limits and old streets passed')
