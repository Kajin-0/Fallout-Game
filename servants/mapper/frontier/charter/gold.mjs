import {choose as act,once,close,back,say,exit,dinner,gift,DAY,earn,text} from './counter.mjs'
import {winter} from '../winter.mjs'

// II, the line. The ladle can be handed back at any of three rounds.
// Keep the choices at the stove if the hostess has left or been killed.
function soup(x,key,source,id){
  const {s,d,f,t,k,low,v}=x
  const pot=id==='r-pot',absent=f['beatrice-dead']||f['beatrice-held']||f['beatrice-fled']
  const hostess=!absent&&!pot
  const meal=dinner(s)
  if(pot&&d.ladle&&!k['yard-key'])return say('A wire key ring dangles underneath the table, dripping blood straight off an order key.',
    act('Unhook the order key.',{'fetch-key':true}),exit())
  if(f['line-gone'])return close('The soup pot is stone cold, with four neat dents lined up along its rim.')
  if(key==='loan')return close('A family hauls away the last unopened sack of meal while the clerk at the door still holds out a palm for the kitchen keys.')
  if(key==='returned')return close('Three pairs of hands grab for the kitchen keys before you can even let go.')
  if(key==='terms')return close('Lindqvist holds out both wrists. “Don’t make these people stand here and watch.” An orderly escorts her down to the aid car.')
  if(key==='aid')return close('Wet burlap lines the floor while a line of people pass bowls of cold water all the way to the aid wagon.')
  if(f['line-attack']&&!f['corridor'])return say('Someone kicked the soup stove over on its side, trapping scalded bystanders under a tangle of wet canvas.',
    act('Haul the scalded clear and open a corridor. (Take 3 HP.)',{corridor:true},'aid',{harm:3}),exit())
  if(key==='name')return say('“Beatrice Lindqvist.” She guides your hand to a shallow notch inside the pot. “Pour up to that line and no further.”',
    back('Take the ladle.','ladle'),exit())
  if(key==='fee')return say('“I signed the claim, and Fitch wanted his fee. Figured you’d be easier to flush out with your name nailed to every pole.”',
    back(d.fitch?'“He tried—and died for it.”':'“He tried to kill me.”','paid'))
  if(key==='paid')return say('“I paid him enough to try.” She turns the ladle handle—a thin smear of blood stains her side.',
    back('Take the ladle.','ladle'),exit('Let go.'))
  if(key==='door')return say('Four guards sit eating in the cool, each wiping his bowl clean with a slab of yellow cornbread.',
    back('Count their portions.','ladle'),exit())
  const surrender=hostess&&f['line-attack']&&f.corridor&&!f['line-murder']&&
    act('“The aid car can bring you in alive. Put it down.”',{'beatrice-held':true},'terms')
  if(!f['help-line']&&hostess&&key==='start')return say(text(
    '“Yeah, get in line—I figure even the dead still get hungry.” Two hundred bowls sit on the trestle table, with another hundred people lined up around the corner.',
    d.fitch&&!d['gun-east']?'A gunman in rifle boots keeps demanding to know when the examiner’s wages are paying out.':''),
    k.carbon||f['fitch-copy']?act('“Fitch works for you.”',{'met-line':true},'fee'):act('“Who’s asking?”',{'met-line':true},'name'),
    t.chiefServant&&act('“They told me to use the back door.”',{'met-line':true,'kitchen-key':true},'door'),
    act(low?'Me help.':'“How far does this pot stretch?”',{'met-line':true},'ladle'),surrender,exit())
  const giveBack=act(d.cooper?'Put the ladle down.':'Give the ladle back and let Fen shut the hatch.',
    {'help-line':true,'line-served':true,ladle:f.ladle||'shut'},'served')
  if(!f.ladle)return say('Two hundred servings for three hundred hungry people—and the guards have their own pot. Behind you, someone taps out the rhythm on a tin cup.',
    act(low?'Give little to all.':'Scratch a shorter measure so everyone eats something.',{'help-line':true,ladle:'share'},'second'),
    act(low?'Fill bowls. Then stop.':'Serve full bowls and shut the hatch at two hundred.',{'help-line':true,ladle:'full'},'second'),
    act('Dump the guards’ stew into the thin public pot.',{'help-line':true,ladle:'guards'},'second'),giveBack,exit('Leave the spoon where it is.'))
  if(!f['line-served']&&!f['fen-turn'])return say(d.cooper?'Two empty bowls sit unclaimed on the sill.':
    'A one-handed barrel maker sets two bowls on the sill. “My partner’s hot enough to fry an egg on—he’d never make it down here.”',
    !d.cooper&&act('Fill the second bowl for him.',{'fen-turn':'second'},'late'),
    act(d.cooper?'Stack the empty bowls.':'“One bowl per person.”',{'fen-turn':'single'},'late'),giveBack,exit('Put the lid on for now.'))
  const ivy=!d.spoons&&['share','guards'].includes(f.ladle),paz=!d['off-shift']&&f.ladle==='share'
  if(!f['line-served'])return say(text(
    !d.spoons&&(ivy?'Ivy dips a teaspoon into her bowl. “Rent you a clean one for the walk home?”':'Ivy winds her net around her fingers—there’s a ladder climbing the water tank right behind her.'),
    !d['off-shift']&&(paz?'Paz gets his bowl scraped from the bottom. “Meet me at the rail siding after I clock out.”':
      f.ladle==='guards'?'“First they gut the kitchen, now they want the lock off the water gate.”':'Paz tips the empty pot upside down and a lone fly tumbles out.')),
    !paz&&!d['off-shift']&&meal&&act('Give Paz your own dinner.',{'line-served':true,'ivy-fed':ivy,'paz-fed':true},'served',{...gift(meal),issue:'water-key'}),
    act('Serve out the last of the pot.',{'line-served':true,'ivy-fed':ivy,'paz-fed':paz},'served'),giveBack,exit('Set the ladle down.'))
  return say(hostess?'Lindqvist scrapes the pot with a fingernail. “Talk to the surveyor with the bad foot—he’s been weighing one empty lunch pail all week.”':
    'Cups dry in the sun while a meal ticket flutters beneath a tin on the survey bench.',
    !f['borrowed-key']&&act('Borrow the kitchen keys to open a cupboard for the last family.',
      {'borrowed-key':true,'kitchen-keeper':true},'loan'),
    f['kitchen-keeper']&&act('Hang the keys back up for the night shift.',{'kitchen-keeper':false},'returned'),
    surrender,exit('Look for the survey bench.'))
}

