// A directed fixture has one operating face, a separate arrival and a
// companion pad on the far side. It never contributes an exit tile.
import * as W from './world.mjs'
// Supported seats in native Mapper world units. Keep the masks in sync
// with authoring and validation so a moved trigger cannot leave its contact.
export const hardware={
  up:['sv-s143-139','Climb ladder',[],[42,32]],
  down:['sv-s988-977-g','Descend shaft',[[-84,0],[84,0]],[-42,32]],
  descend:['sv-s358-356-g','Take stairs down',[[-84,64],[-126,96],[0,64],[42,32]],[-42,32]],
  ascend:['sv-s350-348','Take stairs up',[[84,0],[126,-32],[210,-32],[252,-64],[84,-64]],[-42,32]]
}
const pair=a=>Array.isArray(a)&&a.length===2&&a.every(Number.isInteger)
const same=(a,b)=>String(a)===String(b)
const opposite={up:'down',down:'up',ascend:'descend',descend:'ascend'}
const require=(ok,message)=>{if(!ok)throw Error(message)}
export function face(map,link){
  const v=link.vertical
  const o=map.objects.find(a=>a.id===v.fixture)
  const p=W.hex(map,...link.cell)
  require(o?.solid&&!o.door&&!o.action&&!o.container&&!o.examine&&
    W.hexDistance(o,p)===1,'Missing vertical fixture or adjacent approach')
  const [proto,,,[dx,dy]]=hardware[v.method]
  require(o.proto===proto&&p.x===o.x+dx&&p.y===o.y+dy,'Wrong vertical fitting or operating side')
  return o
}
export function validateFloors(root,reg){
  const cache=new Map()
  function scene(m){
    if(!cache.has(m))cache.set(m,W.compilePlay(m,reg))
    return cache.get(m)
  }
  for(const map of root.maps)for(const e of map.exits||[]){
    if(e.vertical===undefined)continue
    const v=e.vertical,dest=root.maps.find(d=>d.id===e.to)
    require(!root.m01&&!root.edition&&!root.charter&&!root.routes&&!map.survey?.source&&!dest?.survey?.source&&
      !map.district&&!dest?.district&&dest&&map!==dest&&
      [map,dest].every(m=>m.spatial&&m.survey&&m.floorRole&&
        (m.roadGrids===undefined||m.roadGrids===1&&m.streetBounds&&v?.stack===1&&
         m.floorRole==='surface'&&m.exits.some(link=>link.frontage&&!link.vertical)))&&
      v&&Object.hasOwn(opposite,v.method)&&pair(v.party)&&pair(e.arrival)&&
      !e.step&&!e.side&&!e.cells&&!e.grid&&!e.arrivalSide&&!e.frontage,'Invalid detached vertical route')
    const back=dest.exits?.find(b=>b.id===e.target&&b.to===map.id&&b.target===e.id)
    require(back?.vertical?.method===opposite[v.method],'Missing reverse fixture')
    const o=face(map,e),sc=scene(map)
    const lower=v.method==='up'||v.method==='ascend'
    require(map.floorRole===(lower?'underground':'surface')&&
      dest.floorRole===(lower?'surface':'underground'),'Inverted floor role')
    // Older projects may have intentionally displaced links. Only generated
    // stacks opt into the world-space contract, in both directions.
    if('stack'in v||'stack'in back.vertical){
      const other=face(dest,back),stair=['ascend','descend'].includes(v.method)
      const run=stair?(lower?-1:1):0
      require(v.stack===1&&back.vertical.stack===1&&
        other.x-o.x===-336*run&&other.y-o.y===128*run,'Misaligned vertical stack')
    }
    const pins=new Set(map.survey.pins.map(h=>String(h)))
    const contacts=hardware[v.method][2]
    require(contacts.every(([dx,dy])=>{
      const row=(o.y+dy)/32,col=(o.x+dx-75-42*(row&1))/84
      return pins.has(String([col,row]))
    }),'Missing shaft or stair support')
    const work=sc.byHex.get(String(e.cell))
    require(work&&!W.blocker(sc.layers.interact,work,o,o.id)&&
      !map.exits.some(b=>b!==e&&(b.vertical?.fixture===o.id||same(b.cell,e.cell))),'Blocked or repeated vertical approach')
    const target=scene(dest),a=target.byHex.get(String(e.arrival)),b=target.byHex.get(String(v.party))
    require(a&&b&&a.near.includes(b)&&a.near.includes(target.byHex.get(String(back.cell)))&&
      !dest.exits.some(x=>same(x.cell,e.arrival)||same(x.cell,v.party)),'Invalid landing or party pad')
  }
}
export function verticalItem(scene,e){
  const o=face(scene.map,e),r=scene.ids.get(o.id).rect,p=W.hex(scene.map,...e.cell)
  return {name:o.label||e.label,label:e.label,examine:e.label,exit:e,subject:o.id,
    register:e.vertical.method==="up"?(...args)=>climbSeat(r,...args):null,
    goal:o,x:r.x+r.w/2,y:r.y+r.h*.56,hit:[Math.max(52,r.w*.84),Math.max(68,r.h*.78)],
    anchor:[p.x,p.y]}
}
export function approach(scene,e,taken){
  const c=scene.byHex.get(String(e.cell))
  if(!c||taken?.has(c))return null
  const o=face(scene.map,e)
  return W.blocker(scene.layers.interact,c,o,o.id)?null:c
}
export function landing(scene,e,taken){
  const p=scene.byHex.get(String(e.arrival)),q=scene.byHex.get(String(e.vertical.party))
  if(!p||!q||!p.near.includes(q)||taken.has(p)||taken.has(q))return null
  return {p,q}
}
export function refusal(combat){
  if(!combat?.active)return null
  return combat.ap<3?'Not enough action points.':'Finish combat first.'
}

// LADDER.FRM, turn 0. Both coatings use the same 27 by 134 source seat.
// Project the row-five wrist centre from the atlas ground pivot to the
// middle of the rails. The last rung is 17 source pixels below its
// neighbour. Advance one pitch per four contact keys, including the held
// contact at the join between mount and climb. Never move the walk root.
export function climbSeat(r,foot,skin,height,key,index){
  const heavy=skin==='T51b'
  const ppm=height*(heavy?164*1.09:.94*170)/310
  const mount=key==='LadderIn'?.5-.5*Math.cos(Math.PI*index/4):1
  const rise=key==='LadderIn'?0:key==='Climb'?index/4:2
  const x=r.x+r.w*.5+.289*.5*ppm
  const y=r.y+r.h*(96.5-rise*17)/134
  return {dx:(x-foot.x)*mount,dy:(y-foot.y)*mount}
}
