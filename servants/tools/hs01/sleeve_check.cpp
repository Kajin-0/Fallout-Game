// Compile this file alone. Reuse the exact HS01 contact tree and cuts.
#include "contact.cpp"

// Proper intersection curve length per triangle pair, in world units.
extern "C" void cut_lengths(Tree *tree, int n, const int *pairs, double *lengths) {
  for (int i = 0; i < n; ++i) {
    auto a = tree->fs[pairs[2*i]], b = tree->fs[pairs[2*i+1]];
    V left, right, u, v;
    lengths[i] = 0;
    if (!tree->section(a,b,left,u) || !tree->section(b,a,right,v)) continue;
    auto dir = cross(left,right);
    int k = 0;
    for(int j=1; j<3; ++j) if (std::abs(dir[j]) > std::abs(dir[k])) k=j;
    if (dir[k] == 0) continue;
    auto x = tree->interval(a,u,k), y = tree->interval(b,v,k);
    double extent = std::min(x[1],y[1]) - std::max(x[0],y[0]);
    if(extent>0) lengths[i] = extent*std::sqrt(dot(dir,dir))/std::abs(dir[k]);
  }
}

// Centroid quadrature of a surface patch. The caller can subdivide intersected
// faces for closer sampling. Return winding at the positive side and a local
// overlap thickness proxy, the shortest sampled distance to a second surface
// until the extra winding disappears. Do not conflate a deep oblique ray
// through an entire limb with depth of a local overlap.
namespace {
struct Crossing { double t; int sign; };
int cast(const Tree &tree, int limit, int source, V o, V ray, double &exit,
         int expected, int skip) {
  V inv;
  for(int j=0; j<3; ++j) inv[j]=1./(ray[j]+(j+1)*2.e-11);
  int stack[96], top=0;
  stack[top++]=0;
  int winding=0;
  std::vector<Crossing> list;
  while(top) {
    const auto &node=tree.nodes[stack[--top]];
    double lo=1e-8, hi=1e8;
    for(int j=0; j<3; ++j) {
      double p=(node.box.lo[j]-o[j])*inv[j], q=(node.box.hi[j]-o[j])*inv[j];
      lo=std::max(lo,std::min(p,q));
      hi=std::min(hi,std::max(p,q));
    }
    if(hi<lo) continue;
    if(node.left>=0) {
      if(top+2>96) return 0;
      stack[top++]=node.left;
      stack[top++]=node.right;
      continue;
    }
    for(int k=node.i; k<node.j; ++k) {
      int j=tree.order[k];
      if(j==source || j>=limit) continue;
      F f=tree.fs[j];
      V x=tree.xyz[f[0]], e=tree.xyz[f[1]]-x, g=tree.xyz[f[2]]-x, h=cross(ray,g);
      double det=dot(e,h);
      if(std::abs(det)<1e-17) continue;
      V diff=o-x;
      double r=dot(diff,h)/det;
      if(r<0 || r>1) continue;
      V q=cross(diff,e);
      double s=dot(q,ray)/det;
      if(s<0 || s+r>1) continue;
      double distance=dot(q,g)/det;
      if(distance<=1.e-8) continue;
      int sign=det<0?1:-1;
      winding+=sign;
      if(!skip) list.push_back({distance,sign});
    }
  }
  if(!skip && winding==expected) {
    std::sort(list.begin(),list.end(),[](Crossing a,Crossing b){return a.t<b.t;});
    int layer=winding;
    for(auto h:list) {
      layer-=h.sign;
      if(layer==0) {exit=std::min(exit,h.t);break;}
    }
  }
  return winding;
}
}
extern "C" void overlap(Tree* tree,int limit,int n,const int *tris,const V *samples,
                        double *depth) {
  for(int m=0;m<n;++m) {
    int src=tris[m]; F tri=tree->fs[src];
    auto v=tree->xyz;
    V x=v[tri[0]], e=v[tri[1]]-x, g=v[tri[2]]-x;
    V z=cross(e,g);
    double l=std::sqrt(dot(z,z));
    depth[m]=0;
    if(l<1e-15) continue;
    for(auto &u:z)u/=l;
    double d=1e8;
    int count=cast(*tree,limit,src,samples[m],z,d,0,1);
    if(!count) continue;
    V a=e;
    double le=std::sqrt(dot(a,a));
    for(auto &u:a)u/=le;
    V b=cross(z,a);
    for(int i=-1;i<12;++i) {
      V ray=z;
      if(i>=0) {
        double theta=i*1.0471975511965976;
        double d0=i<6?.51:1.27;
        for(int k=0;k<3;++k)
          ray[k]=std::cos(d0)*z[k]+std::sin(d0)*(std::cos(theta)*a[k]+std::sin(theta)*b[k]);
      }
      cast(*tree,limit,src,samples[m],ray,d,count,0);
    }
    if(d<1e8)depth[m]=d*(count<0?-1:1);
  }
}
