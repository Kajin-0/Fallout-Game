import {roster} from './roster.mjs'
import {stamp} from './rotations.mjs'
import * as W from './world.mjs'
import {skins,bodies,special,weapons,skills,targetSkills,supplies} from './content.mjs'
import {$,esc,on,row,btn,input,num,toggle,value,number,select,area,confirmForm} from './forms.mjs'

const json=x=>JSON.stringify(x,null,2)
const dictionary=(id,label,x,lines=4)=>area(id,label,json(x||{}),lines)
function parse(id){
  try{return JSON.parse(value(id))}
  catch(e){throw Error($(id).parentElement.firstChild.textContent+' · '+e.message)}
}
const linkList=root=>[['','None'],...Object.keys(root.dialogues||{})]
const shortList=(o,attr,describe)=>'<div class="level-list">'+Object.entries(o||{}).map(([key,v])=>
  '<button data-'+attr+'="'+esc(key)+'">'+describe(v,key)+'</button>').join('')+'</div>'
const fresh=(list,stem)=>{
  let i=1
  while(list.includes(stem+'-'+i))i++
  return stem+'-'+i
}
function simpleJob(root,a){
  const id=fresh([...Object.keys(root.quests||{}),...Object.keys(root.dialogues||{})],'part')
  const ready={quests:{[id]:'open'}}
  const done={quests:{[id]:'done'}}
  const out={label:'Later.'}
  const bar=a.shop?[{label:'What do you have for sale?',trade:true}]:[]
  ;(root.quests??={})[id]={title:'A Light for the Night Shift',summary:a.name+' needs a lighter before the next shift.',
    goals:[{text:'Bring a lighter to '+a.name+'.',done:{any:[{bag:{lighter:1}},done]}}],
    endings:{lit:'The crew can light the lamps again.',lost:'The night shift will have to wait.'}}
  ;(root.dialogues??={})[id]={opening:[{when:done,node:'paid'},{when:ready,node:'ask'}],nodes:{
    start:{text:'Ever tried to strike a match in this wind? Pay you ten for a lighter.',choices:[
      {label:'I’ll get you one.',apply:{quest:{id,state:'open'}},next:'ask'},...bar,out]},
    ask:{text:'A little flame would go a long way.',choices:[
      {label:'Here. Keep it out of the sand.',when:{bag:{lighter:1}},apply:{bag:{lighter:-1},caps:10,xp:20,quest:{id,state:'done',ending:'lit'}},next:'paid'},...bar,out]},
    paid:{text:'Can’t see a damn thing in the dark. Now I can see what I broke.',choices:[...bar,out]}
  }}
  a.dialogue=id
  a.onDeath={quest:{id,state:'failed',ending:'lost'}}
}
const jsonHelp=()=>'<details><summary>Item and skill names</summary><p>'+supplies.join(' · ')+'</p><p>'+skills.join(' · ')+'</p></details>'
const heading=s=>'<h3>'+esc(s)+'</h3>'

