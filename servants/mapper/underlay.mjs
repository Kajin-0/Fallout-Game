// A short-lived registration aid. Keep the file, name and bitmap out of
// workspaces, project exports, undo, artwork downloads and the game frame.
import {$,num,row,on,toggle,btn} from './forms.mjs'

export function reference(api){
  let sheet,seq=0
  const current=()=>sheet&&sheet.map===api.state().doc.id
  function clear(){
    seq++
    sheet?.image.close()
    sheet=null
  }
  function panel(){
    const s=current()&&sheet
    return '<article><div class="line"><h3>Local reference</h3>'+
      (s?btn('dropSheet','Clear','tiny'):'')+'</div>'+
      (s?row(toggle('showSheet',s.image.width+' × '+s.image.height,s.on),
        '<input id="sheetOpacity" type="range" aria-label="Opacity" min="0" max="100" value="'+s.opacity+'">')+
        row(num('sheetX','Left',s.x,-32768,32768),num('sheetY','Top',s.y,-32768,32768),num('sheetScale','Size %',s.scale,.1,800,.1)):'')+
      '<input type="file" id="newSheet" aria-label="Load local reference" accept="image/png,image/jpeg,image/webp">'+
      '<p>One local PNG, WebP or JPEG. Map pixels. Excluded from saves, play and export.</p></article>'
  }
  function bind(refresh){
    $('newSheet').onchange=async e=>{
      const file=e.target.files[0]
      if(!file)return
      const stamp=++seq,doc=api.state().doc
      try{
        if(!/^image\/(png|jpeg|webp)$/.test(file.type)||file.size>32*1024*1024)throw Error('Choose a PNG, JPEG or WebP under 32 MiB.')
        const image=await createImageBitmap(file)
        if(stamp!==seq||doc!==api.state().doc){image.close();return}
        if(image.width*image.height>24000000){image.close();throw Error('Use a plate under 24 megapixels.')}
        clear()
        sheet={image,map:doc.id,x:0,y:0,opacity:42,on:true,scale:Math.round(1000*doc.width/image.width)/10}
        refresh();api.render()
      }catch(err){api.toast(err.message,true)}
    }
    if(!current())return
    on('dropSheet',()=>{clear();refresh();api.render()})
    $('showSheet').onchange=e=>{sheet.on=e.target.checked;api.render()}
    for(const key of ['x','y','scale','opacity']){
      const el=$('sheet'+key[0].toUpperCase()+key.slice(1))
      el.oninput=()=>{
        if(!el.validity.valid||!Number.isFinite(el.valueAsNumber))return
        sheet[key]=el.valueAsNumber
        api.render()
      }
    }
  }
  function paint(g){
    if(!current()||!sheet.on)return
    const {image,x,y,opacity,scale}=sheet
    g.save()
    g.globalAlpha=opacity/100
    g.drawImage(image,x,y,image.width*scale/100,image.height*scale/100)
    g.restore()
  }
  return {panel,bind,paint,clear}
}
