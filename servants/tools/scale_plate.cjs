'use strict';
// Run once on each revision. All dimensions in world pixels. Keep the authored
// ground pivot even when the nearest foot falls below it in the projection.
const {chromium}=require('playwright'),fs=require('node:fs'),path=require('node:path');
const {pathToFileURL}=require('node:url');
const [file,out,tag]=process.argv.slice(2);
(async()=>{
 const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,args:['--disable-dev-shm-usage','--allow-file-access-from-files']});
 try{
  const p=await browser.newPage({offline:true,viewport:{width:1440,height:900}});
  await p.goto(pathToFileURL(file).href,{timeout:120000});
  await p.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:90000});
  const data=await p.evaluate(trial=>{
   const cells=[],crewData=window.SERVANTS_NPCS.stations;
   const size=armorSize;
   const scale=adultScale31();
   for(let d=0;d<6;d++){
    for(const [name,skin,s,id,factor] of [
     ['male','Vault',.94,'A'],['Skirt',crewData[0].skin,crewData[0].scale],['Vest',crewData[1].skin,crewData[1].scale],
     ...((trial?[1,1.25,1.35,1.48,1.64,1.9]:[1]).map(m=>[m===1?'adult':'trial'+m,'',0,'',m]))]){
     const c=document.createElement('canvas');c.width=540;c.height=560;
     const g=c.getContext('2d',{willReadFrequently:true});g.scale(2,2);
     if(skin)castFrame(g,skin,d,0,135,195,size*s,id);
     else{
      const [sx,sy,w,h,x,y]=adultFrames31.hit[d][5],z=scale*factor;
      g.drawImage(art.rad,sx,sy,w,h,135-x*z,195-(y+(typeof adultGround31==='undefined'?0:adultGround31))*z,w*z,h*z);
     }
     const rgba=g.getImageData(0,0,c.width,c.height).data;
     let left=540,right=0,top=560,bottom=0,pixels=0;
     const scan=[];
     for(let y=0;y<560;y++){
      let l=540,r=0;
      for(let x=0;x<540;x++)if(rgba[4*(540*y+x)+3]>=100){l=Math.min(l,x);r=Math.max(r,x);pixels++}
      if(l>r)continue;
      left=Math.min(l,left);right=Math.max(r,right);top=Math.min(top,y);bottom=y;
      scan.push((r-l+1)*.5);
     }
     if(!pixels||left<=0||right>=539||top<=0||bottom>=559)throw Error('invalid crop '+d+' '+name);
     const band=(a,b)=>Math.max(...scan.slice(Math.floor(scan.length*a),Math.ceil(scan.length*b)));
     cells.push({d,name,width:(right-left+1)/2,height:(bottom-top+1)/2,
      footprint:pixels/4,top:top/2-195,bottom:(bottom+1)/2-195,
      bands:skin?{head:band(.025,.105),shoulder:band(.17,.245),trunk:band(.29,.40)}:
       {upper:band(0,.38),middle:band(.38,.77),lower:band(.77,1)},image:c.toDataURL().split(',')[1]});
    }
   }
   return {size,scale,cells};
  },tag==='R12');
  for(const cell of data.cells){
   fs.writeFileSync(path.join(out,tag+'-'+cell.name+'-'+cell.d+'.png'),Buffer.from(cell.image,'base64'));delete cell.image;
  }
  fs.writeFileSync(path.join(out,tag+'.json'),JSON.stringify(data,null,1));
  console.log(data.size,data.scale,data.cells.filter(t=>t.d===2).map(t=>[t.name,t.width,t.height,t.top,t.bottom]));
 }finally{await browser.close()}
})().catch(e=>{console.error(e);process.exitCode=1});
