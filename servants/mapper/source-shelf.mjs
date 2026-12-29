// Imported only after Recover is requested. The global catalogue is not
// project data. A placed copy is ordinary editable geometry.
import {index} from './source-index.mjs'
import {shelf,selectSource} from './recovered.mjs'
import {drawPiece,loadKit} from './render.mjs'
import {describe} from './world.mjs'
import {$,esc,btn,input,on,options,row,close} from './forms.mjs'

export function library(reg){
  const store=shelf(reg,async site=>{
    const response=await fetch(new URL('kit/survey/sites/survey-'+site+'.json',import.meta.url))
    if(!response.ok)throw Error('Missing local source '+site)
    return response.json()
  },index)
  const cache=new Map()
  const sets=store.items.map(s=>({id:s.id,name:s.name,study:s,family:s.kind+' · '+s.origin}))
  const key='servants.mapper.assembly-picks.v1'
  let saved
  try{saved=JSON.parse(localStorage.getItem(key))}catch{}
  const prefs=saved||{star:[],recent:[],collections:{}}
  const remember=()=>{try{localStorage.setItem(key,JSON.stringify(prefs))}catch{}}
  const lists=()=>[['','All patterns'],['star','★ Favorites'],['recent','Recently used'],
    ...Object.entries(prefs.collections).map(([k])=>[k,k.slice(1)])]
  let active=sets[0].study,filter='',query=''
  function rowTools(){
    return row(btn('contextSource','Source & parts'),btn('starSource','☆','', 'aria-label="Toggle assembly favorite"'))+
      '<select id="sourceList" aria-label="Saved assemblies">'+options(lists(),filter)+'</select>'
  }
  async function resolve(s){
    const d=await store.resolve(s)
    if(cache.size===32&&!cache.has(s.id))cache.delete(cache.keys().next().value)
    cache.set(s.id,d)
    return d
  }
  function choose(s){
    active=s
    $('groupNote').textContent=s.name+' · '+s.site.toUpperCase()+' L'+s.level+' · '+s.count+' parts · '+s.support
    $('starSource').textContent=prefs.star.includes(s.id)?'★':'☆'
  }
  function used(s){
    prefs.recent=[s.id,...prefs.recent.filter(k=>k!==s.id)].slice(0,24)
    remember()
  }
  function bind(api,search){
    choose(active)
    const q=$('patternQ')
    q.value=query
    function filterList(){
      query=q.value
      const list=filter.startsWith('@')?prefs.collections[filter]:prefs[filter]
      search(query,list)
    }
    q.oninput=filterList
    $('sourceList').onchange=e=>{filter=e.target.value;filterList()}
    on('contextSource',()=>context(api,active).catch(e=>api.toast(e.message,true)))
    on('starSource',()=>{
      const id=active.id
      prefs.star=prefs.star.includes(id)?prefs.star.filter(k=>k!==id):[...prefs.star,id]
      remember();choose(active);filterList()
    })
    filterList()
  }
  async function context(api,s){
    const {kit}=api.state()
    const d=await resolve(s),map=await store.floor(s)
    const members=selectSource(s,map),ids=new Set(members.map(o=>o.id))
    const parts=members.map(o=>describe(o,reg,map)).filter(e=>e.p.layer!=='roof')
    const l=Math.min(...parts.map(e=>e.rect.x)),r=Math.max(...parts.map(e=>e.rect.x+e.rect.w))
    const t=Math.min(...parts.map(e=>e.rect.y)),b=Math.max(...parts.map(e=>e.rect.y+e.rect.h))
    const ox=(l+r)/2,oy=(t+b)/2,z=Math.min(1.25,700/(r-l+260),392/(b-t+180))
    const visible=map.objects.filter(o=>reg.get(o.proto)?.layer!=='roof'&&
      Math.abs(o.x-ox)<445/z+440&&Math.abs(o.y-oy)<245/z+510)
      .map(o=>describe(o,reg,map)).sort((a,b)=>a.anchor.y-b.anchor.y)
    const pieces=[...new Set(visible.map(e=>e.p.id))]
    await kit.prepare(pieces)
    api.show(s.name,'<p>Verified layout · '+esc(s.origin)+' · '+esc(s.site.toUpperCase())+(s.signature==null?' · L'+s.level:'')+' · pin '+s.pins[0]+
      ' · '+d.objects.length+' parts · '+d.floor.length+' floor pins</p><p>'+esc(s.support)+
      '</p><canvas id="contextImage" width="800" height="450" style="width:100%;background:#423d34"></canvas>'+
      row(btn('isolateParts','Isolate'),btn('sourceFinish','Original art'),btn('closeSource','Close'))+
      '<p>Survey objects with roofs lifted. Source facing only. Select a part to locate it.</p>'+
      '<select id="sourcePart" aria-label="Locate part">'+options([['','All parts'],...d.objects.map((o,i)=>{
        const p=reg.get(o.proto)
        return [String(i),o.id+' · '+p.label+' · '+o.proto+' · '+(p.registration||p.extra?'paired':'original')]
      })])+'</select><p id="sourceReadout"></p>'+
      input('pickTitle','Collection name')+btn('togglePick','Add or remove in collection'))
    let isolated=false,original=false,source
    function paint(){
      const g=$('contextImage').getContext('2d')
      g.save();g.clearRect(0,0,800,450);g.translate(400,225);g.scale(z,z);g.translate(-ox,-oy)
      for(const e of visible){
        if(isolated&&!ids.has(e.o.id))continue
        drawPiece(g,e,original?source.art:kit.art,0,ids.has(e.o.id)?1:.46)
      }
      const i=$('sourcePart').value,o=members[i],rect=o?describe(o,reg,map).rect:{x:l,y:t,w:r-l,h:b-t}
      g.strokeStyle='#ffdb82';g.lineWidth=2/z;g.strokeRect(rect.x,rect.y,rect.w,rect.h);g.restore()
      $('sourceReadout').textContent=o?reg.get(o.proto).tags.join(' · ')+' · '+(o.door?'Door':reg.get(o.proto).layer):'Installed source • no scripts, inventories or exits'
    }
    $('sourcePart').onchange=paint
    on('isolateParts',()=>{isolated=!isolated;$('isolateParts').textContent=isolated?'Context':'Isolate';paint()})
    on('sourceFinish',async()=>{
      const button=$('sourceFinish')
      button.disabled=true
      try{
        if(!source){
          const local=await loadKit({survey:true,lazy:true,original:true})
          await local.prepare(pieces)
          source=local
        }
        if(button.isConnected){
          original=!original;button.textContent=original?'Installed art':'Original art';paint()
        }
      }catch(e){api.toast(e.message,true)}
      finally{button.disabled=false}
    })
    on('togglePick',()=>{
      const title=$('pickTitle').value.trim().slice(0,48)
      if(!title)return
      const k='@'+title,a=prefs.collections[k]||[]
      prefs.collections[k]=a.includes(s.id)?a.filter(x=>x!==s.id):[...a,s.id]
      if(!prefs.collections[k].length){delete prefs.collections[k];if(filter===k)filter=''}
      remember();$('sourceList').innerHTML=options(lists(),filter);$('sourceList').dispatchEvent(new Event('change'))
      close()
    })
    on('closeSource',close)
    paint()
  }
  return {sets,bind,context,resolve,used,choose,rowTools,loaded:()=>[...cache.values()]}
}

export function terms(a,reg){
  const s=a.study
  return [a.id,a.name,a.family,s.site,s.support,'verified original',...(s.pieces||[]).map(k=>{
    const p=reg.get(k)
    return [k,p?.label,p?.projectArt,p?.registration||p?.extra?'remastered paired':'fallback',...p?.tags||[]].join(' ')
  })].join(' ').toLowerCase()
}
