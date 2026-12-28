// Abandoned settlements, not new quest hubs. There is no line, ferry
// or rumour to them. Each can be left as found. The extra choice at the
// machine is knowledge acquired in another house on the same street.
import {quarter,shade,bulk,bar,desk,bulb} from './plans.mjs'
import {flat,low,talk,use} from '../author.mjs'
import {claim,opt,yes,open,leave,end} from '../lines.mjs'
import {way} from '../settlement.mjs'
import {ensure} from '../../project.mjs'

const tree={...shade,foot:[42,22]}
const lid={...low,foot:[44,24]}
export const missingPlaces=[
  ['coldmill','Cold Mill',88,285,'Three dead chimneys under a double row of fir trees.'],
  ['oldrung','Old Rung',360,269,'A ladder on the lip of a bowl of shale. The ladder is lying down.'],
  ['nesting','The Nests',260,29,'Green boards tucked in between the trunks and a stove pipe set high in a fork.'],
  ['nettle','Nettle Flat',500,265,'Red mud dried on the upper halves of all the windows.'],
  ['spoonful','Five Stoves',577,451,'Five trails of white across the salt. All lead to the same little row of houses.'],
  ['ironfold','Iron Fold',827,59,'Bright sparks on the ridge. A coil of copper still catches the wind.']
]

function waystation(root,reg,spec,street){
  const [id,title,x,y,hint]=spec
  ensure(!Object.hasOwn(root.routes.sites,id),'Duplicate post '+id)
  const {lane}=quarter(root,reg,id)
  const b=lane('vacant-'+id,title,street)
  root.routes.sites[id]={x,y,title,hint,map:b.m.id,hidden:true,find:true,radius:17}
  if(id==='nesting'||id==='ironfold')root.routes.sites[id].side='below'
  b.trace=(clue,task,tryIt,useIt,show,start,marker)=>{
    const [src,subject,desc,handle,discover]=clue
    const key='trace-'+id,cmd='leave-'+id
    const learn=talk(root,key,desc,[opt(handle,claim(key,{set:{[key]:true}}),'read'),leave()],
      {read:end(discover)},[open(yes(key),'read')])
    Object.assign(b.get(src),use(subject,desc,learn,'Examine'))
    const [mechanism,line]=task
    const reply=([label,words,effect],name,when)=>opt(label,claim(cmd,
      {...effect,set:{[cmd]:name,[cmd+'-'+name]:true}}),name,when)
    const action=talk(root,cmd,line,[reply(tryIt,'alone'),reply(useIt,'together',yes(key)),leave('Leave it as it is.')],
      {alone:end(tryIt[1]),together:end(useIt[1])},[open(yes(cmd,'alone'),'alone'),open(yes(cmd,'together'),'together')])
    const o=b.get('focus')
    Object.assign(o,use(mechanism,line,action))
    for(const [index,[piece,dx,dy,settings]] of show.entries()){
      b.put('after-'+index,piece,o.x+dx,o.y+dy,{...flat,effectFlag:cmd+'-'+(index?'together':'alone'),...settings})
    }
    b.on('trail','right-board',...marker,way('Out of town','Foot tracks in your own size. The way back to open country.'))
    b.finish(...start)
  }
  return b
}

