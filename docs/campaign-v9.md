# Last Draw · Proof of Life

*An original side story for the western wasteland. Design brief for the next playable chapter. Spoilers follow.*

The wire came at 06:10. You died at 05:40.

You were hired at six.

## Play the opening

At Pump Station 07, open **LOG → Read your death notice**. Read the carbon and ask Nora Kowalski about the body before you leave her window. Find out why she wants you to choose which of her two children gets water. You can also ignore the wire and hear about your death from the man who certified it.

At the dispatch terminal, send the water. Choose **Meet the claims rider**. Artie Delvecchio has one thumb pad, a brass punch and a box of sterile filters. He'll tell you exactly what a live courier costs the ward.

That interview, the receipt and the cobbler's ticket are playable in v0.9.0. The next map, people and resolutions below are proposed. The story is original. Its placement in 2242 on a Nevada freight spur outside New Reno is a working choice. Nobody needs to meet a famous character or decide the outcome of the main games.

## The question that carries the campaign

**What do you owe a man who spent three years working under your name?**

The route doesn't pay families in caps. It pools death benefits at Mercy. Thirty days of sterile filters go to the ward per covered death. Somebody with an account gets to be buried by name. Everybody else gets a number on a tin stake.

A man is lying in the county cooler with your number sewn into his left boot. You recognize the repair ticket. You paid for it three years ago. He's even been sending part of his pay to a woman who signs your last name.

The first chapter should answer who he was. The second asks what he was buying. The last asks whose name to put on a public payroll that a dozen small settlements depend on. Keep the answers local enough for the player to eat with the people they affect.

## What actually happened

Three years ago the courier left a worn pair of boots in part exchange at the Kowalski shop. Old Kowalski paid four caps for the pair and kept the signed repair slip. The boot trade doubled as the road's only reliable record of names, dates and thumbprints.

Sierra-Washoe Mutual would insure a settled person with a verifiable local account. It would also accept an old invoice as proof of residence. Kowalski's daughter **Nellie** used the abandoned receipts to enroll seasonal workers who had neither. She gave a size-nine pair to **Emil Rice**. He took your place on paper, drew badge 413, and wore the boots until she had to replace everything except the tongues. The blue stitches are hers. His sister Ada collected part of his wages under the same borrowed family name.

Last week Emil learned that the night foreman charged Palisade a premium for every relief worker and put two people through each account, day and night. Only the first death ever pays. Emil normally worked days. He volunteered for one last early clinic run, then booked his own replacement. The job offer that brought you here was his. He didn't ask you to volunteer. He meant to meet you at six and ask you to put your name to a complaint. The complaint is still folded inside his meal tin.

At 05:40 a lift cage jammed on the clinic run. Emil died getting the last patient out. Kit tagged the body by the stitched number and filed by wire. At six the day clerk handed you the brass badge left in the shift rack. The two offices were twenty minutes and one ridge apart. The clerks have been doing exactly this for years. Today both halves of the record landed in the same hand.

**The first apparent villain is a witness.** Kit cut out the boot tongue and saved the ticket. He wants a living witness because a claims rider can't challenge his own ruling. If he tells you in public, the Mutual will seize the repair book before the relief crews can get home.

## Chapter one · A sole to match

Start at the kitchen after the water decision. A square of blue thread hangs from a soup ladle. If the kitchen closed, someone has chalked a forwarding address on the empty soup pot. Let the player turn it over.

> **Nellie** — You walked all the way here to complain about a three-year-old repair?
>
> **Courier** — It outlasted the customer.
>
> **Nellie** — Well, that's the guarantee.

Nellie taps a nail through the ticket and hangs it on the wall. A hundred slips swing together. Give that sound a second before the next line.

> **Nellie** — Pick yours out.
>
> **Courier** — I just gave you mine.
>
> **Nellie** — Then whose is that one?

The second slip is for a right boot, size eleven. Someone is already walking the night route as 413.

### Two decisions, nine starting positions

Water determines who is physically present. Filing determines who will open a door. These are consequences for the next map. The corresponding dispatch and filing receipts already exist.

