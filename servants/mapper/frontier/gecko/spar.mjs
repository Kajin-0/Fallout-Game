import {narrow,low,flat,light,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,stock} from '../author.mjs'
import {ward,heavy,cool,reserve,shop,sale,stage,open,all,any,none,claim,end} from '../settlement.mjs'

function controls(root){
  talk(root,'g-dottie','Her thumb is black. She has painted the same thumbprint on the yellow pipe. “Red burns. Blue drips. Yellow sings. I’ve been telling them that since Skeeter gave me his brush.”',[
    opt('Where does the yellow go?',flag('g-paint'),'where'),
    opt('Trace the cold span with me.',claim('g-traced',{set:{'g-traced':true},xp:34}),'trace',all(yes('g-wire'),no('g-traced'),no('g-letter'))),
    opt('The Stacks are cold.',null,'parts',yes('g-out')),
    opt('Could we keep the grow lamps running?',null,'food'),leave()],{
    where:end('“Between the turbines. Just below that wall of gauges. When the color stops, use the back of your hand.”'),
    trace:end('She traces a wire off the return valve. “That’s singing all the way to Redding. Feed the current back through it and you can lift the lock. Burns our proof up. Can you reverse a circuit?”'),
    parts:end('“Quartermaster’s got a freight connection. Somebody in Vault 8 owes us a few favors. Start with the repair cart in the yard.”'),
    food:end('“The tubers? Get the plant running. Put someone on the night board who’ll stay after the next pressure scare.”')})
  talk(root,'g-wire','Fresh black tape wraps the pipe right where Dottie’s yellow paint stops. A loose copper washer rattles along the rail, then stills — and a whole foot of pipe here feels cold to the touch.',[
    opt('Split the tape by the rattling washer.',claim('g-wire',{set:{'g-wire':true},xp:25}),'lead',no('g-wire')),leave()],{
    lead:end('A fresh copper jumper wire lies hidden beneath the tape — running down toward the glass window in Sector B and back out through a south-bound cable. Dottie over at the gauges will know where to cut into it.'),
    out:end('A short splice of outside cable taps the line, while a tiny copper washer hops in rhythm with the steam valve.')},[open(yes('g-wire'),'out')])
  const release=(label,k,who,extras={},relief=false)=>opt(label,claim(relief?'g-relief':'g-staff',{...extras,
    set:{'g-staff':true,'g-shift':k,'g-night':k==='night',...(k==='taken'?{}:{'aid-gecko':true})},xp:relief?0:67}),k,who)
  const other=retry=>[
    release('Hand over two clean leather suits to outfit a relief crew.','relief',{bag:{leather:2}},{bag:{leather:-2}},retry),
    release('Dottie can pull the protective suits off the day crew instead.','taken',{not:{dead:'g-dottie'}},{},retry),
    release('Buy the bath crew protective suits so they can run nights. ($160)','baths',{caps:160},{caps:-160},retry),
    leave('Leave the grow lamps dark for now.')]
  talk(root,'g-shift','Only one name hangs on the turbine trip switch. Whoever holds the night board can cut power in a crisis — and Gecko needs a second shift to keep the hydroponic grow lamps lit.',[
    release('Hand it to Mina’s boilermaker crew.','night',all(yes('g-leased','paid'),none({dead:'g-mina'},{dead:'g-lip'},{dead:'g-vic'}))),
    ...other(false)],{
    vacant:node('Someone erased one name from the night roster, and the other two drew a chalk line across the trip switch. “Takes a full crew of three to hold this board.”',...other(true)),
    first:end('The chalk board is slick with condensation and won’t hold a name. Wait until the reactor pressure is brought down in Sector B.'),
    night:end('“You tell the bosses I’ve got the switch now,” Mina calls out. Someone up in the gallery laughs. “Tell ’em twice.”'),
    relief:end('They lay the two clean leather suits across the shift desk. The smaller suit takes a little longer to find a volunteer who fits.'),
    baths:end('Two workers from the bathhouse queue step across the turbine floor while someone hurriedly packs away the dirty overalls before they can second-guess it.'),
    taken:end('Dottie takes the night switch, sending the day crew home in their shirtsleeves. Don’t count on them showing up if trouble marches up the hill.'),
    after:end('The relief shift left a bowl of warm steamed potatoes by the control glass. Down in the grow rooms, the lamps are burning steady.'),
    wait:end('A night crew has signed onto the board, but nobody can restart the reactor core without a new gasket. Check the repair cart out in the return yard.')},
    [open(no('g-letter'),'first'),open(all(yes('g-staff'),yes('g-out')),'wait'),open(yes('g-staff'),'after'),open(yes('g-vacant'),'vacant')])
  talk(root,'g-gauge','Old Polaroids of the safe pressure limits are tucked behind each cracked gauge dial. In the reflection of the one unbroken glass, a pair of clean boots stands watching.',[
    opt('Reset the alarm limit to the photographed safe mark. [Repair 45]',claim('g-stop',{xp:18,set:{'g-stop':true}}),'repair',{skills:{repair:45}}),
    opt('Look closer at the boots reflected in the dial glass.',flag('g-shoes'),'glass'),leave()],{
    repair:end('The old warning bell rings crisp and loud again. The next worker down in the drain will hear the surge coming in time.'),
    glass:end('A crescent nick is bitten out of the right boot toe, shaped like a tiny sickle. None of the plant crew wear company boots like those.'),
    set:end('The limit pins stop just short of the chipped red paint — the pressure alarm is back in service.')},
    [open(yes('g-stop'),'set')])
}
export function hall(root,reg){
  controls(root)
  const b=ward(root,reg,'gecko','hall','Gecko · Turbine hall',3224,1792)
  Object.assign(b.m,{indoor:true,outage:'g-out'})
  b.wear(412,(u,v,n)=>{
    if(v===8||v===16)return 'steel-line'
    if(v===9||v===15)return 'alloy'
    if(u>=0&&u<9&&v>9&&v<15)return 'cement'
    if(u===-7||u===13||v===2||v===21)return 'rail-deck'
    if(u>=-5&&u<=10&&v>=4&&v<=18)return v===5||v===17?'plates':'green'
    return 'plates'
  })
  const staff=b.room('trip',-4,3,6,5,{style:'tin',name:'Shift desk',floor:'cement',roof:'zinc',
    plan:{front:['scrap',door('service-door','Shift desk'),'scrap'],right:['braced','rust','braced'],left:['braced','rust','braced']}})
  staff.list([
    ['signal','alarm-post',4.9,1.5,roof()],['desk','worktop-u',2.22,2.23,low],['drip','bucket-lid',3,2.03,{...flat,offset:[0,-47]}],
    ['board','link-rack',4.86,3.58,{...narrow,...reserve(),landmark:'Shift board',...use('Night switch','A single key hook controls the turbine trip switch.','g-shift','Staff')}],
    ['coats','rack-end',1.11,1,low],['bench','hall-bench',.88,3.34,low]
  ])
  const guard=b.room('relief',-3,17,6,4,{style:'hall',name:'Equipment cage',floor:'plates',roof:'rib',
    plan:{back:['scrap',door('frame','Equipment cage'),'scrap'],front:['scrap','shutter','scrap']}})
  guard.list([
    ['drain','vent-stack',4.14,1.03,roof()],['hard','green-locker',.8,1,{...narrow,...light()}],
    ['suit','green-locker',1.89,.99,stock('Relief locker','One spare protective suit hangs inside, the previous owner’s name scrubbed out of the collar.',{bag:{leather:1}},
      {lock:{level:56,hint:'Keyway bent. A careful pick could lift it.'}})],
    ['clean','overhead',4.57,1.92,{...narrow,...cool(176)}],['loss','turn-elbow',4.6,3.16,low]
  ])
  // A double line of isolation valves between the inhabited and hot sides.
  b.wall('reactor',-.4,2.12,'u',['plating','plating','rivets','plating'])
  b.wall('cross-end',14.8,13.91,'v',['plating-v','plating-v'])
  b.wall('riser',-7.19,14.19,'v',['braced','braced','braced'])
  b.wall('panel',2.85,6.48,'u',['lab-control','lab-control','sockets-u','sockets-u','sockets-u'])
  b.wall('buffer',4.68,18.2,'u',['safety-u','safety-u','safety-u'])
  b.wall('switchback',11.9,10,'v',['safety-v'])
  b.wall('hot',-.73,12.31,'v',['safety-v'])
  for(const u of [1.04,7.52]){
    const key=u<3?'near':'far'
    b.on(key+'-form','turbine',u,12.31,{...heavy,scale:1.52,foot:[102,47],...light(.63)})
    b.on(key+'-body','intake-housing',u+1.36,11.88,{...heavy,scale:1.02})
    b.on(key+'-cable','shaft',u+.26,13.4,{...low,scale:1.1,foot:[76,17],slope:-.19})
    b.on(key+'-meter','monitor-wheel',u+.89,10.96,narrow)
  }
  for(let i=0;i<6;i++)b.on('spindle-'+i,'feed-pipe',2.9+i,12.27,{...low,foot:[57,10],slope:-.25})
  b.lay([
    ['flange','union-valve',5.19,14.84,{...low,...reserve(),landmark:'Fourth flange',...use('Fourth flange','Rusty brown drops of condensate bead along the weeping gasket seal.','g-flange','Examine')}],
    ['tape','hand-valve',5.01,11.37,{...narrow,...light(),landmark:'Cold span',...use('End of the yellow line','A loose copper washer ticks faintly against the cold pipe.','g-wire','Feel')}],
    ['limit','dial-panel-u',5.76,7.26,{...narrow,...cool(),landmark:'Gauges',...use('Limit stop','Faded photographs show the safe dial settings for every gauge.','g-gauge','Adjust')}],
    ['support','turbine-can',14.14,14.13,{...low,...cool()}],
    ['plates','shaft',13.71,15.02,narrow],
    ['conduit','turn-elbow',.77,2.94,low],
    ['intake','reactor-can',4.53,4.46,{...heavy,scale:1.56,...reserve(235)}],
    ['pillar','vent-stack',10.51,4.89,heavy],
    ['turbine','reactor-can',8.09,5.11,{...heavy,scale:1.56,...reserve(242)}],
    ['spare','crate',6.37,17.21,low],['trailer','impeller',11.22,17.03,low],
    ['light','alarm-post',12.55,12.3,{...narrow,...reserve()}],
    ['drop','cobalt-case',14.77,8.05,{...heavy,...cool(223)}],['tube','link-rack',14.82,9.47,heavy],
    ['pump','hot-inlet',-3.8,9.74,narrow],['waste','long-drain',-2.84,11.77,flat]
  ])
  b.spawn(-7.56,11.81)
  b.at('g-dottie','Dottie','Instrument shop · ghoul','Vest',4.09,7.62,'g-dottie',{dir:2,hp:33})
  b.resident('g-ida','Ida Six','Shop committee','LongHairJacket',-1.85,4.32,'“If you’re here asking for committee permission, the answer’s no. Try me again on the other side of lunch.”')
  b.resident('g-john','John Lead','Cell watch · ghoul','Metal',13.65,13.46,'“That long third steam blast is the one you can slip through unseen — just make sure you actually reach the other end before it clears.”',{...weapon('pistol',3,28,51),dir:4})
  b.resident('g-grease','Drop-Cloth','Oiler','Jacket',.23,15.36,'“My mother’s stove in the Stacks is on the very first power circuit they’ll shut off if this turbine trips.”',{appearance:'A',dir:0})
  return b
}
