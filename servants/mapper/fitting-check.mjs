import {integrityNotes,panels} from './clearance.mjs'
// Editor advice only. Do not derive gameplay collisions or map validity from
// a guessed use. Source compositions and archived placements are immutable.
import {exception} from './frame-fit.mjs'
import {identity} from './piece-use.mjs'
import {studies} from './recovered.mjs'
import {structure} from './shell.mjs'
import {assemblyParts} from './construction.mjs'
const fixed=new Set(['study-line','study-riser','study-bath','study-post'])
const surfaces=new Set(['office-correspondence-desk','board-table','worktop-u','plank-table','tool-bench','writing-desk','clean-steel-desk','office','desk','metal-manager-desk','office-desk-long-side'])
const ends=new Set(['turn-elbow','intake-elbow','turn-rust','endcap','feed-pipe','standpipe-west','three-tap-pipe','signal-stack'])
const point=o=>[o.x+(o.offset?.[0]||0),o.y+(o.offset?.[1]||0)-(o.lift||0)]
const dist=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])

// This installation uses surveyed wall sockets on a compact field.
// Check differences between pins so a translation of the group is legal.
// Never turn the plant into a constraint on unrelated industrial sites.
function intakeNotes(map,notes){
  const main=map.objects.filter(o=>o.bundle==='turnout-main')
  if(!main.length)return
  const valve=main.find(o=>o.proto==='sv-w589-64')
  const warn=(o,code,text)=>notes.push({id:o.id,physical:false,code,text})
  if(!valve)return warn(main[0],'PIPE_VALVE','Restore the valve between the two return pipes.')
  const [x,y]=point(valve)
  const at=(o,u,v,tolerance=1)=>{
    const [a,b]=point(o)
    return Math.abs(a-x-u)<=tolerance&&Math.abs(b-y-v)<=tolerance
  }
  // Gecko tunnels and the tanker plant share this PAP3 joint.
  const sockets=[['sv-w588-63',-126,32],['sv-w587-62',126,-32],
    ['sv-w590-65',-42,32],['sv-w590-65',84,0]]
  if(main.length!==5||main.some(o=>(o.scale??1)!==1)||
     sockets.some(([id,u,v])=>!main.some(o=>o.proto===id&&at(o,u,v))))
    warn(valve,'PIPE_JOINT','Check both downward returns and both short couplings against the recovered tanker installation.')
  if(map.id!=='diversion')return
  const parts=new Map(map.objects.map(o=>[o.id,o]))
  const tank=parts.get('water-unit')
  if(tank?.proto!=='cistern'||!at(tank,-11,-338,2))
    warn(valve,'PIPE_SUPPLY','Check the tank in the service bay and its covered supply under the threshold.')
  for(let i=0;i<6;i++){
    const grate=parts.get('channel-'+i)
    if(grate?.proto!=='iron-grate'||!at(grate,109+64*1.53*i,85+48*1.53*i,2)){
      warn(grate||valve,'PIPE_RECEIVER','Check the receiving grate and continuous covered channel along the field.')
      break
    }
  }
}

