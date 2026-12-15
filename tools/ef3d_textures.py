#!/usr/bin/env python3
"""Bake the materials of the E-Flow 3 page's 3D scenes (src/js/ef3d*.js).

    python3 tools/ef3d_textures.py          # needs numpy, scipy and Pillow

Each material is worked out as a height field and a colour, both tiling, and
written as a pair: src/assets/img/tex/ef-<name>.webp (colour) and
ef-<name>-n.webp (its relief, as a tangent-space normal map); the deep ones
have a third, ef-<name>-h.webp, the height itself. Nothing is
photographed or downloaded: cast concrete with blowholes and shutter marks,
sawn concrete with its aggregate cut through, dug clay, rolled asphalt, fired
brick. Deterministic, so a rebuild changes nothing.
"""
from pathlib import Path
import numpy as np
from PIL import Image
from scipy import ndimage as nd
from scipy.spatial import cKDTree

OUT = Path(__file__).resolve().parent.parent / "src/assets/img/tex"
N = 1024
R = np.random.default_rng(31)


def noise(beta=2.0, lo=1, hi=None, aspect=(1, 1), n=N):
    """Tiling noise from filtered white noise, 0 to 1 (about 0.5, sd 0.17).
    beta: how quickly detail falls away; lo, hi: the band, in cycles a tile;
    aspect stretches it (x, y)."""
    f = np.fft.fft2(R.standard_normal((n, n)))
    fy, fx = np.meshgrid(np.fft.fftfreq(n) * n, np.fft.fftfreq(n) * n, indexing="ij")
    k = np.hypot(fx * aspect[0], fy * aspect[1]); k[0, 0] = 1e9
    g = k ** (-beta / 2) * (k >= lo)
    if hi: g = g * np.exp(-((k / hi) ** 2))
    a = np.real(np.fft.ifft2(f * g)); a = (a - a.mean()) / a.std()
    return np.clip(0.5 + 0.17 * a, 0, 1)


def cells(count, jitter=1.0, squash=None, n=N):
    """Tiling Voronoi: distance to the nearest and second nearest of `count`
    points, in pixels, and which point is nearest."""
    m = int(round(count ** 0.5)); s = n / m
    gx, gy = np.meshgrid(np.arange(m), np.arange(m))
    p = np.stack([gx.ravel(), gy.ravel()], 1) + 0.5 + jitter * (R.random((m * m, 2)) - 0.5)
    p = (p * s) % n
    t = cKDTree(p, boxsize=n)
    y, x = np.mgrid[0:n, 0:n]
    # a little warp, so the cells are not all straight-edged
    wx, wy = (noise(2.4, 3, 60) - 0.5) * s * 0.9, (noise(2.4, 3, 60) - 0.5) * s * 0.9
    q = np.stack([(x + wx).ravel() % n, (y + wy).ravel() % n], 1)
    d, i = t.query(q, k=2)
    return d[:, 0].reshape(n, n), d[:, 1].reshape(n, n), i[:, 0].reshape(n, n), m * m


def smooth(x, a, b):
    t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)


def mix(a, b, k):
    k = np.asarray(k)[..., None]; return a * (1 - k) + b * k


rgb = lambda h: np.array([int(h[i:i + 2], 16) for i in (1, 3, 5)], float) / 255
flat = lambda h: np.broadcast_to(rgb(h), (N, N, 3)).copy()


def blobs(n_blobs, r0, r1, depth=1.0, n=N):
    """Round pits (or lumps), tiling: a height from 0 to 1."""
    h = np.zeros((n, n))
    for _ in range(n_blobs):
        r = r0 + (r1 - r0) * R.random() ** 3; cx, cy = R.integers(0, n, 2); e = 0.75 + 0.5 * R.random()
        k = int(r * 1.8) + 2; y, x = np.mgrid[-k:k + 1, -k:k + 1]
        b = 1 - smooth(np.hypot(x * e, y / e), r * 0.55, r)
        iy, ix = (y + cy) % n, (x + cx) % n
        h[iy, ix] = np.maximum(h[iy, ix], b * depth)
    return h


