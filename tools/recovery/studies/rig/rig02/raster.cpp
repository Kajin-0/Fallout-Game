// Cheap orthographic occupancy for the shortlist. One centre sample per pixel.
// Rigid surfaces are exact. The two-weight cuffs use linear blend here only.
// The final check always uses Blender with dual-quaternion skin and antialiasing.
#include <cmath>
#include <cstring>
#include <vector>
#include <algorithm>
struct V {float x,y;};
static inline float edge(const V& a,const V& b,float x,float y){
 return (x-a.x)*(b.y-a.y)-(y-a.y)*(b.x-a.x);
}
extern "C" void project(int n,int count,float* coords,int* faces,float* matrix,unsigned char* mask){
 std::vector<V> pos(n);
 for(int i=0;i<n;i++){
   auto p=coords+i*6;
   auto a=matrix+int(p[3])*8,b=matrix+int(p[4])*8;
   for(int c=0;c<2;c++){
     float u=a[0]*p[0]+a[1]*p[1]+a[2]*p[2]+a[3],v=b[0]*p[0]+b[1]*p[1]+b[2]*p[2]+b[3];
     (c?pos[i].y:pos[i].x)=v+(u-v)*p[5]-.5f;
     a+=4;b+=4;
   }
 }
 std::memset(mask,0,320*272);
 for(int it=0;it<count;it++){
   const auto f=faces+3*it;
   const auto &a=pos[f[0]], &b=pos[f[1]], &c=pos[f[2]];
   int x0=std::max(0,(int)ceilf(std::min({a.x,b.x,c.x}))),x1=std::min(319,(int)floorf(std::max({a.x,b.x,c.x})));
   if(x0>x1)continue;
   int y0=std::max(0,(int)ceilf(std::min({a.y,b.y,c.y}))),y1=std::min(271,(int)floorf(std::max({a.y,b.y,c.y})));
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
     if(mask[y*320+x])continue;
     float u=edge(a,b,x,y),v=edge(b,c,x,y),w=edge(c,a,x,y);
     if((u>=0&&v>=0&&w>=0)||(u<=0&&v<=0&&w<=0))mask[y*320+x]=1;
   }
 }
}
