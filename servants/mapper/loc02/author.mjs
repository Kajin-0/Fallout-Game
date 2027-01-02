import {actions,command,layers} from './actions.mjs'
import {lenses} from './lens.mjs'
import {conditions} from './conditions.mjs'
const $=id=>document.getElementById(id)
const label=(id,text,options=[])=>'<label>'+text+'<select id="'+id+'">'+options.map(o=>{
  const [value,title]=typeof o==='string'?[o,o]:o
  return '<option value="'+value+'">'+title+'</option>'
}).join('')+'</select></label>'
export const workbench='<button id="locMode" hidden>Revise this town</button>'+
  '<div id="locActions" hidden>'+
  label('locOrder','Edit in place',Object.entries(actions))+
  label('locDistrict','Floor')+
  '<label>District seed<input id="locNewSeed" inputmode="numeric" maxlength="10"></label>'+
  label('locLot','Lot')+label('locOther','Second loading yard')+
  label('locLayer','Protect',layers)+label('locWealth','Investment',conditions.wealth)+
  label('locSupply','Supply',conditions.scarcity)+'<p id="locHeld"></p></div>'
export const lensesPanel='<button id="locRank" hidden>Compare three seeds</button>'+
  '<div id="locCompare" hidden>'+label('locChoice','Ranked by walking cost')+'<p id="locScores"></p></div>'+
  '<div id="locLens" hidden>'+label('locOverlay','Map layer',Object.entries(lenses).map(([k,v])=>[k,v[0]]))+
  '<p id="locLegend"></p><div class="row"><label>Find<input id="locFind" list="locItems" maxlength="96" placeholder="Door, light or ID"></label>'+
  '<button id="locJump">Show</button></div><datalist id="locItems"></datalist><p id="locWhy"></p></div>'
export const diagnosisPanel='<div class="row" id="locReport" hidden><button id="locFocus">Locate</button>'+
  '<button id="locDiagnose">Diagnosis</button></div>'

