/* Fiber-coupled Xe source viewer (three.js r128, classic scripts). CAD frame: mm, z up -> world (x, z, -y). */
(function () {
  'use strict';
  const GROUPS = [
    ['housing', 'Lamp housing (66902)'], ['lamp', 'Lamp 6258 and reflector'], ['cond', 'F/1 condenser'],
    ['f62020', 'Filter holder 62020 + 81094'], ['m77776', 'Bundle focusing assembly 77776'],
    ['bundle', 'Glass fiber bundle 77527'], ['xexit', 'Xe exit optics'], ['sample', 'Sample'],
    ['b940', '940 nm output optics'], ['fiber940', '940 nm fiber'], ['led', '940 nm LED and coupler'],
    ['psu', 'Lamp power supply'], ['beam', 'Light paths'], ['table', 'Table']];
  const SRC = {
    drawing: ['drawing', 'from vendor drawing'], calc: ['drawing', 'from vendor drawing (position calculated)'],
    approx: ['approx', 'approximate (not in drawing)'], assumed: ['assumed', 'assumed']};
  const MAT = {
    black_anod: [0x1b1c20, 0.35, 0.45], white_paint: [0xcfcdc4, 0.0, 0.6], steel: [0xb8bbc0, 0.7, 0.32],
    steel_dark: [0x7d8086, 0.7, 0.45], chrome: [0xd8dade, 0.85, 0.2], mirror: [0xe0e0e6, 0.95, 0.08],
    filter: [0xe0a860, 0.0, 0.2, 0.55], glass: [0xbfdcf5, 0.0, 0.05, 0.35], quartz: [0xf2f7ff, 0.0, 0.05, 0.25],
    fiber_face: [0xf2d488, 0.2, 0.4], table: [0x8d9096, 0.5, 0.6], psu: [0xc9c8bf, 0.0, 0.6],
    sample_glass: [0xbfe0e0, 0.0, 0.1, 0.6], film: [0x3d2a22, 0.0, 0.7], al: [0xc5c8cc, 0.6, 0.4],
    led_die: [0xe0c060, 0.2, 0.4]};
  const BEAM = {beam_xe: [0x5a8cff, 0.26], beam_940: [0xff3b2e, 0.28], spot_xe: [0x8fb8ff, 0.85]};
  const EXU = 30;          // explode unit (mm) at slider = 1
  const $ = (id) => document.getElementById(id);

  const canvas = $('c');
  const renderer = new THREE.WebGLRenderer({canvas, antialias: true});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.localClippingEnabled = true;
  renderer.outputEncoding = THREE.sRGBEncoding;
  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0xf3f4f6);
  const camera = new THREE.PerspectiveCamera(32, 1, 5, 20000);
  const controls = new THREE.OrbitControls(camera, canvas);
  controls.enableDamping = true;
  scene.add(new THREE.HemisphereLight(0xffffff, 0x6d7279, 0.55));
  const d1 = new THREE.DirectionalLight(0xffffff, 0.7); d1.position.set(-900, 1500, 1100); scene.add(d1);
  const d2 = new THREE.DirectionalLight(0xffffff, 0.3); d2.position.set(1300, 500, -900); scene.add(d2);
  const root = new THREE.Group(); root.rotation.x = -Math.PI / 2; scene.add(root);

  const toW = (p) => new THREE.Vector3(p[0], p[2], -p[1]);
  let meta = null, byId = {}, meshes = [], selected = null, dimObjs = [];

  function sizeAll() {
    const r = canvas.parentElement.getBoundingClientRect();
    renderer.setSize(r.width, r.height, false);
    camera.aspect = r.width / Math.max(r.height, 1); camera.updateProjectionMatrix();
  }
  window.addEventListener('resize', sizeAll);

  function setView(name) {
    const V = {
      overview: [[420, -140, 40], -62, 32, 3000], top: [[430, -140, 0], -90, 89, 2600],
      source: [[160, 0, 120], -58, 22, 900], exit: [[470, -330, 140], -80, 30, 760]}[name];
    const [t, az, el, dist] = V;
    const a = az * Math.PI / 180, e = el * Math.PI / 180;
    const dir = [Math.cos(e) * Math.cos(a), Math.cos(e) * Math.sin(a), Math.sin(e)];
    controls.target.copy(toW(t));
    camera.position.copy(toW([t[0] + dir[0] * dist, t[1] + dir[1] * dist, t[2] + dir[2] * dist]));
    controls.update();
  }
  document.querySelectorAll('#views button').forEach((b) => b.addEventListener('click', () => setView(b.dataset.view)));

  function holeTexture() {
    const c = document.createElement('canvas'); c.width = c.height = 64;
    const g = c.getContext('2d');
    g.fillStyle = '#9a9da3'; g.fillRect(0, 0, 64, 64);
    g.fillStyle = '#2b2d31';
    const r = 3.3 / 25 * 64;
    [[0, 0], [64, 0], [0, 64], [64, 64]].forEach(([x, y]) => { g.beginPath(); g.arc(x, y, r, 0, 2 * Math.PI); g.fill(); });
    const t = new THREE.CanvasTexture(c);
    t.wrapS = t.wrapT = THREE.RepeatWrapping; t.anisotropy = 8; t.encoding = THREE.sRGBEncoding;
    return t;
  }

  function makeMaterial(kind) {
    if (BEAM[kind]) {
      const [c, o] = BEAM[kind];
      return new THREE.MeshBasicMaterial({color: c, transparent: true, opacity: o, depthWrite: false, side: THREE.DoubleSide});
    }
    const [c, m, r, o] = MAT[kind] || [0x999999, 0.2, 0.5];
    const mat = new THREE.MeshStandardMaterial({color: c, metalness: m, roughness: r, side: THREE.DoubleSide,
      flatShading: false});
    if (o !== undefined) { mat.transparent = true; mat.opacity = o; mat.depthWrite = false; }
    return mat;
  }

  function badge(src) { const [cls, txt] = SRC[src] || ['assumed', src]; return `<span class="b ${cls}">${txt}</span>`; }
  const esc = (s) => String(s).replace(/[&<>]/g, (c) => ({'&': '&amp;', '<': '&lt;', '>': '&gt;'}[c]));

  function select(id) {
    if (selected && byId[selected].mesh) byId[selected].mesh.material.emissive && byId[selected].mesh.material.emissive.setHex(0);
    document.querySelectorAll('.item.sel').forEach((e) => e.classList.remove('sel'));
    selected = id;
    const info = $('info');
    if (!id) { info.classList.add('hidden'); return; }
    const p = byId[id];
    if (p.mesh && p.mesh.material.emissive) p.mesh.material.emissive.setHex(0x2a4f9a);
    const el = document.querySelector(`.item[data-id="${id}"]`);
    if (el) { el.classList.add('sel'); }
    const b = p.bbox, sz = [b[3] - b[0], b[4] - b[1], b[5] - b[2]].map((v) => v.toFixed(1)).join(' x ');
    info.innerHTML = `<h2>${esc(p.name)}</h2>` + (p.pn ? `<div class="pn">${esc(p.pn)}</div>` : '') +
      `<div style="margin:4px 0">${badge(p.src)}</div><div>${esc(p.dims)}</div>` +
      `<div style="color:#5b6773;margin-top:4px">Bounding box (x, y, z): ${sz} mm</div>`;
    info.classList.remove('hidden');
  }

  function buildList() {
    const list = $('list');
    let html = '';
    GROUPS.forEach(([g, title]) => {
      const ps = meta.parts.filter((p) => p.group === g);
      if (!ps.length) return;
      html += `<h3>${title}</h3>`;
      ps.forEach((p) => {
        const [cls] = SRC[p.src] || ['assumed'];
        html += `<div class="item" data-id="${p.id}"><span class="nm">${esc(p.name)}` +
          (p.pn && p.group !== 'beam' ? `<br><span class="pn2">${esc(p.pn)}</span>` : '') +
          `</span><span class="b ${cls}">${cls === 'drawing' ? 'drawing' : cls}</span></div>`;
      });
    });
    list.innerHTML = html;
    list.querySelectorAll('.item').forEach((e) => e.addEventListener('click', () => select(e.dataset.id === selected ? null : e.dataset.id)));
  }

  function buildKeys() {
    const k = meta.key;
    const rows = [
      ['Xe spot on sample', '&Oslash;15 mm'],
      ['Lens S1 vertex to sample', k.S1_to_sample.toFixed(1) + ' mm'],
      ['Working distance (from principal plane)', k.wd.toFixed(1) + ' mm'],
      ['Bundle face to lens S2', k.ferrule_face_to_S2.toFixed(1) + ' mm'],
      ['Bundle length (catalogue)', '1829 mm'],
      ['Bundle route, smallest bend radius', k.bundle_rmin.toFixed(0) + ' mm (assumed route)'],
      ['940 nm arm angle / working distance', k.angle_940 + '&deg; / 176 mm'],
      ['940 fiber route, smallest bend radius', k.fiber_rmin.toFixed(0) + ' mm (assumed route)'],
      ['Lamp axis / exit axis above table', k.axis_lamp.toFixed(0) + ' / ' + k.axis_exit.toFixed(0) + ' mm'],
      ['81094 filter thickness', k.filter_thickness_assumed + ' mm (assumed)']];
    let h = '<table>' + rows.map(([a, b]) => `<tr><td>${a}</td><td>${b}</td></tr>`).join('') + '</table>';
    const cl = meta.clashes || [], bh = meta.beam_hits || [];
    h += `<details class="checks"><summary>Checks: ${cl.length} solid contacts, all intended</summary>` +
      '<p>Boolean common volume between every pair of solids with overlapping bounding boxes (tolerance 0.01 mm&sup3;).</p><table>' +
      cl.map((c) => `<tr><td>${c.a} / ${c.b}</td><td>${c.volume_mm3} mm&sup3;</td></tr>`).join('') +
      '</table><p>These are the bundle armour and fiber tube ends entering their ferrule / SMA sleeve (modelled joints). ' +
      'Light paths cross only parts they are meant to pass through: ' + bh.map((c) => c.b).join(', ') + '.</p></details>';
    $('keynums').innerHTML = h;
  }

  function buildDims() {
    const lab = $('labels');
    meta.dims.forEach((d) => {
      const a = toW(d.a), b = toW(d.b);
      const g = new THREE.BufferGeometry().setFromPoints([a, b]);
      const line = new THREE.Line(g, new THREE.LineBasicMaterial({color: 0x20262e, depthTest: false}));
      line.renderOrder = 10; scene.add(line);
      const ends = new THREE.Group();
      [a, b].forEach((p) => { const s = new THREE.Mesh(new THREE.SphereGeometry(2.2, 10, 8), new THREE.MeshBasicMaterial({color: 0x20262e, depthTest: false})); s.position.copy(p); s.renderOrder = 10; ends.add(s); });
      scene.add(ends);
      const div = document.createElement('div'); div.className = 'dl'; div.textContent = d.label; lab.appendChild(div);
      dimObjs.push({line, ends, div, mid: a.clone().add(b).multiplyScalar(0.5)});
    });
  }

  function applyState() {
    const xe = $('beamXe').checked, b9 = $('beam940').checked, sec = $('section').checked;
    const ex = parseFloat($('explode').value);
    meta.parts.forEach((p) => {
      const m = p.mesh; if (!m) return;
      if (p.beam) m.visible = p.beam === 'xe' ? xe : b9;
      m.position.set(p.ex[0] * ex * EXU, p.ex[1] * ex * EXU, p.ex[2] * ex * EXU);
      m.material.clippingPlanes = (sec && p.sec) ? [new THREE.Plane(new THREE.Vector3(0, -1, 0), p.sec + 0.01)] : null;
      m.material.needsUpdate = true;
    });
    if (tableMesh) tableMesh.material.forEach((mm) => { mm.clippingPlanes = null; });
    const showD = $('dims').checked && ex < 0.02;
    dimObjs.forEach((o) => { o.line.visible = o.ends.visible = showD; o.div.style.display = showD ? '' : 'none'; });
  }
  ['beamXe', 'beam940', 'section', 'dims', 'explode'].forEach((id) => $(id).addEventListener('input', applyState));

  let tableMesh = null;
  function buildTable(p) {
    const b = p.bbox;
    const W = b[3] - b[0], D = b[4] - b[1], H = b[5] - b[2];
    const tex = holeTexture(); tex.repeat.set(W / 25, D / 25);
    const side = new THREE.MeshStandardMaterial({color: 0x6c6f75, metalness: 0.4, roughness: 0.6});
    const top = new THREE.MeshStandardMaterial({map: tex, metalness: 0.35, roughness: 0.55});
    const mats = [side, side, top, side, side, side];
    tableMesh = new THREE.Mesh(new THREE.BoxGeometry(W, H, D), mats);
    tableMesh.position.copy(toW([(b[0] + b[3]) / 2, (b[1] + b[4]) / 2, (b[2] + b[5]) / 2]));
    scene.add(tableMesh);
  }

  // picking
  const ray = new THREE.Raycaster(); let down = null;
  canvas.addEventListener('pointerdown', (e) => { down = [e.clientX, e.clientY]; });
  canvas.addEventListener('pointerup', (e) => {
    if (!down || Math.hypot(e.clientX - down[0], e.clientY - down[1]) > 5) return;
    const r = canvas.getBoundingClientRect();
    ray.setFromCamera({x: (e.clientX - r.left) / r.width * 2 - 1, y: -(e.clientY - r.top) / r.height * 2 + 1}, camera);
    const hits = ray.intersectObjects(meshes.filter((m) => m.visible && !m.userData.beam), false);
    const sec = $('section').checked;
    const hit = hits.find((h) => !sec || !byId[h.object.name].sec || h.point.y <= byId[h.object.name].sec + 0.01);
    select(hit ? hit.object.name : null);
    if (hit) { const el = document.querySelector(`.item[data-id="${hit.object.name}"]`); if (el) el.scrollIntoView({block: 'nearest'}); }
  });

  function loop() {
    controls.update();
    renderer.render(scene, camera);
    const r = canvas.getBoundingClientRect();
    const placed = [];
    dimObjs.forEach((o) => {
      if (o.div.style.display === 'none') return;
      const v = o.mid.clone().project(camera);
      const x = (v.x + 1) / 2 * r.width, y = (1 - v.y) / 2 * r.height;
      const w = o.div.offsetWidth || 120, h = o.div.offsetHeight || 16;
      const box = [x - w / 2 - 3, y - h / 2 - 2, x + w / 2 + 3, y + h / 2 + 2];
      const free = !placed.some((q) => box[0] < q[2] && box[2] > q[0] && box[1] < q[3] && box[3] > q[1]);
      const vis = v.z < 1 && Math.abs(v.x) < 1.05 && Math.abs(v.y) < 1.05 && free;
      if (vis) placed.push(box);
      o.div.style.visibility = vis ? 'visible' : 'hidden';
      o.div.style.left = x + 'px'; o.div.style.top = y + 'px';
    });
    requestAnimationFrame(loop);
  }

  sizeAll(); setView('overview');
  fetch('models/parts.json').then((r) => r.json()).then((m) => {
    meta = m; meta.parts.forEach((p) => { byId[p.id] = p; });
    new THREE.GLTFLoader().load('models/xe_fiber_source.glb', (gltf) => {
      gltf.scene.traverse((o) => {
        if (!o.isMesh) return;
        const p = byId[o.name]; if (!p) return;
        if (p.id === 'table') { buildTable(p); return; }
        o.geometry.computeVertexNormals();
        o.material = makeMaterial(p.kind);
        o.userData.beam = !!p.beam;
        if (BEAM[p.kind]) o.renderOrder = 5;
        p.mesh = o; meshes.push(o);
      });
      meshes.forEach((o) => root.add(o));
      buildList(); buildKeys(); buildDims();
      const hs = new URLSearchParams(location.hash.slice(1));
      if (hs.get('section') === '1') $('section').checked = true;
      if (hs.get('dims') === '0') $('dims').checked = false;
      if (hs.get('explode')) $('explode').value = hs.get('explode');
      if (hs.get('view')) setView(hs.get('view'));
      applyState();
      if (hs.get('sel')) select(hs.get('sel'));
      $('loading').style.display = 'none';
    }, undefined, (err) => { $('loading').textContent = 'Model failed to load: ' + err; });
  });
  loop();
})();
