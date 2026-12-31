# I · The Second Auction · Revision 15

**Playable today.** In M01 the last choice at court continues directly into the [work cart or pipeline scales](../../servants/mapper/frontier/README.md#leaving-the-hearing). The city-only slice keeps local play. Check [dialogue and gates](../../servants/data/dialogs.js), [places](../../servants/data/zones.js), [yard cast](../../servants/data/npcs.js), [inventory transcripts](../../servants/data/items.js) and [party and death handling](../../servants/engine/modules.js). Scenes marked **proposed** remain design. The road clock starts at the scales.

## Before anybody needs a hero

**Live.** Read the bond receipt. You carry laundry tallies between Processing, the Stacks and Courtyard barracks. The suit can open a conversation or give you away. Armor covers it. Vance guards the Annex. Somebody has beaten Toma almost to death under the yard awning.

**Proposed opening.** Let the player hear the following while walking to him. No compulsory shift, no conversation that can cost Toma his first day.

> **Mira** — You know how to fold a fitted sheet?
>
> **You** — Yes.
>
> **Mira** — Then get the hell over here. We got a bet on.

Put two corners inside the other two. Mira pays in half an orange. If you bunch the sheet into a loaf and sit on it, she wins a cigarette off the wash crew. If you pass by, hear the whole yard cheer somebody else. Later at the caravan hitch she saves you a seat on an upturned tub. Ask what the orange cost. She looks at the dog. “Well, he wasn't going to eat the peel.”

### The second bed · proposed, first two days

In the Stacks, Edie Vale has been free for six hours. Citizen Bellis left her freedom and his grown sons want her bunk by dark. She has folded her work dress into a pillowcase so she can tell people she's moving. Her friend Tessa has a second bed. Somebody sleeps in it every night while Tessa works.

> **Edie** — They'll hire me at the baths. First pay's in ten days.
>
> **You** — Could leave.
>
> **Edie** — I did. I got as far as the ditch. Do you know what side you're meant to walk on?

* Trade your dry shift for a night at the wringer. Tessa takes the early watch and Edie gets the bed until payday. Spend two hours, show the time first. On your return the baths have their first elected key keeper. Edie charges Citizens extra for hot towels.
* Steal a brass vacancy peg from the barracks. See whose wet boots hang beneath it. Edie sleeps indoors, a traveling dresser gets turned away, and Mira won't cover for you if the dresser identifies the peg. Put it back before count and admit it. The dresser offers half the bed in exchange for sewing lessons.
* Escort Edie back to the widow, Citizen Ione Bellis, who raised her and still owns the other five people at the baths. Ione has a hot brick wrapped for Edie's feet and knows which ankle hurts. She will renew the bond without taking a fee. Ask her to guarantee a room instead.

  > **Ione** — And if she walks out tomorrow?
  >
  > **Edie** — I'd come back for supper.
  >
  > **Ione** — You always have supper here.
  >
  > **Edie** — I'd like to come through the front.

  Ione puts the brick back on the stove. Leave them alone and Edie signs for a winter. Offer to stand surety out of your first free wages and Edie refuses to put *you* in hock. She takes a place washing the dead at the clinic. At the siege she knows the cold-room exit. If you forced her decision by threatening Ione, she bars it.

Day two, ask a rescued Toma why he missed count. He was walking a friend to the ditch. If he died, Edie still goes there at closing time. Leave the player room to sit with her.

### A way through the existing city

**Live.** Toma gives a brass key and his last Stimpak. On day one use it on him or bind him up (Doctor 30 or First Aid 35). `tomaSaved` moves him to the Stacks. Too late, `tomaDead` leaves the items recoverable. Connar's locker holds the ledger. The two chalk ticks take you to the grate. Follow the rinse line to the Courtyard clinic, the Stacks barrel for a tool, the Annex intake for work release. The gauge and conduit are one way to make a living here. The ledger is also something you could sell.

* Processing Gate and Processing Annex are separate. Use Vance's leave, his card, an opened conduit from below or the dead guard route. In the Outer Courtyard try Lin, Bram, the Field Post, the bounty board, the old Auto-Doc or the Spittoon. Bram's day-two stock and a rumor about Guthrie are clock beats. Cass can already have met you at the bar. She remembers an outside-born story. Any memory of shaking down her father here in the old days belongs to Stark.
* From Stacks Tenements take the cellar into Maintenance Tunnels. Discover the Overflow Cistern through its bulkhead and the Perimeter Ridge up the Courtyard trail. Prison confines you to Corrections in Inner Downtown until Barkus or the relay lets you out. A revoked Downtown pass can turn you away at Stark's crossing. Clearing the inner gate isn't clearance for Vault 8. Its guarded Level 1 needs medical authority, Marsh's writ, citizen access or a bypass of the guard. Phyllis gives an index code, no elevator privileges.
* Downtown has the hedge, Drawer 09 and access to Valerie in Maintenance. The hearing sits in the west gallery of Council Plaza. The former chamber still accepts older saves. The lectern or Swanson can convene proceedings early. Day three at 18:00 brings a summons when free and out of combat. Report directly or incur one Heat to finish business. Resolution keeps the actual day. The game doesn't automatically sell you at six. A player returning from the scales may still change local facts. Snapshot at actual departure, keep the chosen outcome, then reconcile deaths, sold people and broken equipment before issuing invitations.

## Six answers to Toma or Lindner

**Live keys, proposed family readings.** The file says Vault 13-born regardless of age. It is an Acquisition classification. In a 2274 story an adult born just before the evacuation could be about 32–34. For a younger character “Thirteen” can mean the people, a splinter shelter or an inherited suit. Let a player with an older character remember the original vault. Never force a second intact community living there in 2274. Troy's Overseer analogy is his guess. Everyone can find [the hidden camp](05_SIDE_QUESTS_AND_COMPANIONS.md).

| `origin` | A line to keep | Existing one-use conversations under `originPayoffUsed` |
| --- | --- | --- |
| `voluntary` | “I put my key on the table. I figured they'd hear me leave.” | `martaVoluntary` |
| `raided` | “They waited till we had the tent down.” | `pellRaided`, `rookRaided` |
| `slaver` | “I knew the price of me three towns running.” | `redSlaver` and a way to fool Butch |
| `outsideBorn` | “My mother took in the sleeves. Twice.” | `bramOutside`, `cassOutside` |
| `expelled` | “I held the door for the man who shut it on me.” | `kessExpelled`, `troyExpelled` |
| `dontRemember` | “I remember blue going round in a washer. That's as far as I get.” | `linAmnesia` and `originPayoffUsed.autoDocMemory` at the Vault 8 Auto-Doc |

An unanswered `unverified` stays open. At departure a laundry worker offers the six replies. Silence leaves the origin unknown. The memory scan (`autoDocMemory` inside the payoff record) recalls Halvorsen's instruction to hold the bloodline. In the proposed handoff you can ask the machine for a dated print to take to Mercer, or clear the spool to keep your intake private. It doesn't show a murder. Keep low-IN answers as concrete as the rest. “I shut it soft. Didn't want to wake them” still means voluntary.

## Two deaths

**On the machine today.** Drawer 09 gives `patronCharterFound` and the Article IV challenge. Vault-born status plus no notarized Vault 8 intake witness bars re-auction. The Level 1 mainframe's **Archive 2272** sets `ardenVaultLogRead`. The entry says it was filed two weeks before death. It describes a demographic audit, Halvorsen's order, Calloway buying your contract, their constitutional challenge and the sole active tenant filing. The zero-birth claim concerns the audit's Citizen register. Nothing there establishes how Calloway died. The 2274 receipt is an estate liquidation. Treat the archive date seriously.

**Proposed chronology**

* In 2269 a Guild crew breached Vault 26 but couldn't turn Maren's medical hold into an active lease. They wanted an obedient occupant to order towns out. Instead they spent three years buying supposedly vacant parcels.
* In 2272, during a municipal salvage settlement, Calloway accepted district liability to stop a test clearance and got the transfer die. They bought your bond at the first sale and made the entry that same season. Until the census unsealed the estate, the bank saw only an occupied district and a sealed successor number. Halvorsen wanted the person on the bond. He didn't know the person's value to the bank. Fourteen days after the entry, Calloway died of a ruptured aneurysm at the washhouse. Read the mortuary plate for the burst vessel. In the washhouse, the woman who held Calloway's head still uses the split enamel basin to catch drips. No assassin. A two-year stay on estate sales bought you two winters on estate work detail.
* In 2274 the annexation census lifts the stay. Guthrie brought the matching stub out for certification. Halvorsen's aide copied it before destroying the appeal copy. That gave the bank a portrait in time to prepare a body. Only the route and moment of actual discharge go out with the last count. For amnesia, the flash is intake in 2272, with later shifts remembered in pieces. Don't infer a two-day-old capture from an unfamiliar yard.

**Proposed search, inside and behind Drawer 09.** Lift the felt by the green thread. Two rejected impressions and a snapped die sit in the groove. One has the same double nick as Edie's wash peg, already charged against the Bellis household in 2272. The other is a trial bite from a Citizen's ring. Its owner had signed to testify, saw the seizure price for his dependents and took his hand away. Match the nick to Mercer's ring. He'll show you where he broke a tooth on the die trying to get the ring back.

> **Mercer** — Calloway asked me once. I said no. They respected that.
>
> **You** — I wonder what I'd have said.

The city had just given a wearer of recognized vault weave a new, apparently local lot number with no prior NCR or Vault 8 family lien. The district machine could charge the lot. The missing intake witness also gave this particular lot a way out of the city. Calloway expected to win, keep the machines shut and walk a free litigant into an annexation hearing. The risk of being shot on the way belonged to somebody with no relations on the books. Others might once have qualified. The broken die rules them out now.

> **Washwoman** — They spent the last week working out how to tell you.
>
> **You** — They found time to tell the machine.

Show the snapped die to Marsh. Demand the case carry your name, let her keep calling it Calloway's challenge for a better bid, or drop it in the wash drain. In the first case Edie will use your name at the return. In the second, Marsh's commemorative plaque leaves you out. The drain costs Mercer's admission later. The five sockets still work.

**Guthrie, 2274.** The clerk was preparing to bring that older appeal to the sale. Halvorsen had his aide stop it. The player can find the body before the day-two rumor. The wound scarcely bled. Take the Aide Pass #04 evidence (`probateBadge`) and compare these independent findings.

| Live `murderClues` | What it establishes |
| --- | --- |
| `murderClues.autopsy` | Troy identifies surgical sedative before the cut. |
| `doorLog` | Maintenance puts the aide's pass at the door at 02:15. |
| `knife` | Curtis at the Spittoon can place the knife purchase. Don't rely on the journal's second suggested witness. |

With `murderStage` open, any two suffice for `murderOutcome` of `exposed` through Marsh or `blackmailed` through Halvorsen (200 caps and Heat cleared). On an open case `framedHollis` pays 100 caps and cuts three Heat if the chem affair hasn't been exposed. Proposed return consequences are a possible indictment, a back channel to Reno or a clinic one pair of hands short. A living, blackmailed Halvorsen can slip the player the bank's shift change at the price of surrendering the blackmail copy. That timing lets a lone player cross the lobby between sentry turns. Exposure alone doesn't arrest Halvorsen. Choose `scandal` on the floor for that. In future staging display only the clues actually obtained, even where the live speech names all three.

## The floor you get back

**Proposed staging.** Swanson runs his thumb along the rail to make sure the varnish is dry. The wash crew left a small clean patch under it. Your fingers fit.

> **You** — Could I sit down?
>
> **Swanson** — Are your legs giving you trouble?

Say yes and he sends for a chair. Each bidder reduces the opening offer by fifty until he makes you walk the room. Say no and he asks why you want to sit.

> **You** — Everybody else is sitting.

Either way the bids settle at their regular amounts. Ask once and he remembers on your [return](04_ACT4_THE_CHARTER.md). Refuse to perform and Marsh, if willing, walks the floor instead. Without her, a maintenance buyer recognizes your laundry count. Even an empty chair has a use. You can prop the service hatch with it.

**Live gates** in the middle column. Read `act1Outcome` independently of earlier crimes, favors and deaths. **Proposed departure** at right. Swanson offers Halvorsen's 400 caps for Municipal Maintenance. Marsh can counter at 600. Neither price goes to you.

| Outcome | When available | Who lends you something, and who follows |
| --- | --- | --- |
| `reformist` | Marsh alive, no `marshAlienated` or `chiefServant`, Heat below 7 and Field Post clerk, permit clerk and Bram alive | Marsh's travel bond, still collared. Gecko road. Fixers follow. |
| `charter` | `patronCharterFound` or `patronCharter` in bag | Free under Article IV. A courier on the southern highway, then Guild hunters. |
| `citizenExam` | `citizenshipPassed` | Provisional courtesy badge and a salute on the Gecko road. The people outside wonder what you promised. |
| `mainframe` | `vault8ComputerHacked` | Local exemption, scrub trail, 88.4 calls you SUB-ADMINISTRATOR 13. Tech hunters follow. No District credentials. |
| `scandal` | `murderOutcome` is `exposed` | Free, with a witness escort on the pipeline. House arrest spooks Reno into accelerating both dates by five days. |
| `ncr` | Castellano alive, no chief deal, one of `raidLedgerCopied`, `rookBriefed` or `joraFreed` | Badge and wages, west road. Militia watches the wagon. `soldJora` clears `joraFreed`. Without another qualifying flag, the bid disappears. |
| `forged` | `notarySeal` or `stampLifted` | Backdated freedom on the Modoc trail. Patrol audit threatens Marta's underground. |
| `gate` | Sneed alive, no chief deal or sabotaged manifold, plus `conduitOpened`, tunnel map or mapped manifold | Tunnel map at the pipe mouth, Acquisition Rangers and a 500-cap bounty. |
| `bell` | Roxy alive, no chief deal, manifold neither mapped nor tapped, plus sabotage, `bellRelayReported` or Bell solidarity at least two | Northeast blackout. Roxy offers cover, Stark sends pursuit. |
| `chiefServant` | `chiefServant` from selling out the cells to Lindner | Inner pass, pipeline, Halvorsen's countersignature on your death. A direct line to Red Kellerman, no automatic Broker Writ. |
| `outlaw` | Swanson or Halvorsen dead, superseding the auction. Return to the lectern and flee. | Southern bypass. Smugglers sell directions while city and Den hunters compare prices. |
| `indentured` | Yield at any normal auction, even with better bids | Tracking collar and Corrections escort. Play the breakout below. |

Drawing a weapon costs four Heat and starts a fight. It doesn't by itself select `outlaw`. The death override belongs to the lectern. The independent `chamberHatch` and `chamberRelay` actions still check their own Gate and Bell conditions (+4 and +6 Heat respectively). If one is used after bloodshed, carry the actual escape result **and** the murders forward.

Preserve deaths across alternate placements, especially Marsh and Castellano. The street display gives `vcLockdown`, `vcWantedMurder`, Heat 8+ and the four fugitive results priority over Marked Dead. Before resolution Heat 4+ or `passRevoked` can show Flagged. A chief deal followed by a different exit doesn't make the betrayed cells forget.

**The exam as implemented.** You need IN 9 for the first answer. For the second, PE 9 or PE 8 and Science 50. At the end, take the IN 9 and PE 9 path with LK 8 or Science 65, or use the LK 9 answer. The live low-IN attempt fails. For a proposed alternative to its humiliation, let the character turn over the slate and draw the pattern of the ceiling. Mercer asks why. “You told me to show what was wrong. There's a leak over your books.” He moves the desk. The test is still lost, but he calls you by name when you return.

### What goes in the caravan · live state to proposed consequence

* `connarLastStandLooted` retrieves the 2268 tape, separate from the locker ledger. Check `martaHeardTape`, `pellHeardTape` and `kessHeardTape` for a United Stacks Delegation, all three alive, willing and unbetrayed. Allow missed playbacks before the hearing. The tape clears the three, alleges a schedule sale and names no seller. The voices blame a Courtyard contact where Connar suspected a Stacks insider. All of them are reasoning from a bad night. Test it in [The Ghost of 2268](05_SIDE_QUESTS_AND_COMPANIONS.md).
* `dornResolved` of `duel`, `tricked` or `joraHidden` can mean Della is free and Butch's employers angry. Check `joraFreed` and survival. `soldJora` turns Ruthie against you. `bexCisternAlly` promises Trix for one job. For the permanent invitation Trix must survive the Cistern placement and have `bexServed`, `cisternCleared`, `connarLastStandLooted` or both `conduitReported` and a mapped manifold. Della joins from the Stacks after a non-sale resolution. Roxy needs `bellRelayReported` or a sabotaged manifold.
* Relay 04 carries `haleOutcome` of `talked`, `bosDuel`, `corvusSold` or unset. Only a living, spared McAllister goes to Commercial Row. `bosRecognized` or the Brotherhood duel buys Torrence's passage if he lives. Keep recognition separate from sparing. Selling the intelligence tightens Vault 26. `rookGotEnclaveDisk` gives the Republic the log instead. Killing the corporal independently never spawns a second one.
* Preserve `raidLedgerDelivered` and `sealDelivered` for the strength of Marta's petition. The chief bargain pays 150 caps, clears Heat and costs three solidarity with each cell at betrayal. Don't issue that reward again on departure. `tailOutcome` distinguishes Bram, Security and the Followers. `chemDilemma` distinguishes smuggling, delivery to Lin, blackmail and exposure. The ward remembers which medicines actually arrived. A living Lin who got them can staff the return clinic. Framing Hollis also sets exposure.
* The Courtyard adult scorpion bounty is a standing order. The lost waybill leads to the Ridge, and the Cistern job pays for the brood. Keep `bountyScorp`, `waybillFound`, `bountyWaybill` and `bountyCistern` as local history, never a second payout on the road. `relaySilenced` records the transmitter, not who took the disk.
* Match placements by identity, not spelling. Castellano is `deputyRook` and `chamberRook`, Marsh is `councilorMarsh` and `chamberMarsh`, Halvorsen is `chamberCorvus`. Curtis is `curtisBar`, Cass `cassVisitor`, Tessa `tessaStacks`. Older labels `curtisBarkeeper` and `roseCassidy` don't identify additional witnesses. The dice cheat `redGambler` is a caravaneer, distinct from the Den boss. The gate guard Vance and Vance “Red” Kellerman are also different men. Call the latter Kellerman on the road.
* `waterChipsFound` means a relic from Crate #409, a joke with Lenny and one free quartermaster inspection. Carry `chemDilemma`, `solidarity`, favors, actual equipment, wounds and true companion state. Clara's cipher appears in the slides even if nobody has met her. See [the cast](05_SIDE_QUESTS_AND_COMPANIONS.md).

## A mile of clean pipe · proposed bridge

**Work-Gang Breakout**, about twenty minutes of play before the wire. The chain runs through the eye of the cart axle. Trix can steal a cotter pin. Sneed knows when the blowoff will blind the guards. Alone, watch the radscorpions come for the warm wheel. Block the axle with a shovel and free everyone while the escort fights, trade the ringleader for your collar key, or drag the cart into the blowoff. The first choice costs the tool and brings workers to the return. The second leaves the ringleader in the pens. The third scalds the rear pair. Even barehanded you can push the cart downhill. Check living allies before offering help.

On every exit, a knurled brass cylinder is inside the estate tally roller. Shake it out of your laundry kit, the courier's bag or the work cart. Five sockets, three painted arrows. The roller imprints its readings inside the retained collar plate as a backup. After the escape or normal exit the common scales ring. Start [the clock](00_STORY_BIBLE.md).

> A man at a folding table holds down a sheet with his coffee cup. Two riflemen sit with their weapons against the chair backs. Under cause of death somebody has written *exposure*. The date is tomorrow.
>
> **Fitch** — Lot Nine? Good. Saves me the ride.
>
> He looks at the date. “I do hate to be early. Would you hold still?”

Shoot through the table before the rifles come up. Snatch the sheet and run the pipe gallery. Ask who signed and make him turn it around. Or put your thumb on tomorrow and say “Come back then.” He looks down long enough to tip the table over the rifles. Leave his cup upright and he'll remember it.

Challenge Fitch on tomorrow's date. “This bit says I saw you die. That bit on the wire says somebody's told me you're dead. Now I see why you wanted the difference.”

The claim is already filed. The sheet is his prepared confirmation. The substitute body is already in the pump cold room. Only Fitch and the pay clerk know about Emil at this point. Don't put Emil's name in the departure journal. Take the signature, leave him breathing for [amendments](06_RANDOM_ENCOUNTERS.md) or take his boots. Nobody has to survive this scene except you.
