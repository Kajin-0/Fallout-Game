'use strict';
// Use the supplied exposures intact. The older sheets still use their original
// per-motion matte, pivots and scales. Rebuild with Node 22+ and sharp 0.35.5.
const fs=require('node:fs'),path=require('node:path'),sharp=require('sharp');
const {createHash}=require('node:crypto');
const v8=require('./import-v8.cjs');
const {defs}=v8;
const root=path.resolve(__dirname,'..'),source=path.join(root,'references/actors');
const dest=process.env.ATLAS_DIR||path.join(root,'dist/art');
const rows=['ne','e','se','sw','w','nw'],W=320,H=272,OX=160,OY=261,body=202;
const hash=b=>createHash('sha256').update(b).digest('hex');
const updated=name=>name==='Walk'||name==='hit2';

function region(name,row,col,width){
 const box=v8.region(name,row,col,width);
 if(name==='hit2'&&(row===2||row===5)){
   const seam=row===2?524:520;
   if(col===1)box[2]=seam;
   if(col===2)box[0]=seam;
 }
 return box;
}

// Flood-fill outside air and discard isolated bits of neighboring exposures.
// Keep small sealed regions on the armor opaque even if they match the matte.
function clean(mask,w,h,solid,minSize){
 const queue=new Int32Array(w*h),seen=new Uint8Array(w*h);
 for(let i=0;i<w*h;i++){
   if(seen[i]||mask[i]!==solid)continue;
   queue[0]=i;seen[i]=1;
   let n=1,open=false;
   for(let j=0;j<n;j++){
     const u=queue[j],x=u%w;
     if(x===0||x===w-1||u<w||u>=w*(h-1))open=true;
     for(const v of [u-1,u+1,u-w,u+w]){
       if((v===u-1&&!x)||(v===u+1&&x===w-1)||seen[v]||mask[v]!==solid)continue;
       seen[v]=1;queue[n++]=v;
     }
   }
   if(n<minSize&&(solid||!open))for(let j=0;j<n;j++)mask[queue[j]]=1-solid;
 }
}

function edge(mask,w,h,value){
 const next=mask.slice();
 for(let i=0;i<mask.length;i++)if(mask[i]!==value){
   const x=i%w;
   if((x&&mask[i-1]===value)||(x<w-1&&mask[i+1]===value)||mask[i-w]===value||mask[i+w]===value)next[i]=value;
 }
 return next;
}

// Identify complete poses before cropping. The supplied PNG has overlapping
// cell bounds and hundreds of faint detached flecks. Keep the original soft
// edge on each connected body and never key by the color of the armor.
function walkPoses({data,info:{width:w,height:h,channels}}){
 if(w!==2048||h!==2048||channels!==4)throw Error('Expected RGBA walk');
 const seen=new Uint8Array(w*h),q=new Int32Array(w*h),poses=[];
 let discarded=0,pixels=0,peak=0;
 for(let start=0;start<w*h;start++){
   if(seen[start]||!data[start*4+3])continue;
   let n=1,x0=w,y0=h,x1=-1,y1=-1;
   q[0]=start;seen[start]=1;
   for(let j=0;j<n;j++){
     const p=q[j],x=p%w,y=Math.floor(p/w);
     x0=Math.min(x0,x);x1=Math.max(x1,x);y0=Math.min(y0,y);y1=Math.max(y1,y);
     for(let b=Math.max(0,y-1);b<=Math.min(h-1,y+1);b++){
       for(let a=Math.max(0,x-1);a<=Math.min(w-1,x+1);a++){
         const i=b*w+a;
         if(!seen[i]&&data[i*4+3]){seen[i]=1;q[n++]=i}
       }
     }
   }
   if(n<100){
     discarded++;pixels+=n;
     for(let j=0;j<n;j++)peak=Math.max(peak,data[4*q[j]+3]);
     continue;
   }
   const width=x1-x0+1,height=y1-y0+1;
   if(n<20000||height<280||height>345||width>250)throw Error('Unexpected walk component '+start);
   const rgba=Buffer.alloc(width*height*4);
   let sum=0,total=0;
   for(let j=0;j<n;j++){
     const p=q[j],x=p%w-x0,y=Math.floor(p/w)-y0,k=4*p;
     rgba.writeUInt32LE(data.readUInt32LE(k),4*(y*width+x));
     const v=y/(height-1),a=data[k+3];
     if(v>=.38&&v<=.56){sum+=x*a;total+=a}
   }
   if(!total)throw Error('Missing walk pivot');
   poses.push({w:width,h:height,rgba,l:0,t:0,r:width-1,b:height-1,
     pivot:sum/total,source:[x0,y0,x1,y1]});
 }
 if(poses.length!==48||peak>16)throw Error('Check walk sheet before dropping disconnected pixels');
 poses.sort((a,b)=>a.source[1]-b.source[1]);
 const rows=Array.from({length:6},(_,r)=>poses.slice(r*8,r*8+8).sort((a,b)=>a.source[0]-b.source[0]));
 return {rows,audit:{poses:poses.length,discarded,pixels,peak}};
}

