"""Medal thresholds and the built-in course ranking entries: python tools/scoring.py [us|eu|jp] [names.png]
Medal table (US/EU $81C735, JP $88AAED): 16 courses x 4 bytes (bronze, silver, gold, 0); a course total of at most the
threshold wins it ($81C775). Built-in entries ($81CAB7 pointers, JP $88AE6F): 5 per course x 14 bytes, laid out like a
saved ranking record: picture id (5-9), total word, times played word, order byte, 8 hole scores.
The pictures (32x24, 1 bit, 0 = ink) are at $81E856 + $60*(id-5) ($81CFAA table; JP $88CC0E; $81E796 is the DEMO picture, $81E7F6 MAP SELECT).
Prints a Markdown table; with a PNG path also draws the five pictures."""
import sys

def o(a): return (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF)

ROM = {'us': "Kirby's Dream Course (USA).sfc", 'eu': "Kirby's Dream Course (Europe).sfc", 'jp': 'Kirby Bowl (Japan).sfc'}
ADR = {'us': (0x81C735, 0x81CAB7, 0x81E856), 'eu': (0x81C735, 0x81CAB7, 0x81E856), 'jp': (0x88AAED, 0x88AE6F, 0x88CC0E)}
PIC = {5: 'Poppy Bros. Jr.', 6: 'Gordo', 7: 'Bomber', 8: 'Kirby', 9: 'Meta Knight'}

def medal(total, th):
    n = 0
    for t in th:                       # $81C780: count thresholds >= total, stop at the first that fails
        if t == 0 or t < total: break
        n += 1
    return ['-', 'bronze', 'silver', 'gold'][n]

def read(r, ver):
    med, ptr, _ = ADR[ver]
    bank = ptr & 0xFF0000
    out = []
    for c in range(16):
        th = r[o(med) + 4 * c:o(med) + 4 * c + 3]
        p = bank | int.from_bytes(r[o(ptr) + 2 * c:o(ptr) + 2 * c + 2], 'little')
        ents = []
        for k in range(5):
            e = r[o(p) + 14 * k:o(p) + 14 * k + 14]
            ents.append((e[0], e[1] | e[2] << 8, e[3] | e[4] << 8, e[5], list(e[6:14])))
            assert sum(e[6:14]) == ents[-1][1]
        out.append((tuple(th), ents))
    return out

if __name__ == '__main__':
    ver = sys.argv[1] if len(sys.argv) > 1 else 'us'
    r = open('roms/' + ROM[ver], 'rb').read()
    print('| Course | Bronze / silver / gold | Built-in ranking: picture total (plays, medal) |')
    print('|---|---|---|')
    for c, (th, ents) in enumerate(read(r, ver)):
        name = ('%d' % (c + 1)) if c < 8 else ('extra %d' % (c - 7))
        print('| %s | %d / %d / %d | %s |' % (name, th[0], th[1], th[2], ', '.join(
            '%s %d (%d, %s)' % (PIC[e[0]], e[1], e[2], medal(e[1], th)) for e in ents)))
    if len(sys.argv) > 2:
        from PIL import Image
        base = ADR[ver][2]
        im = Image.new('L', (5 * 36 - 4, 24), 255)
        for i in range(5):
            b = r[o(base + 0x60 * i):o(base + 0x60 * i) + 0x60]
            for y in range(24):
                for x in range(32):
                    if not b[y * 4 + x // 8] >> (7 - x % 8) & 1: im.putpixel((i * 36 + x, y), 0)
        im.resize((im.width * 3, im.height * 3), Image.NEAREST).save(sys.argv[2])
