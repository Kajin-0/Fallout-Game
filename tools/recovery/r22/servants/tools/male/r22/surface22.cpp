// Small two-level refittable triangle tree for contacts in actor space (metres).
// Individual regions are not treated as closed solids. Crossing counts are
// topological evidence. One-sided distances use the nearest triangle's winding.
#include <algorithm>
#include <array>
#include <numeric>
#include <vector>
#include <cmath>
using namespace std;
struct V {
    double x,y,z;
    double at(int k)const{return k==0?x:(k==1?y:z);}
    V operator+(V a)const{return {x+a.x,y+a.y,z+a.z};}
    V operator-(V a)const{return {x-a.x,y-a.y,z-a.z};}
    V operator*(double m)const{return {x*m,y*m,z*m};}
    double dot(V a)const{return x*a.x+y*a.y+z*a.z;}
    V cross(V a)const{return {y*a.z-z*a.y,z*a.x-x*a.z,x*a.y-y*a.x};}
    double sq()const{return x*x+y*y+z*z;}
    double len()const{return sqrt(sq());}
    V unit()const{return *this*(1./max(1.e-17,len()));}
};
struct Mat {
    V a,b,c;
    V operator*(V p)const{return {a.dot(p),b.dot(p),c.dot(p)};}
};
struct Face {int a,b,c;};
struct Box {
    V lo={10,10,10},hi={-10,-10,-10};
    void add(V p) {
        lo={min(lo.x,p.x),min(lo.y,p.y),min(lo.z,p.z)};
        hi={max(hi.x,p.x),max(hi.y,p.y),max(hi.z,p.z)};
    }
    void join(const Box& b){add(b.lo);add(b.hi);}
    bool intersects(const Box& b)const {
        return lo.x<=b.hi.x && lo.y<=b.hi.y && lo.z<=b.hi.z &&
               hi.x>=b.lo.x && hi.y>=b.lo.y && hi.z>=b.lo.z;
    }
    double d2(V p)const{
        auto f=[](double l,double a,double h){double b=max(0.,max(l-a,a-h));return b*b;};
        return f(lo.x,p.x,hi.x)+f(lo.y,p.y,hi.y)+f(lo.z,p.z,hi.z);
    }
    double size()const{return (hi-lo).sq();}
};
V nearest(V p,V a,V b,V c) {
    V u=b-a,v=c-a,w=p-a;
    double i=u.dot(w),j=v.dot(w);
    if(i<=0&&j<=0)return a;
    double k=u.dot(p-b),l=v.dot(p-b);
    if(k>=0&&k>=l)return b;
    double d=i*l-j*k;
    if(d<=0&&i>=0&&k<=0)return a+u*(i/max(i-k,1.e-18));
    double m=u.dot(p-c),n=v.dot(p-c);
    if(n>=0&&n>=m)return c;
    double e=m*j-i*n;
    if(e<=0&&j>=0&&n<=0)return a+v*(j/max(j-n,1.e-18));
    double f=k*n-m*l;
    if(f<=0&&l>=k&&m>=n)return b+(c-b)*((l-k)/max((l-k)+(m-n),1.e-18));
    return a+(u*e+v*d)*(1./max(d+e+f,1.e-28));
}
// Count strict crossings only. Adjacent triangles and tangencies cannot score.
bool cuts(V p,V q,V a,V b,V c){
    V u=b-a,v=c-a,N=u.cross(v);
    double h=N.dot(p-a),j=N.dot(q-a);
    if(h*j>=-1.e-28)return false;
    V w=(p-a)+(q-p)*(h/(h-j));
    double i=u.cross(w).dot(N),k=w.cross(v).dot(N);
    return i>0&&k>0&&i+k<N.sq();
}
struct Node{
    Box box;
    int lo,hi,left=-1,right=-1;
};
struct Closest { double sq;int tri=-1;V pt,normal; };
struct BVH {
    const V* p;
    vector<Face> faces;
    vector<int> order[32],points[32];
    int roots[32];
    vector<Node> nodes;
    vector<V> centers;
    int build(int g,int l,int r){
        if(l>=r)return -1;
        int root=nodes.size();
        nodes.push_back({Box{},l,r});
        if(r-l>8){
            Box b;auto &a=order[g];
            for(int i=l;i<r;i++)b.add(centers[a[i]]);
            V h=b.hi-b.lo;
            int axis=h.x>h.y?0:1;if(h.z>h.at(axis))axis=2;
            int mid=(l+r)/2;
            nth_element(a.begin()+l,a.begin()+mid,a.begin()+r,[&](int i,int j){return centers[i].at(axis)<centers[j].at(axis);});
            int A=build(g,l,mid),B=build(g,mid,r);
            nodes[root].left=A;nodes[root].right=B;
        }
        return root;
    }
    Box fit(int g,int i){
        auto& n=nodes[i];Box b;
        if(n.left<0){
            for(int k=n.lo;k<n.hi;k++){
                Face t=faces[order[g][k]];b.add(p[t.a]);b.add(p[t.b]);b.add(p[t.c]);
            }
        }else{b=fit(g,n.left);b.join(fit(g,n.right));}
        return n.box=b;
    }
    BVH(int nv,const V*v,const int*vg,int nt,const Face* t,const int*groups):p(v),faces(t,t+nt) {
        for(int i=0;i<nv;i++)points[vg[i]].push_back(i);
        for(int i=0;i<nt;i++){
            order[groups[i]].push_back(i);
            Face f=t[i];centers.push_back(v[f.a]+v[f.b]+v[f.c]);
        }
        for(int j=0;j<32;j++)roots[j]=build(j,0,order[j].size());
        centers.clear();centers.shrink_to_fit();
        update(v);
    }
    void update(const V*v){p=v;for(int g=0;g<32;g++)if(roots[g]>=0)fit(g,roots[g]);}
    void search(int g,int i,V x,Closest& best)const{
        const Node &n=nodes[i];
        if(n.left<0){
            for(int k=n.lo;k<n.hi;k++){
                int idx=order[g][k];Face t=faces[idx];
                V a=p[t.a],b=p[t.b],c=p[t.c];
                V u=nearest(x,a,b,c);
                double d=(u-x).sq();
                if(d<best.sq)best={d,idx,u,(b-a).cross(c-a)};
            }
        }else{
            int j=n.left,k=n.right;
            double a=nodes[j].box.d2(x),b=nodes[k].box.d2(x);
            if(a>b){swap(a,b);swap(j,k);}
            if(a<best.sq)search(g,j,x,best);
            if(b<best.sq)search(g,k,x,best);
        }
    }
    int pairs(int g,int i,const BVH& o,int h,int j,int *mark=nullptr,
              vector<array<int,2>>* exact=nullptr) const{
        const Node& a=nodes[i];const Node& b=o.nodes[j];
        if(exact && g==h && b.hi<=a.lo)return 0;
        if(!a.box.intersects(b.box))return 0;
        if(a.left>=0&&(b.left<0||a.box.size()>b.box.size()))
            return pairs(g,a.left,o,h,j,mark,exact)+pairs(g,a.right,o,h,j,mark,exact);
        if(b.left>=0)return pairs(g,i,o,h,b.left,mark,exact)+pairs(g,i,o,h,b.right,mark,exact);
        int count=0;
        for(int u=a.lo;u<a.hi;u++){
            Face r=faces[order[g][u]];V x=p[r.a],y=p[r.b],z=p[r.c];
            Box box;box.add(x);box.add(y);box.add(z);
            if(!box.intersects(b.box)) continue;
            for(int v=b.lo;v<b.hi;v++){
                if(exact && g==h && v<=u)continue;
                Face s=o.faces[o.order[h][v]];
                if(this==&o && (r.a==s.a||r.a==s.b||r.a==s.c||r.b==s.a||r.b==s.b||r.b==s.c||r.c==s.a||r.c==s.b||r.c==s.c))continue;
                V l=o.p[s.a],m=o.p[s.b],n=o.p[s.c];
                Box other;other.add(l);other.add(m);other.add(n);
                if(box.intersects(other)&&(cuts(x,y,l,m,n)||cuts(y,z,l,m,n)||cuts(z,x,l,m,n)||
                                         cuts(l,m,x,y,z)||cuts(m,n,x,y,z)||cuts(n,l,x,y,z))){
                    count++;
                    if(mark)mark[order[g][u]]=1;
                    if(exact)exact->push_back({order[g][u],o.order[h][v]});
                }
            }
        }
        return count;
    }
};
extern "C" int triangles(const BVH *a,const BVH *b,int *mark){
    int n=0;
    for(int g=0;g<32;g++)if(a->roots[g]>=0)
        for(int h=0;h<32;h++)if(b->roots[h]>=0)n+=a->pairs(g,a->roots[g],*b,h,b->roots[h],mark);
    return n;
}
// For a true crossing, evaluate the two material points which
// coincide in the deformed mesh. Their separation in the bind mesh
// helps distinguish the lips of a hem from large-scale fold-through.
// The value is a material separation, never a penetration depth.
static double witness(const V *v,const V* bind,int a,int b,const Face& f) {
    V p=v[a],q=v[b],A=v[f.a],u=v[f.b]-A,w=v[f.c]-A;
    V n=u.cross(w);
    double s=n.dot(p-A),e=n.dot(q-A);
    if(s*e>=-1.e-28)return 0.;
    double t=s/(s-e);
    V x=p-A+(q-p)*t;
    double z=n.sq(),i=x.cross(w).dot(n),k=u.cross(x).dot(n);
    if(i<=0||k<=0||i+k>=z)return 0.;
    V h=bind[f.a]+(bind[f.b]-bind[f.a])*(i/z)+(bind[f.c]-bind[f.a])*(k/z);
    return (h-bind[a]-(bind[b]-bind[a])*t).sq();
}
extern "C" int sameSurface(const BVH *b,const V* rest,int capacity,int *pair,float* delta) {
    vector<array<int,2>> matches;
    for(int g=0;g<32;g++)if(b->roots[g]>=0)
        for(int h=g;h<32;h++)if(b->roots[h]>=0)
            b->pairs(g,b->roots[g],*b,h,b->roots[h],nullptr,&matches);
    const V* p=b->p;
    for(int i=0;i<(int)matches.size()&&i<capacity;i++){
        auto r=matches[i];
        pair[2*i]=r[0];pair[2*i+1]=r[1];
        Face x=b->faces[r[0]],y=b->faces[r[1]];
        auto limit=[&](Face a,Face f) {
            return max({witness(p,rest,a.a,a.b,f),witness(p,rest,a.b,a.c,f),
                        witness(p,rest,a.c,a.a,f)});
        };
        delta[i]=float(1.e3*sqrt(max(limit(x,y),limit(y,x))));
    }
    return int(matches.size());
}
extern "C" BVH *indexMesh(int nv,const V* v,const int* vg,int nt,const Face* t,const int* fg){
    return new BVH(nv,v,vg,nt,t,fg);
}
extern "C" void destroyMesh(BVH *b){delete b;}
extern "C" void refit(BVH *b,const V* v){b->update(v);}
extern "C" int crossings(BVH* b,int g,BVH* o,int h){
    if(b->roots[g]<0||o->roots[h]<0)return 0;
    return b->pairs(g,b->roots[g],*o,h,o->roots[h]);
}
extern "C" void distanceField(BVH *b,unsigned flags,int n,const V *p,double cap,double *out){
    for(int i=0;i<n;i++,out+=8){
        Closest c{cap*cap};
        for(int j=0;j<32;j++)if((flags>>j)&1){
            int root=b->roots[j];
            if(root>=0&&b->nodes[root].box.d2(p[i])<c.sq)b->search(j,root,p[i],c);
        }
        out[0]=sqrt(c.sq);out[1]=c.tri;
        if(c.tri>=0){
            V a=c.pt,u=c.normal.unit();
            if(u.dot(p[i]-a)<0)out[0]=-out[0];
            out[2]=a.x;out[3]=a.y;out[4]=a.z;out[5]=u.x;out[6]=u.y;out[7]=u.z;
        }
    }
}
// Singular values of the rest-plane -> deformed-plane map. Give slivers a
// separate flag so a pre-existing needle triangle can't dominate an area metric.
extern "C" void distortion(int count,const Face* f,const V* base,const V* current,
                           const Mat* blend,float *out){
    for(int i=0;i<count;i++,out+=6){
        int a=f[i].a,b=f[i].b,c=f[i].c;
        V u=base[b]-base[a],v=base[c]-base[a],n=u.cross(v);
        V w=current[b]-current[a],z=current[c]-current[a],m=w.cross(z);
        double area=n.len(),el=u.len();
        if(area<1.e-13||el<1.e-11){out[0]=out[1]=out[2]=out[3]=1;out[4]=out[5]=0;continue;}
        V x=w*(1./el),y=(z-x*(u.dot(v)/el))*(el/area);
        double trace=x.sq()+y.sq(),prod=m.len()/area;
        double a1=sqrt((trace+sqrt(max(0.,trace*trace-4*prod*prod)))*.5);
        V expected=(blend[a]*n)+(blend[b]*n)+(blend[c]*n);
        out[0]=a1;out[1]=prod/max(a1,1.e-12);out[2]=prod;
        out[3]=expected.dot(m)/max(1.e-25,m.len()*expected.len());
        out[4]=.5*area;out[5]=area/max({u.sq(),v.sq(),(u-v).sq()});
    }
}
// Material regions as a fan of surface tetrahedra about their moving joint.
// Ratios use the identical faces and anchor in bind and posed coordinates.
extern "C" void volume(int count,const Face* f,const int* zone,const V* v,const V* centers,double* out){
    for(int i=0;i<count;i++){
        int g=zone[i];auto t=f[i];
        V o=centers[g];
        out[g]+=abs((v[t.a]-o).dot((v[t.b]-o).cross(v[t.c]-o)))/6.;
    }
}
// Rotation-gradient integration. Positions at fully rigid patches and ring
// contact points are Dirichlet boundaries. Corrections on other vertices are
// solved together with a screened sparse Laplacian on the rest connectivity.
struct Edge {int a,b;};
struct Q {
    V r;double s;
    Q operator+(Q q)const{return {r+q.r,s+q.s};}
    V move(V v)const{return v+r.cross(r.cross(v)+v*s)*(2./max(1.e-20,r.sq()+s*s));}
};
extern "C" void edgeRhs(int n,const Edge *ed,const double *stiff,const V* rest,
                        const V* anchor,const Q* q,V* rhs){
    for(int i=0;i<n;i++){
        int a=ed[i].a,b=ed[i].b;
        V t=(q[a]+q[b]).move(rest[a]-rest[b]);
        V u=(t-(anchor[a]-anchor[b]))*stiff[i];
        rhs[a]=rhs[a]+u;rhs[b]=rhs[b]-u;
    }
}
extern "C" void hybrid(int n,const V* v,const Q* pairs,const V* linear,double amount,V* result){
    for(int i=0;i<n;i++){
        Q a=pairs[2*i],b=pairs[2*i+1];
        V pt=a.move(v[i])+(a.r.cross(b.r)+b.r*a.s-a.r*b.s)*(2./max(1.e-20,a.r.sq()+a.s*a.s));
        result[i]=linear[i]+(pt-linear[i])*amount;
    }
}
// Incremental least-squares rotation on the one-ring, with a tether to the
// transported material frame. Shared edges use the average rotation.
struct Moment {
    double a=0,b=0,c=0,d=0,e=0,f=0;V torque={0,0,0};
    void add(V x,V y,double w) {
        a+=w*(x.y*x.y+x.z*x.z);b+=w*(x.x*x.x+x.z*x.z);c+=w*(x.x*x.x+x.y*x.y);
        d-=w*x.x*x.y;e-=w*x.x*x.z;f-=w*x.y*x.z;
        torque=torque+x.cross(y)*w;
    }
    V solve(double tether){
        double s=(a+b+c)*tether+1.e-15;a+=s;b+=s;c+=s;
        V X={a,d,e},Y={d,b,f},Z={e,f,c};
        V A=Y.cross(Z),B=Z.cross(X),C=X.cross(Y);
        double det=max(1.e-40,X.dot(A));
        return V{torque.dot(A),torque.dot(B),torque.dot(C)}*(1/det);
    }
};
extern "C" void relax(int nv,int n,const Edge *ed,const double *stiff,const V* rest,const V* v,const Q* source,Q* q,double tether,double rate) {
    vector<Moment> m(nv);
    for(int i=0;i<n;i++){
        int a=ed[i].a,b=ed[i].b;
        V x=rest[a]-rest[b],y=v[a]-v[b];
        double k=max(.08,stiff[i]);
        m[a].add(source[a].move(x),y,k);
        m[b].add(source[b].move(x),y,k);
    }
    for(int i=0;i<nv;i++){
        V r=m[i].solve(tether);
        double u=r.len();
        r=r*(min(u,.87)*rate*.5/max(1.e-12,u));
        double sc=1./sqrt(1+r.sq());
        Q a=source[i];
        q[i]={(r*a.s+a.r+r.cross(a.r))*sc,(a.s-r.dot(a.r))*sc};
    }
}

