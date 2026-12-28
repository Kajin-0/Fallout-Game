// The cup belongs to a household. A second surviving voter can carry
// that cup, but cannot create a thirteenth vote. The camp takes a walkout's
// place. Only a crew paid for with an order can call in a changed vote.
import {node,opt,leave,yes,flag} from '../lines.mjs'
import {claim,settled,end} from '../lines.mjs'
export const bins=['keep','send','split']
export const pool=[
  ['gentry','Gentry','keep','m-ruth','m-clove'],
  ['briar','Briar','keep','m-bert'],
  ['main','Main','keep','m-bertie'],
  ['shaw','Shaw','keep','m-ros'],
  ['hop','Hope','send','m-sam'],
  ['hill','Hill','send','m-dove'],
  ['chapel','Chapel','send','m-val'],
  ['drover','Drover','split','m-holt'],
  ['west','West camp','split','m-archie'],
  ['beck','Beck','split','m-cat'],
  ['fen','Fen','split','m-alma']
]
export const jobs=['lights','bridge','post']
export const freeOren=({deaths:d,flags:f})=>!d['m-oren']&&!f['m-caught']&&f['m-lease']!=='sold'
export function eligible(v){
  const f=v.flags
  const line=pool.filter(([id,,, ...voters])=>!(id==='gentry'&&f['m-farm-lost'])&&voters.some(a=>!v.deaths[a]))
  const seated=f['m-camp']&&freeOren(v)
  // Briar owns the scales. He promised to leave rather than sit with
  // a leased hand. His widow cannot be counted if he dies.
  const names=line.filter(a=>!seated||a[0]!=='briar')
  if(seated)names.push(['ford','Ford camp','send','m-oren'])
  return names
}
export function tally(v,last=false){
  const f=v.flags
  const line=eligible(v).map(([id,name,base])=>({id,name,base,now:f['m-k-'+id]||base}))
  const voice=last&&!v.deaths['m-lupe']
  const ballots={keep:0,send:0,split:0}
  for(const {now} of line)ballots[now]++
  const swung=Object.keys(f).filter(k=>k.startsWith('m-k-')).length
  const sway=Math.max(0,jobs.filter(k=>f['m-'+k]==='crew').length-swung)
  const lupe=voice?(f['m-terms']?'split':'keep'):null
  if(voice)ballots[lupe]++
  const win=bins.filter(k=>bins.every(l=>ballots[k]>=ballots[l]))
  return {line,ballots,win,sway,lupe}
}
const carriers={keep:'Keep the bins for Modoc — plant the entire spring fringe.',send:'Send every sack north to feed Redding’s miners’ kitchen.',
  split:'Split it — save half for seed and arrange a replacement load at the scales.'}
