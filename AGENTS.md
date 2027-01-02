# Servants of the Gate | Project direction

## Required delivery for every campaign

- Private game staging includes the AR01, AR03, AR02 and AR04 reviewed environment overlays (apply AR03, AR02, then AR04 after frame calibration, skipping verified installed sets). Follow servants/tools/map_sheets/README.md after campaign staging and before final build verification. Keep private art out of Git.

- Commit and push public-safe changes at each meaningful checkpoint and before stopping. Push unfinished work to a named recovery branch. Never publish private assets, credentials, or private build outputs.
- Fetch current GitHub main, reconcile parallel changes, test the combined result, merge compatible work and push main. Verify the remote SHA and ancestry of every shipped tip. Fast-forward the shared checkout when safe. Never overwrite active work or force push.
- Verify the actual playable build uses the intended assets and behavior, including any required private overlays. Report the tested build separately from source integration. Identify unmerged work by branch, blocker and recovery location. A branch push alone does not complete a campaign.
- **Ship one cumulative player update.** Each incremental release must install directly over the designated base and supported patched states. Include all approved corrections and hotfixes in one archive. Preserve rollback to the starting version and all private assets. Never require a patch chain or a separate correction script. If a defect surfaces after upload, rebuild and verify the complete archive and provide a replacement link.

**A new story in the visual and mechanical language of Fallout 2.** Treat the presentation of this original campaign as a faithful remaster of the classic look, aesthetics, controls and mechanics. Fallout 2 is the primary reference. Use Fallout 1 for shared classic conventions and relevant history. The aim is for a returning player to recognize how the world looks, moves and responds, even when the people, choices and consequences are new.

This applies to every contributor, campaign, prototype destined for play, backlog item and automated pass. It governs older plans wherever they conflict. Only an explicit direction from the User authorizes a departure, limited to the scope requested. “Improve quality”, “ambitious”, “polish” and extra time do not authorize modernization.

## Before changing anything the player can see, hear or do

1. Identify the specific mismatch or missing experience. Find the relevant supplied gameplay, actor sheet, map, manual, data or approved project example. Use the source that actually shows the behavior. An inventory illustration cannot establish the held silhouette. A still cannot establish timing.
2. State the classic behavior to preserve, what will improve, and how to check it. A line in the existing task record is enough. For original content, name the closest classic precedent and the new story purpose.
3. Where evidence is absent or conflicting, keep accepted behavior. Record the uncertainty and move on to well-supported work. Do not fill gaps with modern genre conventions. Keep proposed departures out of the playable build pending explicit approval.

## Preserve the scripted campaign

Use [Revision 16.2](docs/story/README.md) for new story work. Read the [agent plan](docs/story/r16/PLAN.md) and the assigned scenes before editing. The older runtime and [archived books](docs/story-r15/README.md) remain regression references. Do not turn planning copy into a new encounter, relocate an actor or overwrite a legacy save merely to expose a new line.

The story bible governs the campaign. Before writing or implementing a scene, read the relevant act, quest and character entries. Check what must happen first, what the player can know at that point and which later scenes depend on the outcome.

Within the requested work, contributors may add useful detail, fill gaps, repair plot holes and write additional stories that preserve the established trajectory. Keep character locations and introductions, motivations, discovery and recruitment conditions, major choices, consequences and endings intact. If a change would alter any of these or resolve conflicting accounts by choosing a new direction, leave the existing story in place and obtain explicit direction first.

Never force an early encounter to showcase a finished asset. Approval of a portrait, voice or talking head covers the asset only. If its scripted encounter is missing, keep the production package private and test it in isolation. Do not reveal a destination, add a temporary meeting, bypass a quest condition or rewrite the bible to accommodate the asset. When implementing the scripted encounter, verify that it stays unavailable before its prerequisites and becomes available at the intended point.

### Current campaign geography

Use the [M01 launch and recording gate](servants/mapper/LEGACY01.md) for player reviews. Require the actual loaded terrain, collision, edition, opening and starting record before accepting frames. A test adapter, Mapper study or matching district name cannot prove the campaign. Reject retired development layouts before restore or write and keep the original slots intact.

