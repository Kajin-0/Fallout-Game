// The service road is the last common address recorded by Vault City.
// Both road signs and the bypass have to be reached on foot.
import {plot,register,light,low,narrow,flat,look,use,weapon,link,mix,yes,no,node,opt,leave,talk,flag} from './author.mjs'
import {gallery,hearingDesk} from './verdict.mjs'
import {appendChanges} from './amendments.mjs'
import {rulings} from './bond.mjs'
const mass={sight:true,channels:{shot:true,cover:.94,sound:.5,damage:true,light:.76}}
const hand=(health=24)=>({hp:health,faction:'escort',ai:'guard',...weapon('pistol',1,22)})
function road(b,seed){
  const rng=mix(seed)
  b.paint((u,v)=>{
    const n=rng()
    if(v===3)return 'gravel-lip'
    if(v>=4&&v<=6)return v===5&&n<.7?'median':n<.08?'chipped':'road'
    if(v===7)return 'edge'
    if(v===1&&u>-3&&u<11)return n<.23?'wheel-dent':'cement'
    return n<.74?'loam':n<.95?'grit':'rut'
  })
  for(let j=0;j<11;j++)b.on('trunk-'+j,'feed-pipe',j-1,1.55,{...low,scale:.95,foot:[57,14],slope:-.25})
  b.on('valve','pilot-valve',3,1.73,{...narrow,...look('Bleed valve','Scalding hot to the touch. The yellow warning paint has blistered right off the pipe.')})
  b.on('pylon','standpipe-west',-1.58,1.53,narrow)
  b.on('gauge','standpipe',9.46,1.56,narrow)
  b.on('feed','pipes',-.76,.13,mass)
  b.on('drain','iron-grate',4.6,1.8,flat)
  b.on('west-rock','crow-rock',-5,9.6,mass)
  b.on('thistle','thorn',-4.5,9.07,flat)
  b.on('ruin','cone-rock',5.4,10,{...mass,scale:1.23})
  b.on('spoil','stones',5,10.05,flat)
  b.on('light','signal',-2.8,3.2,{...narrow,...light(.78,252)})
  b.on('poles','signal',7.8,3.2,{...narrow,...light(.77,247)})
}
function work(root,reg){
  const b=register(root,plot(reg,'chain','Corrections · The dragging wheel',2048,1120),'city')
  road(b,882)
  if(reg.has('tied-track'))gallery(b)
  root.tokens.chain='Axle chain'
  const ending={
    idle:'You shove the heavy cart downhill. The wheel turns, feeding enough slack through your chain hasp to slip free — while the rest of the chain snaps painfully taut behind you.',
    trade:'The escort keeps Grit chained at the front of the line. You walk clear with a key in your hand, leaving her behind.',
    timber:'The wooden shovel handle snaps, wedging the axle dead still. One clean clink, and the last shackle drops off every ankle.',
    blind:'Scalding steam from the live blowoff hides the cart from the guard. Boiling water splashes the rear links, burning the crew — you reach for your collar and find your lock has popped open.',
    keys:'You work the lock by touch using the dead escort’s ring. Three spare keys, all alike — you try each one until every chain hits the gravel.',
    pin:'Trix deftly hooks the worn cotter pin right out of the axle and tucks it behind her ear. The chain drops free.',
    mist:'The steam pipe’s first cough is scalding hot, just like Sneed warned. On the second cough it’s only cool mist — you and the whole gang slip the chain and duck under the cart together.'
  }
  root.quests['work-detail']={title:'Work-gang breakout',summary:'Your ankle chain is threaded through the work cart’s axle. The corrections escort is distracted watching a radscorpion.',
    goals:[{text:'Break free of the axle chain, or strike a deal with the escort.',done:yes('chain-free')},
      {text:'Follow the white road line east to the common scales.',done:{claimed:'pipe-receipt'}}],endings:ending}
  const free=(code,extra={},friends=false)=>({quest:{id:'work-detail',ending:code,state:'done'},xp:friends?60:30,minutes:8,
    set:{'chain-free':true,'chain-workers':friends,'chain-method':code},...extra})
  const out=node('The yellow road arrow at the east end points up to the Vault City common scales. The cart driver is already waiting there.',leave('Follow the arrow.'))
  const paid=[{when:yes('chain-free'),node:'clear'}]
  const cart=talk(root,'work-cart','Your chain runs straight through the cart’s axle hub. You can roll the wheel just enough to feel the cuff bite, and the road slopes downhill to your right. Fresh radscorpion tracks circle the warm steam pipe nearby.',[
    opt('Use the dead escort’s keys to unlock the whole work gang.',free('keys',{minutes:18},true),'keys',{dead:'pen-officer'}),
    opt('Chock the axle with the shovel and pull everyone’s chain loose. [Lose Shovel]',free('timber',{bag:{shovel:-1}},true),'timber',{bag:{shovel:1}}),
    opt('Let Trix pull the loose cotter pin out of the axle.',free('pin',{},true),'pin',{companion:true,...yes('hand-pin')}),
    opt('Wait for the steam pipe’s second, cooler cough — just like Sneed showed me.',free('mist',{},true),'mist',yes('hand-hiss')),
    opt('Drag the cart past the live blowoff to pop my lock. [-5 HP, burns rear crew]',free('blind',{harm:5}),'blind'),
    opt('Put my shoulder to the cart and shove it downhill to snap my own chain loose.',free('idle'),'idle'),
    leave('Look around first.')],{clear:out,...Object.fromEntries(Object.entries(ending).map(([k,line])=>[k,node(line,opt('Look up the road.',null,'clear'))]))},paid)
  const custody=talk(root,'escort','Corrections pays my ration by the head — and fingertips count if I bring back a clean print. Tell me which woman on this chain cut our brake line, and we can talk.',[
    opt('Point out Grit at the front of the chain in exchange for my own key.',free('trade',{standing:{families:-8}}),'trade',{not:{dead:'pen-grit'}}),leave('I don’t know anything.')],
    {clear:out,trade:node(ending.trade,leave('Back to the road.'))},paid)
  const fore=talk(root,'grit','This is my second time on Lash’s chain. If that wheel rolls free while we’re locked on, we lose a foot each. See that shovel past the red drums? Wedge it behind the axle.',[leave('I see it.')],
    {clear:out,held:node('Grit picks at the raw cut under her iron cuff. “Go on, then. You bought your key with my hide.”',leave())},
    [{when:yes('chain-method','trade'),node:'held'},...paid])
  talk(root,'rear-cuff','“Keep your sleeve over that steam valve — there’s still enough scalding pressure in the pipe to strip the hide right off you.”',[leave()],
    {hurt:node('“Get that rag wet, please — it’s welded to my skin!” The cloth tears away red and raw from the scalding blowoff.',
      opt('Use a Stimpak to tend the burned workers at the back. [Lose Stimpak]',{once:'cool-rear',minutes:14,bag:{shot:-1},set:{'rear-tended':true}},'wrap',{bag:{shot:1}}),leave()),
      wrap:node('“You could’ve waited for the second, cooler steam burst,” he groans, letting you tie off the bandage.',leave()),
      free:node('“For a second there I forgot what my own ankles looked like without iron on them.”',leave()),
      bound:node('“You’ve got a head start on the guards. Don’t waste it.”',leave())},
    [{when:yes('rear-tended'),node:'wrap'},{when:yes('chain-method','blind'),node:'hurt'},
      {when:yes('chain-workers'),node:'free'},{when:yes('chain-free'),node:'bound'}])
  b.put('wheel','cart',896,589,{...low,...light(.79,226),...use('Work cart','The gang’s heavy chain feeds right through the axle hub. Someone has filed the cotter pin paper-thin.',cart,'Inspect'),landmark:'The dragging wheel'})
  b.put('chain','hook',910,629,flat)
  b.put('steam','shutoff',1092,386,narrow)
  b.put('spot','oil',640,458,mass)
  b.put('lube','twins',702,436,mass)
  b.put('tool','boxes',645,357,{...low,label:'Road gang tools',examine:'A long-handled shovel, its cracked wooden shaft wrapped tight in wire.',
    container:true,contents:{bag:{shovel:1}}})
  b.put('bundles','three-cartons',1548,652,low)
  b.put('shadow','blanket',1630,697,flat)
  b.put('post','right-board',1690,330,{...narrow,...look('Weigh station','Vault City’s common scales lie straight ahead. The ticking in your tracking collar keeps time with the beacon.')})
  b.put('watch','staff-car',523,722,{...mass,slope:-.25})
  b.m.spawn=b.xy(740,683)
  b.cast('pen-grit','Grit','Sewer crew','Vest',b.xy(1042,647),{dialogue:fore,ai:'flee'})
  b.cast('pen-buck','Barrel','Rear pair','Peasant',b.xy(734,583),{appearance:'D',ai:'flee',dialogue:'rear-cuff'})
  b.cast('pen-sedge','Sedge','Rear pair','PrimitiveMale',b.xy(665,613),{ai:'flee',dialogue:'rear-cuff'})
  b.cast('pen-officer','Lash','Corrections escort','Leather',b.xy(1242,551),{...hand(34),appearance:'A',dialogue:custody})
  b.cast('pen-sting','Grate crawler','Looking for warmth','Radscorpion',b.xy(1206,378),{hp:14,faction:'vermin',ai:'patrol',patrol:[b.xy(941,459),b.xy(1206,378)],dir:3,examine:'A heat-seeking radscorpion testing the warm steam pipe with one claw.'})
  return b
}
function hearing(root){
  const done=(ending,copy=true,cost={})=>({once:'hearing',xp:40,quest:{id:'early-grave',state:'done',ending},
    ...copy&&{issue:'carbon'},set:{'fitch-left':ending,'fitch-cup':!['tip','bolt'].includes(ending),
      'fitch-spill':['tip','bolt'].includes(ending),...copy&&{'fitch-copy':true}},...cost})
  const clue='A caravan rider heard the weigh-scales bell ring — the Title Guild has already logged your claim. Weighted under Fitch’s coffee cup is a signed witness statement claiming he watched you die tomorrow.'
  root.quests['early-grave']={title:'Unverified',summary:'Vault City’s telegraph wire has already reported you dead. Confront the Title Guild examiner at the folding table, or slip past his riflemen through the pipe gallery.',
    goals:[{text:'Get the examiner’s death certificate, or slip past his riflemen.',done:{any:[yes('fitch-copy'),yes('fitch-bypass'),{dead:'fitch'}]}},
      {text:'Optional · Check the blue water-tower sign on the south road.',done:yes('wells-sign')}],
    endings:{talk:'Fitch kept his coffee cup and you walked away with his signed carbon copy — though the original death wire still stands.',
      tip:'You flipped the folding table into his guards and grabbed the death certificate — though the confirmation sheet is missing a thumbprint now.',
      bolt:'You snatched the signed certificate and sprinted for the pipes while his guards fumbled with their rifles.',
      lift:'You lifted the signed carbon right out from under his cup while his two riflemen kept staring at the pipe gallery.',
      run:'You slipped through the pipe gallery past the riflemen. Without a live sighting, Fitch can’t file his confirmation.',
      dead:'Examiner Fitch is dead, though Vault City’s wire still lists you as deceased. Check the scale printer or his folding table for the paperwork.'}}
  const end=node('“Fine. I’ll catch up with you tomorrow, then.” Fitch tips his tin cup upside down. It’s bone-dry.',leave('Leave him to it.'))
  const second=node('“You were already dead on paper when I got here. Wouldn’t want to waste the trip.”',leave())
  const names=node('Half the death sheet sits under his cup, but you can clearly make out HALVORSEN signed at the bottom. “That’s your supervisor’s signature on the order, isn’t it?”',
    opt('Take the signed carbon copy. Leave his coffee alone.',done('talk'),'out'),leave('Step away.'))
  const question=node('“This form says I saw you die. That telegraph wire says somebody back in Vault City already reported you dead. Now I see why you care about the date.”',
    opt('Turn the page over. I want to see who signed it.',null,'names',yes('road-signature','council')),
    opt('You keep your cup. I’ll take the signed carbon copy.',done('talk'),'out'),leave('Step away.'))
  const reach=node('“I’ve got two riflemen backing me up.” Fitch jerks his chin left, though both guards are staring straight at his cup.',
    opt('Snatch the paper and run for the pipes. [-4 HP]',done('bolt',true,{harm:4}),'bolt'),
    opt('Hold on — I have a question about the date on that form.',null,'wrong'),leave())
  talk(root,'fitch','“Lot Nine? Perfect — saves me a long ride.” The Title Guild examiner holds a document down on his folding table with a tin cup and checks the date. “I do hate arriving early. Would you hold still?”',[
    opt('Come back then! You point at tomorrow’s date on the page. [Low INT]',done('tip'),'tip',{not:{stats:{intelligence:4}}}),
    opt('My turn to sign my own death warrant? Give me the pen. [Speech 43]',done('talk'),'out',{skills:{speech:43}}),
    opt('Says here I’m dead twice. Explain the first time. [INT 6]',null,'wrong',{stats:{intelligence:6}}),
    opt('Show me who signed that death certificate.',null,'wrong'),
    opt('Reach under the coffee cup and grab the paper.',null,'reach'),
    {label:'Draw on him before his riflemen lift their guns. [Fight]',fight:true,apply:{alarm:'indenture-agents'}},
    leave('Back away toward the pipe gallery.')
  ],{wrong:question,names,reach,tip:node('Fitch looks down at the date. You flip the folding table straight into his guards’ rifles and catch the blue carbon sheet mid-air.',leave('Get clear.')),
    out:end,bolt:node('The tin cup shatters on the gravel and a stray splinter slices your palm, but you tear free with the signed certificate.',leave('Go.')),
    later:second},[{when:{quests:{'early-grave':'done'}},node:'later'}])
  talk(root,'early-copy',clue,[
    opt('Slide the carbon out from under his cup while he’s distracted. [Sneak]',done('lift'),'lift',
      {sneaking:true,quests:{'early-grave':'open'},not:{claimed:'certificate'}}),
    opt('Press the date into my brass collar plate to copy the seal.',{once:'certificate',set:{'fitch-copy':true},issue:'carbon',xp:14},'take',
      {not:{any:[{claimed:'certificate'},yes('fitch-left','lift')]}}),
    leave('Leave the original.')],{lift:node('Blue carbon ink rubs off on your thumb, and neither rifleman twitches. The original death wire went out this morning — and Fitch has signed as a witness to your death tomorrow.',leave('Pocket it.')),take:node('Cause of death: exposure. Signed Barnaby Fitch, Title Examiner. The stamped perforations fit your brass collar plate to the millimeter.',
      leave('Fold it away.'))})
  talk(root,'gallery','A narrow service trench runs alongside the main water pipe — grease on the flanges, fresh boot prints on the steel grating. It leads straight out to the freight road, clear of Fitch’s rifles.',[
    opt('Keep low and put the water main between me and the rifles.',done('run',false,{set:{'fitch-bypass':true,'fitch-left':'run'}}),'clear',{quests:{'early-grave':'open'}}),
    leave('Stay on this side.')],{clear:node('The five-socket brass cylinder in your pocket rattles with every step. Three tiny arrows on its rim point north and west — toward Gecko, Modoc, and Redding.',leave('Step onto the road.'))})
  talk(root,'cold-road','DRY WELLS. A caravan driver has chalked a blue water tower onto the signpost, with “Chloride included” scrawled underneath.',[
    opt('Mark Dry Wells on your road chart.',{once:'blue-turn',set:{'wells-sign':true},note:'Dry Wells added to the southern freight spur. Press F2 to open your road chart.'},'ink',no('wells-sign')),
    leave('Leave the sign.')],{ink:node('Half a day to the fork, then three hours along the old track. Best bring your own water cup.',leave('Open the chart with F2.'))})
}
export function pipeline(root,reg){
  root.routes.sites.city.map='scales'
  Object.assign(root.tokens,{cylinder:'Five-socket estate cylinder',carbon:'Death certificate · carbon'})
  for(const [k,[,paper]] of Object.entries(rulings))root.tokens['pass-'+k.toLowerCase()]=paper
  const pen=work(root,reg)
  hearing(root)
  appendChanges(root)
  const b=register(root,plot(reg,'scales','Gecko pipeline · The common scales',2120,1248),'city')
  road(b,199)
  if(reg.has('tied-track')){gallery(b);hearingDesk(b)}
  b.wall('south',-1,8.25,'u',['safety-u',2,'safety-u'])
  b.wall('north',2,3,'u',['safety-u',1,'safety-u'])
  b.put('shield','pipes',826,458,{...mass,scale:1.18})
  b.put('counterweight','turbine-can',1491,339,mass)
  b.put('shelter','three-cartons',697,721,low)
  b.put('lip','steel-twin',1351,719,{...mass,scale:1.2})
  b.put('brass','relay-press',543,590,{...narrow,...light(.83,222),landmark:'Last count',
    ...look('Scale printer','A brass weigh-scale stamp showing your collar roller’s imprint. The telegraph wire declaring you dead has already gone out.')})
  b.put('desk','lunch-u',1077,572,{...low,scale:1.05,landmark:'Certificate',
    ...use('Folding table','Weighted under Fitch’s tin cup sits a witness statement — and the last line is dated tomorrow.', 'early-copy','Examine')})
  b.put('gallery','callbox',1176,371,{...narrow,...light(.67,224),landmark:'Pipe gallery',
    ...use('Gallery call box','No guards on the service grate below. A narrow maintenance trench slips right past both riflemen.','gallery','Slip down')})
  b.put('sign','way-board',1270,827,{...narrow,...light(.76,253),landmark:'South road',
    ...use('A blue tower','Someone has painted a fresh blue water tower onto the southern road sign.','cold-road','Read')})
  b.put('east-road','right-board',1736,337,{...narrow,landmark:'F2 · Freight road',
    ...look('Freight road','Follow the pipe north to Gecko, cross the flats to Modoc, or take the blue-tower spur south to Dry Wells.'),action:{verb:'Travel · ',regional:true}})
  b.put('bag','cart',1599,739,mass)
  b.put('wire','twins',1636,697,mass)
  b.put('abandoned','tyre',1842,723,flat)
  b.put('cook','reel',478,866,low)
  b.put('light-post','signal',1077,481,{...narrow,...light(.96,305)})
  b.m.spawn=b.xy(597,707)
  b.cast('fitch','Barnaby Fitch','Title examiner','Jacket',b.xy(1141,527),{
    hp:29,dir:3,faction:'indenture-agents',appearance:'D',dialogue:'fitch',xp:45,
    bag:{soda:1},caps:6,onDeath:{set:{'fitch-dead':true}},examine:'Title Guild examiner sitting at a folding table with two armed guards. A dried sugar stain marks his sleeve.'})
  const sentry={hp:33,ai:'guard',faction:'indenture-agents',...weapon('huntingRifle',2,21,49),reach:6,xp:40}
  b.cast('scale-east','Del','Pipe guard','Leather',b.xy(1323,521),{...sentry,appearance:'A',dir:4})
  b.cast('scale-west','Moss','Pipe guard','Leather',b.xy(1250,656),{...sentry,appearance:'C',dir:3})
  const [a,z]=link(root,{map:'chain',id:'east',label:'Climb up to the common scales',cell:pen.xy(1751,414),bearing:1},
    {map:'scales',id:'west',label:'Corrections spur',cell:b.xy(315,804),bearing:4},6)
  a.when=yes('chain-free')
  a.denied='Your axle chain snaps taut. You have to free yourself from the work cart first.'
  z.when=yes('chain-active',false)
  z.denied='The corrections work gang has already moved on. The road west leads back to the Vault City Courtyard.'
}
