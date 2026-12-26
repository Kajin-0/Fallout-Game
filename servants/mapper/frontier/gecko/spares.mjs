import {narrow,low,flat,light,roof,look,door,weapon,use,talk,node,opt,leave,yes,no,flag,stock} from '../author.mjs'
import {ward,heavy,cool,reserve,stage,workSite,settled,open,all,any,none,claim,end} from '../settlement.mjs'

export function pact(root){
  root.tokens.seat='Zirconium gasket · fourth flange'
  root.quests.pact={title:'The Gecko Reactor Pact',summary:'The fourth flange is weeping. The old ring will last one more winter if somebody stays on shift.',
    goals:[
      {text:'Sign on at the repair cart in the return yard.',done:yes('work-pact')},
      {text:'Get the ring. Buy from the desk or follow the service rail to Sierra Fringe.',done:yes('g-source-set')},
      {text:'After the pressure falls, name the keeper of the switch on the shift board in the turbine hall.',done:yes('g-staff')},
      {text:'Seat the new ring on the fourth flange in the hall.',done:yes('g-pact')}],
    endings:{fringe:'New ring, cut in by the relief crew. They ask for danger money.',
      clinic:'Vault 8 gets uninterrupted clinic current. The houses go without while they operate.',
      arms:'The electricity flows. So do the guns through the concession at the front gate.'}}
  const supply=(id,more={})=>claim('g-seat',{tokens:{seat:1},set:{'g-source':id,'g-source-set':true},...more})
  talk(root,'g-cart','The old ring flakes away like burnt toast. Somebody has wrapped the flakes in a white cloth and put a price on them. “We can stuff the gap until spring. Or do a proper job.”',[
    opt('Sign on. Three days including local haulage.',workSite('pact',3),'desk'),leave()],{
    desk:node('A freight clerk leans over the repair cart. “Troy has a spare if Marsh owes you. Sylvia takes money. Or try your luck down at Sierra Fringe. Live current in the water.”',
      opt('Give Vault 8 first call for the clinic.',supply('clinic'),'clinic',yes('g-medical')),
      opt('Pay Sylvia $72 and concede an armed stall.',supply('arms',{caps:-72}),'arms'),
      leave('Try the rail on the south side of the yard.')),
    clinic:end('“The houses go second. Ask them how long a man takes to die on a table.” The clerk passes over an oilskin roll.'),
    arms:end('A man starts to measure the gate for a gun locker. You get your roll.'),
    after:end('Fit the new ring on the fourth flange in control, on the floor below the turbines. Elect a shift first.'),
    out:end('The old ring is in a case on the repair cart. A boy bets you can bend it with your fingers.')},
    [open(yes('g-pact'),'out'),open(yes('g-source-set'),'after'),open(stage('pact'),'desk')])
  const how={fringe:'Send it up. Charge the shift for the danger money.',clinic:'Send it up. The phone at surgery starts to ring.',arms:'Send it up. A man at the gate racks a rifle.'}
  const choices=Object.entries(how).map(([k,line])=>opt(line,settled('pact',k,148,{
    tokens:{seat:-1},set:{'g-pact':true,'g-out':false}}),'set',yes('g-source',k)))
  talk(root,'g-flange','The new ring catches the first thread. The shift needs someone with a name and a finger on the stop. Whoever you left on the trip board has the right to use it.',[
    ...choices,leave('Pull it off.')],{
    leak:end('Hold white cloth against the joint. It turns brown inside a minute. Ask about new rings at the repair cart in the return yard.'),
    wait:end('There’s still pressure in the lock or nobody at the switch. Settle B, then staff the shift board by the door.'),
    set:end('The relief crew watch the gauge for a full turn of the needle. Then they all start shouting at once. The turbine carries the load.')},
    [open(yes('g-pact'),'set'),open(no('g-source-set'),'leak'),open(any(no('g-letter'),no('g-staff')),'wait')])
  talk(root,'g-earth','A copper braid hangs loose from a scorched plug. Across the floor the flooded bay hums. A dry rail runs south of the haulage winch.',[
    opt('Tie the braid down. [Repair 42]',flag('g-earth'),'down',{skills:{repair:42}}),
    opt('Wedge a wrench across the jaws.',{bag:{wrench:-1},set:{'g-earth':true}},'down'),leave()],{
    down:end('The hum stops. Somewhere in the dark the locks fall loose.')},[open(yes('g-earth'),'down')])
  talk(root,'g-salvage','A sliver of clean metal peeks out above the water line. The pole in your hand is a little too short.',[
    opt('Fish it out safely.',supply('fringe'),'dry',yes('g-earth')),
    opt('Risk a burn. Lose 14 HP.',supply('fringe',{harm:14}),'hot',no('g-earth')),leave('Look for an earth strap.')],{
    wait:end('Zirconium service ring. Sign for the repair shift at the cart back in the return yard.'),
    dry:end('A kit, double wrapped. The return address has washed away. Take it back to the turbine hall.'),
    hot:end('It feels like an animal has bitten you on both wrists. But you have the ring.'),
    spent:end('The other rings were stored wet. None will hold.')},[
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
    ['earth','dial-panel',3.74,1.36,{...narrow,...cool(),...use('Earth strap','A yellow braid hangs towards a puddle.','g-earth','Check')}],
    ['vent','chimney',4.9,1.21,roof()],['bus','relay-front',1.3,.95,low],
    ['arc','blast-line',3.21,2.29,flat]
  ])
  b.lay([
    ['winch','windlass',2.55,10.95,heavy],['pole','beam-stand',3.77,10.52,low],
    ['pool','spill',6.93,10.21,flat],['braid','cobalt-case',7.46,10.39,{...low,...cool(),landmark:'Submerged case',
      ...use('Submerged case','A locker on its back. Almost in reach.','g-salvage','Reach into')}],
    ['haul','tip-wagon',5.83,12.86,heavy],['track','track-stop',9.57,12.86,low],
    ['hit','wreck-cart',-2.71,6.87,heavy],['lamp','drive-light',-.61,9.11,{...light(),...narrow}],
    ['dry','ore-carrier',3.98,15.67,heavy]
  ])
  b.wall('bar',4.48,9.55,'v',['safety-v'])
  b.spawn(-5.6,11)
  b.resident('g-finch','Finch','Isolated watch','Jacket',9.21,6.69,'“The man who gave me a rifle has been dead ten years. I’m waiting for a second opinion.”',{appearance:'C'})
  b.resident('g-flat','Flathead','Cable scavenger','Leather',2.07,16.19,'“Duck.”',{ai:'hostile',reach:4,...weapon('pistol',1,8,45),
    faction:'scavengers',xp:25,hp:21,dir:5})
  return b
}
