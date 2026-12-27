// The interactive view: a protein on DNA whose parts open the same words as the text view.
import { THREE } from './shapes.js';
import protein from './protein.js';

const TOP = ['work', 'drive', 'community', 'connect'];
const SHORT = { lek: 'L.E.K. Consulting', hace: 'HACE', startup: 'StartUp Health', uva: 'UVA School of Medicine', women: 'Women@LEK', interpret: 'Interpreter Service', gwc: 'Girls Who Consult' };
const TIP = 'Tap a part of the molecule, or drag to turn it.';
const el = (tag, cls, text) => { const e = document.createElement(tag); if (cls) e.className = cls; if (text != null) e.textContent = text; return e; };

/* The words live only in the text view. They are read from it here, so the two can't drift apart. */
function readWords() {
  const all = s => [...document.querySelectorAll(s)], t = (e, s) => e.querySelector(s)?.textContent.trim() || '', d = document, out = {};
  all('.job').forEach((j, i) => { out[['lek', 'hace', 'startup', 'uva'][i]] = { title: t(j, 'h3'), role: t(j, '.role'), when: t(j, '.when'), text: [t(j, '.what')], nums: [...j.querySelectorAll('.nums div')].map(n => [t(n, 'dd'), t(n, 'dt')]) }; });
  all('.tile').forEach((j, i) => { out[['women', 'interpret', 'gwc'][i]] = { title: t(j, 'h3'), role: t(j, '.role'), when: t(j, '.when'), list: [...j.querySelectorAll('li')].map(l => l.textContent.trim()) }; });
  const h = d.querySelector('#connect h2');
  out.home = { title: t(d, 'h1'), text: [t(d, '.focus'), t(d, '.creds')] };
  out.work = { title: t(d, '#work h2') };
  out.community = { title: t(d, '#community h2'), text: [t(d, '#community .lead')] };
  out.drive = { name: t(d, '#drive .k'), title: t(d, '#drive h2'), text: all('#drive .t').map(p => p.textContent.trim()) };
  out.connect = { name: "Let's connect", first: h.firstChild.textContent.trim(), title: h.lastChild.textContent.trim(), links: all('#connect a').map(a => [a.getAttribute('aria-label').replace('Email Camila', 'Email'), a.href]) };
  return out;
}

export const lab = { hold: false }; // for automated checks

