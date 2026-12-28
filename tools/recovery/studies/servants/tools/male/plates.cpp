// Orthographic CPU baker. Orthogonal depth, two panel shadow maps,
// three soft area lobes and supersampling in linear geometry space.
#include <algorithm>
#include <vector>
#include <cmath>
#include <memory>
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
extern "C" void render(V *pts,int n,T *fs,int nt,UV *uv,int body,RGBA *mat,RGBA *tex,int tw,int th,float *views,float ppm,int size,int origin,int *bounds,RGBA* dst,int armor,float gamma,V *rest,int start){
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
  // R8 directional softbox fixed to the view rig. The occluders
  // rotate with the actor, including the weapon and individual digits.
  bool art=armor==8;
  unique_ptr<Panel> main;
  V bounce=cam.X*.73f-cam.Y*.43f+cam.Z*.32f;
  if(art) main=make_unique<Panel>(cam.Z*.62f-cam.X*.54f-cam.Y*.6f,pts,n,fs,nt);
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
   V tangent{},bi{};
   if(art&&i<body){
    UV *u=uv+i*3;
    float dx=u[1].u-u[0].u,dy=u[0].v-u[1].v,ex=u[2].u-u[0].u,ey=u[0].v-u[2].v;
    V edge=pts[t.b]-pts[t.a],other=pts[t.c]-pts[t.a];
    float sign=dx*ey>dy*ex?1:-1;
    tangent=((edge*ey-other*dy)*sign).unit();bi=((other*dx-edge*ex)*sign).unit();
   }
   z.tri(a,b,c,[&](int j,float l,float m,float r){
    V N=(norm[t.a]*l+norm[t.b]*m+norm[t.c]*r).unit();
    V pos=pts[t.a]*l+pts[t.b]*m+pts[t.c]*r;
    if(N.dot(cam.Z)<0)N=N*(-1.f);
    RGBA col;
    if(art){
     int id=0;
     if(i<body){
      UV* u=uv+i*3;
      float x=clamp(tw*(u[0].u*l+u[1].u*m+u[2].u*r)-.5f,0.f,tw-1.001f);
      float y=clamp(th*(1-u[0].v*l-u[1].v*m-u[2].v*r)-.5f,0.f,th-1.001f);
      int a=int(x),b=int(y),k=b*tw+a;
      id=tex[int(y+.5f)*tw+int(x+.5f)].a;
      float fx=x-a,fy=y-b;
      auto sample=[&](int n,uint8_t RGBA::*channel){
        auto p=tex+k+n;
        return (p[0].*channel*(1-fx)+p[1].*channel*fx)*(1-fy)+(p[tw].*channel*(1-fx)+p[tw+1].*channel*fx)*fy;
      };
      col={pixelByte(sample(0,&RGBA::r)),pixelByte(sample(0,&RGBA::g)),pixelByte(sample(0,&RGBA::b)),0};
      V relief=tangent*(sample(tw*th,&RGBA::r)-128)+bi*(sample(tw*th,&RGBA::g)-128);
      N=(N-relief*.0048f).unit();
     }else {col=mat[i-body];id=col.a>=201?col.a:(col.r>119&&col.r>col.b*1.55f&&col.g>72&&col.a==15)?70:160;}
     float contact=main->vis(pos);
     V key=main->b.Z,half=(cam.Z+key).unit();
     float a=clamp(.07f+.93f*N.dot(key),0.f,1.f)*contact;
     float b=max(0.f,bounce.dot(N)),front=max(0.f,cam.Z.dot(N));
     float hot=max(0.f,N.dot(half));
     float br=.354f+.12f*N.z+.72f*a+.258f*b+.159f*front;
     float shine=0;
     if(id==10){shine=23*powf(hot,9)*contact+9*b;br+=.080f*a-.019f;}
     if(id==40) shine=23*powf(hot,9)*contact+4*b;
     if(id==70){shine=17*powf(hot,18)*contact;br+=.03f+.142f*b;}
     if(id==100){shine=32*powf(hot,14)*contact+23*powf(b,8);br+=.048f;}
     if(id==130)shine=23*powf(hot,11)*contact+7*b;
     if(id==160){br+=.17f;shine=col.a*(powf(hot,18)*contact+.57f*powf(b,9));}
     // Formed plate, blackened edge, oiled hide and enamel. Two long
     // reflection bands turn with the normal, even on a rotating vambrace.
     if(id>=201&&id<=204){
       if(rest && t.a>=start){
         V P=rest[t.a-start]*l+rest[t.b-start]*m+rest[t.c-start]*r;
         float scuff=sinf(134*P.z+33*P.y)*sinf(86*P.x+103*P.y)+.58f*cosf(288*P.y+146*P.z+76*P.x);
         float grain=sinf(P.x*765+P.y*530+42*sinf(P.z*63+P.x*42))*cosf(386*P.z-375*P.x);
         float line=sinf(P.z*601+70*P.x+78*P.y+scuff);
         float patina=.035f*scuff+.106f*grain+(line>.96f&&scuff<-.4f?.19f:0);
         if(id==204)patina+=.087f*sinf(94*P.z+sinf(P.x*41)*4)*sinf(141*P.y+121*P.x);
         br+=patina-.019f;
         hot=clamp(hot+patina*.22f,0.f,1.f);
       }
       float lobe=N.dot(cam.X)*.78f+N.dot(cam.Y)*.39f;
       float strip=expf(-75.f*(lobe+.21f)*(lobe+.21f));
       float gloss=(id==201?.87f:id==202?.58f:.29f);
       br+=.04f+gloss*(.20f*strip-.21f*max(0.f,lobe));
       shine=gloss*((75*powf(hot,22)+46*strip*front)*contact+39*powf(b,6)+27*powf(1-front,3));
     }
     auto tone=[&](uint8_t v){float u=v*max(.19f,br)+shine;return pixelByte(u<194?u:194+61*(1-expf((194-u)/65)));};
     pix[j]={tone(col.r),tone(col.g),tone(col.b),255};
     return;
    }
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
  if(art){
   // Short-range cavity pass, computed from actual depths at two radii.
   for(int i=0;i<w*h;i++){
    if(!pix[i].a)continue;
    float occ=0;
    for(int r:{int(ppm*.012f),int(ppm*.033f)}){
     for(int offset:{r,-r,r*w,-r*w,r*w+r,-r*w+r,r*w-r,-r*w-r}){
      int t=i+offset;if(t<0||t>=w*h)continue;
      float dz=z.z[t]-z.z[i];
      if(dz>0)occ+=clamp((dz*ppm/r-.8f)*.68f,0.f,1.f)*max(0.f,1-dz*5);
     }
    }
    float scale=1-occ*.034f;
    pix[i].r*=scale;pix[i].g*=scale;pix[i].b*=scale;
   }
  }
 }
}

// Review only. Rasterize silhouettes independently of albedo and lighting.
// Compare the nearest prop, hand and costume fragments in all six cameras.
extern "C" void exposure(V *v,int n,T *fs,int body,int gear,int total,V *views,int *out) {
 for(int d=0;d<6;d++){
  Basis cam(views[d]);vector<V> p(n);
  constexpr int N=512;
  for(int i=0;i<n;i++)p[i]=cam.map(v[i]-V{0,0,.9},100,N/2,N/2);
  Surface z(N,N);vector<int> ids(N*N);
  for(int i=total-1;i>=0;--i){
   if(i==gear-1)out[3*d]=count(ids.begin(),ids.end(),2);
   auto t=fs[i];z.tri(p[t.a],p[t.b],p[t.c],[&](int j,float,float,float){ids[j]=i>=gear?2:i>=body?1:0;});
  }
  out[3*d+1]=count(ids.begin(),ids.end(),2);out[3*d+2]=count(ids.begin(),ids.end(),1);
 }
}
// Estimate interior distances at mesh samples using three orthogonal parity
// tests. Report the median distance to the first exit in either direction.
// For open cuffs or nested shells these are diagnostic flags, not exact SDFs.
extern "C" void inside(V *v,int n,T *fs,int total,V *samples,int m,float *out) {
 V axes[3]={{1,.022f,.007f},{.017f,1,.011f},{.015f,.027f,1}};
 constexpr int N=80;
 for(int d=0;d<3;d++) {
  Basis cam(axes[d]);vector<V> p(n),q(m);
  vector<vector<int>> bin(N*N);
  for(int i=0;i<n;i++)p[i]=cam.map(v[i]-V{0,0,.9},13,N/2,N/2);
  for(int i=0;i<m;i++){
   V a=q[i]=cam.map(samples[i]-V{0,0,.9},13,N/2,N/2);
   if(a.x>=0&&a.x<N&&a.y>=0&&a.y<N)bin[(int)a.x+N*(int)a.y].push_back(i);
  }
  vector<int> hits(m);
  vector<float> depth(m,100);
  for(int i=0;i<total;i++){
   auto t=fs[i];V a=p[t.a],b=p[t.b],c=p[t.c];
   int x0=max(0,(int)min({a.x,b.x,c.x})),x1=min(N-1,(int)max({a.x,b.x,c.x}));
   int y0=max(0,(int)min({a.y,b.y,c.y})),y1=min(N-1,(int)max({a.y,b.y,c.y}));
   V r=b-a,s=c-a;float det=r.x*s.y-r.y*s.x;if(abs(det)<1.e-10f)continue;
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++)for(int k:bin[x+y*N]){
    V u=q[k]-a;
    float l=(u.x*s.y-u.y*s.x)/det,h=(-u.x*r.y+u.y*r.x)/det;
    if(l<0||h<0||l+h>1)continue;
    float delta=r.z*l+s.z*h-u.z;
    hits[k]+=delta>0;depth[k]=min(depth[k],abs(delta));
   }
  }
  for(int i=0;i<m;i++)out[i*3+d]=(hits[i]&1)?depth[i]:0;
 }
}

