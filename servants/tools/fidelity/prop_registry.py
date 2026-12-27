"""Only the listed prop families override the registered equipment pass."""
from armory import blade
from launcher_prop import equipped as shoulder
from support_props import equipped as waist


def attachment(family):
    return {'knife':blade,'rocketLauncher':shoulder,'flamer':waist,'m60':waist}.get(family)
