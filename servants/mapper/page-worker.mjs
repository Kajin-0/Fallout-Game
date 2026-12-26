// Local blobs only. Return ownership to the calling page, keeping no
// decoded image or URL index in the worker. The page owns eviction.
self.onmessage=async ({data:{id,source,args}})=>{
  let image
  try{
    image=await createImageBitmap(source,...args)
    self.postMessage({id,image},[image])
  }catch{
    image?.close()
    self.postMessage({id})
  }
}
