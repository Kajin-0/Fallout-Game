/* Pack unmodified Blender plates. Four columns per heading, no rescaling. */
const {createCanvas,loadImage}=require('@napi-rs/canvas'),fs=require('node:fs'),crypto=require('node:crypto');
(async()=>{
 const headings=['NE','E','SE','SW','W','NW'],n=Number(process.argv[2]||16);
 if(![8,16,32].includes(n))throw new Error('Expected 8, 16 or 32 poses');
 const dir='baked-'+n;
 fs.mkdirSync(dir,{recursive:true});
 const manifest={poseCount:n,durationMs:640,poseMs:640/n,projectContactMs:[160,480],pivot:[200,326.25],cell:[400,340],columns:4,format:'RGBA PNG',headingSheets:{}};
 for(const d of headings){
  const c=createCanvas(1600,340*(n/4)),g=c.getContext('2d'),frames=[],hashes=new Set();
  for(let i=0;i<n;i++){
   const k=i*(32/n),src='plates/'+d+'-'+String(k).padStart(2,'0')+'.png',im=await loadImage(src);
   const x=(i%4)*400,y=Math.floor(i/4)*340;
   if(im.width!==400||im.height!==340)throw Error(src);
   g.drawImage(im,x,y);
   const b=g.getImageData(x,y,400,340).data;
   let area=0;
   for(let j=3;j<b.length;j+=4)if(b[j]>=128){const ix=(j-3)/4;if(ix<400||ix>=339*400||ix%400===0||ix%400===399)throw Error('Cut edge in '+src);area++}
   if(area<8000)throw Error('Missing body in '+src);
   hashes.add(crypto.createHash('sha256').update(b).digest('hex'));
   frames.push({atMs:i*640/n,blenderFrame:k+1,x,y,heldKey:k%4===0});
  }
  if(hashes.size!==n)throw Error('Repeated frames for '+d);
  const file=d+'.png';
  fs.writeFileSync(dir+'/'+file,c.toBuffer('image/png'));
  manifest.headingSheets[d]={file,frames};
 }
 fs.writeFileSync(dir+'/timing.json',JSON.stringify(manifest,null,2)+'\n');
 console.log('Validated '+n*6+' transparent cells. Edge and duplicate checks passed.');
})().catch(e=>{console.error(e);process.exitCode=1});
