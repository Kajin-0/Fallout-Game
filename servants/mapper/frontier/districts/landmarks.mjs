// Reuse four intact, already installed Act I fixtures. All four are
// separate from the sheet catalog and have an existing alpha silhouette.
// The two paths are fixed here, never read from an imported project.
export function landmarks(reg){
  const props=[
    ['spittoon','The Spittoon · street entrance','spittoon_entry',222,294,.861,[91,32],'timber'],
    ['grant-board','Courtyard jobs','courtyard_bounty_board',144,160,.82,[63,15],'timber'],
    ['yard-doc','Yard dispenser','courtyard_autodoc',128,136,.81,[44,23],'steel'],
    ['siding-rail','Redding loading rail','redding_freight',298,216,.72,[113,26],'timber']
  ]
  for(const [id,label,key,w,h,y,foot,material] of props){
    if(reg.has(id))throw Error('Duplicate district fixture '+id)
    const file='art/'+key+'.webp',art='../../'+file
    reg.set(id,Object.freeze({id,label,layer:'props',pixels:[w,h],rect:[0,0,w,h],
      pivot:[.5,y],width:w,foot,art,thumb:art,projectArt:file,family:'District fixtures',
      bank:'Act I',material,orientation:'front',tags:['street',material],grade:'B',
      review:['Original prop · district alignment']}))
  }
}
