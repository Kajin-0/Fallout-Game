// Audit only. Reuse the engine baker's projection, depth test and pixel rule.
// Emit triangle classes. Albedo, lighting and any runtime sprite are unused.
#include "../male/plates.cpp"

extern "C" int visibility(const V* points,int n,const T* triangles,int count,
                          const uint8_t* labels,const V* cameras,int size,int ppm,
                          uint8_t* front,uint8_t* isolated) {
    if (n<1 || count<1 || size<1 || size>2048 || ppm<=0) return -1;
    for(int j=0;j<count;++j) {
        T f=triangles[j];
        if(min({f.a,f.b,f.c})<0 || max({f.a,f.b,f.c})>=n || labels[j]<1 || labels[j]>8) return -2;
    }
    vector<V> screen(n);
    for(int d=0;d<6;++d){
        const Basis cam(cameras[d]);
        for(int i=0;i<n;++i) {
            screen[i]=cam.map(points[i],ppm,size/2,size/2+ppm);
            auto p=screen[i];
            if(!isfinite(p.x+p.y+p.z) || min(p.x,p.y)<1 || max(p.x,p.y)>=size-1)return -3;
        }
        Surface depth(size,size);
        for(int j=0;j<count;++j) {
            auto f=triangles[j];
            auto label=labels[j];
            auto a=screen[f.a],b=screen[f.b],c=screen[f.c];
            depth.tri(a,b,c,[&](int k,float,float,float){front[k]=label;});
        }
        // Repeat with the other parts removed. The result stores the union
        // of triangles in each group, accounting for self-occlusion.
        for(int group=2;group<=8;++group) {
            fill(depth.z.begin(),depth.z.end(),-100.f);
            auto bit=uint8_t(1u<<(group-1));
            for(int j=0;j<count;++j)if(labels[j]==group){
                auto f=triangles[j];
                depth.tri(screen[f.a],screen[f.b],screen[f.c],
                          [&](int k,float,float,float){isolated[k]|=bit;});
            }
        }
        front+=size*size;
        isolated+=size*size;
    }
    return 0;
}
