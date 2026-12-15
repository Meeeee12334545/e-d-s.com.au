// The hero: the sewer cut away on the light hero band, through a storm that
// loops. Normal flow, with the radar pair reading the surface; the pipe
// fills, the water rises up the manhole and the ultrasonic pair and the
// pressure port take over; the storm drains and the radar takes over again.
// The chips under it say which pair is measuring.

export default async function hero(K, fig) {
  const { THREE } = K;
  const stage = fig.querySelector(".ef3d-stage");
  const scene = new THREE.Scene();
  const S = K.sewer({ L: 1.3, sx: 0.5, G: 1.3, D: 1.05, joint: -0.85, level: 0.2 });
  scene.add(S.group);
  K.light(scene, { at: [-2.6, 5.4, 4.2], span: 2.2, target: [0, 0.2, -0.5], key: 2.6 });
  K.floorShadow(scene, 2.6, 1.05, S.bottom, 0, -0.52);

  // a storm every 18 s: dry weather, a quick rise to a surcharge up the
  // manhole, a slower fall (the level is the water's depth above the invert)
  const LOOP = 18, base = 0.2, peak = 0.95;
  const level = (t) => {
    const u = (t % LOOP) / LOOP;
    if (u < 0.22) return base;
    const s = (u - 0.22) / 0.78;   // rise for the first third, fall for the rest
    const k = s < 0.33 ? THREE.MathUtils.smootherstep(s, 0, 0.33) : 1 - THREE.MathUtils.smootherstep(s, 0.45, 1);
    return base + (peak - base) * k;
  };
  let pair = "radar", rOn = 1, sOn = 0;
  const v = K.view(fig, stage, {
    scene, target: [-0.02, 0.2, -0.5], yaw: -0.5, pitch: 0.3, frame: 3.3, fov: 26,
    limits: { yaw: [-1.1, 0.7], pitch: [0.06, 0.75], zoom: [1, 2.4] },
    update: (dt, t) => {
      const h = level(t);
      S.setLevel(h);
      // the sensor's own rule: radar while the faces are clear, a little
      // hysteresis so it doesn't flicker at the boundary
      const yw = S.surfaceY(), face = S.Ri - 0.06;
      if (pair === "radar" && yw > face) pair = "us";
      else if (pair === "us" && yw < face - 0.02) pair = "radar";
      const k = 1 - Math.exp(-dt * 4);
      rOn += ((pair === "radar" ? 1 : 0) - rOn) * k;
      sOn += ((pair === "us" ? 1 : 0) - sOn) * k;
      S.show(rOn, sOn);
      S.update(t);
      if (fig.dataset.pair !== pair) fig.dataset.pair = pair;
    },
  });
  await K.reveal(fig, [v]);
}
