import {choose as act,say,text,close,back,exit,alive,medic} from './counter.mjs'
import {lost,quote,end,angry,teams,support,quorum,broker} from './watch.mjs'
import {witnesses} from './oath.mjs'
import {blocks} from '../almanac.mjs'

const relief={cells:'Three laundry crews',hands:'Freed workers',guard:'Inner Gate watch',rookies:'Niles and the rookies',link:'Evacuation crew by wire'}
export function faces({f,d}){
  const lines=[
    f['yard-fen']==='aboard'&&!d.cooper&&'Fen is making handles out of barrel hoops. They pass a man up through a drain.',
    f['yard-ivy']==='aboard'&&!d.spoons&&'Ivy gives the boy her net of spoons to hold.',
    f['yard-paz']==='aboard'&&f['paz-fed']&&!d['off-shift']&&'Paz whispers, “White slings. They got those rifles out of our own armory.”'
  ].filter(Boolean)
  return lines.join(' ')||(['fen','ivy','paz'].every(k=>f['yard-'+k]==='dead')?'Three cups, nested so tight you can’t pull them apart.':'The steam from the kitchen smells of axle grease.')
}
function city(x){
  const {e,s,f,t}=x
  return text(lost(x,'outer')?'Smoke. A little paint left on the inside of a door.':
    e.gate?'The watch has padlocked the Inner Gate. A man on the wall asks if anyone has wire to sell.':
    e.rations?'Up on the wall they have sewn two of the confiscated blankets into a windbreak.':
    e.survey?'A committee from the baths is pricing rifles.':'A pair of household guards are going hat to hat for cartridge money.',
    t.gecko_stacks_cold?'No steam in the Stacks. They boil the bandages outside.':
      t.gecko_grow_rooms?'Grow current. New leaves under glass at the foot of the wall.':'A cable snakes through the drain to the little houses.',
    alive(s,'keeper')&&!lost(x,'outer')&&'Vance holds your old papers up to the light. “What the hell were we thinking?”',
    e.bid&&!f.published?'The border wire clicks. The first trucks are under bond.':null)
}
function terms(x,key){
  const {f,t,e,d,k,r}=x
  if(key==='road'){
    const names=witnesses(x).map(a=>a.name)
    return say(text(quote(x),f['v-cede']?'The account is closed. Only the sealed drivers’ pact remains.':
      quorum(x)?'There is a seal in the Chamber. '+(names.length?'Possible witnesses: '+names.join(', ')+'.':
        'No one has agreed to meet you. Try the old woman by the trough.'):'Both seals are gone. No civic hearing.',
      'The public rail is south. The alarm grille is west. Use the inspection reader for the plant. Pay window east.',
      'By fourth watch stop the machines. A vote without a living oath won’t do it.'),back(),exit())
  }
  if(key==='orders')return warnings(x)
  return say(text(city(x),quote(x)),back('Who’s on the watch?','road'),back('Read the dispatch wire.','orders'),exit())
}
const callable=({e,f},site)=>!e['crew-sent-'+site]&&(e['aid-'+site]||
  f['v-link']&&['city','gecko','modoc'].includes(site)&&!e['leaderless-'+site])
