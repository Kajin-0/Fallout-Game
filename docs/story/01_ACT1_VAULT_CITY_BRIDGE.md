# ACT I → ACT II CONTINUITY BRIDGE (VAULT CITY, 2274 — REV 14)

This document locks the handoff from the playable Act I vertical slice (`/home/User/Fallout-Game/servants/`) into Act II (*Unverified*) while keeping *Fallout 2* (2241–2242) → 2274 continuity intact.

---

## 1. Reconciling Lot #09's "Vault 13-Born" Origin (2242 → 2274)

In *Fallout 2* (2241–2242), the Enclave kidnapped Vault 13's human dwellers, replaced them with intelligent Deathclaws (later wiped out by Frank Horrigan), and the Chosen One rescued the humans from Poseidon Oil Rig to co-found **New Arroyo**.

All six selectable Act I origins (`servants/data/dialogs.js`: `voluntary`, `raided`, `slaver`, `outsideBorn`, `expelled`, `dontRemember`) fit this history and pay off during **The Vault 13 Diaspora** side quest:
* **`voluntary` / `raided` / `slaver` (Age ~32–34):** Born inside Vault 13 shortly before the 2241 Enclave raid (or rescued as an infant and raised among Vault 13 elders inside New Arroyo or a northern splinter camp), before leaving the road voluntarily, being seized by an Acquisition patrol, or getting bought off a Den slaver chain. Your Vault 13 jumpsuit is genuine family stock.
* **`outsideBorn`:** Born on the road or in New Arroyo to Vault 13 survivors or descendants of the 2162 Vault 13 schism that followed the Vault Dweller out.
* **`expelled`:** Expelled by conservative surviving Vault 13 Elders who clung to old Overseer isolationism even after 2242—so Dr. Troy's Act I line (*"Expelled by your own Vault 13 Overseer… just like the original Vault Dweller in 2161"*) holds true.
* **`dontRemember`:** Woke in Processing with collar-intake sedative amnesia; running the Vault 8 Auto-Doc neural-toxicology scan (`originPayoffUsed.autoDocMemory`) recovers Halvorsen's order to stamp your file `UNVERIFIED` and Calloway's bid to protect you.

---

## 2. Returning *Fallout 2* Vault City Characters in 2274 (+33 Years)

* **Dr. Troy (Chief Medical Officer, Vault 8):** In his late 60s / early 70s—silver-haired, still running Vault 8's medical bay thanks to Auto-Doc care. Remembers when the Chosen One smuggled him Jet to synthesize the Jet Antidote in 2241.
* **Sergeant Stark (Vault City Security Chief):** In his early-to-mid 60s—a grizzled career officer who served under First Citizen Lynette in 2241 and despises New Reno meddling in Vault City security.
* **The Spittoon (Outer Courtyard Bar):** Formerly owned in 2241 by **John Cassidy** (companion of the Chosen One and father of **Rose of Sharon Cassidy**). Sergeant Stark still remembers shaking down John Cassidy behind the bar in 2241—a detail you can bring up with Cass in Act II.

---

## 3. Act I Choices Carried Forward

