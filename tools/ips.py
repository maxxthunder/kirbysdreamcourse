"""Minimal IPS writer and reader, shared by the patch makers."""


def ips(records):
    """[(file offset, bytes), ...] -> IPS: 'PATCH', then 3-byte offset, 2-byte length, data, then 'EOF'.
    A record of one repeated byte longer than 8 is written as an RLE record (length 0, 2-byte count, the byte)."""
    out = bytearray(b"PATCH")
    for off, data in records:
        if len(data) > 8 and data.count(data[0]) == len(data):
            out += off.to_bytes(3, "big") + b"\0\0" + len(data).to_bytes(2, "big") + data[:1]
        else:
            out += off.to_bytes(3, "big") + len(data).to_bytes(2, "big") + data
    return bytes(out + b"EOF")


def apply(rom, patch):
    rom, i = bytearray(rom), 5
    assert patch[:5] == b"PATCH"
    while patch[i:i + 3] != b"EOF":
        off, n = int.from_bytes(patch[i:i + 3], "big"), int.from_bytes(patch[i + 3:i + 5], "big")
        if n == 0:  # RLE
            n = int.from_bytes(patch[i + 5:i + 7], "big")
            rom[off:off + n] = patch[i + 7:i + 8] * n
            i += 8
        else:
            rom[off:off + n] = patch[i + 5:i + 5 + n]
            i += 5 + n
    return bytes(rom)


if __name__ == "__main__":
    p = ips([(0, b"\x01\x02"), (16, b"\xff" * 20)])
    assert apply(bytes(40), p) == b"\x01\x02" + bytes(14) + b"\xff" * 20 + bytes(4)
    print("ok")
