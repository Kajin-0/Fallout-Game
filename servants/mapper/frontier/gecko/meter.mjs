// Meter Row. The dray backs down the same white line as the valve crew.
// Control of the condensate is visible from the public road.
import {narrow,low,flat,lamp,light,roof,look,door,weapon,stock,use,talk,node,opt,leave,yes,no,flag,strut} from '../author.mjs'
import {ward,heavy,cool,reserve,way,shop,sale,job,settled,stage,result,open,all,any,claim,end} from '../settlement.mjs'

function firstPay(root){
  root.tokens.pin='Broken meter pawl'
  root.quests.baths={title:'The charge for steam',
    summary:'The public baths have gone dry, yet the freight wicket still charges people for every turn of the meter — even when no water comes out.',
    goals:[
      {text:'Step on the public foot tap outside the bathhouse fence and see if any water comes out.',done:yes('tap-dry')},
      {text:'Inspect the blue condensate collector beneath the tall condenser, north of the wash steps.',done:{claimed:'bad-count'}},
      {text:'Confront the freight wicket clerk and decide who gets the first water draw.',done:stage('baths','done')}
    ],endings:{
      wash:'The public bath tubs fill first. Two freight wagons leave without paying for rigged water, and the night shift offers the bath queue a dry place to sleep.',
      haul:'The freight wagons get two extra drums of water, and the wicket clerk pays you a cut out of the morning’s rigged charges.',
      common:'Half the morning water draw goes to the baths, and freight wagons queue at night — though late-shift workers now have to haul their own wash water home.'
    }}
  const invite={quest:job('baths'),note:'Test the brass foot tap outside the bathhouse, then follow the clicking sound to the blue collector under the condenser.'}
  talk(root,'g-beth','“I take real caps or a full bucket. That’s a company power chit — try washing your face under it.” She holds a damp slip up to the light; six weeks of plant steam have bled the ink.',[
    opt('What’s wrong with the tap? Why aren’t the baths running?',invite,'ask',stage('baths','new')),
    opt('Show me where the rigged meter is.',null,'ask',stage('baths')),
    opt('Where does all the condensate water go instead?',null,'water'),
    sale,leave()],{
    ask:end('“Step on the brass foot tap out front and keep your eye on the blue meter box under that tall condenser. It’ll tick up a charge like you just took a full bath.”'),
    water:end('“Down to The Harp saloon, for one. Go ask them what a glass of clean water costs — then ask what they’re actually paying a welder.”'),
    wash:node('“Grab a clean towel. And if anybody tries to tell you it’s a rental, send them right out here to me.”',sale,leave('Thanks.')),
    haul:node('She wrings a filthy yellow rag into a small boy’s hands and glares at you. “So, how much did the freight clerk pay you to sell us out?”',leave()),
    common:node('“My morning crowd smells clean as rain. You can smell my evening crowd coming a block away.”',sale,leave())
  },['wash','haul','common'].map(k=>open(result('baths',k),k)))
  talk(root,'g-tap','Your boot pushes the brass foot pedal down an inch. The dry spout wheezes air — and over in the yard, a blue meter box lets out a sharp mechanical tick.',[
    opt('Press the pedal again. Count the turns on the meter.',{...invite,set:{'tap-dry':true}},'tick',stage('baths','new')),
    opt('Count the dry turns on the rigged meter.',flag('tap-dry'),'tick',stage('baths')),
    leave('Take my foot off the pedal.')],{tick:end('Three loud ticks, and not a drop of water. Beneath the tall condenser to the north, the blue collector’s dial registers three buckets sold.'),
    wet:end('The brass toe plate is slick with runoff. Someone has scraped a shallow channel straight from the spout into the wash tubs.'),
    dust:end('The public taps sit bone dry. Someone painted an arrow pointing toward a freight hauler selling water by the bucket.')},
    [open(result('baths','haul'),'dust'),open(stage('baths','done'),'wet')])
  talk(root,'g-count','Behind the blue enamel cover sit two brass dials. One turns when water actually flows to the baths; the other advances every time someone steps on the dry foot pedal.',[
    opt('Hold the two needles apart. Pull out the bent meter tooth.',claim('bad-count',{tokens:{pin:1},xp:18}),'break',yes('tap-dry')),
    leave('Step back and check the foot tap by the bathhouse fence first.')],{
      break:end('One side of the bent pawl is green with water stains; the other side is bone dry. It’s been snagging the freight register on every single dry stroke. Show it to the clerk at the water wicket by the drums.'),
      after:end('The two meter needles finally turn independently — one for cash paid, and one for actual water delivered.')},[open({claimed:'bad-count'},'after')])
  const payout=(k,xp,extra)=>settled('baths',k,xp,{tokens:{pin:-1},...extra})
  talk(root,'g-wicket','“Both registers balance to the cap.” The freight clerk slides a heavy ledger away from the pass-through slot in the counter. Underneath the book, the stone ledge is soaked.',[
    opt('Push the bent pawl tooth through the counter slot. “Your meter’s rigged.”',null,'mouth',{tokens:{pin:1}}),
    opt('Why build a freight water wicket right next to the public baths?',null,'mouths'),leave()],{
    mouths:end('“This used to be a cooling tower. Twenty years ago the local women set wash tubs under the drip. Eight years ago the company put a toll booth on the tubs.”'),
    mouth:node('A wet fingertip traces the dry teeth of the broken pawl. “If we refund what we skimmed, those freight wagons leave half-empty. Or I can pay you what the drivers would’ve paid me.”',
      opt('Fill the public wash tubs first. Make the freight drivers wait.',payout('wash',68,{standing:{gecko:5,freight:-3},set:{'beds-safe':true}}),'wash'),
      opt('Two draws a day — baths at dawn, freight wagons after dark.',payout('common',56,{standing:{gecko:2},minutes:60}),'common',{any:[{skills:{speech:42}},{skills:{repair:35}}]}),
      opt('Pay me my cut and fill the freight drums instead.',payout('haul',31,{caps:39,standing:{gecko:-4,freight:4}}),'haul'),
      leave('I’ll ask around before deciding.')),
    wash:end('A woman is already hurrying down the steps with an armful of dry sheets. “Send the bath line over to The Harp — there’s dry room upstairs for them.”'),
    haul:end('He slides thirty-nine caps across the wet counter — one cap for every dry pedal stroke skimmed out of a worker’s pocket this morning.'),
    common:end('He flips the schedule board around. An hour later you’ve hammered out a nighttime water rate the wagon drivers can live with.')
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
    ...use('Blue collector','Two glass water gauges sit side by side — one fogged wet, the other bone dry.','g-count','Inspect')})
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
    ['towels','stool',.81,4.45,{...narrow,...look('Clean linen','Still rolled in neat dry stacks. Not a single wet towel in the room.')}],
    ['shelf','green-locker',.57,2.99,stock('Lost and found','A pocket cut neatly out of a pair of trousers; the rest of the pants went to the mender.',{bag:{soda:1}})]
  ])
  const hall=b.room('freight',7,6,6,5,{style:'hall',floor:'plates',roof:'rib',name:'Freight office',plan:{
    front:['shutter',door('frame','Freight desk'),'tin','patch'],left:['braced','braced','rust'],right:['rust','braced','braced']}})
  hall.list([
    ['stove','chimney',4.8,1.1,roof()],['rotor','duct-left',1.01,1.46,roof()],
    ['goods','bundled-crates',4.7,1.56,heavy],['line','racks',1.3,.81],
    ['desk','desk',1.38,2.83,{...low,...light()}],
    ['scales','register',.93,3.32,{...strut(41,15),scale:.7}],
    ['crate','slat-case',5.02,3.14,stock('Returned freight','Under a fresh coat of paint, the old shipping address still reads “Mercy.”',{bag:{mutatedFruit:1}})]
  ])
  const watch=b.room('riders',-3,18,4,4,{style:'tin',name:'Night post',roof:'metal-roof',floor:'cement',plan:{
    back:['tin',door('shutter-door','Duty room'),'tin'],front:['scrap','shutter'],right:['cross',door('door-return','Yard door'),'rust']}})
  watch.list([
    ['air','slat-vent',2.3,1.36,roof({scale:.86})],
    ['bed','bunk',1.16,3.02,low],['kit','shavings',.83,1.29,flat],['locker','case',3.2,3.3,
      stock('Escrow cash box','A chalk tally on the lid tracks the cut deducted from every freight wagon.',{caps:7},{lock:{level:38,hint:'The lock is worn smooth where the key goes in.'}})],
    ['lamp','radio',.58,2.24,{...light(),...narrow}]
  ])
  apparatus(b)
  b.lay([
    ['taps','foot-tap',1.63,11.52,{...narrow,...light(),landmark:'Baths',...use('Public foot tap','A shiny brass pedal with nothing but dry dust under the spout.','g-tap','Test')}],
    ['rag','blanket',.03,11.35,flat],['pails','bare-fountain',-2.22,11.49,narrow],
    ['near','town-light',-3.35,11.24,{...narrow,...light(.8,265)}],
    ['west-shed','handcart',-5.59,10.2,low],['broken','twins',-5.41,9.03,low],
    ['wicket','receipt',7.1,11.69,{...low,...light(),landmark:'Water wicket',...use('Water wicket','Four fingers tap impatiently through a narrow slot in the shutter.','g-wicket','Knock on')}],
    ['clean','drum',6.87,10.25],['second','drum',6.74,9.54],['third','drum',6.33,9.91],
    ['rope','hook',6.3,10.6,flat],
    ['corner','town-light',12.94,11.52,{...narrow,...cool(271)}],
    ['priors','three-cartons',13.7,9,low],['pallet','pallets',14.31,8.53,low],
    ['park','tanker',4.64,18.82,{...heavy,scale:1.23,slope:-.24,...look('Fresh water','The brass spigot is wrapped in a heavy chain, and the drain bolt carries a fresh wax seal.')}],
    ['drip','spill',3.64,19.53,flat],['driver','tyres',5.69,20.34,low],
    ['lit','street',2.2,17.4,{...narrow,...light(.81,278)}],['alarm','alarm-post',6.35,17.64,narrow],
    ['exit-post','way-board',-6.1,16.5,way('Pipeline road','The pipeline track leads back toward the Vault City scales.')],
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
  b.resident('g-ned','Ned Hooks','Return shift · ghoul','Peasant',3.2,8.7,'“I ran the pipe to that tank before this walkway ever saw paint. Used to come home sunburned pink from the rads. Now I haul my own wash water.”',{appearance:'D',dir:1})
  b.resident('g-peck','Peck','Wicket guard','Leather',5.59,11.42,'“Beth sells you bath water inside. My job is making sure nobody steals it for free out here.”',
    {ai:'guard',faction:'export',hp:37,...weapon('pistol',2,19,52)})
  b.resident('g-weld','Weld','Freight and iron','Jacket',8.55,7.62,'“Soda, lamp oil, scrap brass — bring me something I can weigh on a scale.”',
    {...shop(113,39,{ammo:7,wrench:1,shot:1,fmj223:5,flare:2,pistol:1}),appearance:'C'})
  b.resident('g-twist','Twist','Freight runner','PrimitiveFemale',14.41,11.81,'“The Harp saloon’s just east past the freight office. They’ll take a company pay chit at the bar, long as you weigh it down with a glass of clean water.”',{dir:4})
  b.resident('g-wheel','Lou','Tanker crew','Metal',3.44,17.67,'“These barrels? Six full drums of water — six weeks’ pay for a whole service crew, if you believe the company rate board.”',{appearance:'B',dir:4})
  b.resident('g-socks','Clean Socks','Sentry · ghoul','Peasant',-1.38,19.65,'“I could grab some sleep in five minutes flat if people would quit barging in here to check the shift clock.”',{dir:5})
  return b
}
