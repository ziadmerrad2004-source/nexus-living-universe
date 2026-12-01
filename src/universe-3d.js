import * as THREE from "three";
import { OrbitControls } from "three/addons/controls/OrbitControls.js";

const hash = (value) => {
  let h = 2166136261;
  for (let i = 0; i < String(value).length; i++) h = Math.imul(h ^ String(value).charCodeAt(i), 16777619);
  return h >>> 0;
};
const seeded = (seed) => () => {
  seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
  return seed / 4294967296;
};
const spectral = { blue:"#8ecbff", blue_white:"#c9e6ff", white:"#e9efff", yellow:"#f2d5a0", gold:"#ffd477", orange:"#f3a66f", red:"#ef7777", pink:"#f0a6c7", violet:"#c7a0ff" };

function spiralGalaxy(scene, position, scale, tint, seed, arms = 4, count = 1800) {
  const rand = seeded(seed);
  const positions = new Float32Array(count * 3);
  const colors = new Float32Array(count * 3);
  const base = new THREE.Color(tint);
  for (let i = 0; i < count; i++) {
    const arm = i % arms;
    const radius = Math.pow(rand(), .72) * scale;
    const angle = arm * Math.PI * 2 / arms + radius * 1.75 + (rand() - .5) * .58;
    const spread = (1 - radius / scale) * .16 + .025;
    positions[i * 3] = Math.cos(angle) * radius + (rand() - .5) * spread;
    positions[i * 3 + 1] = (rand() - .5) * spread * .72;
    positions[i * 3 + 2] = Math.sin(angle) * radius + (rand() - .5) * spread;
    const c = base.clone().lerp(new THREE.Color("#fff0d7"), Math.pow(1 - radius / scale, 2) * .72);
    const brightness = .42 + rand() * .58;
    colors[i * 3] = c.r * brightness;
    colors[i * 3 + 1] = c.g * brightness;
    colors[i * 3 + 2] = c.b * brightness;
  }
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("color", new THREE.BufferAttribute(colors, 3));
  const points = new THREE.Points(geometry, new THREE.PointsMaterial({
    size: .035 * Math.max(.6, scale / 5), vertexColors: true, transparent: true,
    opacity: .86, depthWrite: false, sizeAttenuation: true, blending: THREE.AdditiveBlending
  }));
  points.position.copy(position);
  scene.add(points);

  const core = new THREE.Mesh(
    new THREE.SphereGeometry(scale * .105, 24, 24),
    new THREE.MeshBasicMaterial({ color: "#fff0d5", transparent: true, opacity: .92 })
  );
  core.position.copy(position);
  scene.add(core);
  const glow = new THREE.PointLight(tint, 2.4, scale * 2.8);
  glow.position.copy(position);
  scene.add(glow);
  return points;
}

