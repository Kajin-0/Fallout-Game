// Build panel only. Neither the player nor the editor reads a reference archive.
import {plans} from './construction.mjs'
import {generate,profiles,purposes,defaults} from './architecture.mjs'
import {unproject} from './world.mjs'
import {$,on,row,btn,num,toggle,value,number,select,confirmForm} from './forms.mjs'

function preview(canvas,d,reg){
  const g=canvas.getContext('2d'),{width:w,depth:h,plot}=d.plan
  const z=Math.min(218/w,148/(h+(plot?4:0)))
  g.translate(120-w*z/2,86-(h-(plot?4:0))*z/2)
  g.scale(z,z)
  for(const [i,j] of d.floor){
    g.fillStyle=j<0?'#465944':'#605646'
    g.fillRect(i,j,.99,.99)
  }
  for(const o of d.objects){
    const p=reg.get(o.proto)
    if(p.layer==='roof')continue
    const [x,y]=unproject({origin:[0,0]},o)
    if(p.axis){
      g.beginPath()
      g.moveTo(x,y)
      g.lineTo(x+(p.axis==='u'?p.span:0),y+(p.axis==='v'?p.span:0))
      g.lineWidth=(o.door?6:3)/z
      g.strokeStyle=o.door?'#ffb659':o.proto==='lattice'?'#65a6e6':'#dad7c8'
      g.stroke()
    }else{
      g.fillStyle='#89d9c1'
      g.fillRect(x-.28,y-.22,.56,.44)
    }
  }
}

export function buildingTool(api,kit,place){
  const reg=kit.reg
  let options=[],chosen=0
  confirmForm(api,'Generate a building',
    '<section class="wide" id="plans">'+
    row(select('purpose','Purpose',Object.entries(purposes)),select('region','Local materials',
      Object.entries(profiles).map(([id,p])=>[id,p.name])),select('outline','Footprint',Object.entries(plans)))+
    row(num('across','Across',6,6,12),num('deep','Depth',6,5,10),select('rooms','Rooms',['1','2']),
      select('entrySide','Entrance',['front','back','left','right']),num('seed','Seed',24,0,4294967295))+
    row(select('density','Furnishing',['working','light']),select('repair','Condition',['sound','mended']),
      toggle('fieldPlot','Fenced plot',true),btn('reroll','Next three'))+
    '<div id="variants"></div><p id="precedent"></p><p id="planNote" role="status"></p></section>',
    'Place on floor',()=>{
      if(!options[chosen])throw Error('Choose a valid plan first.')
      return place(options[chosen])
    })
  function choose(i){
    chosen=i
    const d=options[i]
    for(const el of $('variants').children)el.setAttribute('aria-pressed',+el.dataset.index===i)
    $('precedent').textContent=profiles[d.plan.profile].source
    $('planNote').textContent='Seed '+d.plan.seed+' · Amber door, blue lattice, green fitting. Check clearance after snapping. '+
      (d.plan.plot?'The cart opening stays clear. ':'')+
      (d.plan.condition==='mended'&&profiles[d.plan.profile].material!=='tin'?'No matched patches for this family. Intact courses retained.':'')
  }
  function refresh(){
    options=[]
    $('variants').replaceChildren()
    $('commitForm').disabled=true
    $('precedent').textContent=''
    try{
      const config={purpose:value('purpose'),width:number('across'),depth:number('deep'),rooms:Number(value('rooms')),
        profile:value('region'),shape:value('outline'),density:value('density'),side:value('entrySide'),
        plot:$('fieldPlot').checked,condition:value('repair')}
      let issue
      for(let i=0;i<3;i++){
        const seed=(number('seed')+i)>>>0
        let d
        try{d=generate(reg,{...config,seed})}catch(e){issue=e;continue}
        options.push(d)
        const el=document.createElement('button')
        const slot=options.length-1
        el.dataset.index=slot
        el.innerHTML='<canvas width="240" height="172"></canvas>Seed '+seed+' · '+d.floor.length+' tiles'
        el.onclick=()=>choose(slot)
        $('variants').appendChild(el)
        preview(el.firstChild,d,reg)
      }
      if(!options.length)throw issue
      choose(0)
      if(issue)$('planNote').textContent+=' Skipped an invalid plan. '+issue.message
      $('commitForm').disabled=false
      $('formError').hidden=true
    }catch(e){$('planNote').textContent=e.message}
  }
  $('plans').oninput=e=>{
    if(e.target.id==='purpose'){
      const k=value('purpose')
      $('region').value=defaults[k]
      $('across').value=k==='pump'?8:6
      $('fieldPlot').checked=k==='farm'
      $('fieldPlot').disabled=k!=='farm'
    }
    refresh()
  }
  on('reroll',()=>{
    $('seed').value=(Number(value('seed'))+3)>>>0
    refresh()
  })
  refresh()
}
