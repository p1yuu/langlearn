# LangLearn character builder — helpers for MPFB 2 humans in Blender 5.x
# exec(open(r"C:\Users\ahmet\Desktop\langlearn\3d\scripts\ll_lib.py").read())
import bpy, bmesh, builtins, math, importlib, os, pathlib
import numpy as np
from mathutils import Vector, Matrix, Euler

if not hasattr(builtins, "LL"):
    builtins.LL = {}
LL = builtins.LL
MPFB_ROOT = r"C:\Users\ahmet\AppData\Roaming\Blender Foundation\Blender\5.2\extensions\blender_org\mpfb"
OUT = r"C:\Users\ahmet\Desktop\langlearn\3d"

def mpfb_init():
    LS = importlib.import_module("bl_ext.blender_org.mpfb.services.locationservice").LocationService
    LS._mpfb_root = pathlib.Path(MPFB_ROOT); LS._mpfb_data = os.path.join(MPFB_ROOT, "data")
    LL["HS"] = importlib.import_module("bl_ext.blender_org.mpfb.services.humanservice").HumanService
    LL["TS"] = importlib.import_module("bl_ext.blender_org.mpfb.services.targetservice").TargetService
    LL["AS"] = importlib.import_module("bl_ext.blender_org.mpfb.services.assetservice").AssetService

def srgb(h, a=1.0):
    h = h.lstrip('#')
    c = [int(h[i:i+2], 16)/255 for i in (0, 2, 4)]
    lin = [x/12.92 if x <= 0.04045 else ((x+0.055)/1.055)**2.4 for x in c]
    return (lin[0], lin[1], lin[2])

def ap(sub, name, kind='mhclo'):
    return LL["AS"].get_asset_list(sub, kind)[name]['full_path']

# ------------------------------------------------------------------ materials
def _new_mat(name):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree; nt.nodes.clear()
    return m, nt, nt.nodes, nt.links

def _math(N, L, op, a, b=None):
    n = N.new('ShaderNodeMath'); n.operation = op
    for i, x in enumerate((a, b)):
        if x is None: continue
        if isinstance(x, (int, float)): n.inputs[i].default_value = x
        else: L.new(x, n.inputs[i])
    return n.outputs[0]

def fabric(name, color, rough=0.8, sheen=0.6, bump=0.3, weave=600.0, var=0.18, metallic=0.0,
           coat=0.0, pattern=None, pcolor=None, pscale=30.0, pwidth=0.1, emit=None, estr=0.0, axis='XZ', spec=0.5):
    """cloth / leather / lacquer. pattern: None | 'lattice' | 'stripes' | 'bands' | 'script' | 'checker'"""
    m, nt, N, L = _new_mat(name)
    out = N.new('ShaderNodeOutputMaterial')
    b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metallic
    b.inputs['Sheen Weight'].default_value = sheen
    b.inputs['Sheen Roughness'].default_value = 0.45
    b.inputs['Sheen Tint'].default_value = (1, 1, 1, 1)
    b.inputs['Specular IOR Level'].default_value = spec
    if coat:
        b.inputs['Coat Weight'].default_value = coat
        b.inputs['Coat Roughness'].default_value = 0.15
    L.new(b.outputs[0], out.inputs[0])
    tc = N.new('ShaderNodeTexCoord')
    obj = tc.outputs['Object']
    # base colour with low-frequency variation (avoid flat CG look)
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 6.0; nz.inputs['Detail'].default_value = 3
    L.new(obj, nz.inputs['Vector'])
    fac = _math(N, L, 'MULTIPLY_ADD', nz.outputs['Fac'], var*2) ; # fac*var*2 + addend
    n_ = fac.node; n_.inputs[2].default_value = 1.0 - var
    tint = N.new('ShaderNodeMixRGB'); tint.blend_type = 'MULTIPLY'; tint.inputs['Fac'].default_value = 1.0
    tint.inputs['Color1'].default_value = (*color, 1)
    gray = N.new('ShaderNodeCombineColor'); L.new(fac, gray.inputs[0]); L.new(fac, gray.inputs[1]); L.new(fac, gray.inputs[2])
    L.new(gray.outputs[0], tint.inputs['Color2'])
    col = tint.outputs[0]
    if pattern:
        sep = N.new('ShaderNodeSeparateXYZ'); L.new(obj, sep.inputs[0])
        A = sep.outputs[axis[0]]; B = sep.outputs[axis[1]]
        if pattern == 'lattice':
            u = _math(N, L, 'MULTIPLY', _math(N, L, 'ADD', A, B), pscale)
            v = _math(N, L, 'MULTIPLY', _math(N, L, 'SUBTRACT', A, B), pscale)
            du = _math(N, L, 'ABSOLUTE', _math(N, L, 'SUBTRACT', _math(N, L, 'FRACT', u), 0.5))
            dv = _math(N, L, 'ABSOLUTE', _math(N, L, 'SUBTRACT', _math(N, L, 'FRACT', v), 0.5))
            line = _math(N, L, 'GREATER_THAN', _math(N, L, 'MAXIMUM', du, dv), 0.5 - pwidth)
            dot = _math(N, L, 'LESS_THAN', _math(N, L, 'ADD', du, dv), pwidth*1.2)
            mask = _math(N, L, 'MAXIMUM', line, dot)
        elif pattern == 'stripes':
            w = _math(N, L, 'FRACT', _math(N, L, 'MULTIPLY', B, pscale))
            mask = _math(N, L, 'LESS_THAN', w, pwidth)
        elif pattern == 'bands':  # wide alternating bands + thin pinstripe
            w = _math(N, L, 'FRACT', _math(N, L, 'MULTIPLY', _math(N, L, 'ADD', A, B), pscale))
            mask = _math(N, L, 'MAXIMUM', _math(N, L, 'LESS_THAN', w, pwidth),
                         _math(N, L, 'LESS_THAN', _math(N, L, 'ABSOLUTE', _math(N, L, 'SUBTRACT', w, 0.6)), 0.03))
        elif pattern == 'checker':
            ch = N.new('ShaderNodeTexChecker'); ch.inputs['Scale'].default_value = pscale
            L.new(obj, ch.inputs['Vector']); mask = ch.outputs['Fac']
        elif pattern == 'script':  # rows of glyph-like marks
            row = _math(N, L, 'FRACT', _math(N, L, 'MULTIPLY', B, pscale))
            inrow = _math(N, L, 'MULTIPLY', _math(N, L, 'GREATER_THAN', row, 0.35), _math(N, L, 'LESS_THAN', row, 0.65))
            vor = N.new('ShaderNodeTexVoronoi'); vor.feature = 'DISTANCE_TO_EDGE'
            vor.inputs['Scale'].default_value = pscale*3.5
            cv = N.new('ShaderNodeCombineXYZ'); L.new(A, cv.inputs[0]); L.new(_math(N, L, 'MULTIPLY', B, 1.6), cv.inputs[1])
            L.new(cv.outputs[0], vor.inputs['Vector'])
            glyph = _math(N, L, 'LESS_THAN', vor.outputs['Distance'], 0.06)
            mask = _math(N, L, 'MULTIPLY', inrow, glyph)
        mix = N.new('ShaderNodeMixRGB'); L.new(mask, mix.inputs['Fac'])
        L.new(col, mix.inputs['Color1']); mix.inputs['Color2'].default_value = (*(pcolor or (1, 1, 1)), 1)
        col = mix.outputs[0]
        if emit:
            em = N.new('ShaderNodeMixRGB'); L.new(mask, em.inputs['Fac'])
            em.inputs['Color1'].default_value = (0, 0, 0, 1); em.inputs['Color2'].default_value = (*emit, 1)
            L.new(em.outputs[0], b.inputs['Emission Color']); b.inputs['Emission Strength'].default_value = estr
    elif emit:
        b.inputs['Emission Color'].default_value = (*emit, 1); b.inputs['Emission Strength'].default_value = estr
    L.new(col, b.inputs['Base Color'])
    if bump:
        wv = N.new('ShaderNodeTexWave'); wv.wave_type = 'BANDS'; wv.bands_direction = 'DIAGONAL'
        wv.inputs['Scale'].default_value = weave; wv.inputs['Distortion'].default_value = 2.0
        L.new(obj, wv.inputs['Vector'])
        n2 = N.new('ShaderNodeTexNoise'); n2.inputs['Scale'].default_value = weave*0.08; n2.inputs['Detail'].default_value = 6
        L.new(obj, n2.inputs['Vector'])
        hb = _math(N, L, 'ADD', wv.outputs['Fac'], n2.outputs['Fac'])
        bp = N.new('ShaderNodeBump'); bp.inputs['Strength'].default_value = bump; bp.inputs['Distance'].default_value = 0.002
        L.new(hb, bp.inputs['Height']); L.new(bp.outputs[0], b.inputs['Normal'])
    return m