export function mountUniverse(canvas, stars, onSelect) {
  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true, powerPreference: "high-performance" });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 1.7));
  renderer.setSize(canvas.clientWidth || 640, canvas.clientHeight || 420, false);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;

  const scene = new THREE.Scene();
  scene.fog = new THREE.FogExp2("#070b19", .012);
  const camera = new THREE.PerspectiveCamera(48, (canvas.clientWidth || 640) / (canvas.clientHeight || 420), .1, 180);
  camera.position.set(0, 8.5, 19);
  const controls = new OrbitControls(camera, renderer.domElement);
  controls.enableDamping = true;
  controls.dampingFactor = .055;
  controls.enablePan = true;
  controls.minDistance = 5;
  controls.maxDistance = 42;
  controls.autoRotate = true;
  controls.autoRotateSpeed = .22;
  controls.target.set(0, 0, 0);

  scene.add(new THREE.AmbientLight("#9aa9ff", .48));
  const key = new THREE.PointLight("#c7d2ff", 3.2, 45);
  key.position.set(2, 7, 8);
  scene.add(key);

  // Deep star field: multiple depth layers create restrained parallax as the camera moves.
  for (const [amount, radius, size, opacity, seed] of [[2200, 85, .075, .7, 101], [1100, 52, .11, .82, 207], [420, 28, .15, .95, 319]]) {
    const rand = seeded(seed), positions = new Float32Array(amount * 3);
    for (let i = 0; i < amount; i++) {
      const theta = rand() * Math.PI * 2, u = rand() * 2 - 1, r = radius * (.45 + rand() * .55);
      const k = Math.sqrt(1 - u * u);
      positions[i * 3] = r * k * Math.cos(theta);
      positions[i * 3 + 1] = r * u;
      positions[i * 3 + 2] = r * k * Math.sin(theta);
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({ color: "#dbe4ff", size, transparent: true, opacity, depthWrite: false })));
  }

  // Main interactive galaxy plus three distant, slowly rotating background galaxies.
  const mainGalaxy = new THREE.Group();
  scene.add(mainGalaxy);
  spiralGalaxy(mainGalaxy, new THREE.Vector3(0, 0, 0), 6.2, "#9a9ff0", 260927, 4, 4200);
  for (let i = 0; i < 3; i++) {
    const g = new THREE.Group();
    g.position.set([-15, 14, 10][i], [7, -5, 9][i], [-19, -24, -28][i]);
    g.rotation.set(.45 + i * .34, .6 + i, .25 * i);
    const distantTint = ["#8b9cdb", "#c1a0cb", "#91b8b5"][i];
    spiralGalaxy(g, new THREE.Vector3(), [2.2, 1.55, 2.7][i], distantTint, 600 + i * 41, i === 1 ? 3 : 4, 900);
    scene.add(g);
    g.userData.backgroundGalaxy = true;
  }

  // Nebula wisps are low-opacity volumetric-looking particle clouds, not UI overlays.
  for (let n = 0; n < 3; n++) {
    const rand = seeded(700 + n), count = 650, positions = new Float32Array(count * 3);
    for (let i = 0; i < count; i++) {
      const a = rand() * Math.PI * 2, r = 3 + rand() * 13;
      positions[i * 3] = Math.cos(a) * r + (n - 1) * 8;
      positions[i * 3 + 1] = (rand() - .5) * 5;
      positions[i * 3 + 2] = Math.sin(a) * r - 8;
    }
    const geo = new THREE.BufferGeometry();
    geo.setAttribute("position", new THREE.BufferAttribute(positions, 3));
    scene.add(new THREE.Points(geo, new THREE.PointsMaterial({
      color: ["#635aaf", "#416f91", "#865a91"][n], size: .19, transparent: true,
      opacity: .095, depthWrite: false, blending: THREE.AdditiveBlending
    })));
  }

  // Each real database star gets a deterministic position and a clickable luminous body.
  const interactive = [];
  const palette = spectral;
  const ordered = [...stars].slice(0, 120);
  ordered.forEach((star, index) => {
    const rand = seeded(hash(star.id));
    const angle = index * 2.399963 + rand() * .24;
    const radius = 2.2 + Math.sqrt(index + 1) * .43;
    const group = new THREE.Group();
    group.position.set(Math.cos(angle) * radius, (rand() - .5) * 1.2, Math.sin(angle) * radius);
    const color = new THREE.Color(palette[star.metadata?.spectral_type] || palette.white);
    const body = new THREE.Mesh(
      new THREE.SphereGeometry(.105 + rand() * .075, 16, 16),
      new THREE.MeshStandardMaterial({ color, emissive: color, emissiveIntensity: 2.1, roughness: .35, metalness: .08 })
    );
    const halo = new THREE.Mesh(
      new THREE.SphereGeometry(.23, 12, 12),
      new THREE.MeshBasicMaterial({ color, transparent: true, opacity: .12, side: THREE.BackSide, depthWrite: false })
    );
    group.add(body, halo);
    group.userData.star = star;
    mainGalaxy.add(group);
    interactive.push(body, halo);
  });

  const raycaster = new THREE.Raycaster();
  raycaster.params.Points.threshold = .15;
  const pointer = new THREE.Vector2();
  const click = (event) => {
    const rect = canvas.getBoundingClientRect();
    pointer.x = ((event.clientX - rect.left) / rect.width) * 2 - 1;
    pointer.y = -((event.clientY - rect.top) / rect.height) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hit = raycaster.intersectObjects(interactive, false)[0];
    if (hit) {
      const star = hit.object.parent.userData.star;
      if (star) onSelect?.(star.id);
    }
  };
  canvas.addEventListener("click", click);

  let raf = 0, disposed = false;
  const clock = new THREE.Clock();
  const resize = () => {
    if (disposed) return;
    const w = canvas.clientWidth, h = canvas.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  };
  const observer = new ResizeObserver(resize);
  observer.observe(canvas);
  const animate = () => {
    if (disposed) return;
    raf = requestAnimationFrame(animate);
    const delta = Math.min(clock.getDelta(), .05);
    mainGalaxy.rotation.y += delta * .012;
    scene.children.forEach((child) => {
      if (child.userData.backgroundGalaxy) child.rotation.y += delta * .004;
    });
    controls.update();
    renderer.render(scene, camera);
  };
  animate();

  return {
    zoomIn: () => { camera.position.multiplyScalar(.82); controls.update(); },
    zoomOut: () => { camera.position.multiplyScalar(1.22); controls.update(); },
    reset: () => { camera.position.set(0, 8.5, 19); controls.target.set(0, 0, 0); controls.update(); },
    focus: (id) => {
      const item = mainGalaxy.children.find((child) => child.userData.star?.id === id);
      if (!item) return;
      const target = item.position.clone();
      controls.target.copy(target);
      camera.position.copy(target.clone().add(new THREE.Vector3(0, 3.8, 7.5)));
      controls.update();
    },
    dispose: () => {
      disposed = true;
      cancelAnimationFrame(raf);
      observer.disconnect();
      canvas.removeEventListener("click", click);
      controls.dispose();
      scene.traverse((obj) => {
        obj.geometry?.dispose?.();
        if (Array.isArray(obj.material)) obj.material.forEach((m) => m.dispose());
        else obj.material?.dispose?.();
      });
      renderer.dispose();
    }
  };
}
