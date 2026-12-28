import {talk} from '../author.mjs'
import {job,opt,yes,no,node,all,any,none,open,claim,end,flag,leave,stage} from '../lines.mjs'
import {special} from './response.mjs'

export function household(root){
  root.tokens['map-two']='Cylinder · empty fire zone'
  root.tokens.writ='Broker Writ'
  root.tokens['tap-two']='Survey carrier · Highway Patrol'
  root.tokens.purple='Della’s purple beans'
  root.quests.modoc={title:'The Boundary Line',
    summary:'Hired raiders are coming tonight to tow away Modoc’s seed-corn bins. The town has two work crews ready — post your orders on the black slate outside the dry barn.',
    goals:[
      {text:'Post crew orders on the slate outside the dry barn. Three jobs need covering: the school lantern, the creek planks, and the Highway Patrol stairs.',done:yes('m-dark'),when:no('m-dawn')},
      {text:'Share a meal with Hattie Crane before setting the night watch.',done:yes('m-eaten'),when:no('m-dawn')},
      {text:'Ring the night bell on the barn slate — hold the barn door, or fall back to the cattle scales.',done:yes('m-dawn')},
      {text:'Account for the stolen seed bins at the cattle scales.',done:no('m-barn','scales'),when:yes('m-dawn')},
      {text:'Decide what to tell Red Kellerman’s buyer about the runaways hiding past the ruined farm on the cattle road.',done:yes('m-closed')},
      {text:'Let the households vote at the long wedding table. A tie goes to the clerk at the scales.',done:yes('m-voted')},
      {text:'Search the Highway Patrol station for the company survey party.',done:yes('m-tap-read'),when:yes('m-dawn')},
      {text:'Name a replacement grain shipment at the freight dispatch desk.',done:yes('m-mark'),when:yes('m-corn','split')}
    ],endings:{
      keep:'All twelve farms can plant their full spring fringe — though Redding will have to shut down the miners’ kitchen first.',
      send:'Redding’s kitchen gets eighteen days of corn, forcing Modoc’s families to borrow seed from the ranchers come April.',
      split:'Half stays for spring planting and nine days of corn roll north — now someone has to cover the return truck.',
      forced:'Your rifle cast the only vote. Every bin rolled out without a single household’s consent.',
      taken:'Nothing left to ship or sell. The scale owner doubts their pocketfuls of seed will cover a single acre.'}}
  for(const [id,procedure,line] of [
    ['m-slate','orders','Assign the farm crews outside the dry barn, set the night watch, or step into the defense yourself.'],
    ['m-cups','kernels','Household kernel vote. Carry any tied cup west to the livestock scales.'],
    ['m-plank','bridge','Lift the loose wagon planks off the creek bridge.'],
    ['m-lantern','lights','Move the children and their lanterns out of the school lane.'],
    ['m-stairs','post','Stand watch over both sides of the Highway Patrol stairs.']
  ])special(root,id,procedure,line)
  const door=node('“Come on inside — don’t mind the corn husks.” She props the door open with her hip. “Della — that’s the name we gave her here. Did she still remember it?”',
    opt('She did. Where’s the rest of the family?',flag('m-house'),'house'),leave())
  talk(root,'m-ruth','“We’ll spare you a hot meal, stranger, but we don’t have enough grain to feed a second army.” She braces one boot firmly on the doorsill.',[
    opt('Has somebody already come asking for your seed corn?',flag('m-house'),'house'),opt('Who’s the wedding supper out there for?',null,'cake'),leave()],{
    safe:door,
    sold:node('A shotgun barrel pokes through the wooden shutter first. “A broker with a bag of silver came asking directions this morning — wore that exact same look.”',
      opt('Keep your door shut if you like — just tell me what you need for the watch.',flag('m-house'),'shut'),leave('Forget it — I’ll check the creek ford.')),
    cake:end('“Sam and Nettie, down by the creek. If they finish stringing that fence wire before dark, they can slice the wedding cake with it.”'),
    house:end('“Check the black slate by the dry barn. You’ve got two work crews — unless somebody waves a gun at us, then you only get one. And keep the kids’ lanterns out of the loading lane.”'),
    shut:end('“You heard the kitchen timer. Orders go on the black slate outside the barn — and you can sleep right where you stand.”'),
    dawn:end('“Take your seat by the cups at the supper table and watch yourself. Those brokers’ll buy next year’s harvest out from under us if you show up with clean boots.”')
  },[open(yes('m-dawn'),'dawn'),open(yes('road-sold'),'sold'),open(yes('road-della'),'safe')])

  const meal=all(yes('work-modoc'),no('m-dark'),no('m-dawn'),no('m-eaten'))
  talk(root,'m-hattie','“Two supper sittings tonight — eat when I do, or carry a plate down to the watch post. What do folks call you out on the road?” She pauses, sizing you up. “Hattie Crane. Pleased to meet you.”',[
    opt('Eat on the steps with you — even if it costs me time to scout the truck lane.',flag('m-eaten'),'supper',all(meal,no('m-scout'))),
    opt('Share my jerky on the watch post so we can still scout the truck lane.',{bag:{meatJerky:-1},set:{'m-eaten':true,'m-ration':true}},'post',all(meal,{bag:{meatJerky:1}})),
    opt('Why twelve cups lined up on the table?',null,'why'),leave()],{
    supper:end('She sets the first slice of wedding cake in front of an empty chair. “Otherwise the kids keep asking where everybody went.” By the time you finish eating, dusk has swallowed the creek turn.'),
    post:end('“One strip for you, one for me.” She halves them a second time and presses two pieces back into your palm. “Keep ’em — there’ll be two hungry men waiting in the ditch.”'),
    why:end('“One cup for every household hearth in Modoc. When one cracks, we take turns wiring it back together.”'),
    wait:end('She’s counting tin spoons into a basket. “Check on the people hiding past the orchards first. Once everyone’s accounted for, we’ll hold the vote.”'),
    seat:node('“That was my turn to speak — thank you for waiting.” There’s one open spot beside her, though a mother holding a baby borrows the chair, leaving you an upturned feed sack.',
      opt('Sit down and eat a second time with the household.',claim('m-guest',{xp:34,set:{'m-guest':true}}),'welcome'),leave('Maybe later.')),
    welcome:end('“If the hearing asks who you are, I’ve broken bread with you — I’ll vouch for you.” She prints HATTIE CRANE onto the bunk roster, the first letter slanting like an L.'),
    plate:end('She tucks the spare tin plate back inside the cupboard. “Mind stepping aside? I need to get a chair past you.”')
  },[open(yes('m-ready'),'welcome'),open(all(yes('m-voted'),yes('m-can-swear')),'seat'),
    open(yes('m-voted'),'plate'),open(yes('m-dawn'),'wait')])
  talk(root,'m-scout','From this bank, fresh wagon ruts curve wide around a deceptive patch of bright green grass — mud soft enough to swallow a tow truck up to its headlights.',[
    opt('Watch the driver scout the creek turn and shift his marker rock.',flag('m-scout'),'chalk',
      all(yes('work-modoc'),no('m-dark'),no('m-dawn'),no('m-scout'),any(no('m-eaten'),yes('m-ration')))),
    leave('Go back to the farmhouses.')],{
    chalk:end('You watch the raider’s scout drop a white marker stone beside the solid ground. The moment he leaves, you toss it out into the soft grass — buying you enough time to cover a third watch job.')})
  talk(root,'m-oren','His iron lease collar is already half-sawed through. He works a metal file one stroke at a time, muffling the scrape beneath his shirt sleeve. “Tell me straight — you can’t hear this from the farmhouse, can you?”',[
    opt('Not from the farmhouse — all the way from the highway.',flag('m-met'),'noise'),
    opt('Could you turn a truck off the dry road tonight?',flag('m-asked'),'choice',no('m-dawn')),
    opt('What are the brokers paying for Modoc’s seed corn?',flag('m-hideout'),'ders'),leave()],{
    noise:end('“Damn.” He clamps his fist around the file. “Then I reckon my mother already knows I’m out here.”'),
    ders:end('“More than they’re paying for my hide. Go ask the radio broker tied to the burnt stove.”'),
    choice:node('“I could lure them into the mud, sure. Don’t know that I owe anybody the risk.” His thumb traces the deep hoofprints where a wagon team once bogged down. “Would you run in my place if I couldn’t?”',
      opt('If you get cornered, I’ll run in your place.',flag('m-oren-ok'),'say',no('m-gun')),
      opt('You owe me for keeping quiet about your hideout.',flag('m-oren-ok',false),'no'),leave()),
    say:end('“Let me see their headlights first.” He loops a length of split leather rein over his arm.'),
    no:end('“I ran the numbers myself — they came out the other way around.”'),
    sold:end('Only an iron file lies abandoned in the tall grass, a grease rag still wrapped over its teeth.'),
    after:end('“One kernel of corn weighs next to nothing — funny how everybody’s ready to fight over whether I’m allowed to carry one.”')
  },[open(any(yes('m-caught'),yes('m-lease','sold')),'sold'),open(yes('m-dawn'),'after')])
  talk(root,'m-red','A shiny red shortwave transmitter sits lashed to the burnt cookstove. A voice crackles over the speaker: “Red Kellerman pays hard cash for runaway coordinates — plus a Broker Writ if they’re leased field hands. Tell me which side of the creek they’re hiding on.”',[
    opt('Give the upper stock trail — send the bounty hunters the wrong way so the runaways escape.',claim('m-closed',{xp:70,
      set:{'m-closed':true,'m-lease':'hidden'},standing:{modoc:4}}),'keep',yes('m-dawn')),
    opt('Sell their hiding spot to Red Kellerman for $240 and a Broker Writ.',claim('m-closed',{xp:28,caps:240,issue:'writ',
      set:{'m-closed':true,'m-lease':'sold'},standing:{modoc:-17}}),'sell',yes('m-dawn')),leave('Release the push-to-talk key and back off.')],{
    keep:end('Over the static you hear a rider head out along the far ridge road. Down near the creek, the quiet rasp of a metal file starts up again. Head back to supper for the household vote.'),
    sell:end('“Look under the burnt stove.” You pull out a thick roll of caps, a Broker Writ made out to bearer, and a hit list of neighboring farms.'),
    out:end('The radio line is dead — the last bounty rider took the battery pack with him.')},[open(yes('m-closed'),'out')])
  talk(root,'m-evidence','Pressed into the plaster wall is a survey relief of the dry seed barn — with none of Modoc’s twelve houses shown around it. The heavy iron seal press beneath it still gleams with fresh oil.',[
    opt('Take a charcoal rubbing and check the company’s fire boundary.',claim('m-tap-read',{set:{'m-tap-read':true},xp:24}),'carrier',yes('m-dawn')),leave()],{
    caught:node('Two captured survey men sit hunched around a flour sack on the floor, one clutching a heavy survey head rolled in a wool blanket. The patrol crew wants to know who’s got the sharpest knife.',
      opt('Switch the head out of the blanket for a dead battery while they’re distracted. [Steal 45]',claim('m-tap-read',{set:{'m-survey':'lifted','m-tap-read':true},xp:77,tokens:{'tap-two':1}}),'carrier',{skills:{steal:45}}),
      opt('Hold them under guard until first light.',claim('m-tap-read',{set:{'m-survey':'custody','m-tap-read':true},xp:52,standing:{modoc:2}}),'carrier'),
      opt('Slit the bag open — show everyone they’re guarding worthless bran, not flour.',claim('m-tap-read',{set:{'m-survey':'bran','m-tap-read':true},xp:60}),'bran'),leave()),
    carrier:end('The survey press matches your stamped brass cylinder line for line: the company’s claim protects an empty rectangle around the seed barn and marks all twelve farmhouses as cleared for burning.'),
    bran:end('Coarse animal bran spills across the floor, dusting one man’s mouth. The other surveyor bursts out laughing while his partner stares at his boots — both walk away from the broker’s pay.')},
    [open(yes('m-tap-read'),'carrier'),open(yes('m-survey','blanket'),'caught')])
}
