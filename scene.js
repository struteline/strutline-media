import * as THREE from "three";

/** Interactive 3D hero: a rotating tower of struts, floating geometry and drifting particles. */
export function initHeroScene(canvas) {
  const reduce = matchMedia("(prefers-reduced-motion: reduce)").matches;
  const mobile = innerWidth < 768;
  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({ canvas, antialias: !mobile, alpha: true, powerPreference: "high-performance" });
  } catch (e) {
    canvas.classList.add("no-webgl");
    return;
  }
  renderer.setPixelRatio(Math.min(devicePixelRatio, mobile ? 1.5 : 2));

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100);
  camera.position.set(0, 0.4, 10);

  scene.add(new THREE.AmbientLight(0x6a8cff, 0.55));
  const key = new THREE.PointLight(0x2f7bff, 90, 40); key.position.set(4, 4, 6); scene.add(key);
  const rim = new THREE.PointLight(0x9cc0ff, 45, 40); rim.position.set(-6, -2, 3); scene.add(rim);

  const edgeMat = new THREE.LineBasicMaterial({ color: 0x4f9bff, transparent: true, opacity: 0.85 });
  const solidMat = new THREE.MeshStandardMaterial({ color: 0x0e1a33, metalness: 0.85, roughness: 0.28, transparent: true, opacity: 0.92 });
  const glassMat = new THREE.MeshStandardMaterial({ color: 0x1b4fb8, metalness: 0.4, roughness: 0.15, transparent: true, opacity: 0.35 });

  const root = new THREE.Group();
  scene.add(root);

  // Tower of struts
  const tower = new THREE.Group();
  for (let i = 0; i < 8; i++) {
    const w = 2.3 - i * 0.2;
    const geo = new THREE.BoxGeometry(w, 0.5, w);
    const m = new THREE.Mesh(geo, solidMat);
    m.position.y = i * 0.7 - 2.4;
    m.rotation.y = i * 0.3;
    m.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
    tower.add(m);
  }
  const spire = new THREE.Mesh(new THREE.ConeGeometry(0.35, 1.4, 4), solidMat);
  spire.position.y = 3.6; spire.add(new THREE.LineSegments(new THREE.EdgesGeometry(spire.geometry), edgeMat));
  tower.add(spire);
  root.add(tower);

  // Floating geometry
  const shapes = [
    [new THREE.OctahedronGeometry(0.55), [-3.2, 1.6, 0.5]],
    [new THREE.IcosahedronGeometry(0.5), [3.4, -0.9, 1]],
    [new THREE.TorusGeometry(0.55, 0.12, 12, 40), [-2.8, -1.8, 1.2]],
    [new THREE.TetrahedronGeometry(0.5), [3.0, 2.2, -0.6]],
    [new THREE.BoxGeometry(0.7, 0.7, 0.7), [-1.2, 3.0, -1]],
    [new THREE.OctahedronGeometry(0.35), [1.6, -3.0, 0.8]],
  ].slice(0, mobile ? 4 : 6);
  const floaters = shapes.map(([geo, pos], i) => {
    const mesh = new THREE.Mesh(geo, i % 2 ? glassMat : solidMat);
    mesh.add(new THREE.LineSegments(new THREE.EdgesGeometry(geo), edgeMat));
    mesh.position.set(...pos);
    root.add(mesh);
    return { mesh, base: pos[1], speed: 0.4 + i * 0.12, phase: i * 1.3 };
  });

  // Particles
  const count = mobile ? 200 : 450;
  const arr = new Float32Array(count * 3);
  for (let i = 0; i < count; i++) {
    arr[i * 3] = (Math.random() - 0.5) * 22;
    arr[i * 3 + 1] = (Math.random() - 0.5) * 14;
    arr[i * 3 + 2] = (Math.random() - 0.5) * 12 - 2;
  }
  const pg = new THREE.BufferGeometry();
  pg.setAttribute("position", new THREE.BufferAttribute(arr, 3));
  const points = new THREE.Points(pg, new THREE.PointsMaterial({ color: 0x8fb5ff, size: 0.035, transparent: true, opacity: 0.7 }));
  scene.add(points);

  // Layout + resize
  const place = () => {
    const w = canvas.clientWidth || innerWidth, h = canvas.clientHeight || innerHeight;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    const wide = w > 900;
    root.position.x = wide ? 3.1 : 0;
    root.position.y = wide ? 0 : -1.2;
    root.scale.setScalar(wide ? 1 : 0.75);
  };
  place();
  new ResizeObserver(place).observe(canvas);

  // Mouse parallax
  const target = { x: 0, y: 0 }, cur = { x: 0, y: 0 };
  addEventListener("pointermove", (e) => {
    target.x = (e.clientX / innerWidth - 0.5) * 2;
    target.y = (e.clientY / innerHeight - 0.5) * 2;
  }, { passive: true });

  const clock = new THREE.Clock();
  let running = false, raf = 0;
  function frame() {
    const t = clock.getElapsedTime();
    cur.x += (target.x - cur.x) * 0.05;
    cur.y += (target.y - cur.y) * 0.05;
    root.rotation.y = t * 0.15 + cur.x * 0.5;
    root.rotation.x = cur.y * 0.18;
    tower.rotation.y = Math.sin(t * 0.3) * 0.15;
    floaters.forEach((f) => {
      f.mesh.rotation.x += 0.004 * f.speed; f.mesh.rotation.y += 0.006 * f.speed;
      f.mesh.position.y = f.base + Math.sin(t * f.speed + f.phase) * 0.3;
    });
    points.rotation.y = t * 0.012;
    camera.position.x = cur.x * 0.4; camera.position.y = 0.4 - cur.y * 0.3; camera.lookAt(0, 0, 0);
    renderer.render(scene, camera);
    if (running) raf = requestAnimationFrame(frame);
  }

  if (reduce) { frame(); return; } // single static frame

  const start = () => { if (!running) { running = true; clock.start(); raf = requestAnimationFrame(frame); } };
  const stop = () => { running = false; cancelAnimationFrame(raf); };
  new IntersectionObserver(([e]) => (e.isIntersecting ? start() : stop()), { threshold: 0.01 }).observe(canvas);
  document.addEventListener("visibilitychange", () => (document.hidden ? stop() : start()));
}
