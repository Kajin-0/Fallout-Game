// Refit a triangle BVH for every evaluated surface. No weight/part filtering.
// Non-coplanar triangle interiors are tested even for a shared vertex.
// Coplanar contact, shared edges and single-point tangencies are not cuts.
#include <algorithm>
#include <array>
#include <cmath>
#include <cstdint>
#include <numeric>
#include <vector>
namespace {
using V = std::array<double, 3>;
using F = std::array<int, 3>;
V operator-(V a, V b) { return {a[0] - b[0], a[1] - b[1], a[2] - b[2]}; }
V cross(V a, V b) {
  return {a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2],
          a[0] * b[1] - a[1] * b[0]};
}
double dot(V a, V b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
struct Box {
  V lo = {1e8, 1e8, 1e8}, hi = {-1e8, -1e8, -1e8};
  void add(V p) {
    for (int k = 0; k < 3; ++k) {
      lo[k] = std::min(lo[k], p[k]);
      hi[k] = std::max(hi[k], p[k]);
    }
  }
  void add(const Box &b) {
    add(b.lo);
    add(b.hi);
  }
  bool overlaps(const Box &b) const {
    return lo[0] <= b.hi[0] && hi[0] >= b.lo[0] && lo[1] <= b.hi[1] &&
           hi[1] >= b.lo[1] && lo[2] <= b.hi[2] && hi[2] >= b.lo[2];
  }
};
struct Node {
  int i, j, left = -1, right = -1;
  Box box;
};
struct Tree {
  std::vector<F> fs;
  std::vector<int> order;
  std::vector<Node> nodes;
  std::vector<Box> boxes;
  const V *xyz = nullptr;
  int total = 0, capacity = 0;
  int *pairs = nullptr;
  int build(int i, int j, const std::vector<V> &center) {
    int id = nodes.size();
    nodes.push_back({i, j});
    if (j - i > 5) {
      Box box;
      for (int p = i; p < j; ++p)
        box.add(center[order[p]]);
      V span = box.hi - box.lo;
      int axis = std::max_element(span.begin(), span.end()) - span.begin();
      int mid = (i + j) / 2;
      std::nth_element(
          order.begin() + i, order.begin() + mid, order.begin() + j,
          [&](int a, int b) { return center[a][axis] < center[b][axis]; });
      int l = build(i, mid, center), r = build(mid, j, center);
      nodes[id].left = l;
      nodes[id].right = r;
    }
    return id;
  }
  Tree(int n, const F *f, const V *rest) : fs(f, f + n), order(n), boxes(n) {
    std::iota(order.begin(), order.end(), 0);
    std::vector<V> center(n);
    for (int i = 0; i < n; ++i)
      for (int j : fs[i])
        for (int k = 0; k < 3; ++k)
          center[i][k] += rest[j][k] / 3;
    build(0, n, center);
  }
  void refit() {
    for (auto it = nodes.rbegin(); it != nodes.rend(); ++it) {
      Box b;
      if (it->left < 0) {
        for (int i = it->i; i < it->j; ++i) {
          Box t;
          for (int j : fs[order[i]])
            t.add(xyz[j]);
          boxes[i] = t;
          b.add(t);
        }
      } else {
        b = nodes[it->left].box;
        b.add(nodes[it->right].box);
      }
      it->box = b;
    }
  }
  // Intersect both triangle interiors with the line of their planes.
  bool section(F a, F b, V &normal, V &dist) const {
    V p = xyz[b[0]];
    normal = cross(xyz[b[1]] - p, xyz[b[2]] - p);
    double e = 1.e-10 * std::sqrt(dot(normal, normal));
    for (int i = 0; i < 3; i++) {
      double d = dot(normal, xyz[a[i]] - p);
      dist[i] = std::abs(d) <= e ? 0 : d;
    }
    return std::min({dist[0], dist[1], dist[2]}) < 0 &&
           std::max({dist[0], dist[1], dist[2]}) > 0;
  }
  std::array<double, 2> interval(F f, V d, int axis) const {
    double lo = 1e8, hi = -1e8;
    for (int i = 0; i < 3; i++) {
      int j = (i + 1) % 3;
      double t = xyz[f[i]][axis];
      if (d[i] * d[j] < 0)
        t += (xyz[f[j]][axis] - t) * (d[i] / (d[i] - d[j]));
      else if (d[i] != 0)
        continue;
      lo = std::min(lo, t);
      hi = std::max(hi, t);
    }
    return {lo, hi};
  }
  bool cut(F a, F b) const {
    V p, q, u, v;
    if (!section(a, b, p, u) || !section(b, a, q, v))
      return false;
    V dir = cross(p, q);
    int k = 0;
    for (int j = 1; j < 3; j++)
      if (std::abs(dir[j]) > std::abs(dir[k]))
        k = j;
    auto x = interval(a, u, k), y = interval(b, v, k);
    return std::min(x[1], y[1]) - std::max(x[0], y[0]) > 1e-10;
  }
  void scan(int u, int v) {
    const auto &a = nodes[u];
    const auto &b = nodes[v];
    if (u != v && !a.box.overlaps(b.box))
      return;
    if (u == v && a.left >= 0) {
      scan(a.left, a.left);
      scan(a.left, a.right);
      scan(a.right, a.right);
    } else if (a.left >= 0 && (b.left < 0 || a.j - a.i >= b.j - b.i)) {
      scan(a.left, v);
      scan(a.right, v);
    } else if (b.left >= 0) {
      scan(u, b.left);
      scan(u, b.right);
    } else {
      for (int i = a.i; i < a.j; ++i)
        for (int j = (u == v ? i + 1 : b.i); j < b.j; ++j) {
          if (!boxes[i].overlaps(boxes[j]))
            continue;
          int x = order[i], y = order[j];
          if (cut(fs[x], fs[y])) {
            if (total < capacity) {
              pairs[2 * total] = std::min(x, y);
              pairs[2 * total + 1] = std::max(x, y);
            }
            ++total;
          }
        }
    }
  }
};
} // namespace
extern "C" void *index_mesh(int n, const F *f, const V *v) {
  return new Tree(n, f, v);
}
extern "C" void retire_mesh(Tree *p) { delete p; }
extern "C" int contacts(Tree *t, const V *v, int *out, int size) {
  t->xyz = v;
  t->capacity = size;
  t->pairs = out;
  t->total = 0;
  t->refit();
  t->scan(0, 0);
  return t->total;
}

