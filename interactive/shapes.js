// 3D pieces for the interactive view: soft protein subunits, a DNA helix and a small-molecule ring.
import * as THREE from './vendor/three.module.min.js';
export { THREE };

function random(seed) {
  let s = seed;
  return () => (s = (s * 16807) % 2147483647) / 2147483647;
}

const solid = (color, more = {}) => new THREE.MeshStandardMaterial({ color, roughness: 0.42, metalness: 0.05, ...more });

function mesh(geometry, material, x = 0, y = 0, z = 0) {
  const m = new THREE.Mesh(geometry, material);
  m.position.set(x, y, z);
  return m;
}

function tube(points, radius, material, segments = 60, sides = 12) { // with rounded ends
  const t = new THREE.Mesh(new THREE.TubeGeometry(new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p))), segments, radius, sides), material), cap = new THREE.SphereGeometry(radius, 16, 12);
  t.add(mesh(cap, material, ...points[0]), mesh(cap, material, ...points.at(-1)));
  return t;
}

const smin = (a, b, k) => { const h = Math.max(k - Math.abs(a - b), 0) / k; return Math.min(a, b) - h * h * k * 0.25; };

// One subunit: a handful of balls melted together, like a molecular surface.
export function blob({ r = 1, seed = 1, bumps = 16, size = 0.42, melt = 0.16, stretch = [1, 1, 1], deep, mid, light, detail = 1 }) {
  const rnd = random(seed * 7919 + 13), balls = [[0, 0, 0, r * 0.74]], turn = rnd() * 6.283;
  for (let i = 0; i < bumps; i++) {
    const y = 1 - (i + 0.5) / bumps * 2 + (rnd() - 0.5) * 0.16, a = i * 2.39996 + turn + (rnd() - 0.5) * 0.5, q = Math.sqrt(Math.max(0, 1 - y * y)), s = r * size * (0.72 + rnd() * 0.56), out = r * (1.02 + (rnd() - 0.5) * 0.14) - s;
    balls.push([Math.cos(a) * q * out, y * out, Math.sin(a) * q * out, s]);
  }
  const k = r * melt, field = (x, y, z) => { let d = 9; for (const b of balls) d = smin(d, Math.hypot(x - b[0], y - b[1], z - b[2]) - b[3], k); return d; };
  const g = new THREE.SphereGeometry(1, Math.round(120 * detail), Math.round(84 * detail)), p = g.attributes.position, n = g.attributes.normal, reach = new Float32Array(p.count), e = 0.012 * r;
  let lo = 9, hi = 0;
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i), y = p.getY(i), z = p.getZ(i); let t = r * 1.35;
    for (let j = 0; j < 40; j++) { const d = field(x * t, y * t, z * t); if (d < 0.0015 * r) break; t -= d * 0.92; }
    const X = x * t, Y = y * t, Z = z * t, nx = field(X + e, Y, Z) - field(X - e, Y, Z), ny = field(X, Y + e, Z) - field(X, Y - e, Z), nz = field(X, Y, Z + e) - field(X, Y, Z - e);
    p.setXYZ(i, X * stretch[0], Y * stretch[1], Z * stretch[2]);
    const a = nx / stretch[0], b = ny / stretch[1], c = nz / stretch[2], l = Math.hypot(a, b, c) || 1; n.setXYZ(i, a / l, b / l, c / l);
    reach[i] = t; lo = Math.min(lo, t); hi = Math.max(hi, t);
  }
  const col = new Float32Array(p.count * 3), D = new THREE.Color(deep), M = new THREE.Color(mid), L = new THREE.Color(light), c = new THREE.Color();
  for (let i = 0; i < p.count; i++) {
    const h = (reach[i] - lo) / (hi - lo), up = p.getY(i) / r * 0.3 + p.getX(i) / r * -0.12 + 0.5, v = Math.min(1, Math.max(0, h * 0.62 + up * 0.62 - 0.12));
    v < 0.5 ? c.lerpColors(D, M, v * 2) : c.lerpColors(M, L, v * 2 - 1); c.toArray(col, i * 3);
  }
  g.setAttribute('color', new THREE.BufferAttribute(col, 3)); return g;
}

