// Northern shelf P01–04 / W12–14. The regional plate is a journey diagram.
// Its pixels are survey units, not a satellite projection or a scale in miles.
// One eight-unit grid defines both the physical barriers and terrain pricing.
import {ensure} from '../project.mjs'
import {integer,text} from '../content.mjs'
import {validId} from '../world.mjs'

export const width=920,height=600,step=8,cols=width/step,rows=height/step
export const extent=[16,16,width-16,height-16]
export const point=([x,y])=>x>=extent[0]&&y>=extent[1]&&x<extent[2]&&y<extent[3]
export const tile=([x,y])=>Math.floor(y/step)*cols+Math.floor(x/step)
export const center=i=>[step*(i%cols+.5),step*(Math.floor(i/cols)+.5)]
export const xy=p=>[p.x,p.y]
export const distance=(a,b)=>Math.hypot(a[0]-b[0],a[1]-b[1])
export const between=(a,b,f)=>[a[0]+(b[0]-a[0])*f,a[1]+(b[1]-a[1])*f]
export const track=(routes,l)=>[xy(routes.sites[l.a]),...l.via,xy(routes.sites[l.b])]
export const openTrack=(routes,l)=>routes.sites[l.a]?.map&&routes.sites[l.b]?.map
export const landTypes={
  sage:{label:'Sage steppe',rate:12,kind:'ruts',risk:12,paint:'#8a784e',relief:.32},
  farm:{label:'Valley pasture',rate:10,kind:'range',risk:8,paint:'#748354',relief:.16},
  pine:{label:'Juniper upland',rate:16,kind:'ridge',risk:16,paint:'#496955',relief:.77},
  salt:{label:'Alkali flat',rate:14,kind:'flats',risk:14,paint:'#c1a578',relief:.04},
  scree:{label:'Broken range',rate:21,kind:'ridge',risk:21,paint:'#76685a',relief:1.22},
  wash:{label:'Alluvial fan',rate:15,kind:'alkali',risk:17,paint:'#a26d4e',relief:.44},
  water:{label:'Deep water',rate:0,paint:'#245369',relief:0},
  scarp:{label:'Cliff face',rate:0,paint:'#433f3b',relief:1.65}
}
const layer=(type,...points)=>({type,points})
const region=(id,label,kind,risk,points)=>({id,label,kind,risk,points})
export function country(){
  return {version:1,seed:227401,default:'sage',
    // Low foothills to the west. The high spine sends traffic towards two
    // notches. The plains east of it drain inward to the white lake bed.
    ground:[
      layer('pine',[0,0],[428,0],[399,64],[454,135],[417,211],[354,267],[323,329],[365,431],[418,600],[0,600]),
      layer('farm',[154,0],[242,0],[199,136],[272,228],[237,301],[299,425],[344,600],[204,600],[181,452],[162,350],[174,224],[126,111]),
      layer('wash',[177,196],[231,231],[263,303],[286,362],[279,402],[226,355],[211,280]),
      layer('scree',[264,0],[367,0],[324,94],[345,170],[380,211],[311,235],[290,143],[306,97]),
      layer('scree',[319,246],[392,292],[378,344],[464,516],[470,600],[394,600],[349,424],[340,352],[293,294]),
      layer('farm',[363,115],[484,77],[558,135],[533,207],[441,204],[424,241],[368,228],[397,172]),
      layer('wash',[465,251],[500,189],[550,159],[658,178],[577,207],[532,277],[526,335],[480,369],[405,358],[437,292]),
      layer('salt',[540,0],[717,0],[676,109],[662,170],[592,204],[535,173],[573,145],[540,102]),
      layer('salt',[529,287],[645,252],[689,314],[637,398],[597,489],[573,477],[580,403],[509,357]),
      layer('pine',[378,441],[446,425],[480,512],[511,600],[432,600]),
      layer('scree',[698,0],[779,0],[751,78],[697,125],[692,195],[656,231],[675,95]),
      layer('scree',[824,0],[920,0],[920,600],[848,600],[863,513],[783,473],[765,409],[795,324],[848,222],[804,167]),
      layer('wash',[735,135],[788,91],[816,131],[845,200],[791,245],[797,272],[745,213],[705,234]),
      layer('wash',[656,404],[711,360],[767,359],[834,471],[827,561],[759,585],[694,532],[638,529]),
      layer('salt',[717,302],[758,268],[786,294],[768,340],[708,381])
    ],
    barriers:[
      layer('water',[0,0],[65,0],[42,63],[63,118],[43,190],[60,208],[59,271],[40,320],[73,348],[45,432],[52,450],[81,487],[56,504],[105,562],[75,600],[0,600]),
      layer('water',[552,52],[579,72],[606,65],[627,90],[596,121],[585,154],[563,123],[566,85]),
      layer('water',[491,387],[507,357],[548,366],[541,379],[504,398]),
      layer('water',[622,406],[652,412],[647,441],[615,465],[608,446]),
      layer('water',[355,483],[386,492],[395,544],[371,570],[365,541]),
      layer('water',[208,167],[243,169],[233,184],[265,201],[238,223],[226,192]),
      layer('scarp',[123,115],[149,156],[142,198],[158,237],[130,202],[117,169]),
      layer('scarp',[287,0],[339,0],[318,33],[343,70],[311,114],[304,56]),
      layer('scarp',[325,151],[350,202],[369,208],[345,226],[326,201]),
      layer('scarp',[320,321],[337,305],[364,321],[348,339],[375,403],[339,373]),
      layer('scarp',[415,513],[428,505],[468,549],[465,600],[423,600],[441,569]),
      layer('scarp',[685,52],[736,19],[726,74],[689,139],[682,121],[697,79]),
      layer('scarp',[788,348],[851,270],[825,354],[806,368],[811,403],[786,397]),
      layer('scarp',[570,221],[584,217],[605,233],[593,246],[573,255]),
      layer('scarp',[510,239],[537,247],[533,267],[548,288],[528,279])
    ],
    regions:[
      region('river','Trapper trails','range',-3,[[0,0],[268,0],[317,154],[281,249],[116,271],[0,244]]),
      region('rail','Republic freight belt','highway',2,[[0,239],[279,231],[346,294],[421,482],[409,600],[0,600]]),
      region('orchard','Co-op water board','range',-4,[[347,16],[534,0],[526,215],[432,255],[342,232]]),
      region('wells','Pump leases','ruts',-2,[[414,245],[600,231],[620,383],[568,434],[448,359]]),
      region('apron','Acquisition beat','flats',5,[[648,82],[744,151],[813,237],[766,348],[642,367],[594,264]]),
      region('water','Reactor watershed','pipeline',3,[[708,0],[920,0],[920,216],[797,208],[721,173]])
    ],
    edits:[]
  }
}
export function inside([x,y],points){
  let ok=false
  for(let i=0,j=points.length-1;i<points.length;j=i++){
    const [a,b]=points[i],[c,d]=points[j]
    if((b>y)!==(d>y)&&x<(c-a)*(y-b)/(d-b)+a)ok=!ok
  }
  return ok
}
function fill(output,area,value){
  const xs=area.points.map(p=>p[0]),ys=area.points.map(p=>p[1])
  const x0=Math.floor(Math.min(...xs)/step),x1=Math.ceil(Math.max(...xs)/step)
  const y0=Math.floor(Math.min(...ys)/step),y1=Math.ceil(Math.max(...ys)/step)
  for(let y=y0;y<y1;y++)for(let x=x0;x<x1;x++){
    const i=y*cols+x
    if(inside(center(i),area.points))output[i]=value
  }
}
// Enumerate the exact crossings of cell boundaries. A diagonal through a
// corner is legal only if both orthogonal neighbors there are also open.
export function trace(surface,a,b,hit){
  if(!point(a)||!point(b))return false
  const x=b[0]-a[0],y=b[1]-a[1],sx=Math.sign(x),sy=Math.sign(y)
  let i=tile(a),u=0
  const end=tile(b)
  const dx=x?step/Math.abs(x):Infinity,dy=y?step/Math.abs(y):Infinity
  const next=(z,d)=>d?((Math.floor(z/step)+(d>0?1:0))*step-z)/d:Infinity
  let tx=next(a[0],x),ty=next(a[1],y)
  for(let k=0;k<=cols+rows;k++){
    if(!surface[i]?.rate)return false
    const done=i===end
    const hx=i%cols!==end%cols,hy=Math.floor(i/cols)!==Math.floor(end/cols)
    const v=done?1:Math.min(1,hx?tx:Infinity,hy?ty:Infinity)
    if(v>u)hit?.(i,u,v)
    if(done)return true
    const corner=hx&&hy&&Math.abs(tx-ty)<1e-10
    if(corner&&(!surface[i+sx].rate||!surface[i+sy*cols].rate))return false
    const moveX=hx&&(!hy||corner||tx<ty)
    if(hy&&(!moveX||corner)){i+=sy*cols;ty+=dy}
    if(moveX){i+=sx;tx+=dx}
    u=v
  }
  return false
}
const cache=new WeakMap()
export const invalidate=routes=>cache.delete(routes)
export function chart(routes){
  if(cache.has(routes))return cache.get(routes)
  const spec=routes.country||country()
  const n=cols*rows,types=Array(n).fill(spec.default),areas=Array(n)
  for(const shape of [...spec.ground,...spec.barriers,...spec.edits])fill(types,shape,shape.type)
  for(const [i,id] of Object.entries(spec.tiles||{}))types[i]=id
  for(const area of spec.regions)fill(areas,area,area)
  const cells=types.map((id,i)=>({id,...landTypes[id],area:areas[i]}))
  const failures=[]
  for(const edge of routes.links){
    if(!openTrack(routes,edge))continue
    const vertices=track(routes,edge)
    let cost=0
    const steps=[]
    for(let j=1;j<vertices.length;j++){
      const from=vertices[j-1],to=vertices[j],length=distance(from,to)
      cost+=length
      if(!trace(cells,from,to,i=>steps.push(i)))failures.push(edge.a+'–'+edge.b+' near '+from.join(','))
    }
    if(cost)for(const i of steps){
      const c=cells[i],rate=Math.max(4,edge.minutes/cost)
      if(!c.road||rate<c.road.rate)c.road={edge,rate}
    }
  }
  const at=p=>point(p)?cells[tile(p)]:null
  const value={spec,cells,failures,at}
  cache.set(routes,value)
  return value
}
export function checkCountry(routes,kinds){
  const spec=routes.country
  if(!spec)return
  const list=(v,n)=>Array.isArray(v)&&v.length<=n
  ensure(spec?.version===1&&integer(spec.seed,0,4294967295)&&landTypes[spec.default]?.rate&&
    list(spec.ground,100)&&list(spec.barriers,100)&&list(spec.regions,40)&&list(spec.edits,1200),'Unknown or excessive terrain data')
  if(spec.tiles!==undefined){
    ensure(spec.tiles&&typeof spec.tiles==='object'&&!Array.isArray(spec.tiles)&&
      Object.entries(spec.tiles).every(([k,v])=>String(+k)===k&&integer(+k,0,cols*rows-1)&&point(center(+k))&&
        typeof v==='string'&&Object.hasOwn(landTypes,v)),'Invalid terrain stroke')
  }
  const all=[...spec.ground,...spec.barriers,...spec.edits]
  const regionIds=new Set()
  for(const area of [...all,...spec.regions]){
    ensure(list(area?.points,64)&&area.points.length>=3&&area.points.every(p=>
      list(p,2)&&integer(p[0],0,width)&&integer(p[1],0,height)),'Invalid survey polygon')
    let size=0
    for(let i=0;i<area.points.length;i++){
      const [x,y]=area.points[i],[u,v]=area.points[(i+1)%area.points.length]
      size+=x*v-y*u
    }
    ensure(size!==0,'Empty survey polygon')
  }
  for(const area of all)ensure(Object.hasOwn(landTypes,area.type),'Unknown terrain family')
  for(const area of spec.regions){
    ensure(validId(area.id)&&!regionIds.has(area.id)&&text(area.label,48)&&
      integer(area.risk,-12,18)&&Object.hasOwn(kinds,area.kind),'Invalid encounter region '+area.id)
    regionIds.add(area.id)
  }
  invalidate(routes)
  const table=chart(routes)
  ensure(!table.failures.length,'Blocked road '+table.failures[0])
  // Legal diagonals always have both orthogonal neighbors. A flood over
  // those neighbors is enough to prove a return path from every site.
  const reached=new Set(),positions=new Set()
  const gate=routes.sites.city
  if(gate&&table.at(xy(gate))?.rate)reached.add(tile(xy(gate)))
  for(const i of reached){
    for(const j of [i-1,i+1,i-cols,i+cols])if(!reached.has(j)&&
      table.cells[j].rate&&point(center(j)))reached.add(j)
  }
  for(const [id,p] of Object.entries(routes.sites)){
    ensure(p.radius===undefined||integer(p.radius,4,60),'Invalid discovery radius for '+id)
    if(p.map){
      const at=xy(p)
      ensure(table.at(at)?.rate,'Blocked landing '+id)
      ensure(!gate||reached.has(tile(at)),'Isolated landing '+id)
      ensure(!positions.has(at.join(',')),'Overlapping landing '+id)
      positions.add(at.join(','))
    }
  }
  return table
}