def metal(name, color, rough=0.32, aniso=0.0):
    m, nt, N, L = _new_mat(name)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Metallic'].default_value = 1.0
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 40; nz.inputs['Detail'].default_value = 8
    r = _math(N, L, 'MULTIPLY_ADD', nz.outputs['Fac'], rough*0.8); r.node.inputs[2].default_value = rough*0.6
    L.new(r, b.inputs['Roughness'])
    L.new(b.outputs[0], out.inputs[0]); return m

def emissive(name, color, strength=8.0):
    m, nt, N, L = _new_mat(name)
    out = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission')
    e.inputs['Color'].default_value = (*color, 1); e.inputs['Strength'].default_value = strength
    L.new(e.outputs[0], out.inputs[0]); return m

def glass(name, tint=(0.8, 0.95, 1.0), rough=0.04, glyph=None):
    m, nt, N, L = _new_mat(name)
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*tint, 1); b.inputs['Transmission Weight'].default_value = 1.0
    b.inputs['Roughness'].default_value = rough; b.inputs['IOR'].default_value = 1.5
    if glyph:
        b.inputs['Emission Color'].default_value = (*glyph, 1); b.inputs['Emission Strength'].default_value = 0.6
    L.new(b.outputs[0], out.inputs[0])
    try: m.surface_render_method = 'BLENDED'
    except Exception: pass
    return m

def hair_tint(ob, color, rough=0.5, lift=1.0, spec=0.3, tint_spec=False):
    m = ob.active_material; nt = m.node_tree; N = nt.nodes; L = nt.links
    tex = N.get('diffuseTexture'); b = N.get('Principled BSDF')
    if not tex or not b: return
    for n in [n for n in N if n.name.startswith('LLtint')]: N.remove(n)
    bw = N.new('ShaderNodeRGBToBW'); bw.name = 'LLtint_bw'; L.new(tex.outputs['Color'], bw.inputs[0])
    mr = N.new('ShaderNodeMapRange'); mr.name = 'LLtint_mr'; mr.clamp = False
    mr.inputs['From Min'].default_value = 0.0; mr.inputs['From Max'].default_value = 0.45
    mr.inputs['To Min'].default_value = 0.45*lift; mr.inputs['To Max'].default_value = 1.15*lift
    L.new(bw.outputs[0], mr.inputs['Value'])
    g = N.new('ShaderNodeCombineColor'); g.name = 'LLtint_g'
    for i in range(3): L.new(mr.outputs[0], g.inputs[i])
    mul = N.new('ShaderNodeMixRGB'); mul.name = 'LLtint_mul'; mul.blend_type = 'MULTIPLY'; mul.inputs['Fac'].default_value = 1
    mul.inputs['Color1'].default_value = (*color, 1); L.new(g.outputs[0], mul.inputs['Color2'])
    L.new(mul.outputs[0], b.inputs['Base Color'])
    b.inputs['Roughness'].default_value = rough
    b.inputs['Coat Weight'].default_value = 0.0
    b.inputs['Sheen Weight'].default_value = 0.0
    b.inputs['Specular IOR Level'].default_value = spec
    b.inputs['Specular Tint'].default_value = (*color, 1) if tint_spec else (1, 1, 1, 1)

