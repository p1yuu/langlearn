# Varen — the mysterious stranger
import bpy, builtins, math
from mathutils import Vector
LL = builtins.LL; S = LL['srgb']

def build_varen():
    if 'Varen' not in bpy.data.objects:
        LL['make_human']('Varen', {"gender": 1.0, "age": 0.5, "muscle": 0.4, "weight": 0.3, "height": 0.72, "proportions": 0.9},
                         {"caucasian": 0.7, "asian": 0.3, "african": 0.0}, 'Young caucasian male',
                         hair=None, brows='Eyebrow012', lashes='Eyelashes03')
        ch = LL['char']('Varen')
        LL['face'](ch, {'head-oval': 0.6, '*-cheek-bones-incr': 0.35, 'nose-scale-horiz-decr': 0.25, 'mouth-angles-up': 0.18,
                        'chin-height-incr': 0.15, 'head-fat-decr': 0.5})
    ch = LL['char']('Varen'); rig = ch['rig']
    LL['clear_parts']('Varen'); LL['reset_pose'](rig)
    lm = LL['landmarks'](ch)
    LL['pose_arms'](rig, down=38, elbow=-8, fwd=2)
    LL['grip'](ch, 'L', 15, 5); LL['grip'](ch, 'R', 15, 5)
    t = LL['arm_axis'](ch); G = LL['garment']; SB = LL['smooth_boundary']; fab = LL['fabric']
    Z, k = LL['zscale'](ch)
    M = dict(
        robe=fab('Varen_robe', S('#a59dba'), rough=1.0, sheen=0.0, bump=0.0, var=0.04),
        inner=fab('Varen_inner', S('#4a4458'), rough=1.0, sheen=0.0, bump=0.0, var=0.0),
        band=LL['emissive']('Varen_band', S('#d9d0ff'), 9.0),
    )
    P = []; nz = lm['neck'].z
    P.append(G(ch, 'Varen.robe', 'helper-tights', keep=lambda p: Z(0.9) < p.z < nz + 0.08 and t(p) < 0.975, off=lambda p: 0.012 + (0.02*((t(p) - 0.5)/0.47) if t(p) > 0.5 else 0),
               thick=0.004, mat=M['robe'], post=SB, sub=2))
    hw, fy, by = LL['body_halfwidth'](ch, Z(0.92))
    cy = (fy + by)/2
    rings = []
    for z, sc, w in ((1.0, 0.98, 0), (0.9, 1.06, 0), (0.6, 1.18, 0.0), (0.3, 1.32, 0.01), (0.02, 1.48, 0.02), (0.0, 1.48, 0.02)):
        rings.append((Z(z) if z > 0.05 else z, 0.0, cy, (hw + 0.02)*sc, (cy - fy + 0.02)*sc, (by - cy + 0.03)*sc, 7, w))
    P.append(LL['loft'](ch, 'Varen.column', rings, mat=M['robe'], bone='root', sub=2, thick=0.004))
    P.append(LL['hood'](ch, 'Varen.hood', M['robe'], off=0.045, deep=0.075, point=0.13, open_w=0.058, open_top=0.008, open_bot=-0.02, inner=M['inner']))
    if False: P.append(G(ch, 'Varen.mantle', 'helper-tights', keep=lambda p: nz - 0.16 < p.z and t(p) < 0.22, off=0.03, thick=0.005, mat=M['robe'], post=SB, sub=2, smooth_iter=3))
    w = LL['bone_world'](ch, 'wrist.L'); l = LL['bone_world'](ch, 'lowerarm02.L')
    d = (w - l).normalized()
    P.append(LL['torus'](ch, 'Varen.wristlight', w - d*0.012, 0.03, 0.0022, rot=d.to_track_quat('Z', 'Y').to_euler(), mat=M['band'], bone='lowerarm02.L'))
    LL['tag'](P)
    for o in bpy.data.objects:
        if o.name.startswith('Varen.eyebrow') and not o.get('ll_part'):
            LL['hair_tint'](o, S('#8f8899'), rough=0.6, lift=1.0, spec=0.2)
    LL['eye_color'](bpy.data.objects['Varen.high-poly'], S('#cdd6ea'), S('#8d97b6'))
    LL['skin_tone'](ch['body'], mix=S('#dcd3ec'), strength=0.22, bright=0.04, contrast=-0.04, rough=0.4)
    return ch, P
LL['build_varen'] = build_varen
print('varen.py loaded')
