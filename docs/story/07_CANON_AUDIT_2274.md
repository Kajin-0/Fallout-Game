# 2274 CANON AUDIT & LORE CONSISTENCY NOTES (REV 12)

This document tracks the lore checks performed against *Fallout* (2161), *Fallout 2* (2241–2242), *Fallout 3* (2277), *Fallout: New Vegas* (2281), *Fallout 4* (2287), *Fallout 76*, and the *Fallout* TV series (2296, Seasons 1–2).

---

## 1. Canon Checks & Revisions Applied

| Topic | Verified Canon Fact | Applied Across `docs/story/` |
| :--- | :--- | :--- |
| **Vault 24 clash (*Fallout* TV Season 2)** | *Fallout* Season 2 (Dec 2025) canonized **Vault 24** as a Mojave brainwashing experiment. | Uses **Vault 26**, an unallocated West Coast Vault number across all *Fallout* games, *Van Buren*, the *Fallout Bible*, and TV Seasons 1–2. |
| **Reclamation Bailiff Depots** | No active pre-war robot army occupies NW Nevada in 2281 (*New Vegas*). | Units run on **200-year-old fusion cells** that fail within months of waking; every ending destroys the depots or lets them run down, leaving nothing to explain by 2281. |
| **Brotherhood of Steel Rank** | West Coast Brotherhood uses Knight / Paladin / Scribe—not "Scribe-Knight." | Standardized to **Knight Torrence** across the Story Bible and Act I (`servants/data/dialogs.js` & `zones.js`). |
| **New Reno Families & Van Graff Naming** | "Three Families" is the **New Vegas Strip's** label, not New Reno's. *New Vegas* names Frieda and Gloria Van Graff, not Sylvia. | Removed the "Three Families of New Reno" label (stated simply that **all three families—Wrights, Bishops, Van Graffs—survive to 2281**) and explicitly labeled **Sylvia Van Graff** as an **original character**. |
| **Rose of Sharon Cassidy's age & origin** | Born c. **2244** (37 in FNV 2281 → **~30 in 2274**). Built **Cassidy Caravans** herself; hates Vault City. | Portrayed at **age ~30**; shifted the 2241 bar-shakedown memory to **Sergeant Stark**. |
| **Arcade Gannon's age & rank** | Born **2246** at Navarro (35 in FNV 2281 → **28 in 2274**). Full Followers doctor right before the **2275 NCR–Followers split**. | Portrayed at **age 28**, full Followers physician on a Redding rotation. |
| **NCR–Brotherhood War timing** | **Already active** by 2274 (started after Navarro fell in 2246; BoS raided NCR gold reserves; Operation Sunburst hits in 2276). | Tied active BoS gold raids directly to the 2274 **bottle cap resurgence** in Redding. |
| **Marcus's 2274 destination** | After Broken Hills disbanded, Marcus led mutants to **Black Mountain** first, before Tabitha forced him to found **Jacobstown**. | Kept Marcus camped south of Modoc while **two of his mutants** fight beside you in Broken Hills (eliminating his double-presence), with no rigid year claim for Black Mountain. |
| **2274 Mojave / Hoover Dam / Strip events** | NCR Rangers scouted the Dam in **2273**. In **2274**, President **Aaron Kimball** occupied Hoover Dam and abolished herd/acreage limits; Mr. House recruited the Strip's Three Families, won **Vault 21**, signed the **Treaty of New Vegas**, and **opened the Strip**. | Used the Strip's opening as live news driving New Reno casino panic, and tied Kimball's deregulation to Redding's Brahmin-Baron land grabs. |
| **Redding's status** | **Already NCR** after *Fallout 2*, shifting from thinning gold mines toward **brahmin ranching**; birthplace of the **Van Graffs**. | Framed Redding as a squeezed NCR town mid-transition to ranching, with early Van Graff convoys pushing into New Reno. |
| **Vault City geography & returning FO2 staff** | Vault City is in **Northwestern Nevada** (not California). **Sergeant Stark** (early-to-mid 60s) & **Dr. Troy** (late 60s / early 70s) are **33 years older** than in *Fallout 2* (2241). | Corrected geography throughout and kept Stark & Troy's ages consistent as Auto-Doc-preserved veterans. |
| **Vault 13-born origin vs. 2242 Oil Rig rescue** | Vault 13's dwellers were abducted in 2242 and merged with Arroyo into **New Arroyo**. Vault 8 received **420 spare Water Chips** while Vault 13 received Vault 8's **second G.E.C.K.** (singular). | Reconciled all four Act I origins in *The Vault 13 Diaspora* and kept the 2077 shipping swap strictly as background lore. |
| **Shady Sands / TV Show alignment** | Shady Sands's decline begins in **2277** and its destruction occurs post-2281. | 2274 sits 3 years before 2277; Shady Sands remains the intact NCR capital. |