def save(name, col, height, strength, q=80, size=N, deep=False):
    gx = (np.roll(height, -1, 1) - np.roll(height, 1, 1)) * strength
    gy = (np.roll(height, -1, 0) - np.roll(height, 1, 0)) * strength
    l = np.sqrt(gx ** 2 + gy ** 2 + 1)
    nrm = np.stack([-gx / l, gy / l, 1 / l], -1) * 0.5 + 0.5
    pair = [("-n", nrm, 78, 512)]
    if col is not None: pair.insert(0, ("", np.clip(col, 0, 1), q, size))
    if deep:   # the height itself, for the materials drawn with real depth
        lo, hi = np.percentile(height, (0.5, 99.5)); pair.append(("-h", np.repeat(np.clip((height - lo) / (hi - lo), 0, 1)[..., None], 3, -1), 72, 512))
    for suffix, a, quality, px in pair:   # relief is soft enough at half size
        im = Image.fromarray((a * 255 + 0.5).astype("uint8"))
        if px != N: im = im.resize((px, px), Image.LANCZOS)
        p = OUT / f"ef-{name}{suffix}.webp"; im.save(p, quality=quality, method=6)
        print(f"{p.name}: {p.stat().st_size // 1024} KB")


def cast():
    """Precast concrete off its mould: fine sand, shutter marks, blowholes."""
    big, mid, fine = noise(2.6, 1, 14), noise(2.0, 6, 90), noise(0.7, 60)
    streak = noise(2.0, 2, 60, aspect=(0.35, 2.2))
    holes = np.maximum(blobs(150, 1.6, 8), blobs(900, 0.8, 2.2, 0.7))
    laitance = smooth(noise(2.2, 3, 60), 0.5, 0.8)
    h = 0.35 * mid + 0.28 * fine + 0.25 * streak - 1.3 * holes
    c = flat("#a6a399")
    c = mix(c, rgb("#8b877b"), smooth(big, 0.35, 0.75) * 0.6)
    c = mix(c, rgb("#bdbab0"), laitance * 0.4)
    c = mix(c, rgb("#97917f"), smooth(streak, 0.55, 0.85) * 0.35)
    c *= (0.9 + 0.2 * fine)[..., None]
    c = mix(c, rgb("#3f3c35"), holes * 0.75)
    save("cast", c, h, 2.6)


def sawn():
    """Concrete cut with a saw: the aggregate sliced through, tight packed and
    close to the paste in tone, with sand between."""
    d1, d2, i, n = cells(1500)
    edge = d2 - d1
    size = R.random(n)[i]
    stone = smooth(edge, 2.0 + 7 * (1 - size), 4.0 + 8 * (1 - size)) * (size > 0.3)
    f1, f2, fi, fn = cells(16000)
    sand = smooth(f2 - f1, 0.8, 2.4) * (R.random(fn)[fi] > 0.45)
    fine, mid = noise(0.6, 70), noise(2, 4, 60)
    tones = np.array([rgb(h) for h in ("#8d8a82", "#7d7b76", "#9b958a", "#837a6c", "#a39e93", "#6f6f6d", "#92897b")])
    tint = tones[R.integers(0, len(tones), n)][i]
    c = flat("#a9a69d")
    c = mix(c, rgb("#938f84"), smooth(mid, 0.4, 0.8) * 0.5)
    c = c * (1 - sand[..., None] * 0.12) + sand[..., None] * 0.12 * tones[R.integers(0, len(tones), fn)][fi]
    c = c * (1 - stone[..., None] * 0.68) + tint * stone[..., None] * 0.68
    c *= (0.9 + 0.2 * fine)[..., None]
    saw = np.sin(np.arange(N) / N * 2 * np.pi * 36)[None, :] * 0.5 * noise(2, 1, 8)
    pits = blobs(260, 1, 4.5)
    c = mix(c, rgb("#4b4841"), pits * 0.6)
    save("sawn", c, 0.22 * fine + 0.1 * stone + 0.12 * saw - 0.9 * pits, 1.6)


def clay():
    """The side of a trench in clay: clods and crumbs, bucket drag, cracks and
    iron mottling."""
    d1, d2, i, n = cells(420); e1, e2, j, m = cells(5200)
    clod = np.clip(1 - d1 / (N / 420 ** 0.5 * 0.85), 0, 1) * (0.45 + 0.55 * R.random(n)[i])
    crumb = np.clip(1 - e1 / (N / 5200 ** 0.5 * 0.8), 0, 1) * R.random(m)[j]
    drag, big, fine = noise(2.2, 2, 70, aspect=(2.6, 0.4)), noise(2.4, 1, 12), noise(0.9, 40)
    crack = (1 - smooth(d2 - d1, 0, 4)) * smooth(noise(2.4, 2, 12), 0.52, 0.68)
    h = 0.95 * clod + 0.6 * crumb + 0.8 * drag + 0.35 * fine - 0.9 * crack
    c = flat("#8a6a4c")
    c = mix(c, rgb("#a1835f"), smooth(big, 0.4, 0.8) * 0.7)
    c = mix(c, rgb("#78523a"), smooth(noise(2.4, 2, 24), 0.55, 0.8) * 0.6)
    c = mix(c, rgb("#b3a184"), smooth(noise(2.4, 2, 20), 0.6, 0.82) * 0.5)
    c *= (0.5 + 0.75 * (0.5 * clod + 0.5 * crumb) + 0.25 * drag + 0.2 * fine)[..., None]
    c = mix(c, rgb("#3c2a1e"), crack * 0.6)
    save("clay", c, h, 3.0, deep=True)


