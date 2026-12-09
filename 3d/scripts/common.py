# shared character helpers (run after ll_lib.py)
import bpy, bmesh, builtins, math
import numpy as np
from mathutils import Vector, Matrix, Euler
LL = builtins.LL; S = LL['srgb']

def clear_parts(name):
    for o in list(bpy.data.objects):
        if o.name.startswith(name + '.') and o.get('ll_part'): bpy.data.objects.remove(o, do_unlink=True)

def arm_axis(ch):
    rig = ch['rig']
    sh = rig.data.bones['upperarm01.L'].head_local.copy(); wr = rig.data.bones['wrist.L'].head_local.copy()
    d = wr - sh
    def t(p, sh=sh, d=d):
        q = Vector((abs(p.x), p.y, p.z)) - sh
        tt = q.dot(d)/d.length_squared
        if tt < -0.12 or tt > 1.35: return -1.0
        if (q - d*tt).length > (0.095 if tt < 1.0 else 0.13): return -1.0
        if abs(p.x) < sh.x - 0.035: return -1.0
        return tt
    return t

def rest(ch, b, tail=False):
    bb = ch['rig'].data.bones[b]; return (bb.tail_local if tail else bb.head_local).copy()

def grip(ch, side='R', deg=70, thumb=35):
    rig = ch['rig']
    for f in (2, 3, 4, 5):
        for s in (1, 2, 3):
            pb = rig.pose.bones.get(f'finger{f}-{s}.{side}')
            if pb: pb.rotation_mode = 'XYZ'; pb.rotation_euler.x = math.radians(deg*(1.0 if s == 1 else 0.9))
    for s in (2, 3):
        pb = rig.pose.bones.get(f'finger1-{s}.{side}')
        if pb: pb.rotation_mode = 'XYZ'; pb.rotation_euler.x = math.radians(thumb)
    bpy.context.view_layer.update()

def hand_point(ch, side='R'):
    """world point in the palm (between wrist and knuckles)"""
    w = LL['bone_world'](ch, 'wrist.' + side); k = LL['bone_world'](ch, 'finger3-1.' + side)
    return w.lerp(k, 0.6)

def decal(ch, name, keep, mat, off=0.0006, src='body'):
    """skin decal shell (stubble, beard, freckles, paint) — no thickness."""
    return LL['garment'](ch, name, src, keep=keep, off=off, thick=0, sub=1, mat=mat, post=LL['smooth_boundary'])

def stubble_mat(name, color, scale=2200.0, density=0.5, strength=0.85):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes; L = nt.links
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = 0.7
    tc = N.new('ShaderNodeTexCoord'); nz = N.new('ShaderNodeTexNoise')
    nz.inputs['Scale'].default_value = scale; nz.inputs['Detail'].default_value = 2
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = density; mr.inputs['From Max'].default_value = density + 0.12
    mr.inputs['To Max'].default_value = strength
    L.new(nz.outputs['Fac'], mr.inputs['Value']); L.new(mr.outputs[0], b.inputs['Alpha'])
    L.new(b.outputs[0], out.inputs[0])
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    return m

def spots_mat(name, color, scale=180.0, size=0.12, strength=0.55):
    m = bpy.data.materials.get(name) or bpy.data.materials.new(name)
    m.use_nodes = True; nt = m.node_tree; nt.nodes.clear(); N = nt.nodes; L = nt.links
    out = N.new('ShaderNodeOutputMaterial'); b = N.new('ShaderNodeBsdfPrincipled')
    b.inputs['Base Color'].default_value = (*color, 1); b.inputs['Roughness'].default_value = 0.6
    tc = N.new('ShaderNodeTexCoord'); vo = N.new('ShaderNodeTexVoronoi'); vo.inputs['Scale'].default_value = scale
    vo.inputs['Randomness'].default_value = 1.0
    L.new(tc.outputs['Object'], vo.inputs['Vector'])
    mr = N.new('ShaderNodeMapRange'); mr.inputs['From Min'].default_value = size; mr.inputs['From Max'].default_value = size*0.4
    mr.inputs['To Max'].default_value = strength
    L.new(vo.outputs['Distance'], mr.inputs['Value'])
    nz = N.new('ShaderNodeTexNoise'); nz.inputs['Scale'].default_value = 25
    L.new(tc.outputs['Object'], nz.inputs['Vector'])
    mul = N.new('ShaderNodeMath'); mul.operation = 'MULTIPLY'
    L.new(mr.outputs[0], mul.inputs[0]); L.new(nz.outputs['Fac'], mul.inputs[1])
    L.new(mul.outputs[0], b.inputs['Alpha'])
    L.new(b.outputs[0], out.inputs[0])
    try: m.surface_render_method = 'DITHERED'
    except Exception: pass
    return m

