// Six places off the paid lines. Everything here is a project record, from
// the sighting radius to the last conversation available on a return visit.
import {plot,register,mix,hash,flat,low,look,narrow,lamp,light,talk,use} from './author.mjs'
import {node,end,opt,open,yes,leave,claim,flag} from './lines.mjs'
import {way,heavy} from './settlement.mjs'

const post={...narrow,foot:[21,12]}
const boulder={...heavy,foot:[67,31]}
const scrub={...flat,scale:.76}
const blue=lamp(.78,'cool',172)
const act=(key,value,extra={})=>claim(key,{...flag(key,value),...extra})
const answer=(key,v,text)=>[open(yes(key,v),v),end(text)]
// Foot tracks follow each actual work site. The surface mix and extent
// attach to the layout, not to the player's campaign or order of arrival.
export function place(root,reg,id,title,x,y,radius,hint,ground){
  const b=register(root,plot(reg,'spur-'+id,title,1920,1120),id)
  const {m}=b
  root.routes.sites[id]={x,y,title,hint,hidden:true,find:true,map:m.id,radius}
  if(['shore','summit','fair'].includes(id))root.routes.sites[id].side='below'
  m.spawn=[5,16]
  const rng=mix(hash(id))
  m.banks={}
  const layers={
    salt:['salt','alkali','hardpan-crack','pitted-marl','crack'],
    ash:['spill','grit','scree','scree-path','quartz-sand'],
    trail:['lane','pebble-bed','rut','worn-pack-road'],
    dirt:['sand','loam','loam','beige-rut','settled'],
    grass:['meadow','wild-lawn','wild-lawn','paddock'],
    tilth:['field','backfill','stamped-grit','dark-loess'],
    fell:['stones','large-shingle','bedrock','hill-crest-stone']
  }
  b.paint((u,v,p)=>{
    const [name,...items]=layers[ground(p.x,p.y,u,v)]
    const k=items[Math.floor(rng()*items.length)]
    if(k!=='loam')m.banks[k]=[k==='paddock'?'stubble':name,name==='stones' ? .47:name==='meadow' ? .55:.72]
    return k
  })
  b.put('track','way-board',314,764,{...way('Track out','Your own prints are the only fresh ones.'),landmark:'Survey · F2'})
  const set=(...list)=>list.map(([proto,x,y,fields])=>b.put('set-'+m.objects.length,proto,x,y,fields))
  // Explicitly name both the action and the prop. Instance IDs outlive
  // the order of decoration, and identify the prop in the map inspector.
  const point=(key,proto,x,y,fields,title,desc,id,verb)=>b.put(key,proto,x,y,{...fields,...use(title,desc,id,verb)})
  return {b,set,point}
}

