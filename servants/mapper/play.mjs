import * as X from './project.mjs'
import {prepare,createSession} from './session.mjs'

export async function mount(host,root,kit,back,active,options={}) {
  const frame=document.createElement('iframe')
  frame.title=options.direct?'Servants of the Gate':'Servants playtest'
  const loaded=new Promise((ok,fail)=>{
    frame.onload=ok
    frame.onerror=()=>fail(Error('Cannot load the local game entry point'))
  })
  frame.src='../playtest.html?motionLab=1'+(options.benchmark?'&trial=227404':'')
  host.replaceChildren(frame)
  // Only terrain and contact shade feed the plate. All objects, roofs and
  // bodies are real depth-sorted draws on the live Servants canvas.
  const session=X.isProject(root)?createSession(root,kit,frame,{...options,active,exit:back}):null
  const [{zone,blob}]=await Promise.all([session?session.prepare():prepare(root,kit),loaded])
  if(!frame.isConnected)return
  await frame.contentWindow.startMapperPlay(zone,blob,back,session)
  if(frame.isConnected)frame.contentWindow.focus()
  return session
}
