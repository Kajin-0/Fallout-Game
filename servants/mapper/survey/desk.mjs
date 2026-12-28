import {registry} from './load.mjs'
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
function render(sites){
  const words=$('search').value.trim().toLowerCase().split(/\s+/)
  const subset=$('subset').value
  const list=$('sheets'),target=$('at').value.trim()
  list.replaceChildren()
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
      actions.append(band)
    }
    li.append(el('code',s.study?'Study':codes||'—'),left,actions)
    list.append(li)
  }
  $('result').textContent=list.childElementCount+' of '+sites.length+' entries · Edit includes reciprocal connections. F5 starts a local rehearsal.'
}
document.querySelector('form').onsubmit=e=>e.preventDefault()
registry().then(sites=>{
  document.querySelector('form').oninput=()=>render(sites)
  $('search').value=new URL(location.href).searchParams.get('q')||''
  render(sites)
}).catch(e=>{$('result').textContent=e.message})
