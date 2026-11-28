"""Kirby Bowl's text encoding. Font: the packed block $93886C (unpacks to $C00 bytes, 192 2bpp tiles, tile n drawn for
code n; during the intro it sits at VRAM tile $800).
python tools/tx_text.py ADDR [ADDR ...]   decode each string at ADDR (to $FF) from the Japanese ROM
python tools/tx_text.py scan [LO HI]       list every run that reads as text, with the 16-bit pointers to it in its bank
Codes: $00-$3F ASCII-0x20 for symbols, digits and capitals ($1F a blank tile, $3B-$3F the kanji 字左右上下, $1C + used
as 十), $40-$50 marks and small katakana, $51-$7D katakana, $7E/$7F dakuten/handakuten after a kana, $86-$8F を and small
hiragana, $91-$BD hiragana; $FE new line, $FF end. Other codes are shown as <XX>."""
import sys, unicodedata, os
ROM = os.path.join(os.path.dirname(__file__), '..', 'roms', 'Kirby Bowl (Japan).sfc')
T = {0x00: ' ', 0x1A: ' ', 0x1F: ' ', 0x1E: '■', 0x1B: '±', 0x1C: '+', 0x1D: '-', 0x20: '@', 0x40: '▶', 0x41: '。',
     0x42: '「', 0x43: '」', 0x44: '、', 0x45: '・', 0x46: 'ヲ', 0x50: 'ー', 0x7E: '゙', 0x7F: '゚', 0x86: 'を',
     0xFE: '/'}
T.update(zip(range(0x01, 0x10), '#%()*/:.!<=>?[]'))
T.update(zip(range(0x10, 0x1A), '0123456789'))
T.update(zip(range(0x21, 0x40), 'ABCDEFGHIJKLMNOPQRSTUVWXYZ字左右上下'))
T.update(zip(range(0x47, 0x50), 'ァィゥェォャュョッ'))
T.update(zip(range(0x51, 0x7E), 'アイウエオカキクケコサシスセソタチツテトナニヌネノハヒフヘホマミムメモヤユヨラリルレロワン'))
T.update(zip(range(0x87, 0x90), 'ぁぃぅぇぉゃゅょっ'))
T.update(zip(range(0x91, 0xBE), 'あいうえおかきくけこさしすせそたちつてとなにぬねのはひふへほまみむめもやゆよらりるれろわん'))
KANA = set(range(0x46, 0x80)) | set(range(0x86, 0x90)) | set(range(0x91, 0xBE))


def dec(b):
    s = ''.join(T.get(c, '<%02X>' % c) for c in b)
    return unicodedata.normalize('NFC', s).replace('+字', '十字')  # $1C $3B is drawn as 十字


def off(a): return ((a >> 16) & 0x7F) * 0x8000 + (a & 0x7FFF)
def adr(i): return 0x800000 | (i // 0x8000) << 16 | 0x8000 | (i & 0x7FFF)


def string_at(d, a):
    o = off(a); e = d.index(0xFF, o)
    return d[o:e]


def scan(d, lo, hi):
    """Runs of text codes ending in $FF (walked back from each $FF while the bytes are text), 60% kana, blanks and
    line breaks, and at least 3 kana; 16-bit pointers to the run, or to up to 4 header bytes before it, in its bank."""
    o, e = off(lo), off(hi) + 1
    for i in range(o, e):
        if d[i] != 0xFF: continue
        s = i
        while s > o and d[s - 1] in T: s -= 1
        body = d[s:i]
        if len(body) >= 3 and sum(c in KANA or c in (0x1F, 0xFE) for c in body) >= 0.6 * len(body) and sum(c in KANA for c in body) >= 3:
            a = adr(s); bank = a >> 16; lo_, hi_ = off(bank << 16 | 0x8000), off(bank << 16 | 0xFFFF)
            refs = []
            for k in range(5):
                p = bytes([(a - k) & 255, (a - k) >> 8 & 255]); x = d.find(p, lo_, hi_)
                while x >= 0:
                    refs.append('%06X%s' % (adr(x), '' if k == 0 else '-%d' % k)); x = d.find(p, x + 1, hi_)
            yield a, b'', body, refs


if __name__ == '__main__':
    sys.stdout.reconfigure(encoding='utf-8')
    d = open(ROM, 'rb').read()
    assert dec(bytes([0x56, 0x50, 0x6B, 0x7E, 0x48, 0xAA, 0x1C, 0x3B])) == 'カービィは十字'
    if sys.argv[1:2] == ['scan']:
        lo, hi = (int(x, 16) for x in sys.argv[2:4]) if len(sys.argv) > 3 else (0x808000, adr(len(d) - 1))
        for a, h, b, r in scan(d, lo, hi):
            print('$%06X %-10s %s  refs %s' % (a, h.hex(), dec(b), ' '.join(r[:6])))
    else:
        for x in sys.argv[1:]:
            a = int(x, 16); print('$%06X %s' % (a, dec(string_at(d, a))))
