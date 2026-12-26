// Meter Row. The dray backs down the same white line as the valve crew.
// Control of the condensate is visible from the public road.
import {narrow,low,flat,lamp,light,roof,look,door,weapon,stock,use,talk,node,opt,leave,yes,no,flag,strut} from '../author.mjs'
import {ward,heavy,cool,reserve,way,shop,sale,job,settled,stage,result,open,all,any,claim,end} from '../settlement.mjs'

function firstPay(root){
  root.tokens.pin='Broken meter pawl'
  root.quests.baths={title:'The charge for steam',
    summary:'The baths are dry. The wicket charges for every turn, even when no water comes out.',
    goals:[
      {text:'At the bath fence, try the public foot tap.',done:yes('tap-dry')},
      {text:'Open the blue collector below the condenser, north of the steps.',done:{claimed:'bad-count'}},
      {text:'Decide who gets the first draw at the freight wicket.',done:stage('baths','done')}
    ],endings:{
      wash:'The laundry tubs fill first. Two wagons leave without paying for water. The shift offers the bath queue somewhere dry to sleep.',
      haul:'The freighters get two extra drums. The wicket pays you out of the first day’s double charge.',
      common:'Half the morning draw goes to the baths. The wagons queue at night. The people working the late shift have to carry water home.'
    }}
  const invite={quest:job('baths'),note:'Try the brass foot tap beside the bath. Follow the tick to the blue collector.'}
  talk(root,'g-beth','“I take money or I take a bucket. That’s a power chit. Try washing under it.” She holds one up. Six weeks of steam have made the lettering run.',[
    opt('What’s wrong with the tap?',invite,'ask',stage('baths','new')),
    opt('Show me where to look.',null,'ask',stage('baths')),
    opt('Where does the water go?',null,'water'),
    sale,leave()],{
    ask:end('“Stand on the foot tap out here. Watch the blue box at the bottom of that tall condenser. It’ll tick like you’ve had a bath.”'),
    water:end('“Harp, for one. Ask for a glass. Ask what it costs. Then ask what they pay a welder.”'),
    wash:node('“Take a towel. And if anyone tells you it’s a loan, send them out here.”',sale,leave('Thanks.')),
    haul:node('She wrings a yellow rag into a little boy’s hands. “How much did they give you?”',leave()),
    common:node('“My morning crowd smells lovely. You can smell my evening crowd first.”',sale,leave())
  },['wash','haul','common'].map(k=>open(result('baths',k),k)))
  talk(root,'g-tap','Your weight sinks the brass step an inch. The spout wheezes. In the yard a blue box gives a sharp tick.',[
    opt('Press it again. Count the turns.',{...invite,set:{'tap-dry':true}},'tick',stage('baths','new')),
    opt('Count the dry turns.',flag('tap-dry'),'tick',stage('baths')),
    leave('Take my foot off.')],{tick:end('Three ticks. No water. Under the tall condenser to the north, a blue collector shows three buckets sold.'),
    wet:end('The toe plate is slippery. Somebody has scraped a little channel to the tubs.'),
    dust:end('The taps are idle. A painted arrow directs you to a freighter with a bucket for sale.')},
    [open(result('baths','haul'),'dust'),open(stage('baths','done'),'wet')])
  talk(root,'g-count','On the blue enamel plate, two needles. One moves when the baths run. The other moves whenever somebody steps on the pedal.',[
    opt('Hold the needles apart. Pull out the bent tooth.',claim('bad-count',{tokens:{pin:1},xp:18}),'break',yes('tap-dry')),
    leave('Look for the foot tap at the bath fence.')],{
      break:end('One side is stained green from the water. The other side is dry. It has been catching the freight register on every stroke. Show it at the wicket by the drums.'),
      after:end('The hands turn independently. One for cash and one for water, at last.')},[open({claimed:'bad-count'},'after')])
  const payout=(k,xp,extra)=>settled('baths',k,xp,{tokens:{pin:-1},...extra})
  talk(root,'g-wicket','“Both registers come out even.” The clerk pushes a heavy ledger away from the hole in the counter. Underneath, the stone is wet.',[
    opt('Push the bent tooth into the hole.',null,'mouth',{tokens:{pin:1}}),
    opt('Why build the wicket here?',null,'mouths'),leave()],{
    mouths:end('“Used to be a cooling tower. Twenty years ago the women put tubs under it. Eight years ago we put a price on the tubs.”'),
    mouth:node('A wet fingertip follows the dry teeth. “If we pay for what we took, those trucks go light. Or I can pay you what they’d have paid me.”',
      opt('Fill the public tubs. Make the drivers wait.',payout('wash',68,{standing:{gecko:5,freight:-3},set:{'beds-safe':true}}),'wash'),
      opt('Two draws. Baths at dawn, wagons at dark.',payout('common',56,{standing:{gecko:2},minutes:60}),'common',{any:[{skills:{speech:42}},{skills:{repair:35}}]}),
      opt('Pay me. Fill the drums.',payout('haul',31,{caps:39,standing:{gecko:-4,freight:4}}),'haul'),
      leave('I’ll ask around.')),
    wash:end('A woman is already carrying an armful of dry sheets down the steps. “Send them to the Harp. There’s room upstairs.”'),
    haul:end('Thirty-nine caps. One for every dry turn that came out of a working pocket this morning.'),
    common:end('He turns over the hours board. An hour later you have the nighttime rate down to something the draymen will pay.')
  },['wash','haul','common'].map(k=>open(result('baths',k),k)))
}
function apparatus(b){
  // Raised radiator. Walk under the lip, collide with the two concrete
  // feet and low wall. Keep appurtenances on their own depth planes.
  const high=(y,depth,scale)=>({...strut(y,depth),bundle:'condensing-frame',scale})
  const deck=(id,id2,u,v,y,d,s,e)=>b.on('cooling-'+id,id2,u,v,{...high(y,d,s),...e})
  for(const [i,v] of [3.94,6.37].entries()){
    b.on('column-'+i,'lock-shaft',4,v,{...heavy,scale:1.65,foot:[22,12],bundle:'condensing-frame',behind:['cooling-head']})
    deck('brace-'+i,'up-brace',4,v,121,18,.88)
  }
  deck('bar','beam-v',4,5.17,139,31,1.48)
  deck('head','collector',4,5.16,165,47,1.27)
  deck('valve','alarm',4,4.51,340,55,.76,reserve(95))
  b.on('count','dial-panel',4.6,6.62,{...low,...cool(193,.51),landmark:'Condensate meter',
    ...use('Blue collector','Two glass gauges. One full, one dry.','g-count','Inspect')})
  b.on('elbow','standpipe',2.7,4.8,{...narrow,scale:1.2})
  b.on('throat','feed-bank',5.72,4.91,{...narrow,scale:1.11})
  for(let i=0;i<9;i++)b.on('lead-'+i,'feed-pipe',5.68+i,4.9,{...low,slope:-.25,foot:[51,12],scale:.9})
  b.on('end','turn-elbow',14.56,4.9,low)
}
export function meter(root,reg){
  const b=ward(root,reg,'gecko','meter','Gecko · Meter Row',3240,1824)
  root.routes.sites.gecko.map=b.m.id
  firstPay(root)
  b.wear(227487,(u,v,n)=>{
    if(v===12)return u>=0&&u<11?'cement':'gravel-lip'
    if(v===13||v===15)return n<.08?'chipped':'road'
    if(v===14)return n<.46?'road':'median'
    if(v===16)return u>=0&&u<5?'road':'edge'
    if(v>=5&&v<=11&&u>=-5&&u<=12)return n<.96?'cement':'wheel-dent'
    if(u>=3&&u<=7&&v>=17&&v<22)return n>.8?'grit':'tread'
    if(u<0&&u>-4&&v>17&&v<23)return 'shale'
    if(u<-5&&v===9)return 'tread'
    return n<.77?'loam':n<.92?'grit':'shale'
  })
  const tubs=b.room('bath',-3,5,5,6,{style:'tin',name:'Condensate baths',floor:'pavers',roof:'zinc',
    plan:{back:['scrap','patch','shutter'],front:['tin',door('shutter-door','Baths'),'scrap'],left:['rust','braced','braced','rust']}})
  tubs.list([
    ['water',reg.has('bound-storage-tank')?'bound-storage-tank':'standpipe',4,1,roof({scale:.74})],['grip','duct',1.23,1.21,roof()],
    ['first','shower',1,.92],['second','shower',2.32,.91],['waste','long-drain',1.5,1.7,flat],
    ['bath','bathtub',3.85,2.1,low],['basin','basin',4.25,3.89,{...narrow,...cool()}],
    ['towels','stool',.81,4.45,{...narrow,...look('Clean linen','Still in neat rolls. No wet towels anywhere.')}],
    ['shelf','green-locker',.57,2.99,stock('Lost and found','A pocket cut out of a pair of trousers. The rest went to the mender.',{bag:{soda:1}})]
  ])
  const hall=b.room('freight',7,6,6,5,{style:'hall',floor:'plates',roof:'rib',name:'Freight office',plan:{
    front:['shutter',door('frame','Freight desk'),'tin','patch'],left:['braced','braced','rust'],right:['rust','braced','braced']}})
  hall.list([
    ['stove','chimney',4.8,1.1,roof()],['rotor','duct-left',1.01,1.46,roof()],
    ['goods','bundled-crates',4.7,1.56,heavy],['line','racks',1.3,.81],
    ['desk','desk',1.38,2.83,{...low,...light()}],
    ['scales','register',.93,3.32,{...strut(41,15),scale:.7}],
    ['crate','slat-case',5.02,3.14,stock('Returned freight','The address under the new paint says Mercy.',{bag:{mutatedFruit:1}})]
  ])
  const watch=b.room('riders',-3,18,4,4,{style:'tin',name:'Night post',roof:'metal-roof',floor:'cement',plan:{
    back:['tin',door('shutter-door','Duty room'),'tin'],front:['scrap','shutter'],right:['cross',door('door-return','Yard door'),'rust']}})
  watch.list([
    ['air','slat-vent',2.3,1.36,roof({scale:.86})],
    ['bed','bunk',1.16,3.02,low],['kit','shavings',.83,1.29,flat],['locker','case',3.2,3.3,
      stock('Escrow cash box','A chalked deduction from every wagon.',{caps:7},{lock:{level:38,hint:'The lock is worn smooth where the key goes in.'}})],
    ['lamp','radio',.58,2.24,{...light(),...narrow}]
  ])
  apparatus(b)
  b.lay([
    ['taps','foot-tap',1.63,11.52,{...narrow,...light(),landmark:'Baths',...use('Public foot tap','A bright pedal. Dust under the spout.','g-tap','Test')}],
    ['rag','blanket',.03,11.35,flat],['pails','bare-fountain',-2.22,11.49,narrow],
    ['near','town-light',-3.35,11.24,{...narrow,...light(.8,265)}],
    ['west-shed','handcart',-5.59,10.2,low],['broken','twins',-5.41,9.03,low],
    ['wicket','receipt',7.1,11.69,{...low,...light(),landmark:'Water wicket',...use('Water wicket','Four fingers through a hole. Waiting.','g-wicket','Knock on')}],
    ['clean','drum',6.87,10.25],['second','drum',6.74,9.54],['third','drum',6.33,9.91],
    ['rope','hook',6.3,10.6,flat],
    ['corner','town-light',12.94,11.52,{...narrow,...cool(271)}],
    ['priors','three-cartons',13.7,9,low],['pallet','pallets',14.31,8.53,low],
    ['park','tanker',4.64,18.82,{...heavy,scale:1.23,slope:-.24,...look('Fresh water','The spigot has a chain on it. The bolt has a wax seal.')}],
    ['drip','spill',3.64,19.53,flat],['driver','tyres',5.69,20.34,low],
    ['lit','street',2.2,17.4,{...narrow,...light(.81,278)}],['alarm','alarm-post',6.35,17.64,narrow],
    ['exit-post','way-board',-6.1,16.5,way('Pipeline road','The line runs back to the city scales.')],
    ['heap','lumber',-7.5,18.75,heavy],['abandoned','burnt-frame',-9.56,22.41,heavy],
    ['branch','snag',1.4,23.17,narrow],['vacant','thorn',.75,22.75,flat],
    ['ruin','fallen-end',16,9.8],['branch-two','brush',15.62,9.41,flat],
    ['beck','hauler',-3.14,1.82,heavy],['pallets','pallets',-2.04,1.8,flat]
  ])
  b.wall('queue',-2.86,12.38,'u',['safety-u'])
  b.wall('lock',6,7.05,'v',['safety-v'])
  b.wall('posts',-7.75,17.22,'u',['rail','rail'])
  b.wall('perimeter',2.5,21.7,'u',['wire-corral','wire-corral','wire-corral'])
  b.spawn(.55,13.71)
  b.at('g-beth','Beth','Keeper of the baths','Vest',.9,11.77,'g-beth',{...shop(27,24,{healingPowder:3,soda:1}),dir:2})
  b.resident('g-ned','Ned Hooks','Return shift · ghoul','Peasant',3.2,8.7,'“I piped that tank before the walk got its first paint. Used to come home pink as a lobster. Now I bring my own water.”',{appearance:'D',dir:1})
  b.resident('g-peck','Peck','Wicket guard','Leather',5.59,11.42,'“She sells you the water in there. I keep you from getting it for free out here.”',
    {ai:'guard',faction:'export',hp:37,...weapon('pistol',2,19,52)})
  b.resident('g-weld','Weld','Freight and iron','Jacket',8.55,7.62,'“Soda, lamp oil, a little brass. Give me something I can weigh.”',
    {...shop(113,39,{ammo:7,wrench:1,shot:1,fmj223:5,flare:2,pistol:1}),appearance:'C'})
  b.resident('g-twist','Twist','Freight runner','PrimitiveFemale',14.41,11.81,'“The Harp is east, past the office. They’ll take a chit at the bar if you set a glass on top.”',{dir:4})
  b.resident('g-wheel','Lou','Tanker crew','Metal',3.44,17.67,'“These? Six whole barrels. Six weeks’ pay for a service gang, if you believe the board.”',{appearance:'B',dir:4})
  b.resident('g-socks','Clean Socks','Sentry · ghoul','Peasant',-1.38,19.65,'“I could sleep in minutes, if people would quit coming in to see the clock.”',{dir:5})
  return b
}
