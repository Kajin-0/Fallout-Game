// Distinct from the player's body selector and the existing city cast.
// A profile grants a drawing registration only. It never grants an item,
// faction, hostile disposition, reward or a change to the occupied hex.
export const originalRoster={
  FieldCombat:{id:124}, FieldLeather:{id:125}, FieldJacket:{id:126}, FieldMetal:{id:127},
  FieldHand:{id:101}, Physician:{id:103}, RoadLocal:{id:106}, Child:{id:123},
  Homesteader:{id:128}, Settler:{id:129}, StreetLocal:{id:131}, VaultWorker:{id:132},
  Farmer:{id:140}, RaggedRobe:{id:144},
  Ghoul:{id:105}, GlowingGhoul:{id:116},
  SuperMutant:{id:109}, MutantLeather:{id:121},
  Centaur:{id:111,damage:[4,9],verb:' strikes'},
  Floater:{id:112,damage:[4,8],verb:' lashes'},
  MutantPlant:{id:118,damage:[2,5],verb:' snaps',rooted:true},
  Wanamingo:{id:122,damage:[5,10],verb:' lashes'},
  Brahmin:{id:102,damage:[3,7],verb:' butts'},
  MoleRat:{id:108,damage:[2,5]},
  GiantAnt:{id:110,damage:[1,3],verb:' pinches'},
  FireGecko:{id:113,damage:[3,7],verb:' breathes fire',energy:'fire',range:5},
  GoldenGecko:{id:114,damage:[3,7]},
  Mantis:{id:117,damage:[2,4],verb:' strikes'},
  Dog:{id:104,scale:.86,overlay:(t,a)=>!!(t.roadDog&&!t.dead&&a?.kind==='npcPunch'&&a.attacker===t)}
}
export const originalSkins=Object.keys(originalRoster).filter(k=>!originalRoster[k].overlay)
