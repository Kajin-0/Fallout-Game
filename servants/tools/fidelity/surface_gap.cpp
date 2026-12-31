// Minimum distance between two triangle soups in the same coordinate system.
// Also count proper crossings independently of the minimum distance.
// The caller supplies disjoint regions. There is no adjacent-face filter.
#include "../animation/surface.cpp"
#include <limits>

namespace {
double squared(V a) {return dot(a,a);}
V along(V a, V b, double s) {
    return {a[0]+s*b[0],a[1]+s*b[1],a[2]+s*b[2]};
}
double clamp01(double a) {return std::max(0.,std::min(1.,a));}
double edge_gap(V p, V p1, V q, V q1) {
    const V u=p1-p, v=q1-q, r=p-q;
    double a=dot(u,u), b=dot(u,v), c=dot(v,v), d=dot(u,r), e=dot(v,r);
    double den=squared(cross(u,v));
    double s=den>0 ? clamp01((b*e-c*d)/den) : 0.;
    double t=c>0 ? clamp01((b*s+e)/c) : 0.;
    if(t==0 || t==1) s=a>0 ? clamp01((b*t-d)/a) : 0.;
    return squared(along(r,u,s)-along({0,0,0},v,t));
}
double point_plane_gap(V p,const Tri& t) {
    V u=t[1]-t[0],v=t[2]-t[0],n=cross(u,v),w=p-t[0];
    double z=squared(n),s=dot(cross(w,v),n),h=dot(cross(u,w),n);
    if(z==0 || s<0 || h<0 || s+h>z) return std::numeric_limits<double>::infinity();
    double d=dot(w,n);
    return d*d/z;
}
double bounds_gap(const Box& a,const Box& b) {
    double r=0;
    for(int i=0;i<3;++i) {
        double d=std::max(0.,std::max(a.l[i]-b.h[i],b.l[i]-a.h[i]));
        r+=d*d;
    }
    return r;
}
struct Minimum {
    const Tree &a,&b;
    int hits=0;
    double best=std::numeric_limits<double>::infinity();
    void pair(const Tri& p, const Tri& q) {
        Box x,y;
        for(int i=0;i<3;++i) {x.add(p[i]);y.add(q[i]);}
        double gap=bounds_gap(x,y);
        if(gap>best) return;
        if(gap==0 && hit(p,q)) {++hits;best=0;}
        if(best==0) return;
        for(int i=0;i<3;++i) {
            best=std::min({best,point_plane_gap(p[i],q),point_plane_gap(q[i],p)});
            for(int j=0;j<3;++j)
                best=std::min(best,edge_gap(p[i],p[(i+1)%3],q[j],q[(j+1)%3]));
        }
    }
    void visit(int i,int j) {
        const Node &x=a.nodes[i], &y=b.nodes[j];
        if(bounds_gap(x.box,y.box)>best) return;
        if(x.left<0 && y.left<0) {
            for(int k=x.a;k<x.b;++k)
                for(int l=y.a;l<y.b;++l)
                    pair(a.tris[a.indices[k]],b.tris[b.indices[l]]);
            return;
        }
        bool first=x.left>=0 && (y.left<0 || (x.b-x.a)>(y.b-y.a));
        int u=first?x.left:y.left, v=first?x.right:y.right;
        const auto& nodes=first?a.nodes:b.nodes;
        const Box& other=first?y.box:x.box;
        if(bounds_gap(nodes[u].box,other)>bounds_gap(nodes[v].box,other)) std::swap(u,v);
        if(first) {visit(u,j);visit(v,j);}
        else {visit(i,u);visit(i,v);}
    }
};
}
extern "C" int surface_gap(int n,const Tri* a,int m,const Tri* b,double* distance) {
    if(!distance || !a || !b || n<1 || m<1) return -1;
    Box box;
    for(int i=0;i<n;++i) for(V p:a[i]) box.add(p);
    for(int i=0;i<m;++i) for(V p:b[i]) box.add(p);
    Tree ta(a,n,box),tb(b,m,box);
    Minimum q{ta,tb};
    q.visit(0,0);
    *distance=std::sqrt(q.best);
    return q.hits;
}
