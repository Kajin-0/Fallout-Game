// Finishing passes work on the same floor and props as a hand edit. The
// strips follow the u/v lattice. Change the list at a specific join to show
// where a patch, drain or crossing interrupts the normal surface.
import {flat,look,mount,roof} from './author.mjs'
export function surface(b){
  const {floor,m}=b
  // A repair keeps the roof tile anchor, cutaway ID and reveal behavior.
  function cover(group,material,patches=[]){
    const {w,d}=b.rooms.get(group)
    if(material)for(let i=0;i<w;i++)for(let j=0;j<d;j++){
      b.sites.get(group+'-lid-'+i+'-'+j).proto=material
    }
    for(const [i,j,id] of patches)b.sites.get(group+'-lid-'+i+'-'+j).proto=id
  }
  const band=(key,density,types)=>{
    m.banks??={}
    for(const p of types)m.banks[p]=[key,density]
  }
  function strip(u,v,axis,n,tiles){
    for(let i=0;i<n;i++){
      const t=tiles[i%tiles.length]
      if(t)floor(u+(axis==='u'?i:0),v+(axis==='v'?i:0),t)
    }
  }
  const row=(u,v,n,...tiles)=>strip(u,v,'u',n,tiles)
  const run=(u,v,n,...tiles)=>strip(u,v,'v',n,tiles)
  function top(group,id,proto,u,v,fields={}){
    const {u:x,v:y,w,d}=b.rooms.get(group)
    if(u<0||v<0||u>=w||v>=d)throw Error(m.id+' off roof '+id)
    b.on(id,proto,x+u,y+v,{group,...roof(fields)})
  }
  function face(group,id,proto,u,v,z,fields={}){
    // A workshop window used as a facing above a real wall must not
    // introduce a second piece of glass at ankle height.
    b.on(id,proto,u,v,{group,...mount(z,29),channels:{cover:0,light:0,sound:0,damage:false},...fields})
  }
  function trace(id,proto,u,v,title,detail,scale=1){
    b.on(id,proto,u,v,{...flat,depth:-18,castsShadow:false,scale,...(title?look(title,detail):{})})
  }
  return {row,run,band,top,face,trace,cover}
}
export function apron(b){
  const tools=surface(b)
  tools.band('dust',.73,['grit','shale','dust'])
  tools.band('gravel',.72,['ground-in-gravel','rough-pavement-patch','dust-over-tar','gravel-bite','worn-asphalt-shoulder'])
  tools.band('foot',.72,['tread','worn-pack-road','faded-pack-road','pebble-bed','wheel-scar'])
  tools.band('edge',.51,['shallow-cut','broken-scree-line','fine-scree','alkali','gully-bend','pitted-marl'])
  return tools
}
