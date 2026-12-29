import {fitStations} from './stations.mjs'
import {wards} from './ward-streets.mjs'
import {works} from './works-yard.mjs'
import {streetPlan} from './street-plan.mjs'

// Turn off the old fork at the meter, not through the steam works.
// A worn haul road bends south of the tap. Continuous dry walking edge
// on the north side, with a separate loading bay behind the weigh office.
function meter({parts,pad,rows,yard,wing,remove,move,run}){
  yard('loam')
  rows(9,'settled',[-7,4],[-8,6],[-9,16],[-13,18],[-18,26],[-18,26],[-18,26],[-18,26],[-10,23],[-8,17],[-6,11],[-5,9])
  rows(12,'worn-pack-road',[-7,2],[-14,9],[-20,25],[-20,25],[-6,25],[2,11],[3,8])
  rows(14,'rut',[-18,6],[-3,24],[3,11])
  pad(2,-4,4,14,'settled')
  pad(3,-4,2,12,'worn-pack-road')
  pad(2,4,4,4,'cement')
  pad(3,8,2,4,'cement')
  pad(-4,11,10,2,'cement')
  pad(-3,11,4,2,'pavers')
  pad(-6,9,3,3,'worn-pack-road')
  pad(6,6,9,6,'cement')
  pad(13,7,2,4,'plates')
  pad(8,11,5,2,'plates')
  pad(9,13,2,1,'tread')
  pad(3,18,4,3,'cement')
  pad(-4,17,5,1,'patchwork')
  rows(11,'fine-scree',[-9,-6],[-10,-6],[-12,-9])
  rows(17,'fine-scree',[-10,-7],[-11,-7],[-10,-6],[-9,-5])
  rows(11,'fine-scree',[15,18],[14,20],[16,23])
  pad(-4,14,10,1,'rut')
  pad(-9,15,11,1,'rut')
  pad(0,13,4,1,'tread')
  pad(3,16,2,2,'tread')

  // Enlarge the wash room on its blind side. The new wet bay and
  // changing recess share a single lid with the original entrance.
  remove('bath-left-1 bath-left-2 bath-left-3 bath-grip damper')
  wing('bath',-5,5,2,5,'corrugation','pavers')
  run('wet-back',-5,5,'scrap','bath')
  run('wet-end',-5,5,'braced rust braced','bath',true)
  run('wet-stop',-5,10,'scrap','bath',true)
  move('bath-first',-4.22,5.85)
  move('bath-second',-3,5.85)
  move('bath-waste',-3.6,6.87)
  run('screen',-2.3,5,'rust rust','bath')
  // The screen meets the far side of both trays. Keep the outside drums
  // clear of the braced return, even when only its sill is visible.
  move('broken',-5.94,9.176)
  for(const id of ['ld-wet-end-3','ld-wet-stop-1'])parts.get(id).behind=['broken']
  for(const id of ['ld-screen-1','ld-screen-2','ld-wet-back-1'])
    parts.get(id).behind=['bath-first','bath-second']
  const baths=parts.get('bath-front-2')
  baths.proto='frame'
  baths.door={...baths.door,leaf:'staff-door-u'}
  // Keep the inlet, floor run and its two collision prints. Replace the
  // unsupported duct bridge with floor machinery on either side of the tap.
  remove('cooling-brace-0 cooling-brace-1 cooling-head cooling-bar')
  for(const [id,proto] of [['column-0','bound-storage-tank'],['column-1','rotary-pump']]){
    const part=parts.get(id)
    delete part.behind
    Object.assign(part,{proto,scale:1,foot:part.foot.map(r=>Math.round(r*part.scale)),bundle:'feed-station'})
  }
  Object.assign(parts.get('cooling-valve'),{x:1066,y:497,offset:[0,-146],depth:60,bundle:'feed-station'})
  // Covered dispatch recess facing the cart, away from pedestrians.
  wing('freight',13,7,2,4,'rib','plates')
  run('dock-stop',13,7,'scrap','freight')
  run('dock-end',15,7,'braced','freight')
  run('dock-toe',14,11,'tin','freight',true)
  remove('mains crown freight-stove rope branch-two ruin rag')
  move('priors',14.4,7.8)
  // The loose hose end was underneath the tanker hit polygon. Bring
  // only that inspection print out to the spill on its near side.
  Object.assign(parts.get('thread'),{x:1962,y:1292})
  run('stock',6,6,'link-u')
  run('seal',6,6,'link-v')
  // Stop the screen short of the lost-and-found locker. The extra
  // return used to pass through its footprint on the wet side.
  move('queue-1',-3.2,12.9)
  run('wash-end',-3.2,11.9,'split-corral')
  remove('driver riders-kit abandoned bath-basin riders-air freight-rotor')
}
function harp({pad,rows,yard,surface,wing,remove,move,run,add}){
  yard('loam')
  rows(10,'settled',[-6,14],[-10,15],[-15,24],[-15,24],[-15,23],[-10,17],[-9,14],[-7,13])
  rows(12,'worn-pack-road',[-5,22],[-15,22],[-15,10],[-4,7])
  pad(3,-4,2,15,'worn-pack-road')
  pad(2,5,5,7,'cement')
  pad(2,11,4,6,'pavers')
  pad(3,12,2,3,'cement')
  pad(-5,11,7,1,'patchwork')
  pad(-3,12,3,1,'patchwork')
  pad(7,11,6,1,'cement')
  pad(8,12,3,1,'cement')
  pad(-8,16,11,1,'worn-pack-road')
  pad(6,16,5,1,'worn-pack-road')
  pad(-7,16,3,1,'patchwork')
  pad(0,16,2,1,'patchwork')
  pad(8,16,2,1,'patchwork')
  rows(16,'settled',[11,16],[11,17],[11,18],[11,17],[11,15])
  // Keep the side door, push the staff side into a deep timber return.
  remove('harp-left-1 harp-left-2 harp-left-3 harp-left-4 harp-rain sheet sidings')
  wing('harp',-7,5,2,4,'long-wood','patchwork')
  run('tap-back',-7,5,'scrap','harp')
  run('tap-side',-7,5,'boards-end boards-end boards-end boards-end','harp',true)
  run('tap-return',-7,9,'boards boards','harp',true)
  move('harp-end',-4.98,6.08)
  move('harp-back',-4.05,6.95)
  move('harp-chair',-4,8.21)
  add('tap-bench','empty-pew-u',-5.85,5.6,{group:'harp'})
  // Clinic has a dry waiting bay on the opposite side of the square.
  remove('sterile care-filter-1 care-filter-0 heater wash-0-stack wash-1-stack')
  wing('care',10,11,3,1,'shingles','cement')
  run('wait-end',13,11,'common-brick','care',true)
  remove('care-back-1 care-back-2 care-back-3 care-back-4 care-back-5 care-back-6 care-back-7 care-back-8')
  run('clinic',7,5,'scrap lattice scrap','care')
  add('exam-light','iron-examination-lamp',12.55,6.9,{group:'care'})
  run('cot-screen',10.2,5,'boards-end boards-end','care')
  move('care-files',12.23,8.15)
  remove('care-aid')
  move('bench',11.3,11.5)
  // A common back court at the pump. The right-hand cookhouse extends
  // into the lane. Keep the wood supply and both sleeping approaches clear.
  remove('wash-2-stack wash-2-seat rich tar-pot rush cable pole')
  wing('wash-2',6,21,3,2,'rib','boards-floor')
  remove('wash-2-front-1 wash-2-front-2')
  run('cook-west',6,21,'braced','wash-2',true)
  run('cook-end',9,21,'braced','wash-2')
  run('cook-front',6,23,'scrap tin','wash-2',true)
  move('wash-2-things',8.25,22.1)
  add('cookrange','communal-stove',7,22.2,{group:'wash-2'})
  run('well-back',3,18,'rail rail')
  run('well-end',6,17,'split-corral')
  pad(3,17,3,1,'cement')
  surface('wash-0','old-grain')
}
// Keep the hole in the arcade opposite the union stair. The off-duty
// bunk opens onto a small return off the pay line, not the tank apron.
function minutes({yard,pad,rows,wing,remove,run,parts,surface}){
  yard('loam')
  rows(8,'settled',[-2,11],[-5,14],[-8,21],[-10,24],[-10,24],[-7,24],[-5,18],[-2,12],[-1,10])
  pad(6,12,18,2,'worn-pack-road')
  pad(5,14,3,14,'tread')
  pad(1,8,8,3,'pavers')
  pad(9,10,6,1,'patchwork')
  pad(15,8,6,3,'cement')
  pad(3,11,10,1,'tread')
  pad(-6,12,10,1,'patchwork')
  pad(-1,20,6,1,'patchwork')
  pad(4,16,1,4,'settled')
  wing('office-roof1',1,8,6,2,'zinc','pavers')
  run('arcade',1,8,'braced','office-roof1',true)
  run('pay-stop',7,8,'braced','office-roof1')
  run('pay-rail',4.5,10,'safety-u','office-roof1',true)
  run('office-return',-1,8,'scrap')
  run('union-stop',7,5,'scrap')
  run('beds',-1,16,'rail rail rail')
  run('beds-lip',-1,16,'split-corral split-corral')
  remove('flue-union-2-2 flue-office-3-1 union-cards union-chair')
  parts.get('books-bed').proto='striped-cot'
  surface('night-roof1','old-grain')
}
function dressings({yard,pad,rows,wing,run,remove}){
  yard('loam')
  rows(8,'settled',[-2,11],[-6,12],[-6,13],[-5,18],[-4,26],[-4,26],[-4,14],[-3,12],[0,11])
  pad(1,-2,3,13,'worn-pack-road')
  pad(4,12,21,2,'tread')
  pad(-4,9,9,2,'pavers')
  pad(4,8,7,3,'pavers')
  pad(1,11,4,3,'cement')
  pad(1,14,2,6,'tread')
  pad(3,15,5,2,'tread')
  pad(-4,19,6,1,'patchwork')
  pad(6,16,2,5,'cement')
  pad(8,20,4,1,'cement')
  wing('rinses-roof1',5,8,4,2,'corrugation','pavers')
  run('wash-stop',9,8,'braced','rinses-roof1')
  run('wash-rest',8,10,'tin','rinses-roof1',true)
  run('linen-end',6,16,'scrap')
  run('linen-back',6,16,'rust braced')
  run('quiet',0,15,'rail rail rail rail')
  remove('dent-sink flue-porter-1-2')
}
// The theatre is already an interior. Keep an open demonstration side
// and give the class two aisles past the lobby to the three work bays.
function school({pad,run,remove,add}){
  pad(-6,5,18,4,'diamond-cast')
  pad(-6,9,18,1,'alloy')
  pad(-8,10,20,3,'pavers')
  pad(-1,13,13,4,'patchwork')
  pad(3,13,2,4,'pavers')
  run('bay-left',-4,5,'plating-v')
  run('bay-right',10,5,'plating-v')
  run('board',11,13,'braced braced')
  run('end',-1,17,'scrap shutter scrap shutter scrap shutter')
  remove('emergency')
  add('second-row','empty-pew-u',8.95,15.3)
}
function lookout({pad,run,remove}){
  pad(-2,5,5,5,'patchwork')
  pad(3,5,7,5,'old-grain')
  pad(-2,9,12,1,'steel-line')
  run('watch',7,5,'lattice tin')
  remove('lead')
}

