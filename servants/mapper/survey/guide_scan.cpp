// Match original, unscaled, palette-decoded ink against a JPEG guide page.
// No OCR, asset number or remastered colours participate in this search.
#include <algorithm>
#include <cmath>
#include <cstdint>
#include <vector>

struct Point { int dx,dy,v; };
struct Hit { int x,y; double error; };

// A few spread-out probes cheaply reject background. Rank surviving origins
// on all opaque samples. Distinct placements of repeated motifs are retained.
extern "C" int guide_scan(const uint8_t* page, int width, int height,
                          const Point* pts, int n, int w, int h, Hit* out, int limit) {
    if (n < 16 || w>width || h>height || limit<1) return 0;
    std::vector<int> offsets(n);
    for(int k=0;k<n;++k) offsets[k]=pts[k].dy*width+pts[k].dx;
    std::vector<Hit> hits;
    const int probes=std::min(n,48);
    for(int y=0;y<=height-h;++y) {
        const auto* row=page+y*width;
        for(int x=0;x<=width-w;++x) {
            const auto *p=row+x;
            if(p[offsets[0]] < 13 || std::abs(p[offsets[0]]-pts[0].v)>28 ||
               std::abs(p[offsets[1]]-pts[1].v)>28 ||
               std::abs(p[offsets[2]]-pts[2].v)>28) continue;
            int sum=0, k=0;
            for(;k<probes;++k) {
                sum+=std::abs(p[offsets[k]]-pts[k].v);
                if(sum>12*(k+1)+40)break;
            }
            if(k<probes) continue;
            const double maxMean=hits.size()<(size_t)limit?14.0:hits.back().error;
            for(;k<n;++k) {
                sum+=std::abs(p[offsets[k]]-pts[k].v);
                if(sum>maxMean*(k+1)+220)break;
            }
            double mean=double(sum)/n;
            if(k<n||mean>=maxMean)continue;
            auto i=std::find_if(hits.begin(),hits.end(),[&](Hit a){
                return std::abs(a.x-x)<=2&&std::abs(a.y-y)<=2;
            });
            if(i!=hits.end()) {
                if(i->error<=mean)continue;
                hits.erase(i);
            }
            hits.push_back({x,y,mean});
            std::sort(hits.begin(),hits.end(),[](Hit a,Hit b){return a.error<b.error;});
            if(hits.size()>(size_t)limit)hits.pop_back();
        }
    }
    std::copy(hits.begin(),hits.end(),out);
    return int(hits.size());
}