// Frosted (see = 0..1): things behind it show through, softened.
export const skin = (see = 0, more = {}) => new THREE.MeshPhysicalMaterial({
  vertexColors: true, roughness: 0.56, metalness: 0, transmission: see, thickness: see ? 1.1 : 0, ior: 1.22, envMapIntensity: 0.4,
  sheen: 0.6, sheenRoughness: 0.5, sheenColor: new THREE.Color('#fff4f4'), emissive: new THREE.Color('#ff9fc0'), emissiveIntensity: 0, userData: { glow: 0.16 }, ...more,
});

// Helix lying along the y axis, with base pairs that almost meet.
export function helix({ length = 6, radius = 0.8, turns = 1.5, thick = 0.17, gap = 2.5, colors, perTurn = 8 }) {
  const group = new THREE.Group(), mats = colors.map(c => solid(c, { roughness: 0.38, envMapIntensity: 0.6, emissive: new THREE.Color(c), emissiveIntensity: 0, userData: { glow: 0.3 } }));
  const at = (t, side) => new THREE.Vector3(Math.cos(t * turns * 6.283 + side) * radius, (t - 0.5) * length, Math.sin(t * turns * 6.283 + side) * radius);
  for (const [i, side] of [0, gap].entries()) group.add(tube(Array.from({ length: Math.round(turns * 14) + 21 }, (_, k, n = Math.round(turns * 14) + 20) => at(k / n, side).toArray()), thick, mats[i], Math.round(turns * 60) + 100, 18));
  const n = Math.round(turns * perTurn), up = new THREE.Vector3(0, 1, 0);
  for (let k = 0; k < n; k++) {
    const t = (k + 0.5) / n, a = at(t, 0), b = at(t, gap), dir = b.clone().sub(a), len = dir.length(), bar = len * 0.44; dir.normalize();
    for (const [from, s, m] of [[a, 1, mats[2]], [b, -1, mats[3]]]) {
      const c = new THREE.Mesh(new THREE.CapsuleGeometry(thick * 0.56, bar, 6, 14), m);
      c.position.copy(from).addScaledVector(dir, s * bar / 2); c.quaternion.setFromUnitVectors(up, dir); group.add(c);
    }
  }
  group.traverse(o => { o.castShadow = o.receiveShadow = !!o.isMesh; });
  group.userData.materials = mats; return group;
}

// A six-membered ring with a short tail: the small molecule.
export function ligand(color, r = 0.42, thick = 0.1) {
  const g = new THREE.Group(), m = solid(color, { roughness: 0.3, emissive: new THREE.Color(color), emissiveIntensity: 0.12, userData: { glow: 0.55, rest: 0.12 } }), up = new THREE.Vector3(0, 1, 0);
  const pt = i => new THREE.Vector3(Math.cos(i * Math.PI / 3 + 0.5236) * r, Math.sin(i * Math.PI / 3 + 0.5236) * r, 0);
  const stick = (a, b) => { const d = b.clone().sub(a), c = new THREE.Mesh(new THREE.CapsuleGeometry(thick, d.length(), 8, 16), m); c.position.lerpVectors(a, b, 0.5); c.quaternion.setFromUnitVectors(up, d.normalize()); c.castShadow = true; g.add(c); };
  for (let i = 0; i < 6; i++) stick(pt(i), pt(i + 1));
  const end = new THREE.Vector3(0, -r * 1.95, 0); stick(pt(4), end); stick(end, new THREE.Vector3(r * 0.8, -r * 2.45, 0));
  g.userData.material = m; return g;
}

export function backdrop(...stops) { // [offset, colour] from top to bottom, on a slight slant
  const c = document.createElement('canvas'); c.width = c.height = 512; const g = c.getContext('2d'), l = g.createLinearGradient(330, 0, 180, 512);
  stops.forEach(([o, k]) => l.addColorStop(o, k)); g.fillStyle = l; g.fillRect(0, 0, 512, 512);
  const t = new THREE.CanvasTexture(c); t.colorSpace = THREE.SRGBColorSpace; return t;
}
// Soft light from all around, so the shadows stay pale.
export const softbox = (sky, ground, k) => new THREE.HemisphereLight(sky, ground, k);
export const unseen = (r) => mesh(new THREE.SphereGeometry(r, 16, 12), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0, depthWrite: false }));
export const ease = (from, to, dt, still) => still ? to : from + (to - from) * (1 - Math.pow(0.012, dt));