def eye_color(ob, major, minor):
    m = ob.active_material
    g = [n for n in m.node_tree.nodes if n.type == 'GROUP'][0]
    g.inputs['IrisMajorColor'].default_value = (*major, 1)
    g.inputs['IrisMinorColor'].default_value = (*minor, 1)

def skin_tone(body, mix=(1, 0.2, 0.2), strength=0.05, bright=0.0, contrast=0.0, rough=None):
    for slot in body.material_slots:
        m = slot.material
        if not m or not m.node_tree: continue
        for n in m.node_tree.nodes:
            if n.type == 'GROUP' and 'colorMixIn' in n.inputs:
                n.inputs['colorMixIn'].default_value = (*mix, 1)
                n.inputs['colorMixInStrength'].default_value = strength
                n.inputs['Brightness'].default_value = bright
                n.inputs['Contrast'].default_value = contrast
                if rough is not None: n.inputs['Roughness'].default_value = rough

# ------------------------------------------------------------------ humans
def make_human(name, macro_upd, race, skin, hair=None, brows='Eyebrow006', lashes='Eyelashes02', clothes=()):
    HS, TS = LL["HS"], LL["TS"]
    bpy.context.scene.cursor.location = (0, 0, 0)
    macro = TS.get_default_macro_info_dict(); macro.update(macro_upd); macro["race"] = race
    bm = HS.create_human(macro_detail_dict=macro, scale=0.1); bm.name = name
    HS.set_character_skin(ap('skins', skin, 'mhmat'), bm, skin_type='ENHANCED_SSS')
    HS.add_mhclo_asset(ap('eyes', 'High-poly'), bm, asset_type='Eyes', material_type='PROCEDURAL_EYES')
    HS.add_mhclo_asset(ap('eyebrows', brows), bm, asset_type='Eyebrows')
    HS.add_mhclo_asset(ap('eyelashes', lashes), bm, asset_type='Eyelashes')
    if hair: HS.add_mhclo_asset(ap('hair', hair), bm, asset_type='Hair')
    for c in clothes: HS.add_mhclo_asset(ap('clothes', c), bm, asset_type='Clothes')
    rig = HS.add_builtin_rig(bm, 'default')
    rig.name = name + '.rig'
    ch = char(name)
    return ch

def char(name):
    rig = bpy.data.objects[name + '.rig']; body = bpy.data.objects[name]
    return {'name': name, 'rig': rig, 'body': body}

def kids(ch, kind=None):
    out = [o for o in bpy.data.objects if o.parent == ch['rig'] and o != ch['body']]
    return out

def reset_pose(rig):
    for pb in rig.pose.bones: pb.matrix_basis = Matrix()
    bpy.context.view_layer.update()

def rot_bone_world(rig, bname, axis, deg):
    pb = rig.pose.bones[bname]
    M = pb.matrix.copy(); h = M.to_translation()
    R = Matrix.Rotation(math.radians(deg), 4, axis)
    pb.matrix = Matrix.Translation(h) @ R @ Matrix.Translation(-h) @ M
    bpy.context.view_layer.update()

def pose_arms(rig, down=34, elbow=-14, fwd=2, side='LR'):
    for sd, s in (('L', 1), ('R', -1)):
        if sd not in side: continue
        rot_bone_world(rig, 'upperarm01.' + sd, 'Y', s*down)
        if fwd: rot_bone_world(rig, 'upperarm01.' + sd, 'X', -fwd)
        if elbow: rot_bone_world(rig, 'lowerarm01.' + sd, 'X', -elbow)

def bone_world(ch, bname, tail=False):
    rig = ch['rig']; pb = rig.pose.bones[bname]
    return rig.matrix_world @ (pb.tail if tail else pb.head)

# ------------------------------------------------------------------ garments from the body / helpers
def rest_mesh(body, with_helpers=True):
    saved = [(m, m.show_viewport, m.show_render) for m in body.modifiers]
    for m in body.modifiers:
        if m.type == 'ARMATURE' or (with_helpers and m.type == 'MASK'):
            m.show_viewport = False; m.show_render = False
    dg = bpy.context.evaluated_depsgraph_get()
    me = bpy.data.meshes.new_from_object(body.evaluated_get(dg), preserve_all_data_layers=True, depsgraph=dg)
    for m, v, r in saved: m.show_viewport = v; m.show_render = r
    return me

def _grp_mask(body, me, names, thr=0.5):
    idx = {body.vertex_groups[n].index for n in names}
    return np.array([any(g.group in idx and g.weight > thr for g in v.groups) for v in me.vertices])

