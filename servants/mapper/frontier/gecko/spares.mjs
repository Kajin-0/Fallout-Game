import {narrow,low,flat,light,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,stock} from '../author.mjs'
import {ward,heavy,cool,reserve,stage,workSite,settled,open,all,any,none,claim,end} from '../settlement.mjs'

export function pact(root){
  root.tokens.seat='Zirconium gasket · fourth flange'
  root.quests.pact={title:'The Gecko Reactor Pact',summary:'The turbine’s fourth flange gasket is weeping rust. The old seal can barely limp through winter unless you fit a replacement ring and staff the night shift.',
    goals:[
      {text:'Sign on for the gasket repair job at the cart in the return yard.',done:yes('work-pact')},
      {text:'Secure a replacement zirconium gasket — deal through the repair cart clerk, or salvage one down the service rail at Sierra Fringe.',done:yes('g-source-set')},
      {text:'Once reactor pressure is down, assign a keeper to the shift board in the turbine hall.',done:yes('g-staff')},
      {text:'Install the new gasket on the fourth flange in the turbine hall.',done:yes('g-pact')}],
    endings:{fringe:'The relief crew seated the salvaged gasket, though they’re demanding hazard pay to stay on the flange.',
      clinic:'Vault 8 receives priority clinic power in exchange for the gasket — leaving Gecko’s houses dark whenever Vault surgeons operate.',
      arms:'The turbine holds steady, and Sylvia’s gun concession opens right beside the front gate.'}}
  const supply=(id,more={})=>claim('g-seat',{tokens:{seat:1},set:{'g-source':id,'g-source-set':true},...more})
  talk(root,'g-cart','The old reactor gasket flakes apart like burnt toast. Someone has wrapped the crumbling pieces in a white cloth with a price tag pinned to it. “We can patch the gap till spring, or we can replace the ring properly.”',[
    opt('Sign on for the repair job. (Three days including local haulage.)',workSite('pact',3),'desk'),leave()],{
    desk:node('A freight clerk leans over the repair cart. “Dr. Troy has a spare gasket if Marsh owes you a favor. Sylvia’ll sell you one for cash and a gun stall. Or you can try salvaging one down at Sierra Fringe — just watch for live current in the standing water.”',
      opt('Give Vault 8 priority clinic power in exchange for Dr. Troy’s spare gasket.',supply('clinic'),'clinic',yes('g-medical')),
      opt('Pay Sylvia $72 and grant her an armed stall at Gecko’s front gate.',supply('arms',{caps:-72}),'arms'),
      leave('Forget the deals — I’ll check the rail spur south of the yard.')),
    clinic:end('“Then Gecko’s houses take second place — ask them how long a patient takes to bleed out on a dark operating table.” The clerk hands over a heavy oilskin roll.'),
    arms:end('One of Sylvia’s men immediately starts measuring the front gate for a gun locker. You walk away with your oilskin roll.'),
    after:end('Take the new gasket to the fourth flange in the turbine hall — just make sure you’ve assigned a night shift at the board first.'),
    out:end('The crumbling old gasket sits displayed in a tin case on the repair cart. A local boy bets you can snap it with your bare fingers.')},
    [open(yes('g-pact'),'out'),open(yes('g-source-set'),'after'),open(stage('pact'),'desk')])
  const how={fringe:'Send it up to full load. Pay the relief shift their hazard money.',clinic:'Send it up to full load. The phone in Vault 8’s surgery starts ringing.',arms:'Send it up to full load. Sylvia’s guard at the gate racks his rifle.'}
  const choices=Object.entries(how).map(([k,line])=>opt(line,settled('pact',k,148,{
    tokens:{seat:-1},set:{'g-pact':true,'g-out':false}}),'set',yes('g-source',k)))
  talk(root,'g-flange','The new zirconium gasket bites cleanly onto the first bolt thread. Before you spin the turbine back up, someone has to be named on the trip board with a hand on the shutoff.',[
    ...choices,leave('Pull it back off for now.')],{
    leak:end('Hold a strip of white cloth against the flange joint and it stains rusty brown in under a minute. Ask about a replacement gasket at the repair cart in the return yard.'),
    wait:end('Either pressure is still trapped in the lock or nobody’s staffing the trip switch. Settle Sector B first, then assign a crew at the shift board by the door.'),
    set:end('The relief crew holds its breath through one full turn of the pressure needle — then erupts in cheers as the turbine takes the full load.')},
    [open(yes('g-pact'),'set'),open(no('g-source-set'),'leak'),open(any(no('g-letter'),no('g-staff')),'wait')])
  talk(root,'g-earth','A braided copper ground strap dangles loose from a scorched junction plug. Across the room, the flooded salvage bay hums with live current, while a dry rail runs south past the haulage winch.',[
    opt('Tie the braid down to ground the flooded bay. [Repair 42]',flag('g-earth'),'down',{skills:{repair:42}}),
    opt('Jam a wrench across the terminals to short and ground the circuit.',{bag:{wrench:-1},set:{'g-earth':true}},'down'),leave()],{
    down:end('The angry electrical hum dies instantly, and somewhere in the dark bay the magnetic locks clunk open.')},[open(yes('g-earth'),'down')])
  talk(root,'g-salvage','A clean edge of wrapped metal peeks above the standing water in the sunken locker. Your salvage pole is just inches too short to hook it.',[
    opt('Fish it out safely now that the water’s grounded.',supply('fringe'),'dry',yes('g-earth')),
    opt('Reach into the live water and grab it anyway. (Lose 14 HP)',supply('fringe',{harm:14}),'hot',no('g-earth')),leave('Step back and look for the ground strap first.')],{
    wait:end('A spare zirconium service gasket sits inside the submerged case. Sign on for the repair shift at the cart back in the return yard before salvaging it.'),
    dry:end('A double-wrapped gasket kit, dry inside its oilskin — the original return address washed clean off. Bring it back to the turbine hall.'),
    hot:end('Live current snaps across both wrists like steel jaws, nearly knocking you flat — but you haul the gasket kit clear.'),
    spent:end('The remaining gaskets in the flooded case soaked through years ago. None of them will hold pressure.')},[
      open(yes('g-source-set'),'spent'),open(no('work-pact'),'wait')])
}
export function fringe(root,reg){
  const b=ward(root,reg,'gecko','fringe','Sierra Fringe · service spur',2260,1296)
  b.wear(4901,(u,v,n)=>{
    if(v===12||v===13)return 'rail-deck'
    if(v>=5&&v<=11&&u>=-3&&u<10)return u>2?'green':'cement'
    return n>.75?'shale':'tread'
  })
  const r=b.room('switch',-1,4,6,4,{style:'hall',floor:'plates',roof:'rib',name:'Switch room',
    plan:{front:['tin','tin',door('service-door','Switch room'),'scrap']}})
  r.list([
    ['earth','dial-panel',3.74,1.36,{...narrow,...cool(),...use('Earth strap','A loose yellow copper braid dangles just above a puddle.','g-earth','Check')}],
    ['vent','chimney',4.9,1.21,roof()],['bus','relay-front',1.3,.95,low],
    ['arc','blast-line',3.21,2.29,flat]
  ])
  b.lay([
    ['winch','windlass',2.55,10.95,heavy],['pole','beam-stand',3.77,10.52,low],
    ['pool','spill',6.93,10.21,flat],['braid','cobalt-case',7.46,10.39,{...low,...cool(),landmark:'Submerged case',
      ...use('Submerged case','A toppled storage locker lies half-sunk in the puddle, just barely within reach.','g-salvage','Reach into')}],
    ['haul','tip-wagon',5.83,12.86,heavy],['track','track-stop',9.57,12.86,low],
    ['hit','wreck-cart',-2.71,6.87,heavy],['lamp','drive-light',-.61,9.11,{...light(),...narrow}],
    ['dry','ore-carrier',3.98,15.67,heavy]
  ])
  b.wall('bar',4.48,9.55,'v',['safety-v'])
  b.spawn(-5.6,11)
  b.resident('g-finch','Finch','Isolated watch','Jacket',9.21,6.69,'“The boss who handed me this rifle has been dead ten years. I’m still waiting on a second opinion before I clock off.”',{appearance:'C'})
  b.resident('g-flat','Flathead','Cable scavenger','Leather',2.07,16.19,'“Duck!”',{ai:'hostile',reach:4,...weapon('pistol',1,8,45),
    faction:'scavengers',xp:25,hp:21,dir:5})
  return b
}