function conclude(v,k,force=false){
  const {ballots:b,lupe}=tally(v,true)
  const lost=v.flags['m-barn']==='taken'
  const notes=lost?'Only pocketfuls of seed corn remain — nothing left to ship.':force?'You forced the bins onto the trucks; nobody in Modoc will sign the manifest.':
    ({send:'Forty tonnes rolled onto the scales — leaving Modoc with no seed for spring.',keep:'Forty tonnes stay under lock for spring planting — Redding’s north kitchen closes first.',
      split:'Twenty tonnes set aside for seed. Name the replacement grain freight at the cattle scales.'})[k]
  return opt(force?'Take the bins by force and load the trucks.':lost?'Give the remaining pocket corn to the '+k+' voters.':carriers[k],
    settled('modoc',lost?'taken':force?'forced':k,force?36:lost?84:162,{
      once:'m-voted',set:{'m-voted':true,'m-vote':k,'m-corn':lost?'taken':k,'m-armed':force,
        'm-listened':!force&&!!lupe,'m-count':[b.keep,b.send,b.split].join('-')},
      standing:{modoc:force?-20:lost?-2:6},note:notes}), 'done')
}
function measure({keep,send,split}){return 'Keep '+keep+'     Send '+send+'     Split '+split}
export function cups(session,key){
  const v=session.visit,f=v.flags
  const armed=f['m-armed']||f['m-gun']
  if(f['m-voted'])return end((f['m-lent']?'Someone tucked the name of a missing prisoner inside the spare cup, and someone else dropped a single seed kernel on top.':'The voting line has broken up. Only a thumbprint in spilled flour marks where the deciding cup stood.')+'\n'+
    session.root.quests.modoc.endings[v.journal.modoc?.ending])
  if(!f['m-barn']||f['m-barn']==='scales')return end('Twelve household cups line the table, one patched with baling wire around its handle. Nobody will vote until the seed bins are accounted for — check the dry barn door or the cattle scales.')
  if(!f['m-lease'])return end('“Wait — somebody’s missing.” A cup slides back from the line. Settle the fate of the runaways hiding past the ruined farm before voting; a radio broker out there is buying directions.')
  if(!f['m-seated']){
    const camp=freeOren(v)
    const carry=session.api.state.story?.dornResolved==='withdrawn'&&f['m-lease']==='hidden'&&!f['m-unwelcome']
    return node('A neat row of empty cups waits on the table — including one chipped cup for a burnt-out farmhouse. '+(camp?'Oren stands behind the last chair. “Seat a leased runaway at this table,” warns Bert Briar from the scales, “and I walk out.”':'The seat at the far end of the table sits empty.'),
      ...camp?[opt('Seat the people from the ford and leave one spare cup for the missing.',{set:{'m-seated':true,'m-camp':true,'m-cup':true}},'roll')]:[],
      ...carry&&camp?[opt('Show them the name Butch crossed off — let Oren speak for everyone who made it home.',
        {set:{'m-seated':true,'m-lent':true,'m-cup':true,'m-camp':true},standing:{modoc:1},
          note:'One voting cup for the ford camp. Bert Briar walks out — no vote is cast against an empty bed.'},'roll')]:[],
      opt('Only the farms vote — leave an empty cup for the missing.',{set:{'m-seated':true,'m-cup':true}},'roll'),
      opt('Only paying farms vote — clear the spare cups off the table.',flag('m-seated'),'roll'),leave('Wait for the wagons first.'))
  }
  const a=tally(v,!!f['m-last'])
  const stem=measure(a.ballots)
  const force=()=>session.api.state.bag&&['pistol','pistol223','plasmaPistol','smg10','huntingRifle','laserRifle','combatShotgun'].some(k=>session.api.state.bag[k])&&
    !f['m-last']&&f['m-barn']!=='taken'?[opt('Raise a gun and force the table to hand over the corn.',null,'gun')]:[]
  if(f['m-last']){
    const label=a.lupe==='split'?'“Then make the freight desk write down what’s coming back in return.” Hattie drops her kernel into the split cup.':
      a.lupe?'“Who’s promised us seed come spring? Nobody I’ve heard.” Hattie drops her kernel into the keep cup.':'Hattie’s chair is empty, and the last cup remains untouched.'
    const tie=a.win.length>1
    return node(label+'\n'+stem+(tie?'\nIt’s a tie — carry the deciding cup west to the cattle scales to settle it.':''),
      ...tie&&v.here!=='scales-m'?[]:a.win.map(k=>conclude(v,k)),leave('Leave the cups as they sit.'))
  }
  if(key==='gun')return node('Nobody moves a muscle. Across the table, a second woman quietly counts off the names of neighbors who never came home.',
    conclude(v,'send',true),opt('Lower the gun and step back.',null,'roll'))
  if(a.sway&&key.startsWith('ask-')){
    const group=key.slice(4)
    return node(stem+'\nEach farm crew job you handled earns you one household’s ear to sway their vote.',
      ...a.line.filter(h=>h.now===group&&!f['m-k-'+h.id]).map(h=>opt(h.name+' — hear me out.',null,'tell-'+h.id)),opt('Step back to the cups.',null,'roll'))
  }
  if(a.sway&&key.startsWith('tell-')){
    const who=a.line.find(h=>'tell-'+h.id===key)
    if(who&&!f['m-k-'+who.id])return node(who.name+' — “Give me one real person who’ll eat it or plant it. Somebody with calloused hands.”',
      ...bins.filter(k=>k!==who.now).map(k=>opt(({keep:'A newlywed couple with an empty planter needs seed. Keep it.',
        send:'A miner coming off his second shift has nothing in his lunch pail. Send it.',
        split:'Leave the high rows for the kids to plant and still feed the miners’ kitchen. Split it.'})[k],
        claim('m-move-'+who.id,flag('m-k-'+who.id,k)),'roll')),opt('Let me think a second.',null,'roll'))
  }
  return node(stem+'\n'+a.line.length+' household cups on the table. '+(v.deaths['m-lupe']?'Hattie’s seat is empty.':'Hattie Crane casts the final vote.')+
    (f['m-camp']?' The ford camp holds a vote.':'')+(a.sway?' You have enough goodwill to persuade '+a.sway+' more household'+(a.sway===1?'':'s')+' to switch.':' No persuasion favors left.')+
    (armed?' The room is dead silent after your threat.':'')+(f['m-terms']?' Everyone has heard both freight prices for a split load.':' Ask a freight driver what replacing half a load would cost.'),
    ...a.sway?bins.filter(k=>a.line.some(h=>h.now===k&&!f['m-k-'+h.id])).map(k=>opt('Speak to a '+k+' voter to sway their cup.',null,'ask-'+k)):[],
    ...!f['m-terms']&&f['m-team']&&!v.deaths['m-lupe']&&session.api.skill('barter')>=46?[opt('Read the freight prices chalked on Artie’s empty sacks aloud, without binding anyone.',
      {set:{'m-terms':true},note:'Twenty replacement tonnes cost $1,500 — otherwise the Klamath trappers lose their spring reserve. Hattie asks to hear both figures twice.'},'roll')]:[],
    opt(v.deaths['m-lupe']?'Tally the cups now.':'Give Hattie the floor to cast the last vote.',flag('m-last'),'last'),
    ...force(),leave('Step back from the table.'))
}
