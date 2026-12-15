// "Above the surface by radar. Below it by ultrasonic and pressure." The same
// sewer twice, cut away: in normal flow with the radar pair reading the
// surface, and surcharged with the ultrasonic pair and the pressure port
// reading the water. Turning either view turns both.

export default async function modes(K, fig) {
  const { THREE, V } = K;
  const words = JSON.parse(fig.dataset.tags || "{}");
  const make = (stage, surcharged) => {
    const scene = new THREE.Scene();
    const S = K.sewer({ L: 1.4, sx: 0.58, G: 1.28, D: 1.05, joint: -0.85, level: surcharged ? 0.8 : 0.22, logger: true });
    scene.add(S.group);
    K.light(scene, { at: [-2.6, 5, 4.2], span: 2.2, target: [0, 0.2, -0.5] });
    K.floorShadow(scene, 2.8, 1.05, S.bottom, 0, -0.52);
    S.show(surcharged ? 0 : 1, surcharged ? 1 : 0);
    const v = K.view(fig, stage, {
      scene, target: [-0.06, 0.2, -0.5], yaw: -0.4, pitch: 0.24, frame: 3.75, fov: 26,
      limits: { yaw: [-1.05, 0.75], pitch: [0.04, 0.7], zoom: [1, 2.6] },
      update: (dt, t) => S.update(t),
    });
    // the pins and labels
    // pins ride on what each sensor sends out, where they have room
    const pin = (n, pair, at, offset) => { const el = document.createElement("span"); el.className = `ef3d-pin ${pair}`; el.textContent = n; v.label(el, at, { offset }); };
    const along = (k, f) => { const p = V(), d = V(); return () => { S.sensor.group.updateMatrixWorld(); p.copy(K.SENSOR_AIM[k].at); S.sensor.group.localToWorld(p); d.copy(K.SENSOR_AIM[k].dir).transformDirection(S.sensor.group.matrixWorld); return p.addScaledVector(d, f()); }; };
    const yw = () => S.surfaceY();
    if (!surcharged) {
      const drop = (k) => () => (yw() - (S.sensor.group.position.y - 2 * K.SENSOR_SCALE)) / -0.762;
      pin(1, "radar", along("vel", () => drop("vel")() * 0.62), [-16, -6]);
      pin(2, "radar", along("dep", () => (S.sensor.group.position.y - 2 * K.SENSOR_SCALE - yw()) * 0.5), [16, 2]);
      const at = V(); v.label(words.surface || "Surface velocity", () => at.set(S.sensorX - 0.27, yw(), -0.03), { offset: [-30, -2] }).el.classList.add("r");
      v.label(words.flow ? `${words.flow} →` : "Flow →", V(-0.62, -0.24, 0), { offset: [0, 10] }).el.classList.add("c");
    } else {
      pin(3, "us", along("us", () => 0.4));
      pin(4, "us", along("pr", () => 0.09));
      const sb = v.label(document.createElement("span"), V(S.sensorX - 0.02, S.Ri - 0.005, 0), { offset: [-16, -26] });
      sb.el.className = "ef3d-tag r"; sb.el.innerHTML = `<i class="off"></i>${words.standby || "Radar standing by"}`;
      // the head of water over the pressure port, measured in the shaft
      const port = V(); S.group.updateMatrixWorld(true);
      S.sensor.group.localToWorld(port.copy(K.SENSOR_AIM.pr.at));
      const x = S.sx + 0.12, z = 0.03, top = yw();   // drawn just in front of the cut, as an annotation
      const mat = new THREE.MeshBasicMaterial({ color: K.COLOURS.sonic, toneMapped: false });
      const rod = new THREE.Mesh(new THREE.CylinderGeometry(0.0035, 0.0035, top - port.y - 0.04, 10), mat); rod.position.set(x, (top + port.y) / 2, z);
      const tipA = new THREE.Mesh(new THREE.ConeGeometry(0.014, 0.035, 16), mat); tipA.position.set(x, top - 0.018, z);
      const tipB = tipA.clone(); tipB.rotation.x = Math.PI; tipB.position.y = port.y + 0.018;
      const ext = new THREE.Mesh(new THREE.BoxGeometry(x - port.x + 0.03, 0.003, 0.003), mat); ext.position.set((x + port.x) / 2, port.y, z);
      S.group.add(rod, tipA, tipB, ext);
      v.label(words.head || "Pressure head", V(x, (top + port.y) / 2, z), { offset: [12, 0] });
      v.label(words.flow ? `${words.flow} →` : "Flow →", V(-1.05, -0.12, 0)).el.classList.add("c");
    }
    v.label(words.logger || "Logger", () => S.logger, { offset: [18, -4] });
    return v;
  };
  const stages = [...fig.querySelectorAll(".ef3d-stage")];
  const views = [make(stages[0], false), make(stages[1], true)];
  // turned together: whichever was touched last leads
  let lead = views[0];
  views.forEach((v) => v.stage.addEventListener("pointerdown", () => { lead = v; }, true));
  views.forEach((v) => v.stage.addEventListener("keydown", () => { lead = v; }, true));
  for (const v of views) v.pre = (dt, view) => { if (view !== lead) { view.yaw = lead.yaw; view.pitch = lead.pitch; view.zoom = lead.zoom; } };
  await K.reveal(fig, views);
}
