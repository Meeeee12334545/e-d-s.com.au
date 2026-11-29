"""Pack the EVO AV's outer form for the 3D model on products/evo-av.html.

The parts are EDS's own CAD, in their assembled positions, from the nose kit's
reference folder on the Synology drive (EVO/Design Files/AVFS_nose_kit_v24_petg/
reference_do_not_print): the measured housing with its side panels
(sensor_v3_panels.stl), the front (AVFS_v24_petg_fitted.stl) and the acoustic
windows (AVFS_v24_rubber_plugs_fitted.stl). Only the outside goes to the site:
no mould, cradle, fixings or internals. The cable elbow and cable are drawn in
eflow-3d.js.

Each part is cut down to a face budget, its normals smoothed within a crease
angle (so the chamfers stay crisp and the curves stay round), turned into the
model's axes (x along the body, nose at -x; y up; z across) and written as one
small binary file:

  "EVO1", uint32 header length, JSON header, padding to 4 bytes, then for each
  part its positions (float32 xyz, mm), normals (int8 xyz) and indices (uint16
  or uint32), each padded to 4 bytes.

usage: python3 -I tools/evo_model.py [path/to/reference_do_not_print]
       (needs trimesh, numpy, scipy, networkx and fast_simplification)
writes src/assets/models/evo-av.bin
"""
import json
import struct
import sys
from pathlib import Path

import numpy as np
import trimesh

ROOT = Path(__file__).resolve().parent.parent
REF = Path.home() / "Library/CloudStorage/SynologyDrive-EDS/EDS Portal/Equipment/EDS/EVO/Design Files/AVFS_nose_kit_v24_petg/reference_do_not_print"
OUT = ROOT / "src/assets/models/evo-av.bin"
# name, file, face budget, crease angle in degrees
PARTS = [
    ("body", "sensor_v3_panels.stl", 12000, 32),
    ("front", "AVFS_v24_petg_fitted.stl", 26000, 40),
    ("windows", "AVFS_v24_rubber_plugs_fitted.stl", 7000, 40),
]


def pad4(b):
    return b + b"\0" * (-len(b) % 4)


def main():
    ref = Path(sys.argv[1]) if len(sys.argv) > 1 else REF
    header, blobs = {"unit": "mm", "parts": []}, []
    for name, file, budget, crease in PARTS:
        m = trimesh.load(ref / file, process=True)
        if len(m.faces) > budget:
            m = m.simplify_quadric_decimation(face_count=budget)
        # CAD axes: x downstream, y across, z up. Model axes: x, z up as y, -y as z
        m.vertices = np.c_[m.vertices[:, 0], m.vertices[:, 2], -m.vertices[:, 1]]
        m.fix_normals()
        s = trimesh.graph.smooth_shade(m, angle=np.radians(crease))
        v = s.vertices.astype("<f4")
        n = np.clip(np.round(s.vertex_normals * 127), -127, 127).astype("i1")
        i = s.faces.astype("<u2" if len(v) < 65536 else "<u4").ravel()
        blobs += [pad4(v.tobytes()), pad4(n.tobytes()), pad4(i.tobytes())]
        header["parts"].append({"name": name, "vertices": len(v), "indices": len(i), "index32": len(v) >= 65536})
        print(f"{name}: {len(s.faces)} faces, {len(v)} vertices")
    head = pad4(json.dumps(header, separators=(",", ":")).encode())
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_bytes(b"EVO1" + struct.pack("<I", len(head)) + head + b"".join(blobs))
    print(f"wrote {OUT.relative_to(ROOT)}, {OUT.stat().st_size // 1024} KB")


if __name__ == "__main__":
    main()
