// Keep full-project navigation checks off the pointer path.
import {audit} from './project.mjs'
import {examineSwap} from './edit-index.mjs'
self.onmessage=event=>{
  try{
    const {root,base,spec}=event.data
    self.postMessage({data:spec?examineSwap(root,base,spec):audit(root,base)})
  }catch(e){self.postMessage({error:e.message})}
}
