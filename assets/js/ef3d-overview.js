// Beside the overview: where E-Flow 3 lives, as someone standing in the
// manhole would see it. The mouth of the incoming sewer ahead, E-Flow 3 at
// the crown just inside it with its radar pair reading the water, its cable
// up the wall to the logger under the lid, and daylight from the
// opening overhead. Quiet: normal flow, nothing changing over.

export default async function overview(K, fig) {
  const { THREE, V, M } = K;
  const stage = fig.querySelector(".ef3d-stage");
  const words = JSON.parse(fig.dataset.tags || "{}");
  const scene = new THREE.Scene(); scene.background = new THREE.Color(0x0b0b09);
  const sx = 0.62, Rs = 0.6;   // the shaft is 2.3 m to the lid
  const S = K.bore({ sx, Rs, sensorX: -0.24, x0: -3.4, x1: 1.5, level: 0.17, joints: [-0.55, -1.75, -2.95], irons: 0.82, damp: 0.75, ringJoints: [0.98], measuring: { gain: 0.8 } });
  scene.add(S.group); S.show(1, 0);

  /* the cable out of the pipe, up the wall and into the logger */
  const at = (a, y, off = 0.012) => V(sx - (Rs - off) * Math.cos(a), y, (Rs - off) * Math.sin(a));   // a: round the wall from the pipe's mouth, towards +z
  // The logger hangs at the top of the manhole, under the lid: above this
  // view until someone looks up. The cable is clipped up the wall to it.
  const la = 0.42, ly = 2.3 - 0.32, back = V(-Math.cos(la), 0, Math.sin(la)), lp = at(la, ly, 0.108);
  const hawk = K.hawk(S.group, back); hawk.position.copy(lp);
  const conn = lp.clone().add(V(0.02, 0.05, -0.03)), g = S.gland, Ri = S.Ri;
  K.tube([g, V(g.x + 0.04, g.y + 0.008, 0.01), V(g.x + 0.08, Ri - 0.02, 0.03), V(-0.0, Ri - 0.014, 0.05), at(0.1, Ri + 0.012, 0.004), at(0.17, Ri + 0.05), at(0.26, Ri + 0.16), at(0.3, 0.6), at(0.3, 1.2), at(0.3, ly - 0.1), at(0.3, ly + 0.08, 0.03), conn.clone().add(V(-0.01, 0.07, -0.02)), conn.clone().add(V(0, 0.025, 0)), conn], 0.0055, M.cable, S.group);
  for (const [a, y] of [[0.19, Ri + 0.075], [0.275, 0.49], [0.3, 0.8], [0.3, 1.1], [0.3, 1.4], [0.3, ly - 0.2]]) K.tube([at(a - 0.035, y, 0.001), at(a - 0.032, y, 0.014), at(a + 0.032, y, 0.014), at(a + 0.035, y, 0.001)], 0.0034, M.steel, S.group).castShadow = false;
  const cableUp = at(0.3, 0.6);

  /* light: the sky through the opening, a torch beside the camera */
  scene.environment = K.env; scene.environmentIntensity = 0.2;
  scene.add(new THREE.HemisphereLight(0xdfe8ea, 0x5f5a4e, 1.2));
  const day = new THREE.SpotLight(0xf4f8ff, 46, 8, 0.44, 0.55, 1.6); day.position.set(sx + 0.42, 3.1, 0.26); day.target.position.set(sx - 0.5, 0.0, -0.08);
  day.castShadow = true; day.shadow.mapSize.set(2048, 2048); day.shadow.camera.near = 0.4; day.shadow.camera.far = 6; day.shadow.bias = -0.0004; day.shadow.normalBias = 0.006; day.shadow.radius = 5; day.shadow.autoUpdate = false; day.shadow.needsUpdate = true;
  const torch = new THREE.SpotLight(0xfff6ea, 6.2, 7, 0.6, 0.85, 1.5); torch.position.set(sx + 0.5, 0.42, 0.3); torch.target.position.set(-0.7, 0.0, 0);
  scene.add(day, day.target, torch, torch.target);

  const v = K.view(fig, stage, {
    scene, target: [0.0, 0.25, 0.06], yaw: 1.38, pitch: 0.06, frame: 1.74, fov: 56,
    limits: { yaw: [1.22, 1.64], pitch: [-0.02, 0.3], zoom: [1, 2] }, look: { aoRadius: 0.12, ao: 1.1, vignette: 0.42, grain: 0.035, dof: 0.006, focus: V(S.sensorX + 0.12, S.Ri - 0.05, 0) },
    update: (dt, t) => S.update(t),
  });
  S.water(v, 0.4);
  // the sensor's name, its place in small type beneath
  const tag = document.createElement("span"); tag.className = "ef3d-tag ef3d-name r";
  tag.innerHTML = `<b>${words.sensor || "E-Flow 3"}</b><small>${words.where || "sensor at the pipe obvert"}</small>`;
  v.label(tag, () => S.sensor.group, { offset: [-40, 12] });
  const p = V();
  v.label(words.radar || "Dual radar", () => p.set(S.sensorX - 0.2, S.surfaceY() + 0.08, -0.05), { offset: [26, 0] });
  v.label(words.logger || "Cable to the logger", () => cableUp, { offset: [40, 0] });
  await K.reveal(fig, [v]);
}
