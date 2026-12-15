"""Draw the share card for each instrument page: the 1200 x 630 picture shown
when the page is sent in a message or posted. The instrument on the right, its
name and what it is on the left, on the same daylight ground as og-card.jpg.
The words come from the built page's own heading, so build first, and build
again afterwards to pick up a new card.

usage: node build.mjs && python3 tools/share_cards.py [slug ...]
       (needs Playwright with Chromium, and Pillow)
writes src/assets/img/share/<slug>.jpg, which build.mjs finds by name
"""
import base64
import html
import io
import re
import sys
from pathlib import Path

from PIL import Image, ImageChops
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
DIST = ROOT / "dist"
IMG = ROOT / "src/assets/img"
OUT = IMG / "share"
# slug: (picture, box it fits in: left, top, width, height). A cable cut off in
# the picture runs off the edge of the card.
CARDS = {
    "e-flow-3": ("e-flow-3.png", (500, 110, 700, 360)),
    "evo-av": ("evo-av.png", (370, 0, 830, 400)),
    "hawk": ("hawk.png", (660, 35, 420, 560)),
    "metalog-4g": ("metalog-4g.png", (610, 90, 550, 440)),
    "uls-b": ("uls-b.png", (520, 100, 640, 430)),
    "rugged-ultrasonic": ("rugged-ultrasonic.png", (660, 0, 440, 580)),
    "ilab-901": ("ilab-901.png", (600, 35, 540, 560)),
    "sensor-fort": ("sensor-fort.jpg", (630, 0, 520, 600)),
    "alarm2": ("detectronic-alarm2-cut.png", (560, 115, 600, 400)),
}
# pictures with a wide soft shadow, kept whole: trimming would cut a box in it
SHADOWED = {"evo-av.png"}


def picture(name):
    """The picture as a data URL, with any clear margin trimmed off."""
    im = Image.open(IMG / name).convert("RGBA")
    if name in SHADOWED:
        # ease the shadow out at the left, where the picture ends
        ramp = Image.new("L", im.size, 255)
        fade = round(im.width * 0.065)
        for x in range(fade):
            ramp.paste(round(255 * x / fade), (x, 0, x + 1, im.height))
        im.putalpha(ImageChops.multiply(im.getchannel("A"), ramp))
    else:
        im = im.crop(im.getchannel("A").point(lambda a: 255 if a > 40 else 0).getbbox())
    buf = io.BytesIO()
    im.save(buf, "PNG")
    return "data:image/png;base64," + base64.b64encode(buf.getvalue()).decode()


def words(slug):
    """The page's name and the line above it, as built."""
    page = (DIST / f"products/{slug}.html").read_text()
    title = re.search(r"<h1[^>]*>(.*?)</h1>", page, re.S).group(1)
    tag = re.search(r'class="[^"]*eyebrow[^"]*"[^>]*>(.*?)</p>', page[: page.index("</h1>")], re.S).group(1)
    return [html.unescape(re.sub(r"<svg.*?</svg>|<[^>]+>", "", t, flags=re.S)).strip() for t in (title, tag)]


def card(slug):
    name, (x, y, w, h) = CARDS[slug]
    title, tag = words(slug)
    return f"""<!doctype html><html><head><style>
@font-face {{ font-family: "EDS Display"; src: url("{(DIST / 'assets/fonts/saira-semiexpanded-latin.woff2').as_uri()}"); font-weight: 400 700; }}
@font-face {{ font-family: "EDS Text"; font-weight: 300; src: local("HelveticaNeue-Light"), url("{(DIST / 'assets/fonts/aileron-latin-400-normal.woff2').as_uri()}"); }}
html, body {{ margin: 0; }}
.card {{ position: relative; width: 1200px; height: 630px; overflow: hidden; color: #0f2b2a;
  background: radial-gradient(70% 90% at 95% 0%, rgba(61,153,145,.24), rgba(61,153,145,0) 62%),
    linear-gradient(180deg, #eef7f5 0%, #f6fbfa 60%, #fff 100%); }}
.shot {{ position: absolute; left: {x}px; top: {y}px; width: {w}px; height: {h}px; object-fit: contain; object-position: 50% {"0" if y == 0 else "50%"};{" mix-blend-mode: multiply;" if name.endswith(".jpg") else ""} }}
.logo {{ position: absolute; left: 72px; top: 64px; height: 50px; }}
.words {{ position: absolute; left: 72px; bottom: 64px; width: 470px; }}
h1 {{ margin: 0 0 22px -3px; font: 520 {84 if len(title) < 16 else 60}px/1.04 "EDS Display", sans-serif; letter-spacing: -.02em; }}
p {{ margin: 0; padding-top: 20px; border-top: 2px solid #3d9991; width: 420px; text-wrap: balance; font: 300 31px/1.25 "EDS Text", "Helvetica Neue", sans-serif; color: #2e4543; }}
</style></head><body><div class="card">
<img class="shot" src="{picture(name)}" alt="">
<img class="logo" src="{(DIST / 'assets/img/eds-logo-colour.png').as_uri()}" alt="">
<div class="words"><h1>{html.escape(title)}</h1><p>{html.escape(tag)}</p></div>
</div></body></html>"""


def main():
    OUT.mkdir(exist_ok=True)
    tmp = DIST / "share-card-source.html"
    with sync_playwright() as p:
        browser = p.chromium.launch()
        page = browser.new_page(viewport={"width": 1200, "height": 630})
        for slug in sys.argv[1:] or CARDS:
            tmp.write_text(card(slug))
            page.goto(tmp.as_uri())
            page.evaluate("document.fonts.ready")
            page.wait_for_timeout(200)
            out = OUT / f"{slug}.jpg"
            page.locator(".card").screenshot(path=str(out), type="jpeg", quality=88)
            print(f"{out.relative_to(ROOT)}: {out.stat().st_size // 1024} KB, {words(slug)}")
        browser.close()
    tmp.unlink()


main()