---

## 2. Act I Code Sync Notes (`servants/data/`)
* `servants/data/dialogs.js`: Corrected plural `"spare G.E.C.K.s"` to singular `"second G.E.C.K."`, fixed 2274 regional news (removed 2277 Capital Wasteland clean-water anachronism and Broken Hills status), aligned Act II preview slides with Northwestern Nevada & Northern California, and standardized **Scribe-Knight Torrence** → **Knight Torrence** (also updated in `servants/data/zones.js`).

---

## 3. REV 12 Editorial & Mechanical Consistency Pass (`docs/story/`)
* **Halvorsen's Shock Beat (`04_ACT4_THE_CHARTER.md`):** Added his explicit shock line (*"I drew a line on a map. I didn't think she'd…"*) when confronted with the *Unincorporated Buffer* ruling hitting his Stacks.
* **Prestige vs. Fallback Witness Hierarchy (`04_ACT4_THE_CHARTER.md`):** Preserved **Lupe Ortega**, **Ada**, and **Sergeant Stark** as prestige witnesses—each concretely granting **1 automatic swing vote** in Part 3 (player's choice of swing broker). Added an always-available fallback (player chooses which remaining companion steps up, or a Stacks elder defaults if none remain) that plays shorter and quieter and grants **0 automatic votes** (unique opening dialogue with Mercer only).
* **Council Floor Hierarchy (`04_ACT4_THE_CHARTER.md`):** Clarified that **physical evidence** permanently binds the Council record and unlocks the stronger ending/epilogue slides, while **leverage/testimony** wins the floor vote with a slightly harder/costlier resolution.
* **Broker Companion Slot & McAllister Tension (`00_STORY_BIBLE.md`, `01_ACT1_VAULT_CITY_BRIDGE.md`, `03_ACT3_RENO_AND_VAULT26.md`, `05_SIDE_QUESTS_AND_COMPANIONS.md`, `04_ACT4_THE_CHARTER.md`):** Clarified **Sal "Ledger" Moretti** (distinct surname from Act I's Gate Guard) as the primary Broker-exclusive companion, while **Corporal McAllister** stays a non-roster Act III contact on heroic/standard runs and is only eligible as a mutually exclusive alternate in the single Broker slot if his Navarro dossier is burned or leveraged on the villain track.
* **Tactical Tool Limits (`00_STORY_BIBLE.md`, `03_ACT3_RENO_AND_VAULT26.md`, `05_SIDE_QUESTS_AND_COMPANIONS.md`, `06_RANDOM_ENCOUNTERS.md`):** Locked **Repo Foreclosure Writ** to Title Guild / Sierra Escrow / debt-flagged merc outfits only (consumable, 1 charge per writ, max 3–4 total) and **Crier Voice-Box** to 1 use per combat / 4-turn cooldown (cannot stun the Chief Bailiff chassis).
* **Low-INT Cost Labels & Clock Discipline (`00`–`06`):** Tagged every Low-INT beat explicitly as **Story/Mechanical Cost**, **Mechanical Risk / Comedy**, or **Pure Comedy**, and kept the intentionally tight **60-day base clock / 72-day sabotage ceiling** intact.