// Signed clearances against the actual components of rigid props. Orientation of
// the cap triangles in several source cylinders is inconsistent. Inside/outside
// uses an odd crossing count per closed shell, independent of face winding.
// Open decorative plates contribute unsigned nearest distance only.
extern "C" void solids(int count, const int* end, const int* closed, const V* verts,
                       const Face* faces, int n, const V* centers, double* results){
    vector<Box> boxes(count);
    for(int k=0;k<count;k++)for(int j=end[k];j<end[k+1];j++){
        auto f=faces[j];boxes[k].add(verts[f.a]);boxes[k].add(verts[f.b]);boxes[k].add(verts[f.c]);
    }
    for(int i=0;i<n;i++){
        V p=centers[i],grad={0.,0.,0.};
        int shape=-1,id=-1;
        double best=9;
        V ray=p+V{4.924169,1.504277,.936219};
        for(int k=0;k<count;k++){
            double d=boxes[k].d2(p);
            if(d>0 && (best<0 || d>=best*best))continue;
            const bool solid=d<1e-25&&closed[k];
            double low=2500.;
            V diff={0,0,0};int at=-1,odd=0;
            for(int j=end[k];j<end[k+1];j++){
                auto t=faces[j];
                V a=verts[t.a],b=verts[t.b],c=verts[t.c];
                V delta=p-nearest(p,a,b,c);
                double r=delta.sq();
                if(r<low){diff=delta;low=r;at=j;}
                if(solid)odd^=cuts(p,ray,a,b,c);
            }
            double sign=odd?-1.:1.;
            double sd=sign*sqrt(low);
            if(sd<best){best=sd;grad=diff.unit()*sign;shape=k;id=at;}
        }
        double *r=results+i*6;
        r[0]=best;r[1]=grad.x;r[2]=grad.y;r[3]=grad.z;r[4]=shape;r[5]=id;
    }
}

