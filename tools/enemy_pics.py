"""Which pictures each enemy ($40-$57) is drawn with, and tiles between them that no enemy loads: python tools/enemy_pics.py (US)
An enemy's layouts are copied to RAM ($82B832) and shown through the table $C833 in bank $89; its behaviour ($859238) steps through
short tables of layout, delay and tiles ($8596F3, $859723, and four kinds with tables of their own)."""
u=open("roms/Kirby's Dream Course (USA).sfc",'rb').read()
o=lambda a:(a>>16&0x7f)*0x8000+(a&0x7fff)
w=lambda a:u[o(a)]|u[o(a)+1]<<8
b=lambda a:u[o(a)]
used={}
def add(bank,a1,a2,t):
    for a,n in ((a1,0xA0),(a2,0x80)): used.setdefault((bank,a,n),set()).add(t)
for t in range(24):
    code=0x40+t; bank=b(0x82B99F+t)
    if not bank: continue
    s=[(w(0x82B93F+2*t),w(0x82B96F+2*t))]; fr=[b(0x859220+t)]
    spec={0x40:(0x859399,0x8593A3,5,None),0x48:(0x859416,0x85941E,4,0x859412),0x49:(0x85948D,0x859495,4,0x859489),0x4C:(0x85950C,0x85951C,8,0x8594FC)}.get(code)
    if spec:
        for i in range(spec[2]):
            if w(spec[0]+2*i): s.append((w(spec[0]+2*i),w(spec[1]+2*i)))
            if spec[3]: fr.append(b(spec[3]+i))
    else:
        p=0x850000|w(0x8596F3+2*t); q=0x850000|w(0x859723+2*t)
        for i in range(4): fr.append(b(p+2*i)); s.append((w(q+4*i),w(q+4*i+2)))
    print('%02X bank %02X layouts %s tiles %s'%(code,bank,sorted(set(fr)),sorted({'%04X+%04X'%x for x in s})))
    for x in set(s): add(bank,*x,'%02X'%code)
rng=sorted((k,a,a+n,sorted(t)) for (k,a,n),t in used.items())
for bk in sorted({r[0] for r in rng}):
    end=None
    for r in rng:
        if r[0]!=bk: continue
        if end is not None and r[1]>end: print('  gap bank %02X %04X-%04X = %d tiles'%(bk,end,r[1],(r[1]-end)//32))
        end=max(end or 0,r[2])
