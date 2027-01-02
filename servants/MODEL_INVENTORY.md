# Fallout model inventory

[Runtime selection and review checks](RUNTIME.md) · Verify the installed baseline, source changes and actual character banks before recording.

21 December 2026 · Vault City sync `ae1a6ac` and courtyard dog

The visiting caravan uses a static, left-facing Blender render of the supplied two-headed Brahmin in `art/brahmin0.webp`. The source model SHA-256 supplied with the render is `a4fbc3b974b7bc50936569274a2836e95fd054793b80f5ff442cb42a7b5af701`. The freight rail, tether and ground shadow use separate scenery plates.

## Casting and source status

All 24 Meshy Blender uploads opened with scripts disabled. SHA-256 identified 23 distinct sources. All have packed images and none have an armature in the source scene. Runtime animation uses separate rigs and baked art. Preserve the originals and their textures.

The five new cast entries have direct source mappings. Older role names identify related art in the game. They do not establish the exact mesh revision used for a bake. The two female peasant sources still need to be matched to the Skirt and Vest sheets. Keep the deprecated male player artwork out of new NPC assignments.

The five unused creatures were checked in Blender. Keep both Enclave originals as well. The Perimeter Ridge uses the existing Enclave sheet. Its exact source revision is unconfirmed. A source in this list does not imply a permanent VPS copy.

### New city cast

| Model | Use in this build | Vertices | Images | Source |
|---|---|---:|---:|---|
| Primitive male | Rico, water carrier | 772,156 | 3 | `Meshy_AI_Fallout_2_Human_Male_Primitive_20261221_image-to-3d-texture.blend` |
| Primitive female | Nadia, barracks | 767,942 | 3 | `Meshy_AI_Fallout_2_Human_Female_Primitive_20261221_image-to-3d-texture.blend` |
| Long-haired jacket | Vex, runner | 1,314,928 | 3 | `Meshy_AI_male_long_hair_leather_jacket_model_20261218_image-to-3d-texture.blend` |
| Vault 13 female | Mira, caravan hand | 798,454 | 3 | `Meshy_AI_female_vault_13_dweller_character_20261218_image-to-3d-texture.blend` |
| Dog | Outer Courtyard freight lane | 1,292,999 | 3 | `Meshy_AI_fallout2_dog_creature_20261218_image-to-3d-texture.blend` |

The dog uses a 27-bone rig on the complete mesh. Its 144 orthographic views cover idle, walk and run. See [the bake notes](tools/dog/README.md) for the private master workflow and packed runtime assets.

### Available for future roles

| Model | Use in this build | Vertices | Images | Source |
|---|---|---:|---:|---|
| Brahmin | No current spawn | 1,027,906 | 3 | `Meshy_AI_Fallout_2_Brahmin_Two_Headed_Cow_20261218_image-to-3d-texture.blend` |
| Super mutant | No current spawn | 1,372,245 | 3 | `Meshy_AI_fallout2_super_mutant_creature_20261218_image-to-3d-texture.blend` |
| Gecko | No current spawn | 617,950 | 3 | `Meshy_AI_Fallout_2_Gecko_Creature_20261221_image-to-3d-texture.blend` |
| Ghoul | No current spawn | 601,508 | 3 | `Meshy_AI_fallout2_ghoul_character_20261218_image-to-3d-texture.blend` |
| Adult deathclaw | No current spawn | 610,325 | 3 | `Meshy_AI_fallout2_adult_deathclaw_creature_20261218_image-to-3d-texture.blend` |
| Enclave A | Ridge sheet source unverified | 1,373,243 | 3 | `Meshy_AI_enclave_advanced_power_armor_soldier_20261217_image-to-3d-texture (1).blend` |
| Enclave B | Distinct source, Ridge sheet source unverified | 1,472,464 | 3 | `Meshy_AI_Enclave_Advanced_Power_Armor_Soldier_20261217_image-to-3d-texture.blend` |

### Existing character and equipment families

| Model | Use in this build | Vertices | Images | Source |
|---|---|---:|---:|---|
| Vault 13 male | Player role, legacy source | 308,328 | 3 | `Meshy_AI_Vault_13_Dweller_Character_20261217_image-to-3d-texture.blend` |
| Male peasant | Civilian role | 729,571 | 3 | `Meshy_AI_Male_Peasant_Character_20261217_image-to-3d-texture.blend` |
| Female peasant 2 | Civilian source, binding uncertain | 603,844 | 3 | `Meshy_AI_Female_Peasant_2_Character_20261217_image-to-3d-texture.blend` |
| Female peasant | Civilian source, binding uncertain | 521,502 | 3 | `Meshy_AI_Female_Peasant_Character_20261217_image-to-3d-texture.blend` |
| Radscorpion | Hostile creature | 694,853 | 3 | `Meshy_AI_fallout2_radscorpion_creature_20261217_image-to-3d-texture.blend` |
| Leather jacket | Equipment | 808,365 | 3 | `Meshy_AI_male_leather_jacket_character_20261217_image-to-3d-texture.blend` |
| Leather armor | Equipment | 773,680 | 3 | `Meshy_AI_male_leather_armor_character_20261217_image-to-3d-texture.blend` |
| Metal armor | Equipment | 947,484 | 3 | `Meshy_AI_male_metal_armor_character_20261217_image-to-3d-texture.blend` |
| Combat armor | Equipment | 911,122 | 3 | `Meshy_AI_male_combat_armor_character_20261217_image-to-3d-texture.blend` |
| T-51b | Power armor | 1,410,275 | 3 | `Meshy_AI_T_51b_Power_Armor_Character_20261217_image-to-3d-texture.blend` |

