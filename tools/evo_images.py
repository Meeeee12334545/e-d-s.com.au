"""Cut EVO AV's product shot from EDS's brochure (EVO AV BR 001 Rev F).

It is the three-quarter render embedded in the back page (2000 x 958 with its
own alpha), trimmed to the sensor and its shadow. Every other picture on
products/evo-av.html is a 3D scene; tools/evo_stills.py photographs those.

usage: python3 -I tools/evo_images.py [path/to/EVO folder]
       (needs PyMuPDF and Pillow)
writes src/assets/img/evo-av.png and .webp
"""
import io
import sys
from pathlib import Path

import pymupdf
from PIL import Image

ROOT = Path(__file__).resolve().parent.parent
EVO = Path.home() / "Library/CloudStorage/SynologyDrive-EDS/EDS Portal/Equipment/EDS/EVO"
OUT = ROOT / "src/assets/img"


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
    shot = product_shot(pymupdf.open(evo / "EVO_AV_Brochure_Rev_F.pdf"))
    shot.save(OUT / "evo-av.png", optimize=True)
    shot.save(OUT / "evo-av.webp", quality=88, method=6)
    print("evo-av", shot.size)


if __name__ == "__main__":
    main()
