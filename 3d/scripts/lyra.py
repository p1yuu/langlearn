# Lyra — scholar. Run after ll_lib.py
import bpy, builtins, math
from mathutils import Vector
LL = builtins.LL; S = LL['srgb']

def clear_parts(name):
    for o in list(bpy.data.objects):
        if o.name.startswith(name + '.') and o.get('ll_part'): bpy.data.objects.remove(o, do_unlink=True)
LL['clear_parts'] = clear_parts

SH = Vector((0.16, -0.023, 1.318)); WR = Vector((0.44, -0.172, 1.013)); D = WR - SH
def t_arm(p, SH=SH, D=D):
    """0 at the shoulder, 1 at the wrist (rest A-pose, mirrored)."""
    if abs(p.x) < 0.13: return -1.0
    q = Vector((abs(p.x), p.y, p.z)); return (q - SH).dot(D)/D.length_squared
LL['t_arm'] = t_arm

def arm_axis(ch):
    rig = ch['rig']
    sh = rig.data.bones['upperarm01.L'].head_local.copy(); wr = rig.data.bones['wrist.L'].head_local.copy()
    d = wr - sh
    return (lambda p: -1.0 if abs(p.x) < sh.x - 0.03 else (Vector((abs(p.x), p.y, p.z)) - sh).dot(d)/d.length_squared)
LL['arm_axis'] = arm_axis

