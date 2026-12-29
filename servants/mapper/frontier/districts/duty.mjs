// Occupied workstations on the stock city maps. A timetable selects a
// destination, never a position. The regular patrol tick owns every step.
import {occupancy,route} from '../../world.mjs'

const jobs={
  stacksTenements:['wash-cock',[
    ['washHand','Washhouse hand','Skirt','servant','Worn cuffs, wrung out and turned back.',
      [[1419,575],[1335,511],[1587,831],[1671,703]],'01 12 23 3'],
    ['lineMender','Line repairer','Peasant','servant','A patch of dry cloth over each knee.',
      [[2217,1055],[2007,959],[1881,799],[2007,831]],'01 12 21 3'],
    ['stackPorter','Bunk attendant','Vest','servant','Twine for matching bundles, looped round one wrist.',
      [[1923,1023],[1965,1119],[1797,927],[1839,959]],'02 21 10 3']
  ]],
  outerCourtyard:['gate-drain',[
    ['yardGuard2',null,null,null,null,
      [[11667,6208],[11877,6048],[11373,6112],[11793,6112]],'01 02 03 20'],
    ['freightRunner','Caravan porter','Jacket','resident','Dust up to the knees. One shoulder of the jacket is rubbed smooth.',
      [[11373,6368],[11541,6176],[11331,6016],[11163,6272]],'01 12 23 3'],
    ['gatePetitioner','Permit applicant','Skirt','resident','The same fold in a piece of paper, over and over.',
      [[8391,3904],[8769,3744],[8937,3872],[9063,3968]],'01 12 23 3']
  ]],
  vcDowntown:['gate-light',[
    ['civicCourier','Dispatch clerk','Vest','citizen','Walking with a stiff bundle of forms tucked under one arm.',
      [[11793,6752],[11667,6720],[11373,6624],[11247,6528]],'01 12 23 3']
  ]],
  vcCouncil:['public-stand',[
    ['galleryUsher','Council attendant','Jacket','citizen','Immaculate cuffs. Eyes on the public seats.',
      [[12591,6528],[12633,6624],[12843,6464],[13011,6464]],'01 10 02 3']
  ]],
  vcMaintenance:['turning',[
    ['benchHand','Bench hand','Peasant','servant','Grease inside the elbows. Clean fingertips.',
      [[1125,574],[1293,446],[1293,574],[999,414]],'01 12 20 3']
  ]],
  vcVault8:['triage-light',[
    ['wardOrderly','Ward orderly','Skirt','citizen','Her sleeves are rolled clear of the wash water.',
      [[10197,4064],[10323,4032],[10407,3968],[10491,3904]],'01 12 21 30']
  ]]
}

export function watch(minute){
  const h=Math.floor(minute/60)%24
  return h<6||h>=20?3:h<12?0:h<16?1:2
}

export function staffPosts(z,{m,s}){
  const book=jobs[z.id]
  if(!book||!s.ids.has(book[0]))return
  for(const [id,name,skin,role,examine,points,routine] of book[1]){
    let a=z.zoneActors.find(t=>t.id===id)
    const [x,y]=points[0]
    const cell=s.at({x,y})
    // A removed station or an editor relocation takes precedence.
    if(!cell||cell.x!==x||cell.y!==y||!cell.near.length)continue
    if(!name){
      if(!a||a.x!==x||a.y!==y||a.patrol?.length)continue
    }else{
      if(a||m.actors.some(t=>s.at(t)===cell)||m.exits.some(e=>e.cell[0]===cell.col&&e.cell[1]===cell.row))continue
      a={id,name,skin,x,y,dir:3,scale:.90,ambientRole:role,label:'Talk to '+name,examine,
        _homeX:x,_homeY:y,_homeDir:3,fieldSpec:{hp:26,ac:6,dt:0,dr:8,flee:true,
          faction:role==='servant'?'stacks':'vcCitizen',weapon:null,skill:45,xp:0,caps:0,loot:{}}}
      z.zoneActors.push(a)
    }
    a.duty={points,shifts:routine.split(' ').map(part=>[...part].map(Number))}
  }
}

// Only called at the next step, never while drawing or interpolating.
// Retain coordinates only. Door changes, reloads and cache eviction
// can replace every cell in the graph between calls.
export function workStep(a,live,minute,player,edge){
  const s=live.scene,at=s.at(a),shift=watch(minute)
  const prev=a._job,plan=a.duty.shifts[shift]
  const index=prev?.shift===shift?prev.index:0
  const [x,y]=a.duty.points[plan[index]],goal=s.at({x,y})
  if(!at||!goal||goal.x!==x||goal.y!==y)return null
  if(a.x===x&&a.y===y){
    a._job={shift,index:(index+1)%plan.length}
    a._pauseT=plan.length===1?4:3+idDelay(a.id)
    return null
  }
  const occupied=occupancy(s,[...live.actors(),player])
  if(player&&(s.at(player)===at||player.nextCell===at)&&at===goal)return null
  occupied.delete(at)
  const path=route(at,goal,{occupied,limit:12})
  if(!path)return null
  const c=path[0]||goal
  if(edge(c)||occupied.has(c)||s.trace(a,c,'move'))return null
  a._job={shift,index}
  return [c.x,c.y]
}

function idDelay(id){
  return id.charCodeAt(id.length-1)%4
}
