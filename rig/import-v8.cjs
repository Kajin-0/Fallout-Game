'use strict';
// Asset compiler for the six supplied sheets. No generative pass on the supplied poses.
// Rebuild with Node 22+ and sharp 0.35.6. Source WebPs are not rewritten.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {createHash}=require('node:crypto');
const root=path.resolve(__dirname,'..'),asset=path.resolve(root,'dist/art');
const source=path.resolve(root,'references/actors/v8');
const dest=process.env.ATLAS_DIR||asset;
const rows=['ne','e','se','sw','w','nw'],W=320,H=272,OX=160,OY=261,body=202;
const hash=b=>createHash('sha256').update(b).digest('hex');
const defs={
 Walk: [8,1,[0,350,689,1035,1378,1714,2048],317],
 Punch:[10,9,[0,256,503,737,981,1222,1455],222],
 Kick: [16,19,[0,163,314,464,620,772,917],120],
 dodge:[8,38,[0,359,699,1043,1379,1720,2048],318],
 hit1: [6,46,[0,353,694,1034,1374,1718,2048],315],
 hit2: [6,52,[0,356,700,1033,1376,1714,2048],315]
};
// The walk sheet has a large blank margin on its right. Some helmets cross
// nominal row boundaries. Two kick poses also break the 128px grid.
function region(name,row,col,width){
 const [count,,edges]=defs[name],clip=i=>Math.round(i*width/count);
 const xs=name==='Walk'?[0,252,473,758,977,1223,1441,1728,2048]:
   name==='Punch'?[0,210,411,620,810,1036,1228,1434,1651,1854,2048]:null;
 let x0=xs?xs[col]:clip(col),x1=xs?xs[col+1]:clip(col+1),y0=edges[row],y1=edges[row+1];
 if(name==='Kick'&&col===6){if(row===4)y1=762;if(row===5)y0=762}
 if(name==='Walk'&&col===2){if(row===4)y1=1708;if(row===5)y0=1708}
 if(name==='hit1'&&row===2){if(col===0)x1=248;if(col===1){x0=248;x1=498}if(col===2)x0=498}
 if(name==='hit2'&&row===2){if(col===1)x1=532;if(col===2)x0=532}
 return [x0,y0,x1,y1];
}
// Estimate coverage from the cool neutral backdrop. Shadows in the source
// have the same blue bias as the background. The engine casts its own shadow.
function component(mask,w,h,inside,threshold){
 const n=w*h,queue=new Int32Array(n),seen=new Uint8Array(n);
 for(let i=0;i<n;i++){
   if(seen[i]||mask[i]!==inside)continue;
   let count=1,border=false;queue[0]=i;seen[i]=1;
   for(let j=0;j<count;j++){
     const u=queue[j],x=u%w;
     if(!x||x===w-1||u<w||u>=n-w)border=true;
     for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
       if(x+dx<0||x+dx>=w||(!inside&&dy&&dx))continue;
       const v=u+dy*w+dx;
       if(!seen[v]&&mask[v]===inside){seen[v]=1;queue[count++]=v}
     }
   }
   if(count<threshold&&(inside||!border))for(let j=0;j<count;j++)mask[queue[j]]=1-inside;
 }
}
function edge(mask,w,h,delta){
 const out=mask.slice();
 for(let i=0;i<w*h;i++)if(mask[i]!==delta){
   const x=i%w;
   if((x&&mask[i-1]===delta)||(x<w-1&&mask[i+1]===delta)||mask[i-w]===delta||mask[i+w]===delta)out[i]=delta;
 }
 return out;
}
const clamp=(a,b,c)=>Math.max(b,Math.min(c,a));
function sample(sheet,name,row,col){
 const {data:p,info:{width:width}}=sheet;
 const [x0,y0,x1,y1]=region(name,row,col,width),w=x1-x0,h=y1-y0;
 const rgba=Buffer.alloc(w*h*4),unit=h/320;
 let mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,k=3*((y+y0)*width+x0+x),r=p[k],g=p[k+1],b=p[k+2];
   rgba[i*4]=r;rgba[i*4+1]=g;rgba[i*4+2]=b;
   const base=name==='Walk'?45:42;
   const metal=r>=base+12||g>=base+10||b>=base+16||g-r>=7||r-g>=7||g>b+1;
   const floor=name==='Kick'?.54:.66;
   const seam=g<=base-10&&y<h*floor;
   const boot=y>h*.65&&(g>=29&&g>=b+1||g>=20&&g>b+5);
   mask[i]=+(seam||boot||metal&&(y<h*floor||g>29));
 }
 const tol=Math.max(7,Math.round(unit*unit*52));
 component(mask,w,h,1,tol);
 const radius=name==='Kick'?4:Math.max(2,Math.round(unit*4));
 for(let i=0;i<radius;i++)mask=edge(mask,w,h,1);
 for(let i=0;i<radius;i++)mask=edge(mask,w,h,0);
 for(let i=0;i<Math.max(1,Math.round(unit*3));i++)mask=edge(mask,w,h,0);
 for(let i=0;i<Math.max(1,Math.round(unit*3));i++)mask=edge(mask,w,h,1);
 component(mask,w,h,0,Math.round(680*unit*unit));
 component(mask,w,h,1,Math.round(480*unit*unit));
 const pad=mask;
 for(let i=0;i<Math.max(1,Math.round(unit*2));i++)mask=edge(mask,w,h,1);
 for(let i=0;i<mask.length;i++)if(!pad[i]&&(Math.floor(i/w)<.65*h||rgba[i*4+1]>38||rgba[i*4+2]>rgba[i*4+1]+2))mask[i]=0;
 // Deep shadows sometimes hide a whole ankle on the low-resolution kicks.
 // Keep dark bands bracketed by the greave and shoe, without filling sky.
 if(name==='Kick'){
   for(let x=0;x<w;x++){
     let last=-1;
     for(let y=Math.floor(h*.5);y<h;y++){
       if(!mask[y*w+x])continue;
       if(last>=0&&y-last<20){
         let dark=0;
         for(let j=last+1;j<y;j++)if(rgba[4*(j*w+x)+1]<33)dark++;
         if(dark>=.60*(y-last-1))for(let j=last+1;j<y;j++)mask[j*w+x]=1;
       }
       last=y;
     }
   }
 }
 let l=w,t=h,r=-1,b=-1,area=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x;
   if(!mask[i])continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);area++;
   rgba[i*4+3]=255;
 }
 if(area<.065*w*h)throw Error('Incomplete pose '+name+' '+row+'/'+col+' '+area);
 // Anchor a walking frame to the pelvis. For stationary motions use the
 // center of the planted boot(s), preserving the torso's lateral movement.
 let hips=0,hn=0,feet=0,fn=0;
 for(let y=t;y<=b;y++){
   let lo=w,hi=0,n=0,s=0;
   for(let x=l;x<=r;x++)if(mask[y*w+x]){lo=Math.min(lo,x);hi=Math.max(hi,x);n++;s+=x}
   const v=(y-t)/(b-t);
   if(v>.38&&v<.56&&n){hips+=s;hn+=n}
   if(v>.845&&v<.975&&n){feet+=(hi+lo)/2;fn++}
 }
 const center=clamp(hips/hn,(w-1)/2-.18*w,(w-1)/2+.18*w);
 let pivot=fn?feet/fn:center;
 if(name==='Walk')pivot=center;
 else if(name==='Punch')pivot=.4*pivot+.6*(w/2);
 else if(name==='Kick'&&col>=3&&col<11)pivot=clamp(pivot,w*.25,w*.75);
 else pivot=.75*pivot+.25*(w/2);
 return {w,h,rgba,l,t,r,b,pivot,area,source:[l+x0,t+y0,r+x0,b+y0]};
}
async function compile(sample,name,row,col){
 const {w,h,rgba,l,t,r,b,pivot,source}=sample;
 const scale=body/defs[name][3];
 let bottom=OY;
 // Preserve heel lift and approach to a plant. Suppress the contact sheet's
 // row-to-row vertical registration noise. No individual limb transformations.
 if(name==='Walk')bottom+=([0,1,2,0,-1,0,2,0][col]);
 const wide=Math.round((r-l+1)*scale),tall=Math.round((b-t+1)*scale);
 const left=Math.round(OX-(pivot-l)*scale),top=bottom-tall;
 if(left<0||top<0||left+wide>W)throw Error('Overflow '+[name,row,col,left,top,wide,tall]);
 const data=await sharp(rgba,{raw:{width:w,height:h,channels:4}}).extract({left:l,top:t,width:r+1-l,height:b+1-t}).resize(wide,tall,{fit:'fill',kernel:sharp.kernel.lanczos3}).raw().toBuffer();
 return {left,top,wide,tall,data,source,name,col};
}
async function build(){
 fs.mkdirSync(dest,{recursive:true});
 const sheets={},report={width:W,height:H,origin:[OX,OY],heightRef:body,sources:{},directions:{}};
 for(const [name,[count,start,,reference]] of Object.entries(defs)){
   const file='Male_T51b_'+name+'.webp',bytes=fs.readFileSync(path.join(source,file));
   sheets[name]=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});
   report.sources[name]={file,sha256:hash(bytes),count,start,reference};
 }
 for(const [row,dir] of rows.entries()){
   const cells=[];
   for(const [name,[count,start]] of Object.entries(defs))for(let col=0;col<count;col++){
     cells[start+col]=await compile(sample(sheets[name],name,row,col),name,row,col);
   }
   cells[0]=cells[57];cells[35]=cells[38];cells[36]=cells[47];
   // No knockdown was supplied. Keep the original demo's defeat cell.
   const old=await sharp(path.join(__dirname,'v7','courier-'+dir+'.webp')).extract({left:5*448,top:4*336,width:448,height:336})
     .resize(408,306).extract({left:44,top:0,width:320,height:272}).raw().toBuffer();
   cells[37]={name:'v7-down',col:0,left:0,top:0,wide:320,tall:272,data:old};
   const atlas=Buffer.alloc(8*W*8*H*4);
   for(const [index,c] of cells.entries()){
     const {wide,tall,left,top,data}=c;
     for(let y=0;y<tall;y++)data.copy(atlas,4*((H*Math.floor(index/8)+y+top)*W*8+W*(index%8)+left),4*y*wide,4*(y+1)*wide);
   }
   const packed=await sharp(atlas,{raw:{width:8*W,height:8*H,channels:4}}).webp({quality:93,alphaQuality:100,effort:4,smartSubsample:true}).toBuffer();
   fs.writeFileSync(path.join(dest,'courier-'+dir+'.webp'),packed);
   report.directions[dir]={sha256:hash(packed),cells:cells.map(({data,...c})=>c)};
   console.log(dir,packed.length);
 }
 fs.writeFileSync(process.env.ATLAS_DIR?path.join(dest,'manifest.json'):path.join(__dirname,'manifest-v8.json'),JSON.stringify(report,null,1)+'\n');
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1});
module.exports={region,sample,compile,defs};

