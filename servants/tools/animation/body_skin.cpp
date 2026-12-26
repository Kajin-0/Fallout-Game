// Body-only sparse dual quaternion skinning. Native points and influences
// have already been partitioned. No head vertices, UVs or materials here.
#include <cmath>
#include <cstdint>

struct V {
    double x, y, z;
    V operator+(V b) const { return {x+b.x,y+b.y,z+b.z}; }
    V operator-(V b) const { return {x-b.x,y-b.y,z-b.z}; }
    V operator*(double t) const { return {x*t,y*t,z*t}; }
    V cross(V b) const { return {y*b.z-z*b.y,z*b.x-x*b.z,x*b.y-y*b.x}; }
};

extern "C" int skin_body(int n, const V* v, const int32_t* offsets,
        const int32_t* joints, const float* weights, const double* dual,
        V* out) {
    for (int i=0;i<n;++i) {
        double m[8]={};
        for (int a=offsets[i]; a<offsets[i+1]; ++a) {
            auto q=dual+8*joints[a];
            double dot=m[0]*q[0]+m[1]*q[1]+m[2]*q[2]+m[3]*q[3];
            double scale=(dot<0 ? -1. : 1.)*weights[a];
            for(int k=0;k<8;++k) m[k]+=scale*q[k];
        }
        double len2=m[0]*m[0]+m[1]*m[1]+m[2]*m[2]+m[3]*m[3];
        if (!(len2>1.e-12)) return i+1;
        V r{m[0],m[1],m[2]}, u{m[4],m[5],m[6]};
        out[i]=v[i]+(r.cross(r.cross(v[i])+v[i]*m[3]+u)+u*m[3]-r*m[7])*(2./len2);
    }
    return 0;
}
