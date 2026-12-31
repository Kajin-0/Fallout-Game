// VCTYCOCL, elevation zero. Addresses are the surveyed floor's hexes,
// not screen positions. These are jobs in 2274, not resurrections of
// the original officials. Legacy actors keep their own gates and actions.
import {hex,occupancy,paths} from '../../world.mjs'
import {workers,guests,duty,chatter,reply} from './docket.mjs'
import {actorSource} from '../../zone.mjs'

export const matches=m=>m.id==='plaza'&&m.survey?.source==='vctycocl'&&m.elevation===0
// Old decorative IDs still feed the observation and aside books. Keep
// their Look points off the new working faces, without changing the map.
export function placeDetail(t,s){
  if(t.detail==='washTub'){
    // The steps aside belongs to the approach, not the ledger shelf.
    const jamb=s.ids.get('survey-124676')
    if(jamb?.o.proto==='sv-w904-904'){
      const {x,y}=hex(s.map,111,157)
      Object.assign(t,{subject:jamb.o.id,goal:{x,y,id:jamb.o.id},x:jamb.o.x,y:jamb.o.y+36,
        name:'Council threshold',label:'Look at the Council threshold'})
    }
  }else if(t.detail==='shroud'){
    const unit=s.ids.get('see-shroud')
    if(unit?.o.sourceId==='survey-77688'){
      const r=unit.rect
      Object.assign(t,{x:r.x+r.w*.56,y:r.y+18,hit:[48,22],
        name:'instrument housing',label:'Look at instrument housing',
        examine:'Two clasps hold the case shut. Only one still has a spring.'})
    }
  }else if(t.detail==='skirt'){
    // Inspect the marks at the foot of the end panel. Search the shelves above.
    const end=s.ids.get('see-skirt')?.o
    if(end?.sourceId==='survey-129028')Object.assign(t,{name:'marks on the floor',label:'Inspect marks on the floor',
      x:end.x+28,y:end.y+12,hit:[46,22],examine:'A muddy print just beyond the end of the shelves.'})
  }
}

