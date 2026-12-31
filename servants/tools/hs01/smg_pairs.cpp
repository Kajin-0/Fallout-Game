// Two BVHs sharing a position stream with disjoint triangle ranges.
#include "contact.cpp"
namespace {
void visit(Tree &a, Tree &b, int u, int v) {
  auto &n = a.nodes[u];
  auto &m = b.nodes[v];
  if (!n.box.overlaps(m.box)) return;
  if (n.left >= 0 && (m.left < 0 || n.j-n.i >= m.j-m.i)) {
    visit(a,b,n.left,v);
    visit(a,b,n.right,v);
  } else if (m.left >= 0) {
    visit(a,b,u,m.left);
    visit(a,b,u,m.right);
  } else {
    for (int i=n.i;i<n.j;i++) for (int j=m.i;j<m.j;j++) {
      if (!a.boxes[i].overlaps(b.boxes[j])) continue;
      int x=a.order[i], y=b.order[j];
      if (!a.cut(a.fs[x],b.fs[y])) continue;
      if (a.total<a.capacity) {
        a.pairs[2*a.total]=x;
        a.pairs[2*a.total+1]=y;
      }
      ++a.total;
    }
  }
}
}
extern "C" int between(Tree *a, Tree *b,const V *v,int *out,int size){
  a->xyz=b->xyz=v;
  a->capacity=size;
  a->pairs=out;
  a->total=0;
  a->refit();
  b->refit();
  visit(*a,*b,0,0);
  return a->total;
}
