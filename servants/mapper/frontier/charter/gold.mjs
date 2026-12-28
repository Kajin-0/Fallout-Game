import {choose as act,once,close,back,say,exit,dinner,gift,DAY,earn,text} from './counter.mjs'
import {winter} from '../winter.mjs'

// II, the line. The ladle can be handed back at any of three rounds.
// Keep the choices at the stove if the hostess has left or been killed.
function soup(x,key,source,id){
  const {s,d,f,t,k,low,v}=x
  const pot=id==='r-pot',absent=f['beatrice-dead']||f['beatrice-held']||f['beatrice-fled']
  const hostess=!absent&&!pot
  const meal=dinner(s)
  if(pot&&d.ladle&&!k['yard-key'])return say('A wire ring is caught on the underside of the table. The blood runs along it and drips off a key.',
    act('Unhook the order key.',{'fetch-key':true}),exit())
  if(f['line-gone'])return close('The pot is cold. There are four little dents in the rim, all in a row.')
  if(key==='loan')return close('A family takes the last unopened sack. The person at the door is still holding out a hand for the keys.')
  if(key==='returned')return close('Three hands on the key before you can let go of it.')
  if(key==='terms')return close('She holds out both wrists. “Don’t make them stand here and watch.” An orderly takes her down to the aid car.')
  if(key==='aid')return close('Wet sacking on the floor. A line of people passing bowls of cold water, all the way to the wagon.')
  if(f['line-attack']&&!f['corridor'])return say('Someone has kicked the stove on its side. A loop of wet canvas is caught under the ring.',
    act('Haul the scalded clear. Give them room.',{corridor:true},'aid',{harm:3}),exit())
  if(key==='name')return say('“Beatrice Lindqvist.” She steers your hand to a little notch inside the pot. “Up to there and no further.”',
    back('Take the ladle.','ladle'),exit())
  if(key==='fee')return say('“I signed the claim. He wanted the fee. I thought you’d be easier to find with your name on every pole.”',
    back(d.fitch?'He tried.':'He tried to kill me.','paid'))
  if(key==='paid')return say('“I paid him enough to.” She turns the handle. The little streak of blood is on her side.',
    back('Take the ladle.','ladle'),exit('Let go.'))
  if(key==='door')return say('Four men eating in the cool. Each has a slice of yellow bread to wipe out his bowl.',
    back('Count their portions.','ladle'),exit())
  const surrender=hostess&&f['line-attack']&&f.corridor&&!f['line-murder']&&
    act('The aid car can take you in alive. Put it down.',{'beatrice-held':true},'terms')
  if(!f['help-line']&&hostess&&key==='start')return say(text(
    '“Yes, you too. I assume the dead still get hungry.” Two hundred bowls on the table. Another hundred people around the corner.',
    d.fitch&&!d['gun-east']?'A man in rifle boots keeps asking when the examiner’s wages are coming.':''),
    k.carbon||f['fitch-copy']?act('Fitch works for you.',{'met-line':true},'fee'):act('Who’s asking?',{'met-line':true},'name'),
    t.chiefServant&&act('They told me to use the back door.',{'met-line':true,'kitchen-key':true},'door'),
    act(low?'Me help.':'How far does the pot go?',{'met-line':true},'ladle'),surrender,exit())
  const giveBack=act(d.cooper?'Put the ladle down.':'Give the ladle back. Let Fen shut the hatch.',
    {'help-line':true,'line-served':true,ladle:f.ladle||'shut'},'served')
  if(!f.ladle)return say('Two hundred measures. Three hundred people. The guards have their own pot. Behind you, someone taps out the time on a tin cup.',
    act(low?'Little for all.':'Scratch a shorter measure. Everyone eats less.',{'help-line':true,ladle:'share'},'second'),
    act(low?'Full. Then stop.':'Full bowls. Shut the hatch at two hundred.',{'help-line':true,ladle:'full'},'second'),
    act('Put the guards’ stew in the thin pot.',{'help-line':true,ladle:'guards'},'second'),giveBack,exit('Leave the spoon where it is.'))
  if(!f['line-served']&&!f['fen-turn'])return say(d.cooper?'Two empty bowls. Nobody has come to claim them.':
    'A one-handed cooper puts two bowls on the sill. “The other fellow’s hot enough to cook on. Don’t think he’d make it here.”',
    !d.cooper&&act('Fill the second bowl.',{'fen-turn':'second'},'late'),
    act(d.cooper?'Stack the bowls.':'One bowl per hand.',{'fen-turn':'single'},'late'),giveBack,exit('Put the lid on for now.'))
  const ivy=!d.spoons&&['share','guards'].includes(f.ladle),paz=!d['off-shift']&&f.ladle==='share'
  if(!f['line-served'])return say(text(
    !d.spoons&&(ivy?'Ivy dips a teaspoon in her bowl. “Rent you one for the walk home?”':'Ivy winds her net around her finger. There’s a ladder up the water tank behind her.'),
    !d['off-shift']&&(paz?'Paz gets his from the bottom. “Try the siding after I clock out.”':
      f.ladle==='guards'?'“First they take the kitchen. Now they want the lock off the water gate.”':'Paz tips up the pot. A fly falls out.')),
    !paz&&!d['off-shift']&&meal&&act('Give Paz your dinner.',{'line-served':true,'ivy-fed':ivy,'paz-fed':true},'served',{...gift(meal),issue:'water-key'}),
    act('Serve out the last of it.',{'line-served':true,'ivy-fed':ivy,'paz-fed':paz},'served'),giveBack,exit('Set the ladle down.'))
  return say(hostess?'She scrapes the pot with one fingernail. “Try the man with the bad foot. He’s been weighing one empty lunch pail all week.”':
    'Cups drying in the sun. A lunch ticket flutters under a tin on the survey bench.',
    !f['borrowed-key']&&act('Borrow the kitchen keys. Open a cupboard for the last family.',
      {'borrowed-key':true,'kitchen-keeper':true},'loan'),
    f['kitchen-keeper']&&act('Hang the keys back up for the night shift.',{'kitchen-keeper':false},'returned'),
    surrender,exit('Look for the survey bench.'))
}