def braid_chain(ch, name, pts, r0, r1, mat, bone='head', n=None):
    """braid made of overlapping, alternately tilted lobes along a polyline (world)."""
    pts = [Vector(p) for p in pts]
    seg = []
    tot = sum((pts[i+1] - pts[i]).length for i in range(len(pts) - 1))
    n = n or max(4, int(tot/(r0*1.1)))
    def at(s):
        d = s*tot
        for i in range(len(pts) - 1):
            l = (pts[i+1] - pts[i]).length
            if d <= l or i == len(pts) - 2: return pts[i].lerp(pts[i+1], min(1, d/l)), (pts[i+1] - pts[i]).normalized()
            d -= l
    obs = []
    for i in range(n):
        s = i/(n - 1); p, t = at(s); r = r0 + (r1 - r0)*s
        q = t.to_track_quat('Z', 'Y')
        e = q.to_euler(); 
        ob = LL['sphere'](ch, f'{name}{i:02d}', p, r, scale=(1.0, 0.75, 1.5), mat=mat, seg=16)
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = q @ Euler((0, (0.45 if i % 2 else -0.45), 0)).to_quaternion()
        obs.append(ob)
    bpy.context.view_layer.update()
    for ob in obs: LL['attach'](ch, ob, bone)
    return obs

def tag(parts):
    for o in parts:
        if isinstance(o, (list, tuple)): tag(o)
        else: o['ll_part'] = 1

LL.update(dict(landmarks=None, clear_parts=clear_parts, arm_axis=arm_axis, rest=rest, grip=grip, hand_point=hand_point, decal=decal,
               stubble_mat=stubble_mat, spots_mat=spots_mat, braid_chain=braid_chain, tag=tag))

def landmarks(ch):
    body = ch['body']; me = LL['rest_mesh'](body)
    gi = {vg.name: vg.index for vg in body.vertex_groups}
    co = np.array([v.co[:] for v in me.vertices])
    def cen(g):
        idx = gi[g]; sel = [v.index for v in me.vertices if any(x.group == idx and x.weight > 0.5 for x in v.groups)]
        return Vector(co[sel].mean(0))
    eye = cen('joint-l-eye'); eyer = cen('joint-r-eye'); chin = cen('joint-jaw'); top = cen('joint-head-2')
    lid = cen('joint-l-lowerlid'); neck = cen('joint-neck')
    bodyonly = LL['rest_mesh'](body, with_helpers=False)
    cb = np.array([v.co[:] for v in bodyonly.vertices]); bpy.data.meshes.remove(bodyonly); bpy.data.meshes.remove(me)
    def front_y(z, x=0.0, dz=0.012, dx=0.03):
        s = cb[(abs(cb[:, 2] - z) < dz) & (abs(cb[:, 0] - x) < dx)]
        return float(s[:, 1].min()) if len(s) else None
    def back_y(z, x=0.0, dz=0.012, dx=0.03):
        s = cb[(abs(cb[:, 2] - z) < dz) & (abs(cb[:, 0] - x) < dx)]
        return float(s[:, 1].max()) if len(s) else None
    lm = dict(eye=eye, eyer=eyer, chin=chin, top=top, lid=lid, neck=neck, face_y=lid.y,
              mouth_z=chin.z + 0.38*(eye.z - chin.z), nose_z=chin.z + 0.62*(eye.z - chin.z), brow_z=eye.z + 0.028,
              front_y=front_y, back_y=back_y, height=float(cb[:, 2].max()))
    ch['lm'] = lm
    return lm
LL['landmarks'] = landmarks
print('common loaded')

def curls(ch, hair, name, mat, n=110, zmin=None, R=(0.009, 0.016), r=0.0045, seed=7, bone='head', lift=0.003):
    """scatter little curl loops over a hair proxy (posed world space), merged into one mesh."""
    import random
    rnd = random.Random(seed)
    dg = bpy.context.evaluated_depsgraph_get(); ev = hair.evaluated_get(dg); me = ev.to_mesh()
    mw = hair.matrix_world
    pts = [(mw @ v.co, (mw.to_3x3() @ v.normal).normalized()) for v in me.vertices]
    ev.to_mesh_clear()
    if zmin is not None: pts = [p for p in pts if p[0].z > zmin]
    # keep outer surface points only (pointing away from head centre)
    c = sum((p for p, _ in pts), Vector())/max(1, len(pts))
    pts = [(p, nn) for p, nn in pts if nn.dot((p - c).normalized()) > 0.3]
    rnd.shuffle(pts); pts = pts[:n]
    bm = bmesh.new()
    for p, nn in pts:
        RR = rnd.uniform(*R); seg, ms = 12, 6
        rot = Euler((rnd.uniform(0, 6.3), rnd.uniform(0, 6.3), rnd.uniform(0, 6.3))).to_matrix()
        base = p + nn*(lift + RR*0.4)
        rings = []
        for i in range(seg):
            a = 2*math.pi*i/seg; ring = []
            for j in range(ms):
                b = 2*math.pi*j/ms
                q = Vector(((RR + r*math.cos(b))*math.cos(a), (RR + r*math.cos(b))*math.sin(a), r*math.sin(b) + 0.004*math.sin(a*1.0)))
                ring.append(bm.verts.new(base + rot @ q))
            rings.append(ring)
        for i in range(seg):
            for j in range(ms):
                A, B = rings[i], rings[(i + 1) % seg]
                bm.faces.new((A[j], B[j], B[(j + 1) % ms], A[(j + 1) % ms]))
    ob = LL['mesh_from_bm'](name, bm, ch, mat) if 'mesh_from_bm' in LL else None
    if ob is None:
        me2 = bpy.data.meshes.new(name); bm.to_mesh(me2); bm.free()
        ob = bpy.data.objects.new(name, me2)
        for col in ch['body'].users_collection: col.objects.link(ob)
        me2.shade_smooth(); me2.materials.append(mat)
    return LL['attach'](ch, ob, bone)
