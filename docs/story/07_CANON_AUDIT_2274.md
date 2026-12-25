# 2274 CANON AUDIT & LORE CONSISTENCY REPORT

This document tracks every deep-lore check performed against *Fallout* (2161), *Fallout 2* (2241–2242), *Fallout 3* (2277), *Fallout: New Vegas* (2281), *Fallout 4* (2287), *Fallout 76*, and the *Fallout* TV series (2296, Seasons 1–2) so dialogue and maps never introduce a canon contradiction.

---

## 1. Critical Canon Catches Resolved

| Issue Caught | Verified Canon Fact | Fix Applied Across `docs/story/` |
| :--- | :--- | :--- |
| **Vault 24 clash (*Fallout* TV Show Season 2)** | *Fallout* Season 2 (Dec 2025) canonized **Vault 24** as a Mojave Vault-Tec brainwashing experiment. | Renamed our Title Guild Vault everywhere to **Vault 26**—completely unallocated across all *Fallout* games, *Van Buren*, the *Fallout Bible*, and TV Seasons 1–2. |
| **Rose of Sharon Cassidy's age & company origin** | Born c. **2244** (37 in FNV 2281 → **~30 in 2274**). Her father John Cassidy vanished east when she was a baby; **Rose built Cassidy Caravans herself** and hates Vault City. | Updated Cass to **age ~30**; shifted the memory of shaking down John Cassidy's bar to **Sergeant Stark** rather than claiming Cass remembers it personally. |
| **Arcade Gannon's age & rank** | Born **2246** at Navarro (35 in FNV 2281 → **28 in 2274**). Already a full Followers doctor/researcher right before the **2275 NCR–Followers split**. | Updated Arcade to **age 28**, full Followers physician on a Redding rotation watching NCR freeze out Followers clinics. |
| **NCR–Brotherhood War timing** | **Already active** by 2274 (started after Navarro fell in 2246; BoS raided NCR gold reserves; Operation Sunburst hits in 2276). | Updated all BoS references to **active covert war** and tied BoS gold raids to the 2274 **bottle cap resurgence**. |
| **Marcus's 2274 destination** | After Broken Hills disbanded, Marcus led mutants to **Black Mountain** first, before Tabitha forced him to found **Jacobstown**. | Kept Marcus's Black Mountain foreshadowing free of rigid year claims given conflicting source dates. |
| **2274 Mojave / Hoover Dam / Strip events** | NCR Rangers scouted the Dam in **2273**. In **2274**, President **Aaron Kimball** occupied Hoover Dam and abolished herd/acreage limits; Mr. House recruited the Three Families, won **Vault 21**, signed the **Treaty of New Vegas**, and **opened the Strip**. | Made the Strip's opening **live news driving New Reno casino panic**, and tied Kimball's 2274 deregulation to Redding's Brahmin-Baron land grabs. |
| **Redding's political & economic status** | Redding **joined the NCR** after *Fallout 2*, shifting from thinning gold mines toward **brahmin ranching**; birthplace of the **Van Graffs**. | Framed Redding as a squeezed **NCR town** mid-transition to ranching, with early Van Graff convoys pushing into New Reno. |
| **New Reno Three Families** | Contested by the **Wrights**, **Van Graffs**, and NCR-aligned **Bishops** (~32-year-old Mr. Bishop, born ~2242). | Featured all three canon families (Chris Wright, Sylvia Van Graff, Mr. Bishop) plus the New Reno Followers clinic—ensuring none can be wiped out. |
| **Vault City geography & returning FO2 staff** | Vault City is in **Northwestern Nevada** (not California). **Sergeant Stark** (early-to-mid 60s) & **Dr. Troy** (late 60s / early 70s) are **33 years older** than in *Fallout 2* (2241). | Corrected geography throughout and aligned Stark & Troy's ages consistently across `00`, `01`, and `07` as Auto-Doc-preserved veterans of the 2241 era. |
| **Vault 13-born origin vs. 2242 Oil Rig rescue** | Vault 13's dwellers were abducted in 2242 and merged with Arroyo into **New Arroyo**. Vault 8 received **420 spare Water Chips** while Vault 13 received Vault 8's **second G.E.C.K.** (singular). | Reconciled all four Act I origins cleanly and kept the 2077 shipping swap strictly as background lore—not as the Act IV climax proof. |
| **Shady Sands / TV Show alignment** | Shady Sands's decline begins in **2277** and its destruction occurs post-2281. | Confirmed 2274 sits 3 years before 2277; Shady Sands remains the intact NCR capital. |
| **Classic *Fallout 2* Frontier Stops (2274)** | **Klamath** (northern trapping outpost), **The Den** (lawless crossroads), **Broken Hills** (uranium depleted/disbanded), **Sierra Army Depot** (Modoc–Reno corridor), and **Navarro** (sacked by NCR c. 2246). | Integrated all five across Rings 2–4+ as full wasteland adventures with authentic *Fallout 2* proximity, natural difficulty progression, and 60-day clock costs—keeping **New Arroyo, Vault 13, Vault 15, San Francisco, and EPA** to wires, rumors, and epilogue horizon beats. |

---

## 2. Note for Existing Act I Code (`servants/data/dialogs.js`)
In `servants/data/dialogs.js:4983`, the plural `"spare G.E.C.K.s"` was corrected to singular `"second G.E.C.K."` to match *Fallout 2*'s Vault 8 Central Computer (two allotted per vault; Vault 8 received one, and its second G.E.C.K. went to Vault 13 in exchange for 420 spare Water Chips). Kept strictly as background lore, never used as the Act IV climax proof.