const plans={...wards,...works,meter,harp,minutes,dressings,school,lookout}
// Only incidental pieces, addressed by page and placement, never by art
// across the world. Do not remove any saved, conditional or inspectable part.
const loose={
  meter:'red-cold full',
  harp:'ports wind care-duct return flat',
  school:'first-lamp salt-lamp kid-lamp first-cold salt-cold first-bin salt-bin kid-bin clock-0 clock-1 clock-2',
  dressings:'flue-dent-2-1 face-dent',
  minutes:'breather-0 breather-2',
  return:'gauge visor wagon',
  breakers:'glass-duct acid-duct rim-duct',
  apron:'flue-drum-3-3 breather-0 breather-2',
  hall:'relief-drain trailer brass tools trip-signal',
  sector:'inner-seal heat emitter',
  assignments:'flue-night-2-1',
  gardens:'wash-heat wash-vent glaze-vent signal-vent parcel-vent first-vent flue-over-1-2',
  lab:'wash-sink flue-staff-1-2 flue-control-3-1',
  service:'spare-parts'
}

// The original stockade alternates posts with short joining boards.
// Broken Hills (BROKEN1) has a straight 9009→7001→7000…→9008 run.
// ARVILLAG and GECKJUNK show the returns, including the different far
// face. Keep these in separate editable pieces. Native print maps the
// alternating survey steps (42,-32),(84,0) to (32,-24),(64,0).
const cattle={
  near:['sv-w1319-1277','sv-w329-151','sv-w328-150','sv-w1318-1276'],
  far:['sv-w332-488','sv-w323-143','sv-w322-142','sv-w324-146'],
  elbow:'sv-w327-149',
  front:['sv-w321-144','sv-w320-145','sv-w321-144','sv-w1320-1278'],
  back:['sv-w326-148','sv-w325-147','sv-w326-148','sv-w1322-1280']
}
// Only continuous, unbound stretches. Keep openings as separate runs.
// Count is in old 144-unit sections, not survey frames.
const fences={
  meter:[['posts',2,'front'],['perimeter',3,'back']],
  harp:[['laundry',3],['ld-well-back',2]],
  return:[['dump',3]],
  dressings:[['ld-quiet',4]],
  lookout:[['rail',8]],
  jib:[['rail',6],['rack',2],['rack',2,null,3]],
  apron:[['ld-mess-stop',2]],
  stacks:[['ld-fuel',2]],
  assignments:[['ld-worker-yard',2]]
}
function stockade({m,parts,remove},reg,name,n,turn,first=1){
  const members=Array.from({length:n},(_,i)=>name+'-'+(first+i))
  const base=parts.get(members[0])
  if(!base||!['wire-corral','rail'].includes(base.proto))return
  if(!members.every((id,i)=>{
    const o=parts.get(id)
    return o?.proto===base.proto&&o.x===base.x+144*i&&o.y===base.y-36*i&&
      !o.group&&!o.bundle&&!o.channels&&!o.footprints&&!o.action&&!o.door&&!o.container
  }))return
  const back=turn==='back'
  const [start,board,post,end]=back?cattle.far:cattle.near
  const side=turn?cattle[turn]:[]
  const bays=Math.floor(n*1.5),slack=144*n-96*bays
  const inset=back?slack:slack/2
  const x=base.x+inset,y=base.y-inset/4
  const bundle='fence-'+name+'-'+first
  const objects=[]
  // Divide the thin collision strip among the members. The individual
  // survey hexes would either block the walk beside it or leave holes.
  function add(proto,u,v,a,b,slope,id){
    const point=(t,r)=>[t-u,t*slope+r-v]
    const poly=[point(a,-6),point(b,-6),point(b,6),point(a,6)]
    objects.push({id,proto,bundle,x:x+u,y:y+v,nativePrint:true,solid:true,sight:false,footprints:[{poly}]})
  }
  for(let i=0;i<=2*bays;i++){
    const u=96*(i>>1)+32*(i%2),v=-24*Math.ceil(i/2)
    const proto=i===0?(turn==='front'?cattle.elbow:start):i===2*bays?end:i%2?board:post
    const id=members[i]||bundle+'-bay-'+i
    add(proto,u,v,i===0?0:u-(i%2?16:48),i===2*bays?u:u+16,-.25,id)
  }
  if(turn){
    const sign=back?-1:1,k=back?96*bays:0
    for(const [i,proto] of side.entries()){
      const a=sign*i*32,b=a+sign*32
      const u=sign*(i+2)*32
      add(proto,u,u*.75,Math.min(a,b),Math.max(a,b),.75,bundle+'-return-'+i)
      objects.at(-1).x+=k
      objects.at(-1).y-=k/4
    }
  }
  if(!objects.every(o=>reg.get(o.proto)?.survey))return
  remove(members.join(' '))
  for(const o of objects){
    if(parts.has(o.id))throw Error('Duplicate stockade member '+o.id)
    parts.set(o.id,o)
    m.objects.push(o)
  }
}

const former=new WeakMap()
export const beforeStreets=m=>former.get(m)||m
export function neighbourhood(m,reg){
  if(m.survey)return m
  m=fitStations(m,reg)
  const plan=Object.hasOwn(plans,m.id)&&plans[m.id]
  const retired=Object.hasOwn(loose,m.id)&&loose[m.id]
  if(!plan&&!retired)return m
  const b=streetPlan(m,reg)
  if(plan)plan(b)
  for(const line of fences[m.id]||[])stockade(b,reg,...line)
  if(retired){
    for(const id of retired.split(' ')){
      const o=b.parts.get(id)
      if(o.counter||o.detail||o.landmark||o.trigger)throw Error('Bound fitting '+id)
    }
    b.remove(retired)
  }
  if(!m.district)former.set(b.m,m)
  return b.m
}
