// Test switches are scoped to an open desk. The map, campaign and the
// editor's normal pick pass never inherit a temporary lamp state.
import {arrivalMap,compile} from './world.mjs'
import {artwork} from './render.mjs'
import {layerView} from './drafting.mjs'
import {illuminate,activeLight} from './lighting.mjs'
import {esc,$,on,row,btn,select,value,toggle} from './forms.mjs'

function keys(doc){
  const signals=new Map()
  const mark=(key,kind)=>{
    if(!key)return
    const group=signals.get(key)||new Set()
    group.add(kind)
    signals.set(key,group)
  }
  for(const v of doc.variations||[])mark(v.flag,v.extend?'ground + footprint':'ground')
  mark(doc.outage,'power cut')
  for(const o of doc.objects){
    mark(o.effectFlag,'piece')
    mark(o.effectUnless,'remove')
    mark(o.lamp?.enable,'on')
    mark(o.lamp?.outage,'off')
  }
  return [...signals].sort(([a],[b])=>a.localeCompare(b))
}

export function imagePane(api,board,split,save){
  const {canvas,ui,scene,doc,kit,hidden}=api.state()
  const source=api.display()
  if(!source)throw Error('Wait for artwork to finish loading.')
  const lights=[['','No grade'],['7','07 · Morning'],['12','12 · Day'],['19','19 · Dusk'],['22','22 · Night']]
  const choices=[['all','Base map · show fittings'],['clear','All flags off']]
  if(save){
    const day=save.minute%1440
    lights.push(['saved','Saved · '+[Math.floor(day/60),day%60].map(n=>String(n).padStart(2,'0')).join(':')])
    choices.push(['saved','Campaign flags'])
  }
  const entries=keys(doc)
  choices.push(['test','Try switches'])
  const options=entries.length?
    '<fieldset id="lampBoard"><legend>Ground, fittings and lights</legend>'+
    select('signals','Preview state',choices,save?'saved':'all')+
    entries.map(([k,tags],i)=>toggle('bit-'+i,esc(k)+' <small>'+esc([...tags].join(' / '))+'</small>',save?.flags[k])).join('')+
    '<small>For this image only. Map records and F5 do not change.</small></fieldset>':''
  board.innerHTML=split(select('frameType','Frame',[['page','Native map · visible layers'],['view','Editor viewport · include guides']])+
    select('backdrop','Roof coverage',[['cut','Interior cutaway'],['full','All roofs']],ui.cut?'cut':'full')+
    select('exposure','Light',lights,save?'saved':ui.hour??'')+
    options+'<p id="pixels"></p>'+row(btn('downloadPNG','Save PNG','affirm'),btn('actual','Inspect 1:1')),
    '<div id="frameBox"><canvas id="mapPNG"></canvas></div>')
  const c=$('mapPNG'),box=$('frameBox')
  function expose(){
    const viewport=value('frameType')==='view'
    $('exposure').disabled=$('backdrop').disabled=viewport
    if(entries.length)$('lampBoard').disabled=viewport
    c.width=viewport?canvas.width:doc.width;c.height=viewport?canvas.height:doc.height
    const g=c.getContext('2d')
    if(viewport)g.drawImage(canvas,0,0)
    else{
      const mode=entries.length?value('signals'):'all'
      const flags=mode==='all'?null:{}
      entries.forEach(([name],i)=>{
        const el=$('bit-'+i)
        if(mode!=='test')el.checked=mode==='saved'&&!!save?.flags[name]
        if(flags)flags[name]=el.checked
      })
      const page=arrivalMap(doc,flags)
      const staged=page===doc?scene:compile(page,kit.reg)
      const display=page===doc?source:artwork(layerView(staged,hidden),kit.art)
      display.draw(g,value('backdrop')==='cut',null,flags)
      const hour=value('exposure')
      if(hour&&activeLight(staged))illuminate(g,staged,display.reveal,hour==='saved'?save.minute:Number(hour)*60,flags||{})
    }
    $('pixels').textContent=c.width+' × '+c.height+' · '+doc.title
  }
  on('actual',()=>{
    const zoom=box.classList.toggle('original')
    $('actual').textContent=zoom?'Fit image':'Inspect 1:1'
    if(zoom){
      box.scrollTop=Math.max(0,(c.height-box.clientHeight)/2)
      box.scrollLeft=Math.max(0,(c.width-box.clientWidth)/2)
    }
  })
  let pan
  c.onpointerdown=e=>{
    if(e.button!==0||!box.classList.contains('original'))return
    c.setPointerCapture(e.pointerId)
    pan={x:e.clientX+box.scrollLeft,y:e.clientY+box.scrollTop}
    e.preventDefault()
  }
  c.onpointermove=e=>{
    if(!pan||!c.hasPointerCapture(e.pointerId))return
    box.scrollTo(pan.x-e.clientX,pan.y-e.clientY)
  }
  c.onlostpointercapture=()=>{pan=null}
  $('frameType').onchange=$('backdrop').onchange=$('exposure').onchange=expose
  if(entries.length){
    $('signals').onchange=expose
    entries.forEach((_,i)=>$('bit-'+i).onchange=()=>{
      $('signals').value='test'
      expose()
    })
  }
  on('downloadPNG',()=>c.toBlob(blob=>{
    if(!blob)return api.toast('This frame exceeds the browser export limit.',true)
    const a=document.createElement('a')
    a.href=URL.createObjectURL(blob)
    a.download=doc.id+'-'+(value('frameType')==='view'?'editor':value('backdrop'))+'.png'
    a.click()
    setTimeout(()=>URL.revokeObjectURL(a.href),1500)
  }))
  expose()
}
