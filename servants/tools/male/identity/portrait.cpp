// Reuse the orthographic triangle sampler, with a moving camera-space key.
#include "../plates.cpp"
extern "C" void surface(V* p,int n,T* f,int nf,int w,int h,float *depth,int* id,V* bary){
 Surface z(w,h);
 for(int i=0;i<nf;i++){
  auto t=f[i];
  z.tri(p[t.a],p[t.b],p[t.c],[&](int j,float a,float b,float c){
   id[j]=i;if(bary)bary[j]={a,b,c};
  });
 }
 copy(z.z.begin(),z.z.end(),depth);
}
extern "C" void portrait(V* v,V* normals,int n,T* f,int nt,UV* uv,int skin,V* tint,RGBA* tex,int tw,V* view,float ppm,int w,int h,RGBA* dst,float *depth,int style){
 vector<V> p(n),norm(n),light(n);
 V X=view[0],Y=view[1],Z=view[2],shift=view[3];
 V key=(Z*.62f-X*.54f-Y*.6f).unit(),bounce=X*.73f-Y*.43f+Z*.32f;
 V half=(key+Z).unit(),rim=(X*.64f-Y*.54f-Z*.44f).unit();
 V dx=X.cross(key).unit(),dy=dx.cross(key);
 int res=w>=170?800:112;Surface sh(res,res);
 for(int i=0;i<n;i++){
  V a=v[i];p[i]={a.dot(X)*ppm+shift.x-.5f,a.dot(Y)*ppm+shift.y-.5f,a.dot(Z)+shift.z};
  light[i]={res*(.5f+a.dot(dx)*2.9f),res*(.5f+a.dot(dy)*2.9f),a.dot(key)};
 }
 for(int i=0;i<nt;i++){
  T t=f[i];sh.tri(light[t.a],light[t.b],light[t.c],[](int,float,float,float){});
 }
 Surface z(w,h);
 for(int i=0;i<nt;i++){
  auto t=f[i];V a=p[t.a],b=p[t.b],c=p[t.c];
  z.tri(a,b,c,[&](int j,float u,float l,float m){
   V n=(normals[t.a]*u+normals[t.b]*l+normals[t.c]*m).unit();
   V al=tint[i];
   if(i<skin){
    UV* r=uv+3*i;
    int sx=clamp(int((u*r[0].u+l*r[1].u+m*r[2].u)*tw),0,tw-1);
    int sy=clamp(int((1-u*r[0].v-l*r[1].v-m*r[2].v)*tw),0,tw-1);
    auto pix=tex[sx+tw*sy];al={float(pix.r),float(pix.g),float(pix.b)};
   }
   if(style==1)al={157,150,139};
   float alpha=255;
   if(w<170 && i<skin){
    float height=v[t.a].z*u+v[t.b].z*l+v[t.c].z*m;
    alpha=clamp((height+.123f)*10500.f,0.f,255.f);
   }
   V at=light[t.a]*u+light[t.b]*l+light[t.c]*m;
   float vis=0;
   int span=w>=170?3:1;
   int count=0;
   for(int j=-span;j<=span;j++)for(int k=-span;k<=span;k++){
    int xx=int(at.x+.5f)+k,yy=int(at.y+.5f)+j;
    if(xx>=0&&yy>=0&&xx<res&&yy<res&&sh.z[xx+res*yy]>at.z+.0016f+.18f/res)vis+=1;
    count++;
   }
   vis=1-.85f*vis/count;
   float d=max(0.f,n.dot(key))*vis,fr=max(0.f,n.dot(Z)),b=max(0.f,n.dot(bounce));
   float r=max(0.f,n.dot(rim));
   float br=.312f+.13f*n.z+.67f*d+.23f*b+.125f*fr+.22f*r;
   if(i<skin && style==0)br+=.09f*(1.f-d)+.047f*fr*(1.f-vis);
   float shine=powf(max(0.f,n.dot(half)),i<skin?26:18)*(i<skin?16:15)*vis+28*r*r*r;
   if(i>=skin)br=.35f+.62f*d+.2f*fr+.38f*r+.14f*b;
   if(style==2){br=1;shine=0;}
   auto tone=[&](float t,float k){float v=t*max(.18f,br)+shine*k;return pixelByte(v<207?v:207+48*(1-expf((207-v)/48)));};
   dst[j]={tone(al.x,1),tone(al.y,.96f),tone(al.z,.94f),pixelByte(alpha)};
  });
 }
 copy(z.z.begin(),z.z.end(),depth);
}