function people({f,d,t,low,k,s},key,source,id){
  if(id==='cooper')return close(f['fen-turn']==='second'?'“Soon as he can bend his knuckles, he’ll be waiting by the latch on the condemned rail car.”':
    '“I can still build you a solid barrel—takes a little longer if you expect it to hold water.”')
  if(id==='spoons')return close(f['ivy-fed']?'“The kids can walk under a rail car standing straight up—me, I gotta duck a little.”':
    '“Want a clean spoon? Same price—I just let you dip first.”')
  if(id==='off-shift'){
    const food=dinner(s)
    if(k['water-key']||f['paz-fed'])return close('“Catch me at shift change, by the gate behind the water tank. Don’t ask how I know.”')
    return say('“I pulled guard duty right after dinner. Ever hear an empty belly echo inside a steel tank?”',
      f['line-served']&&food&&act(low?'Take my food.':'Feed him from your pack.',{'paz-fed':true},null,{...gift(food),issue:'water-key'}),exit())
  }
}

function tables(x,key,source,id){
  const {low,f,s,k,v,here,d,r}=x
  const vern=id==='vern'
  const start=!f['work-redding']
  if(key==='mark')return close('The lunch tin feels way too heavy, and the grease wipes away clean. Cassidy Caravans’ test scale sits over by the forklift.','Take it to the scale.')
  if(key==='papers')return close('Vern posts the true figures where both crews can read them. “They can argue with the numbers—harder to do while I’m standing here arguing back.”')
  if(key==='winter'){
    const b=winter(r,s.story,s.clockMin)
    return close(text('Nine rows of ten squares on the chart. Feeding three thousand people takes two usable tonnes a day—local stores buy sixty days, and the slavers stretch to ninety only by leaving a thousand people out.',
      'The first two tonnes only count once: '+b.projected+' days covered on the books, '+b.short+' days short, and '+b.sowing+' hectares ready to plant next spring.',
      '“Go ask the man turning the crank what he thinks about tossing the mechanic who fixes it out in the snow.”'))
  }
  const work=act(low?'Count tins. Three and a half days.':'Trace the missing meal shift. (3.5 days, plus half a day in the yard.)',
    null,'mark',earn('gold',DAY*3.5,{'work-redding':true,tin:true}))
  const intro=vern?'Vern spreads his survey map across a crate. “Tell me how they fed three mine shifts on just two trips down that shaft.”':
    'A heavy lunch tin sits inside a red chalk ring. Lift times in pencil read 6:00 and 10:00, yet the caterer holds a third ticket for 8:00.'
  return say(text(start?intro:f.weighed?'Flecks of gold lead straight to the assay office at Mine No. 3—the lift carries a brass plate the exact width of your cylinder.':
    'There’s a hidden weight inside that lunch tin. Cassidy Caravans keeps a test scale at the fork east of the benches.',
    vern&&f.published&&'“This limp? Gout. I’ve got expensive tastes, and my foot’s the only part of me that can afford ’em.”'),
    start&&work,vern&&back('Show me how winter looks on that chart.','winter'),
    vern&&!f.published&&(k.weight||f['bess-free']&&!d.halpern)&&
      act('Post the true reading on the wall so the camp can copy it.',{published:true},'papers',{issue:'vote'}),
    vern&&f.published&&!here&&!s.companion&&{label:'Bring your rifle—I’ll watch your bad side.',follow:true},exit())
}