export const households={
  service:[
    ['cnServant1',104,135,2],
    ['cnDuster',97,146,2,'Gallery cleaner','Peasant','All those boots on the benches. You’d think the vote went by height.'],
    ['cnLinen',125,202,0,'Linen hand','Peasant','Three changes of sheets. One change of water. Guess which I asked for.'],
    ['cnPorter',105,196,3,'Bottle porter','Jacket','The empty bottles go back in the same crate. Saves counting twice.'],
    ['cnDomestic',127,174,3,'Domestic servant','Peasant','The little room’s mine till somebody needs the towels.'],
    ['cnCook',156,165,3,'House cook','Peasant','He can tell you what the oven draws. Ask him what’s in it.'],
    ['cnKeeper',129,143,2,'Groundskeeper','Peasant','Walk on the paving, will you? I just got that patch to take.'],
    ['cnWash',158,191,1,'Wash hand','Peasant','Nine collars. Eight names. Somebody’s doing well.'],
    ['cnTray',116,186,1,'Table hand','Skirt','He likes the table by the door. Says he can hear his wife coming.'],
    ['cnRunner',119,139,2,'Office runner','Peasant','“Take it straight there.” Fine. Which there?']
  ],
  security:[
    ['councilGuard',113,157,3],['cnGuard1',141,187,2],
    ['cnLockdown1',110,159,3],['cnLockdown2',143,193,2],
    ['cnSergeant',139,199,2,'Watch sergeant','Combat','Relief takes the long way round. I want both sides checked.'],
    ['cnRelief',144,198,3,'Relief guard','Combat','Sit down in here and he finds you a corner to stand on.'],
    ['cnEast',132,149,2,'Garden sentry','Combat','Keep the walk clear. Even the First Citizen has to get through it.'],
    ['cnWest',98,172,3,'West watch','Combat','The parlor’s along this walk. Last door before the turn.'],
    ['cnInside',101,146,2,'Gallery guard','Combat','Gallery through here. Leave the way to the podium clear.']
  ],
  office:[
    ['galleryUsher',149,204,3],['cnCitizen1',117,167,2],['cnCitizen2',130,163,3],
    ['cnArchive',113,132,2,'Archivist','Skirt','No, we kept the old street numbers. We changed which end you count from.'],
    ['cnAccounts',121,148,3,'Council accountant','Vault','I know what the garden costs. I have no idea what it’s worth.'],
    ['cnExam',108,133,2,'Exam assistant','Vault','Mercer takes the answers out in reception. I count the pencils.'],
    ['cnJunior',115,144,3,'Junior labor clerk','Jacket','A transfer’s one sheet. Permission to transfer is the thick one.'],
    ['cnLegal',106,152,0,'Review clerk','Skirt','The public seats are in the next room. This is where we check the wording.'],
    ['cnEngineer',152,175,3,'Water engineer','Vault','They want a quieter pump. I’d settle for a second one.']
  ],
  patrons:[
    ['cnReader',112,177,2,'Newspaper reader','Jacket','Same editorial as last month. I liked it better when I agreed with it.'],
    ['cnBuyer',119,179,1,'Wine buyer','Skirt','I’m here for the bottles. That’s what I put on the expense slip.'],
    ['cnSurveyor',115,179,0,'Surveyor','Jacket','The walk home’s a quarter mile. Longer after the third glass.'],
    ['cnTutor',113,184,2,'Private tutor','Skirt','I give lessons here. They pay me by the hour and charge me by the cup.'],
    ['cnGuest',117,191,1,'House guest','Vault','One quiet afternoon. That was the arrangement.']
  ],
  family:[
    ['cnParent',134,178,3,'Citizen householder','Skirt','They built the watch post after we moved in. I sleep very well.'],
    ['cnSon',133,186,1,'Apprentice','Jacket','Mother wants me at a desk. I’m hoping for one that needs fixing.'],
    ['cnAunt',131,173,2,'Citizen aunt','Skirt','If he asks, you haven’t seen me. I’m off tea duty.'],
    ['cnPartner',149,160,3,'Engineer’s husband','Jacket','We get a fine view of the garden. Through the other house.'],
    ['cnSister',154,159,2,'Visiting sister','Skirt','I live here now. He still puts out the good towels.']
  ],
  public:[
    ['councilorMarsh',100,144,2],['proconsulExam',117,142,3],
    ['cnHost',117,174,2,'Parlor proprietor','Jacket','A stall’s private. The bill goes to the house. Depends what you mean by private.'],
    ['cnApplicant',116,140,1,'Citizenship applicant','Leather','I had all the answers until he looked at me.'],
    ['cnRetired',136,129,2,'Retired administrator','Skirt','We used to put the benches outside. Less pressure to finish on time.'],
    ['cnAppraiser',155,189,1,'Estate appraiser','Jacket','I count the chairs. Someone else decides who sits.']
  ]
}

const jobs=new Map()
for(const [group,people] of Object.entries(households)){
  for(const [id,c,r,dir,name,skin,line] of people)jobs.set(id,{group,c,r,dir,name,skin,line})
}
export function populate(z,map){
  for(const [id,{group,c,r,dir,name,skin,line}] of jobs){
    const guard=group==='security'
    let a=z.zoneActors.find(o=>o.id===id)
    if(!a&&name){
      a=actorSource({id,name,role:name,skin,ai:guard?'guard':'idle',hp:guard?48:26,
        faction:guard?'vcSecurity':'vcCitizen',scale:.92})
      Object.assign(a,{ambientRole:guard?'guard':'resident',label:'Talk to '+name,work:{reply:line,greeting:()=>reply(id)||line}})
      z.zoneActors.push(a)
    }
    if(!a)continue
    const {x,y}=hex(map,c,r)
    Object.assign(a,{x,y,dir,_homeX:x,_homeY:y,_homeDir:dir})
    if(!rounds[id]&&!workers.includes(id))a.watchDir=dir
    delete a.anchor
    delete a.duty
    delete a.patrol
  }
}
export function migrate(z){
  if(state.story.plazaPosts)return
  for(const a of z.zoneActors){
    const t=state.npcCombat?.[z.id+':'+a.id]
    if(!jobs.has(a.id)||!t||t.dead||t.moved||t.hostile||t.ko||t.prone||t.downed||t.hp<=0||t.workOrder)continue
    Object.assign(t,{x:a._homeX,y:a._homeY,dir:a._homeDir})
  }
  state.story.plazaPosts=true
}

