"""Cut the ULS-B pictures for products/uls-b.html from EDS's datasheet.

From "EDS-ULS-B Datasheet.pdf" (ULS DS 001 Rev A, December 2026):

  uls-b              page 1, the transmitter and probe, lifted off its grey
                     backdrop (flood filled from the edges) onto transparency
  uls-b-principle    page 2, figure 1: the measuring principle, as embedded
  uls-b-dimensions   page 4: the transmitter front and rear and the two
                     probes, set in one row at the datasheet's own scale,
                     bottoms level, with no words (the page says them)

usage: python3 -I tools/uls_images.py [path/to/EDS-ULS-B Datasheet.pdf]
       (needs PyMuPDF and Pillow)
writes src/assets/img/uls-b.png and .webp, uls-b-principle.png and
uls-b-dimensions.webp, and copies the PDF to
src/assets/docs/eds-uls-b-datasheet.pdf
"""
import io
import shutil
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
PDF = Path.home() / "Library/CloudStorage/SynologyDrive-EDS/EDS Portal/Equipment/EDS/Ultrasonic Level Sensor/EDS-ULS-B Datasheet.pdf"
OUT = ROOT / "src/assets/img"
DOC = ROOT / "src/assets/docs/eds-uls-b-datasheet.pdf"


def embedded(doc, page, pick):
    """The embedded image on a page chosen by `pick`, with its rectangle."""
    p = doc[page]
    x = pick(p.get_images(full=True))[0]
    rect = p.get_image_rects(x)[0]
    return Image.open(io.BytesIO(doc.extract_image(x)["image"])).convert("RGB"), rect


def product_shot(doc):
    """The largest picture on page 1, its flat grey backdrop made clear.

    The backdrop is one flat grey (245, 246, 248) inside a thin white frame;
    the housing's palest edge is about 215, so anything within 14 of the
    backdrop that touches the border is backdrop."""
    im, _ = embedded(doc, 0, lambda ims: max(ims, key=lambda i: i[2] * i[3]))
    w, h = im.size
    bg = Image.new("RGB", im.size, (245, 246, 248))
    near = ImageChops.difference(im, bg).convert("L").point(lambda d: 255 if d <= 14 else 0)
    white = im.convert("L").point(lambda v: 255 if v >= 250 else 0)
    mask = ImageChops.lighter(near, white)
    for seed in [(0, 0), (w - 1, 0), (0, h - 1), (w - 1, h - 1), (w // 2, 0), (w // 2, h - 1), (0, h // 2), (w - 1, h // 2)]:
        if mask.getpixel(seed) == 255:
            ImageDraw.floodfill(mask, seed, 128)
    alpha = mask.point(lambda v: 0 if v == 128 else 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.8))
    shot = im.convert("RGBA")
    shot.putalpha(alpha)
    box = alpha.point(lambda a: 255 if a > 8 else 0).getbbox()
    pad = 6
    return shot.crop((max(0, box[0] - pad), max(0, box[1] - pad), min(w, box[2] + pad), min(h, box[3] + pad)))


def dimensions(doc):
    """Page 4's four drawings in one row, in the datasheet's reading order
    (transmitter front and rear, then the 5 and 10 m probe and the 15 m
    probe), bottoms level, with a wider gap between the pairs. Each is scaled
    by its own pixels per point; the datasheet draws the probes at about
    twice the transmitter's scale, so the transmitter pair is enlarged by
    TX to keep its figures legible beside them."""
    TX = 1.3
    p = doc[3]
    parts = []
    for x, *_ in p.get_images(full=True):
        r = p.get_image_rects(x)[0]
        if r.width < 120 or r.y0 < 100:   # the logo in the running head
            continue
        im = Image.open(io.BytesIO(doc.extract_image(x)["image"])).convert("RGB")
        parts.append((im, r, TX if r.y1 < 420 else 1))
    parts.sort(key=lambda t: (t[1].y1 > 420, t[1].x0))   # row, then left to right
    k = min(im.width / r.width for im, r, _ in parts)   # px per point, the coarsest
    scaled = [im.resize((round(r.width * k * s), round(r.height * k * s)), Image.LANCZOS) for im, r, s in parts]
    gaps = [round(24 * k), round(48 * k), round(24 * k)]
    W = sum(s.width for s in scaled) + sum(gaps)
    H = max(s.height for s in scaled)
    sheet = Image.new("RGB", (W, H), "white")
    x = 0
    for i, s in enumerate(scaled):
        sheet.paste(s, (x, H - s.height))
        x += s.width + (gaps[i] if i < len(gaps) else 0)
    sheet = sheet.crop(ImageChops.invert(sheet.convert("L")).getbbox())
    if sheet.width > 2400:
        sheet = sheet.resize((2400, round(sheet.height * 2400 / sheet.width)), Image.LANCZOS)
    return sheet


def main():
    pdf = Path(sys.argv[1]) if len(sys.argv) > 1 else PDF
    doc = pymupdf.open(pdf)
    shot = product_shot(doc)
    shot.save(OUT / "uls-b.png", optimize=True)
    shot.save(OUT / "uls-b.webp", quality=86, method=6)
    print("uls-b", shot.size)
    principle, _ = embedded(doc, 1, lambda ims: max(ims, key=lambda i: i[3] / i[2]))   # the tall one, not the running head
    principle.convert("L").save(OUT / "uls-b-principle.png", optimize=True)
    print("uls-b-principle", principle.size)
    dims = dimensions(doc)
    dims.save(OUT / "uls-b-dimensions.webp", quality=88, method=6)
    print("uls-b-dimensions", dims.size)
    shutil.copyfile(pdf, DOC)
    print(DOC.relative_to(ROOT), DOC.stat().st_size // 1024, "KB")


if __name__ == "__main__":
    main()