def garment(ch, name, src, keep=None, off=0.006, thick=0.003, mat=None, sub=1, cut=None,
            post=None, smooth_iter=0, mats=None):
    """Shell cut from the fitted MPFB body or helper (src = vertex group(s): 'body', 'helper-tights',
    'helper-skirt', 'helper-hair'). keep(co)->bool per vertex (rest pose, metres), cut(face_center)->bool
    removes faces, off: float or f(co)->metres along the normal. Rigged with the character's armature."""
    body = ch['body']; rig = ch['rig']
    me = rest_mesh(body)
    co = np.array([v.co[:] for v in me.vertices])
    srcs = src if isinstance(src, (list, tuple)) else [src]
    k = _grp_mask(body, me, srcs)
    if keep: k &= np.array([bool(keep(Vector(c))) for c in co])
    bm = bmesh.new(); bm.from_mesh(me); bpy.data.meshes.remove(me)
    bm.verts.ensure_lookup_table()
    kill = {f for f in bm.faces if not all(k[v.index] for v in f.verts)}
    if cut: kill |= {f for f in bm.faces if f not in kill and cut(f.calc_center_median())}
    bmesh.ops.delete(bm, geom=list(kill), context='FACES')
    bmesh.ops.delete(bm, geom=[v for v in bm.verts if not v.link_faces], context='VERTS')
    bm.normal_update()
    # orient normals outward (helpers can be inverted)
    s = 0.0
    for v in bm.verts:
        r = Vector((v.co.x, v.co.y + 0.01, 0))
        if r.length > 1e-4: s += v.normal.dot(r.normalized())
    if s < 0:
        bmesh.ops.reverse_faces(bm, faces=bm.faces[:]); bm.normal_update()
    for _ in range(smooth_iter):
        bmesh.ops.smooth_vert(bm, verts=bm.verts[:], factor=0.5, use_axis_x=True, use_axis_y=True, use_axis_z=True)
    bm.normal_update()
    offs = [(off(v.co) if callable(off) else off) for v in bm.verts]
    for v, o in zip(bm.verts, offs): v.co += v.normal*o
    if post: post(bm)
    me2 = bpy.data.meshes.new(name); bm.to_mesh(me2); bm.free()
    ob = bpy.data.objects.new(name, me2)
    for c in body.users_collection: c.objects.link(ob)
    for vg in body.vertex_groups: ob.vertex_groups.new(name=vg.name)
    a = ob.modifiers.new('Armature', 'ARMATURE'); a.object = rig
    if thick:
        so = ob.modifiers.new('Solidify', 'SOLIDIFY'); so.thickness = thick; so.offset = -1; so.use_even_offset = False; so.use_quality_normals = True
    if sub:
        sb = ob.modifiers.new('Subsurf', 'SUBSURF'); sb.levels = sub; sb.render_levels = sub
    me2.shade_smooth()
    if mat: me2.materials.append(mat)
    ob.parent = rig
    return ob

def loft(ch, name, rings, mat=None, bone='root', sub=2, thick=0.004, close_top=False):
    """Loft closed rings: rings = [(z, cx, cy, rx, ry_front, ry_back, n_waves, wave_amp), ...]
    (rest-pose metres, character-local). Bound to one bone (rigid)."""
    rig = ch['rig']; seg = 48
    bm = bmesh.new(); prev = None
    for (z, cx, cy, rx, ryf, ryb, nw, wa) in rings:
        ring = []
        for i in range(seg):
            t = 2*math.pi*i/seg
            r = 1.0 + wa*math.sin(nw*t)
            x = cx + rx*math.cos(t)*r
            ry = ryf if math.sin(t) < 0 else ryb
            y = cy + ry*math.sin(t)*r
            ring.append(bm.verts.new((x, y, z)))
        if prev:
            for i in range(seg):
                j = (i + 1) % seg
                bm.faces.new((prev[i], prev[j], ring[j], ring[i]))
        prev = ring
    bm.normal_update()
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    for c in ch['body'].users_collection: c.objects.link(ob)
    if thick:
        so = ob.modifiers.new('Solidify', 'SOLIDIFY'); so.thickness = thick; so.offset = -1
    if sub:
        sb = ob.modifiers.new('Subsurf', 'SUBSURF'); sb.levels = sub; sb.render_levels = sub
    me.shade_smooth()
    if mat: me.materials.append(mat)
    attach(ch, ob, bone)
    return ob

def attach(ch, ob, bone):
    """Parent ob to a bone of the character keeping its current world transform."""
    rig = ch['rig']
    bpy.context.view_layer.update()
    mw = ob.matrix_world.copy()
    ob.parent = rig
    if bone:
        ob.parent_type = 'BONE'; ob.parent_bone = bone
    bpy.context.view_layer.update()
    ob.matrix_world = mw
    bpy.context.view_layer.update()
    return ob

# ------------------------------------------------------------------ primitive props
def _link(ob, ch):
    for c in ch['body'].users_collection:
        if ob.name not in c.objects: c.objects.link(ob)

def mesh_from_bm(name, bm, ch, mat=None, smooth=True, sub=0):
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me); _link(ob, ch)
    if smooth: me.shade_smooth()
    if mat: me.materials.append(mat)
    if sub:
        s = ob.modifiers.new('Subsurf', 'SUBSURF'); s.levels = sub; s.render_levels = sub
    return ob

def cyl(ch, name, p0, p1, r0, r1=None, mat=None, seg=24, bone=None, caps=True, sub=0):
    p0 = Vector(p0); p1 = Vector(p1); r1 = r0 if r1 is None else r1
    bm = bmesh.new()
    bmesh.ops.create_cone(bm, cap_ends=caps, cap_tris=False, segments=seg, radius1=r0, radius2=r1, depth=(p1-p0).length)
    ob = mesh_from_bm(name, bm, ch, mat, sub=sub)
    d = (p1 - p0)
    ob.matrix_world = Matrix.Translation((p0 + p1)/2) @ d.to_track_quat('Z', 'Y').to_matrix().to_4x4()
    if bone: attach(ch, ob, bone)
    return ob

