// Face provenance for the unlit and distortion comparisons.
#include "plates.cpp"
extern "C" void labels(V *v,int n,T *faces,int nt,V *views,int d,int *out,int width){
 Basis cam(views[d]);vector<V> p(n);
 for(int i=0;i<n;i++)p[i]=cam.map(v[i],360,width/2,644);
 Surface depth(width,720);
 for(int i=0;i<nt;i++){
  auto t=faces[i];
  depth.tri(p[t.a],p[t.b],p[t.c],[&](int j,float,float,float){out[j]=i;});
 }
}