function scale({f,d,t,e,k,low},key,source,id){
  const clerk=id==='cassidy',bad=e.trafficker||t.soldHands||t.dornResolved==='soldJora'
  if(key==='shims')return close(text('You pry the weigh pan up with an iron bar, and three gold-plated wafers tumble through the crack—stamped O’MALLEY, NO. 3.',
    !bad&&!d.cassidy?'The office stamps your freight book—good for a seat on southern runs in half the travel time.':'Nobody here will sign off on a passenger pass for you.'))
  if(!f.tin)return close(clerk?'“See that surveyor weighing his lunch pail? I’d like to know what he finds inside.”':
    'Cassidy Caravans’ open test scale. The surveyor at the benches has a lunch tin way too heavy for its size.')
  if(f.weighed)return close(clerk?bad?'“People aren’t freight—get off my scale.”':'“You can pay me once you’ve seen what’s locked inside his safe.”':
    'The near side sits high and the far side low—those gilded shims were filed down by hand.')
  if(clerk&&bad)return close('“Use the public scale and keep your hands off my trucks.”')
  return say('Inside the lunch tin sits an assay weight, yet Cassidy’s scale reads a full pound short. The driver shifts his boot onto the step—and suddenly it reads two pounds short.',
    once('shims',low?'Tip pan up.':'Lever the pan up where both mine shifts can see.',{weighed:true},'shims',{issue:'weight',xp:45}),
    exit('Don’t disturb it yet.'))
}

