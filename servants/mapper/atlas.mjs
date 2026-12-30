import {printDefaults} from './drafting.mjs'
import * as W from './world.mjs'
import * as X from './project.mjs'
import {drawPiece,path} from './render.mjs'
import {channels} from './spatial.mjs'
import {$,esc,on,btn,row,select,input,num,toggle,value,number,confirmForm,area} from './forms.mjs'

export function channelsForm(state){
  const names={move:'Movement',shot:'Shots',sight:'Vision',damage:'Blast',interact:'Reach',light:'Light',sound:'Sound',cover:'Cover'}
  return '<div class="mask-grid">'+channels.map(k=>['light','sound','cover'].includes(k)?
    num('mask-'+k,names[k]+' %',Math.round(+state[k]*100),0,100):toggle('mask-'+k,'Block '+names[k].toLowerCase(),state[k])).join('')+'</div>'
}
export const readChannels=()=>Object.fromEntries(channels.map(k=>[k,$('mask-'+k).type==='number'?number('mask-'+k)/100:$('mask-'+k).checked]))

export function physics(api,entry){
  const {o,p}=entry
  const wall=p.layer==='walls'
  const extra=wall?'':row(num('scaleP','Scale %',Math.round((o.scale||1)*100),25,300),num('depthP','Depth bias',o.depth||0,-256,256))+
    '<details><summary>Compound footprint · local floor pixels</summary><p>Convex pieces around the floor pin. An empty list restores the ellipse. Each piece may override channels.</p>'+
    area('parts','Shapes',JSON.stringify(o.footprints||[],null,2),6)+
    btn('example','Use measured bounds')+'</details>'
  confirmForm(api,'Physical layers · '+(o.label||p.label),channelsForm(entry.flags)+
    '<p>Light and sound are absorbed by the given percentage. Cover reduces aim by up to 60 points. Shots and blast are separate.</p>'+extra+
    input('behind','Draw before these IDs, separated by spaces',(o.behind||[]).join(' '),'maxlength="900"')+
    (p.opening?toggle('doorP','Working door',!!o.door)+row(toggle('opened','Open at start',o.door?.open),toggle('locked','Locked',o.door?.locked)):'')+
    toggle('revertMask','Restore prototype masks',false),'Apply layers',()=>{
      const settings=readChannels()
      const behind=value('behind').split(/\s+/).filter(Boolean)
      const reset=$('revertMask').checked
      const parts=wall?[]:JSON.parse(value('parts'))
      X.ensure(Array.isArray(parts),'Shapes must be a list')
      const scale=wall?1:number('scaleP')/100,depth=wall?0:number('depthP')
      return api.edit(m=>{
        const obj=m.objects.find(item=>item.id===o.id)
        if(reset){delete obj.channels;delete obj.solid;delete obj.sight}
        else {
          obj.channels=settings
          delete obj.solid;delete obj.sight
        }
        if(parts.length)obj.footprints=parts
        else delete obj.footprints
        if(!wall){obj.scale=scale;obj.depth=depth}
        if(behind.length)obj.behind=behind
        else delete obj.behind
        if(p.opening){
          if($('doorP').checked)obj.door={...obj.door,open:$('opened').checked,locked:$('locked').checked}
          else delete obj.door
        }
      })
    })
  on('example',()=>{
    const [x=23,y=14]=p.foot
    $('parts').value=JSON.stringify([{poly:[[-x,-y],[x,-y],[x,y],[-x,y]]}],null,2)
  })
}

