// IV, in the order printed in the Charter. Each still belongs to an
// actual play space. The print-room never has a mutating operation.
import {back,exit,alive,say,medic} from './counter.mjs'
import {lost} from './watch.mjs'
import {civilName,costs} from './oath.mjs'
import {settlements} from './settle.mjs'
import {bankKey,signature} from './signatures.mjs'
import {winter} from '../winter.mjs'

const join=(...a)=>a.filter(Boolean).join(' ')
const outside={
  open:'The published rolls closed the sales and opened the houses. Reformers spent two years taking Section 9 out of the code. The hearings went on much longer.',
  shadow:'The drivers had a price on the pump road before the sun was up. The towns kept the keys. Nobody thought to strike Section 9.',
  bell:'The first thing the crews melted down was a bell. The last thing the peacekeepers took away, three years later, was a crate of collars.',
  annex:'The first supply train had a survey wagon at each end. The Republic stopped the sales. The cooperatives went to bed owners and woke up hired hands.',
  chief:'The clerks went back to work. The wages were good. On the far side of the grilles the city still bought hands and sold the water back to them.'
}
const head={cut:'cut the starter',missed:'read the dispatch too late',endured:'got clear of the test'}
const fallout={
  kess:'Roxy',jora:'Della',bex:'Trix','g-mort':'Mort',vern:'Vern',latch:'Latch',buzzer:'Buzzer',sal:'Sal',mc:'McAllister'}
