// Review index for the shipping conversations. Data, not a parallel
// progression engine. A parent is a required fact, never an instruction
// to auto-travel. Side paths can be entered before the circumstance that
// makes a listed decision available. Save keys are qualified by owner.
export const owners={
  t:'state.story',r:'road',e:'road.events',f:'field.visit.flags',k:'field.visit.tokens',
  d:'field.visit.deaths',j:'field.visit.journal',m:'field.visit.seen'
}
const path=(id,section,tests,site,contact,from,needs,effects,other)=>{
  const [book,anchor]=section.split('.')
  return {id,source:{book,anchor},tests:tests.split(' '),where:site.split(' '),contact,
    parents:from?from.split(' '):[],needs,effects:effects.split(' '),other}
}
export const spine=[
  path('hammer','01.The floor you get back','bond','scales','gallery','','Three Intake days or call the sale. Only one estate ruling.',
    't.act1Outcome r.filed','Twelve dispositions include indenture. Break the spindle before reaching the pipe.'),
  path('pipe','01.A mile of clean pipe','bond','scales','fitch','hammer','Act II Day 1 follows release, not arrival at the radio tower.',
    'e.fitch k.cylinder','Fitch may be dead. Take the field cylinder. The premature certificate never withdraws the claim.'),
  path('pressure','02.Gecko','gecko','white sector','g-emergency','pipe','Pay four days at the watch, not for a bath.',
    'f.g-letter f.g-reactor k.map-one','Vent kills the lease crew. Scram costs heat. Traced Science back-feed destroys the tap but leaves the survey shape.'),
  path('crew','02.Gecko','gecko','sector','g-line','pressure','Only surviving workers may bargain.',
    'f.g-leased t.gecko_leased_saved','Payment, release or sale. A livestock registration survives removal of the transmitter.'),
  path('barn','02.Give two orders','modoc','barn','m-slate','pipe','Four days. Two orders, then the raid.',
    'f.m-dawn f.m-barn k.map-two','Emergency order or loss. The impression survives requisition.'),
  path('vote','02.The vote','households','supper scales-m','m-cups','barn','Keep or recover the bins. Do not substitute a promise for a meal or a vote.',
    't.modoc_seed_corn t.lupe_witness_ready','A speaking vote does not require Lupe. She has her own terms for the hearing.'),
  path('shift','02.Follow a missing meal','yard','platform siding jack','r-tap','pipe','3½ days. The missing ore run can be found without an audience.',
    'f.ore-tap k.map-three','Use the rim with the shift dead or sold. Evidence of the missing lift is separate.'),
  path('line','02.Meeting one','yard','platform','ladle','pipe','Meet at the relief line before the yard test. The officer is feeding people.',
    'f.met-line f.fen-turn f.ivy-fed f.paz-fed','An assault empties the window. Each meal helps a different person in the test.'),
  path('kiln','02.The Rehearsal','yard','condemned','yard-board','pressure barn shift','All three impressions in any order. A day to reach the siding. The last twelve hours are due even on a miss.',
    'f.yard-result f.yard-fen f.yard-ivy f.yard-paz e.yardClosed','Cut the starter, get out or miss it. A later rescue never reverses a death.'),
  path('wash','02.Meeting two','yard','siding','rail-wash','kiln','Only on time. The freight shift ends when the player leaves.',
    'f.second-meeting','Lindqvist can be dead or absent. Freight and the first night remain available.'),
  path('arrival','03.First night','escrow','reno','reno-stalled','kiln','Delivery letter or its dead drop. Four days for the Reno job.',
    'f.flatbed f.work-reno','Street is open earlier. A closed wagon cannot release anybody a second time.'),
  path('dinner','03.Meeting three','escrow','upstairs','rent-room','arrival','Invitation over the bank. The conversation knows which prior meetings actually happened.',
    'f.offer','No dead hostess, no proxy capitulation. Use the bank floor, service passage or dumbwaiter.'),
  path('case','03.Sierra Escrow','escrow','drum','drum-spindle','kiln','The buyer’s case number is stamped on the drum. The bank can be worked without dinner.',
    'k.case f.case-die','The list, tracing, personal case number and hit orders are distinct.'),
  path('address','03.Sierra Escrow','escrow','escrow bonds','escrow-box','case','Open the shutter. Never chart the shed merely for arriving in Reno.',
    'f.clear-bank r.known','An escaped bank clerk cannot take away the case stamp.'),
  path('freight','03.Above the snow line','ledger','snow-road','snow-road-snow','address','Four days. Start the winch or use the freight access.',
    'f.work-vault r.work','Neither military post is mandatory.'),
  path('tenant','03.Maren Holt','ledger','mortgage','mortgage-glass','freight','Encounter at the pump only. Keeping a person alive is distinct from preserving the lien.',
    't.maren_alive t.maren_holt_outcome','Removal on a litter and loss of the pod never restore a broken lien.'),
  path('register','03.Level 3','ledger','overseer','overseer-map','freight','Read the overlays one at a time. Only the later punch establishes intent.',
    'f.v-read f.purging f.air','Turn by hand without a tracing. Air runs on foot.'),
  path('drum','03.The purge','ledger','roll','roll-reader','register','Two compatible stops at most. Show the cost before the pull.',
    'f.cam-a f.cam-b','Page, demolition, link, hold, signature or jam. Ejection can cost the loose exhibits.'),
  path('return','03.The purge','ledger','waybill','waybill-hook','register','The brass return punch follows the applicant, even on ejection.',
    'k.counterfoil f.return-die t.v26_counterfoil','Loss of the exemption page closes one argument but never strands the player.')
]

