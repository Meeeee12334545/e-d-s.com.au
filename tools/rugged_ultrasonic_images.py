"""Cut the pictures for products/rugged-ultrasonic.html.

From EDS's folder "EDS Portal/Equipment/EDS/Ultrasonic Level Sensor":

  rugged-ultrasonic           the M60 (grey, blue lock ring) and G1½ (blue)
                              bodies, from the two photographs in Images/,
                              lifted off their white grounds onto
                              transparency and set side by side, bottoms
                              level, as the datasheet shows them
  rugged-ultrasonic-mounts    the G1½, M60 and flange bodies from the top
                              row of Images/6371098851284970135916726.jpg,
                              off its white and grey grounds
  rugged-ultrasonic-dimensions
                              page 2 of "EDS Rugged Ultrasonic Level Sensor
                              Datasheet.pdf": the two outlines with their
                              dimensions, cut from the page inside its frame

usage: python3 -I tools/rugged_ultrasonic_images.py [path/to/folder]
       (needs PyMuPDF and Pillow)
writes src/assets/img/rugged-ultrasonic.png and .webp,
rugged-ultrasonic-mounts.png and .webp, rugged-ultrasonic-dimensions.webp, and
copies the datasheet to src/assets/docs/eds-rugged-ultrasonic-datasheet.pdf
"""
import io
import shutil
import sys
from pathlib import Path

import pymupdf
from PIL import Image, ImageChops, ImageDraw, ImageFilter

ROOT = Path(__file__).resolve().parent.parent
DIR = Path(sys.argv[1]) if len(sys.argv) > 1 else Path.home() / "Library/CloudStorage/SynologyDrive-EDS/EDS Portal/Equipment/EDS/Ultrasonic Level Sensor"
PDF = DIR / "EDS Rugged Ultrasonic Level Sensor Datasheet.pdf"
OUT = ROOT / "src/assets/img"
DOC = ROOT / "src/assets/docs/eds-rugged-ultrasonic-datasheet.pdf"


def lift(im, grounds):
    """Make clear whatever is within its tolerance of one of the flat
    `grounds` (colour, tolerance) and joined to the picture's edge through
    that ground alone, then crop to what is left. Each ground is filled on
    its own, so a pale part next to a white ground (the M60 body's white
    gland, about 235) is not reached through a grey one."""
    w, h = im.size
    seeds = [(x, y) for x in range(0, w, 8) for y in (0, h - 1)] + [(x, y) for y in range(0, h, 8) for x in (0, w - 1)]
    clear = Image.new("L", im.size, 0)
    for g, tol in grounds:
        mask = ImageChops.difference(im, Image.new("RGB", im.size, g)).convert("L").point(lambda d: 255 if d <= tol else 0)
        for s in seeds:
            if mask.getpixel(s) == 255:
                ImageDraw.floodfill(mask, s, 128)
        clear = ImageChops.lighter(clear, mask.point(lambda v: 255 if v == 128 else 0))
    alpha = clear.point(lambda v: 0 if v else 255).filter(ImageFilter.MinFilter(3)).filter(ImageFilter.GaussianBlur(0.7))
    out = im.convert("RGBA")
    out.putalpha(alpha)
    box = alpha.point(lambda a: 255 if a > 8 else 0).getbbox()
    return out.crop(box)


def row(parts, gap, pad=8):
    """Pictures side by side, bottoms level."""
    H = max(p.height for p in parts)
    W = sum(p.width for p in parts) + gap * (len(parts) - 1)
    sheet = Image.new("RGBA", (W + 2 * pad, H + 2 * pad), (0, 0, 0, 0))
    x = pad
    for p in parts:
        sheet.alpha_composite(p, (x, pad + H - p.height))
        x += p.width + gap
    return sheet


def hero():
    """The two threaded bodies, the grey M60 on the left, each at the same
    height of body as the datasheet's photograph shows them."""
    grey = lift(Image.open(DIR / "Images/Ultrasonic Level Sensor Image 2.jpg").convert("RGB"), [((255, 255, 255), 12)])
    blue = lift(Image.open(DIR / "Images/Ultrasonic Level Sensor Image.jpg").convert("RGB"), [((255, 255, 255), 12)])
    blue = blue.resize((round(blue.width * grey.height / blue.height), grey.height), Image.LANCZOS)
    return row([grey, blue], gap=round(grey.width * 0.12))


def mounts():
    """The top row of the maker's sheet: the three bodies on a grey band
    (238) under white, each lifted off on its own."""
    im = Image.open(DIR / "Images/6371098851284970135916726.jpg").convert("RGB")
    band = im.crop((0, 0, im.width, 400))
    return lift(band, [((255, 255, 255), 6), ((238, 238, 238), 8)])


def dimensions(doc):
    """Page 2's dimension panel: the page is one picture at four pixels a
    point; the panel's frame runs from (36, 466) to (313, 666) points."""
    p = doc[1]
    x = p.get_images(full=True)[0][0]
    im = Image.open(io.BytesIO(doc.extract_image(x)["image"])).convert("RGB")
    k = im.width / p.rect.width
    box = [round(v * k) for v in (36 + 3, 466 + 3, 313 - 3, 666 - 3)]
    panel = im.crop(box)
    # the panel's pale tint to white, so it sits on the page's own plate
    tint = panel.getpixel((6, 6))
    near = ImageChops.difference(panel, Image.new("RGB", panel.size, tint)).convert("L").point(lambda d: 255 if d <= 6 else 0)
    panel.paste((255, 255, 255), mask=near)
    bbox = ImageChops.difference(panel, Image.new("RGB", panel.size, (255, 255, 255))).convert("L").point(lambda d: 255 if d > 24 else 0).getbbox()
    pad = 24
    return panel.crop((max(0, bbox[0] - pad), max(0, bbox[1] - pad), min(panel.width, bbox[2] + pad), min(panel.height, bbox[3] + pad)))


def main():
    doc = pymupdf.open(PDF)
    h = hero()
    h.save(OUT / "rugged-ultrasonic.png", optimize=True)
    h.save(OUT / "rugged-ultrasonic.webp", quality=88, method=6)
    m = mounts()
    m.save(OUT / "rugged-ultrasonic-mounts.png", optimize=True)
    m.save(OUT / "rugged-ultrasonic-mounts.webp", quality=88, method=6)
    d = dimensions(doc)
    d.save(OUT / "rugged-ultrasonic-dimensions.webp", quality=90, method=6)
    shutil.copyfile(PDF, DOC)
    for name, im in [("rugged-ultrasonic", h), ("rugged-ultrasonic-mounts", m), ("rugged-ultrasonic-dimensions", d)]:
        print(f"{name}: {im.width} x {im.height}")


if __name__ == "__main__":
    main()
