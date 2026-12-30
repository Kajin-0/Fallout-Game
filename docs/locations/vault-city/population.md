# Vault City population • 2241 evidence and 2274 targets

[VC03](README.md) · [People and consequences](people.md) · [Existing placement register](cast.csv)

**30 December 2026 · Approved planning revision.** Aim for **150 distinct human NPCs** across the mature playable location, with a working range of **140–160**. This replaces the earlier exploratory estimate. It does not authorize new characters, alter P06 scope or require every resident to be visible at once.

## Where people belong

| District | 2241 human placements | 2274 target | Change |
| --- | ---: | ---: | ---: |
| Outer Courtyard | 30 | 42 | +12 |
| Inner Downtown | 46 | 50 | +4 |
| Council District | 43 | 44 | +1 |
| Vault 8 | 3 | 6 | +3 |
| Core subtotal | 122 | 142 | +20 |
| Peripheral locations | — | 8 | — |
| Total in each survey | 122 | 150 | — |

The original four maps put 89 of 122 human placements (73%) Downtown or in the Council District. Keep those districts populous. The comparable core target of 142 is 16.4% above the original placement count. This is a design comparison across unlike counting methods, not a claim about demographic growth. Peripheral sites have no equivalent row in this source sample.

- **Courtyard.** Count the Stacks, Processing, Annex and Spittoon within the 42. Concentrate arrivals, bonded labor and commerce on the work street. Preserve sightlines to Toma and access to the clinic and guard.
- **Downtown.** Use the 50 to show households, services, Corrections, workshops and the labor behind Citizen comforts. Check a street away from the quest route.
- **Council.** The 44 include petitioners, working Citizens, guards, servants and families throughout the district. Only hearing participants belong in the chamber during proceedings.
- **Vault 8.** Keep medical and technical work concentrated. Allow quiet floors. Six people across the intended accessible spaces confer no new access rights.
- **Periphery.** Reserve eight for people anchored outside the core. A visiting caravan worker counts once even if seen at two stops.

## Primary roles for 2274

Assign one primary role per identity. Record other traits and temporary activities separately. A guard drinking after duty remains a guard. A worker detained for one scene keeps their usual role. The detainee allocation covers characters whose principal local role is detention.

| Primary role | Target |
| --- | ---: |
| Ordinary Citizens and families | 31 |
| Servants and bonded laborers | 32 |
| Guards and security | 27 |
| Merchants and shopkeepers | 12 |
| Government officials and clerks | 12 |
| Scientists and medical personnel | 7 |
| Maintenance and technical workers | 8 |
| Caravan personnel and outsiders | 13 |
| Prisoners and detainees | 8 |
| Total | 150 |

District and role totals describe the same people. Assign each a stable identity, home district, primary role, current station, schedule, availability conditions and aliases. Story access, housing capacity, performance and believable work take precedence over a numerical target. Record deviations with the observed reason. Never create filler to close a gap.

## Original map audit

The source is the supplied Fallout 2 MASTER.DAT, SHA-256 `1c7507ef59d90f74b3cf39db68b8be9fc82ba589fce801ea157dd7b917096c85`. Count top-level critter records by source map and elevation. Resolve script indices through scripts.lst and cross-check prototype and dialogue identities. Exclude five Courtyard Brahmin. No player, inventory records or runtime spawns were added. A script group describes the placement's behavior and may differ from the character's occupation.

| Source | Generic script groups | Other individual script placements | Humans |
| --- | --- | ---: | ---: |
| VCTYCTYD | 5 outsiders, 4 prisoners, 4 guards, 3 bar patrons | 14 | 30 |
| VCTYDWTN | 13 servants, 11 guards, 4 prisoners, 4 bar patrons, 3 family | 11 | 46 |
| VCTYCOCL | 11 servants, 9 guards, 7 working Citizens, 6 bar patrons, 5 family | 5 | 43 |
| VCTYVLT | Level 1 has Troy and Phyllis, level 2 is empty, level 3 has Martin | 3 | 3 |

Generic scripts alone account for 24 servant and 24 guard placements. Named staff can add to those roles. For example, a Council guard uses the Stark prototype with a generic guard script. The Downtown Stark script identifies the named character. Counting prototype names would misrepresent the cast.

## Checks for each district pass

1. Report original placements, current authored placements, distinct human identities and the proposed target separately. Reconcile scripted residents outside the ordinary roster. The historical 91-row project register includes creatures and conditional placements and cannot establish a hiring gap.
2. Count living, eligible people by actual station at a fixed morning, workday and evening time on the same story branch. Record absences, recruitment, deaths and lockdown separately. Never sum snapshots. Deduplicate alternative placements such as Della in Corrections and the Stacks.
3. Walk the street at normal camera scale. Check public activity, service availability, room capacity, queues, party clearance and frame times. Compare with the source and explain each intentional change through the intervening 33 years.
