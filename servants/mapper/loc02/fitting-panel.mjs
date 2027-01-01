import {bearing,changeFitting} from './working.mjs'

export function signedPanel(scene,id){
  const {solid,channels,approach,bearing:depth}=bearing(scene,id)
  const options=approach.map(h=>'<option value="'+h+'">'+h.join(' · ')+'</option>').join('')
  return '<div class="row"><label>Hex column<input id="fitColumn" type="number" step="1" value="'+solid[0][0]+'"></label>'+
    '<label>Row<input id="fitRow" type="number" step="1" value="'+solid[0][1]+'"></label></div>'+
    '<div class="inline-tools"><button data-fit="move">Move fitting</button><button data-fit="extend" title="Keep the native contacts and add one more movement stop at this hex">Add stop</button></div>'+
    '<p class="note">Solid '+solid.map(h=>h.join(',')).join(' · ')+'<br>Depth '+(depth||solid[0]).join(',')+
      ' · Light blocked '+Math.round(channels.light*100)+'%</p>'+
    '<label>Usable face<select id="fitFace">'+options+'</select></label>'+
    '<div class="inline-tools"><button data-fit="use" '+(options?'':'disabled')+'>Use this face</button>'+
    '<button data-fit="reset">Reset bounds</button></div>'
}
export function bindPanel(info,id,edit){
  for(const button of info.querySelectorAll('[data-fit]'))button.onclick=()=>{
    const op=button.dataset.fit
    const cell=op==='use'?info.querySelector('#fitFace').value.split(',').map(Number):
      ['#fitColumn','#fitRow'].map(k=>info.querySelector(k).valueAsNumber)
    edit(m=>changeFitting(m,{id,op,...(op!=='reset'&&{cell})}))
  }
}
