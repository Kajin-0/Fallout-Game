import {talk} from '../author.mjs'
import {job,opt,yes,no,node,all,any,none,open,claim,end,flag,leave,stage} from '../lines.mjs'
import {special} from './response.mjs'

export function household(root){
  root.tokens['map-two']='Cylinder · empty fire zone'
  root.tokens.writ='Broker Writ · Red Kellerman'
  root.tokens['tap-two']='Survey carrier · Highway Patrol'
  root.tokens.purple='Della’s purple beans'
  root.quests.modoc={title:'The Boundary Line',
    summary:'Men are coming to tow the seed bins away. The families have two crews. Orders go on the black slate at the dry barn.',
    goals:[
      {text:'Give orders outside the dry barn. The school lantern, creek planks and highway stairs each need a crew.',done:yes('m-dark'),when:no('m-dawn')},
      {text:'Share a first meal with Hattie while preparing the watch.',done:yes('m-eaten'),when:no('m-dawn')},
      {text:'Set the night watch at the slate. Hold the door or fall back to the scales.',done:yes('m-dawn')},
      {text:'Account for the bins at the cattle scales.',done:no('m-barn','scales'),when:yes('m-dawn')},
      {text:'Decide what to tell the buyer about the runaways. Try the broken farm up the cattle road.',done:yes('m-closed')},
      {text:'Let the long table vote. A tie goes to the clerk at the scales.',done:yes('m-voted')},
      {text:'Look in the patrol station for the survey party.',done:yes('m-tap-read'),when:yes('m-dawn')},
      {text:'Name a second load at the freight desk.',done:yes('m-mark'),when:yes('m-corn','split')}
    ],endings:{
      keep:'The whole fringe can plant. Redding has to close the miners’ kitchen first.',
      send:'The kitchen gets eighteen days of corn. To plant in April the families will have to borrow from the ranchers.',
      split:'Half for seed. Nine days of corn on the road. What’s going on the return truck?',
      forced:'A rifle voted. Every bin went, without the consent of a single household.',
      taken:'Nothing to sell or send. The scale owner says the pocket seeds won’t go an acre.'}}
  for(const [id,procedure,line] of [
    ['m-slate','orders','Get the crews to the barn. Name a watch or join the defense.'],
    ['m-cups','kernels','A kernel vote. Take a tied cup to the livestock scales.'],
    ['m-plank','bridge','Lift the narrow planks from the span.'],
    ['m-lantern','lights','Take the lanterns down the school lane.'],
    ['m-stairs','post','Watch both sides of the patrol stairs.']
  ])special(root,id,procedure,line)
  const door=node('“Come inside. Don’t mind the husks.” She holds the door with her hip. “That’s the name we gave her. Della. Did she remember it?”',
    opt('She did. Where’s the rest of the family?',flag('m-house'),'house'),leave())
  talk(root,'m-ruth','“We’ll feed you. We haven’t enough to feed a second army.” She keeps a boot on the sill.',[
    opt('Has somebody asked?',flag('m-house'),'house'),opt('Who’s getting married?',null,'cake'),leave()],{
    safe:door,
    sold:node('The barrel comes through the shutter first. “A man with a bag full of silver wanted directions this morning. Wore that same look.”',
      opt('You can keep the door shut. What do you need?',flag('m-house'),'shut'),leave('Try the ford.')),
    cake:end('“Sam and Nettie. Out by the creek. If they get that wire up before dark they can cut the cake with it.”'),
    house:end('“Take the slate at the barn. Two crews. If somebody puts a gun to us I’ll spare one. Keep the lights out of the lane.”'),
    shut:end('“You heard the timer. The orders go outside on the slate. You’ll sleep where you stand.”'),
    dawn:end('“Take the cups to the table and keep your eyes open. They’ll sell you next year’s crop if you come in with clean boots.”')
  },[open(yes('m-dawn'),'dawn'),open(yes('road-sold'),'sold'),open(yes('road-della'),'safe')])

  const meal=all(yes('work-modoc'),no('m-dark'),no('m-dawn'),no('m-eaten'))
  talk(root,'m-hattie','“Two sittings. Eat when I do or take a plate down to the watch. What do they call you out there?” She waits. “Hattie Crane. That’ll do for me.”',[
    opt('Eat on the steps. Give up scouting the truck lane.',flag('m-eaten'),'supper',all(meal,no('m-scout'))),
    opt('Share my jerky at the post. We can still scout.',{bag:{meatJerky:-1},set:{'m-eaten':true,'m-ration':true}},'post',all(meal,{bag:{meatJerky:1}})),
    opt('Why twelve cups?',null,'why'),leave()],{
    supper:end('The first piece of cake goes to an empty chair. “Otherwise you get children asking where everybody is.” The light goes before you get a look at the turn.'),
    post:end('“One for you, one for me.” She cuts them a second time and puts two pieces back in your hand. “There’ll be two of them in the ditch.”'),
    why:end('“One for every hearth. We take turns mending them when they break.”'),
    wait:end('She’s counting spoons. “Find the rest of the families in the orchards. We’ll vote when they’re in.”'),
    seat:node('“That was my turn. Thank you for waiting.” There’s a place left at her side. A woman with a baby takes the chair away so you sit on a sack.',
      opt('Stay and eat a second time.',claim('m-guest',{xp:34,set:{'m-guest':true}}),'welcome'),leave('Come back later.')),
    welcome:end('“If they want to know who you are, I’ve seen you eat. I’ll tell them.” She writes HATTIE CRANE on the bunk list. The first letter comes out like an L.'),
    plate:end('The extra plate goes back into the cupboard. “Could you move? I need to get a chair past you.”')
  },[open(yes('m-ready'),'welcome'),open(all(yes('m-voted'),yes('m-can-swear')),'seat'),
    open(yes('m-voted'),'plate'),open(yes('m-dawn'),'wait')])
  talk(root,'m-scout','From here the ruts on the far bank loop around a patch of innocent green grass. A truck would sink to its headlights.',[
    opt('Watch the driver walk the turn. Mark the edge.',flag('m-scout'),'chalk',
      all(yes('work-modoc'),no('m-dark'),no('m-dawn'),no('m-scout'),any(no('m-eaten'),yes('m-ration')))),
    leave('Go back to the house.')],{
    chalk:end('The driver puts a rock at the safe turn. You put it back in the grass. There’ll be time to get here from a third watch now.')})
  talk(root,'m-oren','The collar is halfway through. He’s filing one tooth at a time, with his sleeve over his hand. “You can’t hear that from the house, can you?”',[
    opt('Not from the house. All the way from the highway.',flag('m-met'),'noise'),
    opt('Could you turn a truck off the road?',flag('m-asked'),'choice',no('m-dawn')),
    opt('What are they paying for corn?',flag('m-hideout'),'ders'),leave()],{
    noise:end('“Damn.” He closes his fist on the file. “Then I suppose my mother knows.”'),
    ders:end('“More than they’re paying for me. Tell that to the carrier at the burnt stove.”'),
    choice:node('“I can. I don’t know that I will.” He has his thumb on the hoofprint where the team broke through. “Are you going to run if I can’t?”',
      opt('I’ll run in your place.',flag('m-oren-ok'),'say',no('m-gun')),
      opt('You owe me.',flag('m-oren-ok',false),'no'),leave()),
    say:end('“Let me see the beams first.” He loops a split rein over one arm.'),
    no:end('“I did the figures. They went the other way.”'),
    sold:end('A file with a rag over the teeth lies in the grass.'),
    after:end('“A kernel weighs next to nothing. So why is everybody arguing about me carrying one?”')
  },[open(any(yes('m-caught'),yes('m-lease','sold')),'sold'),open(yes('m-dawn'),'after')])
  talk(root,'m-red','A lacquered transmitter tied to the burnt stove. “Red Kellerman pays cash for directions. A writ if they’re field hands. Tell me which side of the creek.”',[
    opt('Give the upper stock trail. Let the runaways get away.',claim('m-closed',{xp:70,
      set:{'m-closed':true,'m-lease':'hidden'},standing:{modoc:4}}),'keep',yes('m-dawn')),
    opt('Sell their coordinates. Take $240 and a Broker Writ.',claim('m-closed',{xp:28,caps:240,tokens:{writ:1},
      set:{'m-closed':true,'m-lease':'sold'},standing:{modoc:-17}}),'sell',yes('m-dawn')),leave('Unkey the set.')],{
    keep:end('You hear a rider ask for the long road. Somebody near the creek has started filing again. Bring the household cups to supper.'),
    sell:end('“Check under the stove.” A roll of bills. A license, made out to the bearer. A list of the other farms.'),
    out:end('Wire dead. The battery case has gone with the last rider.')},[open(yes('m-closed'),'out')])
  talk(root,'m-evidence','A relief of the old seed barn in the plaster. None of the houses around it. The press under it still bears a little oil.',[
    opt('Take a rubbing. Check the fire lines.',claim('m-tap-read',{set:{'m-tap-read':true},xp:24}),'carrier',yes('m-dawn')),leave()],{
    caught:node('Two men sit with a flour sack between them. One holds a blanket rolled around something heavy. The post crew want to know who has the cleanest knife.',
      opt('Switch the head for a battery. [Steal 45]',claim('m-tap-read',{set:{'m-survey':'lifted','m-tap-read':true},xp:77,tokens:{'tap-two':1}}),'carrier',{skills:{steal:45}}),
      opt('Hold them until first light.',claim('m-tap-read',{set:{'m-survey':'custody','m-tap-read':true},xp:52,standing:{modoc:2}}),'carrier'),
      opt('Slit the bag. They’re guarding bran.',claim('m-tap-read',{set:{'m-survey':'bran','m-tap-read':true},xp:60}),'bran'),leave()),
    carrier:end('The new die and your cylinder agree. The team’s orders cover an empty rectangle just the size of the barn. The twelve houses are marked for fire.'),
    bran:end('Somebody gets a mouthful. One of the men starts to laugh and the other will not look up. They walk away from the driver’s money.')},
    [open(yes('m-tap-read'),'carrier'),open(yes('m-survey','blanket'),'caught')])
}