| Water sent | Death stands · 30 days | Claim canceled · 0 days | Bond posted · 7 days |
| --- | --- | --- | --- |
| Dry Lake | Ride with the evacuation truck to Nellie's working kitchen. The driver will vouch for a dead courier. | Get a name from a patient on the departing truck before claiming the body. | The night foreman has taken a seat on the truck. Trade a place on the kitchen crew for the manifest. |
| Mercy | The driver takes filters to a working ward. Nellie has moved her bench to the ration line. | Show the receipt at the cooler. A nurse asks you to face the ward you just cost a month of supplies. | The foreman is unloading water at Mercy. Offering to carry his shift gets you into the office at dusk. |
| Both | Nellie feeds you under a false name. Your own ration card has a neat hole in it. | The kitchen can feed the ward. It can't sterilize a dressing. Nellie will trade her book for a supply lead. | Both crews can testify. They want opposite things done with the book. Your wages are still on the line. |

Every route reaches the same physical shop and one verifiable fact, Emil's name. Give each route one unique witness, one cost and one way to recover if an NPC refuses. The reserve is a genuine win for patient transport and the kitchen. It has no bearing on the insurance clause.

### Investigation that survives a failed check

- **Talk** to Nellie. Show her the blue seam or bring the kitchen a paying customer. If she trusts you, she volunteers Emil's name and asks you to keep Ada off the form.
- **Examine** the heel press. The carbon under its pad reads E. RICE. Compare it with the county receipt or the driver's delivery book. Neither step consumes either clue.
- **Work** a relief shift. The dispatcher gives you a meal tin with Emil's full name cut into the lid. His sister recognizes the dent. This slower route needs no skill roll, quest token or violence.

Prove the name with two independent sources. Asking one person the same question twice never counts. An optional witness should change what you can do with the truth. A failed check should change the price of learning it.

## Beyond the first map

**The other shift.** The size-eleven worker is alive. He offers you half his pay to leave him dead on paper. The duplicate premium stubs prove deliberate double billing. The foreman has used that money to run the lift at night, including the shift that saved Mara's son. The ledger also shows he bought himself a house.

**Annual meeting.** The public meeting is held in the ward because ten members can't get out of bed. Hand over the whole ledger and the Mutual must pay the missing benefits, but every borrowed name goes up on the depot wall. Destroy it and the workers keep their cover while the second deaths remain worthless. Organize the kitchens to take over the pool and the first winter's premiums come out of the ration bins. People you've helped decide whether they'll contribute. No single Speech score decides the vote.

End on the next shift. Let the player walk past the kitchen, look at the names over the beds and try their own badge at the gate. Three short interactions can do more than a narrator listing factions.

## State and boundaries

The v9 checkpoint at `lastdraw.proof.v1` stores a validated decision record when the water leaves and again on filing. LOG can reopen the pending interview or show the last receipt. It remembers the latest case only. A new dispatch replaces it. There is no mid-fight save.

| Field | Meaning |
| --- | --- |
| `version` | 1 |
| `route` | `town`, `clinic` or `both` |
| `tag`, `read` | Possessed the service tag, read the wire. Reading the wire alone does **not** prove you spoke to Mara. |
| `speech` | Committed integer percentage at dispatch. Badge inquiry needs the tag or at least 55. |
| `filing` | `null`, `sign`, `contest` or `bond` |

Next, keep the original record intact. Add an independent versioned case file with an immutable dispatch snapshot, map ID, game minutes, evidence IDs, witness IDs, wage escrow, remaining supplies and a list of applied event IDs. Derive the badge status from the filing. Use a game clock that advances on explicit travel or work. A real week away from the browser must cost the player nothing. Budget seven days as 10,080 game minutes, with a warning before an action crosses the deadline. Never infer a missed conversation from the wire flag.

## Motion, sound and reading the screen

