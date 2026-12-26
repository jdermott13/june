INK = (70, 50, 44)
def mix(a, b, t):
    return tuple(int(round(a[i] + (b[i] - a[i]) * t)) for i in range(3))


def hexc(h):
    h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))


def shade(c, k):
    return (int(c[0] * k), int(c[1] * k * 0.98), min(255, int(c[2] * k * 1.04)))


def ramp(base):
    """4 tones: hi, base, mid (shade), dark (lines and deep shade)"""
    base = hexc(base) if isinstance(base, str) else base
    return (mix(base, (255, 252, 240), 0.42), base, shade(base, 0.85), shade(base, 0.66))


