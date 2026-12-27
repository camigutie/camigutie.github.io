// Renders the pictures for the round lens on the text page from the interactive molecule.
// Run after changing interactive/protein.js:  node tools/render-lens.js   then paste the printed numbers into index.html (PARTS).
const { chromium } = require('playwright'), http = require('http'), fs = require('fs'), path = require('path');
const ROOT = path.join(__dirname, '..') + '/', TYPES = { js: 'text/javascript' };
const srv = http.createServer((q, r) => { if (q.url === '/') { r.writeHead(200, { 'content-type': 'text/html' }); return r.end('<canvas id=c></canvas>'); } fs.readFile(ROOT + q.url.slice(1), (e, b) => { r.writeHead(e ? 404 : 200, { 'content-type': TYPES[q.url.split('.').pop()] || 'text/plain' }); r.end(b); }); });
srv.listen(0, async () => {
  const b = await chromium.launch({ args: ['--use-gl=angle', '--use-angle=swiftshader', '--enable-unsafe-swiftshader'] }), p = await b.newPage();
  p.on('pageerror', e => console.log('ERR', e.message)); await p.goto(`http://localhost:${srv.address().port}/`);
  const out = await p.evaluate(async () => {
    const { THREE } = await import('/interactive/shapes.js'), { studio } = await import('/interactive/app.js'), scene = (await import('/interactive/protein.js')).default();
    const gl = new THREE.WebGLRenderer({ canvas: document.getElementById('c'), antialias: true, preserveDrawingBuffer: true }), stage = new THREE.Scene(); gl.shadowMap.enabled = true; gl.shadowMap.type = THREE.PCFSoftShadowMap;
    stage.background = scene.backdrop; stage.environment = studio(gl);
    const key = new THREE.DirectionalLight('#fff4e8', 2.1 * scene.light); key.position.set(-5, 9, 7); key.castShadow = true; key.shadow.mapSize.set(2048, 2048); key.shadow.radius = 6; key.shadow.normalBias = 0.03; Object.assign(key.shadow.camera, { left: -7, right: 7, top: 8, bottom: -5, near: 1, far: 30 });
    stage.add(key, new THREE.HemisphereLight('#ffffff', '#b9a7c9', 0.7 * scene.light), scene.group); scene.update(0.6, true);
    const T = Math.tan(21 * Math.PI / 180), D = 13.2, WIDE = 2, shots = {}, parts = {};
    const shoot = (name, [x, y, z], span, size) => { const cam = new THREE.PerspectiveCamera(Math.atan(T * span) * 360 / Math.PI, 1, 0.1, 200); cam.position.set(x, y, z); gl.setSize(size, size, false); gl.render(stage, cam); shots[name] = gl.domElement.toDataURL('image/jpeg', 0.88); };
    shoot('whole', [0, -0.05, D], WIDE, 1600);
    for (const [name, x, y, z, d] of [['work', -1.2, 1.0, 0.9, 7.2], ['drive', 4.5, 3.05, -0.3, 6.2], ['community', 1.65, -1.3, 0.8, 6.4], ['connect', -1.5, -1.75, 2.2, 3.9]]) {
      shoot(name, [x, y, z + d], 1, 640); const far = D - z; parts[name] = [x / far / T, -(y + 0.05) / far / T, d / far].map(n => +n.toFixed(4));
    }
    return { shots, parts };
  });
  for (const k in out.shots) fs.writeFileSync(`${ROOT}lens/${k}.jpg`, Buffer.from(out.shots[k].split(',')[1], 'base64'));
  console.log(JSON.stringify(out.parts)); await b.close(); srv.close();
});
