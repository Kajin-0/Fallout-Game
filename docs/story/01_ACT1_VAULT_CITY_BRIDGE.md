# ACT I → ACT II CONTINUITY BRIDGE (VAULT CITY, 2274 — CANON-VERIFIED)

This document locks the exact handoff from the playable Act I vertical slice (`/home/User/Fallout-Game/servants/`) into Act II (*Unverified*) while keeping *Fallout 2* (2241–2242) → 2274 continuity airtight.

---

## 1. Canon-Tight Reconciliation of Lot #09's "Vault 13-Born" Origin (2242 → 2274)

In *Fallout 2* (2241–2242), the Enclave kidnapped Vault 13's human dwellers, replaced them with intelligent Deathclaws (later wiped out by Frank Horrigan), and the Chosen One rescued the humans from Poseidon Oil Rig to co-found **New Arroyo**.

All four Act I origins (`servants/data/dialogs.js`) fit this history cleanly:
* **`voluntary` / `raided` (Age ~32–34):** Born inside Vault 13 shortly before the 2241 Enclave raid (or rescued as an infant and raised among the Vault 13 elders inside New Arroyo or a northern splinter camp). Your Vault 13 jumpsuit is genuine family stock.
* **`outsideBorn`:** Born on the road or in New Arroyo to Vault 13 survivors or descendants of the 2162 Vault 13 schism that followed the Vault Dweller out.
* **`expelled`:** Expelled by conservative surviving Vault 13 Elders who clung to old Overseer isolationism even after 2242—so Dr. Troy's Act I line (*"Expelled by your own Vault 13 Overseer… just like the original Vault Dweller in 2161"*) holds true without contradicting the 2241 Enclave raid.

---

## 2. Returning *Fallout 2* Vault City Characters in 2274 (+33 Years)

* **Dr. Troy (Chief Medical Officer, Vault 8):** In his late 60s / early 70s—silver-haired, deeply respected, still running Vault 8's medical bay thanks to Auto-Doc care. Remembers when the Chosen One smuggled him Jet to synthesize the Jet Antidote in 2241.
* **Sergeant Stark (Vault City Security Chief):** In his early-to-mid 60s—a grizzled, iron-jawed career officer who served under First Citizen Lynette in 2241 and despises New Reno/corporate meddling in Vault City security.
* **The Spittoon (Outer Courtyard Bar):** Formerly owned in 2241 by **John Cassidy** (companion of the Chosen One and father of **Rose of Sharon Cassidy**). Sergeant Stark still remembers shaking down John Cassidy behind the bar in 2241—a bitter detail you can bring up with Cass in Act II.

---

## 3. Act I Choices Carried Forward

| Act I Flag / Quest | Act II–IV Payoff |
| :--- | :--- |
| **Origin (`voluntary`, `raided`, `expelled`, `outsideBorn`)** | Changes who recognizes your family during **The Vault 13 Diaspora** side quest and how **Vault 26's** scanner greets you. |
| **Connar's 2268 Final Holodisk** | Recovered from the Overflow Cistern & played for Marta, Old Sneed, and Roxy → unites all three Stacks cells into a **United Stacks Delegation** in Act IV. |
| **Murder on Citizen's Walk (Probate Clerk Guthrie)** | `exposed`: Halvorsen enters Act II under house arrest (**Beatrice Lindqvist** takes over operations). `blackmailed`: Halvorsen feeds you Title Guild intel in Act III. `framedHollis`: Dr. Troy's clinic is understaffed in Act IV. *(Verify Act I murder/probate flags before locking any confession in Act II.)* |
| **Relay 04 — Ghosts of Navarro (`halden` / `hale`)** | Sided with **Scribe-Knight Torrence**: Brotherhood scouts grant safe passage in New Reno and help crack CENSUS-NET's signal. Spared **Corporal McAllister**: McAllister surfaces in New Reno with a backdoor into Vault 26 and a lead to **Navarro Ruins**. Sold disk to **Halvorsen**: Vault 26 security is heavier. |
| **The Bounty on Della (`dornResolved`)** | Freed Della & handled Butch → Della opens doors in **Modoc**, and Butch's old gang boss in **The Den** puts a price on your head. Sold Della to Butch → Modoc homesteaders meet you with shotguns. |
| **Trix (`bexCisternAlly`)** | Survives Act I → full Act II companion with their raided-caravan revenge arc stretching from **The Den** to **Redding**. |
| **Vault 8 Water Chip Relic** | Pocketed from Vault 8's infamous shipping-error crate → triggers unique dialogue with **Lenny** in Gecko and **Vault 26's Quartermaster bots**. |
| **Dr. Troy Auto-Doc Memory** | Proves Halvorsen ordered your `UNVERIFIED` stamp to trap you inside the walls—a killer piece of **Leverage** in Act IV. |

