import {esc} from '../forms.mjs'
import {survey} from './print.mjs'
import {markers} from './saddles.mjs'
import {line} from './roads.mjs'
import {position,journey,locate,bearing} from './bearing.mjs'
import {fogStep,fogCols,fogRows,away} from './explore.mjs'
import {lines} from './pickets.mjs'
import {chart,width,height} from './country.mjs'
export {survey}

export function printMap(canvas,routes,ready=()=>{}){
  const fallback=()=>{survey(canvas,routes);ready()}
  if(!window.Worker||!window.OffscreenCanvas)return fallback()
  try{
    const worker=new Worker(new URL('./print.mjs',import.meta.url),{type:'module'})
    worker.onerror=e=>{e.preventDefault();worker.terminate();fallback()}
    worker.onmessage=e=>{
      canvas.width=e.data.width;canvas.height=e.data.height
      canvas.getContext('2d').drawImage(e.data,0,0)
      e.data.close()
      worker.terminate()
      ready()
    }
    worker.postMessage(routes)
    return ()=>worker.terminate()
  }catch{fallback()}
}
export function paperPoint(svg,e){
  // getScreenCTM removes letterboxing, page scaling and browser zoom.
  const {x,y}=new DOMPoint(e.clientX,e.clientY).matrixTransform(svg.getScreenCTM().inverse())
  return [Math.round(x),Math.round(y)]
}
const masks=new WeakMap()
function cloud(canvas,sv){
  const known=masks.get(canvas)
  if(known?.fog===sv.fog)return
  const g=canvas.getContext('2d')
  if(!known){
    canvas.width=width
    canvas.height=height
  }
  const nib=known?.nib||document.createElement('canvas')
  nib.width=fogCols;nib.height=fogRows
  const pen=nib.getContext('2d'),stamp=pen.createImageData(fogCols,fogRows)
  for(let i=0;i<sv.fog.length;i++){
    const here=sv.fog[i]
    stamp.data.set([8,23,21,here==='2'?0:here==='1'?32:139],i*4)
  }
  pen.putImageData(stamp,0,0)
  g.clearRect(0,0,width,height)
  g.drawImage(nib,0,0,fogCols*fogStep,fogRows*fogStep)
  masks.set(canvas,{nib,fog:sv.fog})
}
const route=p=>'<polyline points="'+p.map(a=>a.join(',')).join(' ')+'"/>'
const drawLine=(path,klass)=>'<g class="route '+klass+'">'+route(path).repeat(2)+'</g>'
function pin(site,id,style,visit,seen,selectable){
  const {x,y}=site
  const status=visit?'visited':seen?'sighted':'reported'
  const key=selectable?'data-post="'+id+'" role="button" aria-label="'+esc(site.title)+' · '+status+'" tabindex="0"':''
  const offset=site.side==='below'||id==='wells'&&!site.side||y<50?29:-20
  const anchor=x<92?'start':x>828?'end':'middle'
  const glyph=site.find?'<path d="M-5 5V-10L6 -6L-5 -2M-8 6H-1"/>':visit?'<circle r="7"/>':previous(seen)
  return '<g '+key+' class="pin '+style+(visit?' stamped':seen?' spotted':' rumor')+'" transform="translate('+x+','+y+')">'+
    '<circle r="15" opacity="0"/>'+glyph+
    '<text y="'+offset+'" text-anchor="'+anchor+'">'+esc(site.title)+'</text></g>'
}
const previous=seen=>'<path d="M0 -8L8 0L0 8L-8 0Z"/>'+(seen?'<circle r="2"/>':'')
const compass='<g class="compass" transform="translate(854,508)"><circle r="27"/><circle r="31"/><path d="M-37 0H37 M0 -35V36 M-19 -19L19 19 M-19 19L19 -19"/><path d="M0 -35L-7 13L0 6L7 13Z" fill="#e9cf93"/><text y="-43" text-anchor="middle">N</text></g>'
export function plot(svg,routes,r,active,playable){
  const trip=r.trip,sv=r.survey,path=trip&&journey(routes,trip)
  const known=id=>routes.sites[id].map&&r.known[id]
  const grid=svg.parentNode.querySelector('#veil')
  const all=Object.keys(routes.sites).filter(known)
  const tracks=routes.links.filter(l=>known(l.a)&&known(l.b)).map(l=>{
    const hot=!away(r)&&(l.a===r.at&&l.b===active||l.b===r.at&&l.a===active)
    return drawLine(line(routes,l),hot?'lit':'')
  })
  const tags=all.map(id=>pin(routes.sites[id],id,!away(r)&&r.at===id?'current':id===active?'chosen':'',
    r.visits[id],sv.seen[id],playable.includes(id)))
  const seams=chart(routes).spec.regions.filter(a=>sv.lines?.[a.id]&&lines[a.id]).map(a=>
    '<polygon class="cordon" stroke="'+lines[a.id].ink+'" points="'+a.points.map(p=>p.join(',')).join(' ')+'"/>')
  const cuts=markers(routes,sv.cuts).map(c=>drawLine(c.line,'saddle')).join('')
  svg.innerHTML=compass+seams.join('')+tracks.join('')+cuts+(path?drawLine(path.points,'lit march'):'')+
    (trip?.walk&&!trip.to?'<path class="goal" transform="translate('+trip.walk.goal+')" d="M-8 -8L8 8M8 -8L-8 8"/>':'')+
    '<polyline id="forecastLine"/><g id="traffic"/>'+tags.join('')+
    '<path id="reticle" visibility="hidden" d="M-15 0H-4 M15 0H4 M0 -15V-4 M0 15V4"/>'+
    '<g id="you"><circle r="16"/><circle r="9"/><path d="M0 -6 L5 4 L0 2 L-5 4Z"/></g>'
  const marker=svg.querySelector('#you')
  const labels=[...svg.querySelectorAll('.pin text')].map((label,i)=>{
    const {x,y,title}=routes.sites[all[i]]
    return {label,x,y,offset:Number(label.getAttribute('y')),reach:title.length*4.6+17}
  })
  return ()=>{
    cloud(grid,sv)
    const at=position(routes,r)
    const angle=trip?bearing(locate(path,Math.max(0,trip.done-2)),locate(path,trip.done+2)):0
    // Keep the party legible when approaching along a northbound spur.
    for(const {label,x,y,offset,reach} of labels){
      const under=Math.abs(at[0]-x)<reach&&Math.abs(at[1]-y-offset+6)<24
      const dy=under&&y>46&&y<height-46?(offset>0?-24:33):offset
      if(label.getAttribute('y')!==String(dy))label.setAttribute('y',dy)
    }
    marker.setAttribute('transform','translate('+at+') rotate('+angle+')')
    return at
  }
}
