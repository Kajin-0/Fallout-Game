// Road selection has already happened. Never draw from its generator here.
// See C02.md for CE bounds and for the subset represented on this chart.
import {mix,hash} from './author.mjs'

export function notice(skill,roll,{sensor=false,tile=0}={}){
  const threshold=Math.min(95,Math.trunc(skill)+(sensor?20:0))+tile
  const detected=roll<threshold
  return {threshold,detected,xp:detected?Math.max(0,100-threshold):0}
}

export function bestTracker(s,player){
  // The companion's scalar 'skill' is for combat, not tracking.
  const members=[...(s?.companion?[s.companion]:[]),...(Array.isArray(s?.party)?s.party:[])]
  let best=Math.max(0,Math.trunc(player||0))
  for(const a of members){
    const tracking=a&&!a.dead&&!a.waitingZone&&!a.hidden?a.skills?.outdoorsman:0
    if(Number.isFinite(tracking)&&Math.trunc(tracking)>best)best=Math.trunc(tracking)
  }
  const sensorBonus=s?.bag?.motionSensor>0?20:0
  // Cautious Nature changes the surrounding distance, once. It is not
  // another tracking skill. Previously reserved notices carry their skill.
  return best+sensorBonus
}

function draw(stamp,id){
  return 1+Math.floor(mix(hash('detection/1/'+stamp+'/'+id))()*100)
}

export function reserve(call,stamp,skill,escort=false){
  const kind=call.reason?'dispatch':escort?'escort':'roll'
  const d=call.detection={kind,stamp}
  if(kind==='roll'){
    d.skill=Math.min(skill,95)
    d.roll=draw(stamp,call.id)
    call.bypass=notice(d.skill,d.roll).detected
  }else call.bypass=kind==='escort'
  return call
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
    return !c.family&&d.skill===undefined&&d.roll===undefined&&d.paid===undefined&&
      (d.kind==='dispatch'?c.reason&&!c.bypass&&['courier','poster','inspection'].includes(c.id):
        !c.reason&&mode==='mile'&&c.bypass)
  }
  if(c.reason||d.kind!=='roll'||!Number.isInteger(d.skill)||d.skill<0||d.skill>95||
    d.roll!==draw(d.stamp,c.id)||c.bypass!==notice(d.skill,d.roll).detected)return false
  return d.paid===undefined?(!c.bypass||['ahead','warned'].includes(c.state)):
    d.paid===true&&c.bypass&&c.state!=='ahead'
}

// Claim on first contact, never on booking. Save the receipt in the same
// record as the character. Declining, reloading or redrawing cannot pay twice.
export function spottingXP(c){
  const d=c?.detection
  if(c?.state!=='warned'||!c.bypass||d?.kind!=='roll'||d.paid)return 0
  const {xp}=notice(d.skill,d.roll)
  if(xp)d.paid=true
  return xp
}

export const compulsory=c=>c?.state==='warned'&&c.bypass===false
