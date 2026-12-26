import * as W from './world.mjs'
import {artwork} from './render.mjs'

import {page} from './project.mjs'
import {zoneFor} from './zone.mjs'

export async function mount(host,root,kit,back,active) {
  const doc=page(root,active)
  const scene=W.compile(doc,kit.reg)
  const visual=artwork(scene,kit.art)
  const zone=zoneFor(scene,visual,kit.art)
  const frame=document.createElement('iframe')
  frame.title='Servants playtest'
  const loaded=new Promise((ok,fail)=>{
    frame.onload=ok
    frame.onerror=()=>fail(Error('Cannot load the local game entry point'))
  })
  frame.src='../playtest.html?motionLab=1'
  host.replaceChildren(frame)
  // Only the ground cache feeds #plate. Walls, scenery and the roof go
  // through the live engine every frame, including the feet-sorted player.
  const plate=new Promise(resolve=>visual.base.toBlob(resolve))
  await loaded
  if (!frame.isConnected) return
  await frame.contentWindow.startMapperPlay(zone,await plate,back)
  if (frame.isConnected) frame.contentWindow.focus()
}
