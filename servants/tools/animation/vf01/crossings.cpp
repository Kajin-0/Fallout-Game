// Offline, detect only. Refit a bind-ordered hierarchy for each posed surface.
// The caller supplies valid contiguous arrays, region ids and sample stride.
#include <algorithm>
#include <cmath>
#include <vector>

namespace {
struct Vec { double x,y,z; };
struct Face { int a,b,c; };
Vec operator-(Vec a,Vec b){return {a.x-b.x,a.y-b.y,a.z-b.z};}
Vec cross(Vec a,Vec b){return {a.y*b.z-a.z*b.y,a.z*b.x-a.x*b.z,a.x*b.y-a.y*b.x};}
double dot(Vec a,Vec b){return a.x*b.x+a.y*b.y+a.z*b.z;}
struct Box {
    Vec lo,hi;
    void add(Vec p){
        lo={std::min(p.x,lo.x),std::min(p.y,lo.y),std::min(p.z,lo.z)};
        hi={std::max(p.x,hi.x),std::max(p.y,hi.y),std::max(p.z,hi.z)};
    }
    bool overlaps(const Box& b) const {
        return !(lo.x>b.hi.x || lo.y>b.hi.y || lo.z>b.hi.z ||
                 hi.x<b.lo.x || hi.y<b.lo.y || hi.z<b.lo.z);
    }
};
bool proper(Vec p,Vec q,Vec a,Vec b,Vec c){
    Vec d=q-p,e=b-a,f=c-a,h=cross(d,f),w=p-a;
    double det=dot(e,h);
    if(std::abs(det)<1e-17)return false;
    double u=dot(w,h)/det;
    if(u<=0 || u>=1)return false;
    Vec k=cross(w,e);
    double v=dot(d,k)/det, t=dot(f,k)/det;
    return v>0 && u+v<1 && t>0 && t<1;
}
}
extern "C" int crossings(const Vec* v,const Vec* bind,const Face* sorted,
                         int count,const int* label,int regions,int stride,
                         double separation,int* pairs){
    if(count<1 || regions<1 || stride<1 || separation<0)return -1;
    constexpr int batch=12;
    int leaves=1;
    while(leaves*batch<count)leaves*=2;
    std::vector<Box> boxes(2*leaves);
    const double inf=INFINITY;
    for(int i=0;i<leaves;i++){
        Box b={{inf,inf,inf},{-inf,-inf,-inf}};
        for(int j=i*batch;j<std::min(count,(i+1)*batch);j++){
            Face f=sorted[j];
            b.add(v[f.a]); b.add(v[f.b]); b.add(v[f.c]);
        }
        boxes[i+leaves]=b;
    }
    for(int i=leaves-1;i>0;i--){
        Box b=boxes[i*2],right=boxes[i*2+1];
        if(right.lo.x<=right.hi.x){b.add(right.lo); b.add(right.hi);}
        boxes[i]=b;
    }
    int hits=0;
    for(int i=0;i<count;i+=stride){
        Face f=sorted[i];
        int p=f.a,q=f.b;
        Box edge={v[p],v[p]};
        edge.add(v[q]);
        int stack[64]={1},n=1;
        while(n){
            int node=stack[--n];
            if(!edge.overlaps(boxes[node]))continue;
            if(node<leaves){stack[n++]=2*node;stack[n++]=2*node+1;continue;}
            int start=(node-leaves)*batch;
            for(int j=start;j<std::min(count,start+batch);j++){
                Face t=sorted[j];
                if(t.a==p || t.b==p || t.c==p || t.a==q || t.b==q || t.c==q)continue;
                Vec delta=bind[t.a]-bind[p];
                if(dot(delta,delta)<separation*separation)continue;
                if(proper(v[p],v[q],v[t.a],v[t.b],v[t.c])){
                    int a=label[p],b=label[t.a];
                    if(a<0 || b<0 || a>=regions || b>=regions)return -1;
                    pairs[std::min(a,b)*regions+std::max(a,b)]++;
                    hits++;
                }
            }
        }
    }
    return hits;
}
