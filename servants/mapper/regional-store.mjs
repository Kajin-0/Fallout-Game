// A regional document is already >1 MB. Three copies and a handful of
// game slots can fill localStorage. Keep snapshots together in IndexedDB,
// apart from the existing v1 editor and both campaign save namespaces.
const dbName='servants.mapper.regions.v1',table='frontier'
const inside=k=>['saved','previous','draft','recovery'].includes(k)
export const regional=r=>r?.format==='servants.project'&&r.id==='frontier'
export const legacy='servants.mapper.v1.project.saved.frontier'
function connect(rebuild=false){
  return new Promise((accept,reject)=>{
    const independent=typeof rebuild==='string'&&/^(m01|survey-[a-z0-9-]{1,35})$/.test(rebuild)
    const q=indexedDB.open(independent?dbName+'.'+rebuild:rebuild==='f06'?dbName+'.f06':rebuild?dbName+'.f05':dbName,1)
    q.onupgradeneeded=()=>q.result.createObjectStore(table)
    q.onsuccess=()=>{const db=q.result;db.onversionchange=()=>db.close();accept(db)}
    q.onerror=()=>reject(q.error)
    q.onblocked=()=>reject(Error('Close other editor tabs and reload the project.'))
  })
}
function readStore(db){
  return new Promise((done,fail)=>{
    const tx=db.transaction(table),all=tx.objectStore(table).getAll()
    tx.oncomplete=()=>done(Object.fromEntries(all.result.filter(a=>a&&inside(a.key)&&typeof a.text==='string').map(a=>[a.key,a])))
    tx.onabort=()=>fail(tx.error)
  })
}
export async function savedFrontier(rebuild=false){
  let db
  try{
    db=await connect(rebuild)
    const entries=await readStore(db)
    if(entries.saved)return entries.saved.text
  }finally{db?.close()}
  return rebuild?null:localStorage.getItem(legacy)
}

export async function archive(rebuild=false){
  const db=await connect(rebuild),cache=await readStore(db)
  let queue=Promise.resolve()
  const get=key=>cache[key]?.text
  function flush(key,text,page){
    const write=()=>new Promise((done,fail)=>{
      const tx=db.transaction(table,'readwrite'),store=tx.objectStore(table),q=store.get(key)
      let failure,next,older
      q.onsuccess=()=>{
        const current=q.result
        if(current?.text===text&&current?.page===page){next=current;return}
        // A late write from a second editor must never discard a newer
        // manual save. Test under the same lock as the swap.
        if(current?.stamp!==cache[key]?.stamp){
          failure=Error('Another tab updated this '+key+'. Export JSON before reloading.')
          tx.abort()
          return
        }
        if(key==='saved'&&current&&current.text!==text){
          older={...current,key:'previous'}
          store.put(older,'previous')
        }
        next={key,text,page,stamp:Math.max(Date.now(),(current?.stamp||0)+1)}
        store.put(next,key)
      }
      tx.onabort=()=>fail(failure||tx.error||Error('Regional save interrupted.'))
      tx.oncomplete=()=>{
        cache[key]=next
        if(older)cache.previous=older
        done()
      }
    })
    const request=queue.then(write)
    queue=request.catch(()=>{})
    return request
  }
  return {get,flush,entries:()=>Object.values(cache),revision:k=>cache[k],settled:()=>queue}
}
