// Keep project text as data in every inspector, including validation errors.
export const $=id=>document.getElementById(id)
export const esc=s=>String(s??'').replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]))
export const on=(id,fn)=>{if($(id))$(id).onclick=fn}
export const row=(...items)=>'<div class="row">'+items.join('')+'</div>'
export const btn=(id,title,cls='',attr='')=>'<button id="'+id+'" class="'+cls+'" '+attr+'>'+title+'</button>'
export const input=(id,label,value,extra='')=>'<label>'+label+'<input id="'+id+'" value="'+esc(value)+'" type="text" maxlength="64" '+extra+'></label>'
export const num=(id,label,value,min=0,max=4096,step=1)=>'<label>'+label+'<input type="number" id="'+id+'" value="'+esc(value)+'" min="'+min+'" max="'+max+'" step="'+step+'"></label>'
export const toggle=(id,label,checked)=>'<label class="check"><input type="checkbox" id="'+id+'" '+(checked?'checked':'')+'>'+label+'</label>'
export const area=(id,label,text,rows=5)=>'<label>'+label+'<textarea spellcheck="false" rows="'+rows+'" id="'+id+'">'+esc(text)+'</textarea></label>'
export const options=(values,selected)=>values.map(v=>{
  const [key,label]=Array.isArray(v)?v:[v,v]
  return '<option value="'+esc(key)+'" '+(String(key)===String(selected)?'selected':'')+'>'+esc(label)+'</option>'
}).join('')
export const select=(id,label,values,selected)=>'<label>'+label+'<select id="'+id+'">'+options(values,selected)+'</select></label>'
export const value=id=>$(id).value.trim()
export const number=id=>{
  const el=$(id)
  if(!el.validity.valid||!Number.isFinite(el.valueAsNumber))throw Error('Check '+el.parentElement.textContent+' ('+el.min+' – '+el.max+').')
  return el.valueAsNumber
}
export const close=()=>$('dialog').close()
export const slug=s=>String(s).toLowerCase().replace(/[^a-z0-9]+/g,'-').replace(/^[^a-z]+|[-]+$/g,'').slice(0,44)
export function confirmForm(api,title,fields,label,commit){
  api.show(title,fields+'<div class="error" id="formError" role="alert" hidden></div>'+row(btn('commitForm',label,'affirm'),btn('cancelForm','Cancel')))
  on('cancelForm',close)
  on('commitForm',async()=>{
    try{
      const result=await commit()
      if(result===false)throw Error($('toast').textContent||'Review the fields.')
      if(result!=='keep')close()
    }catch(e){
      const alert=$('formError')
      if(!alert)return api.toast(e.message,true)
      alert.hidden=false
      alert.textContent=e.message
      alert.scrollIntoView({block:'nearest'})
    }
  })
}
