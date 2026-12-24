"""Which of Kirby's 47 play frames the game can ask for: python tools/poses.py [ROM] (US)
Walks his 50 animations (record $879AD8, indexed by $D7D4; interpreter $8780E9) through every branch and prints the frame
numbers they set ($0B7E), the frames of the code's own tables, and the frames nothing asks for."""
import sys
u = open(sys.argv[1] if len(sys.argv) > 1 else "roms/Kirby's Dream Course (USA).sfc", "rb").read()
b = lambda a: u[0x38000 + (a & 0x7FFF)]
w = lambda a: b(a) | b(a + 1) << 8
# operand bytes of each op; S = the frame is the operand byte at that place, FRAME = the variables that hold it, players 1 and 2
FRAME = (0x0B7E, 0x0B80, 0xD95E, 0xD960, 0xDA6A)
N = {0: 4, 3: 2, 4: 4, 5: 2, 6: 1, 7: 1, 8: 3, 9: 3, 10: 2, 14: 4, 15: 6, 16: 5, 17: 2, 18: 0, 26: 2, 27: 2, 28: 3, 29: 3, 30: 4, 31: 4, 32: 4, 33: 4, 34: 4, 35: 2, 39: 1, 40: 1, 42: 1, 43: 0}
S = {0: 2, 6: 0, 8: 2, 10: 0}


def walk(entry):
    todo, seen, out, odd = [entry], set(), {}, []
    while todo:
        pc = todo.pop()
        if pc in seen: continue
        seen.add(pc); x = b(pc); op, p = x >> 1, pc + 1
        if x & 1 or op > 44: odd.append("%04X:%02X" % (pc, x)); continue
        if op in S: out.setdefault(b(p + S[op]), pc)
        if op == 4 and w(p) in FRAME: out.setdefault(w(p + 2) & 0xFF, pc)
        if op == 1: todo.append(w(p))
        elif op == 23: todo += [w(p), p + 2]
        elif op in (2, 24):
            n = w(p + 2); todo += [w(p + 4 + 2 * i) for i in range(n)] + ([p + 4 + 2 * n] if op == 24 else [])
        elif op in (19, 20, 21, 36, 37, 38):
            n = w(p + 2); q = p + 4 + (op in (20, 38))
            if op == 21:
                for i in range(n): out.setdefault(b(q + i), pc)
            todo.append(q + n * {19: 2, 20: 2, 21: 1, 36: 1, 37: 4, 38: 4}[op])
        elif op == 22:
            n = w(p + 4); todo.append(p + 6 + 2 * n)
            if w(p) in FRAME: [out.setdefault(w(p + 6 + 2 * i), pc) for i in range(n)]
        elif op in N: todo.append(p + N[op])
        elif op not in (25, 41, 44): odd.append("%04X:op%d" % (pc, op))   # 25 returns, 41 halts, 44 ends
    return out, odd


if __name__ == "__main__":
    t, allf = w(0x9ADC), {}
    for k in range(51):
        f, odd = walk(w(t + 2 * k))
        for x in f: allf.setdefault(x, []).append("%02X" % k)
        print("%02X %04X" % (k, w(t + 2 * k)), sorted(f), *odd)
    print({k: allf[k] for k in sorted(allf)})
    # the frames code picks by itself, from byte or word tables: $82DCA1 (16 bytes), $879EA5 / $879EB5 (words), $87AB4E, $87C9BB, $82CDB3, $82CA95
    o, code = lambda a: (a >> 16 & 0x7F) * 0x8000 + (a & 0x7FFF), {0x17}   # $17: $82DCC2
    for a, n, k in ((0x82DCA1, 16, 1), (0x879EA5, 32, 2), (0x87AB4E, 16, 1), (0x87C9BB, 16, 1), (0x82CDB3, 8, 1), (0x82CA95, 16, 1)): code |= set(u[o(a):o(a) + n:k])
    print("from code:", sorted(code))
    print("nothing asks for:", [x for x in range(47) if x not in allf and x not in code])
