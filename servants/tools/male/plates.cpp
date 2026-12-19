// Orthographic CPU baker. Orthogonal depth, two panel shadow maps,
// three soft area lobes and supersampling in linear geometry space.
#include <algorithm>
#include <vector>
#include <cmath>
#include <cstdint>
using namespace std;
struct V {
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float k)const{return {x*k,y*k,z*k};}
 float dot(V b)const{return x*b.x+y*b.y+z*b.z;}
 V cross(V b)const{return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x};}
 V unit()const{return *this*(1/sqrtf(max(1.e-24f,dot(*this))));}
};
struct T {int a,b,c;};
struct Basis{
 V X,Y,Z;
 Basis(V ray):Z(ray.unit()){ X=V{-Z.y,Z.x,0}.unit();Y=X.cross(Z);}
 V map(V v,float s,int x,int y)const{return {X.dot(v)*s+x,Y.dot(v)*s+y,Z.dot(v)};}
};
struct Surface{
 int w,h;vector<float> z;
 Surface(int a,int b):w(a),h(b),z(w*h,-100){}
 template<class F> void tri(V a,V b,V c,F pixel){
  int x1=max(0,(int)ceilf(min({a.x,b.x,c.x}))),x2=min(w-1,(int)floorf(max({a.x,b.x,c.x})));
  int y1=max(0,(int)ceilf(min({a.y,b.y,c.y}))),y2=min(h-1,(int)floorf(max({a.y,b.y,c.y})));
  if(x1>x2||y1>y2)return;
  V u=b-a,v=c-a; float det=u.x*v.y-u.y*v.x;
  if(abs(det)<1.e-8f)return;
  float ds=v.y/det,dt=-u.y/det;
  for(int y=y1;y<=y2;y++){
   float s=(x1-a.x)*ds-(y-a.y)*v.x/det,t=(x1-a.x)*dt+(y-a.y)*u.x/det;
   for(int x=x1,i=y*w+x1;x<=x2;x++,i++,s+=ds,t+=dt){
    if(s<-.00001f||t<-.00001f||s+t>1.00001f)continue;
    float d=a.z+s*u.z+t*v.z;
    if(d>z[i]){z[i]=d;pixel(i,1-s-t,s,t);}
   }
  }
 }
};
struct Panel: Surface {
 Basis b;
 Panel(V pos,V* pts,int n,T* fs,int nt):Surface(960,960),b(pos){
  vector<V> p(n);for(int i=0;i<n;i++)p[i]=b.map(pts[i]-V{0,0,1},190,480,480);
  for(int i=0;i<nt;i++){auto t=fs[i];tri(p[t.a],p[t.b],p[t.c],[](int,float,float,float){});}
 }
 float vis(V pos){
  V p=b.map(pos-V{0,0,1},190,480,480);
  int x=roundf(p.x),y=roundf(p.y);if(x<4||y<4||x>=956||y>=956)return 1;
  float a=0;
  for(int j=-3;j<=3;j+=2)for(int i=-3;i<=3;i+=2)a+=z[(j+y)*w+i+x]<p.z+.024f;
  return .17f+.83f*a/16.f;
 }
};
struct UV{float u,v;};
struct RGBA{uint8_t r,g,b,a;};
inline uint8_t pixelByte(float x){return uint8_t(clamp(x,0.f,255.f));}
extern "C" void render(V *pts,int n,T *fs,int nt,UV *uv,int body,RGBA *mat,RGBA *tex,int tw,int th,float *views,float ppm,int size,int origin,int *bounds,RGBA* dst,int armor,float gamma){
 vector<V> norm(n),p(n);
 for(int i=0;i<nt;i++){
  T t=fs[i];V a=pts[t.a],b=pts[t.b],c=pts[t.c];
  V no=(b-a).cross(c-a);
  for(int k:{t.a,t.b,t.c})norm[k]=norm[k]+no;
 }
 for(V& a:norm)a=a.unit();
 Panel key({2.8f,3,4.5f},pts,n,fs,nt),rim({-.8f,-3,3.3f},pts,n,fs,nt);
 V fill=V{-3,1,2}.unit();
 for(int d=0;d<6;d++){
  auto s=views+d*3;Basis cam({s[0],s[1],s[2]});
  V h0=(cam.Z+key.b.Z).unit(),h1=(cam.Z+rim.b.Z).unit(),h2=(cam.Z+fill).unit();
  float x0=1e6,y0=1e6,x1=-1e6,y1=-1e6;
  for(int i=0;i<n;i++){V a=p[i]=cam.map(pts[i],ppm,0,0);x0=min(x0,a.x);y0=min(y0,a.y);x1=max(x1,a.x);y1=max(y1,a.y);}
  int ox=4-2*int(floorf(x0/2)),oy=4-2*int(floorf(y0/2));
  int w=ox+4+2*int(ceilf(x1/2)),h=oy+4+2*int(ceilf(y1/2));
  int* rect=bounds+4*d;rect[0]=w;rect[1]=h;rect[2]=ox;rect[3]=oy;
  if(w>size||h>size||w<=0||h<=0)continue;
  for(V& a:p){a.x+=ox-.5f;a.y+=oy-.5f;}
  Surface z(w,h);
  RGBA* pix=dst+size*size*d;
  fill_n(pix,w*h,RGBA{0,0,0,0});
  for(int i=0;i<nt;i++){
   T t=fs[i];
   V a=p[t.a],b=p[t.b],c=p[t.c];
   z.tri(a,b,c,[&](int j,float l,float m,float r){
    V N=(norm[t.a]*l+norm[t.b]*m+norm[t.c]*r).unit();
    V pos=pts[t.a]*l+pts[t.b]*m+pts[t.c]*r;
    if(N.dot(cam.Z)<0)N=N*(-1.f);
    RGBA col;
    if(i<body){
     UV* u=uv+i*3;
     int tx=clamp(int(tw*(u[0].u*l+u[1].u*m+u[2].u*r)),0,tw-1);
     int ty=clamp(int(th*(1-u[0].v*l-u[1].v*m-u[2].v*r)),0,th-1);
     col=tex[ty*tw+tx];
    }else col=mat[i-body];
    float a0=key.vis(pos),a1=rim.vis(pos);
    float L=.23f+.10f*N.z+1.03f*max(0.f,N.dot(key.b.Z))*a0+.66f*max(0.f,N.dot(rim.b.Z))*a1+.38f*max(0.f,N.dot(fill));
    float spec=(i>=body?col.a:armor?44.f:15.f)*(a0*powf(max(0.f,N.dot(h0)),24)+a1*powf(max(0.f,N.dot(h1)),21)+.45f*powf(max(0.f,N.dot(h2)),23));
    float br=sqrtf(max(.11f,L));
    auto tone=[&](float v){
      if(i<body&&gamma!=1.f)v=255.f*powf(v/255.f,gamma);
      float u=(v+4)*br+spec;
      return pixelByte(u<171?u:171+84*(1-expf((171-u)/97)));
    };
    pix[j]={tone(col.r),tone(col.g),tone(col.b),255};
   });
  }
 }
}