export const spurs=[
  path('north','02.Three detours','trappers','auger fume','auger-watch','pipe','Three days on the cave run. Get the corn clear before a blast.',
    'f.k-safe t.klamath_grain_recovered','Rubber soles, Handy or family shaft. Early explosion consumes the bin.'),
  path('bread','02.Three detours','crew','pulley wharf cages','pulley-crane','pipe','Three days on the pens. Kellerman and his wire are separate.',
    'f.den-free t.den_wire_cut','Loose hook, lights, Jet or the order. You can profit from a sale, never the same release.'),
  path('water','02.Three detours','return_pipe','hills cisterns','cisterns-rail','pipe','Three days on the hoist, not at the gate. Rescue before allocation.',
    'f.bh-delivered t.broken_hills_siege_broken','Fight, methane with disarmament or the exposure counter.'),
  path('sling','05.Latch','return_pipe','cisterns','cisterns-fare','water','Only after the shaft received its share AND somebody took the other sling.',
    'f.bh-relieved f.bh-met','All east, a dead relief man, a sale or jury-rigged survey alone cannot recruit a scout.'),
  path('shark','03.Temptations','shark','keys','keys-hinge','pipe','The ramp may already have freed some prisoners.',
    'f.lot-done f.caleb-free','Turn the key or sell. The Writ alone never grants the extra cut.'),
  path('ridge','01.What goes in the caravan','shark','pledges','souvenir','pipe','McAllister only after sparing the corporal at Relay 04. Verify survival on return.',
    'f.hale-south f.corp-help','No living signature, no back code. The bank number remains available.'),
  path('army','03.Outlying jobs','clearance_box','sentry reprint','reprint-film','pipe','Three days in the Depot. The black box supports a specific order only.',
    'f.work-depot k.black-box','Storm, drain, contractor, discharge. Never necessary for the snow line.'),
  path('air','03.Outlying jobs','last_gas','gas-stop transfer-film','transfer-film-roll','pipe','Three days at the station. Only the handling of fuel is visible on the reel.',
    'f.work-navarro k.reel','Storm screen, drain or truce. No record here of the larger plan.'),
  path('brass','03.Level 2','ledger','letters','letters-sender','freight','The spur and the return box, never anonymous travel or an early portrait.',
    'f.brass-box f.route-nine','Walk away and the courier remains on duty.')
]

export const personal=[
  path('manifest','05.Trix','people','brand siding','siding-drum','bread','Deployed runner, torn strap at the cages or on the bunk, one day, rollers at Redding.',
    'f.strap-seen f.paid-bex','Sale ends the invitation before the family can hear a confession.'),
  path('beans','05.Della','modoc','acres','m-bend','barn','Dawn, allocation and Della on the ground. Check actual rifle and Oren’s escape.',
    'f.m-bend f.m-paper','Her decision follows the family, the threat loses her.'),
  path('deed','05.Mortimer','people','court','court-list','pipe','Loaded shotgun, living clerk on point. The list brings armed scavengers.',
    'f.mort-shot f.mort-save','The deed or a recording, never both. No identification by voice.'),
  path('north-line','05.Vernon','people','hoof','hoof-road','pipe','Publish at Redding. Catch the wire, treat the heel, rewalk the line.',
    'f.vern-wire f.correction','Suppression costs the surveyor. The dance can survive a sealed roll.'),
  path('porch','05.T-09','people','porch','porch-hook','brass','Return above ground with the address. Follow it through the brush.',
    'f.porch-run f.paid-buzzer','A letter carried by hand, readdressed or delivered. Delivery costs the route.'),
  path('shirts','05.Sal “Ledger”','people','wringer','wringer-basket','pipe','Writ, Sal under arms, then his collection. One day at the laundry.',
    'f.wash-bill f.paid-sal','Keep off the child. A second demand forfeits the hire.'),
  path('band','05.Corporal McAllister','people','checkroom','checkroom-bag','ridge','Writ, docket and hired corporal, emergency kit at the pawn counter.',
    'f.kit-open f.paid-mc','Custody gives one fuel witness. A sold silence lasts until an overcrowded truck.')
]

