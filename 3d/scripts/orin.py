# Orin — merchant
import bpy, builtins, math
from mathutils import Vector, Euler
LL = builtins.LL; S = LL['srgb']

def ring_on(ch, bone, name, mat, R=0.0098, r=0.0022, at=0.45):
    rig = ch['rig']; pb = rig.pose.bones[bone]
    a = rig.matrix_world @ pb.head; b = rig.matrix_world @ pb.tail
    p = a.lerp(b, at); d = (b - a).normalized()
    ob = LL['torus'](ch, name, p, R, r, rot=d.to_track_quat('Z', 'Y').to_euler(), mat=mat, seg=24, mseg=8)
    return LL['attach'](ch, ob, bone)

def build_orin():
    if 'Orin' not in bpy.data.objects:
        LL['make_human']('Orin', {"gender": 1.0, "age": 0.73, "muscle": 0.4, "weight": 0.82, "height": 0.36, "proportions": 0.45},
                         {"caucasian": 0.6, "african": 0.15, "asian": 0.25}, 'Middleage caucasian male',
                         hair='Short04', brows='Eyebrow010', lashes='Eyelashes01')
        ch = LL['char']('Orin')
        LL['face'](ch, {'head-round': 0.5, 'head-fat-incr': 0.35, '*-cheek-volume-incr': 0.55, 'mouth-angles-up': 0.45,
                        'nose-scale-horiz-incr': 0.25, 'nose-point-width-incr': 0.35, 'eyebrows-angle-up': 0.25,
                        '*-eye-scale-incr': 0.1, 'chin-width-incr': 0.2})
    ch = LL['char']('Orin'); rig = ch['rig']
    LL['clear_parts']('Orin'); LL['reset_pose'](rig)
    lm = LL['landmarks'](ch)
    LL['pose_arms'](rig, down=30, elbow=-12, fwd=4)
    LL['rot_bone_world'](rig, 'lowerarm01.R', 'X', -55)   # right hand forward, open, gesturing
    LL['rot_bone_world'](rig, 'lowerarm01.L', 'X', -38)
    LL['rot_bone_world'](rig, 'upperarm01.R', 'Y', -8)
    LL['grip'](ch, 'L', 80, 40); LL['grip'](ch, 'R', 12, 5)
    t = LL['arm_axis'](ch); G = LL['garment']; SB = LL['smooth_boundary']; EB = LL['edge_band']; fab = LL['fabric']
    M = dict(
        saffron=fab('Orin_saffron', S('#d98a0b'), rough=0.4, sheen=0.5, bump=0.12, weave=900, var=0.15, coat=0.15, pattern='stripes',
                     pcolor=S('#7a1d2c'), pscale=70, pwidth=0.12, axis='ZX'),
        garnet=fab('Orin_garnet', S('#6e1a2a'), rough=0.6, sheen=0.4, bump=0.25, weave=900, pattern='lattice',
                   pcolor=S('#c99a3a'), pscale=55, pwidth=0.06),
        gold_trim=fab('Orin_trim', S('#c99a3a'), rough=0.35, sheen=0.2, bump=0.3, weave=1600, metallic=0.6),
        teal=fab('Orin_teal', S('#1d5f5c'), rough=0.6, sheen=0.4, bump=0.2, weave=900, pattern='stripes',
                 pcolor=S('#d0a24a'), pscale=40, pwidth=0.08, axis='XZ'),
        trousers=fab('Orin_trousers', S('#3e1820'), rough=0.7, sheen=0.4, bump=0.15, weave=900),
        cap=fab('Orin_cap', S('#7a1d2c'), rough=0.6, sheen=0.4, bump=0.25, weave=1000, pattern='bands',
                pcolor=S('#d69a2d'), pscale=18, pwidth=0.18, axis='XZ'),
        captop=fab('Orin_captop', S('#1d5f5c'), rough=0.6, sheen=0.3, bump=0.2, weave=900, pattern='lattice',
                   pcolor=S('#d69a2d'), pscale=70, pwidth=0.1, axis='XY'),
        leather=fab('Orin_leather', S('#5a3a22'), rough=0.55, sheen=0.1, bump=0.25, weave=300, coat=0.2),
        beard=fab('Orin_beard', S('#2e2520'), rough=0.85, sheen=0.0, bump=0.45, weave=3200, var=0.55, spec=0.12),
        gold=LL['metal']('LL_gold', S('#d9a640'), rough=0.25),
        brass=LL['metal']('LL_brass', S('#b08a45'), rough=0.35),
        iron=LL['metal']('LL_iron', S('#5a5652'), rough=0.45),
        light=LL['emissive']('LL_aurum_light', S('#ffe7a6'), 5.0),
        hum=LL['emissive']('LL_holo_emit', S('#45d4ff'), 6.0),
        lens=LL['glass']('LL_lens', glyph=S('#45d4ff')),
        glassbead=LL['glass']('Orin_bead', tint=S('#7fd0c8'), rough=0.1),
    )
    P = []
    P.append(G(ch, 'Orin.shirt', 'helper-tights', keep=lambda p: 0.85 < p.z < lm['neck'].z + 0.045 and t(p) < 0.97,
               off=lambda p: 0.008 + (0.03*((t(p) - 0.45)/0.5) if t(p) > 0.45 else 0), thick=0.002, mat=M['saffron'], post=SB))
    P.append(EB(ch, P[-1], 'Orin.shirtcuff', width=0.025, region=lambda c: t(c) > 0.8, mat=M['gold_trim']))
    vest_cut = lambda c: c.y < -0.02 and abs(c.x) < 0.02 + max(0, (c.z - 1.12))*0.42
    vest = G(ch, 'Orin.waistcoat', 'helper-tights', keep=lambda p: 0.84 < p.z < lm['neck'].z + 0.02 and t(p) < 0.12,
             off=0.02, thick=0.005, mat=M['garnet'], cut=vest_cut, post=SB)
    P += [vest, EB(ch, vest, 'Orin.vesttrim', width=0.018, mat=M['gold_trim'])]
    P.append(G(ch, 'Orin.sash', 'helper-tights', keep=lambda p: 0.86 < p.z < 1.0 and abs(p.x) < 0.35, off=0.042, thick=0.006, mat=M['teal'], post=SB))
    flare = lambda p: max(0, min(1, (0.6 - p.z)/0.5))
    P.append(G(ch, 'Orin.trousers', 'helper-tights', keep=lambda p: 0.06 < p.z < 0.96 and abs(p.x) < 0.35, off=lambda p: 0.012 + 0.03*flare(p), thick=0.003, mat=M['trousers'], post=SB))
    P.append(EB(ch, P[-1], 'Orin.anklecuff', width=0.03, region=lambda c: c.z < 0.2, mat=M['saffron']))
    P.append(G(ch, 'Orin.shoes', 'body', keep=lambda p: p.z < 0.08, off=0.005, thick=0.003, mat=M['leather'], post=SB, smooth_iter=6))
    # pouches round the sash + keys
    fy = lm['front_y']
    for i, (x, z, sz) in enumerate(((-0.17, 0.9, (0.07, 0.05, 0.09)), (0.21, 0.92, (0.05, 0.08, 0.1)), (-0.07, 0.87, (0.06, 0.045, 0.07)), (0.0, 0.93, (0.05, 0.05, 0.06)))):
        y = (fy(z, x) or -0.15) - 0.05 if abs(x) < 0.19 else 0.0
        if i == 3: y = (lm['back_y'](z) or 0.1) + 0.05
        P.append(LL['box'](ch, f'Orin.pouch{i}', (x, y, z - 0.03), sz, rot=(0, 0, -x*2), mat=M['leather'], bone='root', bevel=0.016))
    kx, kz = 0.13, 0.86; ky = (fy(kz, kx) or -0.15) - 0.055
    P.append(LL['torus'](ch, 'Orin.keyring', (kx, ky, kz), 0.022, 0.0025, rot=(math.pi/2, 0, 0), mat=M['iron'], bone='root'))
    for i in range(7):
        a = -0.9 + i*0.3
        top = Vector((kx + 0.02*math.sin(a), ky - 0.002*i, kz - 0.02))
        bot = top + Vector((0.07*math.sin(a), -0.004, -0.075*math.cos(a)))
        mat = M['brass'] if i % 2 else M['iron']
        P.append(LL['cyl'](ch, f'Orin.key{i}', top, bot, 0.0028, mat=mat, seg=8, bone='root'))
        tb = bot + (bot - top).normalized()*0.006
        if i == 3:
            P.append(LL['diamond_frame'](ch, 'Orin.diamondkey', tb + Vector((0, 0, -0.012)), 0.026, 0.0022, mat=M['gold'], bone='root'))
        else:
            P.append(LL['box'](ch, f'Orin.keybit{i}', tb, (0.012, 0.003, 0.008), rot=(0, a, 0), mat=mat, bone='root'))
    # rings on most fingers (one is a tiny mechanism)
    for sd in ('L', 'R'):
        for f in (2, 3, 5):
            ring_on(ch, f'finger{f}-1.{sd}', f'Orin.ring{f}{sd}', M['gold'])
    m = ring_on(ch, 'finger4-1.R', 'Orin.mechring', M['brass'], R=0.0105, r=0.003)
    P.append(m); P.append(ring_on(ch, 'finger4-1.R', 'Orin.mechglow', M['hum'], R=0.0125, r=0.0009, at=0.5))
    P += [o for o in bpy.data.objects if o.name.startswith('Orin.ring')]
    # loupe on a cord
    nz = lm['neck'].z; lz = nz - 0.17; ly = (fy(lz, -0.05) or -0.14) - 0.04
    P.append(LL['tube'](ch, 'Orin.loupecord', [(0.06, 0.0, nz + 0.02), (0.075, -0.07, nz - 0.04), (0.02, ly + 0.01, lz + 0.05), (-0.05, ly, lz + 0.008)], 0.0014, mat=M['leather'], bone='spine01'))
    P.append(LL['cyl'](ch, 'Orin.loupe', (-0.05, ly + 0.006, lz), (-0.05, ly - 0.014, lz), 0.013, 0.016, mat=M['brass'], bone='spine01'))
    P.append(LL['cyl'](ch, 'Orin.loupeglass', (-0.05, ly - 0.0145, lz), (-0.05, ly - 0.016, lz), 0.0145, mat=M['lens'], bone='spine01'))
    # merchant's scale hanging from the left hand — pans are discs of light
    h = LL['hand_point'](ch, 'L')
    beam_z = h.z - 0.16
    P.append(LL['cyl'](ch, 'Orin.scalerod', (h.x, h.y, h.z + 0.02), (h.x, h.y, beam_z), 0.003, mat=M['brass'], bone='wrist.L'))
    P.append(LL['cyl'](ch, 'Orin.scalebeam', (h.x - 0.12, h.y, beam_z), (h.x + 0.12, h.y, beam_z), 0.0035, mat=M['brass'], bone='wrist.L'))
    for sx in (-1, 1):
        px = h.x + sx*0.12; pz = beam_z - 0.13
        for dx, dy in ((0.03, 0.0), (-0.015, 0.026), (-0.015, -0.026)):
            P.append(LL['cyl'](ch, 'Orin.scalechain', (px, h.y, beam_z), (px + dx, h.y + dy, pz), 0.0008, mat=M['brass'], seg=6, bone='wrist.L'))
        P.append(LL['cyl'](ch, 'Orin.scalepan', (px, h.y, pz), (px, h.y, pz - 0.003), 0.04, mat=M['light'], bone='wrist.L'))
        P.append(LL['torus'](ch, 'Orin.panrim', (px, h.y, pz - 0.0015), 0.04, 0.0025, mat=M['brass'], bone='wrist.L'))
    # shoulder bag of curios (strap over the left shoulder to the right hip)
    P.append(LL['tube'](ch, 'Orin.bagstrap', [(0.12, -0.02, nz - 0.04), (0.08, (fy(nz - 0.2, 0.05) or -0.15) - 0.035, nz - 0.2),
                                              (-0.1, (fy(1.0, -0.1) or -0.2) - 0.05, 1.0), (-0.24, -0.02, 0.86)], 0.007, mat=M['leather'], bone='spine02'))
    P.append(LL['box'](ch, 'Orin.bag', (-0.27, -0.01, 0.8), (0.07, 0.2, 0.17), rot=(0, 0, 0.15), mat=M['leather'], bone='root', bevel=0.025))
    P.append(LL['sphere'](ch, 'Orin.curio1', (-0.27, -0.06, 0.9), 0.024, mat=M['glassbead'], bone='root'))
    P.append(LL['cyl'](ch, 'Orin.curio2', (-0.28, 0.03, 0.87), (-0.29, 0.05, 0.96), 0.012, mat=M['brass'], bone='root'))
    # patterned cap
    hy = lm['face_y']; by = lm['back_y'](lm['brow_z'] + 0.03) or 0.06
    cy = (hy + by)/2 + 0.012; cz = lm['brow_z'] + 0.035
    rx = 0.092; ry = (by - hy)/2 + 0.012
    rings = [(cz, 0, cy, rx, ry, ry, 0, 0), (cz + 0.04, 0, cy, rx*0.99, ry*0.99, ry*0.99, 0, 0), (cz + 0.085, 0, cy, rx*0.93, ry*0.93, ry*0.93, 0, 0)]
    cap = LL['loft'](ch, 'Orin.cap', rings, mat=M['cap'], bone='head', sub=2, thick=0.005)
    P.append(cap)
    P.append(LL['sphere'](ch, 'Orin.captop', (0, cy, cz + 0.085), 1.0, scale=(rx*0.93, ry*0.93, 0.025), mat=M['captop'], bone='head'))
    P.append(LL['torus'](ch, 'Orin.capband', (0, cy, cz + 0.006), 1.0, 0.007, scale=(rx + 0.004, ry + 0.004, 1.0), mat=M['teal'], bone='head'))
    # neatly trimmed, grey-flecked beard
    lips = lambda p: abs(p.x) < 0.036 and abs(p.z - lm['mouth_z']) < 0.017 and p.y < hy + 0.01
    def beard(p):
        if p.y > hy + 0.075 or abs(p.x) > 0.082: return False
        if p.z < lm['chin'].z - 0.045 or lips(p): return False
        if p.z < lm['mouth_z'] - 0.017: return abs(p.x) > 0.012 or p.z < lm['mouth_z'] - 0.03
        if p.z < lm['mouth_z'] + 0.024: return abs(p.x) > 0.014 and p.z > lm['mouth_z'] + 0.012 or abs(p.x) > 0.045
        return abs(p.x) > 0.058 and p.z < lm['eye'].z - 0.012 and p.y > hy + 0.02
    P.append(G(ch, 'Orin.beard', 'body', keep=beard, off=0.0045, thick=0.004, mat=M['beard'], post=SB, smooth_iter=2))
    LL['tag'](P)
    for o in bpy.data.objects:
        if o.name.startswith('Orin.') and not o.get('ll_part') and o.name.split('.')[-1].startswith(('short', 'eyebrow')):
            LL['hair_tint'](o, S('#5a514a'), rough=0.6, lift=1.0, spec=0.25)
    LL['eye_color'](bpy.data.objects['Orin.high-poly'], S('#6b4a22'), S('#2e1c0c'))
    LL['skin_tone'](ch['body'], mix=S('#9a7a66'), strength=0.18, contrast=0.0, rough=0.48)
    return ch, P
LL['build_orin'] = build_orin
print('orin.py loaded')
