// CPU triangle pass. A pixel stores its *front* triangle and two barycentric
// coordinates. Camera is orthographic. Third coordinate increases toward eye.
#include <array>
#include <algorithm>
#include <cmath>
#include <vector>
struct P{float x,y,z;};
extern "C" void project(int n,int nf,int w,int h,const float* v,const int* f,const float* mat,
                         int* tri,float* bary,float* depth){
 std::vector<P> t(n);
 for(int j=0;j<n;j++){
   const float* row=v+6*j;
   auto a=mat+int(row[3])*12,b=mat+int(row[4])*12;
   auto dot=[&](const float* m){return m[0]*row[0]+m[1]*row[1]+m[2]*row[2]+m[3];};
   auto c=[&](int i){float u=dot(a+i),r=dot(b+i);return r+(u-r)*row[5];};
   t[j]={c(0)-.5f,c(4)-.5f,c(8)};
 }
 std::fill(tri,tri+w*h,-1);
 std::fill(depth,depth+w*h,-1e10f);
 for(int i=0;i<nf;i++){
   const auto &a=t[f[i*3]],&b=t[f[i*3+1]],&c=t[f[i*3+2]];
   int x0=std::max(0,(int)std::ceil(std::min({a.x,b.x,c.x}))),x1=std::min(w-1,(int)std::floor(std::max({a.x,b.x,c.x})));
   if(x0>x1)continue;
   int y0=std::max(0,(int)std::ceil(std::min({a.y,b.y,c.y}))),y1=std::min(h-1,(int)std::floor(std::max({a.y,b.y,c.y})));
   if(y0>y1)continue;
   float u=b.x-a.x,vb=b.y-a.y,p=c.x-a.x,q=c.y-a.y,det=u*q-vb*p;
   if(std::abs(det)<1e-9f)continue;
   float scale=1.f/det;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
     const float r=((x-a.x)*q-(y-a.y)*p)*scale,s=(u*(y-a.y)-vb*(x-a.x))*scale;
     if(r<0||s<0||r+s>1)continue;
     int j=y*w+x;float z=a.z+(b.z-a.z)*r+(c.z-a.z)*s;
     if(z>depth[j]){depth[j]=z;tri[j]=i;bary[j*2]=r;bary[j*2+1]=s;}
   }
 }
}