const bodyId=id=>({sal:'almonds',mc:'souvenir'})[id]||id
const lostHand=(x,id)=>x.dead(bodyId(id))||x.t.train?.gone?.[bodyId(id)]==='dead'
function parting(x,id){
  const {s,t,v,f}=x,cp=s.companion
  if(lostHand(x,id)||id==='bex'&&x.d['yard-runner'])return 'did not come back.'
  if(f['left-'+id]==='director')return 'left before the second signature.'
  if(id==='mc'&&t.fuel_witness)return 'testified to the fuel theft in NCR custody.'
  if(id==='mc'&&t.fullTruck&&f['left-mc']==='truck')return 'counted heads once too often and gave up his seat.'
  if(id==='sal'&&f['sal-gone'])return 'got the boy away from you.'
  if(id==='buzzer'&&t.buzzer_away)return 'delivered the letter. The route went with it.'
  if(id==='bex'&&t.trixBetrayed)return 'kept an eye on every wagon coming out of the ravine. They knew which driver to wait for.'
  if(f['left-'+id]==='scales')return 'left a compass where the evidence belonged.'
  if(f['left-'+id]==='orchard')return 'took his maps and went back to the tram shed.'
  if(f['left-'+id]==='beans')return 'left you the beans and took the creek road.'
  if(f['left-'+id]||v.dismissed?.[bodyId(id)])return 'chose the road without you.'
  if(f['paid-bex']==='families'&&id==='bex'&&cp?.waitingZone==='mapper-siding')return 'finished digging at the rollers alone.'
  if(cp?.id===bodyId(id)&&cp.waitingZone)return 'waited for a message that never came.'
  if(f.oath===id)return 'paid in full. '+costs[id][2]
  if(id==='bex'&&f['paid-bex']==='scout')return 'kept the job. Della saved her stories for somebody else.'
  if(id==='kess'&&t.kess_drilled)return 'sent the children home with a whistle apiece. Two short, one long.'
  if(id==='g-mort'&&f['paid-g-mort']==='trees')return 'kept two orchards folded into one pocket.'
  if(id==='buzzer'&&f['paid-buzzer']==='hand')return 'used the other name whenever you were hurt.'
  if(id==='vern'&&f['paid-vern']==='dance')return t.vern_sealed?'lost his survey. He got his dance.':'got a fourth turn round the floor.'
  switch(id){
    case 'g-mort':return 'could still draw every bend in the road. He kept trying to remember how she said his name.'
    case 'jora':return t.modoc_seed_corn==='send'?'put away six purple beans in a shirt pocket.':'kept the purple seed for her own trials.'
    case 'bex':return f['den-free']?'went back through the pens. This time there was nobody to count.':'kept leaving a coin under the pillow.'
    case 'kess':return 'kept a shelf of broken toys at the wash house. Every Thursday one went home.'
    case 'vern':return t.vern_sealed?'kept a second copy. Nobody came to see it.':'never drew the same water line twice.'
    case 'latch':return 'stopped wearing the whistle. Nobody had to answer to it again.'
    case 'buzzer':return 'brought the first undelivered envelope back to the door.'
    default:return 'had a few accounts of their own to settle.'
  }
}
const casualty=(x,k)=>lost(x,k)?'Burned.':({launched:'A unit was on the road.',defended:'The watch held.',evacuated:'Empty when the sweep came.'})[x.r.sweeps[k]?.state]||'Spared.'
export function roll(x){
  const {v,t,f,r,k,d,e,s}=x,ending=f.settlement
  const b=winter(r,t,s.clockMin),frames=[]
  const add=(map,title,...words)=>frames.push({map,title,copy:join(...words)})
  const publicRoll=ending==='open'
  const fire=lost(x,'stacks')
  const admission=(name,state)=>name+': '+(state==='sold'&&f['guards-taken']?'released from the pens':state==='sold'?'sold':state||'unaccounted for')+'.'
  add('stones',settlements[ending],outside[ending],
    t.claraDead||d.clara?'Clara’s string came back without a hand.':f.clara==='pass'?'Clara’s couriers went to ground.':f.clara==='clinic'?'The filters reached the last ward.':f.clara==='guide'?'Clara got out through the service run.':'A strip of white still waved from the grille.',
    publicRoll?'Every borrowed name went on the wall.':'',f.converted&&ending!=='chief'?'Beatrice gave up her key in front of both lines.':
      t.lindqvist_dead?'There was no answer from the wash rail.':'')
  add(fire?'washback':'stacks','The bunkhouses','The Stacks. '+casualty(x,'stacks')+' Outer Courtyard. '+casualty(x,'outer'),
    admission('Mina',d['g-mina']?'lost':t.gecko_mina),admission('Oren',d['m-oren']?'lost':t.oren_status),
    admission('Bess',d.halpern?'lost':f['ore-lease']),x.was('keys')||f['caleb-sold']?admission('Caleb',d.caleb?'lost':f['caleb-sold']?'sold':f['caleb-free']?'free':null):'',
    t.marta_exile?'Marta took the west road.':t.martaDead||!alive(s,'cook')?'Marta’s ladle went to the youngest.':
      e.delegation?'The three crews kept their own books.':'The cells kept separate watches.',
    t.inner_ward_lost?'The ward took a direct hit.':t.clinic_warned?'The second bell cleared the ward.':
      medic(x)?'Lin stayed on through both shifts. The last bottle went at dawn.':'')
  const kept=t.ration_agreement&&b.viable&&b.inTime
  add('scales-m','The short issue',b.gross+' t in, '+b.net+' usable. '+b.lots+' grow lots.',
    kept?'Six hundred full rations. The rest took 1,750 from the first meal.':
      b.short+' regional days short at full issue. '+b.missed+' already missed.',
    b.seed+' tonnes left for the spring. '+(b.diverted?'The trappers lost theirs.':b.maize?'The trappers kept their seed.':''),
    f.dump?'The grow circuit did not survive the burn.':'')
  add('heels','The name they kept',f.oath?'They wrote '+civilName(s,f.title)+' under the living. '+costs[f.oath][0]+' paid the bond. '+costs[f.oath][2]:
    f['v-cede']?'There was no slot left on the register.':'Your death was still on file.',
    f.oath==='lupe'&&t.hattie_bunk?'Lupe had a bed. She never got the farm back.':'',
    d.fitch?'Fitch made no more corrections.':t.fitchWitness?'Fitch signed his own name in full.':f['new-cause']?'Fitch’s last correction was '+f['new-cause']+'.':'The last carbon still smelled of coffee.',
    Object.keys(t.public_evidence||{}).length?'The filed exhibits went on to trial.':f.majority?'An appeal held up the warrants.':'')
  add('meter','Gecko','Housing. '+casualty(x,'housing'),
    t.gecko_grow_rooms?'Current went north to the greens.':t.gecko_stacks_cold?'The swift shutdown left the Stacks cold.':'The paid line took priority.',
    d['g-darius']||d['g-spangler']?'Spangler died before the settlement.':t.gecko_livestock_flag||t.gecko_livestock?'Spangler’s census called them stock.':'The night crew kept its own count.',
    f['g-crew']?'Some of Lenny’s patients went back to the wheel.':'Space in the ward went first to the shift that could work.')
  add('barn','The last crop','Modoc creek. '+casualty(x,'creek'),
    t.modoc_seed_corn==='keep'?'The barn stayed shut. The miners’ kitchen shut first.':
      t.modoc_seed_corn==='send'?'The vote emptied the barn. Spring was a second winter.':
        t.modoc_seed_corn==='split'?'Half for the road. Half for the next sowing.':'The carts left without a vote.',
    t.modoc_commons_taken?'The survey tags went in before the corn.':b.sowing+' hectares could be put back under seed.',
    d['m-ruth']?'Nobody came to open the seed house.':t.dornResolved==='soldJora'?'Ruthie kept the gate shut.':t.joraFreed?'Della had a choice of roads home.':'')
  const yard=['fen','ivy','paz'].map(n=>n[0].toUpperCase()+n.slice(1)+' · '+({aboard:'out',dead:'dead',missing:'missing'})[f['yard-'+n]])
  add('platform','Redding','At the yard you '+head[f['yard-result']]+'. '+yard.join('. ')+'. Mine row. '+casualty(x,'mine'),
    f['emil-named']?'They buried Emil Rice under his own name.':'The substitute lay under a number.',
    t.clinic_water_lost?'The water claim went back in the box.':'',
    f['scales-dace']?'Dace kept the scale key.':'At the baron’s gate they weighed the men coming off shift.')
  add(f['den-free']?'den':b.maize?'klamath':'yard','Off the main road',
    b.maize?'Rubber boots stood upside down on the foothill fence.':'There were no more loads from the foothills.',
    f['bailiff-free']?'BAILIFF-7 left a receipt on a fence post.':'',
    x.was('den')?f['den-free']?'The cage doors stood open in the Den.':'There were still men under the flour sacks.':'',
    x.was('bh-gate')?t.broken_hills_siege_broken?'The holdouts got out. '+(t.broken_hills_split?'Half a tanker cost a winter camp.':'The tanker went east.'):'The water was still under guard.':'',
    x.was('yard')?'At Dry Wells a pump still took a wrench the same size as yours.':'')
  add('second','The biggest little city',
    f.flatbed==='press'?'East Side printed through the night.':'The press worked short hours.',
    f.bout?'The gym kept the bill for your fight.':'The chalk at the gym outlasted the fighters.',
    f.bids!=null?'The auction sold '+f.bids+' seats. '+lots(f)+(f.monopoly?' They bought your veto too.':f.bids===2?' The third house paid the opposition.':''):
      t.fullBroker?'Bishop took his cut.':'There was still a seat for rent above the bank.')
  add('mortgage','Escrow',!t.maren_alive?'Maren Holt’s pump stopped.':t.maren_holt_outcome==='escrow'?'The bank kept a woman alive to secure a debt nobody could pay.':
    t.maren_holt_outcome==='litter'||f['free-pod']?'They took Maren out on a litter.':'The pump stayed below, '+(t.maren_care?'on a clean line.':'on the old line.'),
    f['co-key']===bankKey?signature(f['co-key'])+' took the controlling interest.':
      f['v-sign']===bankKey?signature(f['v-sign'])+' co-signed the roll.':'',
    e.manual===bankKey?signature(e.manual)+' pulled the emergency handle.':'',
    f['route-nine']?'A little brass collection box turned up at camp.':'',
    x.was('sentry')?k['black-box']?'A single field order survived the Depot.':'The lower files stayed sealed.':'',
    x.was('gas-stop')?f['nav-filed']?'Eleven names on the roll for the fuel hearing.':f['coast-tape']?'The transfer reel could place the load. Not its author.':'The sea went on taking the hangars.':'')
  const list=Array.from(new Set([...(Array.isArray(t.marchOrder)?t.marchOrder:[]).filter(id=>Object.hasOwn(fallout,id)),...Object.keys(fallout).filter(id=>s.companion?.id===id||v.away?.[id]||v.dismissed?.[id])]))
  const snapshots=list.map(name=>fallout[name]+' '+parting(x,name))
  add('snow-road','Those who came along',snapshots.join(' ')||'There was room in the truck. You had ridden this far alone.')
  const inserts=list.filter(id=>f['promise-to-'+id]&&!lostHand(x,id)&&!f['paid-'+id]).slice(0,4)
  for(const id of inserts)add('yard',fallout[id],f['promise-to-'+id],parting(x,id))
  add(fire?'stones':'washback','Highway 95','In 2281 the traffic went toward the Dam. In 2296 a child in '+(fire?'the open air':'a northern washhouse')+' fitted two white ticks on a pipe to the marks inside an old book. The capital on its seal was gone.','War. War never changes.')
  return frames
}
function lots(f){
  return join(f['bid-freight']&&'Freight to Sylvia’s house.',f['bid-census']&&'Census to Ibarra’s syndicate.',f['bid-water']&&'Water to Bishop.')
}
export function after(x,key){
  const frames=roll(x)
  const part=Number(key.split(':')[1])||0
  const p=frames[part]
  if(!p)return {plate:{map:'scales',title:'Servants of the Gate',copy:'The Northern Frontier · 2274\n\nStory and design · The User\n\nThe end.'},
    ...say('The end.',back('Watch again.','roll:0'),exit('Close the book.'))}
  return {plate:p,...say(p.copy,back(part===frames.length-1?'Credits.':'Continue.','roll:'+(part+1)))}
}
