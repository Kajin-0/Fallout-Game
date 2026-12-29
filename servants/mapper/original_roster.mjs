// Distinct from the player's body selector and the existing city cast.
// A profile grants a drawing registration only. It never grants an item,
// faction, hostile disposition, reward or a change to the occupied hex.
export const originalRoster={
  Brahmin:{id:102,damage:[3,7],verb:' butts'},
  MoleRat:{id:108,damage:[2,5]},
  GiantAnt:{id:110,damage:[1,3],verb:' pinches'},
  FireGecko:{id:113,damage:[3,7],verb:' breathes fire',energy:'fire',range:5},
  GoldenGecko:{id:114,damage:[3,7]},
  Mantis:{id:117,damage:[2,4],verb:' strikes'},
  Dog:{id:104,scale:.86,overlay:(t,a)=>!!(t.roadDog&&!t.dead&&a?.kind==='npcPunch'&&a.attacker===t)}
}
export const originalSkins=Object.keys(originalRoster).filter(k=>!originalRoster[k].overlay)
