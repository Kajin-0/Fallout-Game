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
    '“Six hundred on your head.” The other one shakes his head. “In bond. You’ve got to learn the difference.”',
    ['Marsh wants me back alive. Walk point.','They spend ten minutes arguing who goes first. You get a good look at the way round the next toll.',{minutes:10},{tokens:{'pass-reformist':1}}],
    ['Here’s six. Write down sixty.','He writes sixty. His friend tears you off a strip stamped ESCORTED. “It’s your money in the end.”',{caps:-6}]],
  charter:[
    '“Article Four frees the tenant. My office got instructions to bring back the collar. Got a knife?”',
    ['I’ve got a copy of the order to kill the tenant. Want your name on it?','He takes the long way home. You watch where he crosses the wire.',{},yes('fitch-copy')],
    ['Put my debt on the next lot. Give me a safe conduct.','He gives you a pink tag. A second number goes in the margin under yours.',standing(-7,0)]],
  citizenExam:[
    'He salutes. “Just tell me which of those kids gave you the answers. I can fix it so you never have to wait in line again.”',
    ['Mention the leak over the examiner’s books.','“Huh. All this time I thought that was a lake.” He draws in a dry path on your map.',{minutes:8},{stats:{perception:8}}],
    ['Give him the bunk number of the loudest snorer.','He writes it down. A man with his blanket rolled round his neck watches him stamp your pass.',standing(-6,0)]],
  mainframe:[
    'His meter bleats at your plate. “That’s it. Eighty-eight point four. They sent us out to recover a radio.”',
    ['Wind the lead round his watch. Tune it to his pulse.','The meter picks up a second call, up on the ridge. He shows you a quiet crossing.',{minutes:12},{skills:{science:42}}],
    ['Sell the frequency in return for a repair badge.','“You’ll hear that in your sleep,” he says. You already do.',standing(0,-5)]],
  scandal:[
    '“They’ve called the loan. Five days. I had five more days.” She puts her shoes back on and starts counting the wagons again.',
    ['Give her eight for a seat. Ask her to mark the creditor’s wagons.','You both learn the green stripe means a gun under the seat.',{caps:-8,standing:{crews:4}}],
    ['Buy her last place on the witness detail for four.','She goes back to walking. Her badge has one unsnipped corner.',{caps:-4,standing:{crews:-3}}]],
  ncr:[
    '“Three beds. Four names on the payroll. One of you riding in a sack?” The militiaman has a Republic ration tin hooked to his belt.',
    ['Spend an hour opening every sack on the wagon.','The drivers are livid. By the time you’ve tied the sacks the roadblock’s gone.',{minutes:60,standing:{freight:-4}}],
    ['Let him keep half my wages. Get him to sign for them.','“Nine.” He stamps your chit with the bottom of the tin. A perfect City seal.',{caps:-9}]],
  forged:[
    '“You were freed on Monday and sold on Tuesday.” The inspector opens a lunch pail full of seal dies. “Kitchen job?”',
    ['Turn his die over. The nick matches the old civic presses.','He hurries back towards the hall with your copy. You keep the original and follow his tyre tracks through the flats.',{}, {skills:{repair:36}}],
    ['Tell him to ask in the kitchen.','He pulls the cooks’ chits out of the box. You leave on one of them.',{...standing(-9,0),set:{'audit-kitchen':true}}]],
  gate:[
    '“Five hundred if I walk you in. Four if they have to carry you. That’s a very expensive hundred.”',
    ['Trace a false outlet on a scrap of your tunnel map.','When the whistle goes, both lights head east. The west cut is all yours.',{minutes:12},yes('road-tunnel')],
    ['Offer twenty to send the dogs ahead without you.','He punches a hole in a dog handler’s card and gives it to you. “That buys one whistle.”',{caps:-20}]],
  bell:[
    '“You can hear a blackout.” The patrolman shuts his eyes. “Every dog in the street starts up at once.”',
    ['Give the countersign backwards.','He answers it the wrong way too. He taps the quiet track with the toe of his boot.',{},yes('road-bell-guide')],
    ['Tell him which alley the dogs came out of.','You get a runner’s ribbon. You hear boots in the alley before the knot is tight.',standing(-8,0)]],
  chiefServant:[
    '“If anybody asks, I saw him sign it.” He offers his right hand. His cuff has been scrubbed pink.',
    ['Show him the countersignature. Ask who gets the next certificate.','He draws the road used by his relief on your wrist, then licks the ink off his pen.',{},yes('fitch-copy')],
    ['Sign his expense account as a witness.','There’s a duplicate in the book. A second meal, a second burial. You keep the meal chit.',standing(-5,1)]],
  outlaw:[
    '“I’ve got a buyer here and one in the Den. I’m wasting daylight waiting for them to bid.”',
    ['Convince him the City only pays on delivery to the chamber.','The one thing he won’t do is go through the front door. He lets you follow him round the cordon.',{}, {skills:{speech:45}}],
    ['Buy his second set of handcuffs for sixteen.','He explains the trick to working the latch. You can pass one checkpoint with your hands behind you.',{caps:-16}]],
  indentured:[
    '“I tally the empty cuffs after Lash goes home. Funny thing. The ones with teeth marks are always the easiest to sell.”',
    ['Show where the work gang got clear. Say you’ll take the blame.','The tally woman draws a line through the rest of the names and shows you the tradesmen’s road.',{minutes:20,standing:{crews:5}},yes('chain-workers')],
    ['Buy a dead man’s shift tag for six.','There’s a warm spot in the brass where her thumb was. One shift left.',{caps:-6}]]
}
export function pursuit(root,local){
  const nodes={settled:node('“You got what you asked for. Don’t stand next to me.”',leave())}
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
  const dialogue=talk(root,'tail','“They pay me to walk. You keep moving, we both eat.”',[leave()],nodes,opening)
  const agent={faction:'bond-office',dialogue,dir:4,ai:'guard',hp:32,
    examine:'Scuffed boots with fresh white chalk on the soles. The last place you saw any was the scales.'}
  local('watch','Toll','Road detail','Leather',1203,545,{...agent,appearance:'A',when:under(officers),...weapon('huntingRifle',2,18)})
  local('reader','Tines','Field examiner','Jacket',1176,677,{...agent,appearance:'D',when:under(agents),...weapon('pistol',1,15)})
  local('broker','Spar','Bond runner','Vest',1180,618,{...agent,when:under(others)})
  local('partner','Knit','Second signature','Peasant',1345,512,{faction:'bond-office',appearance:'B',dir:3,
    when:yes('road-bid','reformist'),examine:'He mouths the other runner’s numbers as she speaks. He gets to six and runs out of breath.'})
}
