'use strict';
// Offline build. The user-supplied walk is baked into an unmirrored, six-way
// transparent atlas. Run with Node.js 22 and sharp 0.35.6 from the repo root.
const fs=require('node:fs'),path=require('node:path'),crypto=require('node:crypto');
const sharp=require('sharp');
const source=path.join(__dirname,'../references/actors/v9/radscorpion_walk.webp');
const target=path.join(__dirname,'../dist/art/scorpion-walk.webp');
const digest=bytes=>crypto.createHash('sha256').update(bytes).digest('hex');
const headings=['ne','e','se','sw','w','nw'];
const W=320,H=256,PX=160,PY=216;
// The second row's legs end at a different height in each column. Fixed
// 210px rows shear the thin tips off both the tails and several rear legs.
const rowEdges=[24,234,[424,430,431,432,428,433,430,430],636,855,1070,1259];
const yEdge=(r,c)=>rowEdges[r]?.[c]??rowEdges[r];
const xEdge=(r,c)=>c*256+((r===1||r===4)&&c===1?1:r===1&&c===7?-3:0);
function connected(mask,w,h,inside,limit){
  const visited=new Uint8Array(mask.length),queue=new Int32Array(mask.length);
  for(let i=0;i<mask.length;i++){
    if(visited[i]||mask[i]!==inside)continue;
    visited[i]=1;queue[0]=i;
    let end=1,border=false;
    for(let j=0;j<end;j++){
      const k=queue[j],x=k%w;
      if(!x||x===w-1||k<w||k>=w*(h-1))border=true;
      for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
        if(x+dx<0||x+dx>=w||(!inside&&dx&&dy))continue;
        const p=k+w*dy+dx;
        if(!visited[p]&&mask[p]===inside){visited[p]=1;queue[end++]=p}
      }
    }
    if(end<limit&&(inside||!border))for(let j=0;j<end;j++)mask[queue[j]]=1-inside;
  }
}
function sample(rgb,width,row,col){
  const left=xEdge(row,col),top=yEdge(row,col),w=xEdge(row,col+1)-left,h=yEdge(row+1,col)-top;
  const rgba=Buffer.alloc(w*h*4),mask=new Uint8Array(w*h);
  // Both the slate background and the black ground shadows lack the warm
  // chroma of the legs and shell. Keep specular pixels even when neutral.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x,k=((y+top)*width+x+left)*3,r=rgb[k],g=rgb[k+1],b=rgb[k+2];
    rgba[i*4]=r;rgba[i*4+1]=g;rgba[i*4+2]=b;
    mask[i]=+(r-b>=6||r-g>=6||g-b>=7||r>55||g>55);
  }
  connected(mask,w,h,1,8);
  const fill=mask.slice();
  // Bridge dark gaps up to three pixels across in the slender joints.
  for(let y=2;y<h-2;y++)for(let x=2;x<w-2;x++){
    const i=y*w+x;
    if(mask[i]||rgba[i*4+1]>36)continue;
    for(const d of [1,w,w-1,w+1]){
      if(mask[i-d]&&mask[i+d])fill[i]=1;
      if(mask[i-2*d]&&mask[i+2*d]&&rgba[(i-d)*4+1]<37&&rgba[(i+d)*4+1]<37){
        fill[i-d]=fill[i]=fill[i+d]=1;
      }
    }
  }
  connected(fill,w,h,0,48);
  connected(fill,w,h,1,19);
  let sx=0,sy=0,mass=0,l=w,t=h,r=-1,b=-1,area=0;
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=y*w+x;
    if(!fill[i])continue;
    const k=i*4;
    const neighbors=(x&&fill[i-1])+(x+1<w?fill[i+1]:0)+(fill[i-w]||0)+(fill[i+w]||0);
    const warm=rgba[k]-rgba[k+2];
    // Only soften contour pixels. A shallow coverage ramp suppresses the
    // discolored compression fringe along the warm/cool boundary.
    const edgeAlpha=Math.max(64,14*warm-38,8*(rgba[k]-32));
    rgba[k+3]=neighbors===4?255:Math.min(255,edgeAlpha,70+neighbors*59);
    area++;
    l=Math.min(l,x);t=Math.min(t,y);r=Math.max(r,x);b=Math.max(b,y);
    const alpha=rgba[k+3];
    mass+=alpha;sx+=x*alpha;sy+=y*alpha;
  }
  if(!mass)throw Error('Empty frame '+[row,col]);
  return {rgba,w,h,l,t,r,b,area,cx:sx/mass,cy:sy/mass,source:[l+left,t+top,r+left,b+top]};
}
async function build(){
  const bytes=fs.readFileSync(source),{data,info}=await sharp(bytes).removeAlpha().raw().toBuffer({resolveWithObject:true});
  if(info.width!==2048||info.height!==1259||info.channels!==3)throw Error('Unexpected walk sheet');
  const atlas=Buffer.alloc(8*W*6*H*4);
  const report={source:digest(bytes),cell:[W,H],pivot:[PX,PY],headings,frames:[]};
  for(let row=0;row<6;row++)for(let col=0;col<8;col++){
    const a=sample(data,info.width,row,col),{l,t,r,b,rgba,w,area,source:rect}=a;
    // The jagged leg and tail tips move on each step. Align the weighted
    // silhouette, with its center 54 pixels above the ground pivot.
    const dx=PX-Math.round(a.cx),dy=PY-54-Math.round(a.cy);
    if(l+dx<1||t+dy<1||r+dx>=W-1||b+dy>=H-1)throw Error('Overflow '+[row,col,l+dx,t+dy,r+dx,b+dy]);
    for(let y=t;y<=b;y++){
      const k=((y+dy+row*H)*W*8+col*W+l+dx)*4;
      rgba.copy(atlas,k,(y*w+l)*4,(y*w+r+1)*4);
    }
    const center=[dx+a.cx,dy+a.cy].map(n=>Number(n.toFixed(3)));
    report.frames.push({row,col,source:rect,rect:[l+dx,t+dy,r-l+1,b-t+1],area,center});
  }
  const bytesOut=await sharp(atlas,{raw:{width:8*W,height:6*H,channels:4}}).webp({quality:96,alphaQuality:100,smartSubsample:true,effort:5}).toBuffer();
  report.sha256=digest(bytesOut);
  fs.writeFileSync(target,bytesOut);
  fs.writeFileSync(path.join(__dirname,'scorpion-v9.json'),JSON.stringify(report,null,1)+'\n');
  console.log(headings.length*8,'frames,',bytesOut.length,'bytes,',report.sha256);
}
if(require.main===module)build().catch(e=>{console.error(e);process.exitCode=1});
module.exports={sample};
