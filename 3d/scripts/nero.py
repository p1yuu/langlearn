# Nero — young explorer (about 13)
import bpy, builtins, math
from mathutils import Vector
LL = builtins.LL; S = LL['srgb']

def build_nero():
    if 'Nero' not in bpy.data.objects:
        LL['make_human']('Nero', {"gender": 1.0, "age": 0.232, "muscle": 0.45, "weight": 0.42, "height": 0.55, "proportions": 0.5},
                         {"caucasian": 0.5, "african": 0.2, "asian": 0.3}, 'Young caucasian male',
                         hair='Short02', brows='Eyebrow005', lashes='Eyelashes02')
        ch = LL['char']('Nero')
        LL['face'](ch, {'*-eye-scale-incr': 0.3, 'mouth-angles-up': 0.45, 'nose-point-up': 0.3, 'head-round': 0.25,
                        '*-cheek-volume-incr': 0.2, 'eyebrows-angle-up': 0.3})
    ch = LL['char']('Nero'); rig = ch['rig']
    LL['clear_parts']('Nero'); LL['reset_pose'](rig)
    lm = LL['landmarks'](ch)
    LL['pose_arms'](rig, down=36, elbow=-10, fwd=2)
    # left hand lifts the star-finder in front of the chest; right arm points ahead
    LL['rot_bone_world'](rig, 'upperarm01.L', 'X', -18)
    LL['rot_bone_world'](rig, 'lowerarm01.L', 'X', -88)
    LL['rot_bone_world'](rig, 'lowerarm01.L', 'Z', -25)
    LL['rot_bone_world'](rig, 'upperarm01.R', 'X', -55)
    LL['rot_bone_world'](rig, 'upperarm01.R', 'Z', 12)
    LL['grip'](ch, 'L', 55, 35)
    for f in (3, 4, 5):
        for s_ in (1, 2, 3):
            pb = rig.pose.bones[f'finger{f}-{s_}.R']; pb.rotation_mode = 'XYZ'; pb.rotation_euler.x = math.radians(85)
    pb = rig.pose.bones['finger1-2.R']; pb.rotation_mode = 'XYZ'; pb.rotation_euler.x = math.radians(40)
    bpy.context.view_layer.update()
    t = LL['arm_axis'](ch); G = LL['garment']; SB = LL['smooth_boundary']; EB = LL['edge_band']; fab = LL['fabric']
    M = dict(
        shirt=fab('Nero_shirt', S('#bfa27a'), rough=0.9, sheen=0.25, bump=0.3, weave=900, var=0.2),
        coat=fab('Nero_coat', S('#6b4a2e'), rough=0.92, sheen=0.2, bump=0.45, weave=500, var=0.3),
        patch1=fab('Nero_patch1', S('#8a6a44'), rough=0.9, sheen=0.2, bump=0.5, weave=700, pattern='checker', pcolor=S('#7a5a38'), pscale=90),
        patch2=fab('Nero_patch2', S('#4f5a3a'), rough=0.9, sheen=0.2, bump=0.5, weave=700),
        trousers=fab('Nero_trousers', S('#5a5236'), rough=0.9, sheen=0.2, bump=0.35, weave=700, var=0.2),
        scarf=fab('Nero_scarf', S('#5f8a62'), rough=0.9, sheen=0.35, bump=0.4, weave=600, var=0.3, pattern='stripes', pcolor=S('#7aa57a'), pscale=30, pwidth=0.1),
        band=fab('Nero_band', S('#9a5a3a'), rough=0.9, sheen=0.3, bump=0.4, weave=700, var=0.25),
        leather=fab('Nero_leather', S('#4a3020'), rough=0.6, sheen=0.1, bump=0.3, weave=300, coat=0.1, var=0.25),
        string=fab('Nero_string', S('#c9b48a'), rough=0.9, sheen=0.2, bump=0.6, weave=2000),
        brass=LL['metal']('LL_brass', S('#b08a45'), rough=0.35),
        shard=LL['emissive']('Nero_shard', S('#7ff3ff'), 4.0),
        paper=fab('Nero_paper', S('#d9cdb0'), rough=0.9, sheen=0, bump=0.2, weave=200),
        chalk=fab('Nero_chalk', S('#eeeae0'), rough=1.0, sheen=0, bump=0.3, weave=200),
        freck=LL['spots_mat']('Nero_freckles', S('#7a4528'), scale=260, size=0.13, strength=0.5),
    )
    P = []; nz = lm['neck'].z
    P.append(G(ch, 'Nero.shirt', 'helper-tights', keep=lambda p: 0.82 < p.z < nz + 0.04 and t(p) < 0.62, off=0.004, thick=0.002, mat=M['shirt'], post=SB))
    open_ = lambda c: c.y < -0.02 and abs(c.x) < 0.025 + max(0, c.z - 1.0)*0.12
    coat = G(ch, 'Nero.coat', 'helper-tights', keep=lambda p: 0.78 < p.z < nz + 0.05 and t(p) < 0.6, off=lambda p: 0.024 + (0.012 if t(p) > 0.35 else 0),
             thick=0.006, mat=M['coat'], cut=open_, post=SB)
    flare = lambda p: max(0, min(1, (0.95 - p.z)/0.4))
    coatsk = G(ch, 'Nero.coatskirt', 'helper-skirt', keep=lambda p: p.z > 0.5, off=lambda p: 0.03 + 0.03*flare(p), thick=0.006, mat=M['coat'],
               cut=lambda c: c.y < -0.03 and abs(c.x) < 0.03 + (0.95 - c.z)*0.25, post=SB)
    P += [coat, coatsk]
    P.append(EB(ch, coat, 'Nero.cuffroll', width=0.04, over=0.006, lift=0.005, thick=0.008, region=lambda c: t(c) > 0.4, mat=M['coat']))
    P.append(EB(ch, coat, 'Nero.collar', width=0.04, lift=0.004, thick=0.006, region=lambda c: c.z > nz - 0.04, mat=M['coat']))
    # patches
    P.append(G(ch, 'Nero.patchelbow', 'helper-tights', keep=lambda p: 0.38 < t(p) < 0.52 and p.y > -0.01, off=0.036 + 0.012, thick=0.003, mat=M['patch1'], post=SB))
    P.append(G(ch, 'Nero.patchhip', 'helper-skirt', keep=lambda p: 0.62 < p.z < 0.74 and p.x < -0.06 and p.y < -0.0, off=lambda p: 0.033 + 0.03*flare(p), thick=0.003, mat=M['patch2'], post=SB))
    P.append(G(ch, 'Nero.trousers', 'helper-tights', keep=lambda p: 0.32 < p.z < 0.95 and abs(p.x) < 0.3, off=0.006, thick=0.003, mat=M['trousers'], post=SB))
    P.append(EB(ch, P[-1], 'Nero.trouserroll', width=0.03, lift=0.004, thick=0.008, region=lambda c: c.z < 0.4, mat=M['trousers']))
    P.append(G(ch, 'Nero.soles', 'body', keep=lambda p: p.z < 0.035, off=0.004, thick=0.006, mat=M['leather'], post=SB, smooth_iter=4))
    ank = [LL['rest'](ch, 'foot.L'), LL['rest'](ch, 'foot.R')]
    for i, a in enumerate(ank):
        P.append(LL['torus'](ch, f'Nero.anklestrap{i}', (a.x, a.y + 0.01, a.z + 0.025), 0.045, 0.004, scale=(0.9, 1.05, 1), mat=M['leather'], bone='foot.' + 'LR'[i]))
        P.append(LL['tube'](ch, f'Nero.footstrap{i}', [(a.x - 0.035, a.y - 0.02, 0.015), (a.x, a.y - 0.065, 0.05), (a.x + 0.035, a.y - 0.02, 0.015)], 0.004, mat=M['leather'], bone='foot.' + 'LR'[i]))
    # scarf + tail
    P.append(G(ch, 'Nero.scarf', 'helper-tights', keep=lambda p: nz - 0.05 < p.z and t(p) < 0, off=0.032, thick=0.008, mat=M['scarf'], post=SB, smooth_iter=2))
    fy = lm['front_y']
    P.append(LL['box'](ch, 'Nero.scarftail', (0.05, (fy(nz - 0.12, 0.05) or -0.12) - 0.05, nz - 0.16), (0.06, 0.012, 0.22), rot=(0.2, 0.0, -0.15), mat=M['scarf'], bone='spine01', bevel=0.004))
    # cloth headband over the curls
    hy = lm['face_y']; by = lm['back_y'](lm['brow_z'] + 0.02) or 0.06
    hc = Vector((0, (hy + by)/2 + 0.008, lm['brow_z'] + 0.03))
    P.append(LL['torus'](ch, 'Nero.headband', hc, 1.0, 0.013, rot=(0.25, 0, 0), scale=(0.1, (by - hy)/2 + 0.034, 1.0), mat=M['band'], bone='head'))
    P.append(LL['box'](ch, 'Nero.bandknot', (0.05, by + 0.03, hc.z - 0.02), (0.03, 0.01, 0.07), rot=(-0.3, 0.3, 0.4), mat=M['band'], bone='head', bevel=0.003))
    # satchel (strap over right shoulder to left hip) with notebook and chalk
    P.append(LL['tube'](ch, 'Nero.strap', [(-0.1, -0.02, nz - 0.03), (-0.06, (fy(nz - 0.2, -0.05) or -0.12) - 0.045, nz - 0.22),
                                            (0.1, (fy(0.95, 0.1) or -0.14) - 0.05, 0.95), (0.21, -0.02, 0.82)], 0.006, mat=M['leather'], bone='spine02'))
    P.append(LL['box'](ch, 'Nero.satchel', (0.24, -0.01, 0.76), (0.06, 0.18, 0.15), rot=(0, 0, -0.1), mat=M['leather'], bone='root', bevel=0.02))
    P.append(LL['box'](ch, 'Nero.notebook', (0.24, -0.04, 0.85), (0.03, 0.1, 0.13), rot=(0, 0.15, -0.1), mat=M['paper'], bone='root', bevel=0.003))
    P.append(LL['cyl'](ch, 'Nero.chalk', (0.245, 0.05, 0.83), (0.25, 0.06, 0.88), 0.006, mat=M['chalk'], bone='root'))
    # star-finder held in the left hand
    h = LL['hand_point'](ch, 'L') + Vector((0.0, -0.03, 0.03))
    P.append(LL['torus'](ch, 'Nero.sf_ring1', h, 0.045, 0.003, rot=(math.pi/2, 0, 0.3), mat=M['brass'], bone='wrist.L'))
    P.append(LL['torus'](ch, 'Nero.sf_ring2', h, 0.04, 0.0025, rot=(math.pi/2, 0, 1.8), mat=M['brass'], bone='wrist.L'))
    P.append(LL['torus'](ch, 'Nero.sf_ring3', h, 0.033, 0.002, rot=(0.2, 0.0, 0.0), mat=M['brass'], bone='wrist.L'))
    P.append(LL['sphere'](ch, 'Nero.sf_core', h, 0.009, mat=M['brass'], bone='wrist.L'))
    P.append(LL['sphere'](ch, 'Nero.sf_shard', h + Vector((0.02, -0.01, 0.025)), 1.0, scale=(0.006, 0.004, 0.014), rot=(0.4, 0.3, 0.2), mat=M['shard'], bone='wrist.L'))
    for k in range(3):
        P.append(LL['torus'](ch, f'Nero.sf_string{k}', h + Vector((0.043*math.cos(0.3), 0, 0.0)) + Vector((0, 0, -0.006 + 0.006*k)), 0.006, 0.0015, rot=(0, math.pi/2, 0), mat=M['string'], bone='wrist.L'))
    hairobj = [o for o in bpy.data.objects if o.name.startswith('Nero.') and o.name.split('.')[-1].startswith(('short', 'afro')) and not o.get('ll_part')]
    if hairobj:
        P.append(LL['curls'](ch, hairobj[0], 'Nero.curls', fab('Nero_curls', S('#8a6440'), rough=0.65, sheen=0.05, bump=0.6, weave=900, var=0.45, spec=0.3),
                             n=420, R=(0.0045, 0.0075), r=0.0042, lift=0.0, zmin=lm['brow_z'] - 0.02 + ch['rig'].location.z))
    # freckles
    P.append(LL['decal'](ch, 'Nero.freckles', keep=lambda p: lm['nose_z'] - 0.02 < p.z < lm['eye'].z - 0.008 and abs(p.x) < 0.062 and p.y < hy + 0.025, mat=M['freck'], off=0.0005))
    LL['tag'](P)
    for o in bpy.data.objects:
        if o.name.startswith('Nero.') and not o.get('ll_part') and o.name.split('.')[-1].startswith(('afro', 'short', 'eyebrow')):
            LL['hair_tint'](o, S('#b8925f') if ('afro' in o.name or 'short' in o.name) else S('#8a6a48'), rough=0.6, lift=1.15, spec=0.25, tint_spec=True)
    LL['eye_color'](bpy.data.objects['Nero.high-poly'], S('#6a5a2e'), S('#3a2a10'))
    LL['skin_tone'](ch['body'], mix=S('#b07a4a'), strength=0.14, contrast=0.04, rough=0.48)
    return ch, P
LL['build_nero'] = build_nero
print('nero.py loaded')
