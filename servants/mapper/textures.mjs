// Reviewed display-only layers. The canonical bitmap stays resident for
// pixel picking, seam masks, lighting and fallback. No map mutation.
async function digest(bytes) {
  const h=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('')
}

export function textures(root,table){
  return async function texture(kind,id,source,view,keys,identity){
    const address=kind+'/'+id,r=table?.[address]
    if(!r)return source
    try{
      if(r.id!==id||r.kind!==kind||r.keys!==keys||![1,2,4,8].includes(r.scale)||
         JSON.stringify(r.view)!==JSON.stringify(view)||!/^[a-f0-9]{64}$/.test(r.hash))
        throw Error('wrong view or strip')
      if(!identity){
        const raw=await fetch(source.src)
        if(!raw.ok)throw Error('missing source')
        identity=await digest(await raw.arrayBuffer())
      }
      if(identity!==r.identity)throw Error('stale registration')
      const response=await fetch(new URL('art/'+r.hash+'.png',root))
      if(!response.ok)throw Error('missing paint')
      const bytes=await response.arrayBuffer()
      if(await digest(bytes)!==r.hash)throw Error('changed paint')
      const image=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
      if(image.width!==source.width*r.scale||image.height!==source.height*r.scale){
        image.close()
        throw Error('incomplete canvas')
      }
      return image
    }catch(error){
      console.warn('Using original '+address,error.message)
      return source
    }
  }
}
