import {choose as act,say,text,close,back,exit,alive,medic} from './counter.mjs'
import {lost,quote,end,angry,teams,support,quorum,broker} from './watch.mjs'
import {witnesses} from './oath.mjs'
import {blocks} from '../almanac.mjs'

const relief={cells:'Three laundry crews',hands:'Freed workers',guard:'Inner Gate watch',rookies:'Niles and the rookies',link:'Evacuation crew by wire'}
export function faces({f,d}){
  const lines=[
    f['yard-fen']==='aboard'&&!d.cooper&&'Fen bends barrel hoops into stretcher handles as they haul a wounded man up through a drain.',
    f['yard-ivy']==='aboard'&&!d.spoons&&'Ivy hands the boy her mesh net of spoons to hold.',
    f['yard-paz']==='aboard'&&f['paz-fed']&&!d['off-shift']&&'Paz leans close and whispers, “White rifle slings—they pulled those guns out of our own armory.”'
  ].filter(Boolean)
  return lines.join(' ')||(['fen','ivy','paz'].every(k=>f['yard-'+k]==='dead')?'Three tin cups sit nested so tightly nobody can pull them apart.':'Steam drifts out of the soup kitchen smelling faintly of axle grease.')
}
function city(x){
  const {e,s,f,t}=x
  return text(lost(x,'outer')?'Smoke hangs over the courtyard, with barely a strip of paint left on the inside of a burned door.':
    e.gate?'The watch has padlocked the Inner Gate, and a sentry on the wall yells down asking if anyone has barbed wire to sell.':
    e.rations?'Up on the wall, the guards have stitched two confiscated blankets together into a windbreak.':
    e.survey?'A committee from the bathhouse is busy pricing rifles.':'Two household guards are passing their hats around for ammo money.',
    t.gecko_stacks_cold?'There’s no steam in the Stacks—they’re boiling bandages over fires outside.':
      t.gecko_grow_rooms?'Grow-room current hums through the wall, feeding fresh green shoots under glass at its foot.':'A heavy cable snakes through the drain toward the outer shacks.',
    alive(s,'keeper')&&!lost(x,'outer')&&'Vance holds your old citizenship papers up to the light. “What the hell were we thinking?”',
    e.bid&&!f.published?'The border wire clicks—the first dispatch trucks are already under bond.':null)
}
function terms(x,key){
  const {f,t,e,d,k,r}=x
  if(key==='road'){
    const names=witnesses(x).map(a=>a.name)
    return say(text(quote(x),f['v-cede']?'Your account is closed—only the sealed drivers’ pact remains open.':
      quorum(x)?'A Registrar seal still sits in the Council Chamber. '+(names.length?'Possible witnesses: '+names.join(', ')+'.':
        'Nobody has agreed to testify for you yet—talk to the old woman by the wash trough.'):'Both civic seals are gone—no Council hearing can sit.',
      'The public visitor rail is south, the alarm grille west, the maintenance reader beside it, and the pay window east.',
      'Shut down the reclamation machines by fourth watch—a vote without a living oath won’t do it.'),back(),exit())
  }
  if(key==='orders')return warnings(x)
  return say(text(city(x),quote(x)),back('Who’s holding the watch?','road'),back('Read the dispatch wire.','orders'),exit())
}
const callable=({e,f},site)=>!e['crew-sent-'+site]&&(e['aid-'+site]||
  f['v-link']&&['city','gecko','modoc'].includes(site)&&!e['leaderless-'+site])
