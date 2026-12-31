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
    'Della slides Trix’s bedroll back from the edge of camp, and Trix inches it right back. “I’d like to see ’em coming this time.”',
    ()=>[
      task('Lay my bedroll in the gap between them.','I sleep here.','first-watch','Come morning, they hand you the rifle—you never heard either of them get up for watch.'),
      task('Let them sort it out themselves.','Go sleep.','two-awake','Neither of them sleeps a wink, and neither will take the next watch.')]),
  pair('battery','kess','bex',({t,s})=>t.connarLastStandLooted&&t.kessHeardTape&&s.bag.connarHolotape,
    'Trix starts Connar’s holotape for the fourth time. Roxy walks over, pops out the battery, and drops it straight into the wash bucket.',
    ()=>[
      task('Fish it out and sit up drying it.','Get it. Make dry.','dry-bell','Right before the word “sold,” you catch a hollow mechanical knock—the wash drum locked and kept running.'),
      task('Let the battery soak.','Leave it.','own-tools','Roxy scratches her initials into her pliers, and Trix marks her oil can.')]),
  pair('supper','g-mort','vern',({v})=>['platform','siding','spur'].includes(v.here),
    'Vern sketches a creek right through a homestead kitchen; Mort, trying to help, draws in the back steps. They argue until supper burns to the pot.',
    ()=>[
      task('Walk both survey lines with them at dawn.','Show me.','assay-steps','Together you uncover an old coal hatch under the weigh pan—a dry way into the Redding assay office.'),
      task('Throw out the burnt soup.','Soup burnt.','no-survey','Vern spits into the dirt. “I ain’t doing your scouting on an empty gut.”')]),
  pair('cartridge','jora','g-mort',({f})=>f['m-voted'],
    '“Did your wife grow beans?” Mort sketches a garden row just short of the back step. Della taps her finger on the name across his envelope. “How did she say it?”',
    ()=>[
      task('Let the quiet hang between them.','Wait.','bean-case','Della packs damp earth into a spent brass shell and plants a single seed bean inside.'),
      task('“Go on—how did she say it, Mort?”','Say it?','map-away','Mort folds up his map tight; it stays in his pocket for the next leg of the trip.')]),
  pair('hinges','kess','latch',({f})=>f['latch-road']&&f['bh-delivered'],
    '“Which side of the door do we guard?” Roxy wants to know. Latch unpins the hinges right off the sleeping hut. “Now you tell me.”',
    ()=>[
      task('Help hang a canvas curtain instead.','Cloth here.','clinic-hold','They practice moving a stretcher through the gap—Latch agrees to hold the clinic exit when it counts.'),
      task('“Put my lock back on the door.”','Lock it.','breach-refusal','Latch turns the key. “Hold your own door.”')]),
  pair('point','latch','vern',({f})=>f['vern-wire']&&!f['heel-out'],
    'Vern limps off watch, wincing. “Hold me down, will you? Give that survey spike in my heel a good yank.” Latch just folds his hands across his stomach.',
    ()=>[
      task('“Vern’ll tell you when he’s ready. Give him time.”','Wait for him.','own-pace','Vern watches the iron point work its way out at his own pace—you can wash his heel at the water stake.'),
      task('“Just get on with it and pull.”','Quick!','no-dance','“Leave the damn thing alone!” Vern limps off—he won’t be asking anyone to dance now.')]),
  pair('penny','bex','buzzer',({f})=>f['paid-buzzer'],
    'Buzzer has bundled a return-address slip around Trix’s birthday coin. “Tell it you gave it to me,” Trix mutters. The courier buzzes twice.',
    ()=>[
      task('Give Buzzer your camp as the return address.','Here. Home.','trix-mail','Trix shoulders the mail bag. “All right—I’ll make this dispatch run.”'),
      task('Wipe the return address clean.','Rub off.','dropping','Next time a buckle drops off your pack, neither Trix nor Buzzer bothers picking it up.')]),
  pair('truck','jora','kess',({f,s})=>f.grilles&&!f['open-lock']&&
    s.bag.huntingRifle>0&&!s.hands.includes('huntingRifle'),
    'Both the armed crew and the clinic litter bearers came asking for your spare hunting rifle. Roxy hid the bolt inside a kid’s toy truck, and Della took the truck on watch.',
    ()=>[
      task('Let the kids decide—give up the rifle.','Kids pick. Give gun.','rifle-cover','The kids push the toy truck down the plank to the evacuation line, and the bearers get your rifle.',{bag:{huntingRifle:-1}}),
      task('Take my hunting rifle back.','Mine.','no-cover','Della hands the rifle back to you in pieces. Neither woman will cover that crossing.')]),
  pair('wind','g-mort','buzzer',({f})=>f['mort-save']==='wax',
    'Mort asks to hear the wind on his recording cylinder one more time. “Missing speech can be supplied,” says Buzzer. Mort sits back down.',
    ()=>[
      task('“Go ahead—play the supplied voice for him.”','Play.','stranger','A woman’s voice calls Mort in from the porch—only it belongs to a complete stranger.'),
      task('“Just play the wind, Buzzer.”','Wind only.','living','“I’ll start,” Mort says softly, and they carry the recorder from bedroll to bedroll around the fire.')]),
  pair('orchard','almonds','g-mort',({f})=>f['wash-bill']&&f['mort-save']==='land',
    'Sal has stamped RECOVERABLE next to Mort’s old family orchard in the ledger. Mort lays his shotgun across his knees. “I believe there’s been a small error.”',
    ()=>[
      task('“Write the orchard off—we lose the collection.”','Cross out.','lost-claim','Sal crosses the debt out and makes you hand back the collection receipt.'),
      task('Let the entry stand. (Mort leaves the company.)','Sal right. Mort goes.','take-farm','Mort tucks something inside his coat pocket. By morning, his gear is gone and the steps stand bare.')]),
  pair('cups','souvenir','vern',({r})=>r.at==='navarro',
    'McAllister counts passengers in his sleep. Vern sets eleven tin cups around the fire—there isn’t enough coffee left for even one.',
    ()=>[
      task('Sit quietly through his count.','Count too.','eleven-cups','McAllister draws the Navarro fuel duct in the dirt with cold coffee. “Don’t drink that.”'),
      task('“Counting one for every finger?”','Extra finger?','passengers-refused','Vern flips the last cup upside down. “Suit yourself—set your own ambush.”')]),
  pair('ditch','latch','jora',({v,f})=>f['m-lease']==='hidden'&&freeOren(v),
    'Latch leaves a sack of beans where a runaway in the ditch can spot it. Della snatches them back. “Those are seed beans—he can’t eat next spring.”',
    x=>[
      hungry(x)&&task('Give up my own supper for the runaway.','Mine. He eats.','runaway','At the next campfire, two people share cooking duty—and leave room for a third.',{bag:{[hungry(x)]:-1}}),
      task('Keep the beans for spring seed.','Save seeds.','cold-ditch','By morning, you find a shivering runaway asleep in the drainage ditch.')])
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
    api.show('Camp',title,line,[[low?'Go on.':'Back to the fire.',resume]],'ensemble')
  }
  const offers=pair.work(x).filter(Boolean)
  api.show('Camp',title,pair.story,offers.map(o=>[low?o.short:o.full,reply(o)]),'ensemble')
}

// Keep the result legible at a later stop, including a refusal. Don't
// turn a missing person or a stored item into a free travelling service.
export function tomorrow(x,change){
  const {f,t,r,api,session}=x
  for(const [id,place] of Object.entries(t.noDuty||{})){
    if(r.at!==place&&session.map.site===r.at)delete t.noDuty[id]
  }
  if(t.noDuty?.['g-mort'])f['g-mort-able']=false
  if(change['dry-bell']&&!t.kess_lock)api.note('On the other side of the wash drum sits a brass pawl—check the lock time stamped under it.')
  if(change['rifle-cover'])api.note('The clinic litter bearers can cover a withdrawal if you give them warning.')
  if(change['lost-claim'])f['sal-writeoff']=true
  if(change['stranger']||change.living)t.windVoice=change.living?'friends':'supplied'
  if(change['bean-case'])t.cartridge=true
  if(change['trix-mail'])t.trixOffers=true
  if(change.dropping)t.returnLostGear=false
  if(change['eleven-cups'])f['duct-map']=true
  if(change['cold-ditch']||change.runaway)t.lastSupper=change.runaway?'shared':'saved'
}
