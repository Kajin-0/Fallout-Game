# Coastal encounters and exit margins

The coast road and the explorer's watch on a coast road cell can use a surveyed
shore for an ordinary bank, patrol, overlook or roadblock company. A stable
hash of the completed ticket chooses a shore after the ordinary draw. It
doesn't consume a roll. Company, bearing, detection and time remain on the
ticket. A booked journey with an older terrain stamp keeps its earlier field.
Other families keep their terrain, including incidents that need authored
industrial cover. No town or scripted stop is routed through this book.

## Private survey identity

Use the numbered coast files in their own namespace. The sixth source has
the first shore's header number but a distinct filename, internal name and
layout. Slot 112 in the supplied registry names an absent file. Only the
coast book uses the twelfth shore for this slot, based on its internal name,
header and matching index. This is an inferred reconstruction decision.
The original registry remains unchanged.

Use the registered entry and orientation. Formation starts in the world
table are evidence for the old game, not new player arrivals. In particular
there are no configured starts on the eighth shore and three start records
point outside the third shore's only elevation. Do not invent floors or
start cells. The fifth shore has a real two-way passage. Use the same
level-aware stop and visit lifetime as the earlier highlands. The opposite
landing stays clear. Do not reuse old quest scripts or inventory.

## Drawing the margin

The private converter records the directed rim of the actual world exit
image at each surveyed negative destination. The original engine switches
to the world exit art and uses a finite image. Extending its outward edge
to the available ground margin is an adaptation for the wider viewport.
Physical crossings still come only from the live cells of the current exit.

## Ground and exit paint

Exit paint is a visual layer. Only the original live cells in `sections`
participate in targeting, entry, approach and travel. Old kits without a
band and unsurveyed trail ends retain the ordinary carpet. Doors and
scripted interaction targets do not become step exits.

The survey painter clips a single anchored checkerboard to the union of
outward footprints. Connected perpendicular runs share an outer corner.
Only a registered, blocked marker between two live markers in an unbroken
axial row may continue a strip. A missing mark still splits the row.
Clip against the allocated floor diamonds, excluding empty and open-sea
tiles. Occupancy is a pathfinding decision. A prop can block several
cells while only its opaque pixels cover paint. A second paint pass above
the actors would cover them too.

For town streets and regional exits, carry each open part of the actual
frontage outward on its declared side. Stop at a separate destination,
a roofed room or the edge of the ground. The two return paths authored
on marine tiles keep just their original cell footprints. Local and
interior connections also keep only their footprints. The five older
painted plates have their own explicit list of polygon openings. Detail
already flattened into a plate cannot be independently depth sorted.

Build geometry once per assembled scene. Zoom and pan transform the
cached paths. Both inks use a common two-pixel screen pattern anchored to
the rounded world origin. Render over paving and below the scenery and
actor queue. The survey floor can be composited behind this stack last.

## Verification

Run the installed survey tests from the mapper directory with a private
kit, including test_desert.mjs, test_highlands.mjs, test_ruins.mjs,
test_coasts.mjs and test_survey_exits.mjs. Pass the kit directory as the
first argument. The last test checks ground area, wet cells, unchanged
crossings and coverage of every live world exit center. The art and all
site-specific profiles belong to private staging.

Run `node --test test_exit_floor.mjs` for independent shape, adjacency,
water, marker, lane, local footprint and cache tests. Compare the NDJSON
from `node test-exit-grids.mjs KIT OUTPUT` on both builds. Use the installed
browser suites `qa_exit_grids.cjs` and `qa_exit_combat.cjs` for restores,
access, followers, redirects and combat costs.
