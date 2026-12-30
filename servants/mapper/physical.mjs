// Fixed registration of complete, single-view frames. Old sheet cell and
// paired remaster checked against the supplied FRM at turn 0, key 0.
// id, source, view, source size, signed offset, ink, reviewed crop ink,
// reference raster, contact, RGBA identity. No external assets required.
const frames=[
  ["handcart","cart1.frm","u",[72,55],[10,11],[0,0,72,55],[1,0,223,165],[223,166],[0.45,0.8],"9f7061559ccdb5e1a326fafe4d45199922e810308581b43aee3efea0cd95b5ba"],
  ["steri-bin","sstove1.frm","front",[72,82],[20,4],[0,0,72,82],[0,0,210,247],[210,247],[0.5,0.87],"a7c74b9f144088140aae8ae944bf0825c6202f8405a6780935ea44885a3e6bc7"],
  ["black-pot","pot1.frm","front",[18,21],[0,3],[0,0,18,21],[0,1,60,61],[60,62],[0.5,0.87],"45935464d4f55af3c1619d0033b21c0195a36137d962db040ed874f1cb96c159"],
  ["oil","barrel2.frm","fixed",[32,42],[2,4],[0,0,32,42],[0,1,89,131],[89,131],[0.5,0.902],"1b4f88d0561f07b6895ea566d01a6bd57af9c77b4340ee97649788b763f19eca"],
  ["empty-slatted-box","wepnbox.frm","u",[20,14],[0,0],[0,0,20,14],[0,0,76,56],[76,56],[0.5,0.705],"495e60a975c585d052b07fde6d458c9f9e9cad41ff013c25a69440e439a269a9"],
  ["worn-chair","char02.frm","u",[35,39],[-1,12],[0,0,35,39],[0,0,106,122],[106,122],[0.5,0.87],"6f98e86de743d806e86ebc6c5d317d78f38a0c4b31e087e8129dd3eb01dc9659"],
  ["padded","bvs01.frm","u",[27,49],[-1,5],[0,0,27,49],[1,1,83,149],[84,150],[0.5,0.87],"06773143da79ed58dbecbd9d5d22a3c3afe7f788f6223a30d7dde8735c518980"],
  ["bathtub","tub1.frm","v",[82,83],[18,29],[0,0,82,83],[0,0,248,254],[248,254],[0.5,0.71],"110f27d07a55105f2e529bfd22509d7eeaf1ebcdbd9c2875607fc2fefd3d519f"],
  ["heater","mailbx.frm","u",[30,41],[0,5],[0,0,30,41],[0,0,94,130],[94,130],[0.5,0.85],"1cdd68cdaac63cc346c28fafcc3787adf969a93a7d45ff7df4246d0e93fe28f0"],
  ["striped-cot","bed8.frm","u",[92,84],[33,19],[0,0,92,84],[0,0,274,254],[274,254],[0.5,0.78],"bb7f234ffce94584d59dafc9e780d6ff15b19b829ee5be7587f357ebc049a4a4"],
  ["bent-lantern","flamp4.frm","u",[25,79],[2,4],[0,0,25,79],[1,0,69,234],[69,235],[0.5,0.96],"40e2eaf2a5714d4d283bb4b0b5d4e7bf0fbab3aa0ef61e4a0e05ced3697796b1"],
  ["crop","corn1.frm","front",[27,85],[3,3],[0,0,27,85],[1,1,94,252],[95,253],[0.5,0.91],"aa366271f1b65f7f2b740bf7aeb38a97a2093fcb8fafd7e20b1bdcf2c206382a"],
  ["crop-ears","corn7.frm","front",[27,85],[3,3],[0,0,27,85],[1,1,85,254],[86,255],[0.5,0.9],"14018853ce42cfdc15404019a650974bdf4a1dd1cf835a9c1fa163b2d81c1378"],
]
const registry=new Map()
for(const [id,source,view,size,offset,ink,bounds,pixels,contact,hash] of frames){
  // Retain the surveyed paint contact at the authored pin. Normalize
  // complete visible extents, including transparent *interior* pixels.
  // The original signed pin identifies the source hex, which can differ
  // from the wheel, leg or base selected by the location author.
  const [width,height]=pixels.map((n,i)=>2*n*(ink[i+2]-ink[i])/(bounds[i+2]-bounds[i]))
  registry.set(id,{source,view,size,offset,ink,bounds,pixels,contact,hash,width,height})
}
export function measured(p){
  const f=registry.get(p.id)
  if(!f||p.frameFit||p.survey)return p
  if(p.orientation!==f.view||p.rgbaSHA256!==f.hash||
     !f.pixels.every((v,i)=>p.pixels[i]===v&&p.pivot[i]===f.contact[i]))
    return {...p,fitIssue:'STALE_SILHOUETTE'}
  return {...p,measured:f}
}

// This single-view catalog item also has a published, complete survey
// coating. Keep the existing ground contact while using the same edges.
const mailbox=registry.get('heater')
mailbox.contour={size:mailbox.size,ink:'survey/ink/ea3e777c1ee91103ebd55762.png',
  inkHash:'79aef8e854ff8a055635b33d038d9d46a1864963056881babadc1cf4b950d965',
  align:[-1/30,-1/41,32/30,44/41]}

// A size change in the inspector has a basis. Old, unmarked transforms
// describe an installed part in the document. New edits retain world units.
export function physicalFrame(p,o,reason,game){
  const fit=!reason&&p.calibration
  const seat=(reason!=='STALE_SILHOUETTE'&&reason)||(p.layer==='walls'?'wall joint':p.layer==='roof'?'roof tile':
    p.flat?'floor run':o.onRoof?'roof mount':p.loop?'animated frame':
    !o.worldFrame&&!o.scaleFromFrame&&(o.offset?'installed offset':o.pivot?'custom pivot':
      o.scale!=null&&o.scale!==1?'legacy scale':null))
  const loose=!seat&&p.layer==='props'
  // Use the same signed FRM canvas as the surveyed coat. An explicit
  // pre-registration custom pivot still addresses its old paint bounds.
  const shared=!!(game&&loose&&fit&&!fit.original&&p.frameFit.inkHash&&
    !(o.pivot&&o.scaleFromFrame&&!o.worldFrame))
  const source=shared||!!(game&&loose&&p.measured?.contour)
  const frame=shared?{width:p.frameFit.native[0],height:p.frameFit.native[1],
    pivot:fit.pin.map((v,i)=>v/p.frameFit.native[i])}:fit||(loose&&game&&p.measured)
  const pixels=p.calibration?.original?p.frameFit.pixels:p.pixels
  return {loose,source,registration:reason||seat||(fit?'registered frame':frame?'measured ink':'catalog contact'),
    width:frame?.width??p.width,height:frame?.height||p.height||p.width*pixels[1]/pixels[0],
    pivot:o.pivot||frame?.pivot||p.pivot}
}