export function fittingNotes(map,reg,templates=[]){
  const notes=integrityNotes(map,reg),groups=new Map(),walls=[],tops=[],parts=[]
  notes.push(...structure(map,reg,true).warnings)
  if(!map.survey)intakeNotes(map,notes)
  const reported=new Set(notes.map(f=>f.id))
  // Check recent source assemblies while their definition is available.
  // User groups and old maps without that definition remain unrestricted.
  const known=new Map(templates.filter(t=>t.study).map(t=>[t.id,t]))
  const note=(o,text,physical=false)=>notes.push({id:o.id,physical,text})
  for(const o of map.objects){
    if(o.prefab?.instance&&(fixed.has(o.prefab.source)||known.has(o.prefab.source))){
      const k=o.prefab.instance
      if(!groups.has(k))groups.set(k,[])
      groups.get(k).push(o)
    }
    const piece=reg.get(o.proto)
    const warn=(code,text)=>notes.push({id:o.id,physical:false,code,text})
    if(!map.survey&&!piece?.survey){
      if(o.proto==='timber'&&o.door&&o.prefab?.source?.startsWith('block-'))warn('MINE_ENTRY','Rock mine portal. Use a board frame and close the remaining frontage for a farm.')
      if(o.proto==='overflow-sluice')warn('WATER_DROP','Cave fall. Verify a high source, backing and receiving water. Use a covered drain for level ground.')
      if(['wire-corral','rail','safety-u','safety-v'].includes(o.proto)&&piece){
        const u=piece.axis==='u'
        const adjacent=map.objects.some(t=>t.proto===o.proto&&Math.abs(t.x-o.x-piece.span*(u?96:64))<1&&Math.abs(t.y-o.y-piece.span*(u?-24:48))<1)
        if(adjacent)warn('REPEAT_END','Adjacent corners or rail terminals. Continue the straight course on this axis and reserve the return for a junction.')
      }
    }
    if(piece?.fitIssue)warn(piece.fitIssue,'Check the sheet alias, frame and hash. Catalog sizing retained.')
    else if(o.scaleFromFrame&&!piece?.calibration)warn('MISSING_FRAME','The saved scale needs the reviewed frame catalog.')
    else if(piece?.calibration&&!piece.frameFit.control){
      const c=piece.calibration,scale=o.scale??1
      if(o.pivot&&o.pivot.some((v,i)=>Math.abs(v-c.pivot[i])*[c.width,c.height][i]>1))
        warn('EDITED_PIN','Custom contact. Check the floor line before changing facing.')
      if(o.scaleFromFrame&&Math.abs(scale-1)>.15)
        warn('FRAME_SCALE',Math.abs(scale-c.width/piece.width)<.02?
          'Possible double conversion. The brush already uses source dimensions.':'Check intentional variation against the original frame.')
      else if(exception(piece,o)==='Existing scale'&&Math.abs(scale*piece.width/c.width-1)>.15)
        warn('CATALOG_SCALE','Legacy size retained. Check the existing footprint before switching to source scale.')
    }
    if(reg.get(o.proto)?.layer==='walls')walls.push(o)
    if(surfaces.has(o.proto))tops.push(o)
    if(ends.has(o.proto))parts.push(o)
  }
  for(const list of groups.values()){
    const first=list[0],id=first.prefab.source
    const study=known.get(id)?.study||studies.find(s=>s.id===id)
    const d=templates.find(t=>t.id===id)
    const expected=new Set(list.map(o=>o.prefab.local))
    if(expected.size!==study.count){
      note(first,study.name+' is incomplete. Check backing, ends and supports against the intact set.',true)
      continue
    }
    if(!d)continue
    const src=assemblyParts(map,reg,d),pins=new Map(src.map(p=>[p.id,p]))
    const pairs=list.map(o=>[o,pins.get(o.prefab.local)])
    const bad=pairs.find(([o,p])=>!p||p.proto!==o.proto||!!p.flip!==!!o.flip)
    if(bad){note(bad[0],study.name+' has a different part or facing. Only the source view has verified joins.',true);continue}
    const resized=pairs.find(([o,p])=>(o.scale??1)!==(p.scale??1)||String(o.pivot)!==String(p.pivot))
    if(resized)note(resized[0],study.name+' has a changed scale or pivot. Compare seams against its source before reuse.')
    // Compare translations instead of world coordinates. A moved first
    // member must not make every other part look displaced.
    const shifts=pairs.map(([o,p])=>point(o).map((v,i)=>v-point(p)[i]))
    const median=i=>shifts.map(a=>a[i]).sort((a,b)=>a-b)[Math.floor(shifts.length/2)]
    const center=[median(0),median(1)],i=shifts.findIndex(v=>dist(center,v)>1)
    if(i>=0)note(list[i],study.name+' has a displaced join. Check its pin and lift against the complete example.',true)
  }
  const scale=map.survey?1.33:1
  for(const o of map.objects){
    if(o.prefab?.instance&&(fixed.has(o.prefab.source)||known.has(o.prefab.source))||map.survey&&o.id.startsWith('survey-'))continue
    const k=o.proto,info=identity[k]
    // Proximity is only a cue. A thin wall or an unfamiliar work surface
    // may support the piece even if its nominal pin is farther away.
    const near=(others,d)=>others.some(s=>o!==s&&dist([o.x,o.y],[s.x,s.y])<=d*scale)
    if(k==='crt'||panels.has(k)&&k!=='workshop-sidelights'||reported.has(o.id))continue
    if(info?.[1]==='incomplete'){note(o,info[0]+'. The last section is clipped. Remove this fragment or use a complete main.',true);continue}
    if(info?.[1]==='restricted')note(o,info[0]+'. Confirm the story calls for this here or leave the space clear.')
    else if(info?.[1]==='uncertain')note(o,'Unverified part. Check its neighbours in a source room before use.')
    else if(info?.[1]==='wall'&&!near(walls,132))note(o,info[0]+' has no nearby backing wall. Check the mount or use a complete bay.')
    else if(k==='book'&&(o.lift>0||o.offset?.[1]<-10)&&!near(tops,82))note(o,'Raised book without a known work surface. Check the desk or lower the book.')
    else if(ends.has(k)&&!near(parts,106))note(o,'Isolated pipe or machinery part. Check both ends or use Return main and louvres.')
    else if(info?.[1]==='part'&&!ends.has(k)&&!o.bundle)note(o,info[0]+' needs a matching assembly. Check the end pieces.')
  }
  return notes
}
