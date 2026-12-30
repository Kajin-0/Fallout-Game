"""Only original actor classes may select a held prop. Item IDs do not."""
from melee_props import equipment as blade
from launcher_prop import equipped as shoulder
from support_props import equipped as waist
from rotary_prop import equipped as rotary


def attachment(family):
    return {'knife':blade,'rocketLauncher':shoulder,'heavy':waist,'minigun':rotary,'huntingRifle':common_rifle}.get(family)


def common_rifle(q):
    """Use the shared hybrid exterior at the existing grip and bore sockets.
    """
    from props import model
    name,center,axes=q.prop
    if name!='huntingRifle':raise ValueError('Expected the rifle class')
    v,f,c=model('huntingRifle')
    return v @ axes.T+center,f,c