| Act I Flag / Quest | Act II–IV Payoff |
| :--- | :--- |
| **Origin (`voluntary`, `raided`, `slaver`, `outsideBorn`, `expelled`, `dontRemember`)** | Pays off in **The Vault 13 Diaspora** side quest, shaping who recognizes your family and which Heritage Perk you earn. |
| **Connar's 2268 Final Holodisk (`connarLastStandLooted`)** | Recovered from the Overflow Cistern & played for Marta, Old Sneed, and Roxy → unites all three Stacks cells into a **United Stacks Delegation** in Act IV. |
| **Murder on Citizen's Walk (`murderOutcome` — Probate Clerk Guthrie)** | `exposed`: Halvorsen enters Act II under house arrest (in Act IV he appears only as a witness; show him the Stacks on the exemption list and he testifies against Lindqvist). `blackmailed`: Halvorsen feeds you Title Guild intel in Act III. `framedHollis`: Dr. Troy's clinic is understaffed in Act IV. |
| **Relay 04 — Ghosts of Navarro (`haleOutcome` / `bosRecognized`)** | Sided with **Knight Torrence**: Brotherhood scouts grant safe passage in New Reno and help crack CENSUS-NET's signal. Spared **Corporal McAllister** (`talked`): McAllister surfaces in New Reno as a **non-roster Act III contact** with a Vault 26 backdoor and a lead to **Navarro Ruins** (and only becomes eligible as an alternate recruit for the **Broker-exclusive companion slot** if you burn or leverage his Navarro dossier on the villain track). Sold disk to **Halvorsen** (`corvusSold`): Vault 26 security is heavier. |
| **The Bounty on Della (`dornResolved`)** | Freed Della & handled Butch (`duel`, `tricked`, or `joraHidden`) → Della opens doors in **Modoc**, and Butch's old gang boss in **The Den** puts a price on your head. Sold Della to Butch (`soldJora`) → Modoc homesteaders meet you with shotguns. |
| **Trix (`bexCisternAlly`)** | Survives Act I → full Act II companion with their raided-caravan revenge arc stretching from **The Den** to **Redding**. |
| **Vault 8 Water Chip Relic (`waterChipsFound`)** | Pocketed from Vault 8's shipping-error crate → triggers unique dialogue with **Lenny** in Gecko and **Vault 26's Quartermaster bots**. |
| **Dr. Troy Auto-Doc Memory & Autopsy (`originPayoffUsed.autoDocMemory` / `murderClues.autopsy`)** | Proves Halvorsen ordered your `UNVERIFIED` stamp to trap you inside the walls (and confirmed Vault 8 surgical sedative killed Guthrie)—physical proof you can slam down in Act IV. |

---

## 4. Act II Opening Beat: Your Own Death (Day 1 on the Road)

No matter which of the 11 Act I endings got you out of Vault City, Act II opens on **Day 1** with **Barnaby Fitch** waiting on whichever road your exit takes (the Gecko pipeline road by default):

> Day 1. The Gecko pipeline road. A man in a clean coat sits at a folding table in the middle of the road, two riflemen behind him.
>
> “Lot Nine? Good. Saves me the ride.” He turns a paper so you can read it. Your name. A cause of death. Tomorrow's date.
>
> “I do hate to be early,” says Barnaby Fitch. “Would you hold still?”

* **Shoot through the table:** Open fire immediately before the riflemen shoulder their guns.
* **Snatch the certificate and run** for the pipe gallery (Agility / Stealth).
* **Talk him into showing you the signature** (Speech / Psychology)—exposing **Beatrice Lindqvist's** name (and on `chiefServant`, **Halvorsen's** countersignature—your own employer).
* **Low-INT:** *"Is that me? I look tired."* *(Fitch blinks once, then raises his rifles on the next beat.)*
* **Recurring Fitch Carry-Forward:** If **Barnaby Fitch** survives Day 1 (you fled, talked out the signature, or left him breathing), he returns across Acts II–III with freshly **amended death certificates** re-dating your demise after every hub you survive—collectible as **physical harassment proof** or usable as **leveraged witness testimony** on Act IV's Council floor (and his signature can be notarized for Vault 26's **Blank Notice to Vacate**).

However the ambush ends, you are now **Marked Dead**, you hold **Calloway's Brass Cylinder** pointing to the three survey sites (Gecko, Modoc, Redding), and a live **60-day count** starts in your journal (**55 days** on the `scandal` route).

### Why No Day 1 or Local Registrar Can Overturn the Death Certificate
Players cannot short-circuit the plot by walking straight back to Vault City's gate clerk or a county office on Day 1:
* **District Jurisdictional Lock:** Fitch filed the estate under **Northern Reclamation District probate**, which CENSUS-NET only lets a **District Registrar of Record** overturn from the Vault 8 Council terminal during a formal hearing. County adjusters (**Artie Delvecchio**), Redding assay clerks, and roadside notaries (**The Notary Ghoul**) have zero probate jurisdiction to void a District death entry.
* **Compromised Clerks & Pre-Annexation Freeze:** Vault City's outer-gate processing clerks are Halvorsen appointees operating under Lindqvist's pre-annexation probate freeze—turning back any outer-court petition until the full Act IV Charter session convenes.
* **`citizenExam` Courtesy vs. Probate Standing:** Even if you passed Proconsul Mercer's **`citizenExam`** in Act I, your badge confers **Provisional Citizen access** inside the wall, not CENSUS-NET probate adjudication. Guards may salute you at the gate, but your name still reads *Deceased* on the Vault 8 registry until a living **District resident swears under their birth name** on the Council floor in Act IV.