export function missing(root,reg){
  const town=(n,street)=>waystation(root,reg,missingPlaces[n],street)
  const m=town(0,{surface:'gravel',via:'west',cross:5,half:2})
  m.block('fore','lodge',-3,5)
  m.block('mill','winder',8,6)
  m.block('lower','bolt',-5,16)
  m.wall('shelter',8,17,'u',['boards','boards','shutter','boards'])
  m.furnish([
    ['flue','bent-mast',10.67,16.71,shade],['ash','coal',8.89,17.46,lid],
    ['focus','impeller',6.91,9.16,bulk],['back','pipe',5.97,8.48,bar],['ice','spill',6.26,9.48,flat],
    ['run','lumber',.49,14.91,desk,'Cants','The last log was milled into a long narrow plank. Too thin to bear a man.'],
    ['run-two','pallets',-.91,15.15,bulk],['bank','grey-tree',1.51,9.24,tree],
    ['stump','palm-stump',3.09,7.51,lid],['hole','ground-crack',4.45,6.11,flat],
    ['pine','tree',7.5,18,tree],['pine-b','tree',5.97,18.79,tree],['hedge','juniper',6.8,19.13,tree]])
  m.story('lower-fire','Cookpot','Sawdust. The grain at the bottom smells of pitch.')
  m.lamp('roof',9.55,16.02,'bent-lantern')
  m.trace(['fore-meal','Plank table','A stranger could sit down between every two plates.','Look at the edges.',
    'Two-inch notches. A plank would slide straight in here. Someone has made a bench of the table.'],
    ['Ice wheel','The teeth are in good order. There’s a slot in the end for a handle.'],
    ['Turn the blade by hand.','It takes off a little skin and cuts a fine white line across the empty trough.',{harm:1}],
    ['Put the long board through the table. Turn from the other side.','Water rises to the top of a cut in the trough. It takes an old bandage over the edge, then a second one.',{xp:24,minutes:14}],
    [['shavings',28,7],['spill',52,21]],[2.47,12.48],[-3.37,10.33])

  const l=town(1,{surface:'ore',via:'east',main:11,cross:4})
  l.block('rent','bunkhouse',7,15)
  l.get('rent-bed').x+=20
  l.block('office','assay',-5,5)
  l.block('drain','spring',9,5)
  l.wall('crater',-6,14,'u',['rail','rail',1,'rail'])
  l.wall('fall',1,16.93,'v',['safety-v','safety-v'])
  l.furnish([
    ['focus','ladder',.34,14.65,bar],['down','stair-hole',-.81,14.67,lid,'Footings','Fresh little prints stop at the bottom. A cat turns back here every week.'],
    ['earth','mounds',-3.05,15.27,flat],['pit','mine-rubble-fan',-2.05,17.78,bulk],
    ['block','rock',3.22,17.31,bulk],['tooth','cone-rock',1.06,7.24,tree],['rim','stones',1.33,8.19,flat],
    ['bare','crow-rock',5.81,7.59,lid],['iron','barrier-block',8.69,10.28,bulk],
    ['light','square-lamp',6.46,16.94,bulb(.47)]])
  l.story('drain-valve','White powder','There are crystals under every seal. They taste like aspirin.')
  l.trace(['office-lamp','Lamp cradle','One place too many for the bunks across the street.','Take a look at the low shelf.',
    'The spare place is open underneath. A black mark leads up, over the edge and out in the direction of the ladder.'],
    ['Bucket ladder','It won’t reach the floor. There’s a clump of hair on the lowest rung.'],
    ['Drop it in.','It hits a ledge three feet down. The echoes make a flock of birds fly out of the pumphouse.',{minutes:1}],
    ['Hook the low end over the cradle lip. 20 min.','The ladder is a bridge. Beneath the last lamp there’s a place for someone to sleep. The cat has left a little pile of presents.',{minutes:20,xp:19}],
    [['stones',-33,-9],['bucket-lid',22,-4]],[4,16], [5.86,18.31])

  const f=town(2,{surface:'pasture',cross:6,spur:'south',main:13})
  f.block('family','casal',-4,7)
  f.block('sick','croft',9,6)
  f.block('depot','seed',-4,15)
  f.furnish([
    ['focus','hitch',2.51,9.07,desk],['far','tree',4.41,7.16,tree],['belt','hose',3.72,8.1,flat],
    ['oak','tree',7.12,6.51,tree,'Oak','Three boards nailed high enough to miss the winter snow. A stove pipe leans against a heavy branch.'],
    ['flue','vent-stack',7.72,6,shade],['bare','snag',-1.95,5.14,tree],['roots','mounds',1.46,10.22,flat],
    ['low','juniper',8.52,17.81,tree],['dead','grey-tree',10.26,17.68,tree],['swale','potting-bed',11.2,16.64,bulk],
    ['stack','sacks',2.93,16.33,desk],['glass','oil-light',2.34,15.62,bulb(.47)]])
  f.story('sick-bed','Mattress','A whole row of tiny holes stuffed tight with pine needles.')
  f.trace(['family-chest','Blanket chest','It’s full of round pieces of cut felt.','Lift out the lot.',
    'Under the felt is a little wooden slingshot, made to fit a fork in the hitching rail.'],
    ['Hitching rail','A black twig sticks out of one of the little houses up in the branches.'],
    ['Knock a boot on the rail.','A handful of old seeds rains down on you. Nothing stirs.'],
    ['Shoot a felt disc up into the fork.','A single clear note. A dozen slips of wood beat together in the branches. Someone draws a curtain, or the wind does.',{minutes:5,xp:13}],
    [['shavings',-13,4],['split-wood',27,17,{scale:.72}]],[2.03,13.4],[.42,11.82])

  const n=town(3,{surface:'gravel',via:'east',main:14,cross:3})
  n.block('row','croft',-5,6)
  n.block('fire','mess',7,6)
  n.block('old','bolt',9,16)
  n.wall('levee',-4,16.98,'u',['rail','rail','rail',2,'rail'])
  n.wall('line',7,1.07,'v',['boards-end','boards-end'])
  n.furnish([
    ['focus','sluice-tube',6.12,15.66,desk],['wet','spill',6.01,14.63,flat],['bar','turn-elbow',5.22,16.94,bar],
    ['earth','ground-crack',6.97,16.39,flat],['earth-two','earth-line',.27,11.08,lid],
    ['cart','wreck-cart',2.07,8.5,bulk,'Road cart','Red clay inside the hubs. There’s a knot of weeds halfway up the whip.'],
    ['wheel','tyre',.39,8.9,lid],['g','wooden-stool',2.58,16.17,low],
    ['dry','dead-well',6.77,8.23,bulk],['thorns','green-reeds',5.93,8.75,flat]])
  n.lamp('last',7.88,16.61)
  n.story('row-spade','Empty box','The bottom is coated in mud. There are pencil figures for a boat on the inside of the lid.')
  n.trace(['fire-sink','Mud line','Only the bottom of the sink is really clean.','Run a finger around the edge.',
    'The sink comes away from the wall. A weight on a wire goes through a hole in the back.'],
    ['Head gate','A pair of wire loops, one above the other. The top one goes up to the kitchens.'],
    ['Free the low loop.','A trickle comes clear. Somebody will find drinkable water here for an hour or two.',{minutes:5}],
    ['Run the weight down to the low loop. 25 min.','Something in the mud coughs and turns over. By the time it stops coughing the ditch is running clear.',{xp:26,minutes:25}],
    [['spill',-42,7],['green-reeds',-51,14]],[3.23,19.4],[2.64,21])

  const s=town(4,{surface:'ash',main:12,half:2,spur:'north'})
  s.block('dine','draught',-4,5)
  s.block('side','lodgings',6,6)
  s.block('house','casal',11,6)
  s.block('stall','grocer',-4,15)
  s.get('side-basin').x+=5
  s.get('stall-bins').x-=5
  s.block('cot','bolt',9,15)
  for(let i=0;i<5;i++)s.on('bed-'+i,'mounds',2.83+.86*i,16-.4*i,flat)
  s.furnish([
    ['focus','register',2.45,13.76,desk],['meal','bottles',2.34,14.29,lid],
    ['f','pot-stove',1.51,14.8,bulb(.46)],['boil','black-pot',1.76,14.91,flat],
    ['b','old-back',2.99,9.77,bar,'Bench','Two greasy spots, one at each end. There are no other seats in the street.'],
    ['lost','shavings',3.55,10.05,flat],['pile','tapped-barrel',7.25,15.95,bulk],
    ['post','snag',6.61,18.11,tree],['r','split-wood',7.25,17.94,low]])
  s.story('stall-jars','Canning shelf','Two rows of salt. On the left in slim glass jars. On the right in paper cones.')
  s.trace(['dine-bar','Counter','A line of holes at the far end. A blind man could follow them to the other side.','Try the holes with two fingers.',
    'Five and two. Five and two. The same numbers are scratched around the lock on the street till.'],
    ['Street till','Five colored stops and a pair of white buttons. There’s salt in the open drawer.'],
    ['Ease out the top tray.','A little wind gets underneath the salt. The five trails go white again.',{minutes:1}],
    ['Hold down five stops. Press the white buttons together.','Five bells ring in five kitchens. The drawer underneath opens. Two servings, still in the greaseproof wrappers.',{bag:{meatJerky:2}}],
    [['shavings',15,7],['lunch',41,3]],[6.95,12.7],[10.68,11.42])

  const t=town(5,{surface:'ore',main:11,spur:'south',cross:5})
  t.block('ore','winder',-4,5)
  t.block('top','spring',9,4)
  t.block('school','chapel',-4,15)
  t.wall('wire',8,14.36,'u',['safety-u','safety-u',1,'safety-u'])
  t.wall('end',8,14.36,'v',['safety-v','safety-v'])
  t.furnish([
    ['focus','bent-mast',9.17,16.57,tree],['line','reel',10.85,15.89,desk],
    ['flash','flow-light',9.92,16.53,bulb(.71)],['spare','iron-straps',8.52,17.87,flat],
    ['peak','cone-rock',3.41,6.23,bulk,'Weather stone','Fine clear beads on the side nearest the wire. The rock is warm.'],
    ['rib','cobble-bank',4.72,6.65,bar],['cut','ground-crack',6.25,6.34,flat],['ledge','rock',7.71,6.19,bulk],
    ['pallets','pallets',2.55,14.63,bulk],['wheels','iron-hub',3.16,14.22,lid]])
  t.story('ore-bobbin','End roll','A lot of very fine copper laid on in a hurry. A broken needle in the middle.')
  t.trace(['school-lectern','Music rest','Two notches and a long black burn.','Put the loose strut back into the notch.',
    'You can move the strut with your knee. A wire runs up the wall and out into the street.'],
    ['Wireless mast','When the wire blows against the frame a small spark leaps the gap.'],
    ['Break off a length of wire.','The sparks stop. Somewhere behind you a door swings shut on its own.',{minutes:4}],
    ['Put the wire back in the groove. Work the strut. 15 min.','The clatter of the contact echoes all the way up the ridge. At the third beat the bell in the little school rings.',{minutes:15,xp:15}],
    [['shavings',5,12],['iron-hub',31,3,{scale:.57}]],[4.67,18.7],[3.12,20.33])
}
