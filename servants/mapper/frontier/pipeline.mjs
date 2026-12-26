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
  b.on('valve','pilot-valve',3,1.73,{...narrow,...look('Bleed valve','Hot enough to sting. The yellow paint has blistered away.')})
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
    idle:'You swing the cart downhill. The wheel turns. A loop feeds through your hasp. The rest of the chain snaps tight.',
    trade:'The escort keeps the woman in front. You go through with a key and without her.',
    timber:'The handle breaks. The axle doesn’t. One long, lovely clink as the last cuff drops off.',
    blind:'The blowoff hides the wheel. Boiling water runs down the rear links. You reach for your collar and find you’re already loose.',
    keys:'You find the slot by touch. Three spare keys, all alike. You try each in turn until the last chain falls.',
    pin:'Trix hooks the pin out of the wheel and puts it behind her ear.',
    mist:'The first cough is hot. On the second there’s only mist. You duck under the cart together.'
  }
  root.quests['work-detail']={title:'Work-gang breakout',summary:'The chain passes through the eye of the axle. The escort is watching a scorpion.',
    goals:[{text:'Slip the chain or come to terms with the escort.',done:yes('chain-free')},
      {text:'Follow the white line to the scales.',done:{claimed:'pipe-receipt'}}],endings:ending}
  const free=(code,extra={},friends=false)=>({quest:{id:'work-detail',ending:code,state:'done'},xp:friends?60:30,minutes:8,
    set:{'chain-free':true,'chain-workers':friends,'chain-method':code},...extra})
  const out=node('The yellow arrow at the east end of the road points to a set of scales. The cart driver is already there.',leave('Follow the arrow.'))
  const paid=[{when:yes('chain-free'),node:'clear'}]
  const cart=talk(root,'work-cart','You can turn the wheel just enough to make the cuff bite. The road slopes away to your right. There’s a scorpion track in the grit, circling the warm side of the wheel.',[
    opt('Try the escort’s keys. Work the whole line.',free('keys',{minutes:18},true),'keys',{dead:'pen-officer'}),
    opt('Chock the axle with the shovel. Pull everyone through.',free('timber',{bag:{shovel:-1}},true),'timber',{bag:{shovel:1}}),
    opt('Let Trix take the pin.',free('pin',{},true),'pin',{companion:true,...yes('hand-pin')}),
    opt('Wait for the second cough, like Sneed showed me.',free('mist',{},true),'mist',yes('hand-hiss')),
    opt('Drag it past the live blowoff. My end first.',free('blind',{harm:5}),'blind'),
    opt('Put my shoulder to the cart and push.',free('idle'),'idle'),
    leave('Have a look around.')],{clear:out,...Object.fromEntries(Object.entries(ending).map(([k,line])=>[k,node(line,opt('Look up the road.',null,'clear'))]))},paid)
  const custody=talk(root,'escort','I get my ration by the head. Fingertips count if I can get a clean print. You know the woman who cut our brake line?',[
    opt('Front of the chain. One key, and I’ll point her out.',free('trade',{standing:{families:-8}}),'trade',{not:{dead:'pen-grit'}}),leave('No.')],
    {clear:out,trade:node(ending.trade,leave('Back to the road.'))},paid)
  const fore=talk(root,'grit','It’s my second trip. That wheel comes off and we lose a foot each. See the shovel past the red drums? Wedge it behind the axle.',[leave('I see it.')],
    {clear:out,held:node('Grit works a fingernail into the cut under her cuff. “Go on, then. You bought the key.”',leave())},
    [{when:yes('chain-method','trade'),node:'held'},...paid])
  talk(root,'rear-cuff','“Best keep your sleeve over that valve. There’s still enough in the line to take the hide off you.”',[leave()],
    {hurt:node('“Get that cloth wet. Please. It’s stuck.” The skin comes away with the cloth.',
      opt('Spend a dressing and help the men at the back.',{once:'cool-rear',minutes:14,bag:{shot:-1},set:{'rear-tended':true}},'wrap',{bag:{shot:1}}),leave()),
      wrap:node('“You could’ve waited for the second cough.” He lets you finish the knot.',leave()),
      free:node('“For a minute there I forgot what my ankles looked like.”',leave()),
      bound:node('“You’ve got a head start. Use it.”',leave())},
    [{when:yes('rear-tended'),node:'wrap'},{when:yes('chain-method','blind'),node:'hurt'},
      {when:yes('chain-workers'),node:'free'},{when:yes('chain-free'),node:'bound'}])
  b.put('wheel','cart',896,589,{...low,...light(.79,226),...use('Work cart','A chain vanishes into the axle. The cotter pin has been filed thin.',cart,'Inspect'),landmark:'The dragging wheel'})
  b.put('chain','hook',910,629,flat)
  b.put('steam','shutoff',1092,386,narrow)
  b.put('spot','oil',640,458,mass)
  b.put('lube','twins',702,436,mass)
  b.put('tool','boxes',645,357,{...low,label:'Road gang tools',examine:'One long handle. They’ve bound it in wire to save the wood.',
    container:true,contents:{bag:{shovel:1}}})
  b.put('bundles','three-cartons',1548,652,low)
  b.put('shadow','blanket',1630,697,flat)
  b.put('post','right-board',1690,330,{...narrow,...look('Weigh station','Straight ahead. The ticking in your collar keeps time with the signal.')})
  b.put('watch','staff-car',523,722,{...mass,slope:-.25})
  b.m.spawn=b.xy(740,683)
  b.cast('pen-grit','Grit','Sewer crew','Vest',b.xy(1042,647),{dialogue:fore,ai:'flee'})
  b.cast('pen-buck','Barrel','Rear pair','Peasant',b.xy(734,583),{appearance:'D',ai:'flee',dialogue:'rear-cuff'})
  b.cast('pen-sedge','Sedge','Rear pair','PrimitiveMale',b.xy(665,613),{ai:'flee',dialogue:'rear-cuff'})
  b.cast('pen-officer','Lash','Corrections escort','Leather',b.xy(1242,551),{...hand(34),appearance:'A',dialogue:custody})
  b.cast('pen-sting','Grate crawler','Looking for warmth','Radscorpion',b.xy(1206,378),{hp:14,faction:'vermin',ai:'patrol',patrol:[b.xy(941,459),b.xy(1206,378)],dir:3,examine:'A heat-seeking scavenger. A claw tests the steam pipe.'})
  return b
}
function hearing(root){
  const done=(ending,copy=true,cost={})=>({once:'hearing',xp:40,quest:{id:'early-grave',state:'done',ending},
    ...copy&&{issue:'carbon'},set:{'fitch-left':ending,'fitch-cup':!['tip','bolt'].includes(ending),
      'fitch-spill':['tip','bolt'].includes(ending),...copy&&{'fitch-copy':true}},...cost})
  const clue='A freight rider saw the scales ring. The Title Guild already has your claim. What’s under the cup is a witness statement. It says he saw you die tomorrow.'
  root.quests['early-grave']={title:'Unverified',summary:'The wire has declared you dead. Find out what the man at the table is doing or take the service path behind him.',
    goals:[{text:'Get the name on the certificate, or slip away.',done:{any:[yes('fitch-copy'),yes('fitch-bypass'),{dead:'fitch'}]}},
      {text:'Optional · Check the blue tower on the south road sign.',done:yes('wells-sign')}],
    endings:{talk:'Fitch kept the cup. You kept his signature. The original wire stands.',
      tip:'You tipped the table. The confirmation is missing a thumb now.',
      bolt:'You took the sheet while they fussed with the rifles.',
      lift:'A signed carbon, a dry cup and two men still watching the gallery.',
      run:'You put the pipe gallery between you and the rifles. No witness, no confirmation.',
      dead:'Fitch is dead. The wire still calls you dead too. Check the plate or his table.'}}
  const end=node('“Fine. I’ll catch up with you tomorrow.” He turns the cup over. It’s empty.',leave('Leave him to it.'))
  const second=node('“You were dead when I got here. Wouldn’t want to waste the trip.”',leave())
  const names=node('Half the page is under his cup. You can still make out HALVORSEN at the bottom. “That’s your supervisor’s signature, isn’t it?”',
    opt('Take the carbon. Leave the coffee alone.',done('talk'),'out'),leave('Step away.'))
  const question=node('“This bit says I saw you die. That bit on the wire says somebody’s told me you’re dead. Now I see why you wanted the difference.”',
    opt('Turn it over. I want the name.',null,'names',yes('road-signature','council')),
    opt('You keep the cup. I’ll keep the signed carbon.',done('talk'),'out'),leave('Step away.'))
  const reach=node('“I’ve got two men with rifles.” His chin points left. Both of them are looking at the cup.',
    opt('Pull the paper. Run for the pipes.',done('bolt',true,{harm:4}),'bolt'),
    opt('Sit tight. I’ve got a question about the date.',null,'wrong'),leave())
  talk(root,'fitch','“Lot Nine? Good. Saves me the ride.” The man at the folding table holds a page down with his coffee cup. He checks the date. “I do hate to be early. Would you hold still?”',[
    opt('Come back then. You point at tomorrow.',done('tip'),'tip',{not:{stats:{intelligence:4}}}),
    opt('My turn to sign? Give me the pen.',done('talk'),'out',{skills:{speech:43}}),
    opt('I’m dead twice. Explain the first time.',null,'wrong',{stats:{intelligence:6}}),
    opt('Show me who signed it.',null,'wrong'),
    opt('Reach under the cup.',null,'reach'),
    {label:'Draw on him before they lift the rifles.',fight:true,apply:{alarm:'indenture-agents'}},
    leave('Back away toward the pipe gallery.')
  ],{wrong:question,names,reach,tip:node('He looks down. You tip the table into the rifle stocks and catch the blue sheet. It makes a lovely noise.',leave('Get clear.')),
    out:end,bolt:node('The cup hits the gravel. A splinter tears your palm. You have the page, and they have the handle.',leave('Go.')),
    later:second},[{when:{quests:{'early-grave':'done'}},node:'later'}])
  talk(root,'early-copy',clue,[
    opt('Slide the carbon out under the cup. Let him go on reading.',done('lift'),'lift',
      {sneaking:true,quests:{'early-grave':'open'},not:{claimed:'certificate'}}),
    opt('Press the date into the collar plate.',{once:'certificate',set:{'fitch-copy':true},issue:'carbon',xp:14},'take',
      {not:{any:[{claimed:'certificate'},yes('fitch-left','lift')]}}),
    leave('Leave the original.')],{lift:node('The blue ink comes off on your thumb. Neither rifle moves. The wire went out this morning. He signs as a witness to your death tomorrow.',leave('Pocket it.')),take:node('Cause of death, exposure. Barnaby Fitch, examiner. The perforations fit the plate perfectly.',
      leave('Fold it away.'))})
  talk(root,'gallery','A service lane runs parallel to the big pipe. Grease on the collars, fresh boot prints on the grating. The gallery opens onto the freight road.',[
    opt('Keep low. Put the main between me and the rifles.',done('run',false,{set:{'fitch-bypass':true,'fitch-left':'run'}}),'clear',{quests:{'early-grave':'open'}}),
    leave('Stay on this side.')],{clear:node('The plate rattles once for every step you take. Five sockets. Three little arrows point to the north and west.',leave('Step onto the road.'))})
  talk(root,'cold-road','DRY WELLS. A caravan driver has drawn a blue water tower on the sign. In small letters underneath, “Chloride included.”',[
    opt('Mark Dry Wells on the road chart.',{once:'blue-turn',set:{'wells-sign':true},note:'Dry Wells is on the freight spur. F2 opens your chart.'},'ink',no('wells-sign')),
    leave('Leave the sign.')],{ink:node('A half day to the fork, then three hours beside the old track. Best bring your own cup.',leave('Open the chart with F2.'))})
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
    ...look('Scale printer','A strip of estate brass. It carries the imprint of your roller. The wire has already gone out.')})
  b.put('desk','lunch-u',1077,572,{...low,scale:1.05,landmark:'Certificate',
    ...use('Folding table','Under a tin cup, a witness statement. The last line is dated tomorrow.', 'early-copy','Examine')})
  b.put('gallery','callbox',1176,371,{...narrow,...light(.67,224),landmark:'Pipe gallery',
    ...use('Gallery call box','No patrol on the grate. A narrow way past both guns.','gallery','Slip down')})
  b.put('sign','way-board',1270,827,{...narrow,...light(.76,253),landmark:'South road',
    ...use('A blue tower','There’s a new mark on the southern branch.','cold-road','Read')})
  b.put('east-road','right-board',1736,337,{...narrow,landmark:'F2 · Freight road',
    ...look('Freight road','Pipe to Gecko. Flats to Modoc. A painted tower marks the southern spur.'),action:{verb:'Travel · ',regional:true}})
  b.put('bag','cart',1599,739,mass)
  b.put('wire','twins',1636,697,mass)
  b.put('abandoned','tyre',1842,723,flat)
  b.put('cook','reel',478,866,low)
  b.put('light-post','signal',1077,481,{...narrow,...light(.96,305)})
  b.m.spawn=b.xy(597,707)
  b.cast('fitch','Barnaby Fitch','Title examiner','Jacket',b.xy(1141,527),{
    hp:29,dir:3,faction:'indenture-agents',appearance:'D',dialogue:'fitch',xp:45,
    bag:{soda:1},caps:6,onDeath:{set:{'fitch-dead':true}},examine:'A man at a folding table with two riflemen. He has a sugar stain on his sleeve.'})
  const sentry={hp:33,ai:'guard',faction:'indenture-agents',...weapon('huntingRifle',2,21,49),reach:6,xp:40}
  b.cast('scale-east','Del','Pipe guard','Leather',b.xy(1323,521),{...sentry,appearance:'A',dir:4})
  b.cast('scale-west','Moss','Pipe guard','Leather',b.xy(1250,656),{...sentry,appearance:'C',dir:3})
  const [a,z]=link(root,{map:'chain',id:'east',label:'Climb up to the common scales',cell:pen.xy(1751,414),bearing:1},
    {map:'scales',id:'west',label:'Corrections spur',cell:b.xy(315,804),bearing:4},6)
  a.when=yes('chain-free')
  a.denied='The axle chain goes taut. There has to be a way to free yourself from the cart.'
  z.when=yes('chain-active',false)
  z.denied='The chain gang has moved on. The road west runs through the Courtyard.'
}