def sphere(ch, name, loc, rad, scale=(1, 1, 1), mat=None, bone=None, rot=(0, 0, 0), seg=24):
    bm = bmesh.new()
    bmesh.ops.create_uvsphere(bm, u_segments=seg, v_segments=seg//2, radius=rad)
    ob = mesh_from_bm(name, bm, ch, mat)
    ob.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))
    if bone: attach(ch, ob, bone)
    return ob

def torus(ch, name, loc, R, r, rot=(0, 0, 0), mat=None, bone=None, scale=(1, 1, 1), seg=40, mseg=12):
    bm = bmesh.new()
    # build torus manually
    rings = []
    for i in range(seg):
        a = 2*math.pi*i/seg; ring = []
        for j in range(mseg):
            b = 2*math.pi*j/mseg
            x = (R + r*math.cos(b))*math.cos(a); y = (R + r*math.cos(b))*math.sin(a); z = r*math.sin(b)
            ring.append(bm.verts.new((x, y, z)))
        rings.append(ring)
    for i in range(seg):
        for j in range(mseg):
            a, b_ = rings[i], rings[(i+1) % seg]
            bm.faces.new((a[j], b_[j], b_[(j+1) % mseg], a[(j+1) % mseg]))
    ob = mesh_from_bm(name, bm, ch, mat)
    ob.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector(scale))
    if bone: attach(ch, ob, bone)
    return ob

def box(ch, name, loc, size, rot=(0, 0, 0), mat=None, bone=None, bevel=0.0):
    bm = bmesh.new(); bmesh.ops.create_cube(bm, size=1.0)
    for v in bm.verts: v.co = Vector((v.co.x*size[0], v.co.y*size[1], v.co.z*size[2]))
    ob = mesh_from_bm(name, bm, ch, mat, smooth=False)
    if bevel:
        bv = ob.modifiers.new('Bevel', 'BEVEL'); bv.width = bevel; bv.segments = 3
        ob.data.shade_smooth()
        try: ob.modifiers.new('WN', 'WEIGHTED_NORMAL')
        except Exception: pass
    ob.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector((1, 1, 1)))
    if bone: attach(ch, ob, bone)
    return ob

def tube(ch, name, pts, r, mat=None, bone=None, seg=10):
    """Curve tube through world points (cords, chains, straps)."""
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('NURBS'); sp.points.add(len(pts) - 1)
    for p, q in zip(sp.points, pts): p.co = (*q, 1)
    sp.use_endpoint_u = True; sp.order_u = min(4, len(pts))
    cu.bevel_depth = r; cu.bevel_resolution = 3; cu.resolution_u = seg
    ob = bpy.data.objects.new(name, cu); _link(ob, ch)
    if mat: cu.materials.append(mat)
    if bone: attach(ch, ob, bone)
    return ob

def diamond_frame(ch, name, loc, size, r, gap=False, rot=(math.pi/2, 0, 0), mat=None, bone=None):
    """The sigil as an object: a ◇ frame of tube, optionally open at one corner (Kael's old variant)."""
    s = size/2
    corners = [(0, s), (s, 0), (0, -s), (-s, 0), (0, s)]
    if gap:
        pts = [(0.18*s, s*0.82), (s, 0), (0, -s), (-s, 0), (-0.18*s, s*0.82)]
    else:
        pts = corners
    cu = bpy.data.curves.new(name, 'CURVE'); cu.dimensions = '3D'
    sp = cu.splines.new('POLY'); sp.points.add(len(pts) - 1)
    for p, (x, y) in zip(sp.points, pts): p.co = (x, y, 0, 1)
    cu.bevel_depth = r; cu.bevel_resolution = 2
    ob = bpy.data.objects.new(name, cu); _link(ob, ch)
    if mat: cu.materials.append(mat)
    ob.matrix_world = Matrix.LocRotScale(Vector(loc), Euler(rot), Vector((1, 1, 1)))
    if bone: attach(ch, ob, bone)
    return ob

# ------------------------------------------------------------------ staging / renders
def aim(obj, target):
    d = Vector(target) - obj.location
    obj.rotation_euler = d.to_track_quat('-Z', 'Y').to_euler()

def place(ch, x):
    ch['rig'].location.x = x; ch['x'] = x
    bpy.context.view_layer.update()

def _owner(o):
    while o.parent: o = o.parent
    return o

def solo(names):
    """Hide every character except names (by rig name prefix). names=None shows all."""
    for o in bpy.data.objects:
        r = _owner(o)
        if r.type != 'ARMATURE': continue
        o.hide_render = bool(o.get('ll_hidden')) or (False if names is None else (r.name[:-4] not in names))

LL.update(dict(srgb=srgb, ap=ap, fabric=fabric, metal=metal, emissive=emissive, glass=glass,
               hair_tint=hair_tint, eye_color=eye_color, skin_tone=skin_tone, make_human=make_human,
               char=char, reset_pose=reset_pose, rot_bone_world=rot_bone_world, pose_arms=pose_arms,
               bone_world=bone_world, rest_mesh=rest_mesh, garment=garment, loft=loft, attach=attach,
               cyl=cyl, sphere=sphere, torus=torus, box=box, tube=tube, diamond_frame=diamond_frame,
               aim2=aim, place=place, solo=solo, mpfb_init=mpfb_init, OUTDIR=OUT))
print("ll_lib loaded")

# ------------------------------------------------------------------ face shaping + boundary smoothing
TROOT = os.path.join(MPFB_ROOT, "data", "targets")
_TIDX = {}
def _tindex():
    if not _TIDX:
        for d in os.listdir(TROOT):
            p = os.path.join(TROOT, d)
            if os.path.isdir(p):
                for f in os.listdir(p):
                    if f.endswith('.target.gz'): _TIDX[f[:-10]] = os.path.join(p, f)
    return _TIDX