function warnings(x){
  const {r}=x
  const rows=blocks.map(([id,title])=>title+' · '+(r.sweeps[id]?.state||r.orders[id]||'pending'))
  return say(rows.join('\n'),...blocks.filter(([id])=>r.sweeps[id]?.state==='launched'&&!r.orders[id]).map(([id,title,site])=>{
    const free=callable(x,site)
    return free&&act('Call '+title+'. Use their crew now.',{['call-'+id]:true},'orders')
  }),back(),exit())
}
function waiting(x,key){
  const {e,t,d,f}=x
  if(key==='pens')return pens(x)
  return say(text('He moves the stone up to the guard. She moves it back the width of a boot. “Go get your people, kid.”',
    faces(x)),back('Look down the pens.','pens'),exit())
}
function pens(x){
  const {t,f,d}=x
  const sold=['sold','missing'].includes(f['g-leased'])||f['m-lease']==='sold'||f['ore-lease']==='sold'||f['caleb-sold']
  const status=(name,alive,free,away,line)=>!alive?'An empty collar.':free?name+' '+line:away?name+' calls to you from the pens.':''
  const clear=!!f['guards-taken']
  return say(text(
    status('Mina',!d['g-mina']&&!['dead','lost'].includes(t.gecko_mina),t.gecko_leased_saved||clear&&f['g-leased']==='sold',f['g-leased']==='sold','has a chisel on the breaker.'),
    status('Oren',!d['m-oren']&&t.oren_status!=='dead',t.modoc_leased_freed||clear&&f['m-lease']==='sold',f['m-lease']==='sold','has left the stock gate open.'),
    status('Bess',!d.halpern&&f['ore-lease']!=='lost',f['bess-free']||clear&&f['ore-lease']==='sold',f['ore-lease']==='sold','sends the lift down empty until they admit the second shift.'),
    status('Caleb',!d.caleb,f['caleb-free']||clear&&f['caleb-sold'],f['caleb-sold'],'has a short pencil behind his ear. He’s counting loads.'))||'A new loop of wire on every post. No sign of your people.',
    sold&&!clear&&broker(x)&&act('Call in Bishop’s guns. They won’t come again.',{'guards-taken':true,'guns-spent':true},'pens'),back(),exit())
}
function clara(x,key){
  const {f,t,d}=x
  if(t.claraDead||d.clara||lost(x,'outer'))return close('A strip of filter gauze caught under the rungs. Nothing pulls back.')
  if(f.clara)return close({clinic:(medic(x)?'Lin’s here, using the medicine you brought her. ':'')+'Clean filters. The hands pulling them into the clinic leave yellow marks on the paper.',
    guide:'Clara marks the dry rungs. Far down the drain the white string goes round and round.',
    pass:'The rest of the couriers have gone to ground.'}[f.clara])
  if(key==='tied')return say('“It’s tied to my wrist.”',act('Cut it. Last filters to the clinic.',{clara:'clinic'},'out'),
    act('Pull Clara up to guide us. Lose the filters.',{clara:'guide'},'out'),
    act('Give the string to the guards for a pass.',{clara:'pass'},'out'),exit('Hang on.'))
  return say('Clean filters on a string through the grate. Somebody is hauling hard the other way.\n\nClara Penn says, “Cut it.”',
    back('You’ll lose the line.','tied'),exit())
}
function trough(x,key){
  if(x.f['salma-met'])return close('“Two full years. Every blessed day I saw you. Let them tell me I didn’t.”')
  return say('“There’s no milk in there. If you’re looking for the rinse trough, it’s the one with the fork.”',
    act('You kept the laundry count. Did you keep mine?',{'salma-met':true},'count'),exit())
}
function guard(x,key){
  const {t,k,f}=x
  if(angry(x))return close('“I can still hear her asking who was going to pay for the hole in the wall. Get out of my sight.”')
  if(f.exposed)return close('“I gave them the names. All of them.”')
  return say(t.act1Outcome==='forged'?'“That seal again. God, I hope you hang on to it.”':'“Funny. We were told it was overtime.”',
    k['pay-token']&&act('That’s a Reno pay token. Who’s taking them?',{exposed:true},'who'),exit())
}
function rail(x,key){
  const {s,f,e,low}=x
  if(f.watching)return close(f.stairs?'The public stair stands open across the light.':
    f.bypass?'The maintenance opening goes straight to the red lever.':'You can hear the wash from here.')
  if(f['v-cede'])return close('There’s no slot for your name. Try the maintenance reader.')
  if(key==='loss')return close('The relief stopped outside. No street passage. The Chamber can still sit if you crawl under. Or pull down the indicators at the inspection port below.')
  if(key==='success')return close(e.gate?'The sergeant lets you up the stairs between two lines of rifles. The corridor will hold till night.':
    'The relief shift comes in with empty hands and soup pails. Nobody wants to be the first to shoot at their dinner. The doors stand open.')
  const p=teams(x),agreed=support(x)
  if(key==='groups')return say(text('“Who will you put in front of my guns?”',agreed.length?'Waiting: '+agreed.map(id=>relief[id]).join(', '):'Nobody has stepped forward.'),
    Object.entries({hands:p.gecko||p.modoc||p.redding,cells:p.cells,guard:p.guard,rookies:p.rookies,link:p.link}).map(([id,ok])=>
      ok&&!agreed.includes(id)&&act('Call: '+relief[id]+'.',{['pledge-'+id]:true},'groups')),back('Back to the rail.'),exit())
  const ok=agreed.length>=2&&!e.dispatch&&!angry(x)
  const reason=e.dispatch?'The trucks have gone.':angry(x)?'The watch wants your head.':'Nobody will march alone.'
  return say(text(quote(x),ok?'Two lines will march. Put away the gun before the relief comes.':
    reason+' With no corridor, crawl through to the hearing or down to the dead pumps.',
    'An oath will need one willing neighbor. A vote needs two seats. The brake at the balcony commands the bridge.'),
    back('Who can we bring?','groups'),
    ok?end(x,'A',low?'Bring soup. Empty hands.':'Meet them with soup pails and empty hands. Six hours.',{passed:true,stairs:true,reader:true,corridor:!!e.gate},'success'):
      end(x,'A','Spend the watch on the tunnel entrance instead.',{stairs:true,split:true,reader:true,indicators:true},'loss'),exit('Hear the other offers.'))
}
function reliefWatch(x,key){
  const {f}=x
  return say('“No more money left. What do we tell the watch? One more night’s credit?”',
    f['trucks-kept']&&f['borrowed-key']&&!f['watch-pay']&&act('Full pay. Assign families by force. Keep their keys.',{'watch-pay':true},'turn'),
    f['watch-pay']&&act('Give back the numbers. End the watch.',{'watch-pay':false},'turn'),
    f['borrowed-key']&&act('Give the kitchens their keys back.',{'borrowed-key':false},'turn'),
    f['trucks-kept']&&act('Send the trucks home.',{'trucks-kept':false},'turn'),exit())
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
    x.api.note('Your caller bangs a spoon against the receiver.')
  }
}