// Registered review plane for visible equipment and human masks.
extern "C" void matte(V *v,int n,T *faces,int gear,int total,V *views,int d,uint8_t *out){
 Basis cam(views[d]);vector<V> p(n);
 for(int i=0;i<n;i++)p[i]=cam.map(v[i],127.5f,256,366);
 Surface depth(512,512);
 for(int i=0;i<total;i++){
  auto t=faces[i];
  depth.tri(p[t.a],p[t.b],p[t.c],[&](int j,float,float,float){out[j]=i<gear?1:2;});
 }
}

// Additional transparent layers. The emitter, grip, cheek and elbow share
// the actor's posed coordinate system. Depth rejects hidden muzzle pixels.
extern "C" void layer(V *v,int n,T *fs,int nt,int prop,V *views,float ppm,int N,RGBA* dst,V *emit,float len){
 for(int d=0;d<6;d++){
  Basis cam(views[d]); vector<V> p(n); Surface z(N,N);
  RGBA* pix=dst+d*N*N;
  for(int i=0;i<n;i++){
   V a=v[i];
   if(!emit){
    float h=a.z;
    a=a-cam.X*(.38f*h)-V{cam.Z.x,cam.Z.y,0}*(.27f*h);
    a.z=0;
   }
   p[i]=cam.map(a,ppm,N/2,N/2);
   p[i].x-=.5f;p[i].y-=.5f;
  }
  for(int i=0;i<nt;i++){
   T t=fs[i];
   z.tri(p[t.a],p[t.b],p[t.c],[&](int j,float a,float b,float c){
    if(!emit){pix[j]={23,15,9,113};return;}
    V f=v[t.a]*a+v[t.b]*b+v[t.c]*c;
    V N=(v[t.b]-v[t.a]).cross(v[t.c]-v[t.a]).unit();
    if(N.dot(cam.Z)<0)N=N*(-1);
    V r=emit[0]-f;
    float power=.71f+.29f*max(0.f,N.dot(r.unit()));
    auto spot=[&](int k,float s){V a=emit[k]-f;return max(0.f,1-a.dot(a)/(s*s));};
    float mask=i>=prop?.57f+.52f*spot(0,.63f):.99f*spot(2,.245f)+.69f*spot(3,.225f)+.32f*spot(4,.238f);
    float value=min(1.f,mask*power);
    pix[j]={255,pixelByte(148+100*value),pixelByte(113+125*value),pixelByte(value*255)};
   });
  }
  if(!emit)continue;
  V a=cam.map(emit[0],ppm,N/2,N/2);
  V u=cam.map(emit[1],1,0,0);
  float mag=max(.15f,hypotf(u.x,u.y)),L=len*ppm*mag;
  float radius=.052f*ppm;
  int bound=int(L+radius*2+3);
  for(int y=max(0,int(a.y)-bound);y<min(N,int(a.y)+bound+1);y++)
   for(int x=max(0,int(a.x)-bound);x<min(N,int(a.x)+bound+1);x++){
    int j=y*N+x;
    float dx=x+.5f-a.x,dy=y+.5f-a.y;
    float t=(dx*u.x+dy*u.y)/(mag*L);
    if(t<-.06f||t>1.03f||a.z+u.z*len*t+.016f<z.z[j])continue;
    float offset=(dy*u.x-dx*u.y)/mag;
    float f=offset/radius+.13f*sinf(7*t)+.15f*t;
    float w=max(.06f,1-t)*(.35f+.66f*expf(-40*(t-.16f)*(t-.16f)))+.07f;
    float b=abs(f)/(w+.04f*sinf(31*t));
    float hot=expf(-1.3f*b*b)*min(1.f,1.43f-t);
    float alpha=clamp(1.65f*expf(-b*b)+.26f*expf(-.22f*b*b),0.f,1.f)*min(1.f,(1.04f-t)*6);
    if(alpha*255>pix[j].a)pix[j]={255,pixelByte(138+145*hot),pixelByte(62+203*hot),pixelByte(alpha*255)};
   }
 }
}

// UV -> rest coordinates, sampled at texel centres before sculpting.
// Triangle identity and weights stay fixed across every take.
extern "C" void unwrap(V *v,T *fs,UV *uv,int body,int N,V *out){
 Surface map(N,N);
 for(int i=0;i<body;i++){
  T t=fs[i];
  auto p=[&](UV a)->V{return {a.u*N-.5f,(1-a.v)*N-.5f,0};};
  UV *u=uv+3*i;
  map.tri(p(u[0]),p(u[1]),p(u[2]),[&](int j,float a,float b,float c){
    out[j]=v[t.a]*a+v[t.b]*b+v[t.c]*c;
  });
 }
}
