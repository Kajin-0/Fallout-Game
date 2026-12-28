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
  const district=root.edition===5&&X.page(root,active)?.district
  if(root.districtPilot===1||district)query.set('frontier','1')
  if(options.benchmark)query.set('trial','227404')
  const params=new URL(location.href).searchParams
  for(const key of ['animation','quality'])if(params.has(key))query.set(key,params.get(key))
  frame.src='../playtest.html?'+query
  host.replaceChildren(frame)
  if(root.districtPilot===1||district){
    const {pilotDraft}=await import('./frontier/apron.mjs')
    const drafts=district?root.maps.filter(m=>m.district):pilotDraft(root,kit.reg)
    await loaded
    if(!frame.isConnected)return
    const w=frame.contentWindow,noop=()=>{}
    let game
    const notice=()=>game?.warn('District preview. F5 returns to the layout. Use the game launcher for campaign saves.')
    const enter=()=>{
      if(district){
        const z=w.SERVANTS_ZONES[district]
        if(z&&district!=='processingGate')w.travelToZone(district,z.start,true)
      }else if(active==='outer-court')w.travelToZone('outerCourtyard',[265,715],true)
    }
    game=await w.openDistrict({pilot:()=>({kit,drafts,edition:root.edition}),preview:back,paused:()=>false,
      clock:noop,crossed:noop,dismissed:noop,menu:notice,quick:notice,road:notice,
      started:enter
    })
    enter()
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