function findBook({f,skill,low,here,d,k,t},key){
  if(key==='read')return close('It’s a shipping order for a truckload of “lunches”—billed to a gold bullion account. Right now, somebody’s torching into a truck out on the east highway.','Look for the bullion truck now.')
  if(!f.weighed)return close('A shallow hidden drawer sits under the scale dial, painted with a yellow sun and no handle—they’ve got a matching crank over at the depot scales.')
  if(f.leak)return close('One of the gold rings stamped on the cover isn’t gold at all—a coat of gilt paint scrapes off under your fingernail.')
  const leak=(label,extra={})=>once('leak',label,{leak:true},'read',{issue:'ledger',xp:60,...extra})
  return say('The latch handle runs clear under the weigh pan so anyone weighing the night shift lifts it. Outside, an ore cage drops down No. 3.',
    skill('lockpick',48)&&leak('Feel underneath for the short pin. [Lockpick]'),
    f['assay-steps']&&leak('Follow both surveys through the coal hatch.'),
    here==='vern'&&!t.noDuty?.vern&&leak('Give Vern the assay weight and watch how he trips it.'),
    !d['r-bee']&&leak('Buy the clerk a seat on the night coach. ($24)',{caps:-24}),
    leak(low?'Me heavy. Sit on pan.':'Sit on the weigh pan and reach underneath as it rises.'),exit())
}
function rookies({e,s,f,skill,stat,t,d},key){
  if(!f.leak)return close('Just an empty highway pullout with a fresh patch of tacky tar.')
  if(f.truck)return close(f.truck==='rescued'?'A strip of bandage gauze hangs from the axle—someone left a clean dressing in case you came back.':
    'Three dead NCR rookies lie under the bed, beside a long gouge smeared with the same gilt paint as the lunch tins.')
  const resolve=(label,truck,more)=>act(label,{truck},truck,{once:'r-truck',...more})
  if(key==='empty'||s.clockMin>e.cutUntil)return say('The axle’s gone cold over three NCR uniforms pinned beneath the truck bed. A hooked assay bar gouged deep into the paint.',
    resolve('Match the hook gouge to the gold-plated shims.','lost',{xp:15}),exit())
  return say('Two Brotherhood knights are torching the bullion truck open—and every time the axle slips, the trapped NCR rookies underneath stop yelling.',
    (skill('repair',44)||stat('strength',6)||d['bullion-west']&&d['bullion-east'])&&
      resolve('Pump the jack up before they drop the frame.','rescued',{xp:78,standing:{republic:5}}),
    t.torrenceContact&&resolve('Flash Torrence’s signal over the cutting torch for a truce.','rescued',{xp:78}),
    resolve('Crawl under and brace the frame on your back. (Take 9 HP.)','rescued',{harm:9,xp:55}),
    resolve('Grab the spilled gold and leave them pinned. (+$93)','gold',{caps:93,standing:{republic:-5}}),exit('Leave it running.'))
}
function shift({v,d,f,low,s},key,source,id){
  const buyer=id==='shift-buyer'
  if(key==='flood')return close('The sump pump kicks hard, washing a toolbox under while the chained miners scramble out right over the buyer’s desk.')
  if(f['ore-lease'])return close(f['ore-lease']==='freed'?'The ore cage climbs up empty—without the rattle of chains, you can actually hear someone calling roll.':
    'A guard at the gate rips a notch off a miner’s coat—proof of a paid shift.')
  const cut=f['sump-shut']
  if(id==='r-jack')return say(cut?'The sump sits bone dry—no spare tools will get out this way.':'An iron locking pin jams the wheel against the catch, and the buyer has his boot planted over it.',
    !cut&&act('Pin the sump pump shut. (Costs you the spare tools for the barricade.)',{'sump-shut':true}),exit())
  const chain=low?'Take chains off.':'Wind the chain off the drum and free both shifts.'
  return say(buyer?'“Twenty caps’ worth of ore every shift, and only two bucks off their debt. Plenty of room to pay you out of the difference.”':
    '“I gave ’em my husband’s name to clear it off the books—and they slapped it onto a labor chain instead.” Bess leans her weight into a drill bar. “Don’t step across that.”',
    once('r-shift-free',chain,{'ore-lease':'freed','bess-free':!d.halpern},'free',{xp:79,standing:{redding:6}}),
    buyer&&(cut||d.halpern)?once('r-sale','Sell the miners’ contracts to Bishop’s buyers. (+$164)',{'ore-lease':'sold'},'sold',
      {caps:164,issue:'writ',standing:{redding:-9}}):buyer&&act('Sign the sale in front of Bess and risk the flood. (Take 7 HP.)',
        {'ore-lease':'freed','bess-free':true,'jack-flood':true},'flood',{harm:7}),
    exit('Leave by the sump.'))
}
function returnPlate({k,low,f,d},key){
  if(!f.leak)return close('The needle swings with a load on the cage—someone hid a lead weight behind the scale. Match it to the rigged lunch tin at the depot.')
  if(key==='finish')return close('The station bell answers—Redding’s return is logged. Four bells together mean a condemned yard test out at the red signal beyond the platform.')
  if(f['ore-tap'])return close('Three signal lamps glow beside the bell, and the cage hangs empty again.')
  if(key==='press')return say('With the cage empty, a row of lamps lights up in camp; put the men back in and the lights go out. A greasy thumbprint marks the brass return slot.',
    once('r-imprint',low?'Press thumb here.':'Seat the cylinder and stamp the camp return.',{'ore-tap':true},'finish',
      {xp:85,issue:'map-three'}),exit())
  return say('The meter dial reads PEOPLE, and the solder on the last digit carries the same gold paint.',
    back('Raise the empty cage.','press'),exit())
}
export const gold={
  ladle:soup,cooper:people,spoons:people,'off-shift':people,'r-pot':soup,
  vern:tables,'r-tins':tables,cassidy:scale,'r-weigh':scale,'r-safe':findBook,
  'r-truck':rookies,'r-jack':shift,halpern:shift,'shift-buyer':shift,'r-tap':returnPlate
}
