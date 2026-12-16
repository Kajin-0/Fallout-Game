'use strict';
// CPU orthographic rasterizer. Dimensions are in orthographic px, +X forward,
// +Y down, +Z out toward the camera. Use the same view for the entire shot.
const sharp = require('sharp');
const {sin,cos,PI,max,min,round,ceil,floor}=Math;
const SS=5, width=448*SS,height=336*SS, slope=.295;
const limit=(x,a,b)=>max(a,min(b,x));
const project=([x,y,z])=>[x,y+slope*z,z-slope*y];
function joint(x,y,z,pitch=0,yaw=0,roll=0){
  const a=sin(pitch),b=cos(pitch),c=sin(yaw),d=cos(yaw),e=sin(roll),f=cos(roll);
  return (i,j,k)=>{
    const u=i*b+j*a,v=j*b-i*a,w=k*f+v*e;
    return [x+u*d+w*c,y+v*f-k*e,z+w*d-u*c];
  };
}
async function camera(file,dir){
  const {data,info}=await sharp(file).ensureAlpha().raw().toBuffer({resolveWithObject:true});
  const col=Buffer.alloc(width*height*4),depth=new Float32Array(width*height);
  depth.fill(-1e6);
  const W=info.width,H=info.height;
  function tri(a,b,c,material){
    const x=a[0],y=a[1],X=b[0]-x,Y=b[1]-y,U=c[0]-x,V=c[1]-y;
    const D=X*V-Y*U;
    if(Math.abs(D)<1e-5)return;
    const i0=max(0,ceil(min(x,b[0],c[0]))),i1=min(width-1,floor(max(x,b[0],c[0])));
    const j0=max(0,ceil(min(y,b[1],c[1]))),j1=min(height-1,floor(max(y,b[1],c[1])));
    for(let j=j0;j<=j1;j++)for(let i=i0;i<=i1;i++){
      const u=((i-x)*V-(j-y)*U)/D,v=((j-y)*X-(i-x)*Y)/D,w=1-u-v;
      if(w<-.000001||u<-.000001||v<-.000001)continue;
      const t=j*width+i,z=a[2]*w+b[2]*u+c[2]*v;
      if(z<=depth[t])continue;
      const p=round(a[3]*w+b[3]*u+c[3]*v),q=round(a[4]*w+b[4]*u+c[4]*v);
      const m=4*(limit(p,0,W-1)+limit(q,0,H-1)*W);
      const gain=a[5]*w+b[5]*u+c[5]*v;
      let base=material.color;
      if(!base&&data[m+3]<85){
         if(material.clip)continue;
         base=[45,44,40];
      }
      const k=t*4;
      for(let n=0;n<3;n++)col[k+n]=limit(round((base?base[n]:(data[m+n]-80)*1.095+80)*gain),0,255);
      col[k+3]=255;
      depth[t]=z;
    }
  }
  // A stack of elliptical cross-sections, each [y, back, front, radiusZ, offsetZ].
  // The UV projector is evaluated in the local bind space, before joint rotation.
  function loft(bone,rings,uv,mat={}){
    const count=mat.count||48;
    let prev;
    for(let n=0;n<rings.length;n++){
      const [y,l,r,d,o=0]=rings[n], row=[];
      for(let i=0;i<count;i++){
        const a=2*PI*i/count;
        const x=(l+r+(r-l)*sin(a))*.5,z=d*cos(a)+o;
        const [px,py,pz]=project(bone(x,y,z));
        const [s,t,g=1]=uv(x,y,z,sin(a),cos(a),n);
        const light=mat.shade===undefined?.15:mat.shade;
        const rim=1-light*(1-max(0,cos(a)));
        row.push([(224+px*dir)*SS-.5, py*SS-.5,pz,s,t,rim*g*(mat.gain||1)]);
      }
      if(prev)for(let i=0;i<count;i++){
        const j=(i+1)%count;
        tri(prev[i],prev[j],row[j],mat);tri(prev[i],row[j],row[i],mat);
      }
      prev=row;
    }
  }
  function save(file){
    return sharp(col,{raw:{width,height,channels:4}}).resize(448,336,{kernel:'lanczos3'}).png().toFile(file);
  }
  return {loft,save,W,H};
}
module.exports={camera,joint,slope,project};