def asphalt():
    """Worn road: close-packed chips polished a little on top, bitumen between."""
    d1, d2, i, n = cells(9000)
    r = N / 9000 ** 0.5
    chip = np.clip(1.25 - d1 / (r * 0.62), 0, 1) ** 0.6; lift = R.random(n)[i]
    fine, big = noise(0.7, 60), noise(2.4, 1, 10)
    tones = np.array([rgb(h) for h in ("#54545a", "#5e5d5c", "#4a4b4f", "#6b6863", "#57534e", "#74726e")])
    c = flat("#2b2b2d")
    k = (smooth(chip, 0.3, 0.75) * (0.35 + 0.6 * lift))[..., None]
    c = c * (1 - k) + tones[R.integers(0, len(tones), n)][i] * k
    c *= (0.82 + 0.2 * big + 0.16 * fine)[..., None]
    save("asphalt", c, chip * (0.6 + 0.6 * lift) + 0.2 * fine, 1.9, deep=True)


def brick():
    """The face of an old pressed brick: sandy skin, dragged grit, chips and
    fire marks. Grey: each brick takes its own colour in the scene."""
    fine, mid, big = noise(0.7, 60), noise(1.9, 8, 120), noise(2.5, 1, 9)
    drag = noise(2.0, 4, 120, aspect=(0.25, 2.5))
    pits = np.maximum(blobs(420, 1.5, 9), blobs(1800, 0.8, 2.6, 0.7))
    c = flat("#c9c9c9") * (0.72 + 0.28 * mid + 0.22 * fine)[..., None]
    c = mix(c, rgb("#7c7674"), smooth(big, 0.52, 0.82) * 0.55)
    c = mix(c, rgb("#efe9e2"), smooth(noise(2.2, 4, 50), 0.62, 0.85) * 0.35)
    c = mix(c, rgb("#3b3634"), pits * 0.6)
    save("brick", c, 0.5 * mid + 0.35 * fine + 0.3 * drag - 1.1 * pits, 2.6, size=512)


def gravel():
    """Crushed rock, 20 mm down to dust: split faces, tight packed."""
    fine = noise(0.8, 50); h = np.zeros((N, N)); c = flat("#3a3733")
    tones = np.array([rgb(x) for x in ("#8f8d88", "#7c7a78", "#a09b92", "#6c6d70", "#8b8377", "#97928a", "#5f6063", "#a8a59f")])
    for count, gap, keep, lift in ((2600, 1.5, 1.0, 0.0), (520, 3.0, 0.72, 0.55)):
        d1, d2, i, n = cells(count)
        r = N / count ** 0.5; e = d2 - d1
        on = (R.random(n) < keep)[i]
        # a split face each: a plane tilted its own way, rounded off at the edges
        ax, ay = (R.random(n) - 0.5)[i], (R.random(n) - 0.5)[i]
        y, x = np.mgrid[0:N, 0:N] / N * 2 * np.pi
        tilt = ax * np.sin(x * round(N / r / 3)) + ay * np.sin(y * round(N / r / 3))
        s = smooth(e, gap, gap + r * 0.28) * on
        hh = s * (0.5 + 0.25 * R.random(n)[i] + 0.3 * tilt) + lift * s
        top = hh > h; h = np.maximum(h, hh)
        col = tones[R.integers(0, len(tones), n)][i] * (0.55 + 0.4 * s + 0.35 * tilt + 0.3 * (fine - 0.5))[..., None]
        k = (s * top)[..., None]; c = c * (1 - k) + col * k
    save("gravel", c, h + 0.08 * fine, 5.0, deep=True)


def ripple():
    """The skin of moving water, as relief only: soft crests on a longer roll."""
    a, b = noise(2.6, 3, 26), noise(2.2, 12, 90)
    h = 1.4 * (1 - np.abs(a - 0.5) * 2.6) ** 2 + 0.35 * b
    h = nd.gaussian_filter(h, 2.2, mode="wrap")
    save("ripple", None, h, 9.0)


if __name__ == "__main__":
    for f in (cast, sawn, clay, asphalt, brick, gravel, ripple): f()