// Point-in-shell for a closed triangle stream. Three non-axis-aligned rays,
// adjacent hits on the same plane counted once per ray.
extern "C" int inside_shell(const Tree *tree, int first, int last,
                            const V *point) {
  const V rays[] = {
      {.3671, 1., .5279}, {1., -.3711, .7913}, {-.4771, .2511, 1.}};
  int votes = 0;
  for (auto r : rays) {
    std::vector<double> hits;
    const V *v = tree->xyz;
    std::vector<int> visit = {0};
    while (!visit.empty()) {
      int node = visit.back();
      visit.pop_back();
      const auto &n = tree->nodes[node];
      double t0 = 0, t1 = 1e12;
      for (int j = 0; j < 3; ++j) {
        double x = (n.box.lo[j] - (*point)[j]) / r[j],
               y = (n.box.hi[j] - (*point)[j]) / r[j];
        t0 = std::max(t0, std::min(x, y));
        t1 = std::min(t1, std::max(x, y));
      }
      if (t0 > t1)
        continue;
      if (n.left >= 0) {
        visit.push_back(n.left);
        visit.push_back(n.right);
        continue;
      }
      for (int k = n.i; k < n.j; k++) {
        int i = tree->order[k];
        if (i < first || i > last)
          continue;
        auto t = tree->fs[i];
        auto a = v[t[0]], b = v[t[1]], c = v[t[2]];
        auto e = b - a, g = c - a, h = cross(r, g);
        auto d = dot(e, h);
        if (std::abs(d) < 1e-17)
          continue;
        auto p = *point - a;
        double u = dot(p, h) / d;
        if (u < 0 || u > 1)
          continue;
        double w = dot(r, cross(p, e)) / d;
        if (w < 0 || u + w > 1)
          continue;
        double distance = dot(g, cross(p, e)) / d;
        if (distance > 1.e-10)
          hits.push_back(distance);
      }
    }
    std::sort(hits.begin(), hits.end());
    int n = 0;
    double last = -1.;
    for (auto x : hits)
      if (x - last > 1.e-9) {
        ++n;
        last = x;
      }
    votes += n % 2;
  }
  return votes >= 2;
}