def face(ch, targets, refit=True):
    """targets = {'l-cheek-bones-incr': 0.6, ...}; names ending with '*' apply to l- and r-"""
    body = ch['body']; idx = _tindex()
    for name, w in targets.items():
        names = [name]
        if name.startswith('*'): names = ['l' + name[1:], 'r' + name[1:]]
        for n in names:
            LL["TS"].load_target(body, idx[n], weight=w, name=None)
    if refit: refit_proxies(ch)

def refit_proxies(ch):
    CS = importlib.import_module("bl_ext.blender_org.mpfb.services.clothesservice").ClothesService
    body = ch['body']; bpy.context.view_layer.update()
    for o in [o for o in bpy.data.objects if o.parent in (body, ch['rig']) and o.type == 'MESH'
              and o != body and not o.get('ll_part')]:
        CS.fit_clothes_to_human(o, body, set_parent=False)
    bpy.context.view_layer.update()

def smooth_boundary(bm, iters=12, fac=0.5, region=None):
    """Relax stair-stepped cut edges of a garment shell along the boundary only."""
    bverts = [v for v in bm.verts if any(e.is_boundary for e in v.link_edges)]
    if region: bverts = [v for v in bverts if region(v.co)]
    nb = {}
    for v in bverts:
        nb[v] = [e.other_vert(v) for e in v.link_edges if e.is_boundary]
    for _ in range(iters):
        new = {}
        for v, ns in nb.items():
            if len(ns) == 2:
                avg = (ns[0].co + ns[1].co)/2
                new[v] = v.co.lerp(avg, fac)
        for v, c in new.items(): v.co = c

def bones_look(ch, yaw=0.0, pitch=0.0):
    """Turn eyes (degrees): yaw + = character's left."""
    rig = ch['rig']
    for e in ('eye.L', 'eye.R'):
        pb = rig.pose.bones.get(e)
        if pb:
            pb.rotation_mode = 'XYZ'; pb.rotation_euler = (math.radians(pitch), 0, math.radians(yaw))
    bpy.context.view_layer.update()

LL.update(dict(refit_proxies=refit_proxies, face=face, smooth_boundary=smooth_boundary, bones_look=bones_look))
print("ll_lib face helpers loaded")

# ------------------------------------------------------------------ portrait staging
def _polar(c, ang, r, h):
    a = math.radians(ang)
    return Vector((c.x + r*math.sin(a), c.y - r*math.cos(a), c.z + h))

def light_rig(c, yaw=0.0, key=120, fill=25, rim=160, rimw=90, scale=1.0):
    L = {n: bpy.data.objects[n] for n in ('LL_Key', 'LL_Fill', 'LL_Rim', 'LL_RimWarm')}
    spec = {'LL_Key': (yaw - 55, 1.8, 0.9, key), 'LL_Fill': (yaw + 70, 1.7, -0.1, fill),
            'LL_Rim': (150, 1.3, 0.4, rim), 'LL_RimWarm': (-145, 1.3, 0.6, rimw)}
    for n, (a, r, h, e) in spec.items():
        o = L[n]; o.location = _polar(c, a, r*scale, h*scale); aim(o, c); o.data.energy = e*scale*scale

def portrait(ch, name, yaw=28, dist=1.45, lens=85, dz=-0.075, pct=100, samples=96, look=None, lights=None):
    sc = bpy.context.scene; cam = bpy.data.objects['LL_Cam']
    fl = bpy.data.objects.get('LL_Floor')
    if fl: fl.hide_render = True
    head = LL['bone_world'](ch, 'head') + Vector((0, -0.02, 0.06))
    cam.data.lens = lens
    cam.location = _polar(head, yaw, dist, 0.02); aim(cam, head + Vector((0, 0, dz)))
    light_rig(head, yaw, **(lights or {}))
    if look is not None: LL['bones_look'](ch, *look)
    sc.render.resolution_x, sc.render.resolution_y = 820, 1025
    sc.render.resolution_percentage = pct; sc.eevee.taa_render_samples = samples
    sc.render.filepath = os.path.join(OUT, 'renders', name + '.png')
    bpy.ops.render.render(write_still=True)
    return sc.render.filepath

def fullbody(ch, name, yaw=18, dist=4.2, lens=50, pct=100, samples=96, h=None):
    sc = bpy.context.scene; cam = bpy.data.objects['LL_Cam']
    fl = bpy.data.objects.get('LL_Floor')
    if fl: fl.hide_render = False
    top = LL['bone_world'](ch, 'head', tail=True)
    c = Vector((top.x, 0, (h or top.z)*0.5))
    cam.data.lens = lens
    cam.location = _polar(c, yaw, dist, 0.15); aim(cam, c)
    light_rig(Vector((c.x, 0, top.z*0.8)), yaw, scale=1.6)
    sc.render.resolution_x, sc.render.resolution_y = 820, 1025
    sc.render.resolution_percentage = pct; sc.eevee.taa_render_samples = samples
    sc.render.filepath = os.path.join(OUT, 'renders', name + '.png')
    bpy.ops.render.render(write_still=True)
    return sc.render.filepath

LL.update(dict(light_rig=light_rig, portrait=portrait, fullbody=fullbody))
print("ll_lib staging loaded")

