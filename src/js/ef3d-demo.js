// "Fill the pipe. Watch it change over." The demo's drawing becomes a test
// rig: precast pipe and manhole standing on their own on a workshop floor, no
// ground round them, cut open with the near side left on at each end. It follows the demo (widgets.js keeps the level, the storm, the
// readings and the record, and tells this scene the level on #ef-svg with an
// "ef-level" event). The radar pair reads the surface while there is one;
// once the water reaches the sensor the ultrasonic pair and the pressure
// port take over. The camera follows the water: close on the sensor in
// normal flow, drawing back up the manhole as it surcharges.

export default async function demo(K, fig) {
  const { THREE, V } = K;
  const svg = fig.querySelector("#ef-svg"), stage = fig.querySelector(".ef3d-stage");
  if (!svg || !stage) return;
  const say = (sel, fallback) => svg.querySelector(sel)?.textContent.trim() || fallback;
  const words = { radar: say(".ef-radar .ef-tag", "Radar measuring"), sonic: say(".ef-uswrap .ef-tag", "Ultrasonic measuring") };

  // The demo's level runs from the invert to the top of a deep shaft (2.6 m);
  // the model's shaft is shallower, so a surcharge is drawn to its scale
  const D = 0.6, TOP = 2.6;
  const scene = new THREE.Scene();
  const L = 1.75, sx = 0.66;
  const S = K.sewer({ ground: "none", L, sx, G: 2.15, rings: 2, joint: -1.06, near: [[-L, -1.06], [sx + 0.61, L]], plug: true, damp: 0.15, dry: -0.22, level: 0.2, irons: 0.6 });
  scene.add(S.group);
  // the floor, only as the shadows on it; the pipe on timber gluts
  const floor = new THREE.Mesh(new THREE.PlaneGeometry(12, 8), new THREE.ShadowMaterial({ color: 0x12302c, opacity: 0.26 })); floor.rotation.x = -Math.PI / 2; floor.position.set(0, S.base, -0.5); floor.receiveShadow = true; scene.add(floor);
  K.floorShadow(scene, 3.5, 1.3, S.base + 0.006, 0, -0.1);
  const timber = K.tri("ef-cast", 3, { relief: 1.5, color: 0xb9a283, macro: 0.5, extra: "float gr = wn(vec2(vW.z * 3.0 + vW.x, vW.y * 90.0 + vW.x * 60.0)); diffuseColor.rgb *= 0.72 + 0.45 * gr;" });
  for (const x of [-1.45, -0.62, 1.5]) { K.mesh(new THREE.BoxGeometry(0.11, S.Ri + 0.065 < 0 ? 0.1 : -(S.base + S.Ro), 0.86), timber, scene).position.set(x, (S.base - S.Ro) / 2, 0); for (const z of [-0.2, 0.2]) { const w = K.mesh(new THREE.BoxGeometry(0.1, 0.07, 0.12), timber, scene); w.position.set(x, S.base + 0.165, z); w.rotation.x = -Math.sign(z) * 0.5; } }
  const H3 = S.yS - 0.12 + S.Ri;            // the model's own top level, just under the cover slab
  const to3 = (h) => (h <= D ? h : D + ((h - D) * (H3 - D)) / (TOP - D));
  K.light(scene, { at: [3.4, 6, 4.6], span: 3, target: [0, 0.5, -0.3], key: 2.7, hemi: 1.0, fill: 0.5 });

  let h = 0.2, shown = 0.2, pair = "radar", wet = false, rOn = 1, sOn = 0;
  svg.addEventListener("ef-level", (e) => { h = e.detail.h; pair = e.detail.pair; wet = e.detail.wet; });

  const port = V(), headMat = new THREE.MeshBasicMaterial({ color: K.COLOURS.sonic, toneMapped: false, transparent: true });
  const head = new THREE.Group(); scene.add(head);
  const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.004, 0.004, 1, 10), headMat);
  const tipT = new THREE.Mesh(new THREE.ConeGeometry(0.016, 0.04, 16), headMat), tipB = tipT.clone(); tipB.rotation.x = Math.PI;
  const ext = new THREE.Mesh(new THREE.BoxGeometry(1, 0.003, 0.003), headMat);
  head.add(rod, tipT, tipB, ext);
  const hx = S.sx + 0.16, hz = 0.04;

  const v = K.view(fig, stage, {
    scene, target: [0.0, 0.16, -0.1], yaw: 0.46, pitch: 0.2, frame: 3.1, fov: 28,
    limits: { yaw: [-0.8, 1.05], pitch: [0.03, 0.7], zoom: [1, 2.4] },
    update: (dt, t) => {
      shown += (to3(h) - shown) * (1 - Math.exp(-dt * 6));
      S.setLevel(shown);
      const k = 1 - Math.exp(-dt * 4);
      rOn += ((pair === "radar" ? 1 : 0) - rOn) * k;
      sOn += ((pair === "us" ? 1 : wet ? 0.35 : 0) - sOn) * k;
      S.show(rOn, sOn);
      S.update(t);
      // the head of water over the pressure port, once the pipe is full
      S.sensor.group.localToWorld(port.copy(K.SENSOR_AIM.pr.at));
      const top = S.surfaceY(), on = top > S.Ri + 0.02 ? Math.min(1, (top - S.Ri) / 0.08) : 0;
      head.visible = on > 0.01; headMat.opacity = on;
      if (head.visible) {
        const len = Math.max(0.02, top - port.y - 0.05);
        rod.scale.y = len; rod.position.set(hx, port.y + 0.025 + len / 2, hz);
        tipT.position.set(hx, top - 0.02, hz); tipB.position.set(hx, port.y + 0.02, hz);
        ext.scale.x = hx - port.x + 0.03; ext.position.set((hx + port.x) / 2, port.y, hz);
      }
    },
  });
  // the camera follows the water up the manhole, unless someone has moved it
  v.pre = (dt, view) => {
    if (view.touched()) return;
    const top = -S.Ri + shown, k = THREE.MathUtils.smoothstep(top, S.Ri - 0.05, S.Ri + 0.55);
    const e = 1 - Math.exp(-dt * 2.5);
    view.frame += (THREE.MathUtils.lerp(3.1, 4.9, k) - view.frame) * e;
    view.target.x += (THREE.MathUtils.lerp(0.0, 0.12, k) - view.target.x) * e;
    view.target.y += (THREE.MathUtils.lerp(0.16, 0.8, k) - view.target.y) * e;
  };

  // labels: which pair is measuring, the sensor, the logger and the head
  const mode = document.createElement("span"); mode.className = "ef3d-mode";
  stage.append(mode);
  let last = "";
  v.onFrame = () => {
    ll.offset[1] = stage.clientWidth < 520 ? 8 : 46;
    hl.offset = stage.clientWidth < 520 ? [24, 44] : [-12, 0];   // under the sensor where there's no room beside it
    const now = pair === "radar" ? "radar" : "us";
    if (now !== last) { last = now; mode.innerHTML = `<i class="${now}"></i>${now === "radar" ? words.radar : words.sonic}`; mode.dataset.pair = now; }
  };
  v.label("E-Flow 3", () => S.sensor.group, { offset: [-14, -26], }).el.classList.add("r");
  const ll = v.label("Logger", () => S.logger, { offset: [22, 46] });
  const hl = v.label(document.createElement("span"), () => V(hx, (S.surfaceY() + port.y) / 2, hz), { offset: [-12, 0], when: () => head.visible });
  hl.el.className = "ef3d-tag mono r";
  const hv = svg.querySelector("#ef-head-v");
  const tickHead = () => { hl.el.textContent = `${hv?.textContent || ""} head`; };
  svg.addEventListener("ef-level", tickHead);

  await K.reveal(fig, [v]);
}
