// New M01 campaigns only. Keep the previous edition and its save addresses
// intact. These are hex addresses on the surveyed ground floor.
import {hex,occupancy,paths} from '../../world.mjs'

export {opening as start} from '../current.mjs'
export const door='survey-152032'
const fittings=[
  ['wash-screen','oilcloth',125,150,.82],
  ['wash-shade','lean-to',124,150,1],
  ['wash-bed','bedroll',125,151,1],
  ['wash-gauge','rotary-pump',124,144,1],
  ['wash-grille','round-grate',122,145,1],
  ['chain','sv-i61-135',124,173,1],
  ['works-hatch','square-hatch',130,163,1],
  ['works-drum','drum',131,164,.85,[18,0]],
  // Same pair, axes, pins and scale as Courtyard 57112 + 61972.
  ['service-counter','sv-s406-404',119,163,1],
  ['service-end','sv-s407-405',120,165,1]
]
export const streetArt=[...fittings.map(row=>row[1]),'metal-roof']
const xy=c=>[c.x,c.y]
const at=(map,col,row)=>hex(map,col,row)
const flat=new Set(['wash-grille'])
export function streetMap(map){
  if(map.id!=='outer-court'||map.elevation!==0||map.survey?.source!=='vctyctyd')return map
  // Only the corner in front of the locker fades. Its wire and lamp
  // retain the original footprints, line of sight and collision.
  const foreground=new Set(['survey-165640','survey-165728','survey-165816','survey-165904'])
  const objects=map.objects.map(o=>foreground.has(o.id)?{...o,wireFront:true}:o).concat(fittings.map(([id,proto,col,row,scale,offset])=>{
    const {x,y}=at(map,col,row)
    return {id,proto,x,y,scale,...id==='wash-shade'&&{purpose:'Awning beam'},
      ...(id==='wash-screen'||id==='wash-shade')&&{bundle:'wash'},...offset&&{offset},solid:!flat.has(id),sight:false,
      ...!proto.startsWith('sv-')&&{foot:[28,12]}}
  }))
  return {...map,objects}
}
const stops={
  dose:['wash-bed','Toma','Toma lies under the wash awning. Two ways out to the clinic.',[124,151],[125,152],[124,152]],
  cache:['chain',"Connar’s locker",'Two chalk ticks below the hood. The latch faces the lane, outside the wire.',[123,173],[124,172]],
  pump:['wash-grille','Storm grate','Chalk ticks on the return pipe. The grille is bolted down.',[121,145],[122,146],[122,144]],
  gauge:['wash-gauge','Return gauge','The pipe on the rinse line runs to the clinic.',[124,145],[123,145],[125,144]],
  cellarHatch:['works-hatch','Stacks cellar hatch','A ladder below the open trapdoor. A chain hangs under the barrel.',[130,162],[129,163],[130,164]],
  toolBarrel:['works-drum','Tool barrel','A length of chain runs underneath the barrel to the hatch.',[131,163],[130,164],[132,164]],
  console:['service-counter','Processing counter','Public intake terminal. The checkpoint is around the corner.',[120,163],[120,164],[120,162]],
  laundry:['wash-screen','Laundry shelter','A canvas screen keeps road dust off the washing. Two chalk ticks point down the lane toward the fence.']
}
const docket=['public-docket','Checkpoint ID terminal','Public intake terminal. Vance watches the door beside it.',[119,167],[121,166],[120,167]]