### Reference geometry

| Model | Use in this build | Vertices | Images | Source |
|---|---|---:|---:|---|
| Male head | Study mesh | 9,500 | 4 | `Meshy_AI_Male_Head_Quad_Base_Mesh_20261220_texture_remesh_quad.blend` |
| Male head copy | Identical to male head | 9,500 | 4 | `Meshy_AI_Male_Head_Quad_Base_Mesh_20261220_texture_remesh_quad(1).blend` |

## Additional rig and study files

The Library also lists these 16 working files. They are cataloged by filename and size only. They were excluded from the 24 source checks.

| File | MiB |
|---|---:|
| `Head_A_Shape_Study.blend` | 31.9 |
| `Last_Draw_Rig05.blend` | 30.7 |
| `Last_Draw_Rig06.blend` | 31.4 |
| `Last_Draw_Rig08.blend` | 44.3 |
| `Last_Draw_Rig09.blend` | 44.3 |
| `Rig09_Enclave.blend` | 139.3 |
| `Rig09_T51b.blend` | 136.0 |
| `Rig10_Enclave.blend` | 113.7 |
| `Rig10_T51b.blend` | 112.0 |
| `Rig11_Skirt.blend` | 55.6 |
| `Rig11_Vest.blend` | 61.9 |
| `Rig12_Enclave.blend` | 107.0 |
| `Rig17_Vault_Pistol.blend` | 50.7 |
| `Rig18_Vault_Pistol.blend` | 50.9 |
| `Rig20_Vault_Interactions.blend` | 44.1 |
| `T51b_Rig04.blend` | 6.4 |

## Source integrity

Digests cover the original uncompressed .blend files. The two identical head uploads have separate entries.

| Model | Bytes | SHA-256 |
|---|---:|---|
| Primitive male | 156,322,202 | `2c7a44b5672ae45837db9ad87d7ed357271ac4ce47dd552a26aded8ab4c8217a` |
| Primitive female | 152,004,795 | `b09e1cb088ad4529afc296af7401342b275642efd914f4e93d9fa15157147897` |
| Long-haired jacket | 250,981,138 | `eb5b11067314856b7a6b7c6e72bc0ad1c342265e651b8241294f0898a9bdd2d8` |
| Vault 13 female | 155,212,246 | `834e8ea55f53962c57e82862268e6327479512a6bc086f1a8830d321adc1ec91` |
| Brahmin | 212,682,554 | `a4fbc3b974b7bc50936569274a2836e95fd054793b80f5ff442cb42a7b5af701` |
| Super mutant | 260,929,113 | `f63555daf09184c949db4b10cfe1bf50616947a94f1ff0602e12e5ae5ada76e4` |
| Gecko | 129,600,343 | `9c289068127cb7a0305720cf28fe3ce749423d40281aaeb3c406658b85a5ea1f` |
| Ghoul | 130,789,101 | `7026a7eb03a1617f80157621cf80e5b2faea60e0023ec7713dd911515089ba99` |
| Dog | 250,886,879 | `a89b39061245d9c7c871e781b2fdbe6a9205dbba436656e0918633a6e9f42faa` |
| Adult deathclaw | 128,271,896 | `012c50f4b6397b4159a1e6999e736a3d3e4b6cddd897fe0e2a9870b93709bcca` |
| Enclave A | 261,843,389 | `a96a3854d850d82551f8a64811dba06d6d7c7f628cc22abed506488f82376711` |
| Enclave B | 279,110,975 | `43defbcc09f1a47e32ecc24d8be660475b4cf414685cfd89a8a20e8abddd66e8` |
| Vault 13 male | 73,134,610 | `9170102df17ea7c8f19c0d482e4e62ff852d7eef5b4b1d73f2a7590ee31684d2` |
| Male peasant | 151,244,727 | `5b3cf70efc6ef7442d29913d97a358ef0d4ed4623078bc89874caf6d8559dc15` |
| Female peasant 2 | 127,372,018 | `d4222082a86f3234396a5a4b25cdc4e051fe81bd37182a7357a24e58078223ee` |
| Female peasant | 111,800,036 | `3cc32fa16406e793a7b87da74209e16605eba7a30a6f594816747797cb9cb66e` |
| Radscorpion | 143,678,053 | `64a33891fbf70707f09920d1abc84c54a6419cdd04a2fa6d08ca4f156cda1b34` |
| Leather jacket | 161,128,905 | `82756856f44fbd679adbbe7ea0459f60987c835b18ef11446f143ad32468a73d` |
| Leather armor | 155,090,565 | `29a8fbb076309d6f80d1192961adbe12f0913fa69ba5d3cfa427111131465115` |
| Metal armor | 192,916,193 | `31b200d17b6979ec8e79f3752686638cd20a95c5a05f973b10466cd2360e4baa` |
| Combat armor | 180,941,549 | `ccc203ed5cc4d1b6986688740607b0e7aaa92a0f16aa03af6e8aaac543174238` |
| T-51b | 268,194,908 | `2d111b7c64379f66fd7a26e1439fcbaa162f8b981fa1dcddfc46c28b7618e830` |
| Male head | 33,060,550 | `85159c97e93ec7ef812759e815323be7a166449c92223561dd15fc764e69a6c4` |
| Male head copy | 33,060,550 | `85159c97e93ec7ef812759e815323be7a166449c92223561dd15fc764e69a6c4` |
