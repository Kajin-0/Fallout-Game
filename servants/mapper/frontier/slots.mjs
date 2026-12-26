import {$,esc} from '../forms.mjs'
import {slots} from '../saves.mjs'
import {limit} from './records.mjs'

const names={auto:'Automatic',quick:'Quick save',one:'Journal I',two:'Journal II',three:'Journal III'}
export function loadPanel(app){
  const panel=$('saves'),result=$('result')
  const close=()=>{panel.close();app.focus()}
  const error=e=>{if(panel.open)result.textContent=e.message;else app.flash(e.message)}
  const name=r=>app.title(r)+'  ·  '+r.state.hp+' HP  ·  $'+r.state.caps
  async function confirmLoad(record){
    if(!confirm('Resume '+name(record)+'? Any unsaved changes will be lost.'))return
    close()
    await app.resume(record)
  }
  function menu(){
    if(!app.repo||panel.open||app.busy)return
    const free=app.free(),repo=app.repo
    $('where').textContent=app.current()
    $('detail').textContent=free?'F6 saves. F7 opens travel records. Automatic entries follow crossings and quiet play.':
      'Finish the current action before saving. You can still return to an earlier entry.'
    $('export').disabled=!free
    if(app.autoPaused)$('detail').textContent='Automatic saving is paused in this tab. Use a separate journal or export a file.'
    result.textContent=''
    panel.showModal()
    try{
      $('list').innerHTML=slots.map(id=>{
        const {record:r,error:why}=repo.read(id)
        const prior=repo.read('prior.'+id)
        return '<article><div><strong>'+esc(names[id])+'</strong> '+(r?' · '+esc(name(r)):'')+
          '<small>'+esc(r?new Date(r.updated).toLocaleString():why?'Unreadable · '+why:'Empty')+'</small></div>'+
          (prior.record?'<button data-load="prior.'+id+'" title="'+esc(name(prior.record))+'">Previous</button>':'')+
          (r?'<button data-load="'+id+'">Load</button>':'')+
          (['auto','quick'].includes(id)?'':'<button data-save="'+id+'"'+(free?'':' disabled')+'>Save</button>')+'</article>'
      }).join('')
      // District saves on this origin remain untouched. Offer explicit import
      // only when the old envelope is present.
      for(let i=0;i<6;i++){
        const old=localStorage.getItem('lastdraw21.slot.'+i)
        if(!old)continue
        const button=document.createElement('button')
        button.textContent='Bring in district slot '+i
        button.onclick=async()=>{try{await confirmLoad(app.convert(old))}catch(e){error(e)}}
        $('list').append(button)
      }
      for(const button of panel.querySelectorAll('[data-load]'))button.onclick=async()=>{
        try{
          const {record,error:why}=repo.read(button.dataset.load)
          if(!record)throw Error(why||'The slot changed. Reopen this list.')
          close();await app.resume(record)
        }catch(e){error(e)}
      }
      for(const button of panel.querySelectorAll('[data-save]'))button.onclick=()=>{
        try{
          const id=button.dataset.save
          if(!repo.read(id).record||confirm('Replace this entry and keep the previous version?')){
            app.write(id,true);close()
          }
        }catch(e){error(e)}
      }
    }catch(e){result.textContent='Storage unavailable. Export to a file instead. '+e.message}
  }
  $('close').onclick=close
  panel.oncancel=()=>app.focus()
  $('new').onclick=()=>{
    if(!confirm('Start a new character? Existing manual saves stay intact.'))return
    close();app.resume(null).catch(error)
  }
  $('export').onclick=()=>{
    try{
      const record=app.record()
      const raw=JSON.stringify(record)
      app.repo.unpack(raw)
      const a=document.createElement('a')
      a.download='frontier-'+record.updated+'.json'
      a.href=URL.createObjectURL(new Blob([raw],{type:'application/json'}))
      a.click();setTimeout(()=>URL.revokeObjectURL(a.href),4000)
      result.textContent='Exported · '+name(record)
    }catch(e){error(e)}
  }
  $('import').onclick=()=>$('source').click()
  $('source').onchange=async()=>{
    const input=$('source'),file=input.files[0]
    if(!file)return
    input.value=''
    try{
      if(file.size>limit)throw Error('Save too large')
      await confirmLoad(app.convert(await file.text()))
    }catch(e){error(e)}
  }
  return {menu,close,get open(){return panel.open}}
}
