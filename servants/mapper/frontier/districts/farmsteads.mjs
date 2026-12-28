// Beyond the worked fields at acres. The two north plots take first
// water. The two downstream are trying to live off what passes through.
import {street} from './street.mjs'
import {flat,low,step,talk,node,leave,yes} from '../author.mjs'
import {open} from '../lines.mjs'

function crop(root,b,id,title,before,after,thing,minutes,person,explain,reply){
  const item=b.operate(id,title,before,after,thing)
  item.action.apply.minutes=minutes
  item.action.verb='Work · '
  const [key,name,job,skin,u,v,extra]=person
  const script=talk(root,key,explain,[leave()],{crop:node(reply,leave())},[open(yes(item.action.apply.once),'crop')])
  b.at(key,name,job,skin,u,v,script,extra)
}
const board={back:'boards',returning:'boards-end',opening:'board-door',roof:'pine-roof'}
export function farmsteads(root,reg,path){
  const b=street(root,reg,'modoc','lees','Modoc · The old pear trees',{
    w:3744,main:12,cross:6,surface:'pasture',via:'east',spur:'north'})
  b.block('pear','croft',-4,6,{roof:'shingles'})
  b.block('dryer','seed',10,6,board)
  b.block('lower','casal',12,16)
  step(b,[['cat','empty-box',-4.52,9.85,low],['jam','fruit-and-jars',-.28,10.85,low],
    ['wind','shirt-pole',1.86,13.05],['press','tapped-barrel',-.17,14.51,low],['skid','pallets',-.36,15.52,low],
    ['windfall','handcart',2.46,15.7,low],['fork','iron-well',5.02,15.7,low],
    ['flats','sacks',10.5,15.77,low],['bottom','bucket-lid',8.85,18.4,low],
    ['meal','cart',14.87,12.95,low],['stakes','shirt-pole',6.61,19.82],['low','green-bush',15.81,16.39,low]])
  b.wall('windbreak',-7.67,14.47,'v',Array(7).fill('split-corral'))
  b.wall('crossing',-6.27,22.1,'u',['round-rail','round-rail','round-rail',2,'round-rail'])
  for(const [j,x] of [-6.52,-3.21,.14].entries())for(const [k,y] of [15.38,18.38,21.21].entries()){
    if(!k&&j===2)continue
    b.on('pear-tree-'+j+k,k===2&&j===1?'stripped-tree-post':'garden-tree',x,y,{scale:k===2?.81:1,foot:[34,15]})
  }
  for(const v of [17,18.37,19.7,21.03])for(let i=0;i<8;i++){
    if(v===19.7&&i<=1)continue
    b.on('rows-'+Math.floor(v)+'-'+i,v<18?'crop-ears':'thin-sweetcorn',4.24+i*.84,v,{...low,foot:[21,11]})
  }
  b.story('pear-tree-12','Grafted pear stump','Fine saw-tooth notches have been cut into the dead stump, and a metal wedge still braces a single green shoot grafted onto it.')
  b.story('jam','Jars of pear syrup','The jars on the bottom shelf hold sweet pear syrup. The older batch on the top shelf has fermented hard enough to eat through its corks.')
  b.story('lower-bed','Makeshift savings jar','A small glass jar sits by the bed, packed with broken corn kernels instead of caps. Someone cut a coin slot right into the tin lid.')
  crop(root,b,'press','Cider press','A long oak screw presses down on a stack of burlap sacks stuffed with crushed pears.',
    'You crank the screw another turn, squeezing out a thin stream of cider tinted pink with orchard dust.',['bottles',47,16],4,
    ['pear-down','Rosalie','Orchard hand','Skirt',1.78,11.52],
    '“One more bad season of bugs eating the pears and we’ll be bottling pure worm juice.”',
    '“Ah, give that cider till winter—the worms always settle to the bottom.”')
  crop(root,b,'dryer-sieve','Sorting screen','A bronze mesh screen sits over a wide cookpot, rigged on a bent bedspring so you can rock it back and forth.',
    'You rock the sorting screen. The shriveled feed corn drops through the mesh while the healthy seed ears stay on top.',['sacks',-87,14,{scale:.72}],9,
    ['table-ears','Douglas','Seed farmer','Peasant',10.39,11.07,{appearance:'D'}],
    '“There isn’t much left to put away. Keep the runts out of the seed bags.”',
    '“I used to tell my kids that if they didn’t grow up they’d wind up in a pot too.”')
  b.finish(7.18,12.67)

  const c=street(root,reg,'modoc','pastures','Modoc · Tail water',{
    main:13,cross:5,surface:'pasture',via:'both',spur:'south'})
  c.block('cool','byre',-4,6)
  c.block('kitchen','lodgings',-7,16,board)
  c.block('root','croft',9,7,{...board,roof:'zinc'})
  c.wall('perch',-9.15,15.04,'v',Array(7).fill('twin-rail'))
  c.wall('yard',-5,4.67,'u',Array(9).fill('round-rail'))
  c.wall('swing',4,4.67,'v',['split-corral','split-corral','split-corral',2.23,'twin-rail'])
  c.wall('return',-5,11.93,'u',['round-rail','round-rail',2.31,'round-rail','round-rail','round-rail','round-rail'])
  step(c,[['bull','team-ox',2.93,6.53,{foot:[79,39]}],['water','ceramic-sinks',2.96,8.36,low],
    ['poach','bottles',-1.78,16.1,low],['churn','tapped-barrel',-2.32,17.84,low],
    ['haul','handcart',.92,15.52,low],['dry','dead-well',6.74,9.94,low],
    ['line','standpipe-west',6.62,16.68],['mill','rotary-pump',7.93,16.49],
    ['pots','basin',7.85,17.69,low],['mat','blanket',11.83,15.94,flat],['put','sacks',12.45,16.17,low],
    ['lash','wooden-stool',10.99,15.9,low],['end','tree',-.13,21.12]])
  for(let j=0;j<5;j++)for(let i=0;i<6;i++){
    if(i+j<2||i===3&&j===1)continue
    c.on('patch-'+j+i,i===5?'salt-bush':'green-bush',4.53+j*1.31,18.54+i*1.12,{...low,foot:[22,10],scale:.66})
  }
  c.story('dry','Dry well shaft','The top ladder rungs are stained black from old high water, but below them the bone-dry shaft echoes hollow with every footstep.')
  c.story('bull','Young brahmin bull','Someone bolted a thin board between the calf’s two heads to keep them from fighting over feed—and there’s already a big bite taken out of it.')
  c.story('lash','Potato peeler’s stool','A small paring knife lies in the dirt beside the stool, rigged with a second wooden handle so someone can bear down with both hands.')
  crop(root,c,'churn','Milk churn','The wooden churn plunger is heavy, fitted with two rope loops so a pair of kids can haul it up and down together.',
    'You work the plunger for a few minutes until tiny yellow beads of butter start clinging to the wood.',['jars',67,3],12,
    ['cool-house','Lester','Dairyman','Jacket',-.44,15.05],
    '“If any of my kids brags he churned the butter all by himself, take a look at the two rope handles on that churn.”',
    '“Butter. Now all we need’s a single piece of bread.”')
  crop(root,c,'mill','Drain pump','A short canvas hose runs from the gray-water settling pit out into the dry garden rows.',
    'You prime the hand pump until it catches, sending cold, cloudy runoff trickling down the first two furrows.',['oil',-29,39,{scale:.69}],5,
    ['root-down','Christina','Garden farmer','Vest',10.45,14.84],
    '“Go tell the folks on the north plots I’ve got plenty of water down here—why, I can almost wash one whole foot.”',
    '“See that white scum on the runoff? My potatoes get more spilled dairy milk than my kids do.”')
  c.finish(4.23,13.38)
  path('acres',[9.43,4.12,-2.16],'lees',[18.11,12.1,-.2],7)
  path('lees',[6.23,1.46,-2.16],'pastures',[-8.83,13.3,2.89],4)
  path('pastures',[18.33,13.3,-.24],'pens',[-6.63,14.31,2.89],6)
}
