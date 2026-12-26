// A small authored pattern book for a CLI example, baked into ordinary,
// editable project records. The campaign never generates a major settlement.
import * as W from './world.mjs'
import * as X from './project.mjs'
import * as B from './construction.mjs'
import {gradeRoad,fit} from './fit-out.mjs'
import {link,talk,use,low,flat,mix,hash,stock,look,narrow,lamp,node,opt,leave,flag,yes} from './frontier/author.mjs'
import {ward,shop} from './frontier/settlement.mjs'

const lit=lamp(.62,'honey',146,{backup:true})
const hearth={...lit,...low}
const pot=['pot-stove',.75,2.38,hearth]
const acres={
  stable:[['hitch',.81,.87],['team-ox',3.43,1.76],['sacks',.65,2.87]],
  saw:[['tool-bench',1.55,.75],['split-wood',4,.91],['toolchest',4,2.6,stock('Mill files','All hung up by length, down to the worn-out ones.')]],
  granary:[['hopper',1,.92],['sacks',3.82,.73],['stock',1.18,2.42],['sacks',4.08,2.57]],
  nursery:[['potting-bed',1.21,.94],['potting-bed',3.74,1.08],['prep-table',1.12,2.47,low]],
  pump:[['standpipe',.79,.74,narrow],['intake-elbow',2.25,.73,low],['full-pump',3.57,.74,low],['plow',4.26,2.3,flat]]
}
const homes=[
  [['campbed',1.04,.95,low],['sacks',.68,2.61],['back-cabinet',3.26,.66],['pot-stove',3.2,2.1,hearth]],
  [['mattress',2.99,1.06,low],['trunk',3,2.5,{container:true}],['kitchen',1,.61,low],pot],
  [['twin-beds-u',1.12,.86,low],['pot-stove',3.01,.92,hearth],['stool',2.98,2.1,low],['trunk',.79,2.28,{container:true}]]
]
// Public landing, then the common gardens, then dry storage and the bull.
// Every voice and worksite stays put when the seed changes the town plan.
const neighbors={
  circle:[
    ['molly','Molly','Cook','Vest',7.5,8.43,'There’s a fly in your soup. I put it there. That’s how I know it’s yours.',shop(45,28,{meatJerky:2,iguanaOnAStick:3,beer:2})],
    ['loop','Loop','Harness maker','Jacket',-.61,8.32,'If it’s leather I can fit it. If it’s family I can’t.',shop(57,27,{tool:1,wrench:1,rope:2})],
    ['cotton','Cotton','Seedswoman','Skirt',15.37,8.52,'Red beans for eating, black for next year. If you mix the two you’re cooking your rent.',shop(61,34,{mutatedFruit:3,shovel:1,healingPowder:2})],
    ['glue','Glue','Wheelwright','Peasant',-3.95,12,'I draw the grain of the wood on the ground first. Saves me two good spokes a month.'],
    ['bar','Bar','Milk carrier','PrimitiveFemale',1.02,15.43,'Left bucket’s ours. Right one’s a loaner. Wash the loaner.'],
    ['sage','Sage','Tea seller','LongHairJacket',9.26,11.86,'Take a good whiff. No, that’s my shoes. The other smell.'],
    ['ember','Ember','Bread hand','Peasant',5.9,10.27,'I’m on the loaf shift. We don’t get a shift on the part you eat.'],
    ['flint','Flint','Water keeper','Leather',3.78,15.12,'One turn to the cottages. Two to the fields. The well’s only for drinking.'],
    ['whit','Whit','Rope splicer','Vest',-6.1,18.16,'Put your ear to that rope. You can hear it remember it was a tree.'],
    ['buttons','Buttons','Watch','Leather',18.9,13.82,'No knife past the stove. That’s how we got a separate table for surgeons.',{ai:'guard'}],
    ['hock','Hock','Miller','Peasant',10.48,18.63,'Smell the dust. If it smells like burnt hair I’ve lost the top stone.'],
    ['ply','Ply','Teamster','Jacket',-6.58,12.84,'Every sack goes on the scale twice. They weigh what the ox ate on the way here.']
  ],
  terrace:[
    ['whorl','Whorl','Ditch tender','Peasant',1.53,11.56,'Open the side feed. The row by the hats has gone pale.'],
    ['kite','Kite','Dryer','Vest',-2.61,9.4,'Shirts on the line mean nobody’s dead today. We take them in for a funeral.'],
    ['stub','Stub','Tinker','LongHairJacket',7.49,8.18,'Stove pipe has to stick up above the roof. Some of us learned that the long way.'],
    ['moss','Moss','Reed cutter','PrimitiveMale',15.09,9.34,'The good mats have a bad side. Turn it up when the rent man comes.'],
    ['marsh','Marsh','Graft hand','Skirt',-5.67,15.73,'Those green plums came off one stick I kept in my sock all winter.'],
    ['twill','Twill','Weaver','Vest',7.01,18.32,'Two towels make a week’s water. It takes me nine days to weave them.'],
    ['thumb','Thumb','Brush maker','Jacket',-6.95,13.61,'Took a gate off its hinges yesterday. Somebody had to sweep under it.'],
    ['oat','Oat','Student','Peasant',10.29,11.76,'We use the short pencils first. Otherwise the goats eat them.'],
    ['snow','Snow','Laundress','Skirt',4.24,16.43,'Wash day on a slope. Lose a sock here, buy it back at the store.'],
    ['bevel','Bevel','Sawyer','PrimitiveFemale',14.45,16.53,'We water the handles. Dry wood comes apart in your hand.'],
    ['sole','Sole','Midwife','Vest',-.48,17.78,'People leave a shoe on my step when they need me. Sometimes I have to ask around.']
  ],
  allotment:[
    ['sheaf','Sheaf','Barn keeper','Leather',7.25,8.5,'The bull’s got a longer name than I have. Twice the teeth too.'],
    ['buck','Buck','Sifter','Peasant',16.43,8.6,'Good seed sinks. So do the stones. There’s a second lesson there.'],
    ['ruby','Ruby','Drover','Jacket',5.23,12.3,'Leave a little room on the turns. He likes to see both sides.'],
    ['bobbin','Bobbin','Tally hand','Skirt',11.4,11.32,'I count sacks by the patches. Never had two alike.'],
    ['eave','Eave','Reaper','PrimitiveMale',-1.32,8.21,'Roof’s tight. I slept an entire rainstorm and woke with a dry face.'],
    ['rue','Rue','Gardener','PrimitiveFemale',-2.53,15.14,'Hear that little whistle? Beans rubbing on each other.'],
    ['hoe','Hoe','Field nurse','Vest',1.23,17.52,'Three men get a finger caught each harvest. We’ve started saving the rings.'],
    ['tang','Tang','Sharpener','Peasant',9.1,18.27,'I sharpen right up to the mark. That way I have a hoe to sharpen next year.'],
    ['rill','Rill','Pump minder','Jacket',-5.6,18.32,'When the water changes pitch, take your boot off the valve.']
  ]
}

