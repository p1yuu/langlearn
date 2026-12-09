# The Archivist — face never shown
import bpy, builtins, math
from mathutils import Vector
LL = builtins.LL; S = LL['srgb']

def build_archivist():
    if 'Archivist' not in bpy.data.objects:
        LL['make_human']('Archivist', {"gender": 0.5, "age": 0.6, "muscle": 0.6, "weight": 0.72, "height": 0.8, "proportions": 0.6},
                         {"caucasian": 0.34, "asian": 0.33, "african": 0.33}, 'Middleage asian male', hair=None)
    ch = LL['char']('Archivist'); rig = ch['rig']
    LL['clear_parts']('Archivist'); LL['reset_pose'](rig)
    lm = LL['landmarks'](ch)
    LL['pose_arms'](rig, down=30, elbow=-30, fwd=6)
    t = LL['arm_axis'](ch); G = LL['garment']; SB = LL['smooth_boundary']; EB = LL['edge_band']; fab = LL['fabric']
    Z, k = LL['zscale'](ch)
    M = dict(
        parch=fab('Arch_parchment', S('#a89f8a'), rough=0.92, sheen=0.2, bump=0.45, weave=400, var=0.25),
        parch2=fab('Arch_parchment2', S('#958c77'), rough=0.92, sheen=0.2, bump=0.5, weave=380, var=0.3),
        script=fab('Arch_script', S('#b8b09b'), rough=0.9, sheen=0.1, bump=0.3, weave=500, var=0.2, pattern='script',
                   pcolor=S('#3e3126'), pscale=55, emit=S('#45d4ff'), estr=0.6, axis='XZ'),
        inner=fab('Arch_inner', S('#0b0b10'), rough=1.0, sheen=0.0, bump=0.0, var=0.0),
        mask=fab('Arch_mask', S('#1a1c22'), rough=0.42, sheen=0.0, bump=0.08, weave=40, metallic=0.2, coat=0.3, var=0.25),
        line=LL['emissive']('Arch_line', S('#7ff3ff'), 22.0),
    )
    P = []; nz = lm['neck'].z
    # base robe: torso + long sleeves past the hands
    P.append(G(ch, 'Archivist.robe', 'helper-tights', keep=lambda p: Z(0.9) < p.z < nz + 0.08 and t(p) < 0.99, off=lambda p: 0.014 + (0.04*((t(p) - 0.45)/0.55) if t(p) > 0.45 else 0),
               thick=0.005, mat=M['parch'], post=SB, sub=2))
    P.append(G(ch, 'Archivist.handwraps', 'body', keep=lambda p: t(p) > 0.95, off=0.004, thick=0.002, mat=M['script'], post=SB, smooth_iter=2))
    P.append(EB(ch, P[0], 'Archivist.sleevescript', width=0.04, region=lambda c: t(c) > 0.8, mat=M['script']))
    hw, fy, by = LL['body_halfwidth'](ch, Z(0.92))
    cy = (fy + by)/2
    # skirt of stacked wrappings like bound pages, each edge carrying a row of script
    layers = [(Z(1.02), Z(0.66), 1.02), (Z(0.74), Z(0.42), 1.1), (Z(0.5), Z(0.18), 1.18), (Z(0.26), 0.0, 1.26)]
    for i, (z0, z1, sc) in enumerate(layers):
        rings = [(z0, 0.0, cy, (hw + 0.025)*sc, (cy - fy + 0.025)*sc, (by - cy + 0.03)*sc, 5, 0.0),
                 (z1, 0.0, cy, (hw + 0.045)*sc, (cy - fy + 0.045)*sc, (by - cy + 0.05)*sc, 5, 0.012)]
        ob = LL['loft'](ch, f'Archivist.wrap{i}', rings, mat=M['parch'] if i % 2 == 0 else M['parch2'], bone='root', sub=2, thick=0.005)
        P.append(ob)
        z = z1 + 0.035
        P.append(LL['loft'](ch, f'Archivist.wrapscript{i}', [(z, 0.0, cy, (hw + 0.047)*sc, (cy - fy + 0.047)*sc, (by - cy + 0.052)*sc, 5, 0.012),
                                                             (z1 - 0.002, 0.0, cy, (hw + 0.0475)*sc, (cy - fy + 0.0475)*sc, (by - cy + 0.0525)*sc, 5, 0.012)],
                            mat=M['script'], bone='root', sub=1, thick=0.002))
    # torso wrappings (diagonal bands) + broad mantle
    for i, (a, b, s_) in enumerate(((Z(1.05), Z(1.13), 0.25), (Z(1.18), Z(1.26), -0.22))):
        P.append(G(ch, f'Archivist.band{i}', 'helper-tights', keep=lambda p, a=a, b=b, s_=s_: a + s_*p.x < p.z < b + s_*p.x and t(p) < 0.05,
                   off=0.03, thick=0.004, mat=M['script'], post=SB))
    P.append(G(ch, 'Archivist.mantle', 'helper-tights', keep=lambda p: nz - 0.2 < p.z and t(p) < 0.3, off=0.05, thick=0.006, mat=M['parch2'], post=SB, sub=2, smooth_iter=3))
    P.append(EB(ch, P[-1], 'Archivist.mantlescript', width=0.035, region=lambda c: c.z < nz - 0.05, mat=M['script']))
    P.append(LL['hood'](ch, 'Archivist.hood', M['parch'], off=0.055, deep=0.075, point=0.03, open_w=0.07, open_top=0.04, open_bot=-0.04, thick=0.008, inner=fab('Arch_hoodin', S('#3a342a'), rough=1.0, sheen=0.0, bump=0.2, weave=300)))
    # inside of the hood is dark; the mask-plane of the unknown material with a vertical line of light
    e = lm['eye']; hy = lm['face_y']
    P.append(LL['sphere'](ch, 'Archivist.void', (0, hy + 0.035, e.z - 0.02), 1.0, scale=(0.085, 0.045, 0.12), mat=M['inner'], bone='head'))
    P.append(LL['sphere'](ch, 'Archivist.mask', (0, hy - 0.012, e.z - 0.015), 1.0, scale=(0.062, 0.015, 0.095), mat=M['mask'], bone='head', seg=32))
    P.append(LL['box'](ch, 'Archivist.light', (0, hy - 0.0275, e.z - 0.012), (0.0028, 0.003, 0.125), mat=M['line'], bone='head'))
    LL['tag'](P)
    for o in bpy.data.objects:
        if o.name.startswith('Archivist.') and not o.get('ll_part') and o.type == 'MESH' and o.name != 'Archivist':
            o.hide_render = True; o['ll_hidden'] = 1
    LL['skin_tone'](ch['body'], mix=S('#3a3633'), strength=0.6, bright=-0.2)
    return ch, P
LL['build_archivist'] = build_archivist
print('archivist.py loaded')