# ------------------------------------------------------------------ trims along garment edges
def edge_band(ch, src, name, width=0.018, region=None, mat=None, lift=0.0018, over=0.003, thick=0.002, sub=1):
    """Ribbon following the open edge(s) of a garment shell (rest pose) — piping, hems, lapels.
    Inherits the garment's bone weights so it deforms with it."""
    bm = bmesh.new(); bm.from_mesh(src.data); bm.normal_update()
    dl = bm.verts.layers.deform.active
    bed = [e for e in bm.edges if e.is_boundary and (region is None or region((e.verts[0].co + e.verts[1].co)/2))]
    adj = {}
    for e in bed:
        a, b = e.verts
        adj.setdefault(a, []).append(b); adj.setdefault(b, []).append(a)
    used = set(); chains = []
    starts = [v for v in adj if len(adj[v]) == 1] + list(adj.keys())
    for s in starts:
        if s in used: continue
        ch_ = [s]; used.add(s); cur = s
        while True:
            nx = [v for v in adj[cur] if v not in used]
            if not nx: break
            cur = nx[0]; ch_.append(cur); used.add(cur)
        closed = len(ch_) > 2 and ch_[0] in adj[ch_[-1]]
        if len(ch_) > 1: chains.append((ch_, closed))
    out = bmesh.new(); dl2 = out.verts.layers.deform.verify()
    for vs, closed in chains:
        pairs = []
        n_ = len(vs)
        for i, v in enumerate(vs):
            a = vs[(i - 1) % n_] if (closed or i > 0) else v
            b = vs[(i + 1) % n_] if (closed or i < n_ - 1) else v
            t = (b.co - a.co); t = t.normalized() if t.length > 1e-6 else Vector((0, 0, 1))
            n = v.normal
            fc = Vector((0, 0, 0)); k = 0
            for f in v.link_faces: fc += f.calc_center_median(); k += 1
            d = (fc/k - v.co) if k else -n.cross(t)
            d -= n*d.dot(n); d -= t*d.dot(t)
            d = d.normalized() if d.length > 1e-6 else n.cross(t)
            p_in = v.co + d*width + n*lift; p_out = v.co - d*over + n*lift
            w = dict(v[dl].items()) if dl else {}
            nv = []
            for p in (p_out, p_in):
                x = out.verts.new(p)
                for gi, gw in w.items(): x[dl2][gi] = gw
                nv.append(x)
            pairs.append(nv)
        rng = range(len(pairs)) if closed else range(len(pairs) - 1)
        for i in rng:
            a, b = pairs[i], pairs[(i + 1) % len(pairs)]
            try: out.faces.new((a[0], b[0], b[1], a[1]))
            except ValueError: pass
    bm.free()
    out.normal_update()
    me = bpy.data.meshes.new(name); out.to_mesh(me); out.free()
    ob = bpy.data.objects.new(name, me)
    for c in ch['body'].users_collection: c.objects.link(ob)
    for vg in ch['body'].vertex_groups: ob.vertex_groups.new(name=vg.name)
    am = ob.modifiers.new('Armature', 'ARMATURE'); am.object = ch['rig']
    if thick:
        so = ob.modifiers.new('Solidify', 'SOLIDIFY'); so.thickness = thick; so.offset = 0
    if sub:
        sb = ob.modifiers.new('Subsurf', 'SUBSURF'); sb.levels = sub; sb.render_levels = sub
    me.shade_smooth()
    if mat: me.materials.append(mat)
    ob.parent = ch['rig']
    return ob

LL.update(dict(edge_band=edge_band))
print("ll_lib trims loaded")

def lineup(name, pct=100, samples=128, res=(1920, 1080), lens=50, dist=11.5, cz=1.0):
    sc = bpy.context.scene; cam = bpy.data.objects['LL_Cam']
    solo(None)
    fl = bpy.data.objects.get('LL_Floor')
    if fl: fl.hide_render = False
    cam.data.lens = lens; cam.location = Vector((0.0, -dist, cz + 0.25)); aim(cam, (0, 0, cz))
    spec = {'LL_Key': ((-3.5, -5.5, 4.5), 1300), 'LL_Fill': ((5.0, -5.0, 1.6), 300),
            'LL_Rim': ((4.0, 4.0, 3.2), 2200), 'LL_RimWarm': ((-4.0, 4.0, 3.4), 1500)}
    for n, (p, e) in spec.items():
        o = bpy.data.objects[n]; o.location = Vector(p); aim(o, (0, 0, 1.0)); o.data.energy = e
        o.data.size = 4.0 if n in ('LL_Key', 'LL_Fill') else 2.0
    sc.render.resolution_x, sc.render.resolution_y = res
    sc.render.resolution_percentage = pct; sc.eevee.taa_render_samples = samples
    sc.render.filepath = os.path.join(OUT, 'renders', name + '.png')
    bpy.ops.render.render(write_still=True)
    for n in ('LL_Key', 'LL_Fill', 'LL_Rim', 'LL_RimWarm'):
        bpy.data.objects[n].data.size = {'LL_Key': 1.2, 'LL_Fill': 1.5}.get(n, 0.6)
    return sc.render.filepath
LL['lineup'] = lineup