### All 11 Act I Endings (+ Indentured Breakout) — Starting Gear, Sponsors & Pursuers

| Act I Outcome (`act1Outcome`) | Starting Street Status | Starting Sponsor / Pursuer | Road Where Fitch Sets His Table |
| :--- | :--- | :--- | :--- |
| **`reformist`** *(Marsh's Bond)* | Marked Dead (Marsh's Writ) | **Sponsor:** Councilor Marsh. **Pursuer:** Halvorsen's fixers. | Gecko pipeline road, sent north to investigate why Gecko's power treaty is flagged for shutdown. |
| **`charter`** *(Calloway's Article IV)* | Marked Dead (Free Wastelander) | **Sponsor:** Independent. **Pursuer:** Title Guild bounty crews. | Southern highway past the gate; a courier slipped Calloway's brass cylinder into your pack before Fitch steps out. |
| **`citizenExam`** *(Provisional Citizen)* | Marked Dead (Provisional Courtesy) | **Sponsor:** Vault City. **Pursuer:** Hardliner resentment + frontier distrust. | Gecko road; guards saluted your Provisional badge at the gate—courtesy that carries zero weight against CENSUS-NET's probate freeze when Fitch turns the death notice around. |
| **`mainframe`** *(Vault 8 Override)* | Marked Dead / Flagged (System Ghost) | **Sponsor:** None. **Pursuer:** Title Guild tech-hunters. | Outer scrub trail; your override pinged **Vault 26's** mainframe, and Pip-Boy frequency 88.4 greets you as *"SUB-ADMINISTRATOR 13."* |
| **`scandal`** *(Guthrie Indictment)* | Marked Dead (Council Witness) | **Sponsor:** Marsh + Dr. Troy. **Pursuer:** Halvorsen's Reno backers. | Gecko pipeline road; Halvorsen is under house arrest, so Reno partners start the count at **55 days** and put heavier hunter squads on the northern roads. |
| **`ncr`** *(Castellano's Witness)* | Marked Dead (NCR Witness) | **Sponsor:** Deputy Commissioner Frank Castellano. **Pursuer:** Anti-NCR militias & Guild fixers. | West road toward Modoc/Redding; Fitch blocks the trail ahead of Castellano's supply wagon. |
| **`forged`** *(Notary Seal)* | Marked Dead / Flagged (Forged Papers) | **Sponsor:** Marta's underground. **Pursuer:** Vault City Patrols. | Modoc fringe trail; forged papers pass casual gates, but heavy checkpoints risk spotting the stamp. |
| **`gate`** *(Old Sneed's Exodus)* | Marked Dead / Wanted (VC Bounty) | **Sponsor:** Old Sneed & Trix. **Pursuer:** Acquisition Rangers. | Mouth of the Gecko maintenance conduit at dawn with Sneed's tunnel map (**0.5d** VC ↔ Gecko) and a 500-cap bounty on the wire. |
| **`bell`** *(Roxy's Blackout)* | Marked Dead / Wanted (High Heat) | **Sponsor:** Roxy & The Bell. **Pursuer:** Stark's pursuit squad. | Dark pipeline road northeast toward Gecko with Roxy riding shotgun. |
| **`chiefServant`** *(Collaborator)* | Marked Dead (Burned Agent) | **Sponsor:** Councilor Halvorsen *(betrays you)*. **Pursuer:** Stacks exiles & Fitch's crew. | Gecko pipeline road; Fitch turns the paper around and **Halvorsen's own countersignature** is on your death certificate. Unlocks an immediate **Broker Track** wire to Red Kellerman in The Den. |
| **`outlaw`** *(Blood on Council Floor)* | Marked Dead / Wanted (Shoot-on-Sight) | **Sponsor:** None. **Pursuer:** Vault City & Den bounty hunters. | Desert bypass south of the wall; only smugglers, Gecko back-alleys, and New Reno's underworld will deal with you. |
| **`indentured`** *(Failure → Breakout)* | Marked Dead / Wanted (Escaped Laborer) | **Pursuer:** Corrections Escort. | Playable 20-minute **Work-Gang Breakout** on the Gecko pipeline road (aided by Trix, Sneed, or a radscorpion ambush), walking straight into Fitch's table a mile further down. |
