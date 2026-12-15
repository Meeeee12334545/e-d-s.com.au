// "Fill the pipe. Watch it change over." The demo's drawing becomes a 3D
// sewer that follows the demo (widgets.js keeps the level, the storm, the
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
  const S = K.sewer({ L: 2.0, sx: 0.72, G: 2.15, D: 1.3, joint: -1.15, level: 0.2 });
  scene.add(S.group);
  const H3 = S.yS - 0.12 + S.Ri;            // the model's own top level, just under the cover slab
  const to3 = (h) => (h <= D ? h : D + ((h - D) * (H3 - D)) / (TOP - D));
  K.light(scene, { at: [-3, 6, 4.5], span: 3, target: [0, 0.4, -0.6] });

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
    scene, target: [-0.25, 0.08, -0.3], yaw: -0.36, pitch: 0.22, frame: 3.0, fov: 28,
    limits: { yaw: [-1.0, 0.8], pitch: [0.03, 0.7], zoom: [1, 2.4] },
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
    view.frame += (THREE.MathUtils.lerp(3.0, 4.4, k) - view.frame) * e;
    view.target.x += (THREE.MathUtils.lerp(-0.25, 0.2, k) - view.target.x) * e;
    view.target.y += (THREE.MathUtils.lerp(0.08, 0.62, k) - view.target.y) * e;
  };

  // labels: which pair is measuring, the sensor, the logger and the head
  const mode = document.createElement("span"); mode.className = "ef3d-mode";
  stage.append(mode);
  let last = "";
  v.onFrame = () => {
    const now = pair === "radar" ? "radar" : "us";
    if (now !== last) { last = now; mode.innerHTML = `<i class="${now}"></i>${now === "radar" ? words.radar : words.sonic}`; mode.dataset.pair = now; }
  };
  v.label("E-Flow 3", () => S.sensor.group, { offset: [-14, -26], when: () => !head.visible || stage.clientWidth > 600 }).el.classList.add("r");
  v.label("Logger", () => S.logger, { offset: [20, -8] });
  const hl = v.label(document.createElement("span"), () => V(hx, (S.surfaceY() + port.y) / 2, hz), { offset: [-12, 0], when: () => head.visible });
  hl.el.className = "ef3d-tag mono r";
  const hv = svg.querySelector("#ef-head-v");
  const tickHead = () => { hl.el.textContent = `${hv?.textContent || ""} head`; };
  svg.addEventListener("ef-level", tickHead);

  await K.reveal(fig, [v]);
}
