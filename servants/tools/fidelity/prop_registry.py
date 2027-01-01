"""Only original actor classes may select a held prop. Item IDs do not."""
from melee_props import equipment as blade
from launcher_prop import equipped as shoulder
from support_props import equipped as waist
from rotary_prop import equipped as rotary


def attachment(family):
    return {'knife':blade,'rocketLauncher':shoulder,'heavy':waist,'minigun':rotary,'huntingRifle':common_rifle}.get(family)


def common_rifle(q):
    from shared_rifle import place
    return place(q, "huntingRifle")
