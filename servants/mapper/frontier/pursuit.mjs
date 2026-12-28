// A tail is an encounter with an individual, not a second route lock.
// The rider still carries the despatch and can be approached independently.
// Credentials buy time. Neither bribery nor a stamp erases a murder.
import {talk,opt,leave,node,yes,weapon} from './author.mjs'

const officers=['citizenExam','ncr','gate','bell','outlaw']
const agents=['charter','mainframe','forged','chiefServant']
const others=['reformist','scandal','indentured']
const under=ids=>({any:ids.map(id=>yes('road-bid',id))})
const standing=(crews,freight)=>({standing:{crews,freight}})

// The first reply gets an escort down a safer cut. The other leaves you
// with a different debt, a witness or one use of someone else's authority.
export const claims={
  reformist:[
    '“Six hundred caps on your head,” the first fixer says. Her partner shakes his head. “In bond money, dummy — Marsh owns her contract, not a bounty. Learn the difference.”',
    ['Show Marsh’s bond. “Marsh wants me back alive — walk point.”','They spend ten minutes arguing over who has to scout ahead. While they bicker, you spot their shortcut around the next road toll.',{minutes:10},{tokens:{'pass-reformist':1}}],
    ['Pay six caps. “Write down sixty and stamp me cleared.”','He pockets the six caps and writes sixty in his ledger while his partner tears off a pass stamped ESCORTED. “It’s your debt in the end.”',{caps:-6}]],
  charter:[
    '“Article Four freed you as a tenant, sure — but the Title Guild still sent me to bring back your collar. Got a knife, or am I cutting it off myself?”',
    ['Show Fitch’s death certificate. “Want your name on a murder order?”','He pales and takes the long way back to town. Watching him leave shows you the safe gap through the patrol wire.',{},yes('fitch-copy')],
    ['Put my debt on the next work lot in exchange for safe conduct.','He gives you a pink transit tag and scribbles a second debt number under yours in his book. The crews won’t thank you for that.',standing(-7,0)]],
  citizenExam:[
    'The watch officer salutes stiffly. “Mercer’s office wants to know which of those exam kids fed you the test answers. Give me a name, and I’ll stamp you clear of every road line.”',
    ['Point out the water leak ruining the examiner’s own books instead. [PER 8]','“Huh. All this time I figured that stain was a lake.” Grateful you saved his neck, he sketches a dry shortcut onto your map.',{minutes:8},{stats:{perception:8}}],
    ['Give him the bunk number of the loudest snorer in the barracks.','He writes the bunk number down and stamps your pass, while a weary worker nearby watches the whole trade in silence.',standing(-6,0)]],
  mainframe:[
    'His handheld scanner shrieks at your brass collar plate. “There it is — 88.4 megahertz. Vault 8 sent us out to recover a wandering transponder.”',
    ['Loop his receiver lead around his watch to jam the signal. [Science 42]','The confused meter locks onto a stray relay up on the ridge instead. Heading uphill, he inadvertently shows you a quiet crossing.',{minutes:12},{skills:{science:42}}],
    ['Sell him the exact frequency in exchange for a repair clearance badge.','“You’ll be hearing that hum in your sleep,” he says, tossing you a transit badge. You already do — and the freight crews lose their blind spot.',standing(0,-5)]],
  scandal:[
    '“New Reno’s creditors just called in the loan — five days early! I had five more days!” The panicked broker laces her boots back up, frantically counting passing wagons.',
    ['Pay eight caps for her wagon seat if she marks the armed creditor convoys.','Grateful for the fare, she points out the green stripe painted on every armed Reno wagon so you can steer clear.',{caps:-8,standing:{crews:4}}],
    ['Buy her last witness-detail pass for four caps.','She pockets the four caps and goes back to walking on foot, leaving you with a nearly intact transit badge.',{caps:-4,standing:{crews:-3}}]],
  ncr:[
    '“Three bunks on the wagon, four names on the payroll. One of you riding in a flour sack?” The city militiaman fingers his Republic ration tin.',
    ['Make him wait an hour while you open every sack on the wagon.','The caravan drivers curse you out for the delay, but by the time you finish retying the sacks, the roadblock shift has packed up and left.',{minutes:60,standing:{freight:-4}}],
    ['Bribe him nine caps — half your deputy wages — for a stamped clearance.','“Nine caps’ll do.” He stamps your travel chit with the bottom of his ration tin, leaving a passable Vault City seal.',{caps:-9}]],
  forged:[
    '“Says here you were freed on Monday and sold on Tuesday.” The mobile auditor pops open a lunch pail full of brass seal dies. “Back-room kitchen forgery?”',
    ['Flip his master die over — its nick matches the official civic press. [Repair 36]','Spooked by the flaw in his own die, he rushes back toward City Hall with your copy. You keep the original and follow his safe tracks across the flats.',{}, {skills:{repair:36}}],
    ['Tell him to audit the Stacks kitchen records instead.','He heads straight for the Stacks to pull the cooks’ papers — burning their petition, but leaving you free to slip past on a cook’s chit.',{...standing(-9,0),set:{'audit-kitchen':true}}]],
  gate:[
    '“Vault City pays five hundred if I walk you in alive, four hundred if they have to carry your corpse. That’s a mighty expensive hundred caps.”',
    ['Sketch a false tunnel exit on a scrap of Sneed’s map to send them east.','When the Rangers blow their whistle, both searchlights swing east toward the decoy. The west trail is wide open.',{minutes:12},yes('road-tunnel')],
    ['Offer twenty caps to send his tracking dogs ahead without you.','He punches a hole in a dog-handler’s transit card and hands it over. “Twenty caps buys you one whistle past the checkpoints.”',{caps:-20}]],
  bell:[
    '“You can always hear a blackout coming.” Stark’s night patrolman shuts his eyes. “Every guard dog in the street starts howling at once.”',
    ['Give him the Bell’s blackout countersign backwards.','He automatically gives the wrong reply back, catches himself, and quietly taps his boot toward a dark side trail clear of patrols.',{},yes('road-bell-guide')],
    ['Tell him which alley the Bell’s runners escaped through.','He hands you a patrol runner’s clearance ribbon. Heavy boots are already pounding into that alley before you even tie it on.',standing(-8,0)]],
  chiefServant:[
    '“If the Council asks, I swear I saw Halvorsen sign it.” The Council witness offers his right hand — his sleeve cuff has been scrubbed pink to wash out blood.',
    ['Show him Fitch’s countersignature and ask who gets the next death sheet.','Shaken, he sketches his relief escort’s safe route onto your wrist, then licks the ink off his pen and hurries off.',{},yes('fitch-copy')],
    ['Countersign his padded expense account as a witness for a pass.','You spot duplicate charges for a second meal and a second burial in his ledger. You pocket the stamped meal pass anyway.',standing(-5,1)]],
  outlaw:[
    '“I’ve got a buyer in Vault City and another in the Den. I’m wasting good daylight waiting to see who bids higher for your hide.”',
    ['Bluff him: Vault City only pays bounties on delivery to the Council Chamber. [Speech 45]','The last place a smuggler wants to walk is through Vault City’s front door. He cuts his losses and lets you follow him round the cordon.',{}, {skills:{speech:45}}],
    ['Buy his spare set of handcuffs for sixteen caps and learn the trick.','He explains how to pop the latch with your thumb. Now you can bluff past one checkpoint pretending to be a prisoner.',{caps:-16}]],
  indentured:[
    '“I tally the empty shackles after Lash’s work gang heads home. Funny thing — the ones with teeth marks always resell fastest.”',
    ['Show where the escaped work gang slipped clear and take the blame yourself.','The tally woman crosses the other workers’ names off her sheet and shows you the safe tradesmen’s road.',{minutes:20,standing:{crews:5}},yes('chain-workers')],
    ['Buy a dead worker’s brass shift tag for six caps.','The brass tag is still warm from her thumb. It’s good for one shift past the road guards.',{caps:-6}]]
}
export function pursuit(root,local){
  const nodes={settled:node('“You got your deal. Now move along before we’re seen together.”',leave())}
  const opening=[{when:{claimed:'deal-tail'},node:'settled'}]
  for(const [outcome,[line,...answers]] of Object.entries(claims)){
    // citizenExam is an established flag value. Node names are lowercase.
    const id=outcome.toLowerCase()
    opening.push({when:yes('road-bid',outcome),node:id})
    const opts=answers.map(([label,reply,cost,when],i)=>{
      const next=id+'-'+i
      const effect=i?'pass':'scout'
      nodes[next]=node(reply,leave('Go.'))
      return opt(label,{once:'deal-tail',...cost,set:{...cost.set,'tail-answer':effect}},next,when)
    })
    nodes[id]=node(line,...opts,leave('Step back.'))
  }
  const dialogue=talk(root,'tail','“They pay me to walk the road. You keep moving, and we both eat.”',[leave()],nodes,opening)
  const agent={faction:'bond-office',dialogue,dir:4,ai:'guard',hp:32,
    examine:'Scuffed boots coated in fresh white chalk — the same chalk you saw at the Vault City scales.'}
  local('watch','Toll','Road detail','Leather',1203,545,{...agent,appearance:'A',when:under(officers),...weapon('huntingRifle',2,18)})
  local('reader','Tines','Field examiner','Jacket',1176,677,{...agent,appearance:'D',when:under(agents),...weapon('pistol',1,15)})
  local('broker','Spar','Bond runner','Vest',1180,618,{...agent,when:under(others)})
  local('partner','Knit','Second signature','Peasant',1345,512,{faction:'bond-office',appearance:'B',dir:3,
    when:yes('road-bid','reformist'),examine:'He silently mouths the other runner’s numbers as she talks, then loses count at six and sighs.'})
}
