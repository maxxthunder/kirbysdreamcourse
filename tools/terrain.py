"""Terrain codes of Kirby's Dream Course / Kirby Bowl: python tools/terrain.py [us|jp] [all]
The ball physics reads the cell's code from layer 2 ($7E8390, the object layer: $8194F0 -> $DA0A) and jumps through
two 256-entry tables of long pointers, one for a ball touching down ($818136 via $81811B) and one for a ball rolling
($818451 via $818436); $81B455 is a byte per code (1 = wall, 2 = the $60-$6F walls). JP has the same tables at
$8189F4/$818D0F, grouped the same. For each code below $40 and $58-$6F (all codes with 'all') prints both handlers
(818905/818A56 = plain ground) and the hole indexes whose packed layer holds it: 0-63 courses, 64-127 extra,
128-159 2P, 160-179 demo, 184 Dedede, 192-223 2P extra, others (JP: test maps MAPE4-E7/F1-F7 at 180-191 and the
debug slots 224-255). Shape ($6B90) and height ($7390) layers: the value sets used, the same way."""
import sys
from holes import decomp, tables, o

ROMS = {'us': ("roms/Kirby's Dream Course (USA).sfc", 0x88A770, 0x818136, 0x818451),
        'jp': ("roms/Kirby Bowl (Japan).sfc", 0x8AA670, 0x8189F4, 0x818D0F)}

def reach(i): return i < 180 or i == 184 or 192 <= i < 224

def usage(r, base, layer):
    """{value: [hole indexes]} over each hole's w*h cells"""
    u = {}
    for i, ps in enumerate(tables(r, base)):
        h = r[o(ps[0]):o(ps[0]) + 32]
        d, _ = decomp(r, ps[layer])
        for v in set(d[:(h[2] | h[3] << 8) * (h[4] | h[5] << 8)]): u.setdefault(v, []).append(i)
    return u

def runs(l):
    s, out = None, []
    for i in l + [None]:
        if s is not None and i == e + 1: e = i; continue
        if s is not None: out.append('%d' % s if s == e else '%d-%d' % (s, e))
        s = e = i
    return ','.join(out)

if __name__ == '__main__':
    v = sys.argv[1] if len(sys.argv) > 1 else 'us'
    path, base, land, roll = ROMS[v]
    r = open(path, 'rb').read()
    l3 = lambda a: int.from_bytes(r[o(a):o(a) + 3], 'little')
    u = usage(r, base, 2)
    codes = range(256) if 'all' in sys.argv else list(range(0x40)) + list(range(0x58, 0x70))
    for c in codes:
        hs = u.get(c, [])
        rh = [i for i in hs if reach(i)]
        print('%02X land %06X roll %06X  %s%s' % (c, l3(land + 3 * c), l3(roll + 3 * c),
              'holes ' + runs(rh) if rh else 'UNUSED', '  other ' + runs([i for i in hs if not reach(i)]) if len(rh) < len(hs) else ''))
    for name, layer in (('shape $6B90', 1), ('height $7390', 3)):
        u = usage(r, base, layer)
        print(name, ' '.join('%02X' % k + ('' if any(reach(i) for i in u[k]) else '(other only)') for k in sorted(u)))
