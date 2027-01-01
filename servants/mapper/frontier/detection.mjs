// Road selection has already happened. Never draw from its generator here.
// See C02.md for CE bounds and for the subset represented on this chart.
import {mix,hash} from './author.mjs'

// CE worldmap.cc 3394-3420. Lighting and movement use separate clocks.
// The difficulty adjustment applies once, at the time a watch is drawn.
export function encounterBand(minute){
  const n=minute%1440
  return n<360||n>=1080?'night':n>=720?'afternoon':'morning'
}
export function encounterRate(s,base){
  const difficulty=s.gameDifficulty??1
  return base>0&&base<100?base+(difficulty-1)*Math.trunc(base/15):base
}
export function frequencyTest(s,base,draw){
  return Math.floor(draw*101)<encounterRate(s,base)
}

export function notice(skill,roll,{sensor=false,tile=0}={}){
  const threshold=Math.min(95,Math.trunc(skill)+(sensor?20:0))+tile
  const detected=roll<threshold
  return {threshold,detected,xp:detected?Math.max(0,100-threshold):0}
}

export function trackingInputs(s,player,tile=0){
  // The companion's scalar 'skill' is for combat, not tracking.
  const members=[...(s?.companion?[s.companion]:[]),...(Array.isArray(s?.party)?s.party:[])]
  let best=Math.max(0,Math.trunc(player||0))
  for(const a of members){
    if(!a||a.dead||a.waitingZone||a.hidden||a.downed||a.prone||a.hostile||a.ko||a.stun||a.hp<=0)continue
    const tracking=a.skills?.outdoorsman
    if(Number.isFinite(tracking)&&Math.trunc(tracking)>best)best=Math.trunc(tracking)
  }
  return {base:best,sensor:s?.bag?.motionSensor>0,tile}
}
export function bestTracker(s,player){
  const {base,sensor}=trackingInputs(s,player)
  // Cautious Nature changes the surrounding distance, once. It is not
  // another tracking skill. Previously reserved notices carry their skill.
  return base+(sensor?20:0)
}

function draw(stamp,id){
  return 1+Math.floor(mix(hash('detection/1/'+stamp+'/'+id))()*100)
}

// A resolved chart cell may carry the CE TileInfo value. No correspondence
// is known for the current charter. Never derive it from risk or land type.
const validTile=n=>Number.isInteger(n)&&n>= -70&&n<=0
export function reserve(call,stamp,skill,escort=false,cellAt){
  const kind=call.reason?'dispatch':escort?'escort':'roll'
  const d=call.detection={kind,stamp}
  if(kind==='roll'){
    const inputs=typeof skill==='number'?{base:skill,sensor:false,tile:0}:{...skill}
    const roll=draw(stamp,call.id)
    // The first ordinary call draws its due minute after the detection die.
    // Look up its position only now, on the original booking stream.
    if(cellAt){
      const modifier=cellAt()?.encounterDifficultyModifier
      inputs.tile=validTile(modifier)?modifier:0
    }
    const {threshold,detected}=notice(inputs.base,roll,inputs)
    Object.assign(d,inputs,{roll,skill:threshold-inputs.tile,threshold})
    call.bypass=detected
  }else call.bypass=kind==='escort'
  return call
}

// Old notices kept only the capped skill and final die. Their unmodified
// threshold stays authoritative even if the player changes gear or party.
const detailed=d=>['base','sensor','tile','threshold'].some(k=>Object.hasOwn(d,k))
function receipt(d){
  if(!detailed(d))return notice(d.skill,d.roll)
  if(!Number.isSafeInteger(d.base)||d.base<0||typeof d.sensor!=='boolean'||
    !validTile(d.tile))return
  const result=notice(d.base,d.roll,d)
  if(d.threshold===result.threshold&&d.skill===result.threshold-d.tile)return result
}

export function validNotice(r,c){
  // Earlier releases recorded the result only. Keep their reservations,
  // including deliberate hails, without ever awarding retroactive XP.
  if(!Object.hasOwn(c,'detection'))return true
  const d=c.detection
  if(!d||typeof d.stamp!=='string'||c.read!==undefined)return false
  const [seed,mode,n,...extra]=d.stamp.split('/')
  const follow=c.family&&mode==='leg'&&extra.length===1&&/^[1-4]$/.test(extra[0])
  if(seed!==String(r.seed)||(extra.length&&!follow)||!['leg','mile'].includes(mode)||
    !/^[1-9]\d*$/.test(n)||!(+n<=(mode==='leg'?r.serial:r.survey?.walked))||
    (c.family&&c.stamp!==d.stamp))return false
  if(d.kind==='dispatch'||d.kind==='escort'){
    return !c.family&&!detailed(d)&&d.skill===undefined&&d.roll===undefined&&d.paid===undefined&&
      (d.kind==='dispatch'?c.reason&&!c.bypass&&['courier','poster','inspection'].includes(c.id):
        !c.reason&&mode==='mile'&&c.bypass)
  }
  if(c.reason||d.kind!=='roll'||!Number.isInteger(d.skill)||d.skill<0||d.skill>95||
    d.roll!==draw(d.stamp,c.id)||c.bypass!==receipt(d)?.detected)return false
  return d.paid===undefined?(!c.bypass||['ahead','warned'].includes(c.state)):
    d.paid===true&&c.bypass&&c.state!=='ahead'
}

// Claim on first contact, never on booking. Save the receipt in the same
// record as the character. Declining, reloading or redrawing cannot pay twice.
export function spottingXP(c){
  const d=c?.detection
  if(c?.state!=='warned'||!c.bypass||d?.kind!=='roll'||d.paid)return 0
  const xp=receipt(d)?.xp||0
  if(xp)d.paid=true
  return xp
}

export const compulsory=c=>c?.state==='warned'&&c.bypass===false