export function author(api,{begin,center,refresh}){
  const {state,edit,toast,selectMode}=api
  let selected
  const find=()=>state().doc.actors?.find(a=>a.id===selected)
  const link=(attr,fn)=>{for(const b of document.querySelectorAll('[data-'+attr+']'))b.onclick=()=>fn(b.getAttribute('data-'+attr))}
  const overlay=(_,z,p,label)=>{
    if(!p)return
    const c=state().scene.at(p)
    label(c||W.hexAt(state().doc,p),c?c.col+' · '+c.row:'Blocked',c?'#95ebba':'#ff8963',11)
  }
  function point(hint,fn){
    begin({type:'person',hint,overlay,click:p=>{
      const cell=state().scene.at(p)
      if(!cell)return toast('Choose a walkable hex.',true)
      if(fn(cell)!==false)selectMode('select')
    }})
  }
  function place(person){
    const {doc,root,scene}=state()
    const id=person?.id||fresh(root.maps.flatMap(m=>[...(m.actors||[]),...m.objects].map(o=>o.id)),'local')
    point('Choose a free home hex · Esc cancels',c=>{
      if(doc.actors?.some(a=>a.id!==id&&scene.at(a)===c)||c===scene.start||doc.exits?.some(e=>e.cell[0]===c.col&&e.cell[1]===c.row)){
        toast('That spot is already assigned.',true)
        return false
      }
      selected=id
      if(person)return edit(m=>Object.assign(m.actors.find(a=>a.id===id),{x:c.x,y:c.y}))
      write({id,name:'Local',skin:'Peasant',dir:2,ai:'idle',x:c.x,y:c.y},true)
    })
  }
  function write(a,adding=false){
    const {root}=state()
    const fields='<div class="wide profile"><section>'+heading('Identity')+
      row(input('personName','Display name',a.name),input('personId','Stable ID',a.id,adding?'':'readonly'))+
      row(input('role','Occupation',a.role||''),input('faction','Faction',a.faction||'neutral'))+
      row(select('model','Outfit',skins,a.skin),select('identity','Face',[['','Default'],'A','B','C','D'],a.appearance),
        select('direction','Facing',['NE','E','SE','SW','W','NW'].map((v,i)=>[i,v]),a.dir??2))+
      area('line','Look and fallback line',a.examine||'',2)+
      row(select('routine','Behavior',bodies,a.ai),num('radius','Notice · hexes',a.reach??4,1,24),num('sizeT','Scale',a.scale??.96,.5,1.4,.01))+
      row(select('speech','Conversation',linkList(root),a.dialogue),toggle('hostile','Hostile',a.hostile))+
      (!a.dialogue?toggle('favor','Write an editable lighter job and conversation',false):'')+
      heading('Condition')+
      row(num('health','HP',a.hp??30,1,999),num('acT','AC',a.ac??6,0,99),num('dtT','DT',a.dt??0,0,99),num('drT','DR %',a.dr??0,0,100))+
      '<div class="attributes">'+special.map(k=>num('s-'+k,k[0].toUpperCase(),a.stats?.[k]??(k==='agility'?6:5),1,10)).join('')+'</div>'+
      dictionary('skillT','Skill values',a.skills,3)+jsonHelp()+'</section><section>'+heading('Equipment')+
      row(select('weaponT','Weapon',[['','Unarmed'],...weapons],a.weapon),num('xpT','XP',a.xp??0,0,9999))+
      row(num('capsT','Carried cash',a.caps??0,0,99999),toggle('trader','Barter',a.shop))+
      dictionary('bagT','Personal inventory',a.bag,3)+
      row(num('shopCash','Till',a.shop?.caps??60),num('shopPrice','Barter %',a.shop?.barter??30,0,200))+
      dictionary('store','Stock',a.shop?.bag||{ammo:8,healingPowder:2},4)+
      dictionary('death','On death',a.onDeath,3)+
      '<p>Choose an existing conversation or leave it blank for a single line or trade. Values in braces are editable records.</p>'+
      '</section></div>'
    confirmForm(api,adding?'Place resident':a.name,fields,adding?'Place resident':'Save resident',()=>{
      const id=value('personId')
      const rec={...a,id,name:value('personName'),skin:value('model'),appearance:value('identity'),role:value('role'),
        dir:numberSelect('direction'),scale:number('sizeT'),ai:value('routine'),hostile:$('hostile').checked,examine:value('line'),
        faction:value('faction'),hp:number('health'),ac:number('acT'),dt:number('dtT'),dr:number('drT'),reach:number('radius'),
        stats:Object.fromEntries(special.map(k=>[k,number('s-'+k)])),skills:parse('skillT'),xp:number('xpT'),
        bag:parse('bagT'),caps:number('capsT'),weapon:value('weaponT')||null,dialogue:value('speech')}
      if($('trader').checked||rec.ai==='merchant')rec.shop={caps:number('shopCash'),barter:number('shopPrice'),bag:parse('store')}
      else delete rec.shop
      const death=parse('death')
      if(Object.keys(death).length)rec.onDeath=death
      else delete rec.onDeath
      selected=id
      return edit((m,r)=>{
        if($('favor')?.checked)simpleJob(r,rec)
        if(adding)(m.actors??=[]).push(rec)
        else m.actors[m.actors.findIndex(o=>o.id===id)]=rec
      })
    })
    $('routine').onchange=()=>{if(value('routine')==='merchant')$('trader').checked=true}
    for(const k of special)$('s-'+k).title=k
  }
  function numberSelect(key){return Number(value(key))}
  function patrol(a){
    const {doc,scene}=state()
    begin({type:'patrol',hint:'Add stops · Esc finishes · Each stop is undoable',
      click:p=>{
        const c=scene.at(p),who=find()
        if(!c||!who)return toast('Pick a walkable hex.',true)
        const from=who.patrol?.length?scene.at(W.hex(doc,...who.patrol.at(-1))):scene.at(who)
        if(!from||!W.route(from,c)?.length)return toast('Choose a different hex connected by an open path.',true)
        edit(m=>{
          const live=m.actors.find(r=>r.id===a.id)
          ;(live.patrol??=[]).push([c.col,c.row])
          if(live.ai==='idle')live.ai='patrol'
        })
      },overlay})
  }
  function entries(k,id){
    const {root}=state(),dialog=k==='dialogues'
    const keys=Object.keys(root[k]||{})
    const book=root[k]?.[id]
    const title=dialog?'Conversation':'Journal'
    const sample=dialog?{opening:[],nodes:{start:{text:'Any word from the road?',choices:[{label:'Nothing yet.'}]}}}:
      {title:'Missing cargo',summary:'Find out who took the load.',goals:[{text:'Check the yard.',done:{flags:{found:true}}}],endings:{returned:'The cargo changed hands.'}}
    const fields='<div class="wide"><section>'+input('keyEntry','Stable ID',id||fresh(keys,dialog?'talk':'job'),id?'readonly':'')+
      dictionary('script',title+' record',book||sample,19)+'</section><section>'+heading('Working keys')+
      '<p>Jobs · '+esc(Object.keys(root.quests||{}).join(', ')||'none')+'<br>People · '+
      esc(root.maps.flatMap(m=>(m.actors||[]).map(a=>a.id)).join(', ')||'none')+'</p>'+
      (dialog?'<p>Opening conditions are tried in order, then start. Each response can have when, test and fail, apply, next, fight, trade or follow.</p>'+
      '<code>{"label":"Pay $5.","when":{"caps":5},"apply":{"caps":-5,"set":{"paid":true}}}</code>':
      '<p>Use an action in a response or a fixture to open, finish or fail a job. A terminal outcome cannot pay twice.</p>'+
      '<code>{"quest":{"id":"job-1","state":"done","ending":"returned"}}</code>')+
      jsonHelp()+(id?toggle('erase','Remove if unreferenced',false):'')+'</section></div>'
    confirmForm(api,title,fields,'Check and save',()=>{
      const key=value('keyEntry'),item=parse('script')
      if(!W.validId(key)||!id&&keys.includes(key))throw Error('Use a unique lowercase ID.')
      return edit((m,r)=>{
        if($('erase')?.checked)delete r[k][key]
        else (r[k]??={})[key]=item
      })
    })
  }
  function setup(){
    const {root}=state()
    confirmForm(api,'Starting conditions','<div class="wide"><section>'+dictionary('playerT','Supplies, hour and opening line',root.hero,10)+
      dictionary('tokensT','Pocket items · ID to display name',root.tokens,5)+'</section><section><p>Weapons and armor must be in the bag. Pocket items are never accidentally sold.</p>'+
      '<code>{"hour":9,"caps":18,"weapon":"pistol","rounds":4,"bag":{"pistol":1,"ammo":8}}</code>'+jsonHelp()+'</section></div>',
      'Apply to project',()=>edit((m,r)=>{r.hero=parse('playerT');r.tokens=parse('tokensT')}))
  }
  function fixture(o){
    const {root,doc}=state()
    const action=o.action||{}
    const fields='<div class="wide"><section>'+input('objectName','Label',o.label||state().kit.reg.get(o.proto).label)+
      area('hintT','Look',o.examine||'',2)+input('poi','Survey landmark',o.landmark||'')+
      (o.door?toggle('sealed','Lock the closed door',o.door.locked):
        state().kit.reg.get(o.proto).layer==='props'?toggle('binT','Container',o.container)+dictionary('payload','Initial contents',o.contents||{bag:{ammo:2}},4):'')+
      dictionary('keyT','Key or Lockpick requirement',o.lock,3)+dictionary('trapT','Trip wire',o.trap,3)+
      '<p>Example lock {"level":25} and trap {"damage":5,"level":20}. Use {} to remove.</p></section><section>'+
      heading('Terminal or switch')+input('verbT','Action',action.verb?.trim()||'Use')+
      select('lineT','Conversation',linkList(root),action.dialogue)+select('targetT','Door to toggle',[['','None'],...doc.objects.filter(a=>a.door).map(a=>a.id)],action.target)+
      select('skillUse','Use via Skilldex',[['','None'],...targetSkills],action.skill)+
      dictionary('effects','On use',action.apply,4)+dictionary('ruleT','Required conditions',action.test,3)+
      input('failT','Failed check',action.fail||'')+'<p>Doors and storage handle their own click. A switch needs a separate fixture.</p>'+jsonHelp()+'</section></div>'
    confirmForm(api,'Field object · '+o.id,fields,'Apply behavior',()=>edit(m=>{
      const t=m.objects.find(a=>a.id===o.id)
      t.label=value('objectName');t.examine=value('hintT');t.landmark=value('poi')
      if(t.door){t.door.locked=$('sealed').checked;if(t.door.locked)t.door.open=false}
      if($('binT')){
        t.container=$('binT').checked
        if(t.container)t.contents=parse('payload')
        else delete t.contents
      }
      for(const [key,id] of [['lock','keyT'],['trap','trapT']]){
        const rec=parse(id)
        if(Object.keys(rec).length)t[key]=rec
        else delete t[key]
      }
      const apply=parse('effects'),test=parse('ruleT')
      const data={verb:value('verbT')+' '}
      if(Object.keys(apply).length)data.apply=apply
      if(Object.keys(test).length)data.test=test
      if(value('failT'))data.fail=value('failT')
      if(value('skillUse'))data.skill=value('skillUse')
      if(value('targetT'))data.target=value('targetT')
      if(value('lineT'))data.dialogue=value('lineT')
      if(Object.keys(data).length>1){
        if(t.container||t.door)throw Error('Use a separate object for that action.')
        t.action=data
      }else delete t.action
    },o.id))
  }
  function trigger(a){
    const {doc}=state()
    function at(c){
      const rec=a||{id:fresh((doc.triggers||[]).map(t=>t.id),'event'),cell:[c.col,c.row],radius:1,apply:{note:'Someone has been here.'}}
      confirmForm(api,'Crossing event',dictionary('triggerT','One change per visit record',rec,14)+
        '<p>Optional keys · when, apply, dialogue</p>'+(a?toggle('dropTrigger','Remove event',false):''),'Save event',()=>edit(m=>{
          m.triggers=(m.triggers||[]).filter(t=>t.id!==rec.id)
          if(!$('dropTrigger')?.checked)m.triggers.push(parse('triggerT'))
        }))
    }
    if(a)at()
    else point('Choose the center of the event',at)
  }
  // These seats are owned by the Act I dispatcher. Keep their original
  // scripts and identities while editing placements on the district plan.
  function cityPanel(doc,a,o){
    const prop=o?.counter||o?.detail||o?.action?.verb||(o?.door?'Door':'')
    const people=Object.fromEntries((doc.actors||[]).map(t=>[t.id,t]))
    $('studio').innerHTML='<article>'+heading('District posts')+
      '<p>Act I keeps the original cast, supplies and permissions. Select a post to change its home or facing.</p>'+
      (o?'<p>'+esc(o.id)+' · '+esc(prop||'Scenery')+'</p>':'')+
      (a?'<div class="focusPerson"><b>'+esc(a.name)+'</b><p>'+esc(a.script||a.role||a.id)+'</p>'+
        select('postTurn','Facing',['NE','E','SE','SW','W','NW'].map((v,i)=>[i,v]),a.dir??2)+
        row(btn('movePerson','Move'),btn('markPatrol','Patrol'),btn('clearPatrol','Clear'))+
        (!a.script?btn('editReply','Opening line','jump'):'')+'</div>':'')+
      shortList(people,'person',t=>'<strong>'+esc(t.name)+'</strong><small>'+esc(t.uniform||t.skin||'')+'</small>')+'</article>'
    link('person',key=>{selected=key;center(find());refresh();$('studio').scrollTop=0})
    if(!a)return
    const change=props=>edit(m=>Object.assign(m.actors.find(b=>b.id===a.id),props))
    $('postTurn').onchange=e=>change({dir:Number(e.target.value)})
    on('markPatrol',()=>patrol(a))
    on('clearPatrol',()=>change({patrol:[]}))
    on('movePerson',()=>place(a))
    on('editReply',()=>confirmForm(api,a.name,area('reply','Line',a.reply||'',5),'Save',()=>{
      const reply=value('reply')
      if(!reply||reply.length>=600)throw Error('Use one short line under 600 characters.')
      return change({reply})
    }))
  }
  function panel(){
    const {doc,root,selection}=state(),a=find(),o=selection[0]?.o
    if(doc.district&&root.edition===5)return cityPanel(doc,a,o)
    const people=Object.fromEntries((doc.actors||[]).map(t=>[t.id,t]))
    const detail=!!o&&selection.length===1&&selection[0].p.layer!=='roof'
    $('studio').innerHTML='<article><h2>Field work</h2>'+
      row(btn('addPerson','+ Resident','affirm'),btn('projectHero','Player'),btn('addTrigger','Event'))+
      (detail?btn('fixture','Use · '+esc(o.label||o.id),'jump'):'<p>Select a prop or wall to add an interaction.</p>')+
      (a?'<div class="focusPerson"><b>'+esc(a.name)+'</b><p>'+esc(a.role||a.id)+' · '+(a.patrol?.length||0)+' stops</p>'+
        row(btn('editPerson','Edit'),btn('movePerson','Move'),btn('markPatrol','Patrol'))+
        row(btn('planShift','Day · '+(a.shifts?.length||0)),btn('clearPatrol','Clear route'),btn('dropPerson','Remove'))+'</div>':'')+
      shortList(people,'person',t=>'<strong>'+esc(t.name)+'</strong><small>'+esc(t.ai||'idle')+'</small>')+'</article>'+
      '<article>'+row(heading('Conversations'),btn('writeLine','New','tiny'))+
      shortList(root.dialogues,'speech',(d,k)=>'<span>'+esc(k)+'</span><small>'+Object.keys(d.nodes).length+'</small>')+'</article>'+
      '<article>'+row(heading('Jobs'),btn('writeJob','New','tiny'))+shortList(root.quests,'quest',q=>esc(q.title))+'</article>'+
      '<article>'+heading('Local events')+shortList(doc.triggers,'trigger',t=>esc(t.id)+' · '+t.cell.join(', '))+'</article>'
    on('projectHero',setup);on('addPerson',()=>place());on('addTrigger',()=>trigger());on('fixture',()=>fixture(o))
    on('editPerson',()=>write(a));on('movePerson',()=>place(a));on('markPatrol',()=>patrol(a))
    on('planShift',()=>roster(api,a,point))
    on('clearPatrol',()=>{
      if(a.shifts?.some(t=>t.kind==='patrol'))return toast('Remove timed patrol entries under Day first.',true)
      edit(m=>{m.actors.find(b=>b.id===a.id).patrol=[]})
    })
    on('dropPerson',()=>{
      if(confirm('Remove '+a.name+' from the project?'))edit(m=>{
        m.actors=m.actors.filter(b=>b.id!==a.id)
        if(m.watchIds)m.watchIds=m.watchIds.filter(id=>id!==a.id)
        for(const b of m.actors)if(b.friends)b.friends=b.friends.filter(id=>id!==a.id)
      })
    })
    on('writeLine',()=>entries('dialogues'));on('writeJob',()=>entries('quests'))
    link('person',key=>{selected=key;center(find());refresh();$('studio').scrollTop=0})
    link('speech',id=>entries('dialogues',id));link('quest',id=>entries('quests',id))
    link('trigger',key=>trigger(doc.triggers[key]))
  }
  function hit(p){
    const {view,doc,hidden,scene,ui}=state()
    if(hidden.has('people'))return false
    const a=doc.actors?.find(t=>Math.hypot(p.x-t.x,p.y-t.y)*view.cam.zoom<13&&(ui.cut||!scene.roofCells.has(W.address(doc,t))))
    if(!a)return false
    selected=a.id;refresh();api.render();$('studio').scrollTop=0
    return true
  }
  function draw(g,z,label){
    const {scene,doc,ui,hidden}=state(),a=find()
    if(hidden.has('people'))return
    for(const t of doc.triggers||[])label(W.hex(doc,...t.cell),t.id,'#c9adf5',6)
    if(!a||!ui.cut&&scene.roofCells.has(W.address(doc,a)))return
    g.save();g.beginPath();g.strokeStyle='#d6fdee';g.lineWidth=1.5/z;g.arc(a.x,a.y,14/z,0,Math.PI*2);g.stroke()
    const d=Math.PI*(a.dir-1)/3
    g.beginPath();g.moveTo(a.x,a.y);g.lineTo(a.x+34*Math.cos(d)/z,a.y+22*Math.sin(d)/z);g.stroke()
    if(a.patrol?.length){
      let c=scene.at(a)
      g.setLineDash([4/z,3/z]);g.beginPath();g.moveTo(a.x,a.y)
      for(const pair of [...a.patrol,a.patrol[0]]){
        const next=scene.at(W.hex(doc,...pair))
        for(const pt of W.route(c,next)||[])g.lineTo(pt.x,pt.y)
        c=next
      }
      g.stroke();g.setLineDash([])
      a.patrol.forEach((pair,i)=>label(W.hex(doc,...pair),String(i+1),'#f7d69b'))
    }
    const stops=new Map()
    for(const v of a.shifts||[])if(v.cell){
      const at=v.cell.join(',')
      if(!stops.has(at))stops.set(at,[])
      stops.get(at).push(stamp(v.at))
    }
    for(const [key,times] of stops){
      const c=W.hex(doc,...key.split(',').map(Number))
      if(ui.cut||!scene.roofCells.has(W.address(doc,c)))label(c,times.join(' · '),'#9ddcfa',9)
    }
    g.restore()
  }
  return {panel,hit,draw,entries,focus(id){
    selected=id
    if(find()){center(find());refresh();$('studio').scrollTop=0}
  }}
}
