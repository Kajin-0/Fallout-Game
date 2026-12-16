// Orthographic triangle rasterizer. x right, y down, z toward the viewer.
// Each vertex carries the bind-pose projection of its texture coordinates.
'use strict';
const sharp = require('sharp');
const plus = ([x,y,z], [u,v,w]) => [x+u,y+v,z+w];
const minus = ([x,y,z], [u,v,w]) => [x-u,y-v,z-w];
const mul = ([x,y,z], s) => [x*s,y*s,z*s];
const dot = ([x,y,z], [u,v,w]) => x*u+y*v+z*w;
const cross = ([x,y,z], [u,v,w]) => [y*w-z*v,z*u-x*w,x*v-y*u];
const unit = p => mul(p,1/Math.hypot(...p));
const rotate = (axis, angle) => {
  const a = unit(axis), c = Math.cos(angle), s = Math.sin(angle);
  return p => plus(plus(mul(p,c),mul(cross(a,p),s)),mul(a,dot(a,p)*(1-c)));
};
const transform = (origin, to, rotation = v=>v) => {
  const f = v=>plus(to,rotation(minus(v,origin)));
  f.rotate = rotation;
  return f;
};
const align = (from, to) => {
  const axis = cross(from,to);
  return Math.hypot(...axis) < 1e-7 ? v=>v :
    rotate(axis,Math.atan2(Math.hypot(...axis),dot(from,to)));
};

class Renderer {
  constructor(image, projection, samples=4) {
    this.texture = image;
    this.project = projection;
    this.scale = samples;
    this.width = 448*samples;
    this.height = 336*samples;
    this.data = Buffer.alloc(4*this.width*this.height);
    this.depth = new Float32Array(this.width*this.height).fill(-Infinity);
  }
  vertex(v, u, t, lighting) {
    const [x,y,z] = this.project(v);
    return [x*this.scale-.5,y*this.scale-.5,z,u,t,lighting];
  }
  triangle(a,b,c) {
    const {width:w,height:h,data,depth,texture:{data:tex,info}}=this;
    const x0=Math.max(0,Math.ceil(Math.min(a[0],b[0],c[0])));
    const x1=Math.min(w-1,Math.floor(Math.max(a[0],b[0],c[0])));
    const y0=Math.max(0,Math.ceil(Math.min(a[1],b[1],c[1])));
    const y1=Math.min(h-1,Math.floor(Math.max(a[1],b[1],c[1])));
    const bx=b[0]-a[0],by=b[1]-a[1],cx=c[0]-a[0],cy=c[1]-a[1];
    const det=bx*cy-by*cx;
    if(Math.abs(det)<1e-8)return;
    const sw=info.width,sh=info.height;
    for(let y=y0;y<=y1;y++) for(let x=x0;x<=x1;x++) {
      const u=((x-a[0])*cy-(y-a[1])*cx)/det;
      const v=((y-a[1])*bx-(x-a[0])*by)/det;
      const t=1-u-v;
      if(u < -1e-7 || v < -1e-7 || t < -1e-7)continue;
      const p=y*w+x;
      const z=a[2]*t+b[2]*u+c[2]*v;
      if(z < depth[p])continue;
      const tx=Math.floor(a[3]*t+b[3]*u+c[3]*v);
      const ty=Math.floor(a[4]*t+b[4]*u+c[4]*v);
      if(tx<0 || tx>=sw || ty<0 || ty>=sh)continue;
      const k=(ty*sw+tx)*4;
      if(tex[k+3]<96)continue;
      const light=a[5]*t+b[5]*u+c[5]*v;
      for(let i=0;i<3;i++)data[4*p+i]=Math.min(255,Math.round(tex[k+i]*light));
      data[4*p+3]=255;
      depth[p]=z;
    }
  }
  async save(file) {
    const {data,width,height}=this;
    await sharp(data,{raw:{width,height,channels:4}})
      .resize(448,336,{kernel:'lanczos3'}).png().toFile(file);
  }
}
module.exports={Renderer,plus,minus,mul,dot,cross,unit,rotate,align,transform};
