'use strict';
// Actual game strokes captured off the visible viewport between synchronous
// save and restore operations. No exported art is written back to the game.
const {chromium}=require('playwright');
const fs=require('node:fs'),path=require('node:path'),assert=require('node:assert/strict');
const {pathToFileURL}=require('node:url');
const {createHash}=require('node:crypto');

function observe({d,size}){
  const prior={size:armorSize,row:targetRow31,c:state.combat};
  const width=520,height=400;
  if(ctx.canvas.width<width||ctx.canvas.height<height)throw Error('Small framebuffer');
  const image=document.createElement('canvas');
  image.width=width;image.height=height;
  const g=image.getContext('2d',{willReadFrequently:true});
  const result=[];
  const f={x:260,y:226,hp:0,deathRow:d,prone:false};
  const c={...state.combat,foe:f,action:{kind:'fall',t:0,span:.8},active:true};
  const backup=ctx.getImageData(0,0,width,height);
  ctx.save();
  try{
    state.combat=c;targetRow31=d;armorSize=size;
    ctx.resetTransform();ctx.globalAlpha=1;ctx.globalCompositeOperation='source-over';
    ctx.beginPath();ctx.rect(0,0,width,height);ctx.clip();
    const scale=adultScale31(),rear=d===0||d===5;
    const clocks=[0,50,100,150,200,250,300,350,400,460,530,600,670,740];
    for(const [order,ms] of clocks.entries()){
      c.action.t=(ms+.001)/1000;
      const p=adultPose31(c);
      const kind=order<8?(rear?'fall':'hit'):order===8?'back':order===13||!rear?'pool':'bleed';
      const mirror=d===0&&(kind==='fall'||kind==='bleed');
      const number=order<8?(rear?order:[3,2,1,0,0,1,2,2][order]):kind==='bleed'?order-9:0;
      const spread=!rear&&order>=9&&order<13?[.36,.62,.84,1][order-9]:undefined;
      if(p.row!==d||p.name!==kind||p.i!==number||p.mirror!==mirror||p.spread!==spread||
          p.frame!==adultFrames31[kind][kind==='fall'||kind==='bleed'?0:d][number])
        throw Error('Unexpected route at '+[d,size,ms,p.name,p.i,p.mirror,p.spread]);
      const residual=Math.hypot(p.x-f.x,p.y+adultGround31*scale-f.y);
      if(residual>1e-6)throw Error('Ground shifted '+residual);
      ctx.fillStyle='#17252e';ctx.fillRect(0,0,width,height);
      scorpion();
      g.drawImage(ctx.canvas,0,0,width,height,0,0,width,height);
      // Measure bounds against the solid matte, including cast shadow.
      const buf=g.getImageData(0,0,width,height).data;
      let x0=width,x1=-1,y0=height,y1=-1,n=0;
      for(let i=0;i<width*height;i++){
        if(Math.abs(buf[i*4]-23)+Math.abs(buf[i*4+1]-37)+Math.abs(buf[i*4+2]-46)<15)continue;
        const x=i%width,y=Math.floor(i/width);
        x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);n++;
      }
      if(n<800||x0<1||x1>=width-1||y0<1||y1>=height-1)
        throw Error('Clipped/empty '+[size,d,ms,x0,y0,x1,y1,n]);
      result.push({ms,kind,number,mirror,spread,scale,origin:[f.x,f.y],pivot:[p.x,p.y],residual,
                   frame:p.frame,bounds:[x0,y0,x1,y1],n,png:image.toDataURL('image/png').split(',')[1]});
    }
  }finally{
    ctx.restore();ctx.putImageData(backup,0,0);
    state.combat=prior.c;targetRow31=prior.row;armorSize=prior.size;
  }
  return result;
}

(async()=>{
  const [file,out]=process.argv.slice(2);
  fs.mkdirSync(out,{recursive:true});
  const browser=await chromium.launch({executablePath:process.env.CHROME_BIN,
     args:['--disable-dev-shm-usage','--allow-file-access-from-files','--autoplay-policy=user-gesture-required']});
  const report={errors:[],runs:[]};
  try{
    const page=await browser.newPage({viewport:{width:1440,height:900},offline:true});
    page.on('pageerror',e=>report.errors.push(e.message.slice(0,100)));
    page.on('request',r=>{if(/^https?:/.test(r.url()))report.errors.push('network')});
    await page.goto(pathToFileURL(path.resolve(file)).href,{timeout:180000});
    await page.waitForFunction(()=>typeof ready!=='undefined'&&ready,null,{timeout:150000});
    await page.evaluate(()=>{restart();hide()});
    for(const size of [148,214])for(let d=0;d<6;d++){
      const rows=await page.evaluate(observe,{size,d});
      assert.equal(rows.length,14);
      for(const r of rows){
        const png=Buffer.from(r.png,'base64');
        r.sha256=createHash('sha256').update(png).digest('hex');
        r.png=[size,d,r.ms].join('-')+'.png';
        fs.writeFileSync(path.join(out,r.png),png);
      }
      if(d!==0&&d!==5)assert.equal(rows[12].sha256,rows[13].sha256);
      report.runs.push({size,d,rows});
      console.log('terminal',size,d,rows.length);
    }
    assert.deepEqual(report.errors,[]);
  }finally{
    await browser.close();
    fs.writeFileSync(path.join(out,'floor.json'),JSON.stringify(report,null,1));
  }
})().catch(e=>{console.error(e.stack.slice(0,700));process.exitCode=1});
