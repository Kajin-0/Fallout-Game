import * as W from './world.mjs'
import {barred} from './drafting.mjs'
import * as X from './project.mjs'
import {index,search,compatible,replaceIn,comparison,locate} from './edit-index.mjs'
import {illuminate,activeLight} from './lighting.mjs'
import {esc,$,on,row,btn,select,close,value} from './forms.mjs'

const pick=(id,hint)=>'<input type="search" id="'+id+'" placeholder="'+hint+'" aria-label="'+hint+'">'
const pre=v=>'<pre>'+esc(JSON.stringify(v,null,2)?.slice(0,5000))+'</pre>'
const split=(left,right)=>'<div class="columns"><section>'+left+'</section><section class="secondary">'+right+'</section></div>'
const label=s=>'<span class="tab-label">'+esc(s)+'</span>'
const problem=e=>'<p class="error" role="alert">'+esc(e.message||e)+'</p>'
const open=k=>$('bench')?.dataset.tab===k
const focus=(a,sel,cb)=>{
  a.onclick=e=>{
    const t=e.target.closest(sel)
    if(t)cb(t)
  }
}
export function projectBrowser(api,tools,page='uses'){
  const {state,edit,toast}=api,{root,doc,kit,base}=state()
  const pages=X.documents(root),reg=kit.reg
  const title=id=>pages.find(m=>m.id===id)?.title||'Library'
  const tabs={uses:'Find & replace',changes:'Revisions',audit:'Validation'}
  if(root.routes)Object.assign(tabs,{roads:'Travel',stops:'Encounters',book:'Save viewer'})
  tabs.print='Image'
  let worker,all
  const stop=()=>{worker?.terminate();worker=null}
  api.show('Regional desk · '+root.title,'<div id="bench"><div id="tabs">'+
    Object.entries(tabs).map(([k,v])=>'<button data-panel="'+k+'">'+v+'</button>').join('')+'</div><div id="board"></div></div>')
  $('dialog').addEventListener('close',stop,{once:true})
  const board=$('board')
  function scan(spec){
    stop()
    return new Promise((resolve,reject)=>{
      const w=worker=new Worker(new URL('./survey-worker.mjs',import.meta.url),{type:'module'})
      w.onmessage=({data:r})=>{
        if(worker===w)stop()
        if(r.error)reject(Error(r.error))
        else resolve(r.data)
      }
      w.onerror=e=>{if(worker===w)stop();reject(Error(e.message||'Project check interrupted.'))}
      w.postMessage({root,base,spec})
    })
  }
  function jump(r){
    const m=X.page(root,r.map)
    if(!m)return
    close()
    if(m.id!==state().doc.id)api.switchPage(m.id)
    const {scene,ui,locks,hidden}=state()
    const o=scene.ids.get(r.id)
    const actor=m.actors?.find(a=>a.id===r.id)
    const cell=[...m.exits||[],...m.triggers||[]].find(a=>a.id===r.id)?.cell
    if(actor){
      ui.cut=true
      tools.person(actor.id)
    }else if(o){
      const layer=o.p.layer
      ui.cut=layer!=='roof'&&!o.o.onRoof
      if(barred(scene,o,locks)||barred(scene,o,hidden)){
        tools.center(o.anchor)
        return toast('Show and unlock '+layer+' to edit the selected piece.',true)
      }
      api.selectMode('select',r.id);tools.center(o.anchor,1.15)
    }else if(Object.hasOwn(m.terrain,r.id)){
      ui.cut=true
      api.selectMode('select',r.id)
      const a=W.project(m,...r.id.split(',').map(Number))
      tools.center({x:a.x+80,y:a.y+12})
    }else if(cell||r.point){
      ui.cut=true;ui.debug=true
      api.selectMode('select')
      tools.center(r.point||W.hex(m,...cell))
    }
  }
  const book=(k,id)=>{close();tools.entries(k,id)}
  function rows(list,el,show,describe){
    let i=0
    const paint=()=>{
      el.innerHTML=list.slice(i,i+75).map((r,k)=>'<button data-index="'+(i+k)+'">'+describe(r)+'</button>').join('')+
        (list.length>75?row(btn('pagePrev','Previous','',''+(!i?'disabled':'')),btn('pageNext','Next page','',''+(i+75>=list.length?'disabled':''))):'')
      el.scrollTop=0
      on('pagePrev',()=>{i-=75;paint()});on('pageNext',()=>{i+=75;paint()})
      choose(i)
    }
    function choose(n){
      for(const b of el.querySelectorAll('[data-index]'))b.setAttribute('aria-pressed',Number(b.dataset.index)===n)
      show(list[n])
    }
    focus(el,'[data-index]',b=>choose(+b.dataset.index))
    paint()
  }
  function find(q='',type='',scope=''){
    all??=index(root,reg)
    const kinds=[['','All kinds'],...new Set(all.map(r=>r.kind))]
    const sites=[['','Whole project'],...pages.map(m=>[m.id,m.title])]
    board.innerHTML=split(pick('lookUp','ID, line, asset, faction or tag')+row(select('typeFilter','Kind',kinds,type),select('within','Map',sites,scope))+
      '<div id="matches" class="tab-label"></div><div id="hitList" class="scroll"></div>','<div id="useCard"></div>')
    const card=$('useCard')
    function show(r){
      stop()
      if(!r){card.innerHTML='<p>No matches. Try a shorter phrase or clear the map filter.</p>';return}
      const refs=r.kind==='dialogues'||r.kind==='quests'
      const p=reg.get(r.asset)
      card.innerHTML=label(r.map?title(r.map):r.assembly?'Prefab · '+r.assembly:'Project records')+
        '<h2>'+esc(r.title)+'</h2><code>'+esc([r.id,r.slot,r.asset].filter(Boolean).join(' · '))+'</code>'+
        row(r.map?btn('toHit','Locate on map','affirm'):'',p?btn('openProto','Inspect asset'):'',
          r.dialogue?btn('toSpeech','Conversation'):'',refs?btn('toRecord','Edit record','affirm'):'',
          r.to?btn('toOther','Destination'):'')+'<div id="extra"></div>'
      on('toHit',()=>jump(r));on('toOther',()=>jump({map:r.to}))
      on('toSpeech',()=>book('dialogues',r.dialogue))
      on('toRecord',()=>book(r.kind,r.id));on('openProto',()=>{close();tools.showPiece(p.id)})
      const extra=$('extra')
      if(p)return swap(r,p,extra)
      const m=pages.find(m=>m.id===r.map)
      if(refs){
        const related=all.filter(a=>a!==r&&(a.dialogue===r.id||a.terms.includes('"'+r.id+'"')))
        extra.innerHTML=label(related.length+' related records')+
          related.slice(0,30).map((a,i)=>'<button data-ref="'+i+'">'+esc(a.title)+'<small>'+esc(a.map||a.kind)+'</small></button>').join('')+pre(root[r.kind][r.id])
        focus(extra,'[data-ref]',e=>show(related[+e.dataset.ref]))
      }else if(r.kind==='maps')extra.innerHTML=pre({page:m.id,elevation:m.elevation||0,people:m.actors?.length||0,objects:m.objects.length,exits:m.exits})
      else extra.innerHTML=pre((r.kind==='people'?m.actors:m?.[r.kind])?.find(a=>a.id===r.id)||root[r.kind]?.[r.id]||root.assemblies?.find(a=>a.id===r.id))
    }
    function update(){
      const found=search(all,value('lookUp'),value('typeFilter'),value('within'))
      const pieces=found.reduce((a,b)=>a+b.count,0)
      $('matches').textContent=found.length+' records · '+pieces+' uses · floors grouped'
      rows(found,$('hitList'),show,r=>(r.asset?'<img alt="" src="kit/'+esc(reg.get(r.asset).thumb)+'">':'')+
        '<span>'+esc(r.title)+'<small>'+esc([r.id,r.map||r.kind].join(' · '))+'</small></span><small>'+esc(r.count>1?'×'+r.count:r.slot||r.kind)+'</small>')
    }
    $('lookUp').value=q
    $('lookUp').oninput=$('typeFilter').onchange=$('within').onchange=update
    update();$('lookUp').focus()
  }
  function swap(r,p,el){
    const same=a=>compatible(p,a)
    const list=[...reg.values()].filter(same).sort((a,b)=>(p.family===b.family)-(p.family===a.family)||a.label.localeCompare(b.label))
    const media=a=>'<figure><img src="kit/'+esc(a.art)+'" alt=""><figcaption>'+esc(a.id)+' · '+a.width+' px</figcaption></figure>'
    if(!list.length){el.innerHTML=media(p)+'<p>No matching joints in this bank.</p>';return}
    const scopes=[['all','All maps and saved prefabs'],['maps','All maps only']]
    if(r.map)scopes.unshift(['map',title(r.map)])
    el.innerHTML=row(select('changeWhere','Replace in',scopes),select('replaceBy','New piece',list.map(a=>[a.id,a.label+' · '+a.id])))+
      '<div class="samples"></div>'+row(btn('previewSwap','Preview changes'))+'<div id="review"></div>'
    const preview=$('review')
    function picture(){
      stop()
      const q=reg.get(value('replaceBy'))
      el.querySelector('.samples').innerHTML=media(p)+media(q)
      preview.innerHTML='<p>Same layer and joint span. Preview checks new obstructions and linked floors. All edits undo together.</p>'
    }
    $('replaceBy').onchange=$('changeWhere').onchange=picture
    picture()
    on('previewSwap',async()=>{
      const scope=value('changeWhere')
      const spec={from:p.id,to:value('replaceBy'),map:scope==='map'?r.map:null,library:scope==='all'}
      preview.innerHTML='<p>Checking approaches and crossings…</p>'
      try{
        const {changes,impact,errors,warnings}=await scan(spec)
        const maps=new Set(changes.map(x=>x.map||x.assembly))
        preview.innerHTML='<strong>'+changes.length+' references · '+maps.size+' maps or prefabs</strong>'+
          '<p>'+esc([...maps].join(', '))+'</p>'+
          (impact.length?'<p>Walkable cells · '+esc(impact.map(x=>x.map+' '+(x.delta>0?'+':'')+x.delta).join(', '))+'</p>':'')+
          (warnings.length?'<p class="warning">'+warnings.map(esc).join('<br>')+'</p>':'')+
          (errors.length?problem(errors.join(' / ')):row(btn('confirmSwap','Apply '+changes.length+' replacements','affirm')))+
          '<details><summary>Individual changes</summary>'+pre(changes.slice(0,40))+'</details>'
        on('confirmSwap',()=>{
          if(edit((m,next)=>replaceIn(next,reg,spec))){
            close();toast('Replaced '+changes.length+' uses across '+maps.size+' records. Undo as one change.')
          }else preview.insertAdjacentHTML('beforeend',problem($('toast').textContent))
        })
        preview.scrollIntoView({block:'nearest'})
      }catch(e){preview.innerHTML=problem(e)}
    })
  }
  function changes(){
    const baseline=[['saved','Last save or source',api.original()],['undo','Before last edit',api.unlockPage()?.text]]
    if(root.id==='frontier')baseline.push(['prior','Previous manual save',api.prior()])
    const list=baseline.filter(a=>a[2])
    if(!list.length){board.innerHTML='<p>Make an edit or save your project before comparing revisions.</p>';return}
    board.innerHTML=split(row(select('versus','Compare draft with',list.map(([k,v])=>[k,v])))+pick('changedKey','Filter ID, map or field')+
      '<div class="tab-label" id="countEdits"></div><div class="scroll" id="commits"></div>','<div id="revision"></div>')
    function update(){
      const before=JSON.parse(list.find(a=>a[0]===value('versus'))[2])
      const diff=comparison(before,root)
      const query=()=>{
        const subset=diff.filter(r=>[r.kind,r.change,r.map,r.id,r.attrs].join(' ').toLowerCase().includes(value('changedKey').toLowerCase()))
        $('countEdits').textContent=subset.length+' of '+diff.length+' changed records'
        rows(subset,$('commits'),r=>{
          const card=$('revision')
          if(!r){card.innerHTML='<p>No changes in this selection.</p>';return}
          card.innerHTML=label([r.map,r.kind,r.change].filter(Boolean).join(' · '))+'<h2>'+esc(r.id)+'</h2>'+
            (r.map&&r.change!=='removed'?row(btn('toRevision','Locate on map')):'')+
            '<p>'+esc(r.attrs?.join(', '))+'</p>'+label('Before')+pre(r.before)+label('Current')+pre(r.after)
          on('toRevision',()=>jump(r))
        },r=>'<span>'+esc(r.id)+'<small>'+esc(r.map||r.kind)+'</small></span><small>'+esc(r.change)+'</small>')
      }
      $('changedKey').oninput=query;query()
    }
    $('versus').onchange=update;update()
  }
  async function audit(){
    board.innerHTML='<p>Testing links, doors, navigation and room access…</p>'
    const r=await scan()
    if(!open('audit'))return
    const problems=[...r.errors,...r.warnings]
    board.innerHTML=split(label(r.maps.length+' maps · reachable hexes / doors unlocked')+
      '<div class="scroll">'+r.maps.map(m=>'<button data-open="'+m.id+'"><span>'+esc(title(m.id))+
      '<small>'+m.residents+' people · '+m.rooms.length+' rooms · '+m.portals.length+' doors</small></span><small>'+m.reachable+' / '+m.unlocked+'</small></button>').join('')+'</div>',
      (r.errors.length?problem(r.errors.length+' required repairs'):'<strong class="tag">All required approaches and links pass.</strong>')+
      '<p>Click a finding to inspect its location. Routes assume doors can be unlocked. Rehearse the story with F5.</p>'+
      problems.map((msg,i)=>'<button class="'+(i<r.errors.length?'error':'warning')+'" data-issue="'+i+'">'+esc(msg)+'</button>').join(''))
    focus(board,'[data-open],[data-issue]',e=>{
      const r=e.dataset.open?{map:e.dataset.open}:locate(root,problems[+e.dataset.issue])
      if(r)jump(r)
    })
  }
  function image(){
    const {canvas,ui,scene}=state()
    const source=api.display()
    if(!source)throw Error('Wait for artwork to finish loading.')
    board.innerHTML=split(select('frameType','Frame',[['page','Native map · current visible layers'],['view','Editor viewport · include guides']])+
      select('backdrop','Roof coverage',[['cut','Interior cutaway'],['full','All roofs']],ui.cut?'cut':'full')+
      select('exposure','Light',[['','No grade'],['7','07 · Morning'],['12','12 · Day'],['19','19 · Dusk'],['22','22 · Night']],ui.hour??'')+
      '<p id="pixels"></p>'+row(btn('downloadPNG','Save PNG','affirm')),'<canvas id="mapPNG"></canvas>')
    const c=$('mapPNG')
    function expose(){
      const viewport=value('frameType')==='view'
      $('exposure').disabled=$('backdrop').disabled=viewport
      c.width=viewport?canvas.width:doc.width;c.height=viewport?canvas.height:doc.height
      const g=c.getContext('2d')
      if(viewport)g.drawImage(canvas,0,0)
      else{
        source.draw(g,value('backdrop')==='cut')
        if(value('exposure')&&activeLight(scene))illuminate(g,scene,source.reveal,Number(value('exposure'))*60)
      }
      $('pixels').textContent=c.width+' × '+c.height+' · '+doc.title
    }
    $('frameType').onchange=$('backdrop').onchange=$('exposure').onchange=expose
    on('downloadPNG',()=>c.toBlob(blob=>{
      if(!blob)return toast('This frame exceeds the browser export limit.',true)
      const a=document.createElement('a')
      a.href=URL.createObjectURL(blob)
      a.download=doc.id+'-'+(value('frameType')==='view'?'editor':value('backdrop'))+'.png'
      a.click()
      setTimeout(()=>URL.revokeObjectURL(a.href),1500)
    }))
    expose()
  }
  async function panel(k){
    stop()
    $('bench').dataset.tab=k
    for(const e of $('tabs').children)e.setAttribute('aria-pressed',e.dataset.panel===k)
    try{
      const show={uses:find,changes,audit,print:image}[k]
      if(show)return await show()
      const {districtDesk}=await import('./itinerary.mjs')
      if(open(k))districtDesk(k,{api,board,jump,panel,split,label,problem,rows,pre,pick})
    }catch(e){if(open(k))board.innerHTML=problem(e)}
  }
  focus($('tabs'),'[data-panel]',e=>panel(e.dataset.panel))
  panel(page)
}
