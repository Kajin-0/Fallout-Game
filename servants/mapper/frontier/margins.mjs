// The chart is also the source of boundaries in local play. Resolve the
// longest shared edge in a survey square once, independently of visit order.
import {cols,chart,center,point} from './country.mjs'
import {patch} from './explore.mjs'
import {mix,hash,flat,look} from './author.mjs'

const borders={
  'farm:pine':['crop-ears','Orchard limit','Last year’s seed heads. Even here they came up on the sunny side.'],
  'pine:scree':['loose-ironstone','Old slide','The scree is full of pine needles. The slope came down all at once.'],
  'farm:sage':['buffeted-sage','Fence line','Bitter leaves growing in a dead straight row. A fence held the seeds here.'],
  'farm:wash':['green-reeds','Lost ditch','The ditch is full of gravel. Reeds still trace its course beneath the fields.'],
  'sage:salt':['splayed-salt-spines','Mineral line','Fine white salt has eaten the lower leaves right off the brush.'],
  'sage:wash':['cobble-bank','High water','Round stones in the dust. A little more rain and the path will go too.'],
  'sage:scree':['pale-split-stone','Shale lip','Loose chips, sharp as teeth. There are strips of rawhide between them.'],
  'salt:wash':['salt-bush','Brine fan','The last flood left brown rings on the salt bushes, knee high.']
}
export function boundaries(routes){
  const {cells}=chart(routes),groups=new Map(),best=new Map()
  for(const [i,a] of cells.entries()){
    const p=center(i)
    if(!a.rate||!point(p))continue
    for(const [dx,dy] of [[-1,0],[1,0],[0,-1],[0,1]]){
      const j=i+dx+dy*cols,b=cells[j]
      if(!b.rate||a.id===b.id||!point(center(j)))continue
      const kind=[a.id,b.id].sort().join(':')
      if(!Object.hasOwn(borders,kind))continue
      const id=patch(routes,p),tag=id+'/'+b.id+'/'+dx+','+dy
      if(!groups.has(tag))groups.set(tag,{kind,dx,dy,land:b.id,at:p,count:0})
      const edge=groups.get(tag)
      if(++edge.count>(best.get(id)?.count||0))best.set(id,edge)
    }
  }
  return best
}

export function edgeSoil(b,reg,edge,soil,paths,seed){
  const {dx,dy,kind,land}=edge
  const [proto,title,line]=borders[kind]
  const opts=soil[land].filter(k=>reg.has(k))
  if(!opts.length||!reg.has(proto))return
  // A fresh stream leaves original trees, cover, exits and save keys intact.
  const rand=mix(seed^hash(kind+b.m.id)),shift=rand()*6,spots=[]
  b.paint((u,v,p,key)=>{
    if(paths.includes(key))return
    const x=p.x/b.m.width-.5,y=p.y/b.m.height-.5
    const d=x*dx+y*dy-.21+.075*Math.sin(9*(dy*x-dx*y)+shift)
    if(d<0)return
    if(Math.abs(x)<.39&&Math.abs(y)<.34&&b.m.objects.every(o=>Math.hypot(o.x-p.x,o.y-p.y)>103))
      spots.push([p,Math.abs(d-.05)+Math.abs(dy*x-dx*y)/4])
    return opts[Math.floor(rand()*opts.length)]
  })
  const [spot]=spots.sort((a,c)=>a[1]-c[1])[0]||[]
  if(spot)b.put('rim',proto,spot.x,spot.y,{...flat,...look(title,line),
    channels:{shot:false,cover:0,damage:false,light:0,sound:0,interact:false}})
}