def set_stage():
    """floor + dusk backdrop shared by the portraits and the line-up."""
    if 'LL_Floor' not in bpy.data.objects:
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=20)
        me = bpy.data.meshes.new('LL_Floor'); bm.to_mesh(me); bm.free()
        fl = bpy.data.objects.new('LL_Floor', me); bpy.context.scene.collection.objects.link(fl)
        m, nt, N, L = _new_mat('LL_floor')
        out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
        b.inputs['Base Color'].default_value = (*srgb('#06070c'), 1); b.inputs['Roughness'].default_value = 0.95; b.inputs['Specular IOR Level'].default_value = 0.12
        L.new(b.outputs[0], out.inputs[0]); me.materials.append(m)
    if 'LL_Backdrop' not in bpy.data.objects:
        bm = bmesh.new(); bmesh.ops.create_grid(bm, x_segments=1, y_segments=1, size=1)
        me = bpy.data.meshes.new('LL_Backdrop'); bm.to_mesh(me); bm.free()
        bd = bpy.data.objects.new('LL_Backdrop', me); bpy.context.scene.collection.objects.link(bd)
        bd.location = (0, 6.0, 4.0); bd.rotation_euler = (math.pi/2, 0, 0); bd.scale = (30, 10, 1)
        m, nt, N, L = _new_mat('LL_backdrop')
        out = N.new('ShaderNodeOutputMaterial'); e = N.new('ShaderNodeEmission')
        tc = N.new('ShaderNodeTexCoord'); sep = N.new('ShaderNodeSeparateXYZ'); L.new(tc.outputs['Object'], sep.inputs[0])
        mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = -0.5; mr.inputs['From Max'].default_value = 0.1
        L.new(sep.outputs['Y'], mr.inputs['Value'])
        ramp = N.new('ShaderNodeValToRGB'); L.new(mr.outputs[0], ramp.inputs[0])
        ramp.color_ramp.elements[0].color = (*srgb('#3d2440'), 1)
        ramp.color_ramp.elements[1].color = (*srgb('#04050d'), 1)
        mid = ramp.color_ramp.elements.new(0.45); mid.color = (*srgb('#141a33'), 1)
        L.new(ramp.outputs[0], e.inputs['Color']); e.inputs['Strength'].default_value = 1.0
        L.new(e.outputs[0], out.inputs[0]); me.materials.append(m)
        bd.visible_shadow = False
LL['set_stage'] = set_stage

def export_glb(name):
    """Export one character (rig, body, proxies, garments, props) to 3d/glb/<name>.glb at the origin."""
    rig = bpy.data.objects[name + '.rig']; x0 = rig.location.x
    rig.location.x = 0.0; bpy.context.view_layer.update()
    objs = [o for o in bpy.data.objects if _owner(o) == rig and not o.get('ll_hidden')]
    temps = []
    dg = bpy.context.evaluated_depsgraph_get()
    for o in [o for o in objs if o.type == 'CURVE']:
        me = bpy.data.meshes.new_from_object(o.evaluated_get(dg))
        t = bpy.data.objects.new(o.name + '_mesh', me); bpy.context.scene.collection.objects.link(t)
        t.matrix_world = o.matrix_world.copy()
        if o.parent:
            mw = t.matrix_world.copy(); t.parent = o.parent; t.parent_type = o.parent_type; t.parent_bone = o.parent_bone
            bpy.context.view_layer.update(); t.matrix_world = mw
        temps.append(t)
    for o in bpy.context.view_layer.objects: o.select_set(False)
    for o in [o for o in objs if o.type != 'CURVE'] + temps:
        o.hide_set(False); o.select_set(True)
    bpy.context.view_layer.objects.active = rig
    path = os.path.join(OUT, 'glb', name.lower() + '.glb')
    bpy.ops.export_scene.gltf(filepath=path, use_selection=True, export_apply=True, export_animations=False,
                              export_yup=True, export_format='GLB')
    for t in temps: bpy.data.objects.remove(t, do_unlink=True)
    rig.location.x = x0; bpy.context.view_layer.update()
    return path
LL['export_glb'] = export_glb

def avatar(ch, name, yaw=20, dist=0.78, lens=85, dz=0.035, look=None, lights=None, res=640, samples=128):
    """square head-and-shoulders crop for round UI portraits."""
    sc = bpy.context.scene; cam = bpy.data.objects['LL_Cam']
    fl = bpy.data.objects.get('LL_Floor')
    if fl: fl.hide_render = True
    head = LL['bone_world'](ch, 'head') + Vector((0, -0.02, dz))
    cam.data.lens = lens; cam.location = _polar(head, yaw, dist, 0.01); aim(cam, head)
    light_rig(head, yaw, **(lights or {}))
    if look is not None: LL['bones_look'](ch, *look)
    rx, ry = sc.render.resolution_x, sc.render.resolution_y
    sc.render.resolution_x = sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.eevee.taa_render_samples = samples
    sc.render.filepath = os.path.join(OUT, 'renders', name + '.png')
    bpy.ops.render.render(write_still=True)
    sc.render.resolution_x, sc.render.resolution_y = rx, ry
    return sc.render.filepath
LL['avatar'] = avatar

def cutout(ch, name, yaw=18, dist=2.3, lens=50, zf=0.6, res=(820, 1025), samples=128, look=None, lights=None):
    """transparent waist-up/knee-up render for compositing a character over level art."""
    sc = bpy.context.scene; cam = bpy.data.objects['LL_Cam']
    hide = [o for o in (bpy.data.objects.get('LL_Floor'), bpy.data.objects.get('LL_Backdrop')) if o]
    for o in hide: o.hide_render = True
    top = LL['bone_world'](ch, 'head', tail=True)
    c = Vector((top.x, 0, top.z*zf + 0.02))
    cam.data.lens = lens; cam.location = _polar(c, yaw, dist, 0.12); aim(cam, c)
    head = LL['bone_world'](ch, 'head')
    light_rig(head, yaw, scale=1.25)
    if look is not None: LL['bones_look'](ch, *look)
    sc.render.film_transparent = True
    rx, ry = sc.render.resolution_x, sc.render.resolution_y
    sc.render.resolution_x, sc.render.resolution_y = res; sc.render.resolution_percentage = 100
    sc.eevee.taa_render_samples = samples
    sc.render.image_settings.color_mode = 'RGBA'
    sc.render.filepath = os.path.join(OUT, 'renders', name + '.png')
    bpy.ops.render.render(write_still=True)
    sc.render.film_transparent = False; sc.render.image_settings.color_mode = 'RGB'
    sc.render.resolution_x, sc.render.resolution_y = rx, ry
    for o in hide: o.hide_render = False
    return sc.render.filepath
LL['cutout'] = cutout
