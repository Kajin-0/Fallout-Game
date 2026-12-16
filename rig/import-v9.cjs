'use strict';
// Use the supplied exposures intact. The older sheets still use their original
// per-motion matte, pivots and scales. Rebuild with Node 22+ and sharp 0.35.6.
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
 if(name==='Walk'&&(col===1||col===3)){
   if(row===4)box[3]=1710;
   if(row===5)box[1]=1710;
 }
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

// On these exposures the sole and its shadow have the same color. Outline
// the dark boot directly in sheet coordinates. This affects only coverage.
const soles={
 '0/2':[
   [[636,231],[678,221],[682,236],[703,237],[704,257],[692,272],[671,293],[652,290],[648,267],[637,254]],
   [[526,304],[562,301],[572,323],[569,328],[527,324]]
 ],
 '3/1':[
   [[391,1272],[435,1260],[444,1281],[437,1312],[424,1338],[413,1344],[391,1343],[388,1329],[402,1307],[400,1296]]
 ],
 '5/2':[
   [[603,1995],[646,1990],[658,2024],[629,2038],[612,2047],[615,2018]]
 ]
};
function cover(mask,x0,y0,w,points){
 for(let y=Math.min(...points.map(p=>p[1]));y<Math.max(...points.map(p=>p[1]));y++){
   const spans=[];
   for(let i=0;i<points.length;i++){
     const [a,b]=points[i],[c,d]=points[(i+1)%points.length];
     if((b<=y)!==(d<=y))spans.push(Math.round(a+(y-b)*(c-a)/(d-b)));
   }
   spans.sort((a,b)=>a-b);
   const row=(y-y0)*w-x0;
   for(let i=0;i<spans.length;i+=2)mask.fill(1,row+spans[i],row+spans[i+1]);
 }
}

function sample(sheet,name,row,col){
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
   const base=name==='Walk'?45:42;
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
 if(name==='Walk')for(const part of soles[row+'/'+col]||[])cover(mask,x0,y0,w,part);
 clean(mask,w,h,1,32);
 let l=w,t=h,r=-1,b=-1,area=0;
 for(let y=0;y<h;y++)for(let x=0;x<w;x++){
   const i=y*w+x;
   if(!mask[i])continue;
   l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y);area++;
   rgba[i*4+3]=255;
 }
 if(area<.065*w*h)throw Error('Incomplete pose '+name+' '+row+'/'+col+' '+area);
 // Track the pelvis on the walk. Use planted boots for a rear hit so that
 // the upper body is free to pitch forward against the fixed floor point.
 let sum=0,n=0;
 for(let y=t;y<=b;y++){
   const v=(y-t)/(b-t);
   if(name==='Walk'?v<.38||v>.56:v<.845||v>.975)continue;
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

async function build(){
 fs.mkdirSync(dest,{recursive:true});
 const sheets={},report={width:W,height:H,origin:[OX,OY],heightRef:body,sources:{},directions:{}};
 for(const [name,[count,start,,reference]] of Object.entries(defs)){
   const edition=updated(name)?'v9':'v8',file='Male_T51b_'+name+'.webp',bytes=fs.readFileSync(path.join(source,edition,file));
   sheets[name]=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});
   report.sources[name]={edition,file,sha256:hash(bytes),count,start,reference};
 }
 for(const [row,dir] of rows.entries()){
   const cells=[];
   for(const [name,[count,start]] of Object.entries(defs))for(let col=0;col<count;col++){
     cells[start+col]=await compile(sample(sheets[name],name,row,col),name,row,col);
   }
   cells[0]=cells[57];cells[35]=cells[0];cells[36]=cells[47];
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

