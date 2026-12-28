// Closed surface around a swept skeletal hand. Units mm.
// Each segment interpolates the radius of its end sections. Only join
// branches at their anatomical webs, never blend adjacent fingertips.
#include <algorithm>
#include <vector>
#include <cmath>
using namespace std;
struct P {
    double x,y,z;
    P operator+(P a)const{return {x+a.x,y+a.y,z+a.z};}
    P operator-(P a)const{return {x-a.x,y-a.y,z-a.z};}
    P operator*(double d)const{return {x*d,y*d,z*d};}
    double dot(P a)const{return x*a.x+y*a.y+z*a.z;}
};
struct Link { P a,b;double r,s; };
struct Tri { int a,b,c; };
struct Node {float d=1000;int group=0;int cell=-1;};
extern "C" int contour(P *origin,const int *sz,double step,const int *end,const Link *items,int limit,
                     P *verts,int *groups,Tri *faces) {
    int X=sz[0],Y=sz[1],Z=sz[2];
    int stride[3]={1,X,X*Y};
    vector<Node> field(X*Y*Z);
    vector<float> cache(X*Y*Z,1000.f);
    vector<int> active;
    auto begin=[&](double p,double q,double r){return max(0,(int)floor((min(p,q)-r)/step));};
    auto finish=[&](double p,double q,double r,int n){return min(n,(int)ceil((max(p,q)+r)/step)+1);};
    for(int g=0;g<6;g++){
        active.clear();
        for(int j=end[g];j<end[g+1];j++) {
            auto e=items[j];
            P a=e.a-*origin,b=e.b-*origin,u=b-a;
            double l=1./max(1.e-8,u.dot(u));
            double r=max(e.r,e.s)+11+step;
            int x0=begin(a.x,b.x,r),x1=finish(a.x,b.x,r,X);
            int y0=begin(a.y,b.y,r),y1=finish(a.y,b.y,r,Y);
            int z0=begin(a.z,b.z,r),z1=finish(a.z,b.z,r,Z);
            for(int z=z0;z<z1;z++) for(int y=y0;y<y1;y++) for(int x=x0;x<x1;x++){
                int h=x+X*(y+Y*z);
                P v=P{x*step,y*step,z*step}-a;
                double t=clamp(v.dot(u)*l,0.,1.);
                P n=v-u*t;
                float d=sqrt(n.dot(n))-(e.r+t*(e.s-e.r));
                if(cache[h]>999)active.push_back(h);
                cache[h]=min(cache[h],d);
            }
        }
        for(int i:active) {
            float b=cache[i];cache[i]=1000.f;
            auto &f=field[i];
            float a=f.d;
            double range=g==5?6.:(f.group==0?5.2:1.5);
            if(b<a)f.group=g;
            double t=max(0.,1.-abs(a-b)/range);
            f.d=min(a,b)-.25*range*t*t;
        }
    }
    int count=0,nf=0;
    int at[8]={0,1,X,1+X,X*Y,1+X*Y,X+X*Y,1+X+X*Y};
    const P axis[3]={{1,0,0},{0,1,0},{0,0,1}};
    for(int z=0;z<Z-1;z++)for(int y=0;y<Y-1;y++)for(int x=0;x<X-1;x++){
        int h=x+X*(y+Y*z);
        auto p=&field[h];
        int mask=0;
        for(int m=0;m<8;m++)if(p[at[m]].d<0)mask|=1<<m;
        if(mask==0||mask==255)continue;
        if(count==limit)return -1;
        int n=0,which=0;P total={};float best=1001;
        for(int i=0;i<8;i++){
            if(abs(p[at[i]].d)<best){which=p[at[i]].group;best=abs(p[at[i]].d);}
            P pos={(double)(i&1),double((i>>1)&1),double(i>>2)};
            for(int k=0;k<3;k++){
                if(i&(1<<k))continue;
                float a=p[at[i]].d,b=p[at[i|(1<<k)]].d;
                if((a<0)==(b<0))continue;
                total=total+pos+axis[k]*(a/(a-b));
                n++;
            }
        }
        int A=count++;
        p->cell=A;
        verts[A]=*origin+(P{double(x),double(y),double(z)}+total*(1./n))*step;
        groups[A]=which;
        for(int k=0;k<3;k++){
            if((p->d<0)==(p[stride[k]].d<0))continue;
            int u=stride[(k+1)%3],v=stride[(k+2)%3];
            if(p->d>=0)swap(u,v);
            if(h<u+v)return -2;
            int B=p[-u].cell,C=p[-u-v].cell,D=p[-v].cell;
            if(min(B,min(C,D))<0)return -3;
            if(nf+2>=limit*3)return -4;
            faces[nf++]={A,B,C};
            faces[nf++]={A,C,D};
        }
    }
    return nf;
}
