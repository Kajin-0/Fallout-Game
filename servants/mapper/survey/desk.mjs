import {registry,appointments} from './load.mjs'
const $=id=>document.getElementById(id)
function el(name,text){
  const item=document.createElement(name)
  if(text)item.textContent=text
  return item
}
function link(text,url){
  const a=el('a',text)
  a.href=url
  return a
}
function appointment(m,preview){
  return link(preview?'F5 test':'Edit','./?edit=m01&map='+encodeURIComponent(m.id)+(preview?'&rehearse=1':''))
}
function render(sites,areas){
  const words=$('search').value.trim().toLowerCase().split(/\s+/)
  const subset=$('subset').value
  const list=$('sheets'),target=$('at').value.trim()
  list.replaceChildren()
  const regional=['year','bound'].includes(subset)
  $('at').disabled=regional
  $('finish').disabled=regional
  if(regional){
    const results=areas.filter(m=>subset==='year'||m.source)
    for(const m of results){
      const row=[m.id,m.title,m.region,m.source].join(' ').toLowerCase()
      if(!words.every(w=>row.includes(w)))continue
      const li=el('li'),left=el('div'),actions=el('div')
      left.append(el('strong',m.title),el('br'),el('span',[m.id,m.source?.slice(7).toUpperCase()].filter(Boolean).join(' · ')))
      actions.append(appointment(m,false),appointment(m,true))
      li.append(el('code','L'+m.level),left,actions)
      list.append(li)
    }
    $('result').textContent=list.childElementCount+' of '+results.length+
      ' fields · F5 tests the current project, including local edits. Return with F5. Story conditions need a campaign save.'
    return
  }
  if(target&&!$('at').checkValidity()){
    $('result').textContent='Use two whole hex coordinates, for example 105,152.'
    return
  }
  for(const s of sites){
    const codes=s.codes.map(c=>String(c).padStart(3,'0')).join(' ')
    const row=(codes+' '+s.title+' '+s.id.slice(7)).toLowerCase()
    if(s.study&&(subset!=='all'&&subset!=='studies'||target)||!s.study&&subset==='studies')continue
    if(!words.every(w=>row.includes(w))||subset==='listed'&&!codes||subset==='blank'&&codes||
       subset==='deck'&&s.levels.length<2)continue
    const li=el('li'),left=el('div'),actions=el('aside')
    const site='?survey='+s.id+($('finish').value?'&original=1':'')
    left.append(el('strong',s.title),el('br'),el('span',s.id.slice(7).toUpperCase()+' · '+s.linked.length+' linked sheets'),link('Resume','game.html'+site))
    if(s.study){
      left.replaceChildren(el('strong',s.title),el('br'),el('span','Unlocated study · no campaign route'))
      actions.append(link('Edit','./'+site),link('Play','game.html'+site))
    }
    for(const level of s.levels){
      const band=el('div'),q=site+'&level='+level
      band.append(el('b','L'+level.split('-').at(-1)),link('Edit','./'+q),
        link(target?'Jump':'Play','game.html'+q+(target?'&at='+encodeURIComponent(target):'')))
      const existing=areas.find(m=>m.source===level)
      if(existing)band.append(link('2274','./?edit=m01&map='+encodeURIComponent(existing.id)+'&rehearse=1'))
      actions.append(band)
    }
    li.append(el('code',s.study?'Study':codes||'—'),left,actions)
    list.append(li)
  }
  $('result').textContent=list.childElementCount+' of '+sites.length+' entries · Edit includes reciprocal connections. F5 starts a local rehearsal.'
}
document.querySelector('form').onsubmit=e=>e.preventDefault()
Promise.all([registry(),appointments()]).then(([sites,areas])=>{
  document.querySelector('form').oninput=()=>render(sites,areas)
  const params=new URL(location.href).searchParams
  $('search').value=params.get('q')||''
  if(params.has('year'))$('subset').value='year'
  render(sites,areas)
}).catch(e=>{$('result').textContent=e.message})
