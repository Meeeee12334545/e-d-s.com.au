// Beside the overview: where E-Flow 3 lives, at a glance. The sewer and
// manhole cut away from above and to one side, E-Flow 3 at the pipe obvert
// with its radar pair reading the water, and the cable up the shaft to the
// logger. Quiet: normal flow, nothing changing over.

export default async function overview(K, fig) {
  const { THREE, V } = K;
  const stage = fig.querySelector(".ef3d-stage");
  const words = JSON.parse(fig.dataset.tags || "{}");
  const scene = new THREE.Scene();
  const S = K.sewer({ L: 1.25, sx: 0.5, G: 1.3, D: 1.05, joint: -0.82, level: 0.24 });
  scene.add(S.group);
  K.light(scene, { at: [-2.4, 5.6, 4.4], span: 2.2, target: [0, 0.2, -0.5], key: 2.6 });
  K.floorShadow(scene, 2.5, 1.05, S.bottom, 0, -0.52);
  S.show(1, 0);

  const v = K.view(fig, stage, {
    scene, target: [0.02, 0.28, -0.48], yaw: -0.62, pitch: 0.34, frame: 3.2, fov: 26,
    limits: { yaw: [-1.15, 0.6], pitch: [0.08, 0.75], zoom: [1, 2.4] },
    update: (dt, t) => S.update(t),
  });
  // the sensor's name sits above the crown, its place in small type beneath
  const tag = document.createElement("span"); tag.className = "ef3d-tag ef3d-name r";
  tag.innerHTML = `<b>${words.sensor || "E-Flow 3"}</b><small>${words.where || "sensor at the pipe obvert"}</small>`;
  v.label(tag, () => S.sensor.group, { offset: [-18, -34] });
  const p = V();
  v.label(words.radar || "Dual radar", () => p.set(S.sensorX - 0.3, S.surfaceY() + 0.04, -0.02), { offset: [-10, 12] }).el.classList.add("r");
  v.label(words.logger || "Data logger", () => S.logger, { offset: [22, -4] });
  await K.reveal(fig, [v]);
}
