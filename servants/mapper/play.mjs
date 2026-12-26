import * as X from './project.mjs'
import {prepare,createSession} from './session.mjs'

export async function mount(host,root,kit,back,active,options={}) {
  const frame=document.createElement('iframe')
  frame.title=options.direct?'Servants of the Gate':'Servants playtest'
  const loaded=new Promise((ok,fail)=>{
    frame.onload=ok
    frame.onerror=()=>fail(Error('Cannot load the local game entry point'))
  })
  const query=new URLSearchParams({motionLab:'1'})
  if(root.districtPilot===1)query.set('frontier','1')
  if(options.benchmark)query.set('trial','227404')
  const params=new URL(location.href).searchParams
  for(const key of ['animation','quality'])if(params.has(key))query.set(key,params.get(key))
  frame.src='../playtest.html?'+query
  host.replaceChildren(frame)
  if(root.districtPilot===1){
    const {pilotDraft}=await import('./frontier/apron.mjs')
    const drafts=pilotDraft(root,kit.reg)
    await loaded
    if(!frame.isConnected)return
    const w=frame.contentWindow,noop=()=>{}
    let game
    const notice=()=>game?.warn('Intake preview. F5 returns to the layout. Use the pilot launcher for a campaign save.')
    game=await w.openDistrict({pilot:()=>({kit,drafts}),preview:back,paused:()=>false,
      clock:noop,crossed:noop,dismissed:noop,menu:notice,quick:notice,road:notice,
      started(){if(active==='outer-court')w.travelToZone('outerCourtyard',[265,715],true)}
    })
    if(active==='outer-court')w.travelToZone('outerCourtyard',[265,715],true)
    if(frame.isConnected)w.focus()
    return
  }
  // Only terrain and contact shade feed the plate. All objects, roofs and
  // bodies are real depth-sorted draws on the live Servants canvas.
  const session=X.isProject(root)?createSession(root,kit,frame,{...options,active,exit:back}):null
  const [{zone,blob}]=await Promise.all([session?session.prepare():prepare(root,kit),loaded])
  if(!frame.isConnected)return
  await frame.contentWindow.startMapperPlay(zone,blob,back,session)
  if(frame.isConnected)frame.contentWindow.focus()
  return session
}