export function village(reg,seed=227404){
  X.ensure(Number.isInteger(seed)&&seed>=0&&seed<=4294967295,'Use an unsigned 32-bit seed.')
  X.ensure(reg.has('team-ox'),'Install the Frontier kit for the agricultural example.')
  const r=X.create('latchwater','Latchwater',W.blank(reg))
  r.maps=[];r.entry='circle';r.hero={caps:37,bag:{},hour:10}
  r.plan={source:'village',seed,grid:false,density:'low',maintenance:'kept',buildings:[]}
  const choose=(key,values)=>{
    const dice=mix(hash(seed+'/'+key))
    dice()
    return values[Math.floor(dice()*values.length)]
  }
  const unit=(id,title)=>{
    const b=ward(r,reg,'latchwater',id,title,3680,2048)
    b.m.lighting=true
    b.wear(hash(seed+id),(u,v,n)=>{
      if(v===11||v===15)return n>.24?'scree-path':'tread'
      if(Math.abs(u-3)<1.8&&v>11&&v<23)return n>.13?'tread':'beige-rut'
      if(v<4||v>21||u<-8||u>18)return n>.93?'scree':'loam'
      return n>.92?'sun-dried':n<.08?'caliche':'loam'
    })
    const {tiles}=gradeRoad(b.m,reg,[b.point(-11.5,13.5),b.point(22.5,13.5)],{kind:'stock'})
    for(const [k,mat] of tiles)b.m.terrain[k]=mat
    const reach=choose(id+'orchard',[2,3,4])
    const rows=choose(id+'alley',[2,2.25,2.5])
    for(let i=0;i<reach;i++){
      const u=12.41+i*rows
      b.on('windbreak-'+i,'orchard',u,18.71,{...narrow,scale:.98+.05*i})
      for(let j=0;j<2;j++)b.floor(Math.floor(u)+j,18,'paddock')
    }
    for(let i=0;i<4;i++)b.wall('wind-fence-'+i,12+i*1.5,19.8,'u',['wire-corral'])
    b.spawn(3.46,13.1)
    return b
  }
  const eq=unit('circle','Latchwater · Rope well')
  const west=unit('terrace','Latchwater · The short ditch')
  const lot=unit('allotment','Latchwater · Winter stores')
  function set(b,id,use,u,v,items){
    const farm=use==='farm',home=use==='home'
    const width=home?4:5
    const pick=key=>choose(id+key,['boards','tin','boards'])
    const style=home?pick('wall'):farm?'boards':id==='table'?'cast':'shop'
    const floor=home?choose(id+'deck',['turned-plank','boards-floor','damp-plank']):farm?'tread':'terracotta'
    const roof=choose(id+'skin',home?['shingles','long-wood','corrugation']:farm?['zinc','riser']:['crimson','metal-roof'])
    const fittings=structuredClone(items||choose(id+'inside',homes))
    // The stock diagonal puts the back corner across a floor hex in
    // these three cottages. Pull the first unit flush against the wall.
    if(['smoke','loom','rush'].includes(id)){
      const snug={'campbed':[.91,.6],'twin-beds-u':[1.01,.56],kitchen:[.76,.61]}
      for(const part of fittings)if(snug[part[0]])part.splice(1,2,...snug[part[0]])
    }
    const d=B.room(reg,{id,name:id,width,depth:4,style,roof,floor,
      openings:[{side:'front',at:1,open:true,label:home?'Front step':id}],items:fittings})
    if(home){
      b.wall(id+'-line',u+width+.55,v,'v',['split-corral','split-corral','split-corral'])
      b.on(id+'-plot','planter',u+width-.4,v+4.66,low)
    }
    if(use==='commercial'){
      b.on(id+'-wick','black-post',u+.26,v+4.43,{...narrow,...lit})
      b.on(id+'-porch','rush-mat',u+2,v+4.42,flat)
    }
    B.instance(b.m,reg,d,b.point(u,v),{id,loose:true})
    r.plan.buildings.push({id,map:b.m.id,use,u,v,width,depth:4})
    for(let j=4;j<=5;j++)for(const i of [1,2])b.floor(u+i,v+j,'grit')
  }
  for(let u=1;u<=4;u++)for(let v=15;v<=17;v++)
    eq.floor(u,v,u===4||v===17?'rough-tiles':'pavers')
  set(eq,'harness','commercial',-3,7,fit('service',5,4,'front'))
  const scullery=fit('meal',5,4,'front')
  // Close the gap between the flue and the corner of this shop.
  scullery[0][1]=.66
  set(eq,'table','commercial',5,7,scullery)
  set(eq,'seeds','commercial',13,7,fit('market',5,4,'front'))
  set(eq,'spool','home',-8,16)
  set(eq,'mill','home',8,16)
  eq.lay([
    ['well','well',2.5,15.74,{...low,landmark:'Rope well',...look('Rope well','Four sets of grooves on the beam. The new rope passes through the deepest one.')}],
    ['pail','drum',2.87,16.87,low],['warning','way-board',4.9,14.95,{...narrow,...look('Bucket price','A bucket costs a bucket. Bring yours back.')}],
    ['cart','handcart',-2.41,15.41],['timber','split-wood',4.34,8.61,low],['store','wheel-set',18.79,10.53],
    ['ox','team-ox',-3.89,15.72],['tie','hitch',-4.78,15.61,narrow],
    ['leaves','garden-tree',7.41,17.42],['shade','orchard',-3.15,17.54]
  ])
  set(west,'wash','home',-4,7)
  set(west,'smoke','home',5,6)
  set(west,'rush','home',13,7)
  set(west,'loom','home',5,16)
  set(west,'green','farm',-8,17,acres.nursery)
  talk(r,'wick','One slot for the willow beds. Two for the furrows. A name has been shaved off the latch.',[
    opt('Feed the terrace.',flag('water'),'wet'),leave('Leave the counterweight alone.')
  ],{wet:node('A dark line spreads under the hats. Two field hands farther down wait for their turn.',leave())},
    [{when:yes('water'),node:'wet'}])
  west.lay([
    ['reel','windlass',-.2,11.91,{...low,landmark:'Side feed',...use('Side feed','A white line at the high-water mark.','wick','Turn')}],
    ['cups','full-pump',1,12.08,low],['clothes','shirt-pole',-.02,9.08,narrow],
    ['hearth','camp-coals',10.83,15.79,{...lit,...flat}],['seat','empty-pew-u',11.23,16.86,low],
    ['orchard','orchard',-5.03,16.36],['second','garden-tree',-3.25,16.84],
    ['reeds','potting-bed',-1.56,17.06,low]
  ])
  for(let i=0;i<3;i++){
    west.on('reed-'+i,'green-bush',-.85+i*1.61,19.78,narrow)
    for(let j=0;j<4;j++)west.floor(i-1,18+j,'paddock')
  }
  for(let i=0;i<10;i++){
    west.floor(i,11,'eddy')
    west.on('channel-'+i,'feed-pipe',i+1.89,11.25,{...low,slope:-.25,scale:.9,foot:[47,9]})
  }
  west.on('branch','turn-elbow',11.72,11.27,low)
  set(lot,'share','home',-4,7)
  set(lot,'bull','farm',5,7,acres.stable)
  set(lot,'seed-bin','farm',13,7,acres.granary)
  set(lot,'water','farm',-8,16,acres.pump)
  set(lot,'edge','farm',7,16,acres.saw)
  lot.wall('yard',4.02,6,'u',Array(5).fill('wire-corral'))
  lot.wall('post',4,6,'v',Array(4).fill('split-corral'))
  lot.lay([['load','cart',15.3,15.12],['stubble','plough',3.55,16.71,low],['crop-box','sacks',2.31,17.32,low],
    ['flat','hitch',12.8,15.6,narrow],['hay','sacks',10.84,10.62,low]])
  for(let i=0;i<6;i++)for(let j=0;j<3;j++){
    lot.on('row-'+i+'-'+j,choose('corn-'+i+'-'+j,['crop','crop-ears']),-2.15+i*.53,18.32+j*.77,flat)
    lot.floor(i-3,j+18,'paddock')
  }
  for(const b of [eq,west,lot]){
    for(const [id,name,role,skin,u,v,line,extra] of neighbors[b.m.id]){
      const appearance=['Peasant','Leather','Jacket'].includes(skin)?choose(id+'face',['A','B','C','D']):undefined
      b.resident('lw-'+id,name,role,skin,u,v,line,{appearance,dir:choose(id+'faceTo',[2,3,4]),...extra})
    }
  }
  link(r,eq.pin('west','Short ditch',-9.32,13.27,2.9),west.pin('well','Rope well',20.9,13.2,-.22))
  link(r,eq.pin('storage','Winter stores',20.7,13.36,-.22),lot.pin('market','Rope well',-9.16,13.46,2.9))
  link(r,lot.pin('beds','Side feed',3.76,22.67,.65),west.pin('barn','Farm track',3.51,22.63,.65))
  return X.validate(r,reg)
}
