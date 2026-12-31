// Local references desk only. Keep preview work off the live project.
import {$,on,select,num,number,value,btn,row,confirmForm} from '../forms.mjs'
import {sourceLevel} from '../survey/load.mjs'
import {validate} from '../project.mjs'
import {detached,dirt,name} from './plan.mjs'
import {example,examples} from './layouts.mjs'
import {sources,compiler,compose} from './compose.mjs'

export function tint(c,t){
  if(c.type==='water')return '#427384'
  if(c.type!=='play')return '#504f4c'
  if(c.route===0)return '#ffdd78'
  if(c.protected)return '#ac6748'
  if(!c.legal)return '#8d8781'
  return t.mass>.66?'#59935d':t.mass>.43?'#667749':'#595842'
}
function diagram(canvas,preview,paint){
  const {map,plan}=preview,g=canvas.getContext('2d')
  const pts=[...plan.cells.values()],xs=pts.map(p=>p.x),ys=pts.map(p=>p.y)
  const x=Math.min(...xs),y=Math.min(...ys)
  const z=Math.min((canvas.width-20)/(Math.max(...xs)-x+84),(canvas.height-20)/(Math.max(...ys)-y+64))
  const tx=(canvas.width-z*(Math.max(...xs)+x))/2,ty=(canvas.height-z*(Math.max(...ys)+y))/2
  g.fillStyle='#171d1b';g.fillRect(0,0,canvas.width,canvas.height)
  for(const c of pts){
    g.fillStyle=tint(c,plan.tiles.get(c.addr))
    g.fillRect(tx+z*(c.x-42),ty+z*(c.y-16),84*z+.5,32*z+.5)
  }
  g.fillStyle='#f5f1d7'
  for(const group of map.landscape.groups)for(const o of group.objects){
    g.beginPath();g.arc(tx+z*o.x,ty+z*o.y,2,0,2*Math.PI);g.fill()
  }
  canvas.onclick=e=>{
    const r=canvas.getBoundingClientRect()
    const x=((e.clientX-r.left)*canvas.width/r.width-tx)/z
    const y=((e.clientY-r.top)*canvas.height/r.height-ty)/z
    const closest=pts.find(c=>Math.abs(c.x-x)<=42&&Math.abs(c.y-y)<=16)
    if(closest?.addr)paint(closest.addr)
  }
}
export function landscape(api){
  const {doc,root,kit}=api.state(),reg=kit.reg
  const eligible=detached(doc)&&!root.m01&&!root.survey&&!root.edition
  const kinds=Object.entries(examples).map(([id,d])=>[id,d.label])
  const profile=doc.landscape?.profile||doc.id.replace(/^plain-/,'')
  const targets=[['new','New bare project']]
  if(eligible)targets.unshift(['draft','This floor'])
  const opts=structuredClone(doc.landscapeInput||{})
  opts.zones??={}
  const zones=['auto','keep','clear','sparse','grove','wear','back','inside']
  let preview,make
  confirmForm(api,'Compose landscape',
    row(select('landTarget','Destination',targets),select('landKind','Landscape',kinds,profile))+
    '<p id="landIntro">Open an empty layout, then choose Compose landscape again to plan it.</p>'+
    '<div id="landFields">'+row(num('landSeed','Seed',doc.landscape?.seed??24,0,4294967295),
    select('landPaint','Ground',[['mask','Use saved paint mask'],['all','Allow all exposed EDG soil']]),btn('landPreview','Preview'))+
    '<div id="landPlan" hidden><canvas id="landGraph" width="800" height="340" style="width:100%;cursor:crosshair"></canvas>'+
    '<p>Gold routes · rust buffers · grey reserved · green density · white placements</p>'+
    row(select('landZone','Click a floor tile to replan',zones,'clear'),'<span id="landStats"></span>')+
    '</div></div>','Open bare layout',async()=>{
      const id=value('landKind')
      if(value('landTarget')==='new'){
        const src=await sourceLevel({source:examples[id].source,level:0})
        if(!current())return 'keep'
        const project=example(reg,id,src)
        validate(project,reg)
        api.replace(project,'')
      }else if(preview&&current())return api.edit(m=>Object.assign(m,preview.map),[])
      else throw Error('Preview this plan first.')
    })
  const canvas=$('landGraph'),commit=$('commitForm'),trigger=$('landPreview')
  const current=()=>canvas.isConnected&&$('dialog').open&&api.state().doc===doc
  const reset=()=>{
    const fresh=value('landTarget')==='new'
    preview=null
    commit.disabled=!fresh
    commit.textContent=fresh?'Open bare layout':'Bake on this floor'
    $('landIntro').hidden=!fresh
    $('landFields').hidden=fresh
    $('landPlan').hidden=true
    $('formError').hidden=true
  }
  for(const id of ['landTarget','landKind','landSeed','landPaint'])$(id).oninput=reset
  reset()
  async function redraw(){
    reset()
    trigger.disabled=true
    try{
      if(!make){
        const sites=await Promise.all(sources.map(async source=>[source,await sourceLevel({source,level:0})]))
        make=compiler(reg,Object.fromEntries(sites))
      }
      if(!current()||value('landTarget')!=='draft')return
      const constraints={...opts}
      if(value('landPaint')==='all')constraints.paint=Object.keys(doc.terrain).filter(k=>dirt(name(reg,doc.terrain[k])))
      preview=compose(doc,reg,make,{profile:value('landKind'),seed:number('landSeed'),constraints})
      diagram(canvas,preview,k=>{
        opts.zones[k]=value('landZone')
        redraw()
      })
      const {groups,tiles,parts}=preview.stats
      $('landStats').textContent=tiles+' tiles · '+groups+' groups · '+parts+' parts'
      $('landPlan').hidden=false
      commit.disabled=false
    }catch(e){
      if(current()){
        $('formError').textContent=e.message
        $('formError').hidden=false
      }
    }finally{trigger.disabled=false}
  }
  on('landPreview',redraw)
}