// Project the strain tail on the two material axes. Accumulate one
// finite-element correction per triangle and solve for consistent nodal
// displacements. Adjacent facets share a single vertex displacement and
// rigid regions retain Dirichlet constraints in the sparse solve.
extern "C" void settle(const Face* faces,int count,const V* bind,const V* v,
        const Mat* frame,const double* strength,V* rhs,double upper,
        double lower,double facing,double gain) {
    for(int j=0;j<count;j++){
        const Face& t=faces[j];
        V r=bind[t.b]-bind[t.a],s=bind[t.c]-bind[t.a],n=r.cross(s);
        double h=n.len(),l=r.len();
        if(h<1.e-10||h<.008*max({r.sq(),s.sq(),(r-s).sq()}))continue;
        double rx=1./l,sy=l/h,sx=-r.dot(s)*rx/h;
        V edge=v[t.b]-v[t.a];
        V x=edge*rx,y=edge*sx+(v[t.c]-v[t.a])*sy;
        double a=x.sq(),b=x.dot(y),c=y.sq();
        const double big=upper*upper,sm=lower*lower;
        V d=frame[t.a]*n+frame[t.b]*n+frame[t.c]*n;
        double u=d.dot(x.cross(y));
        bool flip=u<facing*d.len();
        if(!flip && a<=big && c<=big && a>=sm && c>=sm
            && min((a-sm)*(c-sm),(a-big)*(c-big))>=b*b)continue;
        V dx={0,0,0},dy=dx;
        double e=.5*(a+c+sqrt((a-c)*(a-c)+4*b*b));
        double p=b,q=e-a;
        if(a>c){p=e-c;q=b;}
        double len=sqrt(p*p+q*q);
        if(len<1.e-14){p=1.;q=0.;}else{p/=len;q/=len;}
        auto limit=[&](double px,double py,bool minor){
            V v=x*px+y*py;
            double r=v.len();
            double bound=min(max(r,lower),upper);
            V aim=v.unit()*bound;
            if(flip && minor) {
                V axis=d.unit().cross((x*p+y*q).unit());
                double z=axis.dot(aim);
                double h=clamp(facing/max(.12,sqrt(e)),.01,.28);
                aim=aim+axis*max(0.,h-z);
            }
            V offset=aim-v;
            dx=dx+offset*px;
            dy=dy+offset*py;
        };
        limit(p,q,false);
        limit(-q,p,true);
        double weight=gain*strength[j]*h;
        V q1=(dx*rx+dy*sx)*weight;
        V q2=dy*(sy*weight);
        rhs[t.a]=rhs[t.a]-q1-q2;
        rhs[t.b]=rhs[t.b]+q1;
        rhs[t.c]=rhs[t.c]+q2;
    }
}
