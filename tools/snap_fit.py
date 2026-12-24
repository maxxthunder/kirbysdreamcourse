"""The snap-together print's clips in FreeCAD (free, freecad.org): makes the test piece, and checks the fit with exact solids.
FREECAD/bin/freecadcmd tools/snap_fit.py   (run from the repo's root; node must be on the PATH)
Writes docs/print/snap_test.stl (two blocks and five clips: the more dots, the more grip) and docs/print/snap_test.FCStd, to open and
change in FreeCAD. The shapes are the site's own (snapKey and snapSlab in docs/js/hole3d.js). The check: with its arms pressed in a clip
goes in without touching; once in, it is clear of the pocket but can't drop out, and the pieces can't be pulled apart; and the arms
don't bend further than PLA takes. It can't tell how a printer's own error changes the fit: that is what the test piece is for."""
import json, math, os, subprocess
import FreeCAD, Mesh, MeshPart, Part
from FreeCAD import Vector as V
GRIPS, W, D = [0.1, 0.2, 0.3, 0.4, 0.5], 24, 16             # the clips' grips, a block's width and depth, mm

def site():
    js = r"""const fs=require('fs'),w={BallSim:require('./docs/js/ballsim.js')};for(const f of ['hole3d.js','holeview.js'])new Function('window','matchMedia',fs.readFileSync('docs/js/'+f,'utf8'))(w,null);
const D=w.Hole3D,S=D.SNAP,r=[[0,0,90,70],[90,0,90,70],[0,70,180,70]],p=D.snapPlaces(r);console.log(JSON.stringify({S,r,own:p.own,n:p.n,slabs:r.map((q,i)=>D.snapSlab(q[2],q[3],p.own[i])),
block:D.snapSlab(%d,%d,[[0,%d]]),free:D.snapKey(0),keys:%s.map(g=>D.snapKey(g))}))""" % (W, D, W / 2, json.dumps(GRIPS))
    return json.loads(subprocess.run(['node', '-e', js], capture_output=True, check=True).stdout)
def solid(tris):                                         # a solid from the site's triangles
    m = Mesh.Mesh([[V(*p) for p in t] for t in tris]); s = Part.Shape(); s.makeShapeFromMesh(m.Topology, 1e-4)
    s = Part.makeSolid(s).removeSplitter(); assert s.isValid() and s.Volume > 0; return s
turn = lambda s, deg, x=0, y=0, z=0: s.transformed(FreeCAD.Placement(V(x, y, z), FreeCAD.Rotation(V(0, 0, 1), deg)).toMatrix(), True)

def pressed(S, tris, grip):                              # a clip with its arms bent in as it passes the lip: beams held at 1 mm from its middle, pushed at the hooks
    a, to = S['hook'] - 1.2, S['lip'] + grip + 0.05; core = min(abs(p[1]) for t in tris for p in t if abs(p[0]) > S['hook'] and 0.4 < p[2])
    move = lambda u: 0 if u <= 0 else to * (3 * a * u * u - u ** 3) / (2 * a ** 3) if u < a else to * (1 + 1.5 * (u - a) / a)
    inner = min(abs(p[1]) for t in tris for p in t if abs(p[0]) > S['hook'] and abs(p[1]) > core + 0.3)
    left = inner - core - move(S['reach'] - 1.8); assert left > 0.1, ('the arms hit the core', grip, left)
    return [[[x, y - math.copysign(move(abs(x) - 1), y) if abs(y) > core + 0.3 else y, z] for x, y, z in t] for t in tris], left
def check(d):
    S = d['S']; slabs = [solid(t).translated(V(x, y, 0)) for t, (x, y, _, _) in zip(d['slabs'], d['r'])]
    flip = lambda t: solid(t).transformed(FreeCAD.Placement(V(0, 0, S['depth'] - S['slack']), FreeCAD.Rotation(V(1, 0, 0), 180)).toMatrix(), True)   # as it sits: its printed underside up
    free = flip(d['free']); bent = [pressed(S, t, g) for g, t in zip(GRIPS, d['keys'])]; going = [flip(t) for t, _ in bent]
    places = [(i, side, at) for i, own in enumerate(d['own']) for side, at in own if side in (1, 2)]
    assert len(places) == d['n'] >= 5, places
    for i, side, at in places:
        x, y, w, h = d['r'][i]; put = lambda k, z=0: turn(k, 0 if side == 1 else 90, *((x + w, y + at) if side == 1 else (x + at, y + h)), z)
        hit = lambda k, s=slabs: sum(k.common(q).Volume for q in s)
        for g, k in zip(GRIPS, going):
            for z in range(6, 31, 6): assert hit(put(k, -z / 10)) < 1e-6, ('goes in', g, side, z, hit(put(k, -z / 10)))
        assert hit(put(free)) < 1e-4, ('sits clear', side, hit(put(free)))
        for z in (0.5, 0.8, 1.2): assert hit(put(free, -z)) > 0.1, ('drops out', side, z)
        away = lambda v: slabs[i].translated(V(-v, 0, 0) if side == 1 else V(0, -v, 0))
        assert hit(put(free), [away(0.3)]) > 0.1, ('comes apart', side)
    print('goes in, clicks and holds at all %d places' % len(places))
    for g, (_, left) in zip(GRIPS, bent):
        bend = S['lip'] + g; print('grip %.1f: the arms bend %.1f mm going in, %.1f%% strain, their ends %.2f mm clear of the core' % (g, bend, 100 * strain(S, bend), left))
    assert strain(S, S['lip'] + S['grip']) < 0.025 and strain(S, S['lip'] + GRIPS[-1]) < 0.03
strain = lambda S, bend: 1.5 * S['arm'] * bend / (S['hook'] - 1) ** 2      # a beam held at one end, 1 mm from the clip's middle

def make(d):
    os.makedirs('docs/print', exist_ok=True); doc = FreeCAD.newDocument('snap_test'); parts = []; S = d['S']
    def put(name, s):
        assert s.isValid() and len(s.Solids) == 1, name
        o = doc.addObject('Part::Feature', name); o.Shape = s; parts.append(s)
    block = solid(d['block']).fuse(Part.makeBox(W, D, 1.4, V(0, 0, S['depth']))).removeSplitter().translated(V(-W / 2, 0, 0))
    put('Block_A', turn(block, 0, 0, 2)); put('Block_B', turn(block, 180, 0, -2))
    for i, g in enumerate(GRIPS):
        k = solid(d['keys'][i])
        for j in range(i + 1): k = k.cut(Part.makeCylinder(0.4, 0.6, V((j - i / 2) * 1.8, 0, S['tall'] - 0.6)))
        put('Clip_%d_grip_%02d' % (i + 1, round(g * 10)), turn(k, 90, (i - 2) * 14, -D - 16))
    doc.recompute(); doc.saveAs(os.path.abspath('docs/print/snap_test.FCStd'))
    m = Mesh.Mesh()
    for s in parts:
        q = MeshPart.meshFromShape(Shape=s, LinearDeflection=0.03, AngularDeflection=0.3); assert q.isSolid() and not q.hasNonManifolds(); m.addMesh(q)
    m.write(os.path.abspath('docs/print/snap_test.stl')); b = m.BoundBox
    print('docs/print/snap_test.stl: %d parts, %.0f x %.0f x %.1f mm, %.1f cm3' % (len(parts), b.XLength, b.YLength, b.ZLength, m.Volume / 1000))
try: d = site(); check(d); make(d); print('snap ok')
except BaseException as e: import traceback; traceback.print_exc(); print('snap FAILED', e)
