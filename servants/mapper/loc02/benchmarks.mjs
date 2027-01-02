// The browser and headless author expose the same fixed briefs. Only
// supported presets appear here. A benchmark cannot name a file or script.
export const studies=Object.freeze([
  ['dusthaven','Dusthaven · water stop',271001,1]
].map(([id,label,seed,maps])=>Object.freeze({
  version:2,recipe:'study/'+id,label,seed,maps,group:'Field studies',library:true
})))
