# LangLearn — 3D characters

All seven characters (Lyra, Kael, Orin, Sera, Nero, Varen, The Archivist), built in Blender 5.2 with MPFB 2 (MakeHuman).

- `langlearn_characters.blend` — the scene: every character rigged (MPFB default skeleton), dressed and posed, plus the camera, lights, floor and dusk backdrop.
- `glb/<name>.glb` — one export per character (mesh + skeleton + props). Procedural materials export as flat colours; bake textures before using them in a game engine.
- `renders/` — full-res PNGs: `portrait_*` (4:5 bust), `avatar_*` (square head shot), `full_*` (full body), `cutout_*` (transparent, knee-up), `lineup_cast.png` (whole cast). Old test renders are in `renders/_checks/`.
- `web/` — the same images as compressed WebP, as used in the design system and the screen designs.
- `scripts/` — the build scripts. In Blender's Python console run `ll_lib.py`, `common.py`, then a character file (e.g. `kael.py`) and call `build_kael()`; `lyra.py` builds Lyra with `dress_lyra()`.
