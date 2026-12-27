'use strict';
// Verify browser decoding separately from server-side lossless checks.
// Decoded pixels are inspected in memory only. No network or game saves.
const fs = require('node:fs');
const path = require('node:path');
const assert = require('node:assert/strict');
const {createHash} = require('node:crypto');
const {chromium} = require('playwright');

async function compare({a,b,cells}){
  const decode=async data=>{
    const image=new Image();
    image.src='data:image/webp;base64,'+data;
    await image.decode();
    const canvas=document.createElement('canvas');
    canvas.width=image.width;
    canvas.height=image.height;
    const ctx=canvas.getContext('2d',{willReadFrequently:true});
    ctx.drawImage(image,0,0);
    return ctx;
  };
  const ta=await decode(a),tb=await decode(b);
  const {width:w,height:h}=ta.canvas;
  if(tb.canvas.width!==w||tb.canvas.height!==h)throw Error('New dimensions');
  const mask=document.createElement('canvas');
  mask.width=w;mask.height=h;
  const coverage=mask.getContext('2d',{willReadFrequently:true});
  coverage.fillStyle='white';
  coverage.lineJoin='round';
  coverage.lineWidth=8;
  for(const {region:[file,x,y,u,v],polygon} of cells){
    coverage.fillRect(x,y,u,v);
    coverage.save();
    coverage.globalCompositeOperation='destination-out';
    coverage.translate(x,y);
    coverage.beginPath();
    for(const [a,b] of polygon)coverage.lineTo(a,b);
    coverage.closePath();coverage.fill();coverage.stroke();
    coverage.restore();
  }
  let pixels=0,forbidden=0,protectedCells=0,protectedChanges=0,maxDelta=0;
  const examples=[];
  for(let y=0;y<h;y+=192){
    const n=Math.min(h-y,192);
    const x=ta.getImageData(0,y,w,n).data,t=tb.getImageData(0,y,w,n).data;
    const m=coverage.getImageData(0,y,w,n).data;
    for(let j=0;j<x.length;j+=4){
      if(x[j]===t[j]&&x[j+1]===t[j+1]&&x[j+2]===t[j+2]&&x[j+3]===t[j+3])continue;
      pixels++;
      if(m[j+3]===255)continue;
      const d=Math.max(...[0,1,2,3].map(i=>Math.abs(t[j+i]-x[j+i])));
      maxDelta=Math.max(maxDelta,d);
      forbidden++;
      if(examples.length<5)examples.push([j/4%w,y+Math.floor(j/4/w),d]);
    }
  }
  for(const {region:[file,x,y,u,v]} of cells){
    const a=ta.getImageData(x,y,u,v).data,b=tb.getImageData(x,y,u,v).data;
    const m=coverage.getImageData(x,y,u,v).data;
    let delta=0;
    for(let i=0;i<a.length;i+=4){
      if(m[i+3]===255)continue;
      for(let k=i;k<i+4;k++)if(a[k]!==b[k]){delta++;break;}
    }
    if(delta)protectedCells++;
    protectedChanges+=delta;
  }
  return {width:w,height:h,crops:cells.length,pixels,forbidden,protectedCells,protectedChanges,maxDelta,examples};
}
async function main(){
  const [root,patch,out]=process.argv.slice(2);
  const report=JSON.parse(fs.readFileSync(path.join(patch,'patch.json')));
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
    headless:true,args:['--no-sandbox','--disable-gpu','--disable-background-networking','--renderer-process-limit=1']});
  const result={actor:report.actor,browser:browser.version(),pages:{}};
  try{
    for(const [file,hash] of Object.entries(report.pages)){
      const data=(prefix,expected)=>{
        const buf=fs.readFileSync(path.join(prefix,file));
        assert.equal(createHash('sha256').update(buf).digest('hex'),expected);
        return buf.toString('base64');
      };
      const page=await browser.newPage({offline:true});
      const r=await page.evaluate(compare,{a:data(root,hash.before),b:data(patch,hash.after),
        cells:report.cells.filter(v=>v.region[0]===file)});
      result.pages[file]=r;
      await page.close();
    }
  }finally{await browser.close();}
  fs.writeFileSync(out,JSON.stringify(result,null,2)+'\n');
  for(const p of Object.values(result.pages)){
    assert.equal(p.forbidden,0);
    assert.equal(p.protectedChanges,0);
    assert(p.pixels>0);
  }
  console.log(result);
}
main().catch(error=>{console.error(error);process.exitCode=1;});