// Never search across a wall for a public return. Even with d09 open,
// the door hex and its inward neighbors are outside this search.
export function publicReturn(z,scene,cell,clear){
  const same=([x,y])=>cell.x===x&&cell.y===y
  const checkpoint=same(z.workReturn)
  if(!checkpoint&&!same(z.workLadder)&&!same(z.workStart))return
  const seen=new Set([cell])
  for(const p of seen){
    if(clear(p))return p
    for(const next of p.near){
      if(checkpoint&&next.y<cell.y)continue
      if(!scene.trace(cell,next,'move'))seen.add(next)
    }
  }
}
export function staffStreet(z,m){
  // Keep the original home and occupation. Two old straight patrol
  // legs crossed the new spawn and the barrel's picking surface.
  for(const [id,track] of Object.entries({yardServ1:[[128,167],[125,164]],yardCaravan2:[[119,159],[117,155]]})){
    const a=z.zoneActors.find(t=>t.id===id)
    const yard=a.patrol
    const lane=[yard[0],...track.map(p=>xy(at(m,...p)))]
    Object.defineProperty(a,'patrol',{configurable:true,enumerable:true,
      get:()=>state?.story?.workStreet?lane:yard})
  }
  const {x,y}=at(m,118,167)
  const post=SERVANTS_ZONES.processingGate.targets.keeper
  z.zoneActors.push({id:'keeper',name:post.name,label:post.label,examine:post.examine,
    skin:SERVANTS_NPCS.keeper.skin||'Combat',appearance:SERVANTS_NPCS.keeper.appearance,
    dir:2,x,y,_homeX:x,_homeY:y,_homeDir:2,watchDir:2,showWhen:()=>!!state.story?.workStreet})
}
export function bindStreet(z,m){
  const {map,ids}=m.scene
  const {approach,closeTo,hidden}=m
  // The older, narrow building has a wall at the new terminal position.
  const stations=ids.has('public-docket')?{...stops,console:docket}:stops
  for(const [id,[subject,name,examine,...sides]] of Object.entries(stations)){
    const {o,rect:r}=ids.get(subject)
    const look=id==='laundry'
    const ground=id==='dose'||id==='pump'||id==='cellarHatch'
    const y=id==='dose'?o.y-22:look?r.y+r.h*.44:r.y+r.h*.5
    z.zoneProps[id]={subject,name,examine,look,street:true,reach:ground?'pickup':'use',
      x:look?r.x+r.w*.28:subject==='service-counter'?r.x+r.w*.66:id==='toolBarrel'?o.x+18:o.x,y,hit:look?[96,66]:id==='dose'?[152,74]:[Math.min(142,r.w*.9),Math.max(50,r.h*.8)],
      label:(look?'Look at ':id==='dose'?'Help ':'Use ')+name,
      goal:{id:subject,x:o.x,y:o.y},anchor:look?xy(o):xy(at(map,...sides[0]))}
  }
  const leaf=z.zoneProps['part-'+door]
  delete z.zoneProps['part-'+door]
  z.zoneProps.hatch={...leaf,street:true,label:'Processing checkpoint',name:'Processing checkpoint',
    examine:'Vance checks clearance here. The public counter is around the corner.'}
  const faces=item=>{
    const sides=item.subject===door?[[117,167]]:stations[item.id||item.actionId]?.slice(3)||[]
    return sides.map(p=>m.scene.at(at(map,...p))).filter(c=>c&&!m.trace(c,item.goal,'interact',item.subject))
  }
  for(const id of [...Object.keys(stops),'hatch'])z.zoneProps[id].actionId=id
  // The roof overhang covers the refusal hex as well as the office.
  const inside=()=>m.siteAt?m.siteAt(player.cell)==='processingAnnex':player.y<ids.get(door).o.y&&m.roomAt(player)===m.roomAt(ids.get('survey-145928').o)
  m.approach=(item,from)=>{
    if(!item.street||item.subject===door&&inside())return approach(item,from)
    const occupied=occupancy(m.scene,m.actors()),sides=faces(item).filter(c=>!occupied.has(c))
    if(sides.includes(from))return from
    const {cost}=paths(from,{occupied})
    // At the corner use the west lip first. Its hand remains visible
    // beside the tall locker. Keep the second face for a blocked lane.
    if(item.subject==='chain'&&cost.has(sides[0]))return sides[0]
    return sides.filter(c=>cost.has(c)).sort((a,b)=>cost.get(a)-cost.get(b))[0]
  }
  m.closeTo=(item,p)=>item.street&&!(item.subject===door&&inside())?faces(item).includes(p.cell):closeTo(item,p)
  m.hidden=item=>item?.street?false:hidden(item)
  m.insideOffice=inside
  m.fitting={image:m.fixtureImage('chain'),lid(open){
    const motion=m.container('chain',open)
    audio.play(open?'lockerOpen':'lockerClose')
    renderScene16()
    return motion
  }}
}
export function paintStreet(m,list,g,art){
  // The short awning and the weather hood share existing zinc artwork.
  // The supports, not the overhang, occupy the working hexes.
  const sheet=art.get('metal-roof')?.image
  if(sheet)for(const [id,dx,dy,w,h] of [['wash-bed',-196,-243,318,140],['chain',-59,-246,119,56]]){
    const {x,y}=m.scene.ids.get(id).o
    list.push({y:y+11,draw:()=>{
      // The low sheet crosses a standing head at the foot of the bed.
      const near=id==='wash-bed'&&m.buildings&&Math.hypot(player.x-x,player.y-y)<235
      g.save()
      if(near)g.globalAlpha*=.24
      g.drawImage(sheet,x+dx,y+dy,w,h)
      g.restore()
    }})
  }
  if(!state.story.tomaSaved||state.story.tomaRecovery?.phase==='waiting'){
    const {x,y}=m.scene.ids.get('wash-bed').o
    list.push({y:y+10,draw:()=>drawCast('Jacket',2,m.buildings?'body/Supine:0':204,x,y+10,armorSize*.92,false,'dose')})
  }
  // Paint the same two short witness marks on the case and the drain.
  for(const [id,dy] of [['chain',-92],['wash-grille',-8]]){
    const {x,y}=m.scene.ids.get(id).o
    list.push({y:y+1,draw:()=>{
      g.save();g.translate(x,y+dy);g.strokeStyle='#e9e4bd';g.lineWidth=3
      g.beginPath()
      for(const dx of [-14,-4]){g.moveTo(dx,5);g.lineTo(dx+6,-6)}
      g.stroke();g.restore()
    }})
  }
}
