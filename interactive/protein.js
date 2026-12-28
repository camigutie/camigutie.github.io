// One compact protein, its subunits packed together around a long strand of DNA.
import { THREE, blob, skin, helix, ligand, backdrop, softbox, unseen, ease } from './shapes.js';

const V = (...a) => new THREE.Vector3(...a);

// Each shade list runs from the creases to the raised parts.
const P = { sky: ['#cfe6fb', '#e9f3fd', '#fff3ee'], glow: '#fce8da', lift: 1.5, light: 0.62, dna: ['#a59acd', '#a59acd', '#a59acd', '#a59acd'], ligand: '#eda93c',
    rest: ['#dccff0', '#f0eafb', '#ffffff'], work: ['#ee9f70', '#f8c8a2', '#fef0e1'], community: ['#e98a80', '#f5b6ac', '#fde5de'], tag: { work: '#f5b78c', community: '#ef9f95' } };
const shades = ([deep, mid, light]) => ({ deep, mid, light });

export default function () {
  // Neighbouring lobes get slightly different versions of the same color.
  const vary = (list, k) => shades(list.map(c => new THREE.Color(c).offsetHSL([0, -0.012, 0.012, 0.006][k], 0, [0.012, -0.022, -0.012, 0.018][k]).getStyle()));
  const group = new THREE.Group(), items = {}, lobes = [], groups = { work: ['lek', 'hace', 'startup', 'uva'], community: ['women', 'interpret', 'gwc'] };
  let open = null;
  group.add(softbox('#ffffff', P.glow, P.lift));

  // The strand runs well past both edges of the view.
  const strand = helix({ length: 34, radius: 0.84, turns: 6.2, thick: 0.19, colors: P.dna }), tilt = new THREE.Group();
  tilt.add(strand); tilt.position.set(0, 0.15, -0.35); tilt.rotation.set(0.05, 0, -0.95); group.add(tilt);
  const grips = [5.4, -5.6].map(y => { const g = unseen(1); g.scale.set(1.15, 2.6, 1.15); g.position.y = y; tilt.add(g); return g; });
  items.drive = { kind: 'drive', anchor: V(5.1, 2.15, 0.4), pick: grips, materials: strand.userData.materials, focus: { target: [4.3, 3.0, -0.3], d: 8.2, yaw: 0.25, pitch: 0.1 } };

  const subunit = (id, at, r, look, parts, focus, label) => {
    const holder = new THREE.Group(), body = new THREE.Mesh(blob({ r, ...look }), skin(0.6)); holder.position.set(...at); holder.add(body); group.add(holder);
    const own = [body];
    parts.forEach(([kid, off, kr, tint], i) => {
      const m = new THREE.Mesh(blob({ r: kr, seed: look.seed + i + 3, bumps: 17, size: 0.4, melt: 0.16, ...tint }), skin(0.25)), rest = V(...off);
      m.position.copy(rest); holder.add(m); own.push(m);
      const spot = rest.clone().add(V(...at)), it = items[kid] = { kind: id, anchor: V(), pick: [m], materials: [m.material], focus: { target: [spot.x, spot.y, spot.z + 0.2], d: 6.2, yaw: off[0] * 0.14, pitch: 0.06 + off[1] * 0.08 } };
      lobes.push({ m, rest, id, it, at: V(...at), drop: kr * (kid === 'uva' ? 0.75 : 0.3), r: kr, k: 0 });
    });
    items[id] = { kind: id, anchor: V(...label), pick: own, materials: own.map(m => m.material), focus };
  };
  subunit('work', [-1.25, 1.0, 0.35], 1.95, { seed: 4, bumps: 28, size: 0.34, melt: 0.13, ...shades(P.work) }, [
    ['lek', [-0.85, 1.0, 0.95], 1.2, vary(P.work, 0)],
    ['hace', [0.95, 0.85, 1.0], 1.1, vary(P.work, 1)],
    ['startup', [-0.95, -0.75, 1.1], 1.08, vary(P.work, 2)],
    ['uva', [0.75, -0.8, 1.2], 1.12, vary(P.work, 3)],
  ], { target: [-1.2, 1.0, 0.9], d: 9.6, yaw: -0.1, pitch: 0.05 }, [-1.3, 1.05, 2.9]);
  subunit('community', [1.6, -1.35, 0.3], 1.75, { seed: 9, bumps: 26, size: 0.35, melt: 0.13, ...shades(P.community) }, [
    ['women', [-0.75, 0.35, 1.15], 1.06, vary(P.community, 0)],
    ['interpret', [0.8, 0.65, 0.95], 1.04, vary(P.community, 1)],
    ['gwc', [0.3, -0.95, 1.0], 1.08, vary(P.community, 2)],
  ], { target: [1.65, -1.3, 0.8], d: 8.8, yaw: 0.1, pitch: 0.04 }, [1.75, -1.35, 2.6]);

  // Pale neighbours fill the gaps, so the whole protein reads as one body.
  const stone = shades(P.rest);
  [[[1.0, 1.7, -1.0], 1.75, 21], [[-0.7, -1.7, -0.9], 1.75, 23], [[-2.6, 0.0, -0.9], 1.5, 25], [[2.7, 0.0, -1.0], 1.5, 27]].forEach(([at, r, seed]) => {
    const m = new THREE.Mesh(blob({ r, seed, bumps: 24, size: 0.36, melt: 0.13, ...stone }), skin(0)); m.position.set(...at); group.add(m);
  });

  // The small molecule in its pocket.
  const pocket = new THREE.Mesh(blob({ r: 1.3, seed: 31, bumps: 18, size: 0.4, melt: 0.15, ...stone }), skin(0)), spot = [-1.55, -1.6, 2.2]; pocket.position.set(-1.45, -1.6, 0.75); group.add(pocket);
  const ring = ligand(P.ligand, 0.4, 0.11), hold = unseen(0.8), dock = new THREE.Group();
  dock.add(ring, hold); dock.position.set(...spot); ring.rotation.set(-0.3, -0.3, 0.2); group.add(dock);
  items.connect = { kind: 'connect', anchor: V(-1.9, -3.05, 2.2), pick: [hold], materials: [ring.userData.material], focus: { target: [spot[0], spot[1] - 0.2, spot[2]], d: 5.4, yaw: -0.2, pitch: 0.05 } };

  return {
    group, items, groups, backdrop: backdrop([0, P.sky[0]], [0.55, P.sky[1]], [1, P.sky[2]]), background: P.sky[1], ink: '#1d191e', halo: '#fff', light: P.light,
    dots: { work: P.tag.work, drive: P.dna[0], community: P.tag.community, connect: P.ligand },
    tip: 'Tap a part of the molecule, or drag to turn it.',
    home: { target: [0, -0.1, 0], d: 17.5, yaw: 0, pitch: 0.04 }, limit: { yaw: 0.75, pitch: 0.4 },
    pickGroup(id) { open = id; },
    update(t, still, dt = 0.016) {
      strand.rotation.y = 0.5 + t * 0.1; ring.rotation.z = 0.2 + Math.sin(t * 0.7) * 0.1; dock.position.y = spot[1] + Math.sin(t * 0.9) * 0.03;
      lobes.forEach((l, i) => { // an opened subunit swells a little but stays packed
        l.k = ease(l.k, open === l.id ? 1 : 0, dt, still); l.m.position.copy(l.rest); l.m.position.z += l.k * 0.14; l.m.scale.setScalar(1 + l.k * 0.04 + Math.sin(t * 0.6 + i * 1.7) * 0.008);
        l.it.anchor.copy(l.m.position).add(l.at); l.it.anchor.y -= l.drop; l.it.anchor.z += l.r;
      });
    },
  };
}