function sample(sheet,name,row,col){
 if(name==='Walk')return sheet.rows[row][col];
 if(!updated(name))return v8.sample(sheet,name,row,col);
 const {data:p,info:{width}}=sheet;
 const [x0,y0,x1,y1]=region(name,row,col,width),w=x1-x0,h=y1-y0;
 const rgba=Buffer.alloc(w*h*4);
 let mask=new Uint8Array(w*h);
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x,k=3*((y+y0)*width+x0+x),r=p[k],g=p[k+1],b=p[k+2];
   rgba[i*4]=r;rgba[i*4+1]=g;rgba[i*4+2]=b;
   // The cool studio background and its near-black cast shadows share the
   // same hue. The olive boots often have very dark, almost neutral joints.
   const base=42;
   const metal=r>=base+12||g>=base+10||b>=base+16||g-r>=7||r-g>=7||g>b+1;
   const joint=g<=base-10&&y<h*.66;
   const boot=y>h*.65&&(g>=29&&g>=b+1||g>=20&&g>b+5);
   mask[i]=+(joint||boot||metal&&(y<h*.66||g>29));
 }
 clean(mask,w,h,1,54);
 for(const v of [1,1,1,1,0,0,0,0,0,0,0,1,1,1])mask=edge(mask,w,h,v);
 // Keep the shaded seams that connect the greaves to the boots. Bridge
 // only through dark pixels bracketed vertically by existing armor.
 for(let x=0;x<w;x++){
   let last=-1;
   for(let y=Math.floor(h*.58);y<h;y++){
     const i=y*w+x;
     if(!mask[i])continue;
     if(last>=0&&y-last<65){
       let dark=true;
       for(let z=last+1;z<y;z++)if(rgba[4*(z*w+x)+1]>33){dark=false;break}
       if(dark)for(let z=last+1;z<y;z++)mask[z*w+x]=1;
     }
     last=y;
   }
 }
 for(const v of [1,1,0,0])mask=edge(mask,w,h,v);
 clean(mask,w,h,0,500);
 clean(mask,w,h,1,350);
 const pad=mask;
 mask=edge(edge(mask,w,h,1),w,h,1);
 for(let i=0;i<mask.length;i++)if(!pad[i]&&(Math.floor(i/w)<.65*h||rgba[i*4+1]>38||rgba[i*4+2]>rgba[i*4+1]+2))mask[i]=0;
 clean(mask,w,h,1,32);
 let l=w,t=h,r=-1,b=-1,area=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x;
   if(!mask[i])continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);area++;
   rgba[i*4+3]=255;
 }
 if(area<.065*w*h)throw Error('Incomplete pose '+name+' '+row+'/'+col+' '+area);
 // Register rear hits by the planted boots.
 let sum=0,n=0;
 for(let y=t;y<=b;y++){
   const v=(y-t)/(b-t);
   if(v<.845||v>.975)continue;
   for(let x=l;x<=r;x++)if(mask[y*w+x]){sum+=x;n++}
 }
 if(!n)throw Error('Missing pivot '+name+' '+row+'/'+col);
 return {w,h,rgba,l,t,r,b,pivot:sum/n,area,source:[l+x0,t+y0,r+x0,b+y0]};
}
// Average crown height for each view in the supplied 2048px walk sheet.
// Split registration noise between the helmet and boots, capped at 3 atlas
// pixels. The floor pivot, two footfalls and one scale for the sheet remain.
const walkHeight=[321,309,312,312,313,325];
async function compile(pose,name,row,col){
 const c=await v8.compile(pose,name,row,col);
 if(name==='Walk'){
   const crown=OY-Math.round(walkHeight[row]*body/defs.Walk[3])+[0,1,2,1][col%4];
   const delta=Math.max(-3,Math.min(3,Math.round((crown-c.top)/2)));
   c.top+=delta;
 }
 if(c.left<0||c.top<0||c.left+c.wide>W||c.top+c.tall>H)throw Error('Cell overflow '+[name,row,col]);
 return c;
}

