"""Raw scan for instructions that touch a RAM address, traced by the disassembler or not (LoROM).
Usage: python tools/refs.py rom.sfc LO[-HI] ...   (hex addresses in bank $7E, e.g. ED2B-ED47)
Prints every absolute or long operand in the range with its opcode: a byte match, so data can show up too."""
import sys
ABS = {0xAD: "LDA", 0x8D: "STA", 0x9C: "STZ", 0xAE: "LDX", 0xAC: "LDY", 0x8E: "STX", 0x8C: "STY", 0x0D: "ORA", 0x2D: "AND",
       0x4D: "EOR", 0xCD: "CMP", 0xEC: "CPX", 0xCC: "CPY", 0x6D: "ADC", 0xED: "SBC", 0xEE: "INC", 0xCE: "DEC", 0x2C: "BIT",
       0x0C: "TSB", 0x1C: "TRB", 0xBD: "LDA,X", 0xB9: "LDA,Y", 0x9D: "STA,X", 0x99: "STA,Y", 0xDD: "CMP,X", 0xD9: "CMP,Y"}
LONG = {0xAF: "LDA", 0x8F: "STA", 0x0F: "ORA", 0x2F: "AND", 0xCF: "CMP", 0x6F: "ADC", 0xEF: "SBC", 0xBF: "LDA,X", 0x9F: "STA,X"}
d = open(sys.argv[1], "rb").read()
for r in sys.argv[2:]:
    lo, _, hi = r.partition("-"); lo = int(lo, 16); hi = int(hi or r, 16)
    for i in range(len(d) - 3):
        a = d[i + 1] | d[i + 2] << 8
        if lo <= a <= hi and (d[i] in ABS or (d[i] in LONG and d[i + 3] == 0x7E)):
            pc = 0x800000 | (i // 0x8000) << 16 | 0x8000 | i % 0x8000
            print(f"${pc:06X} {ABS.get(d[i]) or LONG[d[i]] + ' long':9} ${a:04X}  {d[i:i+8].hex()}")
