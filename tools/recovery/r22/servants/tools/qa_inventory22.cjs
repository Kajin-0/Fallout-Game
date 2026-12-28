'use strict';
// Collect draw arguments from the browser. This also catches paths bypassing the frame registry.
const fs=require('node:fs'), path=require('node:path'),assert=require('node:assert/strict');
const {chromium}=require('playwright'), {pathToFileURL}=require('node:url');
function probe({skin,baseline,looks}) {
  const expect=(v,m)=>{if(!v)throw Error(skin+' '+m)};
  const numeric=(b,n)=>Array.from({length:n},(_,i)=>b+i);
  const vault=skin==='Vault',power=skin==='T51b',civilian=skin==='Peasant';
  const keys=[...numeric(0,power||civilian?9:17)];
  if (!baseline||!civilian)keys.push(...numeric(109,10),...numeric(119,16),...numeric(200,vault?21:13),...numeric(300,33),...numeric(400,20));
  for (const [k,r] of Object.entries(humanFrames[skin]))r.forEach((_,i)=>keys.push(k+':'+i));
  for (const [k,r] of Object.entries(runCells[skin]))r.forEach((_,i)=>keys.push(k+'/Run:'+i));
  const g=document.createElement('canvas').getContext('2d',{willReadFrequently:true});
  g.canvas.width=374;g.canvas.height=310;
  const x=187,y=201,h=139.12;
  let args=null;
  const paint=g.drawImage.bind(g);
  g.drawImage=(img,...a)=>{args=a.length===4?[img,0,0,img.width,img.height,...a]:[img,...a];paint(img,...a)};
  const pages=new Map(),find=new Map();
  for (const [bank,dict] of Object.entries({shift:art.cast,react:art.reactions,punch:art.strikes,kick:art.kicks,gun:art.guns,interact:art.interactions})){
    if(dict?.[skin])find.set(dict[skin],bank+'-'+skin);
  }
  const rows=[],missing={},counts={},issued=new Set();
  let decoded=0,composites=0;
  const render=(d,k,id='')=>{
    args=null;g.clearRect(0,0,374,310);
    castFrame(g,skin,d,k,x,y,h,id);
    expect(args?.length===9,'missing draw '+[d,k,id]);
    const [img,u,v,w,a,l,t,b,z]=args;
    const layer=img instanceof HTMLCanvasElement;
    const page=layer?'composite':find.get(img);
    const iw=layer?img.width:img.naturalWidth, ih=layer?img.height:img.naturalHeight;
    expect(u>=0&&v>=0&&u+w<=iw&&v+a<=ih&&b>1&&z>1,'bad rect '+[d,k,id,...args.slice(1),iw,ih]);
    const pad=layer?12:0;
    const ox=(x-l)*w/b-pad,oy=(y-t)*a/z-pad;
    const mark=i=>Math.round(i*1e5)/1e5;
    return {layer,page,img,w:w-pad*2,h:a-pad*2,crop:[u,v,w-pad*2,a-pad*2,mark(ox),mark(oy),mark(b*h**-1/w)]};
  };
  for(const k of keys)for(let d=0;d<6;d++){
    const s=render(d,k),idx=typeof k==='string',at=String(k);
    let page=s.page;
    const pk=!vault&&(k===109||k===118)?'0':at;
    const span=identityIndex[skin]?.[pk]?.slice(2*d,2*d+2);
    const gun=!baseline&&!idx&&k>=300&&k<333;
    if(idx||gun){
      const lookup=gun?gunSlots22[k-300]:k;
      const [key,i]=lookup.split(':'),run=key.endsWith('/Run');
      const r=run?runCells[skin][key.slice(0,-4)][i][d]:humanFrames[skin][key][i][d];
      page=(run?'run/':'human/')+r[0];
      if(!s.layer){
        if(!pages.has(page)){
          expect(s.img.complete&&s.img.src===((run?runSheets:humanSheets)[r[0]].startsWith('data:')?(run?runSheets:humanSheets)[r[0]]:new URL((run?runSheets:humanSheets)[r[0]],location.href).href),'wrong page '+page);
          pages.set(page,s.img);
        }
        expect(pages.get(page)===s.img,'page changed '+page);
        expect(r.slice(1,7).every((a,i)=>Math.abs(s.crop[i]-a)<.0001),'anchor '+[k,d,r,s.crop]);
      }
    }
    if(!baseline){
      const shift=typeof pk==='string'&&Number(pk)<100;
      const normalized=shift?1/310:1/232.5/(vault?1.5:1);
      expect(Math.abs(s.crop[6]-normalized)<=.0000051,'density '+[k,d,...s.crop]);
      if(!idx&&!gun&&!shift){
        const [bank,...r]=classic22[skin][k][d];
        expect(page===bank+'-'+skin&&r.every((v,i)=>Math.abs(s.crop[i]-v)<.0001),'numeric '+[k,d,r,page,s.crop]);
      }
      if(shift){
        const cols=power||civilian?9:17;
        const iw=art.cast[skin].naturalWidth/cols,ih=art.cast[skin].naturalHeight/6;
        expect(page==='shift-'+skin&&[iw*Number(pk),ih*d,iw,ih,iw/2,326].every((v,j)=>Math.abs(s.crop[j]-v)<.0001),'stance '+[k,d,page,...s.crop]);
      }
      if(gun&&!power)expect(span?.join()===identityIndex[skin][gunSlots22[k-300]].slice(2*d,2*d+2).join(),'numeric gun identity '+[k,d]);
    }
    expect(page,'unknown numeric sheet '+k);
    if(!power&&!span)missing[at]=(missing[at]||0)+1;
    counts[page]=(counts[page]||0)+1;
    const signature=[page,...s.crop].join('/');
    if(!issued.has(signature)){
      issued.add(signature);
      const pix=g.getImageData(0,0,374,310).data;
      expect(pix.some((p,i)=>i%4===3&&p>95),'empty '+[k,d]);
      decoded++;
    }
    if(!power&&looks){
      for(const id of 'ABCD'){
        const c=render(d,k,id);
        expect(c.layer===!!span,'wrong composite '+[id,k,d]);
        expect(c.w===s.w&&c.h===s.h&&c.crop.slice(4).join()===s.crop.slice(4).join(),'pivot changed '+[id,k,d]);
        if(c.layer)composites++;
      }
    }
    rows.push([k,d,page,...s.crop,...(span||[])]);
  }
  if(!baseline&&!power)expect(!Object.keys(missing).length,'no spans '+Object.keys(missing).slice(0,4));
  return {skin,counts,decoded,composites,missing,rows};
}
(async()=>{
  const [file,out,...flags]=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const b=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage']});
  try{
    const p=await b.newPage({offline:true,viewport:{width:1440,height:900}});
    const errors=[];
    p.on('request',r=>{if(/^https?:/.test(r.url()))errors.push(r.url())});
    p.on('pageerror',e=>errors.push(e.message));
    await p.goto(pathToFileURL(path.resolve(file)).href,{timeout:120000});
    await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:100000});
    const meta=await p.evaluate(()=>{
      const next=window.requestAnimationFrame;
      window.requestAnimationFrame=f=>f===frame?0:next(f);
      return {skins:Object.keys(humanFrames),cast:Object.keys(art.cast),zones:Object.fromEntries(Object.entries(SERVANTS_ZONES).map(([k,v])=>[k,{zoneActors:v.zoneActors}])),
        columns:['pose','row','sheet','x','y','w','h','ox','oy','scalePerHeight','headView','spans'],
        family:Object.fromEntries(Object.entries(goods).filter(([k,v])=>v.weapon).map(([k])=>[k,maleMotion.family(k)]))};
    });
    fs.writeFileSync(path.join(out,'routes.json'),JSON.stringify({...meta,zones:Object.fromEntries(Object.entries(meta.zones).map(([k,v])=>[k,(v.zoneActors||[]).map(({id,name,skin,appearance,dir})=>({id,name,skin,appearance,dir}))]))},null,1));
    for(const skin of meta.skins){
      const record=await p.evaluate(probe,{skin,baseline:flags.includes('--baseline'),looks:!flags.includes('--brief')});
      fs.writeFileSync(path.join(out,skin+'.json'),JSON.stringify(record));
      console.log(skin,record.rows.length,'issued',record.decoded,'unique',record.composites,'composites',Object.keys(record.missing).length,'keys lack masks');
    }
    assert.deepEqual(errors,[]);
    console.log('PASS actual actor frames, source images and origins');
  }finally{await b.close()}
})().catch(e=>{console.error(e.stack.slice(0,1100));process.exitCode=1});