function party(root,reg){
  const {set,point}=place(root,reg,'party','Party Line',768,314,26,
    'Two rows of poles converge at an exchange on the salt. You can hear a bell even with the wind against you.',
    (x,y)=>Math.abs(888-x/4-y)<67?'trail':x+y/3>1140?'salt':y>455&&y<823?'ash':'salt')
  set(['ballasted-pole',1188,362,post],['bent-pole',1434,294,post],['short-pole',1612,245,post],
    ['short-pole',530,401,post],['ballasted-pole',685,481,post],['bent-pole',367,340,post],
    ['burnt-gear',937,498,{...heavy,...look('Two bus bars','One is stamped CITY ACCOUNTS. The other, fitted by hand, has a bird scratched on it.')}],
    ['engine-room-cables',878,536,flat],['splayed-salt-spines',1012,509,scrub],
    ['speaking-tube',1032,589,{...post,...look('Open horn','A cheap horn, pointed down the valley at the camps.')}],
    ['old-school-desk',1162,699,low],['ash-chair',1110,720,low],
    ['rock-cairn',586,936,low],['salt-bush',636,958,scrub],['stone-loop',1496,735,boulder],
    ['splayed-salt-spines',1575,754,scrub],['rock',350,513,boulder],['thorns',406,516,scrub])
  const key='valley-wire'
  const pair=answer(key,'public','Someone is teaching a boy to count the seconds between the flash and the thunder. He gets farther this time.')
  const pay=answer(key,'closed','A recorded voice says your call matters. Out by the horn, you can hear people putting their receivers down.')
  const id=talk(root,'spur-party','Half the calls are weather reports. Half are complaints about the weather reports. A girl on the line says, “Is it the office? We got hail coming. Put us on the big horn.”',[
    opt('Bridge the two rows of hooks. Let the camps hear.',act(key,'public',{minutes:12,xp:12,note:'The camps pass you the next watch’s weather.'}),'public'),
    opt('Cut out the camps. Empty the toll cup.',act(key,'closed',{caps:4,standing:{families:-1}}),'closed'),
    leave('Hang up.')
  ],{public:pair[1],closed:pay[1]},[pair[0],pay[0]])
  point('exchange','radio',805,566,{...low,...blue},'Crank exchange','A whole valley on two copper strips.',id,'Pick up')
}
function laundry(root,reg){
  const {set,point,b}=place(root,reg,'linen','The Hot Wash',816,182,23,
    'White threads hang off the old steam main. There is a row of taps and nobody in sight.',
    (x,y)=>Math.abs(x-y*.76-390)<135?'ash':Math.abs(y+x*.25-874)<54?'trail':'dirt')
  b.wall('line',2,1,'u',['wire-corral','wire-corral',1,'wire-corral'])
  set(['bound-storage-tank',1333,407,heavy],['gauge-post',1163,456,narrow],
    ['green-treatment-pump',1030,508,{...heavy,...blue}],['hose',940,580,flat],
    ['iron-grate',1010,651,flat],['iron-grate',1077,698,flat],
    ['school-linen-shelves',660,447,{...heavy,...look('Hospital linen','The rent paid for these sheets is stitched into every hem. The infirmary could have bought them six times over.')}],
    ['handcart',541,492,low],['sacks',611,513,low],
    ['steel-slat-barrier',1234,805,heavy],['steel-slat-barrier',1362,902,heavy],
    ['palm-stump',346,404,post],['thorns',390,439,scrub],['tread-junk',784,944,low],['thorn',1337,645,scrub])
  const id=talk(root,'spur-wash','The last charge in the accumulator would boil a basket of sheets or push one good blast through the return pipe. White scale is choking the pipe.',[
    opt('Boil the sheets and wrap the worst of the cuts. 25 min.',act('linen','clean',{heal:9,minutes:25}),'clean'),
    opt('Blow the scale into the settling pit. 40 min.',act('linen','clear',{standing:{gecko:2},minutes:40,xp:15}),'clear'),
    leave()
  ],{clean:end('The pink leaves the linen. The steam gauge settles on its stop.'),
    clear:end('A string of white plugs clatters into the pit. Someone in the distance whistles back through the main.')},
  [open(yes('linen','clean'),'clean'),open(yes('linen','clear'),'clear')])
  point('boiler','pilot-valve',791,583,narrow,'Laundry return','A bar of soap holds the spring open.',id,'Turn')
}
function swimmer(root,reg){
  const {set,point}=place(root,reg,'shore','High Water',555,114,22,
    'A lifeguard’s post and the remains of a municipal beach, a mile above the present shoreline.',
    (x,y)=>Math.sin(y/104)*63+x<650?'dirt':x-y*.34>901?'salt':'ash')
  set(['access-stairs',1070,510,{...heavy,...look('Aluminium stair','The rest of the high board went to somebody’s roof.')}],
    ['pier-anchor',1319,627,post],['pier-anchor',1473,585,post],['pier-anchor',1627,553,post],
    ['torn-tree',471,476,post],['thorns',419,477,scrub],['splayed-salt-spines',1514,818,scrub],
    ['yellow-board',1173,568,{...post,...look('Depth warning','NO DIVING. The paint has been renewed this year.')}],
    ['hall-bench',820,423,low],['exposed-bones',1025,843,{...flat,...look('Sunbather','A long time in the sun. The pale line where a watch used to be goes right round the wrist bone.')}],
    ['bench',600,509,low],['green-reeds',1500,393,scrub],['bare-fountain',419,921,heavy],
    ['stone-loop',1420,916,boulder],['rock-cairn',1380,875,low])
  const id=talk(root,'spur-beach','The brass whistle is still chained to the chair. Someone has polished the mouthpiece. There is no water for a mile.',[
    opt('Blow once.',flag('pool-call'),'far'),leave('Keep quiet.')
  ],{far:node('One clear note comes back from the salt. Then two quick ones. A rescue signal.',opt('Answer twice.',act('pool-bell',true,{minutes:6,xp:8}),'done'),leave()),
    done:end('A cough. Someone laughing a long way off. By the time the echo dies the far bank looks empty again.')},
  [open(yes('pool-bell'),'done'),open(yes('pool-call'),'far')])
  point('guard','ash-chair',821,605,{...narrow,scale:1.17},'Lifeguard’s chair','Somebody tied a length of bright cord to the back.',id,'Search')
}
function scion(root,reg){
  const {b,set,point}=place(root,reg,'pear','Four-Name Pear',411,112,23,
    'A crooked row of trees forks in the middle of a pasture. Four farm tracks end at the fork.',
    (x,y,u,v)=>Math.abs(x-935)<98||Math.abs(y-673)<70?'trail':v<4||v>=9?'grass':'tilth')
  b.wall('shelter',0,1,'u',['wire-corral','wire-corral',1,'wire-corral'])
  set(['orchard',402,513,post],['orchard',575,467,post],['orchard',740,427,post],
    ['potting-bed',1214,431,low],['potting-bed',1345,400,low],['green-reeds',1329,398,scrub],
    ['garden-tree',1571,627,post],['handcart',1239,777,low],['sacks',1180,812,low],
    ['garden-tree',402,930,post],['orchard',654,872,post],['orchard',851,817,post],
    ['shirt-pole',1418,358,post],['split-wood',354,454,low],['brush',1076,727,scrub])
  const id=talk(root,'spur-pear','Each branch is a different pear. Four families have tied their names around the trunk. A strip of bark is peeling off under the wire.',[
    opt('Take a fruit before the birds do.',act('pear','fruit',{bag:{mutatedFruit:1}}),'fruit'),
    opt('Cut the wire. Tie all four names on the fence. 18 min.',act('pear','loose',{standing:{modoc:2},xp:10,minutes:18}),'loose'),
    leave()
  ],{fruit:end('Hard as a boot heel. You think it will travel well.'),
    loose:end('The bark rolls back. A fifth name is cut into the wood, very small.')},
    [open(yes('pear','loose'),'loose'),open(yes('pear','fruit'),'fruit')])
  point('trunk','garden-tree',919,567,{...post,scale:1.36},'Banded pear','Copper shines between the branches.',id,'Look up')
}
function pass(root,reg){
  const {set,point}=place(root,reg,'summit','Wind School',309,303,26,
    'Stone benches face a battered school desk high above the old stock trail.',
    (x,y)=>Math.abs(y+x/4-882)<91?'trail':x>1290||x<471||y<377?'fell':'ash')
  set(['cone-rock',458,396,boulder],['juniper',397,449,post],['rock',1262,399,boulder],
    ['rock',1423,374,boulder],['torn-tree',1407,406,post],['rock',607,894,boulder],
    ['stones',676,932,low],['rock-cairn',1405,738,low],['stones',935,390,flat],
    ['worn-chair',1108,391,low],['bench',619,517,low],['bench',704,580,low],['hall-bench',774,645,low],
    ['grey-tree',1135,845,post],['dry-plant',1160,869,scrub])
  const drill=talk(root,'spur-copy','Someone has cut four little pictures into the edge of a desk. A hare, a snake, a wagon, a man. Over and over until the tracks look right.',[
    opt('Copy the tracks into the dust.',{...flag('boot-print'),minutes:6},'found'),leave()
  ],{found:end('One row breaks from the pattern. Even the faint brahmin tracks stop eight feet short of the wagon.')},[open(yes('boot-print'),'found')])
  point('copy','old-school-desk',785,479,low,'Practice desk','Feet have worn two deep scoops into the seat rail.',drill,'Study')
  const answer=talk(root,'spur-blackboard','The slate asks a question in chalk. “Find the coach that never came up here.” Below it is a rough map of a pass. Three tracks run down to a carriage.',[
    opt('No hoofprints under the wagon.',act('school',true,{xp:12}),'learned',yes('boot-print')),
    opt('Turn the slate over.',undefined,'hint'),leave()
  ],{hint:end('A small, firm hand has written “Go sit at your desk. Try again.”'),
    learned:end('Your thumb catches a string. The carriage slides into place over a rock just the right shape for an ambush. The lesson ends with a little skull.')},
    [open(yes('school'),'learned')])
  point('slate','desk',1022,490,low,'Instructor’s slate','A map of the switchbacks is nailed to the top.',answer,'Read')
}
function fair(root,reg){
  const {b,set,point}=place(root,reg,'fair','The Heavyweight',214,393,28,
    'An abandoned fair on the edge of a grain field. A rusted press still guards the prize booth.',
    (x,y)=>x<400||x>1400?'grass':y>390&&y<870?'dirt':'tilth')
  b.wall('ring',2,0,'u',['wire-corral','wire-corral',1,'wire-corral'])
  set(['armoured-ticket-booth',685,446,heavy],['ballasted-pole',577,500,post],
    ['yellow-board',776,419,post],['sacks',1040,325,low],['sacks',1111,318,low],
    ['tree',327,532,post],['garden-tree',1542,502,post],['rock',1493,929,boulder],
    ['camp-coals',549,848,flat],['split-wood',616,835,low],['bench',722,876,low],
    ['handcart',1265,791,low],['sunk-wheel',1331,842,low],['dry-plant',373,874,scrub],
    ['call-bell-standard',1199,535,{...post,...look('Prize gong','The striker wire runs back into the ticket booth.')}])
  const prize=act('bell-win','ring',{xp:10,caps:3,minutes:4})
  const id=talk(root,'spur-ring','Hit the plate and ring the bell to win a purse. The real mallet is missing. Someone has left a pump handle.',[
    {label:'Swing for the bell.',test:{stats:{strength:7}},next:'ring',fail:'sting',apply:prize},
    opt('Trace the wire back to the booth.',undefined,'crooked'),leave()
  ],{ring:end('Three caps and a dead moth fall into the tray. The moth is the bigger one.'),
    sting:end('The plate hardly moves. You get a nice clear ringing in both elbows.','Put the handle down.'),
    crooked:node('A wire under the counter leads straight to the coin chute. There’s a boot-shaped dent on the pedal.',
      opt('Stand on it.',prize,'ring'),leave('Leave it for the next sucker.'))},
    [open(yes('bell-win','ring'),'ring')])
  point('plate','relay-press',939,605,{...heavy,...light(.6),scale:1.15},'Test your strength','Flaked gold paint. The only unbroken game on the lot.',id,'Play')
}

export function sidings(root,reg){
  for(const build of [party,laundry,swimmer,scion,pass,fair])build(root,reg)
}