// Minutes from midnight. A bare time calls the worker back to the post.
// Start and end of a watch are independent of the public desks.
export const rounds={
  cnServant1:[[0,102,137],[311,105,139],[415],[743,104,136],[809],[1060,102,137]],
  cnDuster:[[0,95,168],[322,94,147],[401],[485,95,164],[723,105,169],[1018,97,146],[1105,95,168]],
  cnLinen:[[0,124,203],[350],[495,117,186],[540],[850,120,193],[921],[1325,124,203]],
  cnPorter:[[0,106,202],[364],[453,109,187],[504],[698,110,190],[754],[1110,106,202]],
  cnDomestic:[[0,123,170],[340],[469,134,182],[707,128,183],[780],[1097,135,176],[1218],[1320,123,170]],
  cnCook:[[0,145,165],[308],[478,153,170],[536],[720,151,174],[785],[1057,153,176],[1124],[1305,145,165]],
  cnKeeper:[[0,139,153],[328,144,139],[489],[752,135,128],[831,144,139],[1010],[1151,139,153]],
  cnWash:[[0,155,179],[355,154,177],[421],[670,154,177],[751],[1030,152,182],[1168,155,179]],
  cnTray:[[0,124,201],[370,122,205],[540],[710,117,181],[795],[1120,119,185],[1240],[1350,124,201]],
  cnRunner:[[0,104,138],[421,113,134],[466],[690,115,145],[737,105,137],[801],[912,121,154],[960],[1049,104,138]],
  cnGuard1:[[0,144,199],[349],[751,137,199],[798],[1012,144,199]],
  cnSergeant:[[0,144,201],[313,142,197],[435],[724,147,200],[804],[1054,144,201]],
  cnRelief:[[0,141,187],[302,147,195],[390],[743,144,192],[814],[987,147,195],[1050,141,187]],
  cnEast:[[0,144,139],[86,139,154],[191],[313,139,154],[389],[747,144,139],[794],[1152,139,154],[1296,144,139]],
  cnWest:[[0,95,164],[44,92,196],[147],[263,95,164],[333],[733,92,196],[821],[1201,95,164]],
  cnCitizen1:[[0,128,184],[438],[528,105,137],[728,112,182],[810,105,137],[1024],[1085,128,184]],
  cnCitizen2:[[0,154,158],[457],[537,118,149],[755,115,189],[836,118,149],[1001],[1088,154,158]],
  cnExam:[[0,107,131],[396,109,132],[450],[777,111,134],[824],[1031,107,131]],
  cnAccounts:[[0,120,155],[448],[715,122,153],[796],[1041,120,155]],
  cnJunior:[[0,112,149],[440],[741,113,150],[805],[1013,112,149]],
  cnArchive:[[0,111,129],[366,114,130],[486],[725,113,128],[775],[1039,111,129]],
  cnLegal:[[0,108,155],[455],[729,104,152],[791],[1070,108,155]],
  cnEngineer:[[0,153,160],[460],[552,144,139],[699,153,173],[839,155,167],[983],[1283,153,160]],
  cnHost:[[0,127,202],[389],[1410,127,202]],
  cnReader:[[0,132,186],[469],[706,91,200],[819],[1161,132,186]],
  cnSurveyor:[[0,144,167],[510,157,186],[727],[826,157,186],[1102],[1245,144,167]],
  cnTutor:[[0,124,169],[479,133,181],[709],[817,133,181],[1092],[1259,124,169]],
  cnBuyer:[[0,144,169],[527,140,131],[756],[830,140,131],[1063],[1204,144,169]],
  cnGuest:[[0,127,183],[448,129,187],[715],[823,129,187],[1155],[1310,127,183]],
  cnParent:[[0,132,169],[414],[683,135,184],[797],[1098,133,181],[1280,132,169]],
  cnSon:[[0,132,174],[390],[537,146,189],[731,139,153],[805,146,189],[1036],[1297,132,174]],
  cnAunt:[[0,133,173],[398],[714,130,183],[799],[1144,134,182],[1271,133,173]],
  cnPartner:[[0,147,163],[406],[732,151,168],[797],[1132,154,178],[1301,147,163]],
  cnSister:[[0,153,154],[402],[693,150,171],[772],[1166,154,177],[1290,153,154]],
  cnApplicant:[[0,91,200],[437,115,157],[498],[744,95,168],[831],[1006,91,200]],
  cnRetired:[[0,157,174],[453],[726,116,180],[817],[1095,151,167],[1229,157,174]],
  cnAppraiser:[[0,145,168],[481],[565,137,130],[702],[872,121,149],[976],[1113,145,168]]
}

