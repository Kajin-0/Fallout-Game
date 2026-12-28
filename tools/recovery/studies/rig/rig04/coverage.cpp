// Fast, single-threaded, incremental center-sampled silhouette union.
// Each rigid or deforming group recalls only its most recent transformation.
// Independent of image color, Blender alpha and the reference captions.
#include <cmath>
#include <algorithm>
#include <vector>
#include <cstring>
#include <cstdint>
#include <array>
using namespace std;
constexpr int W=320,H=272,N=W*H/64,V=6;
struct Masks {uint64_t bits[V][N];};
struct Group {
 int first,last,ft,lt;
 vector<int> bones;vector<float> saved;
 Masks m;
};
struct P {float x,y;};
struct Engine {
 vector<Group> pieces;
 const float* v;const int* tri;
 Masks ref[2];
 vector<P> pts;
 void refresh(Group& g,const float* M){
    bool different=false;
    const int length=V*8;
    for(int i=0;i<g.bones.size();i++){
        auto q=&M[length*g.bones[i]];auto p=&g.saved[length*i];
        if(memcmp(q,p,length*sizeof(float))){
            memcpy(p,q,length*sizeof(float));different=true;
        }
    }
    if(!different)return;
    memset(&g.m,0,sizeof(Masks));
    for(int h=0;h<V;h++){
        auto mask=g.m.bits[h];
        for(int j=g.first;j<g.last;j++){
            auto row=v+j*6;
            const auto a=M+int(row[3])*length+8*h;
            const auto b=M+int(row[4])*length+8*h;
            auto dot=[&](const float* m){return m[0]*row[0]+m[1]*row[1]+m[2]*row[2]+m[3];};
            auto c=[&](int i){float u=dot(a+i),r=dot(b+i);return r+(u-r)*row[5];};
            pts[j]=P{c(0)-.5f,c(4)-.5f};
        }
        for(int j=g.ft;j<g.lt;j++){
            const auto a=pts[tri[3*j]],b=pts[tri[3*j+1]],c=pts[tri[3*j+2]];
            int x0=ceilf(min({a.x,b.x,c.x})),x1=floorf(max({a.x,b.x,c.x}));
            if(x1<x0)continue;
            int y0=ceilf(min({a.y,b.y,c.y})),y1=floorf(max({a.y,b.y,c.y}));
            if(y1<y0)continue;
            float u=b.x-a.x,vb=b.y-a.y,p=c.x-a.x,q=c.y-a.y,det=u*q-vb*p;
            if(fabsf(det)<1.e-9f)continue;
            float scale=1.f/det;
            for(int y=max(0,y0);y<=min(H-1,y1);y++){
                for(int x=max(0,x0);x<=min(W-1,x1);x++){
                   int i=y*W+x;uint64_t bit=uint64_t(1)<<(i%64);
                   if(mask[i/64]&bit)continue;
                   float r=((x-a.x)*q-(y-a.y)*p)*scale,s=(u*(y-a.y)-vb*(x-a.x))*scale;
                   if(r>=0&&s>=0&&r+s<=1)mask[i/64]|=bit;
                }
            }
        }
    }
 }
};
extern "C" Engine *setup(int n,int ng,int *groups,float *v,int *tri){
 auto e=new Engine;
 e->v=v;e->tri=tri;e->pts.resize(n);
 for(int j=0;j<ng;j++){
    auto q=groups+6*j;Group g{};
    g.first=q[0];g.last=q[1];g.ft=q[2];g.lt=q[3];g.bones={q[4]};
    if(q[4]!=q[5])g.bones.push_back(q[5]);
    g.saved.assign(g.bones.size()*V*8,0);e->pieces.push_back(std::move(g));
 }
 return e;
}
extern "C" void compare(Engine *e,const float *m,const Masks* refs,double *scores) {
    Masks a{};
    for(auto& g:e->pieces){
        e->refresh(g,m);
        for(int h=0;h<V;h++) for(int i=0;i<N;i++) a.bits[h][i]|=g.m.bits[h][i];
    }
    for(int j=0;j<2;j++)for(int h=0;h<V;h++){
        const auto r=refs[j].bits[h];int sum=0,both=0;
        for(int i=0;i<N;i++){
            uint64_t q=a.bits[h][i];sum+=__builtin_popcountll(r[i]|q);both+=__builtin_popcountll(r[i]&q);
        }
        scores[6*j+h]=double(both)/sum;
    }
}
