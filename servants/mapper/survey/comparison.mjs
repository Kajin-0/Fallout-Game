// One unedited floor in the same projection. The draft, registry, camera,
// selection and undo buffer stay owned by the main workspace.
import {compile} from '../world.mjs'
import {artwork,loadKit} from '../render.mjs'
import {manifest} from '../project.mjs'
import {sourceLevel} from './load.mjs'

export function comparison(button,repaint,error){
  let id,held=false,pending,picture
  function show(){
    button.textContent=!held?'Source':picture?'Source · '+id.split('-').at(-1):'Reading…'
    button.setAttribute('aria-pressed',String(held))
    repaint()
  }
  function release(){
    if(!held)return
    held=false
    show()
  }
  async function prepare(info){
    const page=await sourceLevel(info)
    const kit=await loadKit({survey:true,lazy:true,stream:true,original:true})
    const scene=compile(page,kit.reg)
    await kit.prepare(manifest(page,kit.reg).pieces)
    return {scene,visual:artwork(scene,kit.art)}
  }
  function press(info){
    if(!id||held)return
    held=true
    show()
    if(pending||picture)return
    const task=pending=prepare(info)
    task.then(pair=>{
      if(pending!==task)return
      picture=pair
      pending=null
      if(held)show()
    }).catch(e=>{
      if(pending!==task)return
      pending=null
      if(held){release();error(e.message,true)}
    })
  }
  function reset(info){
    release()
    const key=info?.source&&Number.isInteger(info.level)?info.source+'-'+info.level:null
    if(id!==key){id=key;pending=picture=null}
    button.hidden=!key
  }
  return {reset,release,press,get image(){return held&&picture},get active(){return held}}
}
