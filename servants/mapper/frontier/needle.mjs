import {$,esc} from '../forms.mjs'
import {span,hour} from './almanac.mjs'
import {position,station,obstacle,darkness} from './bearing.mjs'
import {paperPoint} from './survey.mjs'
import {chart,point} from './country.mjs'
import {preview} from './explore.mjs'

// A reticle belongs to the paper, not to the world cursor in the iframe.
export function needle(app,permitted,depart){
  const svg=$('survey'),card=$('reading')
  const routes=()=>app.root.routes
  const ledger=()=>app.active.road
  const current=()=>position(routes(),ledger())
  let target=null,keyed=false,request=0
  function clear(){
    target=null
    card.hidden=true
    $('reticle')?.setAttribute('visibility','hidden')
    $('forecastLine')?.removeAttribute('points')
    svg.classList.remove('impassable')
  }
  function paint(){
    if(!target||!$('reticle')||!permitted())return clear()
    const pos=station(target),area=chart(routes()).at(target)
    let note='',path='',bad=false,rating=''
    try{
      const q=preview(routes(),ledger(),app.live.state,target)
      note=span(q.minutes)+' · '+hour(q.arrival)+(q.expires?' · crosses expiry':'')
      if(q.path.via.length)note+=' · '+q.path.via.join(' / ')
      const danger=q.path.risk
      rating=(danger<13?'Quiet':danger<21?'Exposed':'Dangerous')+' ground · '+(darkness(q.arrival)?'night':'day')+' arrival'
      path=q.path.points.map(p=>p.join(',')).join(' ')
    }catch(e){note=e.message;bad=true}
    $('reticle').setAttribute('visibility','visible')
    $('reticle').setAttribute('transform','translate('+target+')')
    $('forecastLine').setAttribute('points',path)
    svg.classList.toggle('impassable',bad)
    card.hidden=false
    card.classList.toggle('other',target[0]<385&&target[1]>426)
    card.innerHTML='<small>'+esc(pos)+'</small><b>'+esc(area?.label||'Survey limit')+'</b><span>'+
      esc(note)+'</span>'+(rating?'<span>'+esc(rating)+'</span>':'')+(area?.rate?'<span>'+esc((area.area?.label||'Open country')+(area.road?' · track':'')+(bad?'':' · '+(keyed?'Enter':'Click')+' to walk'))+'</span>':'')
  }
  function aim(e){
    keyed=false
    if(e.target.closest('.pin')||!permitted())return clear()
    const p=paperPoint(svg,e)
    if(!point(p))return clear()
    target=p
    if(!request)request=requestAnimationFrame(()=>{request=0;paint()})
  }
  svg.addEventListener('pointermove',aim)
  svg.addEventListener('pointerleave',()=>{if(!keyed)clear()})
  svg.addEventListener('click',e=>{
    if(e.target.closest('.pin')||!permitted())return
    const p=paperPoint(svg,e)
    if(!point(p))return
    e.stopPropagation()
    if(obstacle(routes(),p)){target=p;paint();return}
    clear()
    depart(p)
  })
  const arrows={ArrowLeft:[-1,0],ArrowRight:[1,0],ArrowDown:[0,1],ArrowUp:[0,-1]}
  function key(e){
    if(!permitted()||e.altKey||e.ctrlKey||e.metaKey)return false
    if(Object.hasOwn(arrows,e.key)){
      e.preventDefault()
      const step=e.shiftKey?32:8
      const p=(target||current()).map((n,i)=>Math.round(n)+arrows[e.key][i]*step)
      svg.focus({preventScroll:true})
      keyed=true
      if(point(p))target=p
      paint()
      return true
    }
    if(e.key==='Enter'&&keyed&&e.target===svg&&target&&!e.repeat){
      e.preventDefault();const p=target;clear();depart(p);return true
    }
    return false
  }
  return {key,clear,paint}
}
