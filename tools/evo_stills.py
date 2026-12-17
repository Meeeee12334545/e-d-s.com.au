"""Photograph the 3D scenes on products/evo-av.html for visitors without WebGL.

Each scene on the page carries a still of itself (.ef3d-static), shown where
there is no script or no WebGL. The hero's (hero.webp, also on the home page)
is a picture of the cut pipe that the page's hero no longer draws, so this
leaves it alone. Run this after changing a scene, then build again.

usage: node build.mjs && python3 tools/evo_stills.py [scene ...]
       (needs Playwright with Chromium, and Pillow)
writes src/assets/img/evo/<scene>.webp, with a transparent background
"""
import functools
import http.server
import io
import sys
import threading
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "src/assets/img/evo"
# scene: (width of the picture, seconds to let it run, a button to press first)
SCENES = {
    "clear": (1600, 5, None),
    "hydro": (1600, 4, None),
    "measure": (1600, 4, None),
    "flow": (1200, 3, None),
    "depth": (1200, 3, '[data-step="0"]'),
    "inside": (1600, 6, '[data-mode="inside"]'),
    "site": (1600, 3, None),
    "install": (1200, 4, '[data-step="1"]'),
    "dims": (1600, 3, None),
}


class Quiet(http.server.SimpleHTTPRequestHandler):
    def log_message(self, *args):
        pass


def main():
    server = http.server.ThreadingHTTPServer(("127.0.0.1", 0), functools.partial(Quiet, directory=str(ROOT / "dist")))
    threading.Thread(target=server.serve_forever, daemon=True).start()
    OUT.mkdir(parents=True, exist_ok=True)
    with sync_playwright() as p:
        browser = p.chromium.launch(args=["--use-angle=metal"] if sys.platform == "darwin" else [])
        page = browser.new_page(viewport={"width": 1440, "height": 1000}, device_scale_factor=2, reduced_motion="no-preference")
        page.goto(f"http://127.0.0.1:{server.server_port}/products/evo-av.html")
        page.add_style_tag(content="html,body,section,.hero,.hero *,.section.band{background:none!important}.header,.secbar,.ef3d-poster{visibility:hidden!important}")
        for name in sys.argv[1:] or SCENES:
            width, wait, press = SCENES[name]
            fig = f'[data-ef3d="evo-{name}"]'
            page.locator(fig).evaluate("e => e.scrollIntoView({ block: 'center', behavior: 'instant' })")
            page.wait_for_selector(f"{fig}.is-ready", timeout=30000)
            if press:
                page.locator(f"{fig} {press}").evaluate("b => b.click()")
            page.wait_for_timeout(wait * 1000)
            shot = Image.open(io.BytesIO(page.locator(f"{fig} .ef3d-stage").screenshot(omit_background=True))).convert("RGBA")
            shot = shot.resize((width, round(width * shot.height / shot.width)), Image.LANCZOS)
            shot.save(OUT / f"{name}.webp", quality=84, method=6)
            print(name, shot.size, f"{(OUT / f'{name}.webp').stat().st_size // 1024} KB")
        browser.close()
    server.shutdown()


if __name__ == "__main__":
    main()
