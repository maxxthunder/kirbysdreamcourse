"""Hole data of Kirby's Dream Course / Kirby Bowl: python tools/holes.py rom [table base, hex: 88A770 US/EU (default), 8AA670 JP]
The hole loader ($82B1CA / $82B14B US) indexes eleven tables of 3-byte pointers in bank $88 by course*8+hole
($ABB6 = 3*index, set by $82B0A4): a 32-byte raw header ($8B90) and ten HAL-compressed layers (decompressor
$809F18). Layer 2 ($8390) holds the object codes, mapped to object types by the word table $82BDBC.
Prints each index's pointers and the object codes used. Import it for decomp() / tables()."""
import sys

def o(a): return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)

def decomp(r, a):
    """HAL LZ at SNES address a -> (bytes, compressed length)"""
    p, out = o(a), bytearray()
    s = p
    while True:
        c = r[p]
        if c == 0xFF: return bytes(out), p + 1 - s
        if c & 0xE0 == 0xE0:
            cmd = (c << 3) & 0xE0; n = ((c & 3) << 8 | r[p + 1]) + 1; p += 2
        else:
            cmd = c & 0xE0; n = (c & 0x1F) + 1; p += 1
        if cmd < 0x80:
            if cmd == 0x00: out += r[p:p + n]; p += n
            elif cmd == 0x20: out += bytes([r[p]]) * n; p += 1
            elif cmd == 0x40: out += bytes(r[p:p + 2]) * n; p += 2
            else:
                for i in range(n): out.append((r[p] + i) & 0xFF)
                p += 1
        else:
            off = r[p] << 8 | r[p + 1]; p += 2
            for i in range(n):
                if cmd == 0xA0: out.append(int('{:08b}'.format(out[off + i])[::-1], 2))
                elif cmd == 0xC0: out.append(out[off - i])
                else: out.append(out[off + i])
        if len(out) > 0x10000: raise ValueError('runaway at %06X' % a)

# table base (header table), loader order: header, $6B90, $8390, $7390, $7B90, $93B0, $9BB0, $8BB0, 7F:3000, 7F:9800, $A3B2
BASE = {'us': 0x88A770, 'eu': 0x88A770}
NAMES = ['hdr', '6B90', '8390obj', '7390', '7B90', '93B0', '9BB0', '8BB0', '7F3000', '7F9800', 'A3B2']

def tables(r, base, n=256):
    """[[ptr per layer] per index]"""
    return [[int.from_bytes(r[o(base + t * 0x300 + i * 3):o(base + t * 0x300 + i * 3) + 3], 'little') for t in range(11)] for i in range(n)]

if __name__ == '__main__':
    r = open(sys.argv[1], 'rb').read()
    base = int(sys.argv[2], 16) if len(sys.argv) > 2 else 0x88A770
    for i, ps in enumerate(tables(r, base)):
        hdr = r[o(ps[0]):o(ps[0]) + 32]
        obj, _ = decomp(r, ps[2])
        codes = sorted(set(obj) - {0})
        print('%3d c%02d h%d %s w%d h%d objs %s' % (i, i // 8, i % 8, ' '.join('%06X' % p for p in ps),
              hdr[2] | hdr[3] << 8, hdr[4] | hdr[5] << 8, ' '.join('%02X' % c for c in codes)))