def dress_lyra():
    ch = LL['char']('Lyra'); clear_parts('Lyra'); t = arm_axis(ch)
    fab = LL['fabric']; G = LL['garment']; SB = LL['smooth_boundary']; box = LL['box']
    M = dict(
        indigo=fab('Lyra_indigo', S('#262d68'), rough=0.88, sheen=0.35, bump=0.18, weave=800),
        linen=fab('Lyra_linen', S('#d9ccb0'), rough=0.9, sheen=0.25, bump=0.35, weave=1400, pattern='stripes',
                  pcolor=S('#b9a782'), pscale=140, pwidth=0.3, axis='ZX'),
        trim=fab('Lyra_trim', S('#d2b679'), rough=0.6, sheen=0.4, bump=0.3, weave=1200, pattern='lattice',
                 pcolor=S('#2c3f92'), pscale=110, pwidth=0.12),
        cream=fab('Lyra_cream', S('#e2d6bb'), rough=0.85, sheen=0.3, bump=0.15, weave=1000),
        sash=fab('Lyra_sash', S('#2c4aa0'), rough=0.75, sheen=0.3, bump=0.25, weave=1000, pattern='lattice',
                 pcolor=S('#d8bf86'), pscale=34, pwidth=0.075),
        bronze=LL['metal']('LL_bronze', S('#b07a3e'), rough=0.3),
        leather=fab('LL_leather_dark', S('#3f2a1d'), rough=0.55, sheen=0.1, bump=0.15, weave=300, coat=0.15),
        lens=LL['glass']('LL_lens', glyph=S('#45d4ff')),
        braid=fab('Lyra_braidcoil', S('#120d0b'), rough=0.45, sheen=0.4, bump=0.6, weave=120, pattern='bands',
                  pcolor=S('#2a1d15'), pscale=60, pwidth=0.3),
        stone=fab('LL_stone', S('#8a7a64'), rough=0.9, sheen=0.0, bump=0.5, weave=60),
    )
    P = []
    V = lambda c: c.y < -0.02 and c.z > 1.235 and abs(c.x) < 0.01 + (c.z - 1.235)*0.42
    P.append(G(ch, 'Lyra.tunic', 'helper-tights', keep=lambda p: 0.84 < p.z < 1.45 and t(p) < 0.985,
               off=0.002, thick=0.002, mat=M['linen'], post=SB))
    def robe_off(p):
        a = t(p); return 0.010 + (0.032*((a - 0.55)/0.32)**1.5 if a > 0.55 else 0.0)
    P.append(G(ch, 'Lyra.robe', 'helper-tights', keep=lambda p: 0.84 < p.z < 1.462 and t(p) < 0.87,
               off=robe_off, thick=0.004, mat=M['indigo'], cut=V, post=SB))
    P.append(G(ch, 'Lyra.cuffs', 'helper-tights', keep=lambda p: 0.815 < t(p) < 0.875,
               off=lambda p: robe_off(p) + 0.005, thick=0.004, mat=M['cream'], post=SB))
    flare = lambda p: max(0, min(1, (1.0 - p.z)/0.88))**1.3
    split = lambda c: c.y < -0.03 and c.z < 0.96 and abs(c.x) < 0.012 + (0.96 - c.z)*0.11
    P.append(G(ch, 'Lyra.underskirt', 'helper-skirt', off=lambda p: 0.008 + 0.03*flare(p), thick=0.003, mat=M['linen']))
    P.append(G(ch, 'Lyra.skirt', 'helper-skirt', off=lambda p: 0.016 + 0.042*flare(p),
               thick=0.004, mat=M['indigo'], cut=split, post=SB))
    robe = [o for o in P if o.name == 'Lyra.robe'][0]; skirt = [o for o in P if o.name == 'Lyra.skirt'][0]
    EB = LL['edge_band']
    P.append(EB(ch, robe, 'Lyra.trimV', width=0.02, region=lambda c: c.y < -0.0 and 1.2 < c.z < 1.43, mat=M['trim']))
    P.append(EB(ch, skirt, 'Lyra.trimS', width=0.02, region=lambda c: c.y < -0.0 and c.z < 0.97 and c.z > 0.15, mat=M['trim']))
    P.append(EB(ch, skirt, 'Lyra.hem', width=0.03, region=lambda c: c.z < 0.16, mat=M['trim']))
    P.append(G(ch, 'Lyra.sash', 'helper-tights', keep=lambda p: 0.955 < p.z < 1.075 and abs(p.x) < 0.2,
               off=0.03, thick=0.005, mat=M['sash'], post=SB))
    P.append(G(ch, 'Lyra.slippers', 'body', keep=lambda p: p.z < 0.075, off=0.004, thick=0.003, mat=M['leather'], post=SB))
    P.append(box(ch, 'Lyra.sashtail1', (0.075, -0.175, 0.80), (0.07, 0.006, 0.34), rot=(0.06, 0, 0.05), mat=M['sash'], bone='root', bevel=0.002))
    P.append(box(ch, 'Lyra.sashtail2', (0.115, -0.165, 0.84), (0.06, 0.006, 0.26), rot=(0.05, 0, -0.08), mat=M['sash'], bone='root', bevel=0.002))
    # reading lens on a chain
    lx, lz = 0.045, 1.19
    P.append(LL['tube'](ch, 'Lyra.chain', [(-0.058, 0.005, 1.425), (-0.07, -0.07, 1.37), (-0.035, -0.15, 1.26), (lx - 0.012, -0.168, lz + 0.02),
                                           (lx + 0.012, -0.168, lz + 0.02), (0.05, -0.15, 1.26), (0.07, -0.07, 1.37), (0.058, 0.005, 1.425)],
                        0.0012, mat=M['bronze'], bone='spine01'))
    P.append(LL['torus'](ch, 'Lyra.lensring', (lx, -0.172, lz), 0.017, 0.0022, rot=(math.pi/2, 0, 0), mat=M['bronze'], bone='spine01'))
    P.append(LL['cyl'](ch, 'Lyra.lensglass', (lx, -0.171, lz), (lx, -0.173, lz), 0.0158, mat=M['lens'], bone='spine01'))
    # low braided coil + bronze pin at the nape
    hz = 1.50
    P.append(LL['torus'](ch, 'Lyra.coil', (0.0, 0.06, hz), 0.026, 0.016, rot=(math.pi/2 - 0.35, 0, 0), mat=M['braid'], bone='head'))
    P.append(LL['sphere'](ch, 'Lyra.coilcore', (0.0, 0.055, hz), 0.022, scale=(1, 0.8, 1), mat=M['braid'], bone='head'))
    P.append(LL['cyl'](ch, 'Lyra.pin', (-0.065, 0.072, hz + 0.018), (0.07, 0.064, hz - 0.012), 0.0022, mat=M['bronze'], bone='head'))
    P.append(LL['sphere'](ch, 'Lyra.pinhead', (-0.068, 0.072, hz + 0.019), 0.0055, mat=M['bronze'], bone='head'))
    # satchel of stone tablets
    st = LL['tube'](ch, 'Lyra.strap', [(0.11, -0.05, 1.36), (0.06, -0.15, 1.22), (-0.06, -0.155, 1.06), (-0.17, -0.06, 0.93), (-0.19, 0.0, 0.9)],
                    0.005, mat=M['leather'], bone='spine03')
    P.append(st)
    P.append(box(ch, 'Lyra.satchel', (-0.205, 0.01, 0.86), (0.05, 0.17, 0.15), rot=(0, 0, 0.1), mat=M['leather'], bone='root', bevel=0.012))
    P.append(box(ch, 'Lyra.tablet', (-0.205, 0.0, 0.95), (0.03, 0.11, 0.07), rot=(0, 0.12, 0.1), mat=M['stone'], bone='root', bevel=0.004))
    for o in P: o['ll_part'] = 1
    hair = [o for o in bpy.data.objects if o.name.startswith('Lyra.') and o.name.split('.')[-1] in ('braid01', 'ponytail01')]
    for h in hair: LL['hair_tint'](h, S('#2a1f19'), rough=0.62, lift=0.9, spec=0.22, tint_spec=True)
    LL['eye_color'](bpy.data.objects['Lyra.high-poly'], S('#4a2c17'), S('#1c0f07'))
    for b in [o for o in bpy.data.objects if o.name.startswith('Lyra.eyebrow')]: LL['hair_tint'](b, S('#241a14'), lift=0.8)
    LL['skin_tone'](ch['body'], mix=S('#c98a5e'), strength=0.12, contrast=0.05)
    return P
LL['dress_lyra'] = dress_lyra
print('lyra.py loaded')