## Wasteland atmosphere

Keep the loneliness and danger of Fallout 1 alongside Fallout 2’s unruly people, vice and black comedy. Let the dry, exposed roads beyond town feel indifferent to the player. Even a generous player should encounter a world that can be cruel without their help. Revision 16.2 governs who is there, what they know and what can happen. Use these directions within the assigned work.

- **Give cruelty a daily routine.** A trader keeps selling while the blade clears the road. A freed worker loses her bed. Someone can be kind at supper and own five people. Let self-interest, indifference and petty malice survive a good playthrough. People also work, eat, gamble, lie and get bored for reasons of their own.
- **Leave room for solitude.** Protect empty ground, stretches without conversation, distant threats and incidental discoveries in the dust. A deserted camp, a broken radio or tracks that simply stop can go unexplained. Let random encounters leave room for this kind of discovery. Resist filling every gap with a fight, companion remark, music cue, quest, marker or reward. Preserve useful warnings, existing sound rules and readable routes.
- **Let danger leave evidence.** Respect injury, scarcity and who actually witnessed a killing. Keep bodies, loot and empty posts consistent with elapsed time, custody and existing cleanup rules. Let violence change the options that remain. Preserve unresolved losses in side stories where they belong. Never manufacture a casualty, timer, ambush or blocked rescue to darken a successful route.
- **Keep vice in the economy.** Old Skeev sells contraband Jet. A dose traded for access to the black market can cost a fighter his place on the pit board. Honor existing prices, contraband, addiction, withdrawal, treatment and reputation rules. Keep abstention viable. Let the player exploit, help, refuse or pass by wherever the encounter allows it.
- **Vary the voices.** Let a clerk be officious, a hustler expansive and a frightened person bad at explaining things. Find humor in the collision between cheerful old promises and what people do to survive. Give horror, strangeness and death room to land without a compulsory punchline or moral.
- **Protect rare tenderness.** Keep Latch’s loneliness at Broken Hills and Buzzer’s undelivered love letter in Vault 26 at their scripted discoveries. Leave room for Nadia, Caleb and Marta. Trust a gesture, a practical favor or a pause. Let the player walk away without an added speech, emotional music cue or prescribed feeling.

**Campaign-wide creative balance** — roughly 30% danger, hardship and survival, 20% solitude, mystery and desolation, 20% ordinary life and exploration, 15% black comedy, absurdity and satire, 10% horror and disturbing discoveries, 5% genuine warmth. These moods overlap. Use the mix to discuss a long playthrough. Never score scenes, allocate encounters, cap kindness or cut approved material to meet a percentage.

| Place | What should come through in play |
|---|---|
| Vault City | Sterile prosperity, hypocrisy and oppression in plain sight |
| Gecko | Radiation, eccentric ingenuity and precarious livelihoods |
| New Reno | Decadence, chems, corruption and sudden violence |
| The Den | Filth, desperation and predators with little to fear |
| Redding | Exhaustion, dangerous work and exploitation |
| Modoc | Isolation, poverty and suspicion of strangers |
| Klamath | Rough frontier survival, superstition and unforgiving country |
| Broken Hills | A mostly abandoned town, lingering radiation and a few stubborn households |
| Vault 26 | Claustrophobia and the unnatural routines of a place that still charges for air |
| Open wasteland | Vast distances, silence, indifference and unpredictable danger |