export const returns=[
  path('perimeter','04.Which city did you reach','hearing','stones','stones-board','return','Show the running price before entering. Use the actual remaining crews.',
    'e.bellAt f.operation','Late returns preserve each earlier loss. The physical cutoff always survives.'),
  path('oath','04.Proof of Life','hearing','heels','heels-at-chamber-relay','perimeter','Only A or D hearing. Both seals dead, surrender or withdrawal closes proof.',
    'f.oath f.matched k.birth-key t.witness_cost','Release a willing witness before swearing, use the alternate, recess, decline or fall back to the pump.'),
  path('rollcall','04.Two seats out of three','hearing','heels','heels-at-auction-lectern','perimeter','Third watch. Count two distinct living seats. Count no more than one pledge.',
    'f.floor-closed f.majority t.won_floor','A vote without proof can expose a crime. A vacancy never lowers the threshold.'),
  path('share','04.The last objection','hearing','stones salver','stones-tube','perimeter','Before the first bell or by prior arrangement. Check actual keys and a delivered load at the objection.',
    'f.trays f.reweighed f.bad-sack','A coerced issue, unearned arithmetic or absent opponent never concedes.'),
  path('seal','04.Four ways to spend the day','operations','governor knife millroom salver','knife-kill','perimeter','Four watches. Dispatch precedes any simultaneous intervention.',
    'f.bells f.quiet f.stop e.securedAt','Red dump even if alone, empty handed, no allies or equipment.'),
  path('open','04.Five settlements','hearing','heels','heels-at-auction-lectern','seal oath rollcall','Sworn floor win. Carry out the first volume yourself.',
    'f.exposed-books t.clara_exposed','Hand it to the woman and the public order is lost.'),
  path('shadow','04.Five settlements','operations','knife','pact','seal','Surrender commits. Otherwise leave the water keys or take the route to the night trucks.',
    'f.route','The proof already sworn stays public.'),
  path('bell','04.Five settlements','operations','millroom','millroom-speaker','seal','Valve sacrifice, crew seizure, scrap at the last pump.',
    'f.last-pump f.sacrifice f.scrapped','Let the crew decide on wounded guards. An intact Chief blocks this ending.'),
  path('annex','04.Five settlements','operations','knife stones','stones-gate','seal','Clean account and surviving NCR command. Walk the train through.',
    'f.clean-totals f.border f.train-called','Public prosecution is incompatible with sealed totals.'),
  path('chief','04.Five settlements','operations','governor','governor-wall','seal','Hold the key, secure control by leverage or take the intact console.',
    'f.settlement t.settlement','Full Broker may sell bids. A broken console cannot issue command.'),
  path('highway','04.Slides and the long road','hearing operations','stones','stones-place','seal','Exactly one last act. Twelve plates in sequence. Camp inserts follow the travelers.',
    'e.signedAt j.bell','Repeat viewing has no settlement effect.')
]

export const index=[...spine,...spurs,...personal,...returns]
export const provenance={
  'map-one':'pressure','map-two':'barn','map-three':'shift',case:'case',counterfoil:'return',
  'birth-key':'oath',civic:'oath',folio:'drum',command:'drum',reel:'air','black-box':'army',tracing:'case'
}
export const exclusions=[
  ['g-reactor','vent','scram','bypass'],['yard-result','missed','cut','endured'],
  ['operation','A','B','C','D'],['settlement','open','bell','shadow','annex','chief']
]
export const watches={
  A:['stones-gate','heels-at-chamber-relay','heels-at-auction-lectern','salver-meal'],
  B:['washback-alarm','stretcher-steel','sluice-relief','millroom-hook'],
  C:['downpipe-valve','ceramics-riser','accumulator-wheel','knife-last'],
  D:['paygate-reader','spans-lever','spans-slot','governor-wall']
}
