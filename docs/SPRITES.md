# Pose and movement guide

The player is the olive suit. Mara Voss wears the darker suit. The comparison in CHAR pairs the front and rear views of the player.

## Rendering

The 1672 × 941 yard uses a projected odd-row grid with 84 px between column centers, a 42 px stagger and a 40 px row step. Distances use a 1.9 vertical correction. The 125 reachable hexes exclude the keeper and scenery. Breadth-first routing resolves equal-length choices by distance to the destination.

The main canvas draws actors in foot-height order. Each full standing render uses a path mask to separate the character from its background and baked shadow. The moving textures use transparent cells. On load, the renderer locates the opaque bounds and estimates a horizontal pivot from the torso. It caches body and shadow textures per scale. The ground shadow and step dust are independent layers.

| Asset | Grid | Active frames |
| --- | --- | --- |
| T-51b.webp and Enclave.webp | 2048 × 2048 each | Original front poses |
| walk.png | 6 × 2 | Only the six forward poses in the top row |
| side.png | 4 × 2 | Eight lateral poses |
| rear.png | 4 × 2 | Frame 0 for standing. The stride uses 4, 6, 5, 3, 2, 0 in order. |

The previous back design in the bottom row of the forward texture is unused. The two externally supplied character sheets are absent from the build. Their figures were only about 12–15 pixels tall. They informed body outline and movement direction. The rear metalwork is an interpretation, with a shallow vent between the shoulders and a fitted waist. The player keeps the rear pose after walking away.

## Limits and next pass

The renderer mirrors left-facing movement. This also mirrors the asymmetric shoulder plates. Some steps still slide because each pose came from an illustration. For production, render six independent headings from one rig with a fixed orthographic camera. Export a rest pose and eight equally timed walk frames per heading, with a shared ground origin and marked heel strikes. At each planted foot, measure displacement in world coordinates after root motion. Target at most two pixels of drift at the 214 px display scale. Inspect the 96 and 148 px scales for readability.
