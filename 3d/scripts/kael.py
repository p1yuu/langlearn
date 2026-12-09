# Kael — traveler / explorer
import bpy, builtins, math
from mathutils import Vector
LL = builtins.LL; S = LL['srgb']

def build_kael():
    if 'Kael' not in bpy.data.objects:
        LL['make_human']('Kael', {"gender": 1.0, "age": 0.546, "muscle": 0.68, "weight": 0.52, "height": 0.62, "proportions": 0.7},
                         {"caucasian": 0.45, "african": 0.15, "asian": 0.4}, 'Young caucasian male',
                         hair='Short02', brows='Eyebrow001', lashes='Eyelashes01')
        ch = LL['char']('Kael')
        LL['face'](ch, {'*-eye-height2-decr': 0.45, '*-eye-bag-incr': 0.3, 'chin-width-incr': 0.35, 'chin-prominent-incr': 0.25,
                        '*-cheek-bones-incr': 0.4, 'nose-hump-incr': 0.35, 'nose-scale-vert-incr': 0.15,
                        'head-square': 0.35, 'eyebrows-angle-down': 0.3, 'mouth-scale-horiz-incr': 0.1})
    ch = LL['char']('Kael'); rig = ch['rig']
    LL['clear_parts']('Kael'); LL['reset_pose'](rig)
    lm = LL['landmarks'](ch)
    LL['pose_arms'](rig, down=36, elbow=-12, fwd=2)
    LL['rot_bone_world'](rig, 'lowerarm01.R', 'X', -42)
    LL['rot_bone_world'](rig, 'upperarm01.R', 'Y', 6)
    LL['grip'](ch, 'R', 75, 40); LL['grip'](ch, 'L', 18, 10)
    t = LL['arm_axis'](ch); G = LL['garment']; SB = LL['smooth_boundary']; EB = LL['edge_band']
    fab = LL['fabric']
    M = dict(
        sand=fab('Kael_sand', S('#7f6a4d'), rough=0.94, sheen=0.1, bump=0.4, weave=500, var=0.25),
        rust=fab('Kael_rust', S('#7d3520'), rough=0.9, sheen=0.3, bump=0.35, weave=500, var=0.3),
        shirt=fab('Kael_shirt', S('#5a3020'), rough=0.9, sheen=0.25, bump=0.3, weave=900),
        canvas=fab('Kael_canvas', S('#4a3d30'), rough=0.92, sheen=0.2, bump=0.4, weave=700, var=0.2),
        leather=fab('Kael_leather', S('#3d281b'), rough=0.6, sheen=0.1, bump=0.25, weave=250, coat=0.2, var=0.25),
        wrap=fab('Kael_wrap', S('#6e543b'), rough=0.85, sheen=0.2, bump=0.5, weave=300, pattern='bands',
                 pcolor=S('#3a2a1e'), pscale=22, pwidth=0.14, axis='XZ'),
        scarf=fab('Kael_scarf', S('#8a7556'), rough=0.92, sheen=0.15, bump=0.6, weave=380, pattern='bands',
                  pcolor=S('#7a5a3e'), pscale=16, pwidth=0.12, axis='XZ'),
        bronze=LL['metal']('Kael_bronze', S('#7c5a32'), rough=0.5),
        wood=fab('Kael_wood', S('#5b3e28'), rough=0.6, sheen=0.0, bump=0.5, weave=90, pattern='stripes', pcolor=S('#3d2818'), pscale=200, pwidth=0.3, axis='ZX'),
        tip=LL['metal']('LL_darktech', S('#25282e'), rough=0.18),
        hum=LL['emissive']('LL_holo_emit', S('#45d4ff'), 6.0),
        scar=fab('Kael_scar', S('#b98878'), rough=0.5, sheen=0, bump=0),
    )
    P = []
    # shirt + coat
    P.append(G(ch, 'Kael.shirt', 'helper-tights', keep=lambda p: 0.9 < p.z < lm['neck'].z + 0.05 and t(p) < 0.6, off=0.004, thick=0.002, mat=M['shirt'], post=SB))
    V = lambda c: c.y < -0.02 and c.z > 1.16 and abs(c.x - 0.035*(c.z - 1.16)/0.3) < 0.006 + (c.z - 1.16)*0.33
    coat = G(ch, 'Kael.coat', 'helper-tights', keep=lambda p: 0.86 < p.z < lm['neck'].z + 0.06 and t(p) < 0.6,
             off=lambda p: 0.016 + (0.012 if t(p) > 0.5 else 0), thick=0.005, mat=M['sand'], cut=V, post=SB)
    hem = lambda y: 0.80 - 0.40*max(0, min(1, (y + 0.06)/0.13))
    flare = lambda p: max(0, min(1, (1.0 - p.z)/0.6))
    split = lambda c: c.y < -0.03 and c.z < 0.97 and abs(c.x) < 0.02 + (0.97 - c.z)*0.45
    coatsk = G(ch, 'Kael.coatskirt', 'helper-skirt', keep=lambda p: p.z > hem(p.y), off=lambda p: 0.024 + 0.035*flare(p),
               thick=0.005, mat=M['sand'], cut=split, post=SB)
    P += [coat, coatsk]
    P.append(EB(ch, coat, 'Kael.coatedge', width=0.026, region=lambda c: c.y < 0.0 and c.z > 1.1 and c.z < lm['neck'].z, mat=M['rust']))
    P.append(EB(ch, coat, 'Kael.cuffroll', width=0.03, over=0.006, lift=0.004, thick=0.008, region=lambda c: t(c) > 0.5, mat=M['sand']))
    P.append(EB(ch, coatsk, 'Kael.coathem', width=0.022, region=lambda c: c.z < 0.97, mat=M['rust']))
    # trousers, wrapped boots, bracers
    P.append(G(ch, 'Kael.trousers', 'helper-tights', keep=lambda p: 0.25 < p.z < 1.0 and abs(p.x) < 0.3, off=0.006, thick=0.003, mat=M['canvas'], post=SB))
    P.append(G(ch, 'Kael.boots', 'body', keep=lambda p: p.z < 0.37, off=0.011, thick=0.004, mat=M['wrap'], post=SB, smooth_iter=8))
    P.append(G(ch, 'Kael.bracers', 'helper-tights', keep=lambda p: 0.66 < t(p) < 0.97, off=0.012, thick=0.004, mat=M['leather'], post=SB))
    # belts
    P.append(G(ch, 'Kael.belt1', 'helper-tights', keep=lambda p: 0.955 < p.z < 0.995 and abs(p.x) < 0.3, off=0.034, thick=0.006, mat=M['leather'], post=SB))
    zc = lambda x: 0.875 + 0.07*(x/0.2)
    P.append(G(ch, 'Kael.belt2', 'helper-skirt', keep=lambda p: zc(p.x) < p.z < zc(p.x) + 0.04, off=0.045, thick=0.006, mat=M['leather'], post=SB))
    fy = lm['front_y']
    by = fy(0.975) or -0.12
    P.append(LL['box'](ch, 'Kael.buckle', (0.0, by - 0.042, 0.975), (0.05, 0.01, 0.04), mat=M['bronze'], bone='root', bevel=0.004))
    P.append(LL['box'](ch, 'Kael.pouch1', (-0.17, (fy(0.86, -0.15) or -0.08) - 0.04, 0.84), (0.07, 0.04, 0.09), rot=(0, 0, -0.5), mat=M['leather'], bone='root', bevel=0.012))
    P.append(LL['box'](ch, 'Kael.pouch2', (0.19, 0.0, 0.9), (0.04, 0.08, 0.09), mat=M['leather'], bone='root', bevel=0.012))
    # compass of the unknown material on the belt
    cx, cz = 0.12, 0.97
    cy = (fy(cz, cx) or -0.1) - 0.05
    P.append(LL['cyl'](ch, 'Kael.compass', (cx, cy + 0.008, cz), (cx, cy - 0.006, cz), 0.028, mat=M['tip'], bone='root'))
    P.append(LL['torus'](ch, 'Kael.compassring', (cx, cy - 0.007, cz), 0.019, 0.0016, rot=(math.pi/2, 0, 0), mat=M['hum'], bone='root'))
    # cloak over the left shoulder
    cloak_k = lambda p: p.z > 0.9 and ((p.y > -0.0 and p.x > -0.16) or (p.x > 0.06 and t(p) < 0.16 and p.z > 1.25))
    P.append(G(ch, 'Kael.cloak', 'helper-tights', keep=cloak_k, off=lambda p: 0.03 + 0.02*max(0, min(1, (p.y + 0.0)/0.08)), thick=0.007, mat=M['rust'], post=SB, smooth_iter=3))
    P.append(EB(ch, P[-1], 'Kael.cloakedge', width=0.02, mat=M['leather']))
    P.append(G(ch, 'Kael.cloaklow', 'helper-skirt', keep=lambda p: p.y > 0.0 and p.x > -0.1 and p.z > 0.38, off=lambda p: 0.06 + 0.03*flare(p), thick=0.007, mat=M['rust'], post=SB))
    # head-scarf + neck wrap
    hz = lm['eye'].z; hy = lm['face_y']
    face_open = lambda p: abs(p.x) < 0.066 and p.y < hy + 0.04 and p.z < lm['brow_z'] + 0.028
    turban = lambda p: 0.018 + 0.028*max(0, min(1, (p.z - lm['brow_z'])/0.09))**1.2 + 0.01*max(0, min(1, (p.y - hy - 0.05)/0.1))
    P.append(G(ch, 'Kael.headscarf', 'body', keep=lambda p: p.z > lm['mouth_z'] - 0.005 and not face_open(p),
               off=turban, thick=0.004, mat=M['scarf'], post=SB, smooth_iter=12))
    hc = Vector((0.0, (hy + (lm['back_y'](lm['brow_z']) or 0.05))/2 + 0.005, lm['brow_z'] + 0.025))
    for i, (tilt, rz, sc) in enumerate(((0.35, 0.0, 1.0), (-0.25, 0.4, 0.97), (0.55, -0.5, 0.93))):
        P.append(LL['torus'](ch, f'Kael.wrap{i}', hc, 0.112*sc, 0.014, rot=(tilt, 0.0, rz), scale=(0.86, 1.0, 1.0), mat=M['scarf'], bone='head'))
    P.append(G(ch, 'Kael.neckwrap', 'helper-tights', keep=lambda p: lm['neck'].z - 0.03 < p.z and t(p) < 0, off=0.03, thick=0.006, mat=M['scarf'], post=SB))
    P.append(LL['box'](ch, 'Kael.scarftail', (0.03, (lm['back_y'](lm['eye'].z) or 0.08) + 0.03, lm['chin'].z - 0.07), (0.07, 0.01, 0.22), rot=(-0.15, 0, 0.12), mat=M['scarf'], bone='neck01', bevel=0.003))
    # the old sigil (open at one corner) on a cord
    pz = lm['neck'].z - 0.2; py = (fy(pz) or -0.12) - 0.03
    nz = lm['neck'].z
    P.append(LL['tube'](ch, 'Kael.cord', [(-0.06, 0.0, nz + 0.02), (-0.075, -0.07, nz - 0.04), (-0.03, py + 0.01, pz + 0.05), (0.0, py, pz + 0.02),
                                          (0.03, py + 0.01, pz + 0.05), (0.075, -0.07, nz - 0.04), (0.06, 0.0, nz + 0.02)], 0.0016, mat=M['leather'], bone='spine01'))
    P.append(LL['diamond_frame'](ch, 'Kael.sigil', (0.0, py - 0.004, pz - 0.006), 0.04, 0.0025, gap=True, mat=M['bronze'], bone='spine01'))
    # staff in the right hand
    h = LL['hand_point'](ch, 'R')
    top = lm['height'] + 0.28
    P.append(LL['cyl'](ch, 'Kael.staff', (h.x, h.y, 0.0), (h.x, h.y, top), 0.015, mat=M['wood'], seg=16, bone='wrist.R'))
    P.append(LL['cyl'](ch, 'Kael.stafftip', (h.x, h.y, top - 0.005), (h.x, h.y, top + 0.17), 0.016, 0.003, mat=M['tip'], seg=16, bone='wrist.R'))
    P.append(LL['torus'](ch, 'Kael.staffhum', (h.x, h.y, top + 0.01), 0.019, 0.0018, mat=M['hum'], bone='wrist.R'))
    for dz in (0.09, -0.11):
        P.append(LL['cyl'](ch, 'Kael.staffwrap', (h.x, h.y, h.z + dz - 0.025), (h.x, h.y, h.z + dz + 0.025), 0.0175, mat=M['leather'], seg=16, bone='wrist.R'))
    # pack: bedroll across the upper back + bag
    bz = lm['neck'].z - 0.12; byk = (lm['back_y'](bz) or 0.08)
    P.append(LL['cyl'](ch, 'Kael.bedroll', (-0.2, byk + 0.07, bz + 0.03), (0.2, byk + 0.07, bz - 0.01), 0.055, mat=M['sand'], seg=20, bone='spine01'))
    P.append(LL['box'](ch, 'Kael.pack', (0.0, byk + 0.07, bz - 0.2), (0.26, 0.11, 0.3), mat=M['canvas'], bone='spine02', bevel=0.03))
    for sx in (-1, 1):
        P.append(LL['tube'](ch, 'Kael.packstrap', [(sx*0.08, byk + 0.02, bz + 0.05), (sx*0.11, 0.0, nz - 0.06), (sx*0.12, (fy(nz - 0.15, sx*0.1) or -0.1) - 0.03, nz - 0.18),
                                                   (sx*0.13, (fy(nz - 0.3, sx*0.12) or -0.1) - 0.03, nz - 0.35)], 0.005, mat=M['leather'], bone='spine02'))
    # scar through the left eyebrow + stubble
    e = lm['eye']
    P.append(LL['box'](ch, 'Kael.scar', (e.x + 0.004, hy - 0.006, lm['brow_z'] - 0.004), (0.0035, 0.002, 0.028), rot=(0, 0.35, 0), mat=M['scar'], bone='head'))
    stub = LL['stubble_mat']('Kael_stubble', S('#241a13'), scale=3000, density=0.5, strength=0.55)
    lips = lambda p: abs(p.x) < 0.028 and abs(p.z - lm['mouth_z']) < 0.014 and p.y < hy - 0.0
    jaw = lambda p: (lm['chin'].z - 0.04 < p.z < lm['mouth_z'] + 0.022 and p.y < hy + 0.05 and abs(p.x) < 0.07) and not lips(p)
    P.append(LL['decal'](ch, 'Kael.stubble', keep=jaw, mat=stub, off=0.0008))
    LL['tag'](P)
    for o in bpy.data.objects:
        if o.name.startswith('Kael.') and o.name.split('.')[-1].startswith(('short', 'eyebrow')) and not o.get('ll_part'):
            LL['hair_tint'](o, S('#2b1e15'), rough=0.6, lift=0.9, spec=0.25, tint_spec=True)
    LL['eye_color'](bpy.data.objects['Kael.high-poly'], S('#5b4128'), S('#2a1a0e'))
    LL['skin_tone'](ch['body'], mix=S('#a8683e'), strength=0.3, contrast=0.08, rough=0.5)
    return ch, P
LL['build_kael'] = build_kael
print('kael.py loaded')
