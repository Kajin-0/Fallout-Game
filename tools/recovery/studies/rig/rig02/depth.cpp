// Independent visibility pass over Blender's evaluated mesh, in double
// resolution samples. Store the front surface, then each boot on its own.
// No joint markers or measured displacements are read into this buffer.
#include <algorithm>
#include <cmath>
struct Vertex {float x,y,depth,restY,restZ;};
static float edge(const Vertex&a,const Vertex&b,float x,float y){
    return (b.x-a.x)*(y-a.y)-(b.y-a.y)*(x-a.x);
}
extern "C" void fill(int n,int side,const Vertex* v,const int* f,float* z,unsigned char* index){
    constexpr int w=640,h=640,N=w*h;
    for(int i=0;i<n;i++){
        const Vertex &a=v[f[3*i]],&b=v[f[3*i+1]],&c=v[f[3*i+2]];
        const float area=edge(a,b,c.x,c.y);if(std::abs(area)<1e-8f)continue;
        const int x0=std::max(0,int(ceilf(std::min({a.x,b.x,c.x})-.5f)));
        const int x1=std::min(w-1,int(floorf(std::max({a.x,b.x,c.x})-.5f)));
        const int y0=std::max(0,int(ceilf(std::min({a.y,b.y,c.y})-.5f)));
        const int y1=std::min(h-1,int(floorf(std::max({a.y,b.y,c.y})-.5f)));
        for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
            float u=edge(b,c,x+.5f,y+.5f)/area;
            float v=edge(c,a,x+.5f,y+.5f)/area;
            float w0=1-u-v;
            if(std::min({u,v,w0})<-.00001f)continue;
            const float d=u*a.depth+v*b.depth+w0*c.depth;
            // Heel, midsole and toe. The two side buffers make a shoe
            // hidden behind a leg distinguishable from normal perspective.
            unsigned char tag=0;
            if(side && u*a.restZ+v*b.restZ+w0*c.restZ<.065f){
                const float t=u*a.restY+v*b.restY+w0*c.restY;
                tag=side*4+(t<-.025f?1:t<.125f?2:3);
            }
            const int p=y*w+x;
            if(d>z[p]){z[p]=d;index[p]=tag;}
            if(side){
                const int j=p+N*side;
                if(d>z[j]){z[j]=d;index[j]=tag;}
            }
        }
    }
}