The reference pass used [Sinatar's first session](https://archive.org/details/sinatar_Fallout_2_1998) around 19:56–20:12 and [Larry Eggleston's run](https://speeddemosarchive.com/Fallout2.html) around 01:24–01:27. The first shows a character returning to relaxed arms while combat remains active. One visible swing to impact took roughly three tenths of a second. That estimate includes windup. It isn't a frame rate for every action.

For comparison, our seed-48 reel shows the rear reaction at 5.117 s, first punch contact at 6.133 s, front reaction at 9.300 s, dodge at 9.833 s and critical kick at 10.950 s. Test contact by the actual hand or boot position. A swing sound starts partway through the motion. It isn't the beginning of the pose sequence.

Keep the player hex and targeting crosshair red. Use the larger green Drywell type for the monitor and dialogue, with pale paper and ink for physical evidence. Preserve the six directional rows and the planted foot. The new walking and rear-hit sources contribute 84 exposures. The creature has 48 movement exposures. Its waiting and attack art are older. The five other outfits are still studies. Do not switch to a different body midway through a walk.

The current soundtrack includes the supplied music. Effects are original synthesized cues unless the player assigns a local recording under **OPT → Sound effects**. There are 31 slots and 16 recognized legacy stems. See the audio guide for mapping and decode limits. Keep test tones and third-party reference footage out of the build.

## Codex campaign prompt · The second boot

Copy the following brief into the development session when ready.

```text
Build the first playable chapter after Proof of Life in Last Draw. Work from a fresh worktree of the current origin/main of Kajin-0/Fallout-Game. Record the base SHA. Preserve any existing work and keep changes on a dedicated feature branch. Don't start other sessions, deploy, merge or rewrite history. Read AGENTS.md if present, README.md, docs/campaign-v9.md, docs/audio-v9.md and docs/typography-v9.md. Run npm test and both packagers before editing. Node 22+ is enough for the checked-in game.

Goal
Make a 10–15 minute follow-up that can be played from each of the nine dispatch/filing combinations without replaying the prologue. Keep LOG access to the original receipt. Add Continue from that receipt. New players still start in the yard. Include a deliberate restart with confirmation. Don't show test shortcuts on the live HUD.

1. Model the case. Factor a pure transition function and versioned storage adapter out of the UI. Preserve lastdraw.proof.v1 unchanged. Use structured data, stable IDs, a deterministic game clock, idempotent rewards and named evidence sources. Validate all fields and recover from malformed, missing, stale or unavailable saves. Snapshot progress at meaningful scene boundaries. Never inject saved text into HTML. A blocked storage API must leave an in-memory game playable. Never assume reading the wire means learning about the seam.

2. Build the boot shop and adjoining kitchen as one compact walkable isometric space. Give each dispatch a visible consequence before anyone explains it. Change the location of a witness, the working equipment and the room sound. Give each filing a different entry interaction and a cost. Reuse the six-way movement, collision and interaction code. Keep a path to every required clue. Existing static outfit studies can supply portraits. Do not present an unanimated outfit as a full movement set. Use original art or supplied material. Missing optional art cannot block the yard.

3. Implement the second-ticket scene, two independent pieces of evidence and a final choice about Ada's name. Let a courier talk, examine or work through the problem. A refusal must open a lead. Make at least one mechanical consequence visible immediately on re-entering the kitchen. Give the player a humane reason to keep a lie alive. End this slice before the annual meeting. Write short, specific lines. Strip out exposition the player can see. Do not add a quest overlay.

4. Preserve neutral idle in and out of combat, red hexes and crosshair, text-only unarmed actions, green readouts and AP only during combat. Check all six headings and the seed-48 encounter. Keep impact and reaction on the same simulated frame. Add local sound event assignments for the shop bell, nail and paper, with quiet original fallbacks. Keep the current bank backward compatible. Do not fetch or bundle outside game sounds. If clips are supplied, audition the mapped events with music on and off. Report the source of each cue honestly.

5. Prove the chapter works. Exercise all nine starts, all three investigation methods, re-entry, duplicate clicks, saving before and after the reveal, the bond deadline at 10,079/10,080/10,081 minutes, disabled storage and the two old play links. Keep existing tests green. Exercise click, right-click, touch and keyboard at 1366×768, 1920×1080 and 390×844. Check interactive text, buttons and modal scrolling at 200% zoom. Verify file-only launch with network disabled and a second warm load of the packaged web build. Decode the full motion reel if regenerated.

6. Commit coherent stages. Return the branch, base and final SHAs, paths, test counts and reproducible commands. Include a small before/after table of startup transfer, frame timing and packaged size on the same device. Describe one full route, one failed check, the alternative route, remaining art gaps and any unverified work. Provide a playable offline file and a short capture with audio. Stop at review.
```