// Each pair straddles one real moving leaf. Flood from the pads when
// topology changes. A route between two houses can need several leaves,
// including ones closed behind a resident while they were talking.
export const leaves=[
  ['dome-2',111,155,111,153],
  [91832,116,136,115,134],[92452,111,139,111,137],[93072,107,142,106,140],
  [93692,102,145,101,143],[97644,101,147,100,149],[101520,113,141,113,143],
  [102404,103,147,104,149],[118140,120,144,121,146],
  [167848,111,186,112,184],[214836,121,199,122,201],
  [208364,138,188,137,186],[185160,131,179,130,181],[176048,132,176,131,174],
  [167052,128,173,127,175],[157732,124,173,123,171],
  [191772,148,173,149,171],[181468,151,166,151,164],[165852,150,160,151,159],
  [166256,146,161,145,163],[186972,153,167,154,165],[197868,153,170,154,172],
  [239956,143,206,142,204]
]
const floors=new WeakMap()
function passages(s){
  const areas=new Map()
  function area(c){
    if(!c||areas.has(c))return areas.get(c)
    const links=[]
    const queue=[c]
    areas.set(c,links)
    for(const cell of queue)for(const next of cell.near)if(!areas.has(next)){
      areas.set(next,links)
      queue.push(next)
    }
    return links
  }
  for(const [n,x,y,u,v] of leaves){
    const id=typeof n==='number'?'survey-'+n:n
    const door=s.ids.get(id)?.o.door
    if(!door||door.open||door.locked)continue
    const a=area(s.at(hex(s.map,x,y))),b=area(s.at(hex(s.map,u,v)))
    if(!a||!b||a===b)continue
    a.push({to:b,id,x,y})
    b.push({to:a,id,x:u,y:v})
  }
  floors.set(s,areas)
  return areas
}
function passage(m,a,goal){
  const s=m.scene,cell=s.at(a),dest=s.at(hex(s.map,goal.x,goal.y))
  if(cell===dest)return goal
  const areas=floors.get(s)||passages(s),start=areas.get(cell),end=areas.get(dest)
  if(start===end||!start||!end)return goal
  const queue=new Map([[start,null]])
  for(const [room,first] of queue)for(const via of room){
    if(queue.has(via.to))continue
    const pad=first||via
    if(via.to!==end){queue.set(via.to,pad);continue}
    if(cell.col!==pad.x||cell.row!==pad.y||a.x!==cell.x||a.y!==cell.y)return pad
    m.openPublic(pad.id)
    return
  }
}
// Visitors enter at reception only after the player calls the docket
// from inside the gallery. They walk back there after judgment.
export function delegation(z,map,chamber){
  z.gallery=true
  for(const [id,home] of Object.entries(guests)){
    const src=chamber.zoneActors.find(a=>a.id===id)
    const {x,y}=hex(map,...home)
    const a={...src,x,y,_homeX:x,_homeY:y,_homeDir:src.dir,
      showWhen:()=>!!state.story.plazaCalled&&(!src.showWhen||src.showWhen())}
    delete a.anchor
    delete a.patrol
    z.zoneActors.push(a)
  }
}