function people({f,d,t,low,k,s},key,source,id){
  if(id==='cooper')return close(f['fen-turn']==='second'?'“When he can bend his knuckles he’ll be at the latch on the condemned wagon.”':
    '“I can still make you a barrel. Takes a little longer if you insist it holds water.”')
  if(id==='spoons')return close(f['ivy-fed']?'“The little ones can go under a car standing up. I have to duck a bit.”':
    '“You want a clean spoon? Same price. I just let you go first.”')
  if(id==='off-shift'){
    const food=dinner(s)
    if(k['water-key']||f['paz-fed'])return close('“Shift change. The gate on the far side of the water tank. Don’t tell me how I know.”')
    return say('“I drew the watch after dinner. You ever hear a belly echo inside a tank?”',
      f['line-served']&&food&&act(low?'Have mine.':'Feed him from your pack.',{'paz-fed':true},null,{...gift(food),issue:'water-key'}),exit())
  }
}

function tables(x,key,source,id){
  const {low,f,s,k,v,here,d,r}=x
  const vern=id==='vern'
  const start=!f['work-redding']
  if(key==='mark')return close('The lunch tin is heavy. The grease comes away clean. The test pan at Cassidy Caravans is by the forklift.','Take it to the scale.')
  if(key==='papers')return close('Vern puts the figure out where both crews can see it. “They can argue with the number. Easier if I’m here to argue back.”')
  if(key==='winter'){
    const b=winter(r,s.story,s.clockMin)
    return close(text('Nine rows of ten squares. For three thousand people one full day is two usable tonnes. The stores buy sixty. The bought men get ninety if they leave a thousand people out.',
      'The first two tonnes count once. '+b.projected+' days on the books, '+b.short+' empty. '+b.sowing+' hectares can go in next year.',
      '“Ask the man turning the crank what he thinks about putting the man who fixes it out in the snow.”'))
  }
  const work=act(low?'Count tins. Three and a half days.':'Trace the missing meal. Three and a half days, then half a day in the yard.',
    null,'mark',earn('gold',DAY*3.5,{'work-redding':true,tin:true}))
  const intro=vern?'Vern spreads his survey on a crate. “Tell me how they fed three shifts on two trips down that hole.”':
    'A lunch tin over a red circle. Lift times in pencil, 6 and 10. The caterer has a third ticket for 8.'
  return say(text(start?intro:f.weighed?'Flecks of gold lead to the board house at No. 3. The lift has a plate the same width as the cylinder.':
    'There’s a weight in the lunch tin. Cassidy has the test scale at the fork, east of the benches.',
    vern&&f.published&&'“That limp? Gout. Got expensive tastes and it’s the only part of me that can afford them.”'),
    start&&work,vern&&back('Show me the winter on that map.','winter'),
    vern&&!f.published&&(k.weight||f['bess-free']&&!d.halpern)&&
      act('Put the true reading on the wall. Let the camp copy it.',{published:true},'papers',{issue:'vote'}),
    vern&&f.published&&!here&&!s.companion&&{label:'Bring your rifle. I’ll watch your bad side.',follow:true},exit())
}