function warnings(x){
  const {r}=x
  const rows=blocks.map(([id,title])=>title+' · '+(r.sweeps[id]?.state||r.orders[id]||'pending'))
  return say(rows.join('\n'),...blocks.filter(([id])=>r.sweeps[id]?.state==='launched'&&!r.orders[id]).map(([id,title,site])=>{
    const free=callable(x,site)
    return free&&act('Call '+title+' and commit their crew now.',{['call-'+id]:true},'orders')
  }),back(),exit())
}
function waiting(x,key){
  const {e,t,d,f}=x
  if(key==='pens')return pens(x)
  return say(text('The boy nudges his marker stone forward; the guard kicks it back a boot-length. “Go round up your people, kid.”',
    faces(x)),back('Check the holding pens.','pens'),exit())
}
function pens(x){
  const {t,f,d}=x
  const sold=['sold','missing'].includes(f['g-leased'])||f['m-lease']==='sold'||f['ore-lease']==='sold'||f['caleb-sold']
  const status=(name,alive,free,away,line)=>!alive?'Only an empty collar remains.':free?name+' '+line:away?name+' calls out to you from the holding pens.':''
  const clear=!!f['guards-taken']
  return say(text(
    status('Mina',!d['g-mina']&&!['dead','lost'].includes(t.gecko_mina),t.gecko_leased_saved||clear&&f['g-leased']==='sold',f['g-leased']==='sold','is working a chisel into the breaker box.'),
    status('Oren',!d['m-oren']&&t.oren_status!=='dead',t.modoc_leased_freed||clear&&f['m-lease']==='sold',f['m-lease']==='sold','propped the stock gate wide open.'),
    status('Bess',!d.halpern&&f['ore-lease']!=='lost',f['bess-free']||clear&&f['ore-lease']==='sold',f['ore-lease']==='sold','keeps sending the lift down empty until they let the second shift up.'),
    status('Caleb',!d.caleb,f['caleb-free']||clear&&f['caleb-sold'],f['caleb-sold'],'has a short pencil behind his ear, tallying every freight load.'))||'Fresh loops of wire line every post, with no sign of your people.',
    sold&&!clear&&broker(x)&&act('Call in Bishop’s gunmen to clear the pens. (One-time favor—they won’t come again.)',{'guards-taken':true,'guns-spent':true},'pens'),back(),exit())
}
function clara(x,key){
  const {f,t,d}=x
  if(t.claraDead||d.clara||lost(x,'outer'))return close('A shredded strip of air-filter gauze hangs caught under the grate—nothing tugs back.')
  if(f.clara)return close({clinic:(medic(x)?'Lin’s already here, using the medicine you brought her. ':'')+'Clean air filters slide into the clinic, the hands pulling them in leaving yellow stains on the paper.',
    guide:'Clara chalks the dry tunnel rungs for you. Far down the drain, her white string spins uselessly in the current.',
    pass:'The rest of the couriers have vanished underground.'}[f.clara])
  if(key==='tied')return say('“The cord’s tied tight to my wrist!”',act('Cut it—send the last filters to the clinic.',{clara:'clinic'},'out'),
    act('Pull Clara up to guide you through the pipes. (Lose the filters.)',{clara:'guide'},'out'),
    act('Hand the filter string to the guards for a gate pass.',{clara:'pass'},'out'),exit('Hang on a second.'))
  return say('Clean air filters hang on a string through the drain grate while someone hauls hard from the other end.\n\nClara Penn gasps, “Cut it!”',
    back('“You’ll lose the filter line!”','tied'),exit())
}
function trough(x,key){
  if(x.f['salma-met'])return close('“Two full years—every blessed day I saw you walk past. Let ’em tell me I didn’t.”')
  return say('“There’s no milk in there. If you’re hunting the rinse trough, it’s the one with the tin fork.”',
    act('“You kept the laundry count. Did you keep mine?”',{'salma-met':true},'count'),exit())
}
function guard(x,key){
  const {t,k,f}=x
  if(angry(x))return close('“I can still hear her asking who’s paying for the hole in the wall. Get out of my sight.”')
  if(f.exposed)return close('“I turned over every single name. All of ’em.”')
  return say(t.act1Outcome==='forged'?'“That forged seal again. God, I hope you hang on to it.”':'“Funny—the brass swore up and down this was straight overtime.”',
    k['pay-token']&&act('“That’s a Reno pay token. Who’s taking bribes?”',{exposed:true},'who'),exit())
}
function rail(x,key){
  const {s,f,e,low}=x
  if(f.watching)return close(f.stairs?'The public Chamber stair stands open across the courtyard.':
    f.bypass?'The maintenance opening runs straight to the red emergency lever.':'You can hear the wash pumps thrumming below.')
  if(f['v-cede'])return close('Your name has no slot at the visitor rail anymore—try the maintenance reader instead.')
  if(key==='loss')return close('The relief crowd halted outside, so there’s no street passage. You can still crawl under to open the Chamber hearing, or pull down the load indicators at the inspection port below.')
  if(key==='success')return close(e.gate?'The sergeant lets you up the stairs between two lines of rifles—the corridor will hold until nightfall.':
    'The relief shift marches in unarmed, carrying soup pails. Nobody on the wall wants to be the first to fire on their own dinner, and the gates swing open.')
  const p=teams(x),agreed=support(x)
  if(key==='groups')return say(text('“Who exactly will you put in front of my rifles?”',agreed.length?'Standing by: '+agreed.map(id=>relief[id]).join(', '):'Nobody has stepped forward yet.'),
    Object.entries({hands:p.gecko||p.modoc||p.redding,cells:p.cells,guard:p.guard,rookies:p.rookies,link:p.link}).map(([id,ok])=>
      ok&&!agreed.includes(id)&&act('Call up: '+relief[id]+'.',{['pledge-'+id]:true},'groups')),back('Back to the visitor rail.'),exit())
  const ok=agreed.length>=2&&!e.dispatch&&!angry(x)
  const reason=e.dispatch?'The dispatch trucks have already gone.':angry(x)?'The watch wants your head on a pike.':'No single group will march in alone.'
  return say(text(quote(x),ok?'Two relief groups are ready to march. Put away your gun before the column arrives.':
    reason+' Without a street corridor, crawl through to the hearing or drop down to the dead pumps.',
    'Swearing an oath needs one willing neighbor; winning the Chamber takes two seats. The balcony brake commands the launch bridge.'),
    back('Who can we bring to the rail?','groups'),
    ok?end(x,'A',low?'Bring soup. Empty hands.':'March in with soup pails and empty hands. (6 hours)',{passed:true,stairs:true,reader:true,corridor:!!e.gate},'success'):
      end(x,'A','Spend the watch sneaking into the tunnel entrance instead.',{stairs:true,split:true,reader:true,indicators:true},'loss'),exit('Check the other offers first.'))
}
function reliefWatch(x,key){
  const {f}=x
  return say('“The treasury’s empty. What do we tell the watch—one more night on credit?”',
    f['trucks-kept']&&f['borrowed-key']&&!f['watch-pay']&&act('Pay them in full—assign families by force and keep their keys.',{'watch-pay':true},'turn'),
    f['watch-pay']&&act('Hand back the house numbers and stand down the watch.',{'watch-pay':false},'turn'),
    f['borrowed-key']&&act('Give the soup kitchens their keys back.',{'borrowed-key':false},'turn'),
    f['trucks-kept']&&act('Send the freight trucks home.',{'trucks-kept':false},'turn'),exit())
}
export const gates={
  'stones-board':terms,'stones-place':waiting,'stones-grille':clara,'wash-count':trough,
  'stones-gate':rail,posting:guard,brace:reliefWatch
}
export function order(x,change){
  for(const [id,,site] of blocks){
    if(!change['call-'+id]||!callable(x,site)||x.r.sweeps[id]?.state!=='launched'||x.r.orders[id])continue
    x.r.orders[id]='evacuated'
    x.e['crew-sent-'+site]=true
    x.api.note('Your lookout bangs a spoon against the phone receiver to sound the warning.')
  }
}