for(const id of workers)if(!guests[id])rounds[id]??=[[0]]
function order(id,minute){
  const floor=duty(id,minute,state.story)
  return floor||rounds[id]?.findLast(([start])=>start<=minute%1440)||[0]
}
export const work={
  ids:Object.keys(rounds),passage,nightOrders:true,chatter,order,
  goal(a){
    const [c,r]=guests[a.id]||[jobs.get(a.id).c,jobs.get(a.id).r]
    const slot=duty(a.id,state.clockMin,state.story)
    const [,x=c,y=r]=slot||(state.story.vcLockdown?[]:order(a.id,state.clockMin))
    return {x,y,face:slot?(y<=145?[96,147]:[94,144]):x===c&&y===r?null:[c,r]}
  }
}
// A person leaving the gallery or the public hall can meet an incoming
// line head on. Only the outside rank steps aside, off the threshold.
// Never route a worker through the other person, a leaf or a reserved hex.
function yieldDoor(at,cell,occupied,passing){
  const key=at.col+','+at.row
  let opening,places
  if(key==='111,155'){
    opening=[111,154]
    places=[[112,155],[112,156],[111,156]]
  }else if(key==='101,147'||key==='102,148'){
    opening=[101,148]
    places=key==='101,147'?[[101,146],[102,147],[102,146]]:[[102,147],[103,148]]
  }else return
  if(!passing(cell(opening)))return
  return places.map(cell).find(c=>at.near.includes(c)&&!occupied.has(c))
}
// In the third row two chairs bound a two-hex recess. An arriving
// listener must leave the last way out open for a walker or the player.
function holdSeat(next,cell,occupied){
  const left=next.col===101&&next.row===160
  if(!left&&!(next.col===103&&next.row===159))return false
  return occupied.has(cell(left?[103,159]:[101,160]))&&
    (occupied.has(cell([102,159]))||occupied.has(cell([102,160])))
}
export const courtWork={...work,ids:[...work.ids,...Object.keys(guests)],yieldDoor,holdSeat}

// Only the original bar top may stand between a guest and the proprietor.
export function service(m){
  const talk=m.talk
  function serves(t,c){
    const s=m.scene
    if(t.id!=='cnHost'||!c||t.dead||t.moved||t.hostile||s.at(t)!==s.at(hex(s.map,117,174))||
      c.row!==179||![117,118].includes(c.col)||s.trace(c,t,'sight'))return false
    const top=s.trace(c,t,'interact')?.id
    return ['survey-161696','survey-161608'].includes(top)&&!s.trace(c,t,'interact',top)
  }
  m.atCounter=(t,p)=>serves(t,p.cell)
  m.talk=(t,from)=>{
    if(t.id!=='cnHost'||t.dead||t.moved||m.scene.at(t)!==m.scene.at(hex(m.scene.map,117,174)))return talk(t,from)
    const s=m.scene,{cost}=paths(from,{occupied:occupancy(s,m.actors())})
    return [117,118].map(x=>s.at(hex(s.map,x,179))).find(c=>cost.has(c)&&serves(t,c))||talk(t,from)
  }
}
