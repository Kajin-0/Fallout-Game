// The browser and headless author expose the same fixed briefs. Only
// supported presets appear here. A benchmark cannot name a file or script.
export const studies=Object.freeze([
  ['dusthaven','Dusthaven · water stop',271001,1],
  ['red-junction','Red Junction · freight crossing',271201,3],
  ['ashford','Ashford · irrigation turn',271301,1],
  ['the-hollows','The Hollows · two routes',271401,2],
  ['ironworks','Ironworks · production shift',271501,1],
  ['fort-mercer','Fort Mercer · controlled perimeter',271601,1],
  ['old-providence','Old Providence · alternate streets',271701,1],
  ['station-twelve','Station Twelve · sealed reserve',271801,5]
].map(([id,label,seed,maps])=>Object.freeze({
  version:2,recipe:'study/'+id,label,seed,maps,surface:id!=='station-twelve',group:'Field studies',library:true
})))
