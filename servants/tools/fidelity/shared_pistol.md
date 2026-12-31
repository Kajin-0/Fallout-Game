# Shared held pistol

Use the registered animation environment and an external `PISTOL_MODEL` export. The loader checks the private sidearm digest. Never put the mesh, master, reference frames, registration tables or rendered atlas files in the repository.

Use `animation/check_pistol.py` with the registered outfit folders. Preserve original take revisions. The control adapter applies a rigid adjustment about the right grip on selected carry, stow and powered hit exposures. It updates the visual muzzle in that same frame. Keep its adjustment out of body, motion and resident transfer controls. The native matched hold is west, High 02. The high ballistic discharge is Fire 01. The low discharge is Low 02.

Rebuild primary banks, equipped runs and head stencils. The high and low sidearm plates carry two ballistic lights. Keep the shared body and both light registrations. Generate resident takes and six-heading emitter points in ground-relative metres using the wardrobe projection. Keep authored source sprite bridges untouched. Pass the installed servants directory, primary plates, resident plates, stencils and a fresh private delta folder to `rifle_install.py --family pistol`. Preserve the alias table, update media digests and verify the resulting cumulative installation.

On the private game, use `qa_rifle.cjs` with the loopback index URL and `pistol`. Test registered fire, low shots, equip and stow on the three player items. The two armored stow aliases follow the same eleven keys as the base pistol. Check reload AP and ammo, both player and guard emissions, all facings and the native sprite bridges. Recheck unrelated classes and the unarmed sprint separately.
