# Sera — royal guard
import bpy, builtins, math
from mathutils import Vector
LL = builtins.LL; S = LL['srgb']

def build_sera():
    if 'Sera' not in bpy.data.objects:
        LL['make_human']('Sera', {"gender": 0.0, "age": 0.55, "muscle": 0.72, "weight": 0.45, "height": 0.56, "proportions": 0.8,
                                   "cupsize": 0.4, "firmness": 0.6},
                         {"african": 0.6, "caucasian": 0.2, "asian": 0.2}, 'Young african female',
                         hair='Ponytail01', brows='Eyebrow002', lashes='Eyelashes02')
        ch = LL['char']('Sera')
        LL['face'](ch, {'chin-width-incr': 0.35, 'chin-prominent-incr': 0.2, 'eyebrows-angle-down': 0.25, '*-cheek-bones-incr': 0.45,
                        'head-square': 0.2, '*-eye-height2-decr': 0.2, 'mouth-angles-down': 0.15, 'neck-scale-vert-incr': 0.2})
    ch = LL['char']('Sera'); rig = ch['rig']
    LL['clear_parts']('Sera'); LL['reset_pose'](rig)
    lm = LL['landmarks'](ch)
    LL['pose_arms'](rig, down=36, elbow=-10, fwd=2)
    LL['rot_bone_world'](rig, 'upperarm01.R', 'Y', 4)
    LL['rot_bone_world'](rig, 'lowerarm01.R', 'X', -48)
    LL['grip'](ch, 'R', 78, 40); LL['grip'](ch, 'L', 22, 10)
    t = LL['arm_axis'](ch); G = LL['garment']; SB = LL['smooth_boundary']; EB = LL['edge_band']; fab = LL['fabric']
    Z, k = LL['zscale'](ch)
    sh = ch['rig'].data.bones['upperarm01.L'].head_local.copy(); wr = ch['rig'].data.bones['wrist.L'].head_local.copy(); d = wr - sh
    def perp(p):
        q = Vector((abs(p.x), p.y, p.z)) - sh; tt = q.dot(d)/d.length_squared; return q - d*tt
    M = dict(
        under=fab('Sera_under', S('#1b2235'), rough=0.75, sheen=0.1, bump=0.2, weave=1200),
        bone=fab('Sera_bone', S('#d3c9b5'), rough=0.85, sheen=0.3, bump=0.25, weave=900, var=0.12),
        steel=fab('Sera_lacquer', S('#2c4a76'), rough=0.55, sheen=0.0, bump=0.04, weave=200, metallic=0.0, coat=0.12, var=0.12, spec=0.12),
        gold=LL['metal']('LL_palacegold', S('#e0b04a'), rough=0.22),
        leather=fab('Sera_leather', S('#2a1f1a'), rough=0.5, sheen=0.1, bump=0.2, weave=300, coat=0.3),
        shaft=LL['metal']('LL_darksteel', S('#2c3038'), rough=0.3),
        blade=LL['emissive']('LL_lightblade', S('#7fefff'), 14.0),
        bladecore=LL['emissive']('LL_lightcore', S('#e8fdff'), 30.0),
        paint=fab('Sera_paint', S('#efe6d2'), rough=0.6, sheen=0, bump=0),
        braid=fab('Sera_braid', S('#0d0a09'), rough=0.5, sheen=0.0, bump=0.9, weave=160, var=0.3),
        bootl=fab('Sera_boot', S('#232c3a'), rough=0.45, sheen=0.15, bump=0.15, weave=300, coat=0.4),
    )
    P = []
    nz = lm['neck'].z
    P.append(G(ch, 'Sera.under', 'helper-tights', keep=lambda p: p.z < nz + 0.04 and t(p) < 0.99 and p.z > Z(0.3), off=0.002, thick=0.002, mat=M['under'], post=SB))
    # cuirass
    cu = G(ch, 'Sera.cuirass', 'helper-tights', keep=lambda p: Z(0.95) < p.z < nz - 0.07 and t(p) < 0.05, off=0.022, thick=0.008, mat=M['steel'], post=SB, smooth_iter=2)
    P += [cu, EB(ch, cu, 'Sera.goldline', width=0.008, over=0.002, region=lambda c: c.z > nz - 0.2, mat=M['gold'])]
    P.append(EB(ch, cu, 'Sera.cuirasshem', width=0.014, region=lambda c: c.z < Z(1.02), mat=M['leather']))
    # collar gorget
    P.append(G(ch, 'Sera.gorget', 'helper-tights', keep=lambda p: nz - 0.075 < p.z < nz + 0.0 and t(p) < 0.0, off=0.008, thick=0.004, mat=M['steel'], post=SB))
    # segmented pauldron, right shoulder only
    for i, (a, b, o) in enumerate(((-0.12, 0.12, 0.046), (0.10, 0.23, 0.04), (0.21, 0.34, 0.034))):
        P.append(G(ch, f'Sera.pauldron{i}', 'helper-tights', keep=lambda p, a=a, b=b: p.x < -0.05 and a < t(p) < b and perp(p).z > -0.03,
                   off=o, thick=0.006, mat=M['steel'], post=SB, smooth_iter=1))
        P.append(EB(ch, P[-1], f'Sera.pauldronedge{i}', width=0.006, over=0.002, region=lambda c, b=b: t(c) > b - 0.04, mat=M['gold'] if i == 0 else M['leather']))
    # gauntlets + gloves
    P.append(G(ch, 'Sera.gauntlets', 'helper-tights', keep=lambda p: 0.62 < t(p) < 0.995, off=lambda p: 0.01 + 0.006*(t(p) - 0.62)/0.38, thick=0.005, mat=M['steel'], post=SB))
    P.append(G(ch, 'Sera.gloves', 'body', keep=lambda p: t(p) > 0.97, off=0.0025, thick=0.0015, mat=M['leather'], post=SB))
    # long split tabard front + back, bone white with a gold line
    flare = lambda p: max(0, min(1, (Z(1.0) - p.z)/Z(0.85)))
    for nm, side in (('front', -1), ('back', 1)):
        tb = LL['panel'](ch, f'Sera.tabard{nm}', Z(0.97), Z(0.3), 0.21, 0.25, side=side, margin=0.04, curve=0.025, mat=M['bone'])
        P += [tb, LL['edge_band'](ch, tb, f'Sera.tabardline{nm}', width=0.012, region=lambda c: c.z < Z(0.95), mat=M['gold'])]
    P.append(G(ch, 'Sera.belt', 'helper-tights', keep=lambda p: Z(0.93) < p.z < Z(0.98) and abs(p.x) < 0.3, off=0.034, thick=0.006, mat=M['leather'], post=SB))
    P.append(G(ch, 'Sera.boots', 'body', keep=lambda p: p.z < Z(0.43), off=lambda p: 0.007 + (0.008 if p.z < 0.02 else 0), thick=0.004, mat=M['bootl'], post=SB, smooth_iter=14))
    P.append(G(ch, 'Sera.greaves', 'body', keep=lambda p: Z(0.12) < p.z < Z(0.42) and p.y < -0.0, off=0.016, thick=0.005, mat=M['steel'], post=SB, smooth_iter=8))
    # royal crest on the chest
    fy = lm['front_y']; cz = nz - 0.17; cyy = (fy(cz, 0.0) or -0.14) - 0.03
    P.append(LL['cyl'](ch, 'Sera.crest', (0, cyy + 0.004, cz), (0, cyy - 0.004, cz), 0.022, mat=M['gold'], bone='spine01'))
    P.append(LL['torus'](ch, 'Sera.crestring', (0, cyy - 0.004, cz), 0.03, 0.0025, rot=(math.pi/2, 0, 0), mat=M['gold'], bone='spine01'))
    # spear with a blade of light
    h = LL['hand_point'](ch, 'R'); top = lm['height'] + 0.35
    P.append(LL['cyl'](ch, 'Sera.spear', (h.x, h.y, 0.0), (h.x, h.y, top), 0.0125, mat=M['shaft'], seg=16, bone='wrist.R'))
    for z in (h.z + 0.1, h.z - 0.12, top - 0.02):
        P.append(LL['cyl'](ch, 'Sera.spearband', (h.x, h.y, z - 0.012), (h.x, h.y, z + 0.012), 0.0145, mat=M['gold'], seg=16, bone='wrist.R'))
    P.append(LL['cyl'](ch, 'Sera.spearsocket', (h.x, h.y, top), (h.x, h.y, top + 0.05), 0.014, 0.008, mat=M['gold'], seg=16, bone='wrist.R'))
    P.append(LL['sphere'](ch, 'Sera.blade', (h.x, h.y, top + 0.2), 1.0, scale=(0.028, 0.006, 0.16), mat=M['blade'], seg=8, bone='wrist.R'))
    P.append(LL['sphere'](ch, 'Sera.bladecore', (h.x, h.y, top + 0.2), 1.0, scale=(0.006, 0.003, 0.15), mat=M['bladecore'], seg=8, bone='wrist.R'))
    # map case on the back
    bz = nz - 0.25; byk = lm['back_y'](bz) or 0.08
    P.append(LL['cyl'](ch, 'Sera.mapcase', (-0.16, byk + 0.05, bz - 0.2), (0.14, byk + 0.05, bz + 0.2), 0.035, mat=M['leather'], seg=20, bone='spine02'))
    for e in ((-0.16, bz - 0.2), (0.14, bz + 0.2)):
        P.append(LL['cyl'](ch, 'Sera.mapcap', (e[0] - 0.012*(1 if e[0] < 0 else -1), byk + 0.05, e[1] - 0.016*(1 if e[0] < 0 else -1)), (e[0], byk + 0.05, e[1]), 0.037, mat=M['gold'], seg=20, bone='spine02'))
    # high braid
    tz = lm['top'].z; by = lm['back_y'](tz - 0.05) or 0.05
    pts = [(0, by - 0.01, tz - 0.0), (0, by + 0.05, tz + 0.03), (0, by + 0.1, tz - 0.05), (0, by + 0.115, tz - 0.2), (0, by + 0.1, tz - 0.36), (0, by + 0.08, tz - 0.5)]
    P += LL['braid_chain'](ch, 'Sera.braid', pts, 0.02, 0.011, M['braid'], bone='head')
    P.append(LL['torus'](ch, 'Sera.braidring', (0, by + 0.045, tz + 0.025), 0.019, 0.004, rot=(1.1, 0, 0), mat=M['gold'], bone='head'))
    # ritual line under each eye
    for e, sgn in ((lm['eye'], 1), (lm['eyer'], -1)):
        y0 = lm['face_y'] + 0.006; z0 = e.z - 0.019
        P.append(LL['tube'](ch, 'Sera.paint', [(e.x - sgn*0.012, y0 + 0.002, z0 + 0.002), (e.x, y0 - 0.001, z0 - 0.002), (e.x + sgn*0.016, y0 + 0.007, z0 + 0.001)],
                            0.0011, mat=M['paint'], bone='head'))
    LL['tag'](P)
    for o in bpy.data.objects:
        if o.name.startswith('Sera.') and not o.get('ll_part') and o.name.split('.')[-1].startswith(('ponytail', 'eyebrow')):
            LL['hair_tint'](o, S('#151110'), rough=0.6, lift=0.9, spec=0.25, tint_spec=True)
    LL['eye_color'](bpy.data.objects['Sera.high-poly'], S('#3b2414'), S('#180d06'))
    LL['skin_tone'](ch['body'], mix=S('#7a4a32'), strength=0.05, contrast=0.04, rough=0.45)
    return ch, P
LL['build_sera'] = build_sera
print('sera.py loaded')
