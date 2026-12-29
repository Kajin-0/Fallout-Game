// Private garment bake. Use the existing orthographic rasterizer, in
// particular the same axes, depth test and winding as the installed cells.
#include "../male/plates.cpp"

extern "C" void garment(V *points, int count, T *faces, int nf, UV *uv,
                        RGBA *texture, int w, int h, V *views, int side,
                        int *offset, RGBA *out, V *protectedPoints, int numProtected, V *rest) {
    vector<V> normals(count), p(count);
    for (int i = 0; i < nf; ++i) {
        auto [a,b,c] = faces[i];
        auto normal = (points[b]-points[a]).cross(points[c]-points[a]);
        for (int v : {a,b,c}) normals[v] = normals[v] + normal;
    }
    for (auto &v : normals) v = v.unit();
    V panel = V{2.8f,3,4.5f}.unit(), rim = V{-.8f,-3,3.3f}.unit();
    V fill = V{-3,1,2}.unit();
    for (int d = 0; d < 6; ++d) {
        Basis cam(views[d]);
        for(int i=0;i<count;++i)
            p[i] = cam.map(points[i],306,offset[2*d]*2,offset[2*d+1]*2);
        Surface buffer(side, side);
        for (int i=0;i<numProtected;++i) {
            V q=cam.map(protectedPoints[i],306,offset[2*d]*2,offset[2*d+1]*2);
            int x=int(q.x),y=int(q.y);
            if (x<3||y<3||x>=side-3||y>=side-3) continue;
            for (int r=y-2;r<=y+2;++r) for (int t=x-2;t<=x+2;++t) {
                auto &z=buffer.z[r*side+t];
                z=max(z,q.z+.016f);
            }
        }
        RGBA *image = out+side*side*d;
        for(int i=0;i<nf;++i) {
            auto [a,b,c] = faces[i];
            UV *t = uv+3*i;
            buffer.tri(p[a],p[b],p[c],[&](int dest,float r,float s,float q){
                const int x=clamp(int(w*(r*t[0].u+s*t[1].u+q*t[2].u)),0,w-1);
                const int y=clamp(int(h*(1-r*t[0].v-s*t[1].v-q*t[2].v)),0,h-1);
                auto col=texture[x+w*y];
                if((fabs(rest[a].x)>.18f||rest[a].z>1.52f)&&col.r>100 && col.r>col.g*1.21f && col.g>col.b*1.15f && col.r>col.b*1.48f){
                    image[dest]={};return;
                }
                auto n=(normals[a]*r+normals[b]*s+normals[c]*q).unit();
                const float l=sqrtf(.22f+.09f*n.z+.92f*max(0.f,n.dot(panel))+
                                    .55f*max(0.f,n.dot(rim))+.34f*max(0.f,n.dot(fill)));
                image[dest]={pixelByte((col.r+4)*l),pixelByte((col.g+4)*l),
                             pixelByte((col.b+4)*l),255};
            });
        }
    }
}
