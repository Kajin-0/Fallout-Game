// g++ -O3 -fPIC -std=c++17 -shared rig_intersections.cpp -o "$O/rig_intersections.so"
// Refit one hierarchy per anatomical region. All faces participate, including
// mixed skin weights. No triangle soup welding, adjacency radius or pair cap.
#include <algorithm>
#include <array>
#include <cmath>
#include <numeric>
#include <vector>
namespace {
using V = std::array<double, 3>;
using F = std::array<int, 3>;
using Tri = std::array<V, 3>;
V operator-(V a, V b) { return {a[0] - b[0], a[1] - b[1], a[2] - b[2]}; }
V operator+(V a, V b) { return {a[0] + b[0], a[1] + b[1], a[2] + b[2]}; }
V operator*(V a, double s) { return {a[0] * s, a[1] * s, a[2] * s}; }
double dot(V a, V b) { return a[0] * b[0] + a[1] * b[1] + a[2] * b[2]; }
V cross(V a, V b) {
    return {a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]};
}
struct Box {
    V l = {1e8, 1e8, 1e8}, h = {-1e8, -1e8, -1e8};
    void add(V x) {
        for (int k = 0; k < 3; k++) {
            l[k] = std::min(l[k], x[k]);
            h[k] = std::max(h[k], x[k]);
        }
    }
    void add(const Box &b) {
        add(b.l);
        add(b.h);
    }
    bool meets(const Box &b) const {
        for (int k = 0; k < 3; k++)
            if (h[k] < b.l[k] || l[k] > b.h[k])
                return false;
        return true;
    }
};
V normal(const Tri &t) { return cross(t[1] - t[0], t[2] - t[0]); }
// Intersect each face with the other plane, then overlap intervals on
// the common line. Reject zero length contact and edges lying in a plane.
bool interval(const Tri &t, V p, V n, V &a, V &b) {
    double eps = 1e-10 * std::sqrt(dot(n, n));
    V d = {dot(t[0] - p, n), dot(t[1] - p, n), dot(t[2] - p, n)};
    if (std::min({d[0], d[1], d[2]}) >= -eps || std::max({d[0], d[1], d[2]}) <= eps)
        return false;
    bool first = true;
    for (int i = 0; i < 3; i++) {
        int j = (i + 1) % 3;
        if ((d[i] < 0) == (d[j] < 0))
            continue;
        (first ? a : b) = t[i] + (t[j] - t[i]) * (d[i] / (d[i] - d[j]));
        first = false;
    }
    return true;
}
bool separates(const Tri &a, const Tri &b, V n) {
    for (int i = 0; i < 3; i++) {
        V axis = cross(n, a[(i + 1) % 3] - a[i]);
        double tol = 1e-10 * std::sqrt(dot(axis, axis));
        if (dot(b[0] - a[i], axis) <= tol && dot(b[1] - a[i], axis) <= tol &&
            dot(b[2] - a[i], axis) <= tol)
            return true;
    }
    return false;
}
int contact(const Tri &a, const Tri &b, V &x) {
    V m = normal(a), n = normal(b), l = cross(m, n);
    double s = dot(l, l), p = dot(m, m) * dot(n, n);
    if (!p)
        return 0;
    if (s < 1e-20 * p) {
        if (std::abs(dot(a[0] - b[0], n)) > 1e-10 * std::sqrt(dot(n, n)) || separates(a, b, m) ||
            separates(b, a, n))
            return 0;
        x = (a[0] + a[1] + a[2] + b[0] + b[1] + b[2]) * (1. / 6.);
        return 2; // coplanar positive area; representative marker only
    }
    V u, v, w, z;
    if (!interval(a, b[0], n, u, v) || !interval(b, a[0], m, w, z))
        return 0;
    if (dot(v - u, l) < 0)
        std::swap(u, v);
    if (dot(z - w, l) < 0)
        std::swap(w, z);
    if (dot(w - u, l) > 0)
        u = w;
    if (dot(z - v, l) < 0)
        v = z;
    if (dot(v - u, l) <= 1e-10 * std::sqrt(s))
        return 0;
    x = (u + v) * .5;
    return 1;
}
struct Node {
    Box box;
    int i, j, left = -1, right = -1;
};
struct Hit {
    int a, b, kind;
    V point;
};
struct Tree {
    std::vector<Node> nodes;
    std::vector<int> order, roots;
    std::vector<Box> boxes;
    std::vector<F> faces;
    std::vector<Hit> hits;
    const V *pts;
    Tri tri(int i) const {
        auto f = faces[i];
        return {pts[f[0]], pts[f[1]], pts[f[2]]};
    }
    Tree(int n, const F *f, const V *x, const int *zone) : order(n), boxes(n), faces(f, f + n), pts(x) {
        std::iota(order.begin(), order.end(), 0);
        std::sort(order.begin(), order.end(), [&](int a, int b) { return zone[a] < zone[b]; });
        for (int i = 0, j; i < n; i = j) {
            for (j = i + 1; j < n && zone[order[i]] == zone[order[j]]; j++) {
            }
            roots.push_back(build(i, j));
        }
    }
    int build(int i, int j) {
        int id = nodes.size();
        nodes.emplace_back();
        Node a;
        a.i = i;
        a.j = j;
        if (j - i > 4) {
            Box b;
            for (int t = i; t < j; t++)
                for (V v : tri(order[t]))
                    b.add(v);
            V d = b.h - b.l;
            int k = std::max_element(d.begin(), d.end()) - d.begin();
            auto key = [&](int f) {
                auto r = tri(f);
                return r[0][k] + r[1][k] + r[2][k];
            };
            int mid = (i + j) / 2;
            std::nth_element(order.begin() + i, order.begin() + mid, order.begin() + j,
                             [&](int r, int s) { return key(r) < key(s); });
            a.left = build(i, mid);
            a.right = build(mid, j);
        }
        nodes[id] = a;
        return id;
    }
    void compare(int i, int j) {
        const auto &a = nodes[i], &b = nodes[j];
        if (i != j && !a.box.meets(b.box))
            return;
        if (i == j && a.left >= 0) {
            compare(a.left, a.left);
            compare(a.left, a.right);
            compare(a.right, a.right);
            return;
        }
        if (a.left >= 0 && a.j - a.i >= b.j - b.i) {
            compare(a.left, j);
            compare(a.right, j);
            return;
        }
        if (b.left >= 0) {
            compare(i, b.left);
            compare(i, b.right);
            return;
        }
        for (int r = a.i; r < a.j; r++)
            for (int t = (i == j ? r + 1 : b.i); t < b.j; t++) {
                int u = order[r], v = order[t];
                if (!boxes[u].meets(boxes[v]))
                    continue;
                V x;
                int type = contact(tri(u), tri(v), x);
                if (type)
                    hits.push_back({std::min(u, v), std::max(u, v), type, x});
            }
    }
    int scan(const V *x, const V *end = nullptr, bool distinct = false) {
        pts = x;
        hits.clear();
        for (int i = int(nodes.size()) - 1; i >= 0; i--) {
            auto &a = nodes[i];
            a.box = Box{};
            if (a.left >= 0) {
                a.box.add(nodes[a.left].box);
                a.box.add(nodes[a.right].box);
            } else
                for (int t = a.i; t < a.j; t++) {
                    int u = order[t];
                    Box b;
                    for (V p : tri(u))
                        b.add(p);
                    if (end)
                        for (int p : faces[u])
                            b.add(end[p]);
                    boxes[u] = b;
                    a.box.add(b);
                }
        }
        if (end)
            return 0;
        for (int a : roots)
            for (int b : roots)
                if (a < b || (a == b && !distinct))
                    compare(a, b);
        return int(hits.size());
    }
};
} // namespace
extern "C" {
Tree *prepare(int n, const F *f, const V *x, const int *g) { return new Tree(n, f, x, g); }
void release_tree(Tree *t) { delete t; }
int evaluate(Tree *t, const V *x) { return t->scan(x); }
int between(Tree *t, const V *x) { return t->scan(x, nullptr, true); }
void extract(Tree *t, F *pairs, V *xyz) {
    for (auto &h : t->hits) {
        *pairs++ = {h.a, h.b, h.kind};
        *xyz++ = h.point;
    }
}
}
// Three-axis parity across closed components. Include opposite-direction
// probes (e.g. a wrist vertex inside a finger), even with no crossing.
namespace {
int parity(const Tree &t, int id, V p, int k) {
    auto &node = t.nodes[id];
    int a = (k + 1) % 3, b = (k + 2) % 3;
    Box box = node.box;
    if (p[k] >= box.h[k] || p[a] < box.l[a] || p[a] > box.h[a] || p[b] < box.l[b] || p[b] > box.h[b])
        return 0;
    if (node.left >= 0)
        return parity(t, node.left, p, k) ^ parity(t, node.right, p, k);
    int odd = 0;
    for (int z = node.i; z < node.j; z++) {
        auto x = t.tri(t.order[z]);
        auto u = x[1] - x[0], v = x[2] - x[0], w = p - x[0];
        double det = u[a] * v[b] - u[b] * v[a];
        if (std::abs(det) < 1e-18)
            continue;
        double s = (w[a] * v[b] - w[b] * v[a]) / det, r = (u[a] * w[b] - u[b] * w[a]) / det;
        if (s >= 0 && r >= 0 && r + s < 1 && s * u[k] + r * v[k] > w[k])
            odd ^= 1;
    }
    return odd;
}
} // namespace
extern "C" void containment(Tree *t, const V *v, int n, const int *comp, int count, unsigned char *out) {
    t->pts = v;
    std::vector<Box> bb(count);
    std::vector<std::vector<int>> roots(count);
    for (int r : t->roots) {
        int g = comp[t->faces[t->order[t->nodes[r].i]][0]];
        roots[g].push_back(r);
        bb[g].add(t->nodes[r].box);
    }
    for (int i = 0; i < n; i++)
        for (int g = 0; g < count; g++) {
            if (comp[i] == g)
                continue;
            V p = v[i] + V{3.133e-10, -1.76e-10, 2.23e-10};
            Box q;
            q.add(p);
            if (!bb[g].meets(q))
                continue;
            for (int k = 0; k < 3; k++) {
                int bit = 0;
                for (int r : roots[g])
                    bit ^= parity(*t, r, p, k);
                out[i * count + g] += bit;
            }
        }
}
// Limited continuous check for moving vertex / moving triangle crossings.
// Use relative swept boxes, then bracket roots of signed volume with its
// cubic Bernstein coefficients. Excludes tangencies and edge/edge events.
namespace {
bool vf(const Tri &s, const Tri &t, int depth = 0) {
    for (int k = 0; k < 3; k++) {
        if ((s[0][k] > 0 && s[1][k] > 0 && s[2][k] > 0 && t[0][k] > 0 && t[1][k] > 0 && t[2][k] > 0) ||
            (s[0][k] < 0 && s[1][k] < 0 && s[2][k] < 0 && t[0][k] < 0 && t[1][k] < 0 && t[2][k] < 0))
            return false;
    }
    V c = cross(s[1], s[2]), d = cross(t[1], t[2]), e = cross(s[1], t[2]) + cross(t[1], s[2]);
    double a = dot(s[0], c), b = dot(t[0], d), u = dot(s[0], e) + dot(t[0], c),
           v = dot(t[0], e) + dot(s[0], d);
    if (a * b == 0 && a != b) {
        const auto &r = (a == 0 ? s : t);
        V n = normal(r);
        bool interior = true;
        for (int j = 0; j < 3; j++)
            interior &= dot(cross(r[j], r[(j + 1) % 3]), n) > 0;
        if (interior)
            return true;
    }
    if ((a >= 0 && b >= 0 && u >= 0 && v >= 0) || (a <= 0 && b <= 0 && u <= 0 && v <= 0))
        return false;
    Tri mid;
    for (int j = 0; j < 3; j++)
        mid[j] = (s[j] + t[j]) * .5;
    if (depth < 19)
        return vf(s, mid, depth + 1) || vf(mid, t, depth + 1);
    if (a * b > 0)
        return false;
    V n = normal(mid);
    for (int j = 0; j < 3; j++)
        if (dot(cross(mid[j], mid[(j + 1) % 3]), n) <= 0)
            return false;
    return true;
}
void trace(Tree *t, const V *end, int id, int i, const Box &box) {
    auto &node = t->nodes[id];
    if (!node.box.meets(box))
        return;
    if (node.left >= 0) {
        trace(t, end, node.left, i, box);
        trace(t, end, node.right, i, box);
        return;
    }
    for (int j = node.i; j < node.j; j++) {
        int k = t->order[j];
        if (!box.meets(t->boxes[k]))
            continue;
        F f = t->faces[k];
        if (f[0] == i || f[1] == i || f[2] == i)
            continue;
        Tri x, y;
        for (int p = 0; p < 3; p++) {
            x[p] = t->pts[f[p]] - t->pts[i];
            y[p] = end[f[p]] - end[i];
        }
        if (vf(x, y))
            t->hits.push_back({i, k, 3, {}});
    }
}
} // namespace
extern "C" int swept(Tree *t, const V *start, const V *end, int n) {
    t->scan(start, end);
    for (int i = 0; i < n; i++) {
        Box b;
        b.add(start[i]);
        b.add(end[i]);
        for (int r : t->roots)
            trace(t, end, r, i, b);
    }
    return int(t->hits.size());
}
