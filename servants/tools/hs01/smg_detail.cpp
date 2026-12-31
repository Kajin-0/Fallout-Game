// Orthographic review raster. Inputs are projected vertices, triangles, linear
// light factors and RGB face colours. Both sides of every triangle participate.
#include <algorithm>
#include <cmath>
#include <vector>
#include <cstdint>
extern "C" void surface(int w,int h,int count,const double *v,const int *f,
                        const uint8_t *rgb,const double *light,uint8_t *out) {
  std::vector<double> depth(w*h,-1e20);
  for(int i=0;i<count;++i) {
    auto a=v+3*f[3*i], b=v+3*f[3*i+1], c=v+3*f[3*i+2];
    int l=std::max(0,(int)std::floor(std::min({a[0],b[0],c[0]})));
    int r=std::min(w-1,(int)std::ceil(std::max({a[0],b[0],c[0]})));
    int u=std::max(0,(int)std::floor(std::min({a[1],b[1],c[1]})));
    int d=std::min(h-1,(int)std::ceil(std::max({a[1],b[1],c[1]})));
    double x=b[0]-a[0],y=b[1]-a[1],p=c[0]-a[0],q=c[1]-a[1],area=x*q-y*p;
    if(std::abs(area)<1e-8) continue;
    for(int j=u;j<=d;++j) for(int k=l;k<=r;++k) {
      double s=((k-a[0])*q-(j-a[1])*p)/area;
      double t=((j-a[1])*x-(k-a[0])*y)/area;
      if(s<0||t<0||s+t>1) continue;
      int offset=j*w+k;
      double z=(1-s-t)*a[2]+s*b[2]+t*c[2];
      if(z<=depth[offset])continue;
      depth[offset]=z;
      double gain=(1-s-t)*light[3*i]+s*light[3*i+1]+t*light[3*i+2];
      for(int ch=0;ch<3;ch++)
        out[3*offset+ch]=std::clamp(rgb[3*i+ch]*gain,0.,255.);
    }
  }
}
