// 05 · Two people in the same camp. The regular Make camp command is
// the shared stop. A night watch never buys another day of travel.
import {aboard,company,release} from './march.mjs'
import {dinner} from './counter.mjs'
import {freeOren} from '../modoc/cups.mjs'
import {apply,preflight} from '../../ledger.mjs'

const task=(full,short,flag,line,effect={})=>({full,short,flag,line,effect})
const hungry=({s})=>dinner(s)
const pair=(id,a,b,when,story,work)=>({id,a,b,when,story,work})
export const visits=[
  pair('ravine','bex','jora',({t,f})=>t.joraFreed&&f['paid-bex']!=='scout',
    'Della moves Trix’s roll away from the edge. Trix inches it back. “I’d like to see them coming this time.”',
    ()=>[
      task('Put my bedding in the gap.','I sleep here.','first-watch','In the morning they hand you the rifle. You never heard either of them get up.'),
      task('Let them sort it out.','Go sleep.','two-awake','Neither of them sleeps. Neither will take the next watch.')]),
  pair('battery','kess','bex',({t,s})=>t.connarLastStandLooted&&t.kessHeardTape&&s.bag.connarHolotape,
    'Trix starts the disk for the fourth time. Roxy walks over, takes out the battery and drops it in the wash.',
    ()=>[
      task('Fish it out. Sit up drying it.','Get it. Make dry.','dry-bell','Just before the word “sold” there’s a hollow knock. The washer locked and went on running.'),
      task('Let it soak.','Leave it.','own-tools','Roxy puts her initials on her pliers. Trix marks the oil can.')]),
  pair('supper','g-mort','vern',({v})=>['platform','siding','spur'].includes(v.here),
    'Vern draws a creek right through a kitchen. Mort, to be helpful, puts in the back steps. They argue until the soup sticks.',
    ()=>[
      task('Walk both lines at dawn.','Show me.','assay-steps','An old coal hatch opens under the weigh pan. A dry way in.'),
      task('Throw out the soup.','Burnt.','no-survey','He spits it out. “I ain’t doing your scouting on this.”')]),
  pair('cartridge','jora','g-mort',({f})=>f['m-voted'],
    '“Did she grow beans?” Mort puts the row just short of the back step. Della taps his name on the envelope. “How did she say it?”',
    ()=>[
      task('Let the silence last.','Wait.','bean-case','In a little brass shell full of damp dirt Della plants one seed.'),
      task('“How did she say it, Mort?”','Say it?','map-away','He folds up the map. It stays in his pocket for the next leg.')]),
  pair('hinges','kess','latch',({f})=>f['latch-road']&&f['bh-delivered'],
    '“Which side of the door?” Roxy wants to know. Latch takes the hinges off the sleeping hut. “Now you tell me.”',
    ()=>[
      task('Help hang a curtain.','Cloth here.','clinic-hold','They try taking a stretcher through the gap. He’ll hold the clinic exit.'),
      task('“Put my lock back.”','Lock it.','breach-refusal','He turns the key. “Hold your own door.”')]),
  pair('point','latch','vern',({f})=>f['vern-wire']&&!f['heel-out'],
    'Vern limps off watch. “Hold me down, will you? Give that spike a good tug.” Latch folds his hands on his stomach.',
    ()=>[
      task('“He’ll tell you when. Give him time.”','Wait for him.','own-pace','Vern watches the point come out. You can wash the heel at the water stake.'),
      task('“Just get on with it.”','Quick!','no-dance','“Leave the damn thing alone.” He limps off. He won’t ask for the dance now.')]),
  pair('penny','bex','buzzer',({f})=>f['paid-buzzer'],
    'Buzzer has packed a return address with Trix’s birthday coin. “Say you gave it to him.” The carrier buzzes twice.',
    ()=>[
      task('Give it the camp address.','Here. Home.','trix-mail','Trix takes the bag. “I’ll make this run.”'),
      task('Wipe the address.','Rub off.','dropping','The next time a buckle falls off your pack neither of them picks it up.')]),
  pair('truck','jora','kess',({f,s})=>f.grilles&&!f['open-lock']&&
    s.bag.huntingRifle>0&&!s.hands.includes('huntingRifle'),
    'The arms crew and the litter bearers both came for your spare rifle. Roxy has hidden the bolt in a toy truck. Della takes the truck on watch.',
    ()=>[
      task('Let the children decide. Give up the rifle.','Kids pick. Give gun.','rifle-cover','They push the truck down the plank to the evacuation line.',{bag:{huntingRifle:-1}}),
      task('Take my rifle back.','Mine.','no-cover','Della hands it back to you in pieces. Neither will cover that crossing.')]),
  pair('wind','g-mort','buzzer',({f})=>f['mort-save']==='wax',
    'Mort asks for the bit with the wind again. “Missing speech can be supplied,” says Buzzer. Mort sits down.',
    ()=>[
      task('“Play it for him.”','Play.','stranger','A woman calls him in from the porch. The voice is a stranger’s.'),
      task('“Just the wind, please.”','Wind only.','living','“I’ll start,” says Mort. They carry the recorder from bed to bed.')]),
  pair('orchard','almonds','g-mort',({f})=>f['wash-bill']&&f['mort-save']==='land',
    'Sal has written RECOVERABLE against the orchard. Mort lays the shotgun across his knees. “I believe there’s been a small error.”',
    ()=>[
      task('“Write it off. We lose the collection.”','Cross out.','lost-claim','He crosses it out. He makes you hand back the receipt.'),
      task('Let the entry stand. Lose Mort.','Sal right. Mort goes.','take-farm','Mort puts something in his inside pocket. In the morning the steps are bare.')]),
  pair('cups','souvenir','vern',({r})=>r.at==='navarro',
    'The corporal counts passengers in his sleep. Vern sets eleven cups round the fire. There isn’t enough coffee for one.',
    ()=>[
      task('Sit through the count.','Count too.','eleven-cups','He marks the fuel duct on the ground in coffee. “Don’t drink that.”'),
      task('“One for every finger?”','Extra finger?','passengers-refused','Vern turns over the last cup. “You can set your own ambush.”')]),
  pair('ditch','latch','jora',({v,f})=>f['m-lease']==='hidden'&&freeOren(v),
    'Latch leaves a sack of beans where a runaway could see it. Della takes them back. “They’re seed. He can’t eat spring.”',
    x=>[
      hungry(x)&&task('Give up my supper.','Mine. He eats.','runaway','At the next fire two people cook. There’s room for three.',{bag:{[hungry(x)]:-1}}),
      task('Keep the beans for seed.','Save seeds.','cold-ditch','In the morning there’s a man asleep in the ditch.')])
]

