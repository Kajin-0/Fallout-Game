"""Pose times in base punch intervals (1/15 s). The hit window is still
[4,5) with the precise contact at 4.5. The fist reaches key four at 4,
holds on contact, and clears it into the follow-through at 4.76.
"""
# Allocate the approach by fist travel. The winding shoulder gets a
# smaller fraction of a beat. Keep room for the longer steps through
# extension and avoid a second acceleration immediately after release.
DRIVE_TIMES=[0,1,1.76,2.13,2.49,3.,3.51,4,4.76,5.35,6.22,7.28,8.22,9]
def clock(suit):
    result=[]
    for t,k in zip(DRIVE_TIMES,[109,110,111,'body/Drive:0',112,'body/Drive:1','body/Drive:2',113,'body/Drive:3',114,115,116,117,118]):
        if not suit and k in (109,118):k=0
        result.append([t,k])
    return result

# Presentation points in seconds. Move the preparatory lift toward the
# start of the motion, leaving 146 ms for extension into the same contact.
# Hold the strike and allow the long return to decelerate before gather.
THRUST=[0.,.072,.154,.300,.392,.506,.628,.714,.800,.900]
