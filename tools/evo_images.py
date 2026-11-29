"""Cut the EVO AV pictures for products/evo-av.html from EDS's Rev E documents.

The product shot is the three-quarter render embedded in the brochure's back
page (2000 x 958 with its own alpha), trimmed to the sensor and its shadow.
The figures are rendered from the PDF pages with their flow lines, numbers and
dimensions, as the Sensor Fort shots are (tools/sensor_fort.py):

  evo-av-flow-side   brochure p2, flow over the sensor from the side
  evo-av-flow-above  brochure p2, flow round it from above
  evo-av-profile     datasheet p2, figure 1: the windows through the depth
  evo-av-dimensions  datasheet p4, figure 7: front, side and plan

usage: python3 -I tools/evo_images.py [path/to/EVO folder]
       (needs PyMuPDF and Pillow)
writes src/assets/img/evo-av.png and .webp, and the figures as .webp
"""
import io
import sys
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
EVO = Path.home() / "Library/CloudStorage/SynologyDrive-EDS/EDS Portal/Equipment/EDS/EVO"
OUT = ROOT / "src/assets/img"
# name: (document, page index, clip in PDF points)
FIGURES = {
    "evo-av-flow-side": ("EVO_AV_Brochure_Rev_E.pdf", 1, (45, 202, 550, 383)),
    "evo-av-flow-above": ("EVO_AV_Brochure_Rev_E.pdf", 1, (45, 412, 550, 596)),
    "evo-av-profile": ("EVO_AV_Datasheet_Rev_E.pdf", 1, (45, 145, 550, 278)),
    "evo-av-dimensions": ("EVO_AV_Datasheet_Rev_E.pdf", 3, (45, 488, 550, 742)),
}


def product_shot(doc):
    """The largest image with a soft mask on the back page: the 3/4 render."""
    page = doc[-1]
    best = max((im for im in page.get_images(full=True) if im[1]), key=lambda im: im[2] * im[3])
    pix = pymupdf.Pixmap(pymupdf.Pixmap(doc, best[0]), pymupdf.Pixmap(doc, best[1]))
    shot = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGBA")
    box = shot.getchannel("A").point(lambda a: 255 if a > 6 else 0).getbbox()
    return shot.crop(box)


def main():
    evo = Path(sys.argv[1]) if len(sys.argv) > 1 else EVO
    shot = product_shot(pymupdf.open(evo / "EVO_AV_Brochure_Rev_E.pdf"))
    shot.save(OUT / "evo-av.png", optimize=True)
    shot.save(OUT / "evo-av.webp", quality=88, method=6)
    print("evo-av", shot.size)
    for name, (file, page, clip) in FIGURES.items():
        pix = pymupdf.open(evo / file)[page].get_pixmap(dpi=330, clip=pymupdf.Rect(*clip))
        im = Image.open(io.BytesIO(pix.tobytes("png"))).convert("RGB")
        im.save(OUT / f"{name}.webp", quality=86, method=6)
        print(name, im.size)


if __name__ == "__main__":
    main()