export async function inspect(api,id,desk){
  const {root,kit,base,doc}=api.state()
  const p=kit.reg.get(id),source=p.projectArt?{file:p.projectArt}:kit.catalog.sources[p.source]
  const count=m=>p.layer==='terrain'?Object.values(m.terrain).filter(k=>k===p.id).length:m.objects.filter(o=>o.proto===p.id).length
  const total=X.documents(root).reduce((n,m)=>n+count(m),0)
  const facing=p.orientation||p.axis||'fixed'
  const physical=p.channels?.move??!!p.foot.length
  const facts={'Family':p.family||p.layer,'Material':p.material||p.tags.join(' · '),'Orientation':facing,
    'Source':source.file.split('/').at(-1),'Crop':p.rect.join('  '),'Source pixels':p.pixels.join(' × '),'Placement':count(doc)+' here · '+total+' total',
    ...(p.legacyIssue?{'Compatibility only':p.legacyIssue}:{}),
    'Review':'Grade '+p.grade+' · '+(p.approved?'approved':'review')+' · '+(p.review||[]).join(', ')}
  await kit.prepare?.([id])
  const ref=kit.catalog.guides?.[p.id]?.file
  api.show(p.label+'  /  '+p.id,'<div class="wide"><section><div class="inline">'+btn('nativeView','Full resolution')+
    btn('scaleView','Game scale')+(ref?btn('originalView','Old sheet'):'')+'</div><div class="stage" id="inspectStage"></div>'+
    '<p>Crosshair marks the pin. Orange shows occupied ground. Old-sheet crops use approximate registration and stay out of play.</p>'+
    '<div class="facts">'+Object.entries(facts).map(([k,v])=>'<span>'+esc(k)+'</span><span>'+esc(v)+'</span>').join('')+
    '</div><code>'+esc(p.rgbaSHA256)+'</code></section><section>'+
    row(btn('favorite',desk.favorites.has(id)?'★ Favorited':'☆ Favorite'),btn('assetUse','Use brush','affirm'))+
    '<h3>Project prototype</h3><p>Defaults apply across this project. Values set on individual objects win.</p>'+
    (X.isProject(root)?input('matP','Material',p.material||'')+input('familyP','Collection',p.family||'')+
      row(select('gradeP','Grade',['A','B','C'],p.grade),toggle('approvedP','Approved',p.approved))+
      (p.layer==='props'?row(num('pinX','Anchor X',p.pivot[0],0,1,'any'),num('pinY','Anchor Y',p.pivot[1],0,1,'any'))+
        row(num('footX','Radius X',p.foot[0]||20,1,280),num('footY','Radius Y',p.foot[1]||12,1,280))+
        toggle('physicalP','Set a solid footprint',physical):'')+
      row(btn('applyP','Update','affirm'),btn('resetP','Restore')):'<p>Use World → Start project to edit shared defaults.</p>')+
    '<p id="inspectorError" class="error"></p></section></div>')
  const stage=$('inspectStage')
  function canvas(w,h){
    const c=document.createElement('canvas');c.width=w;c.height=h;stage.replaceChildren(c)
    return c.getContext('2d')
  }
  function native(){
    const pic=kit.art.get(p.id).image
    const g=canvas(pic.width,pic.height)
    g.drawImage(pic,0,0)
    const x=p.pivot[0]*pic.width,y=p.pivot[1]*pic.height
    g.strokeStyle='#99fff3';g.lineWidth=2
    g.beginPath();g.moveTo(x-11,y);g.lineTo(x+11,y);g.moveTo(x,y-11);g.lineTo(x,y+11);g.stroke()
  }
  function scale(){
    const e=W.describePlacement({x:0,y:0,id:'preview',proto:p.id,...printDefaults(p)},kit.reg)
    const r=e.rect,l=Math.min(-30,r.x-20),t=Math.min(-160,r.y-18)
    const g=canvas(Math.max(224,Math.ceil(r.x+r.w-l+25)),Math.ceil(Math.max(48,r.y+r.h+26)-t))
    g.translate(-l,-t)
    drawPiece(g,e,kit.art)
    if(e.solid)for(const shape of e.shapes){
      path(g,shape);g.fillStyle='#f092583b';g.fill();g.strokeStyle='#ff9966';g.stroke()
    }
    g.strokeStyle='#bcead9';g.beginPath();g.moveTo(-8,0);g.lineTo(8,0);g.moveTo(0,8);g.lineTo(0,-8);g.stroke()
  }
  scale();on('scaleView',scale);on('nativeView',native)
  on('originalView',()=>{const img=new Image();img.src='kit/'+ref;stage.replaceChildren(img)})
  on('favorite',()=>{
    if(desk.favorites.has(id))desk.favorites.delete(id)
    else desk.favorites.add(id)
    $('favorite').textContent=desk.favorites.has(id)?'★ Favorited':'☆ Favorite'
    desk.remember();api.list()
  })
  on('assetUse',()=>{$('dialog').close();desk.tab('assets');api.activate(id)})
  function change(reset){
    try{
      const patch={approved:$('approvedP').checked,grade:value('gradeP')}
      if(value('matP'))patch.material=value('matP')
      if(value('familyP'))patch.family=value('familyP')
      // Preserve independently authored masks and radii. Changing the
      // collection or material must not turn collision back on.
      const previous=root.prototypes?.[id]
      if(previous?.channels)patch.channels={...previous.channels}
      if(p.layer==='props'&&!reset){
        patch.pivot=[number('pinX'),number('pinY')]
        const solid=$('physicalP').checked
        if(solid||p.foot.length)patch.foot=[number('footX'),number('footY')]
        if(solid!==physical){
          const defaults=base.get(id).channels?.move??!!patch.foot?.length
          if(solid!==defaults)(patch.channels??={}).move=solid
          else if(patch.channels){
            delete patch.channels.move
            if(!Object.keys(patch.channels).length)delete patch.channels
          }
        }
      }
      const orig=base.get(id)
      for(const k of Object.keys(patch))if(JSON.stringify(orig[k])===JSON.stringify(patch[k]))delete patch[k]
      if(!api.edit((m,r)=>{
        r.prototypes??={}
        if(reset||!Object.keys(patch).length)delete r.prototypes[id]
        else r.prototypes[id]=patch
      }))throw Error($('toast').textContent)
      $('dialog').close();api.list()
      api.toast(reset?'Restored registered defaults.':'Updated all unoverridden placements.')
    }catch(e){$('inspectorError').textContent=e.message}
  }
  on('applyP',()=>change(false));on('resetP',()=>change(true))
}