---

## 4. How All 11 Act I Endings Launch Act II

No matter how Day 3 ends in Central Council Chamber, you walk out with **Calloway's Brass Cylinder**—a dead-man's warning pointing northeast to **Gecko**, west to **Modoc**, and southwest to **Redding**:

> *"If they put Lot #09 on the block, they've already started the wipe. Sixty days until the NCR vote. Find the three signal taps before CENSUS-NET locks the northern border."*

| Act I Outcome (`act1Outcome`) | Starting Street Status | Starting Sponsor / Pursuer | Act II Opening Beat |
| :--- | :--- | :--- | :--- |
| **`reformist`** *(Marsh's Bond)* | Clean (Marsh's Writ) | **Sponsor:** Councilor Marsh. **Pursuer:** Halvorsen's fixers. | Marsh sends you north to find out why Gecko's power treaty is suddenly flagged for shutdown. |
| **`charter`** *(Calloway's Article IV)* | Clean (Free Wastelander) | **Sponsor:** Independent. **Pursuer:** Title Guild bounty crews. | Leave through the front gate free; a courier slips Calloway's brass cylinder into your pack outside the wall. |
| **`citizenExam`** *(Proconsul's 100%)* | Clean (Provisional Citizen) | **Sponsor:** Vault City. **Pursuer:** Hardliner resentment + frontier distrust. | Guards salute at the gate, while Gecko ghouls and Redding miners eye your crisp Citizen papers with suspicion until you prove yourself. |
| **`mainframe`** *(Vault 8 Override)* | Flagged (System Ghost) | **Sponsor:** None. **Pursuer:** Title Guild tech-hunters. | Your override pinged **Vault 26's** mainframe; Pip-Boy frequency 88.4 greets you as *"SUB-ADMINISTRATOR 13."* |
| **`scandal`** *(Guthrie Indictment)* | Clean (Council Witness) | **Sponsor:** Marsh + Dr. Troy. **Pursuer:** Halvorsen's Reno backers. | Halvorsen is under house arrest; his New Reno partners move the wipe up by 5 days and put heavier Reno hunter squads on the northern roads. |
| **`ncr`** *(Castellano's Witness)* | Clean (NCR Witness) | **Sponsor:** Deputy Commissioner Frank Castellano. **Pursuer:** Anti-NCR militias & Halvorsen's fixers. | Castellano puts you on an NCR supply wagon heading west toward Redding to investigate why living towns are showing up "empty." |
| **`forged`** *(Notary Seal)* | Flagged (Forged Papers) | **Sponsor:** Marta's underground. **Pursuer:** Vault City Patrols. | Papers pass casual gates, but heavy checkpoints risk spotting the fake stamp. |
| **`gate`** *(Old Sneed's Exodus)* | Wanted (VC Bounty) | **Sponsor:** Old Sneed & Trix. **Pursuer:** Acquisition Rangers. | Crawl out of the Gecko maintenance conduit at dawn with Sneed's tunnel map and a 500-cap bounty racing down the wire. |
| **`bell`** *(Roxy's Blackout)* | Wanted (High Heat) | **Sponsor:** Roxy & The Bell. **Pursuer:** Stark's pursuit squad. | Escape into the dark while floodlights are dead; Roxy rides northeast with you toward Gecko. |
| **`chiefServant`** *(Collaborator)* | Clean (Council Agent) | **Sponsor:** Councilor Halvorsen. **Pursuer:** Stacks exiles & Roxy's cell. | **Insider / Ruthless Route:** Halvorsen sends you out to "check" the three signal taps for the Title Guild—stay loyal or knife him later. |
| **`outlaw`** *(Blood on Council Floor)* | Wanted (Shoot-on-Sight) | **Sponsor:** None. **Pursuer:** Vault City & Den bounty hunters. | Shoot your way clear of Vault City; only smugglers, Gecko back-alleys, and New Reno's underworld will deal with you. |
| **`indentured`** *(Failure → Breakout)* | Wanted (Escaped Laborer) | **Pursuer:** Corrections Escort. | Playable 20-minute **Work-Gang Breakout** on the Gecko pipeline road (aided by Trix, Sneed, or a radscorpion ambush) to rejoin Act II. |