export const nextCamp=x=>visits.find(row=>
  !x.f['night-'+row.id]&&[row.a,row.b].every(k=>!x.d[k]&&aboard(x.s,k))&&row.when(x))

export function camp(x,resume){
  const {api,session,s,t,f,r,e,low}=x
  if(!api.canRest())return api.warn('No time to make camp here.')
  const pair=nextCamp(x)
  if(!pair)return resume()
  const title=company[pair.a]+' and '+company[pair.b]
  const choice='night-'+pair.id
  const reply=option=>()=>{
    if(!api.canRest()||nextCamp(x)!==pair)return api.hide()
    const {flag,line,effect}=option
    if(preflight(session,effect))return api.warn('We haven’t got it.')
    if(!apply(session,{once:choice,set:{[choice]:flag,[flag]:true},...effect}))return api.hide()
    if(flag==='take-farm')release(x,'g-mort','orchard')
    if(flag==='first-watch')e.scout=true
    if(flag==='no-survey'||flag==='map-away'||flag==='two-awake'){
      const unpaid=t.noDuty??={}
      for(const person of flag==='no-survey'?['vern']:flag==='map-away'?['g-mort']:['jora','bex'])
        unpaid[person]=r.at
    }
    api.show('Camp',title,line,[[low?'Go on.':'Back to the fire.',resume]])
  }
  const offers=pair.work(x).filter(Boolean)
  api.show('Camp',title,pair.story,offers.map(o=>[low?o.short:o.full,reply(o)]))
}

// Keep the result legible at a later stop, including a refusal. Don't
// turn a missing person or a stored item into a free travelling service.
export function tomorrow(x,change){
  const {f,t,r,api,session}=x
  for(const [id,place] of Object.entries(t.noDuty||{})){
    if(r.at!==place&&session.map.site===r.at)delete t.noDuty[id]
  }
  if(t.noDuty?.['g-mort'])f['g-mort-able']=false
  if(change['dry-bell']&&!t.kess_lock)api.note('On the other side of the washer there’s a brass pawl. Check the lock time.')
  if(change['rifle-cover'])api.note('The bearers can cover a withdrawal if they get a warning.')
  if(change['lost-claim'])f['sal-writeoff']=true
  if(change['stranger']||change.living)t.windVoice=change.living?'friends':'supplied'
  if(change['bean-case'])t.cartridge=true
  if(change['trix-mail'])t.trixOffers=true
  if(change.dropping)t.returnLostGear=false
  if(change['eleven-cups'])f['duct-map']=true
  if(change['cold-ditch']||change.runaway)t.lastSupper=change.runaway?'shared':'saved'
}