LL['curls'] = curls

def body_halfwidth(ch, z, dz=0.012, xmax=0.3):
    cb = ch.get('_cb')
    if cb is None:
        me = LL['rest_mesh'](ch['body'], with_helpers=False)
        cb = np.array([v.co[:] for v in me.vertices]); bpy.data.meshes.remove(me); ch['_cb'] = cb
    s = cb[(abs(cb[:, 2] - z) < dz) & (abs(cb[:, 0]) < xmax)]
    return (float(abs(s[:, 0]).max()), float(s[:, 1].min()), float(s[:, 1].max())) if len(s) else (0.15, -0.12, 0.1)

def hood(ch, name, mat, off=0.04, deep=0.04, point=0.0, open_w=0.068, open_top=0.03, open_bot=-0.06, thick=0.006, inner=None):
    """deep hood shell over the head; point>0 raises a soft peak at the top-back."""
    lm = ch['lm']; hy = lm['face_y']; top = lm['top'].z
    face_open = lambda p: abs(p.x) < open_w and p.y < hy + 0.05 and lm['chin'].z + open_bot < p.z < lm['brow_z'] + open_top
    def post(bm):
        LL['smooth_boundary'](bm)
        for v in bm.verts:
            k = max(0.0, min(1.0, (hy + 0.06 - v.co.y)/0.06))
            v.co.y -= deep*k
            if point:
                q = max(0.0, min(1.0, (v.co.z - (top - 0.07))/0.11))
                v.co.z += point*q*q; v.co.y += point*0.45*q*q
    ob = LL['garment'](ch, name, 'body', keep=lambda p: p.z > lm['chin'].z - 0.06 and not face_open(p),
                         off=off, thick=thick, mat=mat, post=post, smooth_iter=12, sub=2)
    if inner:
        ob.data.materials.append(inner)
        for m in ob.modifiers:
            if m.type == 'SOLIDIFY': m.material_offset = 1
    return ob
LL.update(dict(body_halfwidth=body_halfwidth, hood=hood))

def delete_char(name):
    rig = bpy.data.objects.get(name + '.rig')
    if not rig: return
    def owner(o):
        while o.parent: o = o.parent
        return o
    for o in [o for o in bpy.data.objects if owner(o) == rig or o.name.startswith(name + '.')]:
        bpy.data.objects.remove(o, do_unlink=True)
    for me in [m for m in bpy.data.meshes if m.users == 0]: bpy.data.meshes.remove(me)

def zscale(ch):
    k = ch['rig'].data.bones['upperleg01.L'].head_local.z/0.865
    return (lambda z: z*k), k
LL.update(dict(delete_char=delete_char, zscale=zscale))

def panel(ch, name, z0, z1, w0, w1, side=-1, margin=0.035, curve=0.03, mat=None, bone='root', thick=0.004, nx=10, nz=14, xc=0.0):
    """hanging cloth panel (tabard, apron) in front of (side=-1) or behind (side=+1) the legs, rest pose."""
    lm = ch['lm']
    zs = [z1 + (z0 - z1)*i/10 for i in range(11)]
    if side < 0:
        ys = [lm['front_y'](z, xc, dx=0.12) for z in zs]; y = min(v for v in ys if v is not None) - margin
    else:
        ys = [lm['back_y'](z, xc, dx=0.12) for z in zs]; y = max(v for v in ys if v is not None) + margin
    bm = bmesh.new(); grid = []
    for i in range(nz + 1):
        f = i/nz; z = z0 + (z1 - z0)*f; w = w0 + (w1 - w0)*f; row = []
        for j in range(nx + 1):
            u = -1 + 2*j/nx
            row.append(bm.verts.new((xc + u*w/2, y + side*curve*(1 - u*u) + side*0.015*f, z)))
        grid.append(row)
    for i in range(nz):
        for j in range(nx):
            bm.faces.new((grid[i][j], grid[i][j+1], grid[i+1][j+1], grid[i+1][j]))
    me = bpy.data.meshes.new(name); bm.to_mesh(me); bm.free()
    ob = bpy.data.objects.new(name, me)
    for c in ch['body'].users_collection: c.objects.link(ob)
    so = ob.modifiers.new('Solidify', 'SOLIDIFY'); so.thickness = thick
    me.shade_smooth()
    if mat: me.materials.append(mat)
    return LL['attach'](ch, ob, bone)
LL['panel'] = panel
