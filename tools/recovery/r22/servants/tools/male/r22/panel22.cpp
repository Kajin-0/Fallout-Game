// Symmetric Cholesky solve of xyz constraints with a single factor.
// Sorted lower triangular columns. One pass per side of the same diagonal.
// All inputs and destinations use doubles.
struct Row {
    double x, y, z;
    void sub(Row r,double a) {x-=r.x*a;y-=r.y*a;z-=r.z*a;}
    Row operator*(double v)const{return {x*v,y*v,z*v};}
};
extern "C" void sweep(int n, const int* perm, const int* begin, const int* row,
        const double* val, const double* scale, const Row* in, Row* p, Row* out) {
    for(int i=0;i<n;++i)p[perm[i]]=in[i];
    for(int k=0;k<n;++k) {
        const Row r=p[k];
        for(int j=begin[k]+1;j<begin[k+1];++j)p[row[j]].sub(r,val[j]);
    }
    for(int k=n-1;k>=0;--k) {
        Row r=p[k]*scale[k];
        for(int j=begin[k]+1;j<begin[k+1];++j)r.sub(p[row[j]],val[j]);
        p[k]=r;
    }
    for(int i=0;i<n;++i)out[i]=p[perm[i]];
}
