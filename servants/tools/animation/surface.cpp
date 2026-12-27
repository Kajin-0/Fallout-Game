// Proper non-coplanar crossings of disjoint selections from evaluated body
// geometry. Input is a triangle soup. Near contact and coplanar touch do
// not count. No resolution, mesh modification or physics response.
#include <algorithm>
#include <array>
#include <cmath>
#include <numeric>
#include <vector>

namespace {
using V = std::array<double,3>;
using Tri = std::array<V,3>;
V operator-(V a, V b) { return {a[0]-b[0],a[1]-b[1],a[2]-b[2]}; }
V cross(V a,V b) {
    return {a[1]*b[2]-a[2]*b[1],a[2]*b[0]-a[0]*b[2],a[0]*b[1]-a[1]*b[0]};
}
double dot(V a,V b) { return a[0]*b[0]+a[1]*b[1]+a[2]*b[2]; }
bool pierces(V start,V end,const Tri& t) {
    V dir=end-start,e=t[1]-t[0],f=t[2]-t[0],h=cross(dir,f);
    double d=dot(e,h);
    if (std::abs(d)<1e-15) return false;
    constexpr double tol=1e-8;
    V a=start-t[0];
    double u=dot(a,h)/d;
    if (u<tol || u>1.-tol) return false;
    V q=cross(a,e);
    double v=dot(dir,q)/d;
    if (v<tol || u+v>1.-tol) return false;
    double s=dot(f,q)/d;
    return s>tol && s<1.-tol;
}
bool hit(const Tri& a,const Tri& b) {
    for(int j=0;j<3;++j) {
        int k=(j+1)%3;
        if(pierces(a[j],a[k],b) || pierces(b[j],b[k],a)) return true;
    }
    return false;
}
struct Box {
    V l={1e8,1e8,1e8},h={-1e8,-1e8,-1e8};
    void add(V p) {
        for(int k=0;k<3;++k) {
            l[k]=std::min(l[k],p[k]);
            h[k]=std::max(h[k],p[k]);
        }
    }
    bool meets(const Box& b) const {
        for(int k=0;k<3;++k) if(l[k]>b.h[k] || h[k]<b.l[k]) return false;
        return true;
    }
    bool meets(const Tri& a) const {
        for(int k=0;k<3;++k) {
            if(a[0][k]<l[k] && a[1][k]<l[k] && a[2][k]<l[k]) return false;
            if(a[0][k]>h[k] && a[1][k]>h[k] && a[2][k]>h[k]) return false;
        }
        return true;
    }
};
struct Node { Box box;int a,b,left=-1,right=-1; };
struct Tree {
    const Tri* tris;
    std::vector<int> indices;
    std::vector<Node> nodes;
    Tree(const Tri* t,int size,const Box& limit):tris(t) {
        for(int i=0;i<size;++i) if(limit.meets(t[i])) indices.push_back(i);
        if(!indices.empty()) build(0,int(indices.size()));
    }
    int build(int a,int b) {
        Node node;
        node.a=a;node.b=b;
        for(int i=a;i<b;++i) for(V p:tris[indices[i]]) node.box.add(p);
        int id=int(nodes.size());
        nodes.emplace_back();
        if(b-a>6) {
            V delta=node.box.h-node.box.l;
            int axis=int(std::max_element(delta.begin(),delta.end())-delta.begin());
            auto center=[&](int j) {
                auto& t=tris[j];
                return t[0][axis]+t[1][axis]+t[2][axis];
            };
            int m=(a+b)/2;
            std::nth_element(indices.begin()+a,indices.begin()+m,indices.begin()+b,
                [&](int x,int y){return center(x)<center(y);});
            node.left=build(a,m);node.right=build(m,b);
        }
        nodes[id]=node;
        return id;
    }
    int check(const Tri& t,const Box& b,int id) const {
        const auto& n=nodes[id];
        if(!b.meets(n.box)) return -1;
        if(n.left<0) {
            for(int j=n.a;j<n.b;++j) {
                int k=indices[j];
                if(b.meets(tris[k]) && hit(t,tris[k])) return k;
            }
            return -1;
        }
        int left=check(t,b,n.left);
        return left<0?check(t,b,n.right):left;
    }
};
}
extern "C" void crossing(int n,const Tri* a,int m,const Tri* b,int* out) {
    Box limit;
    for(int j=0;j<n;++j) for(V p:a[j]) limit.add(p);
    Tree tree(b,m,limit);
    for(int j=0;j<n;++j) {
        Box box;
        for(V p:a[j]) box.add(p);
        out[j]=tree.nodes.empty()?-1:tree.check(a[j],box,0);
    }
}
