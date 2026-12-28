'use strict';
// Measure the real inventory and Character / Style canvases. Replay the
// observed draw into overscan to catch a clipped boot, hair or spear tip.
const fs=require('node:fs'),path=require('node:path');
const {chromium}=require('playwright'),{pathToFileURL}=require('node:url');
const assert=require('node:assert/strict');
function inspect(previous){
 const verify=(ok,...args)=>{if(!ok)throw Error('preview '+args.join(' '))};
 const items=[null,'pistol','pistol223','plasmaPistol','smg10','huntingRifle','laserRifle','combatShotgun','spear'];
 const suits=[null,'metal','jacket','leather','combat','power'];
 const canvas=(w,h)=>{
  const c=document.createElement('canvas');c.width=w;c.height=h;
  return c.getContext('2d',{willReadFrequently:true});
 };
 const field=canvas(5*228,6*310),room=canvas(5*225,6*171);
 const pad=68,bag=canvas(440+2*pad,680+2*pad),style=canvas(448+2*pad,336+2*pad);
 const data={record:{},inventory:0,style:0,overflow:[],minimum:{},scale:{}};
 const original=castFrame,next=requestAnimationFrame.bind(window);
 let inStyle=false,step=null,last;
 window.requestAnimationFrame=f=>{
   if(f===frame)return 0;
   if(inStyle&&f.name==='draw'){step=f;return 1}
   return next(f);
 };
 castFrame=(...a)=>{
  if(a[0].canvas.matches('.suits canvas,.inv-portrait canvas'))last=a;
  return original(...a);
 };
 const measure=(mode,item,skin,row,look,expected)=>{
    verify(last,'missing preview draw',mode,skin,row,item);
    const [g,name,d,pose,x,y,h,face]=last;last=null;
    verify(name===skin&&d===row&&face===look,mode,'character',skin,row,look,name,d,face);
    if(expected!==undefined)verify(pose===expected,'frame',pose,expected);
    const over=mode==='inventory'?bag:style;
    const {width:w,height:b}=over.canvas;
    verify(w===g.canvas.width+2*pad&&b===g.canvas.height+2*pad,'canvas size');
    over.clearRect(0,0,w,b);
    over.imageSmoothingQuality='high';
    original(over,name,d,pose,x+pad,y+pad,h,face);
    const pixels=over.getImageData(0,0,w,b).data;
    let left=w,right=-1,top=b,bt=-1,count=0;
    for(let i=0;i<b;i++)for(let j=0,o=(i*w)*4+3;j<w;j++,o+=4){
      if(pixels[o]<=20)continue;
      if(j<left)left=j;if(j>right)right=j;if(i<top)top=i;bt=i;count++;
    }
    verify(count>1000,'blank',skin,pose);
    const box=[left-pad,w-pad-1-right,top-pad,b-pad-1-bt];
    const least=Math.min(...box);
    const view={mode,skin,row,item,pose,look,h,box,least,count};
    const key=mode+'/'+skin;
    if(!data.minimum[key]||data.minimum[key].least>least)data.minimum[key]=view;
    if(least<0)data.overflow.push(view);
    const tag=mode+'/'+(item||'empty');
    if(data.scale[tag])verify(data.scale[tag]===h,'variant uses a different scale',tag,skin,h);
    data.scale[tag]=h;
    data[mode]++;
    return view;
 };
 try{
  for(const [i,s] of suits.entries()){
    restart();state.active=0;
    const look=['','B','A','C','D','A'][i];Appearance.apply(look);
    if(s)state.bag[s]=1;
    if(state.armor!==s)verify(wear(state,s),'armor',s);
    verify(state.armor===s,'active armor',s);
    const skin=playerSkin();data.record[skin]={};
    let col=-1;
    for(const item of items){
      if(item){state.bag[item]=1;verify(equip(state,item,0),'equip',item)}
      else if(maleMotion.held())unequip(state,0);
      verify(maleMotion.held()===item,'held',item,maleMotion.held());
      const idle=item?maleMotion.idle(item,0):0;
      const keep=[null,'pistol','smg10','huntingRifle','spear'].includes(item);
      if(keep)col++;
      last=null;inventory();
      const cv=document.querySelector('.inv-portrait canvas');
      for(let j=0;j<6;j++){
        if(j)document.querySelector('.inv-portrait').click();
        const d=(2+j)%6;
        verify(+cv.dataset.row===d&&cv.dataset.skin===skin,'turn',skin,d);
        const entry=measure('inventory',item,skin,d,look,idle);
        if(d===1){
           if(keep)field.drawImage(cv,228*col+16,310*i,198,306);
           data.record[skin][item||'empty']=entry;
        }
      }
      document.querySelector('.inv-done').click();
      verify(!modal.open,'close inventory');
      if(!keep)continue;
      last=null;inStyle=true;step=null;
      styleView(()=>{},CharacterStats.open(state),{id:look});
      const display=document.querySelector('.suits canvas');
      const tick=ms=>{const f=step;verify(f,'style animation loop');step=null;f(ms)};
      for(let j=0;j<6;j++){
        if(j)document.querySelector('.suits .next').click();
        const d=(2+j)%6;
        tick(performance.now());
        measure('style',item,skin,d,look,idle);
        if(d===1)room.drawImage(display,225*col,171*i,224,168);
      }
      const buttons=[...document.querySelectorAll('#motion button')];
      for(let j=0;j<6;j++){
        const d=(1+j)%6;
        if(j)document.querySelector('.suits .next').click();
        for(const [index,keys,ms] of [[1,previous?8:16,640],[2,10,10000/15],[3,16,1000],[4,8,500],[5,6,400],[6,6,400]]){
          if(index!==1&&item)continue;
          buttons[index].click();
          const begin=performance.now();
          for(let z=0;z<keys;z++){
              tick(begin+(z+.25)*ms/keys);
              if(!last)continue;
              measure('style',item,skin,d,look);
          }
        }
      }
      hide();inStyle=false;step=null;
    }
  }
 }finally{castFrame=original;window.requestAnimationFrame=next}
 verify(data.inventory===suits.length*items.length*6,'inventory draws',data.inventory);
 if(!previous){
   verify(data.style>4400,'style draws',data.style);
   verify(!data.overflow.length,'cropped',JSON.stringify(data.overflow.slice(0,4)));
   for(const name of ['inventory','style']){
     const values=Object.entries(data.scale).filter(([k])=>k.startsWith(name+'/')).map(([,v])=>v);
     verify(new Set(values).size===1,'size change',name,values);
   }
 }
 return {data,inventory:field.canvas.toDataURL(),style:room.canvas.toDataURL()};
}
const [file,folder,...flags]=process.argv.slice(2);
fs.mkdirSync(folder,{recursive:true});
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
 try{
 const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
 const errors=[];
 p.on('pageerror',e=>errors.push(e.message.slice(0,240)));
 p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url().slice(0,160))});
 p.on('console',m=>{if(m.type()==='error')errors.push(m.text().slice(0,160))});
 await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:120000});
 await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:100000});
 const ev=(f,x)=>p.evaluate(f,x);
 const {data,inventory,style}=await ev(inspect,flags.includes('--parent'));
 for(const [id,url]of Object.entries({inventory,style}))fs.writeFileSync(path.join(folder,id+'.png'),Buffer.from(url.split(',')[1],'base64'));
 fs.writeFileSync(path.join(folder,'sizes.json'),JSON.stringify(data,null,1)+'\n');
 console.log('Previews',data.inventory,data.style,'overflow',data.overflow.length,data.scale);
 assert.deepEqual(errors,[]);
 }finally{await browser.close()}
})().catch(e=>{console.error(e.stack.slice(0,1200));process.exitCode=1});