export function mount(host) {
  const WORDS = readWords(), still = matchMedia('(prefers-reduced-motion:reduce)').matches;
  const nameOf = id => SHORT[id] || WORDS[id].name || WORDS[id].title;
  const view = el('div', 'ix-view'), canvas = el('canvas'), labels = el('div', 'ix-labels'), tip = el('p', 'ix-tip', TIP), panel = el('div', 'ix-panel');
  canvas.setAttribute('aria-hidden', 'true'); panel.setAttribute('aria-live', 'polite'); view.append(canvas, labels, tip); host.replaceChildren(view, panel);

  const renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
  renderer.setPixelRatio(Math.min(innerWidth < 860 ? 1.5 : 2, devicePixelRatio || 1)); renderer.shadowMap.enabled = true; renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  const scene = protein(), stage = new THREE.Scene(), camera = new THREE.PerspectiveCamera(42, 1, 0.1, 200);
  stage.background = scene.backdrop; stage.environment = studio(renderer);
  const key = new THREE.DirectionalLight('#fff4e8', 2.1 * scene.light), c = key.shadow.camera; key.position.set(-5, 9, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.normalBias = 0.03;
  Object.assign(c, { left: -7, right: 7, top: 8, bottom: -5, near: 1, far: 30 }); stage.add(key, new THREE.HemisphereLight('#ffffff', '#b9a7c9', 0.7 * scene.light), scene.group);

  const parent = id => Object.keys(scene.groups).find(g => scene.groups[g].includes(id)) || null;
  const labelled = () => !current ? TOP : scene.groups[current] || [];
  const tappable = () => !current ? TOP : scene.groups[current] || scene.groups[parent(current)] || [];
  let current = null, hot = null, W = 1, H = 1, clock = 0, last = 0, seen = true, down = null;
  const cur = {}, goal = {}, tags = {}, ray = new THREE.Raycaster(), v = new THREE.Vector3();
  const aim = (to, from) => { [to.x, to.y, to.z] = from.target; to.d = from.d; to.yaw = from.yaw; to.pitch = from.pitch; };

  /* ---------- words ---------- */
  function show(id) {
    const w = WORDS[id || 'home'], out = [], up = parent(id);
    if (id) { const b = el('button', 'ix-back', up ? 'Back to ' + nameOf(up) : 'Back to the full view'); b.type = 'button'; b.onclick = () => select(up); out.push(b); }
    const h = el(id ? 'h2' : 'h1', '', w.title); if (w.first) h.prepend(el('span', 'ix-first', w.first), ' '); out.push(h);
    if (w.role) out.push(el('p', 'ix-role', w.role));
    if (w.when) out.push(el('p', 'ix-when', w.when));
    (w.text || []).forEach((t, i) => out.push(el('p', id ? '' : i ? 'ix-small' : 'ix-lead', t)));
    if (w.nums) { const d = el('dl', 'ix-nums'); w.nums.forEach(([n, t]) => { const r = el('div'); r.append(el('dt', '', t), el('dd', '', n)); d.append(r); }); out.push(d); }
    if (w.list) { const u = el('ul'); w.list.forEach(t => u.append(el('li', '', t))); out.push(u); }
    (w.links || []).forEach(([t, href]) => { const a = el('a', 'ix-go', t); a.href = href; if (href.startsWith('https')) { a.target = '_blank'; a.rel = 'noopener'; } out.push(a); if (href.startsWith('mailto')) out.push(el('p', 'ix-small', href.slice(7))); });
    const next = id ? scene.groups[id] : TOP;
    if (next) { const n = el('div', 'ix-index'); next.forEach(k => { const b = el('button', '', id ? WORDS[k].title : nameOf(k)), i = el('i'); b.type = 'button'; i.style.background = scene.dots[scene.items[k].kind]; b.prepend(i); b.onclick = () => select(k); n.append(b); }); out.push(n); }
    panel.replaceChildren(...out); panel.scrollTop = 0;
  }

  /* ---------- moving around ---------- */
  function select(id) {
    current = id; warm(null); aim(goal, id ? scene.items[id].focus : scene.home);
    scene.pickGroup(scene.groups[id] ? id : parent(id)); tip.classList.toggle('off', !!id);
    const on = labelled(); for (const k in tags) tags[k].classList.toggle('off', !on.includes(k));
    show(id); if (innerWidth <= 860 && id) panel.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'nearest' });
    if (still) { Object.assign(cur, goal); draw(0); }
  }
  function warm(id) {
    if (hot === id) return; hot = id; const lit = id ? scene.items[id].materials : [];
    for (const k in scene.items) { scene.items[k].materials.forEach(m => { m.emissiveIntensity = lit.includes(m) ? m.userData.glow : m.userData.rest || 0; }); tags[k].classList.toggle('hot', k === id); }
  }
  function draw(dt) {
    clock += dt; const e = 1 - Math.pow(0.0035, dt), cp = Math.cos(cur.pitch);
    if (dt) for (const k in goal) cur[k] += (goal[k] - cur[k]) * (still ? 1 : e);
    camera.position.set(cur.x + Math.sin(cur.yaw) * cp * cur.d, cur.y + Math.sin(cur.pitch) * cur.d, cur.z + Math.cos(cur.yaw) * cp * cur.d); camera.lookAt(cur.x, cur.y, cur.z);
    scene.update(still ? 0.6 : clock, still, dt); renderer.render(stage, camera);
    for (const id of labelled()) {
      v.copy(scene.items[id].anchor).project(camera); const b = tags[id], w = b.offsetWidth, h = b.offsetHeight, keep = (n, size, all) => Math.max(size / 2 + 6, Math.min(all - size / 2 - 6, n));
      b.style.transform = `translate(${keep((v.x + 1) / 2 * W, w, W) - w / 2}px,${keep((1 - v.y) / 2 * H, h, H) - h / 2}px)`;
    }
  }
  function size() {
    if (!view.clientWidth) return; W = view.clientWidth; H = view.clientHeight;
    renderer.setSize(W, H, false); camera.aspect = W / H; camera.zoom = Math.min(1, W / H / 1.02); camera.updateProjectionMatrix(); draw(0);
  }
  function loop(now) { const dt = Math.min(0.05, (now - last) / 1000); last = now; if (seen && !document.hidden && !lab.hold && !still) draw(dt); requestAnimationFrame(loop); }

  /* ---------- hands ---------- */
  function under(e) {
    const ids = tappable(); if (!ids.length) return null; const b = canvas.getBoundingClientRect(), all = [], who = new Map();
    ray.setFromCamera(new THREE.Vector2((e.clientX - b.left) / W * 2 - 1, 1 - (e.clientY - b.top) / H * 2), camera);
    for (const id of ids) for (const m of scene.items[id].pick) { all.push(m); who.set(m, id); }
    const h = ray.intersectObjects(all, false)[0]; return h ? who.get(h.object) : null;
  }
  const base = () => current ? scene.items[current].focus : scene.home, clamp = THREE.MathUtils.clamp;
  canvas.addEventListener('pointerdown', e => { down = { x: e.clientX, y: e.clientY, yaw: goal.yaw, pitch: goal.pitch, far: 0 }; canvas.setPointerCapture(e.pointerId); });
  canvas.addEventListener('pointermove', e => {
    if (!down) { const id = under(e); warm(id); if (still) draw(0); canvas.classList.toggle('over', !!id); return; }
    const dx = e.clientX - down.x, dy = e.clientY - down.y, b = base(), l = scene.limit; down.far = Math.max(down.far, Math.hypot(dx, dy)); if (down.far < 6) return; canvas.classList.add('drag');
    goal.yaw = clamp(down.yaw - dx * 0.005, b.yaw - l.yaw, b.yaw + l.yaw); goal.pitch = clamp(down.pitch + dy * 0.004, b.pitch - l.pitch, b.pitch + l.pitch);
    if (still) { Object.assign(cur, goal); draw(0); }
  });
  canvas.addEventListener('pointerup', e => { const d = down; down = null; canvas.classList.remove('drag'); if (d && d.far < 6) { const id = under(e); if (id && id !== current) select(id); else if (current && !id) select(parent(current)); } });
  canvas.addEventListener('pointercancel', () => { down = null; canvas.classList.remove('drag'); });
  canvas.addEventListener('pointerleave', () => { if (!down) warm(null); });
  canvas.addEventListener('wheel', e => { e.preventDefault(); const d = base().d; goal.d = clamp(goal.d * Math.exp(e.deltaY * 0.001), d * 0.55, d * 1.35); if (still) { cur.d = goal.d; draw(0); } }, { passive: false });
  addEventListener('keydown', e => { if (e.key === 'Escape' && current && !host.hidden) select(parent(current)); });

  for (const id of [...TOP, ...Object.values(scene.groups).flat()]) {
    const b = el('button', TOP.includes(id) ? '' : 'off', nameOf(id)); b.type = 'button'; b.style.setProperty('--dot', scene.dots[scene.items[id].kind]);
    b.onclick = () => select(id); b.onpointerenter = b.onfocus = () => warm(id); b.onpointerleave = b.onblur = () => warm(null); labels.append(tags[id] = b);
  }
  aim(cur, scene.home); aim(goal, scene.home); if (!still) cur.d *= 1.25; show(null);
  new ResizeObserver(size).observe(view); new IntersectionObserver(e => { seen = e.at(-1).isIntersecting; }).observe(view); size(); requestAnimationFrame(loop);
  lab.state = () => current; Object.assign(lab, { select, jump() { Object.assign(cur, goal); for (let i = 0; i < 90; i++) scene.update(1, false, 0.05); draw(0.01); } });
}

export function studio(renderer) { // soft boxes of light for the surfaces to reflect
  const s = new THREE.Scene(); s.background = new THREE.Color('#8f8a93');
  for (const [x, y, z, w, h, k] of [[0, 9, 0, 9, 9, 5], [-9, 4, 5, 6, 9, 3], [9, 3, 3, 3, 8, 2.5], [0, 3, -9, 10, 4, 1.5]]) { const m = new THREE.Mesh(new THREE.PlaneGeometry(w, h), new THREE.MeshBasicMaterial({ color: new THREE.Color(k, k, k), side: THREE.DoubleSide })); m.position.set(x, y, z); m.lookAt(0, 0, 0); s.add(m); }
  const p = new THREE.PMREMGenerator(renderer), t = p.fromScene(s, 0.04).texture; p.dispose(); return t;
}
