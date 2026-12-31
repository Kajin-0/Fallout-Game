// Offline audit of indexed surface edits, using the production crossing predicate.
// Count proper, nonadjacent triangle pairs with at least one edited triangle.
#include "../animation/surface.cpp"

namespace {
bool adjacent(const int *a, const int *b) {
    for(int i=0;i<3;i++)
        for(int j=0;j<3;j++)
            if(a[i]==b[j]) return true;
    return false;
}
struct Query {
    const Tree& tree;
    const int* ids;
    const unsigned char* changed;
    int limit;
    int* output;
    int count=0;

    void visit(int i, const Box& box, int id) {
        const Node& node=tree.nodes[id];
        if(!box.meets(node.box)) return;
        if(node.left>=0) {
            visit(i,box,node.left);
            visit(i,box,node.right);
            return;
        }
        for(int j=node.a;j<node.b;++j) {
            int k=tree.indices[j];
            if((changed[k] && i>=k) || !box.meets(tree.tris[k])) continue;
            if(adjacent(ids+3*i,ids+3*k) || !hit(tree.tris[i],tree.tris[k])) continue;
            if(count<limit) {
                output[count*2]=std::min(i,k);
                output[count*2+1]=std::max(i,k);
            }
            count++;
        }
    }
};
}

// Inputs are triangle count, XYZ doubles, three vertex indices per triangle,
// one flag byte per triangle and capacity in output pairs. A larger return
// value than capacity means the caller must enlarge the buffer and retry.
extern "C" int patch_crossings(int n, const V* points, const int* ids,
                               const unsigned char* changed, int capacity, int* pairs) {
    std::vector<Tri> tris(n);
    Box bounds;
    for(int i=0;i<n;++i) {
        for(int j=0;j<3;++j) {
            tris[i][j]=points[ids[i*3+j]];
            if(changed[i]) bounds.add(tris[i][j]);
        }
    }
    Tree tree(tris.data(),n,bounds);
    if(tree.nodes.empty()) return 0;
    Query q{tree,ids,changed,capacity,pairs};
    for(int i=0;i<n;++i) if(changed[i]) {
        Box b;
        for(auto p:tris[i]) b.add(p);
        q.visit(i,b,0);
    }
    return q.count;
}