function fill(node,items,selected){
  node.replaceChildren(...items.map(([k,v])=>new Option(v,k)))
  if(items.some(([k])=>k===selected))node.value=selected
}
const visible=(id,value)=>{$(id).parentElement.hidden=!value}
const lots=m=>m?.objects.filter(o=>o.door&&o.id.endsWith('-unit-entry')).map(o=>o.id.slice(0,-11))||[]
export function panel(api,events){
  let editing=false,values={},last
  const active=()=>api.state().root.location?.spec?.recipe==='town/mine'
  const on=()=>editing&&active()
  function controls(){
    const {root,doc}=api.state()
    if(!on())return
    const op=$('locOrder').value
    const lock=['lock','unlock'].includes(op)
    const site=['parcel','connect','building'].includes(op)
    const list=root.maps.filter(m=>m.streetBounds||lock)
    fill($('locDistrict'),list.map(m=>[m.id,m.title]),values.locDistrict||doc.id)
    const m=list.find(m=>m.id===$('locDistrict').value)
    const names=lots(m).map(s=>[s,s])
    fill($('locLot'),lock?[['','Whole floor'],...names]:names,values.locLot)
    fill($('locOther'),names.filter(([k])=>k!==$('locLot').value),values.locOther)
    visible('locDistrict',lock||site||op==='district')
    visible('locNewSeed',op==='district')
    visible('locLot',site||lock&&names.length)
    visible('locOther',op==='connect')
    visible('locSupply',op==='parcel')
    visible('locLayer',lock)
    visible('locWealth',op==='building')
    const locked=(root.location.plan?.locks||[]).map(k=>[k.map,k.lot,k.layer].filter(Boolean).join(' / '))
    $('locHeld').textContent=[root.location.spec.stage,root.location.spec.era,locked.length?'Protected · '+locked.join(', '):'Edits protected on rebuild'].filter(Boolean).join(' · ')
  }
  function mount(){
    const root=api.state().root
    if(!active())editing=false
    if(last!==root.id){values={};last=root.id}
    for(const node of $('locActions').querySelectorAll('input,select')){
      if(node.id==='locNewSeed')node.value=String(((root.location?.spec?.seed||0)+1)>>>0)
      if(Object.hasOwn(values,node.id))node.value=values[node.id]
      node[node.tagName==='INPUT'?'oninput':'onchange']=()=>{
        values[node.id]=node.value
        if(['locOrder','locDistrict','locLot'].includes(node.id))controls()
        events.cancel()
      }
    }
    controls()
    $('locMode').onclick=()=>{editing=!editing;controls();events.cancel()}
    $('locRank').onclick=events.compare
    $('locChoice').onchange=e=>events.choose(Number(e.target.value))
    $('locOverlay').onchange=e=>events.display(e.target.value)
    $('locJump').onclick=()=>events.find($('locFind').value)
    $('locFind').onkeydown=e=>{if(e.key==='Enter'){e.preventDefault();events.find(e.target.value)}}
    $('locFocus').onclick=()=>events.where()
    $('locDiagnose').onclick=events.download
  }
  function order(){
    const op=$('locOrder').value,a={op}
    if(['lock','unlock','district','parcel','building','connect'].includes(op))a.map=$('locDistrict').value
    if(['lock','unlock'].includes(op))a.layer=$('locLayer').value
    if(op==='district'){
      const v=$('locNewSeed').value
      if(!/^(0|[1-9][0-9]*)$/.test(v))throw Error('Use whole decimal digits for the district seed.')
      a.seed=Number(v)
    }else if(a.map&&$('locLot').value)a.lot=$('locLot').value
    if(op==='parcel')a.supply=$('locSupply').value
    if(op==='building')a.wealth=$('locWealth').value
    if(op==='connect')a.other=$('locOther').value
    return command(a)
  }
  function reflect({busy,proposal:p,town,diagnosis}){
    const idle=!busy&&!p,edit=on()
    const lensesOn=p?.manifest&&(p.spec.recipe==='town/mine'||p.spec.recipe.startsWith('study/'))
    $('locMode').hidden=!idle||!active()
    $('locMode').textContent=edit?'New project':'Revise this town'
    $('locActions').hidden=!edit||!idle
    $('locNew').hidden=edit||!!lensesOn
    $('locSpecs').hidden=edit||!!lensesOn
    $('locRank').hidden=edit||!town||!idle||$('locPreview').disabled
    $('locPreview').textContent=edit?'Preview edit':'Preview'
    $('locCompare').hidden=!p?.rows
    $('locReport').hidden=!diagnosis
    $('locFocus').hidden=!diagnosis?.focus
    $('locLens').hidden=!lensesOn
    if(edit||p?.rows)$('locReroll').hidden=true
    if(diagnosis?.message||p?.evidence?.action.op==='inspect')$('locApply').hidden=true
    if(!p)return
    if(lensesOn)$('locCut').hidden=false
    $('locFloor').hidden=p.root.maps.length<2
    if(p.rows){
      fill($('locChoice'),p.choices.map(({spec,sha256},i)=>{
        const r=p.rows.find(r=>r.sha256===sha256)
        return [String(i),(i+1)+' · '+spec.seed+' · '+r.soft.cost+' steps']
      }),String(p.pick))
      const s=p.rows.find(r=>r.seed===p.spec.seed).soft
      const blocked=p.rows.filter(r=>r.hard.length)
      $('locScores').textContent='Hard checks · '+p.choices.length+' / '+p.rows.length+' passed\n'+
        'Preference · mean '+s.mean+' and longest '+s.longest+' of '+s.samples+' trips'+
        blocked.map(r=>'\nRefused '+r.seed+' · '+r.hard[0]).join('')
    }
    if(!lensesOn)return
    $('locOverlay').value=p.overlay
    $('locOverlay').querySelector('[value=delta]').disabled=!p.evidence?.changes.total
    $('locOverlay').querySelector('[value=suitability]').disabled=!p.map.streetBounds
    $('locLegend').textContent=lenses[p.overlay][1]
    $('locWhy').textContent=p.pin?.summary?.join('\n')||''
    $('locFind').value=p.pin?.id||''
    if(p.menu!==p.map){
      p.menu=p.map
      const important=[...p.map.objects.filter(o=>o.lamp||o.door||o.action||o.fitting),...p.map.actors,...p.map.exits]
      fill($('locItems'),important.map(o=>[o.id,o.name||o.label||o.id]))
    }
  }
  return {on,order,mount,reflect}
}
