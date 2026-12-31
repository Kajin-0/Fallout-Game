"""Draw unmodified Mapper examples in an offline browser at a 380px field."""

import base64
import os
import sys
from pathlib import Path
from urllib.parse import urlparse

from playwright.sync_api import sync_playwright


def capture(kit, out):
    out.mkdir(parents=True, exist_ok=True)
    code = Path(__file__).resolve().parents[2]

    def serve(route):
        url = urlparse(route.request.url)
        path = url.path.lstrip("/")
        if url.hostname != "local.invalid":
            return route.abort()
        if not path:
            return route.fulfill(content_type="text/html", body="<title>ENV01</title>")
        file = kit / path[11:] if path.startswith("mapper/kit/") else code / path
        if not file.is_file() or not any(
            file.resolve().is_relative_to(d.resolve()) for d in [kit, code]
        ):
            return route.abort()
        route.fulfill(
            path=file,
            **({"content_type": "text/javascript"} if path.endswith(".mjs") else {}),
        )

    with sync_playwright() as play:
        browser = play.chromium.launch(
            executable_path=os.getenv("CHROMIUM"), args=["--no-sandbox"]
        )
        page = browser.new_page()
        page.route("**/*", serve)
        page.goto("http://local.invalid/")
        page.evaluate("""async ()=>{
          const {examples}=await import('/tools/env01/mapper.mjs')
          const {compilePlay}=await import('/mapper/world.mjs')
          const {loadKit,artwork,drawPiece}=await import('/mapper/render.mjs')
          const art=await loadKit({lazy:true,budget:192*1024*1024})
          const all=examples(art.reg)
          window.shot=async id=>{
            const [m]=all.find(([m,d])=>d.id===id)
            const s=compilePlay(m,art.reg)
            await art.prepare(['loam',...Object.values(m.terrain),...m.objects.map(o=>o.proto)])
            const c=document.createElement('canvas')
            c.width=640;c.height=380
            const g=c.getContext('2d')
            g.translate(320,190);g.scale(.375,.375);g.translate(-1012,-650)
            for(const e of s.groundObjects)drawPiece(g,e,art.art)
            const mask=g.getImageData(0,0,640,380).data
            let ink=0
            for(let i=3;i<mask.length;i+=4)ink+=mask[i]>=128?1:0
            artwork(s,art.art).draw(g,false)
            return [c.toDataURL(),ink]
          }
        }""")
        counts = ["card,opaque,field"]
        for key in "courier wheel screen camp flour".split():
            data, ink = page.evaluate("id=>shot(id)", key)
            counts.append(f"{key},{ink},243200")
            (out / (key + ".png")).write_bytes(base64.b64decode(data.split(",")[1]))
        (out.parent.parent / "data" / "generated_ink.csv").write_text(
            "\n".join(counts) + "\n"
        )
        browser.close()


if __name__ == "__main__":
    capture(*map(Path, sys.argv[1:]))
