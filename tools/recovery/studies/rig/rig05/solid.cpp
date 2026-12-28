// Interior overlap of triangulated closed stock and a set of sample points.
// Independent odd-even rays for every object. Rays are jittered deterministically
// by less than a ten-thousandth of a stage pixel to avoid vertex ties.
#include <cmath>
#include <algorithm>
#include <array>
#include <vector>
using namespace std;
struct Bin {
    vector<int> idx;
};
struct Triangle {
    float x,y,z,uy,uz,vy,vz,ax,bx;
    int target;
};
extern "C" void pierce(int n,int nf,int ng,int k,const float *v,const int *f,const int *ends,const float *test,int *which,float *dist){
    constexpr int W=212,H=260;
    constexpr float K=111;
    auto ux=[](float y){return min(W-1,max(0,int(106+y*K)));};
    auto uy=[](float z){return min(H-1,max(0,int(10+z*K)));};
    vector<Bin> bins(W*H);
    vector<Triangle> tri;
    tri.reserve(nf);
    for(int j=0,g=0;j<nf;++j){
        while(f[3*j]>=ends[g])++g;
        auto a=v+f[3*j]*3,b=v+f[3*j+1]*3,c=v+f[3*j+2]*3;
        int l=ux(min({a[1],b[1],c[1]})),r=ux(max({a[1],b[1],c[1]}));
        int t=uy(min({a[2],b[2],c[2]})),h=uy(max({a[2],b[2],c[2]}));
        float py=b[1]-a[1],pz=b[2]-a[2],qy=c[1]-a[1],qz=c[2]-a[2];
        float det=py*qz-pz*qy;if(fabs(det)<1.e-13f)continue;
        float iv=1.f/det;
        int index=tri.size();
        tri.push_back({a[0],a[1],a[2],qz*iv,-qy*iv,-pz*iv,py*iv,b[0]-a[0],c[0]-a[0],g});
        for(int z=t;z<=h;z++)for(int y=l;y<=r;y++)bins[z*W+y].idx.push_back(index);
    }
    for(int j=0;j<k;j++){
        auto p=test+3*j;
        float x=p[0],y=p[1]+.00000021f,z=p[2]+.0000004f;
        int current=-1,parity=0;float nearest=100;
        auto finish=[&](){
            if(parity && nearest>dist[j] && nearest<1.f){
                which[j]=current;dist[j]=nearest;
            }
        };
        for(int t:bins[uy(z)*W+ux(y)].idx){
            const Triangle &a=tri[t];
            float u=(y-a.y)*a.uy+(z-a.z)*a.uz;
            float v=(y-a.y)*a.vy+(z-a.z)*a.vz;
            if(u<0||v<0||u+v>=1)continue;
            if(a.target!=current){
                finish();current=a.target;parity=0;nearest=100;
            }
            float delta=a.x+a.ax*u+a.bx*v-x;
            nearest=min(nearest,abs(delta));parity^=(delta>0);
        }
        finish();
    }
}
