// Rasterise the rear flash and fading smoke of strip 110 against the same
// 3D pose as the plate. The authoring pass supplies centres in world metres.
#include "../male/plates.cpp"

struct Puff { V center; float radius,alpha,r,g,b; };

extern "C" void plume(const V* v,int n,const T* faces,int count,const V* views,
                      float ppm,int size,RGBA* result,const Puff* cloud,int m) {
 for(int row=0;row<6;row++){
  Basis camera(views[row]);
  Surface depth(size,size);
  vector<V> points(n);
  for(int i=0;i<n;i++){
   points[i]=camera.map(v[i],ppm,size/2,size/2)-V{.5f,.5f,0.f};
  }
  for(int i=0;i<count;i++){
   const auto t=faces[i];
   depth.tri(points[t.a],points[t.b],points[t.c],[](int,float,float,float){});
  }
  // Ordered back to front. Integrate each visible length against the
  // current nearest surface, including the full shoulder and face guard.
  struct Layer { V screen; int index; };
  vector<Layer> layers;
  for(int i=0;i<m;i++){
   V p=camera.map(cloud[i].center,ppm,size/2,size/2)-V{.5f,.5f,0.f};
   layers.push_back({p,i});
  }
  stable_sort(layers.begin(),layers.end(),[](Layer a, Layer b){return a.screen.z<b.screen.z;});
  RGBA* out=result+row*size*size;
  for(const auto& layer:layers){
   const Puff a=cloud[layer.index];
   const V p=layer.screen;
   const float r=a.radius*ppm;
   const int x0=max(0,int(p.x-r)),x1=min(size-1,int(p.x+r));
   const int y0=max(0,int(p.y-r)),y1=min(size-1,int(p.y+r));
   for(int y=y0;y<=y1;y++)for(int x=x0;x<=x1;x++){
    const float dx=x-p.x,dy=y-p.y;
    const float cap=1-(dx*dx+dy*dy)/(r*r);
    if(cap<=0)continue;
    const int j=y*size+x;
    const float chord=sqrtf(cap)*a.radius;
    const float length=clamp(p.z+chord-depth.z[j],0.f,2*chord);
    const float weight=clamp(a.alpha*cap*length/(2*a.radius),0.f,1.f);
    if(weight<.002f)continue;
    const RGBA before=out[j];
    float retained=(1-weight)*before.a/255.f;
    float total=retained+weight;
    auto color=[&](float x,float y){return pixelByte((x*weight+y*retained)/total+.5f);};
    out[j]={color(a.r,before.r),color(a.g,before.g),color(a.b,before.b),pixelByte(total*255+.5f)};
   }
  }
 }
}
