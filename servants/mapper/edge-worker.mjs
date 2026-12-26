import {bankEdge} from './excavation.mjs'

self.onmessage=({data})=>{
  const surface=new OffscreenCanvas(data.width,data.height)
  bankEdge(surface.getContext('2d'),data)
  const edge=surface.transferToImageBitmap()
  self.postMessage(edge,[edge])
}