During the usual playtest, take a direct route and compare a different choice where feasible. Record what the player could see, hear, miss or leave behind in the existing evidence. Preserve quiet when the way forward is clear. Use the [Vault City phase checks](docs/locations/vault-city/VC04-VC06-Plan.md#atmosphere-in-play) for VC04–VC06.

## Where quality belongs

- **Art and motion.** Improve resolution, materials, readability, registration and visible defects while preserving silhouette, palette, proportions, perspective, poses, frame order, holds, cadence and contact events. Keep six discrete facings with immediate direction changes. No animated heading changes, interpolated turns, invented starts or stops, momentum or cinematic blending. Preserve the accepted character work, including the Vault 13 Male body and existing faces. Fit accessories and poses around them. Old originals are reference material, never an automatic rollback.
- **Environment registrations.** Keep original frames authoritative for dimensions, pivots, joins and occupancy. Match their ink to the old sheets first. Transfer the region by its position on the corresponding remaster, checking local drift and padding. Printed numbers and names are hints. Record confidence and exclusions privately. Verify connected families in gameplay before accepting them. Keep the original wherever a match is uncertain.
- **Scale and contact.** Follow servants/mapper/BUILDING-PLACES.md and servants/tools/map_sheets/README.md. Register a reviewed frame once, retain its signed pin and compare adjacent supports at player zoom. Require evidence for exceptions. Never infer collision or scale from replacement pixel count.
- **One scale in local play.** CAM01 uses the actual field above the HUD. Project 84 × 32 steps at field height × 12 / (380 × 32), giving 31⅔ row intervals. Width reveals more ground. Use the shared 197-unit body registration (148 at 24 units per row converted to 32) with the original stance, equipment and species factors. Convert loose kit art once about its pin in both placement and play. Keep calibrated survey art, joined structures, editor grids, collision and saved addresses intact. Never pick scale by map name, bounds or elevation. Check a matched pose, its foot and the same furniture across a round trip with [the rendered regression](servants/mapper/qa_scale_roundtrip.cjs).
- **Resolution changes.** Preserve the original frame identity, facing, variant, visible bounds and signed contact. Keep texture density separate from world dimensions. Use the [registered paint workflow](servants/tools/map_sheets/README.md#registered-texture-overlay) after review. Compare the full family in both states including hinges, supports, masks and shared joints. Recheck [placement and play](servants/mapper/qa_registration.cjs) and [the private census](servants/mapper/scale-audit.mjs) after an import. Require at most one pixel of edge or anchor drift for an identical asset at matched zoom. Reject stale, clipped or ambiguous inputs. Retain the last verified variant and identify any unresolved fit individually.
- **Held weapons.** One shared held model per classic actor animation class across items and compatible outfits. Match the supplied actor sprites. Hunting rifle, combat shotgun and laser rifle use the same generic rifle. Flamer and M60 share the waist-held model with distinct discharges. Keep separate evidenced classes such as the shoulder launcher. Preserve item-specific inventory art, names, stats, ammunition, sound and effects. Correct a bad shared silhouette once. Fix outfit clearance through the fit or pose. Never fork the prop by item or outfit.
- **Mechanics and interface.** Preserve the isometric hex grid, turn structure, AP costs, targeting, inventory interactions, skill checks, dialogue choices, feedback, typography and interface density. Fix delays and bugs without changing rules or pacing. Avoid unsolicited HUD layers, quest arrows, modern navigation aids and automatic actions that remove player decisions.
- **Places and exploration.** Before building a returning town, compare its original layout, entrances, street relationships, landmarks, scale, materials and routes against available references. Record continuity, plausible changes by 2274 and original additions separately. Protect free exploration, discovery and alternate routes. Apply the same check to established factions, technology, creatures, items and lore. Consult [the canon audit](docs/story/07_CANON_AUDIT_2274.md).
- **Story.** Write original characters, locations, quests, dialogue and consequences. Preserve the classic setting’s dry humor, scarcity, local politics and freedom of approach. Let the new story give familiar places a reason to change.
- **Engineering.** Modern tools, efficient rendering, reliable saves, robust tests and better performance are welcome. Keep editor conveniences separate from the player experience. Use authorized project materials and keep private references, assets, audio, masters and builds outside public Git.

## Decisions future campaigns must preserve

Before proposing an improvement, check whether an earlier pass already tried it. A deliberate pause, a silent action or a shared silhouette can be part of the design. When a proposal touches one of these decisions, include the relevant check in the existing acceptance record. Historical revisions explain the decision. Keep later approved fixes when applying it.

### Characters and movement

**Before promoting or replacing an animation**

1. Trace the exact actor, outfit and action from the installed game back to its source. Search earlier commits, handoffs and available private masters for the same action. Record the current selection, earlier alternatives and reason for the choice in the existing task record. Distinguish user approval, production use, practice studies and temporary fallbacks. A newer registration or a larger action count does not establish visual approval.
2. **Every character and creature must use its own performance.** Model each action against that actor’s original supplied Fallout 2 sprite sheet in all six directions. Match the individual silhouette, poses, contacts, facing order, timing and holds. Reuse a rig only for genuinely matching body types and proportions. A shared rig never authorizes borrowing another actor’s performance. No cross-sex motion donors or speculative poses. Flag missing references or directions and preserve verified faithful work. Identify every temporary fallback as unfinished. Displaying source sprites does not complete a modeled animation. This rule supersedes earlier transfer guidance. Keep previous mappings available for rollback.
   Resolve each action and outfit independently. Prefer the verified actor-specific modeled action, then that actor’s matching supplied strip, then a compatible same-actor hold only if both are missing. Keep the choice stable through the action and verify the first visible page after a cold landing.
3. Test the first thing the player sees before scaling up. For a protagonist, inspect creation, inventory, unarmed rest, walking into a stop, occasional idle and combat readiness separately. Compare affected poses in all six facings at matched scale and foot baseline, then review movement at normal speed. Check shoulders, hands, balance, foot contact and transitions. Verify actual runtime clip IDs and fallback use. Report functional coverage and visual findings separately. If the reference is missing or the comparison fails, flag that specific action and continue unrelated work.
4. When fixing a regression, add a focused check where practical for the selected actor, action, source and fallback. Keep a private visual comparison for pose quality. Recheck the affected views on the merged build.

**Vault 13 female continuity (A05-R02).** Male and female Vault 13 protagonists have different bodies. Keep the blue-suit `VaultFemale` model, female bind, rig, weights and textures. Animate from her sheet 133, distinct from sheet 132, Workwear `Vault13Female` and PrimitiveFemale. Keep the independent eight-key Walk and revised nine-key Punch (`58cc608`, `36be855`, registered in `b57a1ba`). Use the same resting key of 133-0 at unarmed rest in and out of combat, including immediately after a punch. Keep the occasional waist gesture separate. Never hold a punch frame as idle. The former transferred Idle, routes Survey and all pose studies are excluded from player selection and regeneration.

**Approved VaultFemale standard (VF02).** The User selected VF01-P06-R05 for the sheet 133 blue suit. Use the independently rigged body and hair with the private R05 procedural neck, hair and contact solver. A standalone bind export cannot reproduce this response. Verify the protected inputs, paired surface hashes and six facing renders before registering a bake. Use only the corresponding supplied female performance for each slot. Preserve the rest, Walk, waist gesture and Punch decisions above. Exclude diagnostic motion. Keep the last verified selection wherever the replacement lacks evidence. Record runtime adoption and fallback coverage separately from approval of the rig.

- **Rig 02–03.** A smoother walk lost the deliberate rhythm of the supplied sprites. Compare the contact poses, held frames and step timing at normal speed in all six views. Extra interpolation can make a technically fluid walk fail this test.
- **Rig 04–05.** The armored figure still looked wrong without its textures. Rebuilding the human underneath and fitting the plates around the body addressed the proportions. Check an untextured silhouette before spending time on surface detail.
- **Rig 06.** The supplied standing and walking art established the scale, stance and movement. A shared 3D skeleton made that work reusable. Judge the final projected sprite against the art, even when the rig looks convincing in Blender.
- **R16** (`b2d9580`). The rifle handoff, finger placement and suit inseam needed attention as the actor stopped and restarted. Inspect the frames between poses for slipping grips and pinched fabric. Preserve the accepted Vault 13 Male body while correcting contact.
- **R18–R21.** The first broad armor reshaping overshot and prompted a return to R16. Later passes addressed bulky Metal limbs, a shortened Leather torso and arm distortion. Compare front, side and rear views with the accepted fit, then watch the jacket wipe and Metal weapon poses. Keep each outfit’s original mesh and texture intact.
- **A02 movement.** Animated heading changes were proposed and explicitly ruled out. Switching directly between six facings preserves the classic response to a command. Do not add turn frames, acceleration or blending to fill an apparent gap.

### Talking heads

**One conversation presenter across the game.** Route NPC speech through `speakAs` or the Mapper dialogue adapter and `dialogueFrame2274`. Keep the same classic controls with a live scene crop if media is absent or fails. No hidden portrait copy, generic system prompt for speech or alternate reply template. Preserve overhead barks, dedicated terminals, two-pane loot and barter returns. Run `node --test servants/mapper/test_dialogue_surface.mjs servants/mapper/test_dialogue_persistence.mjs` and [check the installed game](docs/locations/vault-city/perf01.md) before shipping.

Follow the [talking head production pipeline](docs/talking-heads.md) for every new dialogue portrait and revision. Start with the accepted component versions. Calibrate the five views, fit and review head and clothing geometry separately, then add materials and hair. Keep overhead diagnostic for body fitting. Respect the pass limits and show matched comparisons and measurements before animation. Preserve approved likeness even when clothing scores improve.

For Councilor Halvorsen use V11.1's face, chin and neck with V11.2's shoulders and Council uniform (V11.3). Preserve the originals and keep the rejected V11.2 chin sculpt out of future builds.

**Halvorsen and Dottie are the two mandatory production references.** Read the [workflow comparison and release checks](docs/talking-heads.md#mandatory-production-benchmarks) before choosing a renderer or revising a character. Preserve Halvorsen’s anatomical continuity, directed acting and playback discipline alongside Dottie’s distinctive likeness, fitted costume, readable silhouette and efficient rendering. Give each speaker a distinct posture, movement and voice. Latch is a secondary technical reference. For mechanical characters also benchmark Buzzer R04, including the rigid parts, speech-driven grille, synchronized effects and extended listening loop.

Build the head, neck, shoulders and visible upper body as deformable 3D geometry. Projected textures and separate room plates are useful. A static portrait or flat clothing cutout cannot stand in for the moving body. Demonstrate depth and attachment in matched views and motion.

Use lightweight development previews. Before full coverage, verify a short voiced passage and listening transition at 624 × 320 and 24 fps against both references. Record visual defects, measured throughput and total estimated cost. Start with Dottie’s textured rasterization or Halvorsen’s cropped rendering as appropriate. Require visible improvement at playback size before increasing cost. Preserve approved dialogue and takes. Compare acting changes side by side with one shared recording. Save verified clips and a resumable manifest privately as each line finishes. Follow the integration and delivery rules above.

### Sound, controls and equipment

**One audio edition per playable target.** Build, test and deliver only the private SFX edition using the original Fallout sound effects supplied by the User. This supersedes older dual-edition examples and QA instructions. Skip public or standard audio builds, duplicate packaging and parallel test runs. Preserve intentional silence and flag missing cues instead of creating substitutes. Keep private sound archives and packaged builds outside public Git. Track the build code and cue mappings in Git so the local assets can be included automatically.

- **Build 30** (`fbf01fb`). Earlier builds synchronized footsteps. Review found that the supposed walking cue belonged to an idle fidget. Keep ordinary player walking, running and ground movement clicks silent. Verify sound against the actual event before assigning a cue.
- **Build 34** (`d469176`). Build 32 added fist and boot artwork. Removing it restored readable brass action names. Unequip both hands and cycle Punch and Kick to verify that the weapon box stays text-only in unarmed modes.
- **Build 35** (`f1ae544`). The mechanical AC roll conveys the effect of unspent AP. End a turn with AP remaining, watch AC rise and return on the next turn, then leave combat and check that the AP lights go dark.
- **Inventory** (`cf8baa7`). Newly illustrated variants displaced familiar designs. Restore the recognizable shape and detail from supplied originals for established items. Preserve approved remasters and reserve fresh designs for genuinely new items, including original quest objects.
- **Item art checks are mandatory.** Follow the [item import and verification procedure](servants/tools/ITEM_ART.md) for imports, binding changes and player builds. Use the PID registry and its explicit local IDs. Require a reviewed source digest for substitutions. Check original prototypes, selected bytes, portable inventory, browser inventory and hand slots, drops and held selectors separately. Keep the review lock independent of generation. Never infer approval from a filename, catalog inclusion or a matching illustration. Keep private inputs and generated selections out of commits.
- **A02 held weapons** (`db65439`). Item-specific shotgun and laser rifle trials confused inventory identity with the silhouette visible in play. Check the shared rifle against actor blocks 76–84 and the Flamer and M60 waist carry against 85–94. Switch items and outfits in play. The shared geometry should persist while the appropriate discharge and gameplay behavior change.

### World and story

- **Native subjects and placement.** Use the supplied FRM view, signed support and historical MAP joints to establish dimensions. Identify a whole subject before fitting the reviewed paint. Separate contact, paint and installation evidence. Preserve the camera, actor registration and gameplay pins. Move a crowded installation within its verified supports or hold it. Keep the old export readable. Test the compiled placement, opened states, replacement densities, editor reopen and an ordinary walk. See [SCALE05](servants/mapper/SCALE05.md).
- **Running.** Use each supported body's own unarmed plates through takeoff, stride, direction changes, braking and recovery, including overlays and NPC flight. Never edit the equipped hand to change a pose. Keep walk, idle and weapon actions available on interruption and stop. Check six headings with normal and reduced motion.
- **Evidence for new construction.** Before drawing a room or run, inspect a supplied site on its actual floor. Record its purpose, occupied sides, roof, threshold and both ends of each joint. Compare the original frame and restored paint with the proposed use. Require a physical support and a reason for every fitting, including a supply and receiver for flowing water. Keep uncertain parts out of automatic selection. Check compatible axes, material, spacing, swing and cutaway as one structure. Exercise a bad example and a good one in Mapper, edit, save, reopen and play. Review normal-scale gameplay from both approaches with people present. See the [field examples](servants/mapper/SCALE03.md).

- **Connected elevations.** Keep the original floor pins and slope on both axes. Register the whole supported room, including return, header, moving keys, roof, mounts, masks and inverse pick. Keep the drafting plane on incomplete support. Compare the [SCALE02 checks](servants/mapper/SCALE02.md) against baseline, including sight, shot, cover, interaction, sound and lighting channels. A change in paint height alone must never turn a seat into cover or change reach. Validate each replacement family together and keep the original set available.

- **Fixture integrity.** Check the original room, frame and support in Mapper before using an old search alias. Compare floor prints and actor-relative visible size in both directions with the roof on and off. Keep uncertain assemblies out of the recommended shelf.
- **Building a location.** Use the [Mapper location checklist](servants/mapper/BUILDING-PLACES.md). Identify the supplied map and comparable rooms, their jobs, working sides and routes. Verify the old and remastered sheet pairing and connected architectural family. Block out the plan before props. Walk the occupied approaches, thresholds and interiors both ways. Compare day and night in the ordinary campaign camera. Keep the palette optional. For every object establish its identity in the original scene, purpose, support and reason to be there. Prefer complete editable sets with verified joins. Preserve negative space, leave uncertain areas empty and inspect the result in game.
- **Recovering a group.** Start with the unbound site and exact elevation. Keep a source selector and a complete approach, including supports and end pieces. Compare at matched scale with a freshly placed, reopened copy. Check both door states, eaves, walkable space and original artwork. A repeated pin, sheet title or prototype alone cannot establish function. Keep uncertain fits manual. Count one design once and keep survey media and the editor index out of player updates.

- **Scaffold every settlement first.** Establish the geography, major streets, approaches and travel permissions across the whole playable route. Walk it in both directions. Add functional systems across all towns, then build out their environments. Save detailed art for the stage when the game can be played end to end. Earlier Gecko work decorated service yards before placing the old settlement fork and reactor. Correcting their relationship made that decoration costly to move. Keep the rough draft playable and editable at each pass.

- **Vault City and Gecko.** Attractive scenery alone left familiar towns hard to recognize. Before adding detail, trace the approach, entrances, landmarks and routes a returning player would remember. Explain changes through events by 2274. Verify that the player can explore and discover places independently of the main quest.
- **Act I** (`2d9f774`). Repeated paperwork diluted the stakes. Give a choice consequences the player can encounter, including failure and alternate solutions. New stories can carry the setting’s political satire, psychological horror and dark humor without making every local problem part of the main plot.

## Naming new characters

**Preserve existing characters and their names.** Only rename an established character at the User’s explicit request. Apply the following process to every new character, including minor NPCs and story drafts.

1. Generate a varied shortlist with an online random name generator or by randomly sampling historical name databases. If offline, sample a local name dataset. Do not start from a familiar shortlist of invented names.
2. Choose for the character’s community, geography, family background, upbringing, occupation and faction. Consider Fallout’s retrofuturistic Americana and how local naming customs have changed over two centuries. Let ordinary people have ordinary names. Vary given names, surnames, nicknames, aliases and titles where the setting supports them.
3. Before settling on a name, check the story books, NPC definitions, dialogue and other additions in the campaign. Compare first names, surnames, aliases and similar sounds or spellings. Replace confusing or recycled candidates, even when the full name is unique. Keep intentional family or story connections clear.
4. In the campaign handoff, briefly record the name source and cast check, including any intentional overlap.

## Long campaigns and acceptance

Read this file before planning, after a context reset and before promoting changes. If working from a parent directory or older branch, read the current project instructions explicitly. Follow [the master plan](MASTER_PLAN.md) and [progress record](PROGRESS.md) for ownership and workflow. Respect isolated worktrees and the current assignment.

Prioritize missing classic actions, visible errors and meaningful gameplay consequences. Judge art at normal gameplay scale and speed first. Compare reference, accepted baseline and candidate under matched conditions. For mechanics, replay the same inputs and compare outcomes and costs. Check shared assets across representative items and outfits. A passing test alone cannot justify a stylistic departure.

If two attempts or 20 minutes on a minor refinement produce no perceptible improvement, move on. Preserve time for real regressions, correctness and release checks. A time budget is a ceiling. Stop when useful authorized work is complete.

At handoff, name the reference, the visible change, what stayed unchanged, the in-game verification and any uncertainty. Separate shipped changes from studies. Keep the last faithful version whenever a candidate fails this comparison.

## Current M01 gameplay review

Use the installed private SFX edition and the address printed by M01. Start a new campaign with normal player controls. Keep the initial F6 record unchanged. Record the source commit, verified installation inventory digest and route. Before filming, compare the opening, Downtown crossing and cold return with the approved [Vault City layouts](docs/locations/vault-city/delivery.md). Use [the review guard](servants/mapper/review_m01.cjs) in Playwright. Freeze an independently checked list of `inspect(page).layout` results outside Git, including each required door state. District names and kit hashes alone cannot identify a layout.

On current main, use [campaign_review.cjs](servants/mapper/campaign_review.cjs) with the direct M01 entry. Begin collecting frames only inside its approved callback. This also runs `review_m01.check` on the starting record. Run `check(page, {manifest, commit, inventory, raw, route, step, side, before})` at map changes and before encoding. For an earlier supported M01 build without the wrapper, run this same check before collecting frames with `step: 'start'`. Save each receipt. Use the original quicksave string for `raw` and the matching before receipt for every after checkpoint. Compare the same inputs, seeds, camera and geography. Reject standalone, Dry Wells, developer entry and old-layout saves in negative controls before review. Stop filming on a leak or mismatch. Never use synthetic maps, scripted shortcuts or staged encounters for gameplay review. Keep compatibility tests separate and preserve legacy loading.

## Protected production inputs

Exclude the entire `ProtectedAssets` tree, accepted production masters wherever stored, and directories marked `DO-NOT-DELETE.md` from cleanup, pruning, archive rotation and regeneration. Never change their permissions or write through links. Verify the supplied checksums before using independent working copies. Open model copies with automatic script execution disabled. Only retire individually verified disposable outputs from the current task. See [staging safeguards](servants/tools/updates/README.md#cleanup).

## Campaign storage and handoff

- Check free space on the actual build volume before staging and before large captures. Aim to keep 50 GiB free. Budget 2 GiB of new temporary data per ordinary campaign or 5 GiB for asset work. If estimates exceed these targets, reuse inputs, stream captures or split the work into smaller batches. Report exceptions and actual growth at handoff. Never delete another campaign's files to meet a budget.
- Use one isolated workspace per active campaign and one designated current private installation as the normal baseline. Record its revision and inventory digest. Share only immutable inputs. Prefer sparse worktrees, verified incremental overlays and copy-on-write where supported. Otherwise copy files that will change. Never edit through a hard link or symlink to a baseline. Keep necessary compatibility fixtures, restoration payloads and production dependencies.
- Keep a list of scratch paths created by this run. Encode one take at a time. After decode and timing checks, retire expendable frames and failed takes. For GoFile previews, verify the returned filename, byte count, MD5 and share link against each local file. After verification remove local regenerable preview videos, sheets and capture frames at handoff unless the User requests retention. Keep failed or unverified deliveries available for retry. Never classify gameplay media, animation banks, production references or recovery inputs as previews by extension or directory name alone. Keep lightweight reports, reproduction steps, checksums and private upload receipts. Never store secrets in reports or Git.
- After integration, verify remote ancestry, test the combined revision and check processes, links, ignored files, untracked content and local changes. Remove clean disposable worktrees with normal Git worktree removal only when no consumer depends on them. Keep branch history and leave uncertain paths intact. Never force cleanup.
- During authorized historical consolidation, count shared inodes once. Check consumers and protect sources, saves, current releases and rollback inputs. Record the original path, file hashes, permissions and recovery location for superseded builds. Verify archive contents and test restoration before retirement. Preserve every backing store needed for recovery. Report measured free space before and after separately from logical sizes.
- At handoff report starting and ending free space, net storage attributable to the run including archives, and any retained scratch paths with reasons. Retire verified disposable stages after integration. Never turn temporary full installations into permanent baselines by default.
- Before consolidation, check incoming links, script references, recovery manifests and protection notes including sibling dependencies named in them. Check Git-ignored private assets explicitly. Record existing broken links before changes and compare afterward. Stop and reverse any step that breaks a working dependency. Verify restored bytes with SHA-256 and test a representative launch. A merged branch alone does not make its working directory disposable.

## Building inhabited districts

Start with the [location authoring guide](docs/locations/AUTHORING.md) for reusable generators, private inputs, tests and handoff. Keep its capabilities and examples current when shipping location tools.

### Required historical audit for every returning location

Before designing or changing any returning location, including individual districts, vaults, caves and minor sites, read its existing audit and verify it covers the affected area. If missing, incomplete or superseded, complete the relevant audit first. Record it in the location brief using the [template](docs/locations/TEMPLATE.md). Reuse verified findings for later passes.

- Identify the reference game, edition, source maps, elevations and evidence. Inspect supplied originals, interiors and gameplay. Check scripts and actual use before trusting labels. Keep private assets and raw extracts out of Git.
- Count human placements by district and floor. Separate named and generic roles, occupations, animals, other creatures, conditional appearances, aliases and scripted arrivals. Distinguish placements, unique people and active shift counts.
- Inventory buildings and room uses, landmarks, routes, thresholds, access, services, searchable storage and other interactive objects. Record verified zeroes for empty sites and flag unknowns explicitly.
- Compare historical evidence with current implementation and the proposed story year. Explain what survived, what changed and why. Preserve unresolved canon branches. If evidence is missing, hold unsupported changes and continue verified work. See [Vault City](docs/locations/vault-city/population.md) for an example.

### Construction

Before building or substantially redesigning a settlement, use the [location design brief](docs/locations/README.md) and record the approved scope for the affected area. For Vault City see [VC03](docs/locations/vault-city/README.md). A design proposal does not authorize construction.

Follow [Building places](servants/mapper/BUILDING-PLACES.md#street-before-dressing). Read the comparable original in context, identify who works and lives here, draw the street and service routes, then terrain, shells and rooms. Plan around real actors and gates. Fit supported assemblies, integrate the bindings, subtract distractions and compare matched ordinary play. Leave uncertain space clear.

## Ground-floor continuity

Build visible ground-floor rooms and their street on one map by default. Walk through a real door and cut away the roof while retaining the surrounding street. Enlarge, move or redesign the building to fit working faces, walls and party clearance. Reserve transitions for real elevation changes, subterranean spaces, large distinct districts and travel. Never simulate entry with hidden loading, coordinate jumps, disconnected rooms or a remote menu. Check both directions against the [location standard](docs/locations/README.md).
