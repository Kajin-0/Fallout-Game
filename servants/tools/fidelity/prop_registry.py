"""Only original actor classes may select a held prop. Item IDs do not."""
from melee_props import equipment as blade
from launcher_prop import equipped as shoulder
from support_props import equipped as waist
from rotary_prop import equipped as rotary


def attachment(family):
    return {'knife':blade,'rocketLauncher':shoulder,'heavy':waist,'minigun':rotary,'huntingRifle':common_rifle}.get(family)


def common_rifle(q):
    """The slim long gun in 76–84 uses the generic project rifle.

    Use the same local origin, bore and rigid placement on every outfit.
    The review mesh has its own visual tip. Existing discharge markers
    remain on the animation bank until a separate registration review.
    """
    from props import model
    name,center,axes=q.prop
    if name!='huntingRifle':raise ValueError('Expected the rifle class')
    v,f,c=model('huntingRifle')
    return v @ axes.T+center,f,c