// The neutral turnaround is opaque. These source-space sole boundaries
// from the rig study cut away its baked shadow without using a 3D render.
async function idlePose(rgb,dir){
 const {box,origin,shadow:[cut,polys]}=require('./standing-v9.json')[dir.toUpperCase()];
 const [x0,y0,x1,y1]=box,w=x1-x0,h=y1-y0;
 const rgba=Buffer.alloc(w*h*4);
 let mask=new Uint8Array(w*h);
 for(let y=y0;y<y1;y++){
   const channels=[0,1,2].map(c=>{
     const band=[];
     for(let x=5;x<25;x++)band.push(rgb[(256*y+x)*3+c],rgb[(256*y+255-x)*3+c]);
     return band.sort((a,b)=>a-b)[20];
   });
   const spans=[];
   if(y>=cut)for(const poly of polys){
     for(let i=0;i<poly.length;i++){
       const [a,b]=poly[i],[c,d]=poly[(i+1)%poly.length];
       if((b>y+.5)!==(d>y+.5))spans.push(a+(c-a)*(y+.5-b)/(d-b));
     }
   }
   for(let x=x0;x<x1;x++){
     if(y>=cut&&!(spans.filter(z=>z>x+.5).length%2))continue;
     const i=(y-y0)*w+x-x0,k=(256*y+x)*3;
     rgb.copy(rgba,4*i,k,k+3);
     mask[i]=+channels.some((v,c)=>Math.abs(v-rgb[k+c])>9);
   }
 }
 // Dark reflections on continuous plates sometimes equal the studio gray.
 // Seal only thin breaks and protect the interior thigh reflection.
 if(dir==='sw')for(let y=1198;y<1252;y++){
   const i=(y-y0)*w+124-x0+Math.round((y-1198)*.25);
   mask.fill(1,i,i+17);
 }
 if(dir==='e'||dir==='w')for(let y=0;y<h;y++){
   let start=mask.subarray(y*w,y*w+w).indexOf(1),end=mask.subarray(y*w,y*w+w).lastIndexOf(1);
   if(start>=0&&y>h*.38&&y<h*.81)mask.fill(1,y*w+start,y*w+end+1);
 }
 clean(mask,w,h,1,60);
 for(const v of [1,1,1,0,0,0])mask=edge(mask,w,h,v);
 clean(mask,w,h,0,370);
 for(const v of [0,0,1,1])mask=edge(mask,w,h,v);
 clean(mask,w,h,1,100);
 for(let i=0;i<mask.length;i++)rgba[4*i+3]=255*mask[i];
 const scale=body/311,wide=Math.round(w*scale),tall=Math.round(h*scale);
 const data=await sharp(rgba,{raw:{width:w,height:h,channels:4}}).resize(wide,tall,{fit:'fill'}).raw().toBuffer();
 return {left:Math.round(OX-(origin[0]-x0)*scale),top:OY-tall,wide,tall,data,
         source:[x0,y0,x1-1,y1-1],name:'Idle',col:0};
}

async function build(){
 fs.mkdirSync(dest,{recursive:true});
 const sheets={},report={width:W,height:H,origin:[OX,OY],heightRef:body,sources:{},directions:{}};
 for(const [name,[count,start,,reference]] of Object.entries(defs)){
   const edition=updated(name)?'v9':'v8',file=name==='Walk'?'Male_t51b_walk_trans.png':'Male_T51b_'+name+'.webp',bytes=fs.readFileSync(path.join(source,edition,file));
   if(name==='Walk'){
     sheets[name]=walkPoses(await sharp(bytes).raw().toBuffer({resolveWithObject:true}));
     report.walkAlpha=sheets[name].audit;
   }else sheets[name]=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});
   report.sources[name]={edition,file,sha256:hash(bytes),count,start,reference};
 }
 const neutral=fs.readFileSync(path.join(source,'v9','T51b_ref.webp'));
 report.neutral={edition:'v9',file:'T51b_ref.webp',sha256:hash(neutral),reference:311};
 const rgb=await sharp(neutral).removeAlpha().raw().toBuffer();
 for(const [row,dir] of rows.entries()){
   const cells=[];
   for(const [name,[count,start]] of Object.entries(defs))for(let col=0;col<count;col++){
     cells[start+col]=await compile(sample(sheets[name],name,row,col),name,row,col);
   }
   cells[0]=await idlePose(rgb,dir);cells[35]=cells[0];cells[36]=cells[47];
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
 fs.writeFileSync(process.env.ATLAS_DIR?path.join(dest,'manifest.json'):path.join(__dirname,'manifest-v9.json'),JSON.stringify(report,null,1)+'\n');
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1});
module.exports={region,sample,compile,defs};
