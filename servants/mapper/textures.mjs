// Reviewed display-only layers. The canonical bitmap stays resident for
// pixel picking, seam masks, lighting and fallback. No map mutation.
async function digest(bytes) {
  const h=await crypto.subtle.digest('SHA-256',bytes)
  return Array.from(new Uint8Array(h),n=>n.toString(16).padStart(2,'0')).join('')
}
const same=(a,b)=>JSON.stringify(a)===JSON.stringify(b)
async function paint(root,r){
  if(!/^[a-f0-9]{64}$/.test(r.hash))throw Error('bad paint identity')
  const response=await fetch(new URL('art/'+r.hash+'.png',root))
  if(!response.ok)throw Error('missing paint')
  const bytes=await response.arrayBuffer()
  if(await digest(bytes)!==r.hash)throw Error('changed paint')
  return new Blob([bytes],{type:'image/png'})
}

// Validate the entire family before displaying the first member. Keep
// encoded blobs for the session, letting normal residency own decoded art.
export function textures(root,table,pieces=[],reference){
  const approved=new Map()
  async function family(r){
    const set=new Map(),names=r.members
    if(!Array.isArray(names)||names.length<2||new Set(names).size!==names.length)
      throw Error('incomplete assembly')
    for(const name of names){
      const m=table[name]
      if(!m||m.kind+'/'+m.id!==name||!same(m.members,names)||m.scale!==r.scale)
        throw Error('incomplete assembly '+name)
      let socket,size,identity,view,keys
      if(m.kind==='frame'){
        const p=pieces.find(p=>p.id===m.id)
        socket=[p.layer,p.axis,p.span,p.opening,p.pivot,p.width,p.height,p.overhang]
        size=p.pixels
        identity=p.rgbaSHA256
        view=p.orientation??null
        keys=1
        if(reference?.fixtures?.[m.id]&&!names.includes('fixtures/'+m.id))throw Error('missing strip')
      }else if(m.kind==='fixtures'&&names.includes('frame/'+m.id)){
        const f=reference?.fixtures?.[m.id]
        if(!f)throw Error('missing housing')
        socket=[f.x,f.y,f.rate]
        view=[f.x,f.y]
        keys=f.count
        const bytes=Uint8Array.from(atob(f.png),c=>c.charCodeAt(0))
        identity=await digest(bytes)
        const original=await createImageBitmap(new Blob([bytes],{type:'image/png'}))
        size=[original.width,original.height]
        original.close()
      }else throw Error('unknown assembly member')
      if(!same(socket,m.socket)||!same(view,m.view)||identity!==m.identity||m.keys!==keys)
        throw Error('changed socket '+name)
      const blob=await paint(root,m)
      const image=await createImageBitmap(blob)
      const actual=[image.width,image.height]
      image.close()
      if(!same(actual,size.map(n=>n*r.scale))||!same(actual,m.canvas))throw Error('incomplete canvas '+name)
      set.set(name,blob)
    }
    return set
  }
  return async function texture(kind,id,source,view,keys,identity){
    const address=kind+'/'+id,r=table?.[address]
    if(!r)return source
    try{
      if(r.id!==id||r.kind!==kind||r.keys!==keys||![1,2,4,8].includes(r.scale)||
         !same(r.view,view))throw Error('wrong view or strip')
      if(!identity){
        const raw=await fetch(source.src)
        if(!raw.ok)throw Error('missing source')
        identity=await digest(await raw.arrayBuffer())
      }
      if(identity!==r.identity)throw Error('stale registration')
      let blob
      if(r.members){
        const name=JSON.stringify(r.members)
        if(!approved.has(name))approved.set(name,family(r))
        blob=(await approved.get(name)).get(address)
        if(!blob)throw Error('undeclared member')
      }else blob=await paint(root,r)
      const image=await createImageBitmap(blob)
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
