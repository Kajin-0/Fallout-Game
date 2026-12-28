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
  open:'Publishing the full ledger closed the human auctions and opened the locked bunkhouses. Reformers spent two years stripping Section 9 from the charter; the hearings went on far longer.',
  shadow:'The night drivers had a bounty on the pump road before sunrise. The outlying towns kept their water keys, and nobody bothered striking Section 9 from the books.',
  bell:'The first thing the freed crews melted down was a shift bell. Three years later, the last thing the peacekeepers hauled away was a crate of rusted collars.',
  annex:'The first NCR supply train rolled in with a survey wagon at either end. The Republic stopped the human sales—and the old cooperatives went to bed owners and woke up hired hands.',
  chief:'The clerks went straight back to their desks, and the pay was good. On the far side of the iron grilles, Vault City still bought workers—and sold them back their own water.'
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
  if(f['left-'+id]==='scales')return 'left his survey compass where the hidden evidence belonged.'
  if(f['left-'+id]==='orchard')return 'took his maps and went back to the tram shed.'
  if(f['left-'+id]==='beans')return 'left you the seed beans and took the creek road alone.'
  if(f['left-'+id]||v.dismissed?.[bodyId(id)])return 'chose the road without you.'
  if(f['paid-bex']==='families'&&id==='bex'&&cp?.waitingZone==='mapper-siding')return 'stayed at the Redding rollers to finish burying the dead alone.'
  if(cp?.id===bodyId(id)&&cp.waitingZone)return 'waited for a message that never came.'
  if(f.oath===id)return 'paid in full. '+costs[id][2]
  if(id==='bex'&&f['paid-bex']==='scout')return 'kept their scout job, though Della saved her stories for somebody else.'
  if(id==='kess'&&t.kess_drilled)return 'sent the children home with a warning whistle apiece—two short blasts, one long.'
  if(id==='g-mort'&&f['paid-g-mort']==='trees')return 'kept both hand-drawn orchards folded neatly into one coat pocket.'
  if(id==='buzzer'&&f['paid-buzzer']==='hand')return 'used the other name whenever you were hurt.'
  if(id==='vern'&&f['paid-vern']==='dance')return t.vern_sealed?'lost his land survey, though he still got his dance.':'got a fourth turn around the dance floor.'
  switch(id){
    case 'g-mort':return 'could still draw every bend in the road, trying to remember how she said his name.'
    case 'jora':return t.modoc_seed_corn==='send'?'tucked six purple seed beans away in a shirt pocket.':'kept the purple seed for her own planting trials.'
    case 'bex':return f['den-free']?'walked back through the Den cages—this time with nobody left inside to count.':'kept leaving a spare cap under the bunkhouse pillow.'
    case 'kess':return 'kept a shelf of mended toys at the wash house; every Thursday, one went home with a child.'
    case 'vern':return t.vern_sealed?'kept a secret copy of his survey, though nobody ever came to see it.':'never drew the same crooked water line twice.'
    case 'latch':return 'stopped wearing the camp whistle—nobody ever had to answer to it again.'
    case 'buzzer':return 'brought the first undelivered envelope back to the porch door.'
    default:return 'had a few accounts of their own left to settle.'
  }
}
const casualty=(x,k)=>lost(x,k)?'Burned to the ground.':({launched:'A sweep unit was already on the road.',defended:'The local watch held the line.',evacuated:'Found empty when the sweep came.'})[x.r.sweeps[k]?.state]||'Spared.'
export function roll(x){
  const {v,t,f,r,k,d,e,s}=x,ending=f.settlement
  const b=winter(r,t,s.clockMin),frames=[]
  const add=(map,title,...words)=>frames.push({map,title,copy:join(...words)})
  const publicRoll=ending==='open'
  const fire=lost(x,'stacks')
  const admission=(name,state)=>name+': '+(state==='sold'&&f['guards-taken']?'released from the pens':state==='sold'?'sold':state||'unaccounted for')+'.'
  add('stones',settlements[ending],outside[ending],
    t.claraDead||d.clara?'Clara’s signal string came back empty—no hand left to pull it.':f.clara==='pass'?'Clara’s couriers vanished underground.':f.clara==='clinic'?'Clara’s water filters reached the last clinic ward.':f.clara==='guide'?'Clara slipped out through the service run.':'A strip of white cloth still fluttered from the grille.',
    publicRoll?'Every forged and borrowed name was posted on the public wall.':'',f.converted&&ending!=='chief'?'Beatrice Lindqvist gave up her key in front of both ration lines.':
      t.lindqvist_dead?'Nobody ever answered from the wash rail again.':'')
  add(fire?'washback':'stacks','The bunkhouses','The Stacks: '+casualty(x,'stacks')+' Outer Courtyard: '+casualty(x,'outer'),
    admission('Mina',d['g-mina']?'lost':t.gecko_mina),admission('Oren',d['m-oren']?'lost':t.oren_status),
    admission('Bess',d.halpern?'lost':f['ore-lease']),x.was('keys')||f['caleb-sold']?admission('Caleb',d.caleb?'lost':f['caleb-sold']?'sold':f['caleb-free']?'free':null):'',
    t.marta_exile?'Marta took the west road out of town.':t.martaDead||!alive(s,'cook')?'Marta’s soup ladle passed to the youngest hand.':
      e.delegation?'All three worker crews kept their own books.':'The three cells kept separate watches.',
    t.inner_ward_lost?'The inner clinic ward took a direct hit.':t.clinic_warned?'The second warning bell got the ward clear in time.':
      medic(x)?'Lin worked straight through both shifts until the last bottle ran dry at dawn.':'')
  const kept=t.ration_agreement&&b.viable&&b.inTime
  add('scales-m','The short issue',b.gross+' tonnes hauled in, '+b.net+' usable, plus '+b.lots+' hydroponic grow lots.',
    kept?'Six hundred took full rations; everyone else stretched 1,750 calories from the very first meal.':
      b.short+' regional days short at full issue, with '+b.missed+' days already missed.',
    b.seed+' tonnes of seed left for spring planting. '+(b.diverted?'The foothill trappers lost their share.':b.maize?'The foothill trappers kept their seed corn.':''),
    f.dump?'The hydroponic grow circuit did not survive the burn.':'')
  add('heels','The name they kept',f.oath?'The clerks entered '+civilName(s,f.title)+' under the living rolls. '+costs[f.oath][0]+' paid the bond: '+costs[f.oath][2]:
    f['v-cede']?'Not a single living slot was left open on the register.':'Your death certificate remained on file.',
    f.oath==='lupe'&&t.hattie_bunk?'Lupe found a bunk in town, though she never got her farm back.':'',
    d.fitch?'Fitch made no more clerical corrections.':t.fitchWitness?'Fitch signed his full name to the testimony.':f['new-cause']?'Fitch’s last altered cause of death read: '+f['new-cause']+'.':'The last carbon sheet still smelled of stale coffee.',
    Object.keys(t.public_evidence||{}).length?'The filed exhibits went straight to trial.':f.majority?'A council appeal stalled the sweep warrants.':'')
  add('meter','Gecko','Gecko housing: '+casualty(x,'housing'),
    t.gecko_grow_rooms?'Power ran north to keep the grow rooms lit.':t.gecko_stacks_cold?'The sudden reactor shutdown left the Stacks freezing in the dark.':'The paid commercial line took priority over everything else.',
    d['g-darius']||d['g-spangler']?'Spangler died before the final settlement.':t.gecko_livestock_flag||t.gecko_livestock?'Spangler’s census listed the ghoul crews as livestock.':'The night shift kept its own headcount.',
    f['g-crew']?'Several of Lenny’s clinic patients went back to the generator wheel.':'Beds in the ward went first to shifts that could still stand.')
  add('barn','The last crop','Modoc creek: '+casualty(x,'creek'),
    t.modoc_seed_corn==='keep'?'The seed barn stayed locked, and the miners’ kitchen was the first to close.':
      t.modoc_seed_corn==='send'?'The town vote emptied the seed barn—spring felt like a second winter.':
        t.modoc_seed_corn==='split'?'Half the grain went down the road, and half stayed for spring sowing.':'The grain carts rolled out before anyone could vote.',
    t.modoc_commons_taken?'Vault City survey stakes went into the soil before the seed corn.':b.sowing+' hectares remained ready to put back under seed.',
    d['m-ruth']?'Nobody ever came to unlock the seed house.':t.dornResolved==='soldJora'?'Ruthie kept the farm gate barred shut.':t.joraFreed?'Della finally had her choice of roads home.':'')
  const yard=['fen','ivy','paz'].map(n=>n[0].toUpperCase()+n.slice(1)+' · '+({aboard:'out',dead:'dead',missing:'missing'})[f['yard-'+n]])
  add('platform','Redding','At the condemned yard, you '+head[f['yard-result']]+'. '+yard.join('. ')+'. Mine row: '+casualty(x,'mine'),
    f['emil-named']?'They buried Emil Rice under his own name.':'The dead substitute went into the ground under a ledger number.',
    t.clinic_water_lost?'Ada’s family water claim went back into the forfeiture box.':'',
    f['scales-dace']?'Baron Dace kept control of the assay scale key.':'At the baron’s gate, clerks had to weigh every miner coming off shift honestly.')
  add(f['den-free']?'den':b.maize?'klamath':'yard','Off the main road',
    b.maize?'Pairs of rubber boots dried upside down along the foothill fence.':'No more grain loads ever came down from the foothills.',
    f['bailiff-free']?'BAILIFF-7 left a stamped receipt pinned to a fence post.':'',
    x.was('den')?f['den-free']?'The holding cages stood open in the Den.':'Captives were still being smuggled out under flour sacks.':'',
    x.was('bh-gate')?t.broken_hills_siege_broken?'The Broken Hills holdouts made it out. '+(t.broken_hills_split?'Splitting the tanker cost them a winter camp.':'The full water tanker rolled east.'):'The water supply remained under guard.':'',
    x.was('yard')?'Back at Dry Wells, a water pump still fitted a wrench the exact size of yours.':'')
  add('second','The biggest little city',
    f.flatbed==='press'?'East Side’s presses ran straight through the night.':'The printing press worked short hours.',
    f.bout?'The Jungle Gym kept the unpaid bill for your bout.':'The ring chalk at the Jungle Gym outlasted most of the fighters.',
    f.bids!=null?'The Reno auction sold '+f.bids+' seats: '+lots(f)+(f.monopoly?' They bought your veto along with them.':f.bids===2?' The third house funded the opposition.':''):
      t.fullBroker?'Mr. Bishop collected his full commission.':'There was still a council seat for rent above the bank.')
  add('mortgage','Escrow',!t.maren_alive?'Maren Holt’s life-support pump finally stopped.':t.maren_holt_outcome==='escrow'?'Sierra Escrow kept a woman barely alive just to secure a debt nobody could pay.':
    t.maren_holt_outcome==='litter'||f['free-pod']?'They carried Maren Holt out on a stretcher.':'Her life-support pump stayed in the cellar, '+(t.maren_care?'running on a clean line.':'running on the old fouled line.'),
    f['co-key']===bankKey?signature(f['co-key'])+' took the controlling stake.':
      f['v-sign']===bankKey?signature(f['v-sign'])+' co-signed the council roll.':'',
    e.manual===bankKey?signature(e.manual)+' pulled the emergency release handle.':'',
    f['route-nine']?'A little brass mail-collection box turned up outside camp.':'',
    x.was('sentry')?k['black-box']?'One pre-war field order survived the Sierra Army Depot.':'The Depot’s lower files stayed sealed.':'',
    x.was('gas-stop')?f['nav-filed']?'Eleven names went onto the roll for the Navarro fuel inquiry.':f['coast-tape']?'The transfer reel proved where the fuel went, though never who signed for it.':'The sea went on reclaiming the rotting hangars.':'')
  const list=Array.from(new Set([...(Array.isArray(t.marchOrder)?t.marchOrder:[]).filter(id=>Object.hasOwn(fallout,id)),...Object.keys(fallout).filter(id=>s.companion?.id===id||v.away?.[id]||v.dismissed?.[id])]))
  const snapshots=list.map(name=>fallout[name]+' '+parting(x,name))
  add('snow-road','Those who came along',snapshots.join(' ')||'There was plenty of room in the truck bed—you had ridden all this way alone.')
  const inserts=list.filter(id=>f['promise-to-'+id]&&!lostHand(x,id)&&!f['paid-'+id]).slice(0,4)
  for(const id of inserts)add('yard',fallout[id],f['promise-to-'+id],parting(x,id))
  add(fire?'stones':'washback','Highway 95','In 2281, traffic rolled south toward Hoover Dam. In 2296, a child in '+(fire?'the open desert':'a northern washhouse')+' matched two white chalk marks on a pipe to the diagram inside an old ledger—its capital seal long worn away.','War. War never changes.')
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
