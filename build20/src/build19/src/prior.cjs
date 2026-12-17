const fs=require('fs');
async function helmet({ev}){
 return ev(async()=>{
  const icon=document.querySelector('.inv-helmet.lootArt'),st=getComputedStyle(icon),rect=icon.getBoundingClientRect();
  const src=st.backgroundImage.slice(5,-2),v=await fetch(src).then(v=>v.blob());
  const im=await createImageBitmap(v),c=document.createElement('canvas');c.width=im.width;c.height=im.height;
  const g=c.getContext('2d');g.drawImage(im,0,0);
  const pix=g.getImageData(0,0,c.width,c.height).data;
  let alpha=0,opaque=0,gmb=0,edges=0,red=0;
  for(let i=0;i<pix.length;i+=4){
   if(!pix[i+3])alpha++;
   if(pix[i+3]>248){opaque++;gmb+=pix[i+1]-pix[i+2];red+=pix[i]-pix[i+2];if(i>=(c.height-1)*c.width*4)edges++}
  }
  return {source:[c.width,c.height],screen:[rect.width,rect.height],alpha,opaque,edges,greenMinusBlue:gmb/opaque,redMinusBlue:red/opaque,
   bound:getComputedStyle(document.documentElement).getPropertyValue('--power16').includes(src),blend:st.mixBlendMode,filter:st.filter,opacity:st.opacity};
 });
}
async function compare(ui,dir,v){
 const {snap,drag,ev,key,loc,p}=ui;
 await snap('power'+v+'-yard');await key('i');await snap('power'+v+'-slot');
 const slot=await helmet(ui);
 await drag('.inv-armor','.inv-pack');await loc('.inv-pack [data-loot=power]').evaluate(e=>e.scrollIntoView({block:'end'}));
 await p.mouse.move(1040,418);
 await snap('power'+v+'-bag');const pack=await helmet(ui);
 await ev(()=>restart());
 fs.writeFileSync(dir+'/helmet'+v+'.json',JSON.stringify({slot,pack},null,2));
 return {slot,pack};
}
module.exports=async(start,out)=>{
 for(const v of [16,18])await start('../lastdraw-'+v+'/Last_Draw_'+v+'.html',out,ctx=>compare(ctx,out,v));
};
module.exports.compare=compare;
