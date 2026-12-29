// Distinct from the player's body selector and the existing city cast.
// A profile grants a drawing registration only. It never grants an item,
// faction, hostile disposition, reward or a change to the occupied hex.
export const originalRoster={}
export const originalSkins=Object.keys(originalRoster).filter(k=>!originalRoster[k].overlay)