function scale({f,d,t,e,k,low},key,source,id){
  const clerk=id==='cassidy',bad=e.trafficker||t.soldHands||t.dornResolved==='soldJora'
  if(key==='shims')return close(text('You raise the weigh pan with an iron bar. Three gilt wafers drop through the crack. The lettering says O’MALLEY, NO. 3.',
    !bad&&!d.cassidy?'The office stamps your freight book. A seat on the southern runs, half the time.':'Nobody will sign off on a passenger.'))
  if(!f.tin)return close(clerk?'“See that fellow measuring his lunch? I’d like to know what he finds in it.”':
    'Cassidy Caravans. An open weigh pan. The man at the survey bench has a tin too heavy for its size.')
  if(f.weighed)return close(clerk?bad?'“People aren’t freight. Get off my scale.”':'“You can pay me when you’ve seen the inside of his safe.”':
    'Near side up, far side down. The gilded wafers have been filed by hand.')
  if(clerk&&bad)return close('“Use the public pan. Don’t touch the trucks.”')
  return say('The tin holds an assay weight. It reads short a pound. The driver tries it with the other foot on the step. This time it’s two pounds.',
    once('shims',low?'Tip it up.':'Lever the pan up where both shifts can see.',{weighed:true},'shims',{issue:'weight',xp:45}),
    exit('Don’t disturb it yet.'))
}

