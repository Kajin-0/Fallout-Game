// Survey ink has a complementary, stepped silhouette. Registered soil
// paint can taper several pixels short of that edge. Use its own colour
// under the taper without altering the footprint or the opaque texture.
export function extendSoil(base,paint,w,h){
  const n=w*h,donor=new Int32Array(n).fill(-1),queue=new Int32Array(n)
  let size=0
  for(let i=0;i<n;i++){
    if(base[4*i+3]&&paint[4*i+3]>=192){
      donor[i]=i
      queue[size++]=i
    }
  }
  // Only fill a shortfall reachable through the native print, never a
  // hole. Weak coverage at tips borrows from the nearest reliable texel.
  function visit(i,from){
    if(donor[i]<0&&base[4*i+3]){
      donor[i]=donor[from]
      queue[size++]=i
    }
  }
  for(let i=0;i<size;i++){
    const k=queue[i]
    if(k>=w)visit(k-w,k)
    if(k<n-w)visit(k+w,k)
    if(k%w)visit(k-1,k)
    if(k%w<w-1)visit(k+1,k)
  }
  for(let i=0;i<n;i++){
    const d=donor[i]
    if(d<0||paint[4*i+3]===255)continue
    // Reflect into this texture when possible to avoid extruded stripes.
    const j=2*d-i
    const src=j>=0&&j<n&&j%w===2*(d%w)-i%w&&donor[j]===j?j:d
    for(let c=0;c<3;c++)base[4*i+c]=paint[4*src+c]
  }
}

// Cache once with the resident print. Read back only on first use by a
// compatible detached landscape. Legacy saves keep their original canvas.
const finishes=new WeakMap()
export function prepareSoil(image,canvas,layer,[x,y,u,v]){
  const {width:w,height:h}=canvas
  const g=canvas.getContext('2d',{willReadFrequently:true})
  g.drawImage(layer,x*w,y*h,u*w,v*h)
  finishes.set(image,{canvas,ready:false})
}
export function soilBytes(image){
  return finishes.has(image)?image.width*image.height*4:0
}
export function soilPrint(image){
  const s=finishes.get(image)
  if(!s)return image
  if(!s.ready){
    const {width:w,height:h}=image
    const g=s.canvas.getContext('2d')
    const paint=g.getImageData(0,0,w,h)
    g.globalCompositeOperation='copy'
    g.drawImage(image,0,0)
    const base=g.getImageData(0,0,w,h)
    extendSoil(base.data,paint.data,w,h)
    g.putImageData(base,0,0)
    s.ready=true
  }
  return s.canvas
}
