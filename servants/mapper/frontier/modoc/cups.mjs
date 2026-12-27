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
const carriers={keep:'Keep the bins. Plant the full fringe.',send:'Send every sack. Feed the miners’ kitchen.',
  split:'Split it. Name a second load at the scales.'}
function conclude(v,k,force=false){
  const {ballots:b,lupe}=tally(v,true)
  const lost=v.flags['m-barn']==='taken'
  const notes=lost?'Only pocket seed remains. No shipment.':force?'The bins are gone. Nobody will sign for the load.':
    ({send:'Forty tonnes on the scales. No seed for spring.',keep:'Forty tonnes under lock. The north kitchen closes first.',
      split:'Twenty tonnes aside for seed. Name the replacement freight at the livestock scales.'})[k]
  return opt(force?'Take the bins by force. Load the trucks.':lost?'Give the pocket corn to the '+k+' voters.':carriers[k],
    settled('modoc',lost?'taken':force?'forced':k,force?36:lost?84:162,{
      once:'m-voted',set:{'m-voted':true,'m-vote':k,'m-corn':lost?'taken':k,'m-armed':force,
        'm-listened':!force&&!!lupe,'m-count':[b.keep,b.send,b.split].join('-')},
      standing:{modoc:force?-20:lost?-2:6},note:notes}), 'done')
}
function measure({keep,send,split}){return 'Keep '+keep+'     Send '+send+'     Split '+split}
export function cups(session,key){
  const v=session.visit,f=v.flags
  const armed=f['m-armed']||f['m-gun']
  if(f['m-voted'])return end((f['m-lent']?'Someone left the name of a prisoner in the spare cup. Someone else put a kernel on top.':'The line has gone. A thumbprint in the flour marks where the deciding cup stood.')+'\n'+
    session.root.quests.modoc.endings[v.journal.modoc?.ending])
  if(!f['m-barn']||f['m-barn']==='scales')return end('Twelve cups, one with wire round the handle. The bins have to be accounted for before anybody votes. Try the barn door or the cattle scales.')
  if(!f['m-lease'])return end('“Somebody’s missing.” A cup gets pushed back. Settle with the people in hiding out on the farms. A carrier there is buying directions.')
  if(!f['m-seated']){
    const camp=freeOren(v)
    const carry=session.api.state.story?.dornResolved==='withdrawn'&&f['m-lease']==='hidden'&&!f['m-unwelcome']
    return node('A row of empty cups. One chipped cup for a house without a roof. '+(camp?'Oren stands behind the last chair. “If you seat him,” says the owner of the scales, “I walk.”':'The place at the end of the table is empty.'),
      ...camp?[opt('Seat the people from the ford. Set a cup aside for the missing.',{set:{'m-seated':true,'m-camp':true,'m-cup':true}},'roll')]:[],
      ...carry&&camp?[opt('Show them the name Butch crossed off. Invite Oren to speak for those who made it home.',
        {set:{'m-seated':true,'m-lent':true,'m-cup':true,'m-camp':true},standing:{modoc:1},
          note:'One cup for the ford. Briar walks. No vote against an empty bed.'},'roll')]:[],
      opt('Only the farms vote. Leave a cup for the missing.',{set:{'m-seated':true,'m-cup':true}},'roll'),
      opt('Only paying farms. Clear the spare places.',flag('m-seated'),'roll'),leave('Wait for the wagons.'))
  }
  const a=tally(v,!!f['m-last'])
  const stem=measure(a.ballots)
  const force=()=>session.api.state.bag&&['pistol','pistol223','plasmaPistol','smg10','huntingRifle','laserRifle','combatShotgun'].some(k=>session.api.state.bag[k])&&
    !f['m-last']&&f['m-barn']!=='taken'?[opt('Raise a gun.',null,'gun')]:[]
  if(f['m-last']){
    const label=a.lupe==='split'?'“Then have them write what’s coming back.” Hattie puts her kernel in the split cup.':
      a.lupe?'“Who’s promised us seed? Nobody I’ve heard.” Hattie votes to keep.':'The last cup stays empty.'
    const tie=a.win.length>1
    return node(label+'\n'+stem+(tie?'\nThe deciding cup goes to the scales. Carry it there.':''),
      ...tie&&v.here!=='scales-m'?[]:a.win.map(k=>conclude(v,k)),leave('Leave the cups as they are.'))
  }
  if(key==='gun')return node('Nobody lifts a hand. A second woman at the table quietly counts the people who did not come back.',
    conclude(v,'send',true),opt('Lower it.',null,'roll'))
  if(a.sway&&key.startsWith('ask-')){
    const group=key.slice(4)
    return node(stem+'\nA household will hear one argument for each job the crews finished.',
      ...a.line.filter(h=>h.now===group&&!f['m-k-'+h.id]).map(h=>opt(h.name+' · hear me out.',null,'tell-'+h.id)),opt('Back to the cups.',null,'roll'))
  }
  if(a.sway&&key.startsWith('tell-')){
    const who=a.line.find(h=>'tell-'+h.id===key)
    if(who&&!f['m-k-'+who.id])return node(who.name+' · “Name somebody who’ll eat it or put it in dirt. Somebody with hands.”',
      ...bins.filter(k=>k!==who.now).map(k=>opt(({keep:'A new couple with an empty planter. Keep it.',
        send:'A miner on his second shift with nothing in his pail. Send it.',
        split:'Leave the high rows to the children and feed the kitchen too. Split it.'})[k],
        claim('m-move-'+who.id,flag('m-k-'+who.id,k)),'roll')),opt('I’ll think.',null,'roll'))
  }
  return node(stem+'\n'+a.line.length+' household cups. '+(v.deaths['m-lupe']?'Hattie’s place is empty.':'Hattie goes last.')+
    (f['m-camp']?' The ford has a vote.':'')+(a.sway?' You can ask '+a.sway+' more to move.':' No favors left.')+
    (armed?' The room is very quiet.':'')+(f['m-terms']?' Both freight prices have been heard.':' Ask a driver about the cost of a split.'),
    ...a.sway?bins.filter(k=>a.line.some(h=>h.now===k&&!f['m-k-'+h.id])).map(k=>opt('Speak to a '+k+' voter.',null,'ask-'+k)):[],
    ...!f['m-terms']&&f['m-team']&&!v.deaths['m-lupe']&&session.api.skill('barter')>=46?[opt('Read the prices on Artie’s empty sacks aloud. Bind nobody.',
      {set:{'m-terms':true},note:'Twenty more tonnes for fifteen hundred. Or the trappers go without. Hattie asks for both figures again.'},'roll')]:[],
    opt(v.deaths['m-lupe']?'Count the cups.':'Give Hattie the floor.',flag('m-last'),'last'),
    ...force(),leave('Hold here.'))
}