function findBook({f,skill,low,here,d,k,t},key){
  if(key==='read')return close('An order for a truckload of lunches. The account is bullion. Something’s cutting through the skin of a truck out on the east road.','Look for the bullion truck now.')
  if(!f.weighed)return close('A shallow drawer under the dial bears a little sun in yellow paint. No handle. They’ve got one at the depot scales.')
  if(f.leak)return close('One of the gold rings on the cover isn’t gold. A coat of paint comes off under a fingernail.')
  const leak=(label,extra={})=>once('leak',label,{leak:true},'read',{issue:'ledger',xp:60,...extra})
  return say('The handle goes all the way under the pan. Somebody weighing the night shift would lift it. Outside, a cage drops down No. 3.',
    skill('lockpick',48)&&leak('Feel for the short pin. [Lockpick]'),
    f['assay-steps']&&leak('Follow both surveys. Use the coal hatch.'),
    here==='vern'&&!t.noDuty?.vern&&leak('Give Vern the weight. Watch his hands.'),
    !d['r-bee']&&leak('Buy the clerk a seat on the night coach. $24.',{caps:-24}),
    leak(low?'Me heavy. Sit.':'Sit on the pan. Reach underneath as it rises.'),exit())
}
function rookies({e,s,f,skill,stat,t,d},key){
  if(!f.leak)return close('An empty pullout. A fresh patch of tar, still tacky on top.')
  if(f.truck)return close(f.truck==='rescued'?'A loop of gauze hangs from the axle. Somebody left a fresh dressing in case you came back.':
    'Three bodies. The same gilt paint as the tins, in a long gouge under the truck.')
  const resolve=(label,truck,more)=>act(label,{truck},truck,{once:'r-truck',...more})
  if(key==='empty'||s.clockMin>e.cutUntil)return say('The axle’s cold. Three uniforms underneath the bed. An assay hook has gouged a mark in the paint.',
    resolve('Fit the hook mark to the shims.','lost',{xp:15}),exit())
  return say('Two knights are cutting the truck open. Every time the axle slips the men underneath stop yelling.',
    (skill('repair',44)||stat('strength',6)||d['bullion-west']&&d['bullion-east'])&&
      resolve('Get the jack up before they let the frame go.','rescued',{xp:78,standing:{republic:5}}),
    t.torrenceContact&&resolve('Call the signal over the cutter. Get a truce.','rescued',{xp:78}),
    resolve('Crawl under. Put your back to it. Take the weight. Lose 9 HP.','rescued',{harm:9,xp:55}),
    resolve('Take the spilled gold. Leave them under it.','gold',{caps:93,standing:{republic:-5}}),exit('Leave it running.'))
}
function shift({v,d,f,low,s},key,source,id){
  const buyer=id==='shift-buyer'
  if(key==='flood')return close('The pump kicks. A toolbox goes under and the miners climb out over the buyer’s desk.')
  if(f['ore-lease'])return close(f['ore-lease']==='freed'?'The cage goes up empty. Without the rattle of the chain you can hear somebody calling roll.':
    'A man at the gate tears a strip off a coat. A paid shift, to judge by the hole in it.')
  const cut=f['sump-shut']
  if(id==='r-jack')return say(cut?'A dry sump. No spare tools will get out this way.':'An iron pin between the wheel and the catch. The buyer is keeping his foot on it.',
    !cut&&act('Pin the pump shut. Lose the tools for the barricade.',{'sump-shut':true}),exit())
  const chain=low?'Take chains off.':'Wind the chain off the drum. Let both shifts go.'
  return say(buyer?'“Twenty caps’ worth of ore every day. Two off the note. I can pay you out of the difference.”':
    '“I gave them my husband’s name to take it off the books. They put it on a chain instead.” Bess leans into the drill steel. “Don’t step over that.”',
    once('r-shift-free',chain,{'ore-lease':'freed','bess-free':!d.halpern},'free',{xp:79,standing:{redding:6}}),
    buyer&&(cut||d.halpern)?once('r-sale','Sell the contracts to Bishop’s buyers.',{'ore-lease':'sold'},'sold',
      {caps:164,issue:'writ',standing:{redding:-9}}):buyer&&act('Sign the sale in front of Bess. Risk the flood.',
        {'ore-lease':'freed','bess-free':true,'jack-flood':true},'flood',{harm:7}),
    exit('Leave by the sump.'))
}
function returnPlate({k,low,f,d},key){
  if(!f.leak)return close('The needle moves with a load on the cage. Someone’s put a lead weight behind the scale. Match it to a lunch tin at the depot.')
  if(key==='finish')return close('The bell answers. A return for Redding. Four bells together mean a condemned yard test at the red signal beyond the platform.')
  if(f['ore-tap'])return close('Three lamps and a bell. The cage is empty again.')
  if(key==='press')return say('Empty cage, a stripe of lights in the camp. Put the men back in and the lights go out. There’s a greasy thumbprint beside the return slot.',
    once('r-imprint',low?'Press thumb here.':'Seat the cylinder. Stamp the camp return.',{'ore-tap':true},'finish',
      {xp:85,issue:'map-three'}),exit())
  return say('The meter reads PEOPLE. The solder on the last digit has the same gold paint.',
    back('Raise the empty cage.','press'),exit())
}
export const gold={
  ladle:soup,cooper:people,spoons:people,'off-shift':people,'r-pot':soup,
  vern:tables,'r-tins':tables,cassidy:scale,'r-weigh':scale,'r-safe':findBook,
  'r-truck':rookies,'r-jack':shift,halpern:shift,'shift-buyer':shift,'r-tap':returnPlate
}
