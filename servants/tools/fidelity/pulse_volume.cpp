// Offline ion packet. Units here are rest lengths, with the knot at the
// origin and flight along +X. There are no sprite, palette or mesh inputs.
// Build one state, then ray integrate that same field from any direction.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <vector>
using namespace std;
namespace {
constexpr float pi=3.14159265f;
struct V {
 float x,y,z;
 V operator+(V b)const{return {x+b.x,y+b.y,z+b.z};}
 V operator-(V b)const{return {x-b.x,y-b.y,z-b.z};}
 V operator*(float f)const{return {x*f,y*f,z*f};}
};
float dot(V a,V b){return a.x*b.x+a.y*b.y+a.z*b.z;}
float length(V a){return sqrtf(dot(a,a));}
float sat(float x){return clamp(x,0.f,1.f);}
float smooth(float x){x=sat(x);return x*x*(3-2*x);}
float lerp1(float x,float y,float f){return x+(y-x)*f;}
unsigned scramble(unsigned x){
 x^=x>>16;x*=0x7feb352d;x^=x>>15;x*=0x846ca68b;x^=x>>16;return x;
}
float unit(unsigned i){return float(scramble(i)>>8)*(1.f/16777216);}
float noise(V v){
 const int x=floorf(v.x),y=floorf(v.y),z=floorf(v.z);
 float a=smooth(v.x-x),b=smooth(v.y-y),c=smooth(v.z-z);
 auto row=[&](int j,int k){
   auto id=unsigned(x)*8731u+unsigned(j)*83492791u+unsigned(k)*477119u;
   return lerp1(unit(id),unit(id+8731u),a);
 };
 return lerp1(lerp1(row(y,z),row(y+1,z),b),lerp1(row(y,z+1),row(y+1,z+1),b),c)-.5f;
}
struct Medium{
 float d,r,g,b;
 Medium operator+(Medium v)const{return {d+v.d,r+v.r,g+v.g,b+v.b};}
 Medium operator*(float t)const{return {d*t,r*t,g*t,b*t};}
};
// During construction the four channels store separate species. After
// lighting they store extinction and premultiplied in-scattered radiance.
vector<Medium> field;
int n,X,Y,Z;
int at(int x,int y,int z){return (z*Y+y)*X+x;}
V grid(V p){return (p+V{31,9,9})*n;}
Medium sample(V p){
 auto q=grid(p);
 if(q.x<0||q.y<0||q.z<0||q.x>=X-1||q.y>=Y-1||q.z>=Z-1)return {};
 int x=int(q.x),y=int(q.y),z=int(q.z),i=at(x,y,z);
 float a=q.x-x,b=q.y-y,c=q.z-z;
 auto line=[&](int o){return field[o]*(1-a)+field[o+1]*a;};
 return (line(i)*(1-b)+line(i+X)*b)*(1-c)+(line(i+X*Y)*(1-b)+line(i+X*Y+X)*b)*c;
}
// Compact ellipsoidal kernels on a common Cartesian lattice. Overlapping
// kernels accumulate opacity, including the back side of the plume.
void cloud(V p,V r,Medium strength){
 auto center=grid(p);
 int lo[3],hi[3],k=0;
 for(auto [a,b,m]:array<array<float,3>,3>{{{center.x,r.x*n,float(X)},{center.y,r.y*n,float(Y)},{center.z,r.z*n,float(Z)}}}){
  lo[k]=max(0,int(a-2.3f*b));hi[k]=min(int(m),1+int(a+2.3f*b));k++;
 }
 float u=1/(n*r.x),v=1/(n*r.y),w=1/(n*r.z);
 for(int z=lo[2];z<hi[2];z++)for(int y=lo[1];y<hi[1];y++){
  float b=(y-center.y)*v,c=(z-center.z)*w;
  for(int x=lo[0],i=at(x,y,z);x<hi[0];x++,i++){
   float a=(x-center.x)*u,f=1-.2f*(a*a+b*b+c*c);
   if(f>0)field[i]=field[i]+strength*(f*f*f*f*f);
  }
 }
}
V orbit(float x,float r,float angle){return {x,r*cosf(angle),r*sinf(angle)};}
void form(int phase,int mode){
 // A newly released core and the two contact phases use the same volume
 // with a shorter physical wake. A free packet keeps its longitudinal span.
 float t=float(phase),time=t*.83f;
 float span=array<float,6>{19.1f,25,28,22.1f,22.f,22.2f}[phase];
 float rad=array<float,6>{.91f,1.02f,.96f,1.1f,.93f,1}[phase];
 float squash=1;
 if(mode==1)span=3.4f;
 if(mode==2){span*=phase==4?.72f:.32f;squash=phase==4?.71f:.45f;}
 auto add=[&](V p,V r,Medium m){
  p.x=p.x<0?p.x:p.x*squash;
  r.x*=squash;
  cloud(p,r,m);
 };
 // A slightly asymmetric nucleus, dense inner crescent and rotating return current.
 add({-.48f,.12f,.17f},{3.32f,2.2f*rad,2.38f*rad},{.42f,.038f,.006f,0});
 add({.02f,0,.08f},{2.07f,1.55f,1.45f},{0,.08f,.18f,1.15f});
 add(orbit(.75f,.58f,time),{1.19f,.86f,.76f},{0,0,.25f,1.32f});
 for(int i=0;i<7;i++){
  float a=2*pi*i/7.f+.41f*time;
  V p=orbit(-.5f+1.75f*sinf(2*a+time),1.35f+.48f*cosf(3*a),a);
  add(p,{1.35f,.9f,.84f},{.055f,.10f,.14f,.13f});
 }
 for(int j=0;j<10;j++){
  float off=unit(64+j)*2*pi,travel=unit(211+j),radius=1.06f+unit(j+1)*1.54f;
  float wide=.105f+.075f*unit(140+j),spd=2.1f+2.7f*unit(412+j);
  V prev{};
  for(int k=0;k<=145;k++){
   float f=k/145.f;
   float a=off+spd*f+time*(.43f+travel*.32f)+.16f*sinf(16*f+off)+.071f*sinf(45*f+1.5f*off+time);
   float s=sinf(pi*f);
   V p=orbit(3.25f-9.2f*f+.54f*sinf(13*f+off+time),radius*sqrtf(sat(s))*(1+.12f*sinf(22*f+off)),a);
   float m=k?length(p-prev)/wide:0;
   prev=p;
   add(p,{wide,wide,wide},{0,.025f*m,1.02f*m,2.01f*m*(1-f)});
  }
 }
 // Divergent high-density current inside the outer edge of the knot.
 for(int j=0;j<5;j++){
  V prev{};
  for(int k=0;k<=175;k++){
   float f=k/175.f;
   float a=j*2.4f+time*.43f+f*(j%2?1.15f:-1.15f);
   float r=(.4f+1.96f*sinf(pi*sqrtf(f))+.26f*sinf(21*f+j))*rad;
   V p=orbit(1.93f-(7.35f+unit(j+53)*4.72f)*f,r,a);
   p.z+=.53f*noise(p*1.65f);
   p.y+=.51f*noise(p*2.4f);
   float w=.084f+.068f*(1-f);
   float a1=k?length(p-prev)*(1-f)/w:0;prev=p;
   add(p,{w*1.27f,w,w},{0,.085f*a1,.95f*a1,2.55f*a1*(1-f)});
  }
 }
 // Separate streams advect through the wake. Opposite winding and changing
 // phase keep the core from turning into a flat fan on end views.
 for(int j=0;j<13;j++){
  float a0=j*2.4f+.38f*time,speed=2.9f+unit(j+93)*5.2f;
  float extent=span*(j==0?1.f:.38f+.62f*unit(102+j));
  float width=.31f+.39f*unit(175+j);
  V prev{};
  for(int k=0;k<=240;k++){
   float f=k/240.f,along=extent*f;
   float a=a0+speed*f*(j%2?-1:1)+.53f*sinf(8*f+a0+.63f*time);
   float r=(.54f+unit(278+j)*2.14f)*(.9f+.32f*sinf(7*f+time+a0))*(1-.46f*f);
   V p=orbit(-1.2f-along,r,a);
   p.z+=.39f*sinf(6*f+time)*f;
   float w=width*(1.18f-.68f*f);
   float d=(k?length(p-prev)/w:0);prev=p;
   float gate=smooth(.76f+.75f*sinf(f*20+2*a0-time*2)+.42f*sinf(f*38+a0-time*1.3f));
   float amount=d*gate*(1-.75f*f);
   if(amount>.001f){
    add(p,{w*1.6f,w,w},{amount*1.13f,amount*.25f,0,0});
    float spark=amount*(1-smooth(along/(6+4*unit(100+j))));
    if(spark>.001f)add(p,{w,w*.53f,w*.53f},{0,spark*.18f,spark*.28f,0});
   }
  }
 }
 for(int i=0;i<64;i++){
  float u=fmodf(unit(300+i)+t*(.076f+.027f*unit(531+i)),1.f);
  float a=unit(470+i)*2*pi+t*.12f;
  float r=(1.78f+unit(680+i)*4.45f)*(.85f+.22f*sinf(5*u+a));
  auto p=orbit(2.55f-u*(span+2.3f),r,a);
  float w=.215f+.355f*unit(i+78),d=sqrtf(sat(sinf(u*pi)));
  add(p,{w*(.82f+unit(156+i)),w,w},{3.7f*d,.71f*d,.024f*d,.001f*d});
 }
}
void illuminate(float phase){
 // Light arrives from above the flight axis. Attenuate with the same
 // medium used for camera rays. Thin gas and opaque knots self-shadow.
 vector<float> tau(field.size());
 #pragma omp parallel for schedule(static)
 for(int z=0;z<Z;z++)for(int y=0;y<Y;y++)for(int x=0;x<X;x++){
  int i=at(x,y,z);auto& s=field[i];if(s.d+s.r+s.g+s.b<.00001f)continue;
  V p{float(x)/n-31,float(y)/n-9,float(z)/n-9};
  p.x+=phase*.79f;
  float grain=noise(p*1.12f)+.52f*noise(p*2.47f)+.26f*noise(p*5.3f);
  float density=clamp(.94f+1.95f*grain,.08f,1.7f);
  s=s*density;
  tau[i]=s.d+s.r+s.g+s.b;
 }
 #pragma omp parallel for schedule(static)
 for(int z=0;z<Z;z++)for(int y=0;y<Y;y++)for(int x=0;x<X;x++){
  int i=at(x,y,z);
  if(tau[i]<1e-5f){field[i]={};continue;}
  auto [dark,plum,petal,light]=field[i];
  float shade=0;
  for(int k=2;k<=5*n;k+=2){
   int a=x+int(.53f*k),b=y-int(.36f*k),c=z+k;
   if(a>=X||b<0||c>=Z)break;
   shade+=tau[at(a,b,c)];
  }
  float key=expf(-2.2f*shade/n);
  V pos{float(x)/n-31,float(y)/n-9,float(z)/n-9};
  float inner=expf(-dot(pos,pos)*.068f);
  // Linear-light source function, calibrated in the plum to lilac range.
  V body=V{.075f,.0064f,.066f}*(dark*(.57f+.59f*key));
  body=body+V{.16f,.019f,.138f}*(plum*(.83f+.34f*key));
  body=body+V{.62f,.103f,.396f}*(petal*(.88f+.39f*key));
  body=body+V{1.55f,.707f,1.39f}*light;
  body=body+V{.62f,.076f,.48f}*((plum+dark)*inner*.62f);
  field[i]={tau[i],body.x,body.y,body.z};
 }
}
uint8_t display(float a){
 return uint8_t(255*sat(a<=.0031308f?12.92f*a:1.055f*powf(a,1/2.4f)-.055f)+.5f);
}
}
extern "C" void build(int phase,int mode,int samples){
 n=samples;X=38*n;Y=18*n;Z=18*n;
 field.assign(X*Y*Z,Medium{});
 form(phase,mode);illuminate(phase);
}
// Output channels are RGBA, transmission complement and normalized first
// depth moment. Optional cut plane reveals the interior at local y = 0.
extern "C" void project(float yaw,float tilt,float center,int w,int h,float scale,int cut,uint8_t *out){
 float u=yaw*pi/180,a=tilt*pi/180;
 V right{sinf(u),-cosf(u),0},down{sinf(a)*cosf(u),sinf(a)*sinf(u),-cosf(a)};
 V eye{cosf(u)*cosf(a),sinf(u)*cosf(a),sinf(a)};
 float step=.9f/n;
 #pragma omp parallel for schedule(dynamic,4)
 for(int j=0;j<h;j++)for(int i=0;i<w;i++){
  V ray=right*((i+.5f-w*.5f)/scale)+down*((j+.5f-h*.5f)/scale)+V{center,0,0};
  float near=50,far=-50;
  auto bound=[&](float o,float d,float low,float high){
   if(fabsf(d)<.00001f){if(o<low||o>high)near=-60;return;}
   float p=(low-o)/d,q=(high-o)/d;
   near=min(near,max(p,q));far=max(far,min(p,q));
  };
  bound(ray.x,eye.x,-31,7);bound(ray.y,eye.y,-9,cut?0:9);bound(ray.z,eye.z,-9,9);
  V color{};float remain=1,depth=0,total=0;
  for(float t=near-step*.5f;t>far;t-=step){
   auto s=sample(ray+eye*t);if(s.d<.00001f)continue;
   float absorb=1-expf(-step*s.d);
   color=color+V{s.r,s.g,s.b}*(remain*absorb/s.d);
   depth+=remain*absorb*t;remain*=1-absorb;total+=s.d*step;
  }
  auto dest=out+6*(j*w+i);
  float alpha=1-remain;
  if(alpha>.001f)color=color*(1/alpha);
  dest[0]=display(color.x);dest[1]=display(color.y);dest[2]=display(color.z);
  dest[3]=uint8_t(255*sat(alpha)+.5f);
  dest[4]=display(1-expf(-total*.46f));
  dest[5]=uint8_t(255*sat(.5f+depth/(max(alpha,.001f)*31.f))+.5f);
 }
}
