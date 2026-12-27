import {use,look,flat,low,light,talk,node,opt,leave} from './author.mjs'
import {ward,way,heavy} from './settlement.mjs'

// Latch speaks from the far side of the barricade. No party or quest state changes.
export function gate(root,reg){
  const b=ward(root,reg,'hills','bh-gate','Broken Hills · Mine gate',2848,1728)
  root.routes.sites.hills.map=b.m.id
  b.wear(227488,(u,v,n)=>Math.abs(u-3)<2 ? n>.16?'dust':'beige-rut' : n>.54?'tread':'grit')
  const replies=[
  [
    "cup",
    "Talk to the scout.",
    "Hold still. There’s a burr on the rim. There. Now you can drink."
  ],
  [
    "water",
    "Who’s the water for?",
    "Folks down in the shafts. They sent two of us out for water. I’d like them to see two of us come back."
  ],
  [
    "name",
    "Why do they call you Latch?",
    "What keeps a door shut till you put your thumb on it? Go on. Took me three days."
  ],
  [
    "unity",
    "What was it like in the Unity?",
    "The Master promised nobody'd be alone again. You have to have been very lonely to know what a good offer that was."
  ],
  [
    "door",
    "Did you guard the dipping room?",
    "No. I was outside. I could hear them through the door."
  ],
  [
    "road",
    "Come with me.",
    "See that pack? Find somebody to carry it. And the water goes down first. Then ask me."
  ],
  [
    "leave",
    "I’d better go.",
    "Take the cup. I know where there’s another one."
  ]
]
  const options=()=>[1,2,3,5,6].map(i=>opt(replies[i][1],null,replies[i][0]))
  const nodes={}
  for(const [key,,line] of replies.slice(1)){
    const choices=options().filter(c=>c.next!==key)
    if(key==='unity')choices.unshift(opt(replies[4][1],null,'door'))
    nodes[key]=node(line,...(key==='leave'?[leave('Leave.')]:choices))
  }
  talk(root,'bh-latch',replies[0][2],[...options(),leave()],nodes)
  b.lay([
    ['bh-latch','cart',3,8,{...heavy,landmark:'Latch',...use('Latch','A huge hand reaches over the ore cart. Between two fingers it holds a very small cup.','bh-latch','Talk to')}],
    ['bh-lamp','camp-coals',1.65,8.93,{...flat,...light(),...look('Campfire','Two bedrolls, one set of boot prints.')}],
    ['bh-bed','bedroll',1.1,9.62,flat],['bh-bed2','bedroll',.3,9.3,flat],
    ['bh-crate','trunk',4.4,8.1,{...low,...look('Water carriers','A neat coil of pack straps. The leather is still wet.')}],
    ['bh-wheel','rim',5.32,7.76,low],['bh-snag','snag',-1,7.9,low],
    ['bh-exit','right-board',4.83,12.1,way('Vault City','A freight road leading north.')]
  ])
  b.spawn(3,10)
}
