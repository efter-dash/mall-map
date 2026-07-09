/* ============================================================
   SKYLINE MALL — interactive 3D wayfinder
   Voxel-toy look: chunky blocks, drifting clouds, a little
   explorer who walks your route. No build step, no network.
   ============================================================ */
(function () {
  "use strict";

  // ---------- constants & helpers ----------
  const GW = MAP.width;            // grid cells across (x)
  const GD = MAP.depth;            // grid cells down (z)
  const CX = GW / 2, CZ = GD / 2;  // map → world centring offset
  const WALK_SPEED_MPS = 1.3;      // human walking speed
  const AVATAR_SPEED = 5.2;        // avatar units/sec (snappier than real life)
  const INK = 0x1e2540;

  const wx = (x) => x - CX;
  const wz = (z) => z - CZ;
  const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
  const $ = (id) => document.getElementById(id);

  // ---------- persistence & editor/viewer mode ----------
  // Viewer (public) mode shows only what was published in customizations.js.
  // Editor mode (?edit=1) additionally reads/writes local edits and shows the ✏️ tools.
  const IS_EDITOR = new URLSearchParams(location.search).has("edit") || location.hash === "#edit";
  const STORE_KEY = "skyline-map-custom-v2";
  let mallName = MAP.mallName;
  const logos = {}; // shop id -> data-URI image

  function applyCustom(data) {
    if (!data) return;
    if (data.mallName) mallName = data.mallName;
    if (data.names) MAP.shops.forEach((s) => { if (data.names[s.id]) s.name = data.names[s.id]; });
    if (data.logos) Object.keys(data.logos).forEach((id) => {
      if (data.logos[id]) logos[id] = data.logos[id]; else delete logos[id];
    });
  }
  applyCustom(window.MALL_CUSTOM); // published customizations (baked into the repo)
  if (IS_EDITOR) {
    try { applyCustom(JSON.parse(localStorage.getItem(STORE_KEY))); } catch (e) {}
  }
  function saveCustom() {
    if (!IS_EDITOR) return;
    const names = {};
    MAP.shops.forEach((s) => { names[s.id] = s.name; });
    try { localStorage.setItem(STORE_KEY, JSON.stringify({ mallName, names, logos })); } catch (e) {}
  }

  // ---------- renderer / scene ----------
  const container = $("scene");
  const renderer = new THREE.WebGLRenderer({ antialias: true });
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  container.appendChild(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(0x8ed8f8);
  scene.fog = new THREE.Fog(0x8ed8f8, 220, 480);

  const camera = new THREE.PerspectiveCamera(46, window.innerWidth / window.innerHeight, 1, 900);
  const portraitBoost = window.innerWidth / window.innerHeight < 0.85 ? 1.4 : 1;
  const HOME_POS = new THREE.Vector3(0, 118 * portraitBoost, 72 * portraitBoost);
  const HOME_TARGET = new THREE.Vector3(0, 0, 0);
  camera.position.copy(HOME_POS);

  const controls = new THREE.OrbitControls(camera, renderer.domElement);
  controls.target.copy(HOME_TARGET);
  controls.enableDamping = true;
  controls.dampingFactor = 0.08;
  controls.minDistance = 28;
  controls.maxDistance = 230;
  controls.maxPolarAngle = Math.PI * 0.44;
  controls.update();

  // lights
  scene.add(new THREE.HemisphereLight(0xdfefff, 0x9db878, 0.95));
  const sun = new THREE.DirectionalLight(0xfff3d6, 0.95);
  sun.position.set(70, 110, 40);
  sun.castShadow = true;
  sun.shadow.mapSize.set(2048, 2048);
  const sc = sun.shadow.camera;
  sc.left = -95; sc.right = 95; sc.top = 95; sc.bottom = -95; sc.far = 320;
  scene.add(sun);

  // ---------- little canvas-texture helpers ----------
  function canvasTexture(w, h, draw) {
    const c = document.createElement("canvas");
    c.width = w; c.height = h;
    draw(c.getContext("2d"), w, h);
    const t = new THREE.CanvasTexture(c);
    return t;
  }

  const labelSprites = []; // for distance-based show/hide
  function makeLabel(text, opt) {
    opt = opt || {};
    const px = 44, pad = 26;
    const font = `800 ${px}px "Arial Rounded MT Bold","Nunito","Trebuchet MS",sans-serif`;
    const meas = document.createElement("canvas").getContext("2d");
    meas.font = font;
    const tw = Math.ceil(meas.measureText(text).width);
    const logo = opt.logo || null;           // loaded HTMLImageElement
    const ch = px + pad * 1.5;
    const logoW = logo ? ch - 16 + 14 : 0;   // logo square + gap
    const cw = tw + pad * 2 + logoW;
    const tex = canvasTexture(cw, ch, (g) => {
      const r = 22;
      g.beginPath();
      g.moveTo(r, 3); g.lineTo(cw - r, 3); g.quadraticCurveTo(cw - 3, 3, cw - 3, r);
      g.lineTo(cw - 3, ch - r); g.quadraticCurveTo(cw - 3, ch - 3, cw - r, ch - 3);
      g.lineTo(r, ch - 3); g.quadraticCurveTo(3, ch - 3, 3, ch - r);
      g.lineTo(3, r); g.quadraticCurveTo(3, 3, r, 3); g.closePath();
      g.fillStyle = opt.bg || "#ffffff";
      g.fill();
      g.lineWidth = 6; g.strokeStyle = opt.border || "#1e2540"; g.stroke();
      if (logo) {
        const s = ch - 16;
        g.save();
        g.beginPath();
        const lr = 10, lx = 12, ly = 8;
        g.moveTo(lx + lr, ly); g.lineTo(lx + s - lr, ly); g.quadraticCurveTo(lx + s, ly, lx + s, ly + lr);
        g.lineTo(lx + s, ly + s - lr); g.quadraticCurveTo(lx + s, ly + s, lx + s - lr, ly + s);
        g.lineTo(lx + lr, ly + s); g.quadraticCurveTo(lx, ly + s, lx, ly + s - lr);
        g.lineTo(lx, ly + lr); g.quadraticCurveTo(lx, ly, lx + lr, ly); g.closePath();
        g.clip();
        g.drawImage(logo, lx, ly, s, s);
        g.restore();
      }
      g.font = font; g.textAlign = "center"; g.textBaseline = "middle";
      g.fillStyle = opt.fg || "#1e2540";
      g.fillText(text, (cw + logoW) / 2, ch / 2 + 3);
    });
    const mat = new THREE.SpriteMaterial({ map: tex, depthTest: false });
    const spr = new THREE.Sprite(mat);
    const hWorld = opt.h || 2.6;
    spr.scale.set(hWorld * cw / ch, hWorld, 1);
    spr.renderOrder = 5;
    return spr;
  }

  // ---------- ground, slab & painted floor ----------
  const grassTex = canvasTexture(128, 128, (g) => {
    g.fillStyle = "#7ec850"; g.fillRect(0, 0, 128, 128);
    g.fillStyle = "#74bd48";
    for (let i = 0; i < 8; i++) for (let j = 0; j < 8; j++)
      if ((i + j) % 2) g.fillRect(i * 16, j * 16, 16, 16);
  });
  grassTex.wrapS = grassTex.wrapT = THREE.RepeatWrapping;
  grassTex.repeat.set(20, 20);
  grassTex.magFilter = THREE.NearestFilter;
  const grass = new THREE.Mesh(
    new THREE.PlaneGeometry(640, 640),
    new THREE.MeshLambertMaterial({ map: grassTex })
  );
  grass.rotation.x = -Math.PI / 2;
  grass.position.y = -1.5;
  grass.userData.groundish = true;
  scene.add(grass);

  const slab = new THREE.Mesh(
    new THREE.BoxGeometry(GW + 6, 1.4, GD + 6),
    new THREE.MeshLambertMaterial({ color: 0xefe3cc })
  );
  slab.position.set(0, -0.7, 0);
  slab.receiveShadow = true;
  slab.userData.groundish = true;
  scene.add(slab);

  const COURT_TINTS = {
    "WEST COURT": "#ffe0ec", "NORTH COURT": "#d8f0ff", "CENTRE COURT": "#fff0bd",
    "SOUTH COURT": "#ddf7d4", "EAST COURT": "#efe0ff",
  };
  const PPU = 8;
  const floorTex = canvasTexture(GW * PPU, GD * PPU, (g) => {
    // corridors — warm tiles with grid lines
    g.fillStyle = "#fdf6e3";
    MAP.corridors.forEach((c) => g.fillRect(c.x * PPU, c.z * PPU, c.w * PPU, c.d * PPU));
    g.strokeStyle = "rgba(30,37,64,.08)"; g.lineWidth = 2;
    g.save();
    // tile lines clipped to corridors
    MAP.corridors.forEach((c) => {
      g.save(); g.beginPath(); g.rect(c.x * PPU, c.z * PPU, c.w * PPU, c.d * PPU); g.clip();
      for (let x = 0; x <= GW; x += 3) { g.beginPath(); g.moveTo(x * PPU, 0); g.lineTo(x * PPU, GD * PPU); g.stroke(); }
      for (let z = 0; z <= GD; z += 3) { g.beginPath(); g.moveTo(0, z * PPU); g.lineTo(GW * PPU, z * PPU); g.stroke(); }
      g.restore();
    });
    g.restore();
    // courts — pastel plazas with rings
    MAP.courts.forEach((ct) => {
      const cx = ct.cx * PPU, cz = ct.cz * PPU, r = ct.r * PPU;
      g.fillStyle = COURT_TINTS[ct.name] || "#ffeecc";
      g.beginPath(); g.arc(cx, cz, r, 0, Math.PI * 2); g.fill();
      g.strokeStyle = "rgba(30,37,64,.16)"; g.lineWidth = 4;
      g.beginPath(); g.arc(cx, cz, r - 4, 0, Math.PI * 2); g.stroke();
      g.strokeStyle = "rgba(255,255,255,.8)"; g.lineWidth = 8;
      g.beginPath(); g.arc(cx, cz, r * 0.55, 0, Math.PI * 2); g.stroke();
    });
  });
  const floorPlane = new THREE.Mesh(
    new THREE.PlaneGeometry(GW, GD),
    new THREE.MeshLambertMaterial({ map: floorTex, transparent: true })
  );
  floorPlane.rotation.x = -Math.PI / 2;
  floorPlane.position.y = 0.03;
  floorPlane.receiveShadow = true;
  floorPlane.userData.groundish = true;
  scene.add(floorPlane);

  // ---------- perimeter glass walls & gates ----------
  const wallMat = new THREE.MeshLambertMaterial({ color: 0xd8effa, transparent: true, opacity: 0.5 });
  function wallSeg(x1, z1, x2, z2) {
    const len = Math.hypot(x2 - x1, z2 - z1);
    const m = new THREE.Mesh(new THREE.BoxGeometry(len, 2.6, 1), wallMat);
    m.position.set(wx((x1 + x2) / 2), 1.3, wz((z1 + z2) / 2));
    if (Math.abs(z2 - z1) > Math.abs(x2 - x1)) m.rotation.y = Math.PI / 2;
    m.userData.groundish = true;
    scene.add(m);
  }
  // openings: N/S at x 45..57, W/E at z 53..65
  wallSeg(0, 0, 45, 0);   wallSeg(57, 0, 100, 0);
  wallSeg(0, GD, 45, GD); wallSeg(57, GD, 100, GD);
  wallSeg(0, 0, 0, 53);   wallSeg(0, 65, 0, GD);
  wallSeg(GW, 0, GW, 53); wallSeg(GW, 65, GW, GD);

  const gateGroup = new THREE.Group();
  scene.add(gateGroup);
  MAP.gates.forEach((gate) => {
    const grp = new THREE.Group();
    const pmat = new THREE.MeshLambertMaterial({ color: 0xff5d5d });
    const horiz = gate.dir === "e" || gate.dir === "w";
    const off = 6.2;
    [-off, off].forEach((o) => {
      const p = new THREE.Mesh(new THREE.BoxGeometry(1.8, 6, 1.8), pmat);
      p.position.set(horiz ? 0 : o, 3, horiz ? o : 0);
      p.castShadow = true;
      grp.add(p);
    });
    const beam = new THREE.Mesh(new THREE.BoxGeometry(horiz ? 1.8 : off * 2 + 1.8, 1.5, horiz ? off * 2 + 1.8 : 1.8), pmat);
    beam.position.y = 6.4;
    grp.add(beam);
    const lbl = makeLabel(gate.name.toUpperCase(), { bg: "#ff5d5d", fg: "#ffffff", border: "#1e2540", h: 2.4 });
    lbl.position.y = 9.6;
    grp.add(lbl);
    labelSprites.push({ spr: lbl, always: true });
    // clamp gate structure onto the building edge (dir = way it faces, into the mall)
    const gx = gate.dir === "e" ? 0 : gate.dir === "w" ? GW : gate.x;
    const gz = gate.dir === "s" ? 0 : gate.dir === "n" ? GD : gate.z;
    grp.position.set(wx(gx), 0, wz(gz));
    grp.traverse((o) => { o.userData.groundish = true; });
    gateGroup.add(grp);
  });

  // ---------- court fountains, trees, labels ----------
  const treeCells = [];
  const fountains = [];
  function addTree(x, z, s) {
    s = s || 1;
    const grp = new THREE.Group();
    const trunk = new THREE.Mesh(new THREE.BoxGeometry(0.9 * s, 2.4 * s, 0.9 * s),
      new THREE.MeshLambertMaterial({ color: 0x8b5a2b }));
    trunk.position.y = 1.2 * s;
    const leaf1 = new THREE.Mesh(new THREE.BoxGeometry(2.8 * s, 2 * s, 2.8 * s),
      new THREE.MeshLambertMaterial({ color: 0x3faf46 }));
    leaf1.position.y = 3.2 * s;
    const leaf2 = new THREE.Mesh(new THREE.BoxGeometry(1.7 * s, 1.3 * s, 1.7 * s),
      new THREE.MeshLambertMaterial({ color: 0x53c95b }));
    leaf2.position.y = 4.7 * s;
    [trunk, leaf1, leaf2].forEach((m) => { m.castShadow = true; m.userData.groundish = true; grp.add(m); });
    grp.position.set(wx(x), 0, wz(z));
    scene.add(grp);
    treeCells.push([Math.floor(x), Math.floor(z)]);
  }
  MAP.courts.forEach((ct) => {
    const big = ct.name === "CENTRE COURT";
    // fountain
    const f = new THREE.Group();
    const base = new THREE.Mesh(new THREE.CylinderGeometry(big ? 3.4 : 2.6, big ? 3.7 : 2.9, 1, 24),
      new THREE.MeshLambertMaterial({ color: 0xe9edf8 }));
    base.position.y = 0.5;
    const water = new THREE.Mesh(new THREE.CylinderGeometry(big ? 2.7 : 2, big ? 2.7 : 2, 0.9, 24),
      new THREE.MeshLambertMaterial({ color: 0x57c7ff }));
    water.position.y = 0.75;
    const jet = new THREE.Mesh(new THREE.BoxGeometry(0.7, big ? 3.4 : 2.4, 0.7),
      new THREE.MeshLambertMaterial({ color: 0x9fe0ff, transparent: true, opacity: 0.85 }));
    jet.position.y = big ? 2.6 : 2.1;
    [base, water, jet].forEach((m) => { m.castShadow = true; m.userData.groundish = true; f.add(m); });
    f.userData.jet = jet;
    f.position.set(wx(ct.cx), 0, wz(ct.cz));
    scene.add(f);
    fountains.push(f);
    // court name
    const lbl = makeLabel(ct.name, { bg: "#1e2540", fg: "#ffffff", h: 2.1 });
    lbl.position.set(wx(ct.cx), big ? 8.6 : 7.4, wz(ct.cz));
    scene.add(lbl);
    labelSprites.push({ spr: lbl, always: true });
    // trees on the plaza diagonals
    const o = ct.r - 2.4;
    addTree(ct.cx - o, ct.cz - o, big ? 1 : 0.85);
    addTree(ct.cx + o, ct.cz - o, big ? 1 : 0.85);
    addTree(ct.cx - o, ct.cz + o, big ? 1 : 0.85);
    addTree(ct.cx + o, ct.cz + o, big ? 1 : 0.85);
  });

  // ---------- clouds ----------
  const clouds = [];
  const cloudMat = new THREE.MeshLambertMaterial({ color: 0xffffff });
  for (let i = 0; i < 9; i++) {
    const g = new THREE.Group();
    const n = 2 + Math.floor(Math.random() * 3);
    for (let k = 0; k < n; k++) {
      const b = new THREE.Mesh(new THREE.BoxGeometry(9 + Math.random() * 10, 2.4, 6 + Math.random() * 6), cloudMat);
      b.position.set(k * 7 - n * 3, Math.random() * 1.4, (Math.random() - 0.5) * 6);
      g.add(b);
    }
    g.position.set((Math.random() - 0.5) * 400, 46 + Math.random() * 16, (Math.random() - 0.5) * 380);
    g.userData.speed = 1.1 + Math.random() * 1.6;
    scene.add(g);
    clouds.push(g);
  }

  // ---------- shops ----------
  const shopsById = {};
  const shopMeshes = [];      // raycast targets
  const shopsGroup = new THREE.Group();
  scene.add(shopsGroup);

  function shade(hex, f) { // f: -1..1 darken/lighten
    const c = new THREE.Color(hex);
    if (f >= 0) c.lerp(new THREE.Color(0xffffff), f);
    else c.lerp(new THREE.Color(0x000000), -f);
    return c;
  }
  function shopColor(shop, index) {
    if (shop.color) return shop.color;
    const cat = MAP.categories[shop.cat];
    if (cat.color) return cat.color;
    return MAP.retailPalette[index % MAP.retailPalette.length];
  }

  let retailIdx = 0;
  MAP.shops.forEach((shop) => {
    const cat = MAP.categories[shop.cat];
    const col = shopColor(shop, shop.cat === "retail" ? retailIdx++ : 0);
    const h = cat.h + (shop.cat === "retail" ? ((shop.w * shop.d) % 3) * 0.35 : 0);
    shop._h = h; shop._color = col;
    const grp = new THREE.Group();

    const body = new THREE.Mesh(
      new THREE.BoxGeometry(shop.w - 0.7, h, shop.d - 0.7),
      new THREE.MeshLambertMaterial({ color: col })
    );
    body.position.y = h / 2;
    body.castShadow = true; body.receiveShadow = true;
    body.userData.shopId = shop.id;
    grp.add(body);
    shopMeshes.push(body);
    shop._mesh = body;

    const edges = new THREE.LineSegments(
      new THREE.EdgesGeometry(body.geometry),
      new THREE.LineBasicMaterial({ color: INK, transparent: true, opacity: 0.28 })
    );
    edges.position.copy(body.position);
    grp.add(edges);

    const cap = new THREE.Mesh(
      new THREE.BoxGeometry(shop.w - 1.5, 0.6, shop.d - 1.5),
      new THREE.MeshLambertMaterial({ color: shade(col, -0.25) })
    );
    cap.position.y = h + 0.3;
    cap.castShadow = true;
    cap.userData.shopId = shop.id;
    grp.add(cap);
    shopMeshes.push(cap);

    grp.position.set(wx(shop.x + shop.w / 2), 0, wz(shop.z + shop.d / 2));
    shopsGroup.add(grp);
    shop._grp = grp;
    shopsById[shop.id] = shop;
  });

  // labels & logos (built after doors) — see refreshLabel()
  const logoImgs = {}; // shop id -> loaded HTMLImageElement
  function withLogoImg(shop, cb) {
    const uri = logos[shop.id];
    if (!uri) { cb(null); return; }
    const cached = logoImgs[shop.id];
    if (cached && cached.src === uri && cached.complete) { cb(cached); return; }
    const img = new Image();
    img.onload = () => { logoImgs[shop.id] = img; cb(img); };
    img.onerror = () => cb(null);
    img.src = uri;
  }

  function refreshLabel(shop) {
    withLogoImg(shop, (img) => {
      if (shop._label) { shop._grp.remove(shop._label); shop._label.material.map.dispose(); shop._label.material.dispose(); }
      const big = shop.cat === "anchor" || shop.cat === "event" || shop.w * shop.d > 160;
      const lbl = makeLabel(shop.name, { h: big ? 2.9 : 2.2, logo: img });
      lbl.position.y = shop._h + 2.3;
      lbl.userData.shopId = shop.id;
      shop._grp.add(lbl);
      shop._label = lbl;
      const entry = labelSprites.find((e) => e.shopId === shop.id);
      const thr = big ? 9999 : 105 + shop.w * shop.d * 0.35;
      if (entry) { entry.spr = lbl; entry.thr = thr; }
      else labelSprites.push({ spr: lbl, shopId: shop.id, thr });
      refreshRoofLogo(shop, img);
    });
  }

  // big logo decal on the roof — readable from the bird's-eye view
  function refreshRoofLogo(shop, img) {
    if (shop._roofLogo) {
      shop._grp.remove(shop._roofLogo);
      shop._roofLogo.material.map.dispose();
      shop._roofLogo.material.dispose();
      shop._roofLogo = null;
    }
    if (!img) return;
    const tex = canvasTexture(256, 256, (g) => {
      const r = 40;
      g.beginPath();
      g.moveTo(r, 6); g.lineTo(250 - r, 6); g.quadraticCurveTo(250, 6, 250, r);
      g.lineTo(250, 250 - r); g.quadraticCurveTo(250, 250, 250 - r, 250);
      g.lineTo(r, 250); g.quadraticCurveTo(6, 250, 6, 250 - r);
      g.lineTo(6, r); g.quadraticCurveTo(6, 6, r, 6); g.closePath();
      g.fillStyle = "#ffffff"; g.fill();
      g.lineWidth = 10; g.strokeStyle = "#1e2540"; g.stroke();
      g.save(); g.clip();
      g.drawImage(img, 24, 24, 208, 208);
      g.restore();
    });
    const s = clamp(Math.min(shop.w, shop.d) * 0.55, 3, 8);
    const geo = new THREE.PlaneGeometry(s, s);
    geo.rotateX(-Math.PI / 2);
    const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({ map: tex, transparent: true }));
    m.position.y = shop._h + 0.66;
    m.userData.shopId = shop.id;
    shop._grp.add(m);
    shop._roofLogo = m;
  }

  // ---------- walkable grid ----------
  const walk = new Uint8Array(GW * GD);
  const gi = (x, z) => z * GW + x;
  const inb = (x, z) => x >= 0 && x < GW && z >= 0 && z < GD;
  MAP.corridors.forEach((c) => {
    for (let x = c.x; x < c.x + c.w; x++)
      for (let z = c.z; z < c.z + c.d; z++)
        if (inb(x, z)) walk[gi(x, z)] = 1;
  });
  MAP.courts.forEach((ct) => {
    const r = ct.r - 0.4;
    for (let x = Math.floor(ct.cx - ct.r); x <= Math.ceil(ct.cx + ct.r); x++)
      for (let z = Math.floor(ct.cz - ct.r); z <= Math.ceil(ct.cz + ct.r); z++)
        if (inb(x, z) && Math.hypot(x + 0.5 - ct.cx, z + 0.5 - ct.cz) <= r) walk[gi(x, z)] = 1;
  });
  // fountains & trees block walking
  MAP.courts.forEach((ct) => {
    const fr = (ct.name === "CENTRE COURT" ? 3.7 : 2.9) + 0.3;
    for (let x = Math.floor(ct.cx - fr); x <= Math.ceil(ct.cx + fr); x++)
      for (let z = Math.floor(ct.cz - fr); z <= Math.ceil(ct.cz + fr); z++)
        if (inb(x, z) && Math.hypot(x + 0.5 - ct.cx, z + 0.5 - ct.cz) <= fr) walk[gi(x, z)] = 0;
  });
  treeCells.forEach(([x, z]) => {
    for (let dx = -1; dx <= 0; dx++) for (let dz = -1; dz <= 0; dz++)
      if (inb(x + dx, z + dz)) walk[gi(x + dx, z + dz)] = 0;
  });

  const isWalk = (x, z) => inb(x, z) && walk[gi(x, z)] === 1;

  function snapToWalkable(mx, mz, maxR) {
    maxR = maxR || 6;
    const x0 = Math.floor(mx), z0 = Math.floor(mz);
    if (isWalk(x0, z0)) return { x: x0, z: z0 };
    let best = null, bd = Infinity;
    for (let r = 1; r <= maxR; r++) {
      for (let x = x0 - r; x <= x0 + r; x++) for (let z = z0 - r; z <= z0 + r; z++) {
        if (Math.max(Math.abs(x - x0), Math.abs(z - z0)) !== r) continue;
        if (!isWalk(x, z)) continue;
        const d = Math.hypot(x + 0.5 - mx, z + 0.5 - mz);
        if (d < bd) { bd = d; best = { x, z }; }
      }
      if (best) return best;
    }
    return null;
  }

  // door cell per shop: walkable cell hugging the shop, nearest its centre
  MAP.shops.forEach((shop) => {
    const cands = [];
    for (let x = shop.x; x < shop.x + shop.w; x++) {
      cands.push([x, shop.z - 1, "n"]);
      cands.push([x, shop.z + shop.d, "s"]);
    }
    for (let z = shop.z; z < shop.z + shop.d; z++) {
      cands.push([shop.x - 1, z, "w"]);
      cands.push([shop.x + shop.w, z, "e"]);
    }
    const cx = shop.x + shop.w / 2, cz = shop.z + shop.d / 2;
    let best = null, bd = Infinity;
    cands.forEach(([x, z, side]) => {
      if (!isWalk(x, z)) return;
      const d = Math.hypot(x + 0.5 - cx, z + 0.5 - cz);
      if (d < bd) { bd = d; best = { x, z, side }; }
    });
    if (!best) { const s = snapToWalkable(cx, cz, 14); best = s ? { x: s.x, z: s.z, side: "n" } : null; }
    shop._door = best;

    // door + awning on the facing side
    if (best) {
      const doorMat = new THREE.MeshLambertMaterial({ color: shade(shop._color, -0.55) });
      const door = new THREE.Mesh(new THREE.BoxGeometry(2.2, 2.6, 0.35), doorMat);
      const aw = new THREE.Mesh(new THREE.BoxGeometry(3.2, 0.55, 1.1),
        new THREE.MeshLambertMaterial({ color: shade(shop._color, 0.45) }));
      const hw = shop.w / 2 - 0.35, hd = shop.d / 2 - 0.35;
      const dx = clamp(best.x + 0.5 - cx, -hw + 1.8, hw - 1.8);
      const dz = clamp(best.z + 0.5 - cz, -hd + 1.8, hd - 1.8);
      if (best.side === "n") { door.position.set(dx, 1.3, -hd); aw.position.set(dx, 3.1, -hd - 0.4); }
      if (best.side === "s") { door.position.set(dx, 1.3, hd);  aw.position.set(dx, 3.1, hd + 0.4); }
      if (best.side === "w") { door.rotation.y = Math.PI / 2; door.position.set(-hw, 1.3, dz); aw.rotation.y = Math.PI / 2; aw.position.set(-hw - 0.4, 3.1, dz); }
      if (best.side === "e") { door.rotation.y = Math.PI / 2; door.position.set(hw, 1.3, dz);  aw.rotation.y = Math.PI / 2; aw.position.set(hw + 0.4, 3.1, dz); }
      door.userData.shopId = shop.id; aw.userData.shopId = shop.id;
      shop._grp.add(door); shop._grp.add(aw);
      shopMeshes.push(door, aw);
    }
    refreshLabel(shop);
  });

  // ---------- A* pathfinding + smoothing ----------
  function astar(a, b) {
    if (!isWalk(a.x, a.z) || !isWalk(b.x, b.z)) return null;
    const open = []; // binary heap of [f, idx]
    const gScore = new Float32Array(GW * GD).fill(Infinity);
    const from = new Int32Array(GW * GD).fill(-1);
    const closed = new Uint8Array(GW * GD);
    const h = (x, z) => {
      const dx = Math.abs(x - b.x), dz = Math.abs(z - b.z);
      return Math.max(dx, dz) + 0.4142 * Math.min(dx, dz);
    };
    function push(f, i) {
      open.push([f, i]);
      let k = open.length - 1;
      while (k > 0) {
        const p = (k - 1) >> 1;
        if (open[p][0] <= open[k][0]) break;
        [open[p], open[k]] = [open[k], open[p]]; k = p;
      }
    }
    function pop() {
      const top = open[0], last = open.pop();
      if (open.length) {
        open[0] = last;
        let k = 0;
        for (;;) {
          const l = k * 2 + 1, r = l + 1;
          let m = k;
          if (l < open.length && open[l][0] < open[m][0]) m = l;
          if (r < open.length && open[r][0] < open[m][0]) m = r;
          if (m === k) break;
          [open[m], open[k]] = [open[k], open[m]]; k = m;
        }
      }
      return top;
    }
    const si = gi(a.x, a.z), ti = gi(b.x, b.z);
    gScore[si] = 0;
    push(h(a.x, a.z), si);
    const DIRS = [[1,0,1],[-1,0,1],[0,1,1],[0,-1,1],[1,1,1.4142],[1,-1,1.4142],[-1,1,1.4142],[-1,-1,1.4142]];
    while (open.length) {
      const [, ci] = pop();
      if (closed[ci]) continue;
      closed[ci] = 1;
      if (ci === ti) break;
      const cxx = ci % GW, czz = (ci / GW) | 0;
      for (const [dx, dz, cost] of DIRS) {
        const nx = cxx + dx, nz = czz + dz;
        if (!isWalk(nx, nz)) continue;
        if (dx && dz && (!isWalk(cxx + dx, czz) || !isWalk(cxx, czz + dz))) continue; // no corner cutting
        const ni = gi(nx, nz);
        const ng = gScore[ci] + cost;
        if (ng < gScore[ni]) {
          gScore[ni] = ng; from[ni] = ci;
          push(ng + h(nx, nz), ni);
        }
      }
    }
    if (from[ti] === -1 && ti !== si) return null;
    const cells = [];
    let cur = ti;
    while (cur !== -1) { cells.push({ x: cur % GW, z: (cur / GW) | 0 }); cur = from[cur]; }
    cells.reverse();
    return cells;
  }

  function los(p, q) { // clearance-aware line of sight between cell centres
    const ax = p.x + 0.5, az = p.z + 0.5, bx2 = q.x + 0.5, bz2 = q.z + 0.5;
    const len = Math.hypot(bx2 - ax, bz2 - az);
    const steps = Math.ceil(len / 0.3);
    const nx = -(bz2 - az) / len, nz = (bx2 - ax) / len; // perpendicular
    for (let i = 0; i <= steps; i++) {
      const t = i / steps;
      const x = ax + (bx2 - ax) * t, z = az + (bz2 - az) * t;
      for (const o of [0, 0.7, -0.7]) {
        if (!isWalk(Math.floor(x + nx * o), Math.floor(z + nz * o))) return false;
      }
    }
    return true;
  }

  function smoothPath(cells) {
    if (cells.length <= 2) return cells.slice();
    const out = [cells[0]];
    let k = 0;
    while (k < cells.length - 1) {
      let j = cells.length - 1;
      while (j > k + 1 && !los(cells[k], cells[j])) j--;
      out.push(cells[j]);
      k = j;
    }
    return out;
  }

  // ---------- markers: pin, flag, arrows, avatar, confetti ----------
  const pinGroup = new THREE.Group();
  {
    const mat = new THREE.MeshLambertMaterial({ color: 0xff5d5d });
    const cone = new THREE.Mesh(new THREE.ConeGeometry(1, 2.1, 14), mat);
    cone.rotation.x = Math.PI; cone.position.y = 1.55;
    const ball = new THREE.Mesh(new THREE.SphereGeometry(1, 16, 14), mat);
    ball.position.y = 3;
    const dot = new THREE.Mesh(new THREE.SphereGeometry(0.42, 10, 10),
      new THREE.MeshLambertMaterial({ color: 0xffffff }));
    dot.position.set(0, 3, 0.68);
    pinGroup.add(cone, ball, dot);
    const lbl = makeLabel("YOU ARE HERE", { bg: "#ff5d5d", fg: "#fff", h: 1.9 });
    lbl.position.y = 6;
    pinGroup.add(lbl);
    labelSprites.push({ spr: lbl, always: true });
  }
  const pinRing = new THREE.Mesh(
    new THREE.RingGeometry(1.1, 2, 32),
    new THREE.MeshBasicMaterial({ color: 0xff5d5d, transparent: true, opacity: 0.7, side: THREE.DoubleSide })
  );
  pinRing.rotation.x = -Math.PI / 2;
  pinRing.position.y = 0.12;
  pinGroup.add(pinRing);
  pinGroup.visible = false;
  scene.add(pinGroup);

  const flagGroup = new THREE.Group();
  {
    const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 5.6, 8),
      new THREE.MeshLambertMaterial({ color: 0x1e2540 }));
    pole.position.y = 2.8;
    const flag = new THREE.Mesh(new THREE.PlaneGeometry(3, 1.7),
      new THREE.MeshLambertMaterial({ color: 0x6fce3e, side: THREE.DoubleSide }));
    flag.position.set(1.5, 4.6, 0);
    flagGroup.add(pole, flag);
    flagGroup.userData.flag = flag;
  }
  flagGroup.visible = false;
  scene.add(flagGroup);

  const arrowTex = canvasTexture(64, 64, (g) => {
    g.fillStyle = "#ffffff";
    g.beginPath();
    g.moveTo(32, 6); g.lineTo(56, 40); g.lineTo(40, 40); g.lineTo(40, 58);
    g.lineTo(24, 58); g.lineTo(24, 40); g.lineTo(8, 40); g.closePath();
    g.fill();
  });
  const routeGroup = new THREE.Group();
  scene.add(routeGroup);
  let routeArrows = [];

  // voxel explorer
  const avatar = new THREE.Group();
  const skin = 0xffd29b, shirt = 0x2f6df6, pants = 0x37474f;
  function vox(w, h, d, color, x, y, z, ty) {
    const g = new THREE.BoxGeometry(w, h, d);
    if (ty) g.translate(0, ty, 0);
    const m = new THREE.Mesh(g, new THREE.MeshLambertMaterial({ color }));
    m.position.set(x, y, z);
    m.castShadow = true;
    return m;
  }
  const legL = vox(0.55, 1.5, 0.55, pants, -0.34, 1.5, 0, -0.75);
  const legR = vox(0.55, 1.5, 0.55, pants, 0.34, 1.5, 0, -0.75);
  const bodyM = vox(1.4, 1.7, 0.78, shirt, 0, 2.35, 0);
  const armL = vox(0.42, 1.5, 0.42, shirt, -0.95, 3.1, 0, -0.65);
  const armR = vox(0.42, 1.5, 0.42, shirt, 0.95, 3.1, 0, -0.65);
  const faceTex = canvasTexture(64, 64, (g) => {
    g.fillStyle = "#ffd29b"; g.fillRect(0, 0, 64, 64);
    g.fillStyle = "#1e2540";
    g.fillRect(14, 24, 9, 9); g.fillRect(41, 24, 9, 9);
    g.fillRect(20, 44, 24, 6);
  });
  faceTex.magFilter = THREE.NearestFilter;
  const headMats = [
    new THREE.MeshLambertMaterial({ color: skin }), new THREE.MeshLambertMaterial({ color: skin }),
    new THREE.MeshLambertMaterial({ color: skin }), new THREE.MeshLambertMaterial({ color: skin }),
    new THREE.MeshLambertMaterial({ map: faceTex }), new THREE.MeshLambertMaterial({ color: skin }),
  ];
  const head = new THREE.Mesh(new THREE.BoxGeometry(1.3, 1.3, 1.3), headMats);
  head.position.y = 3.9; head.castShadow = true;
  const capTop = vox(1.42, 0.4, 1.42, 0xe74c3c, 0, 4.55, 0);
  const capBrim = vox(1.42, 0.22, 0.7, 0xe74c3c, 0, 4.38, 0.95);
  avatar.add(legL, legR, bodyM, armL, armR, head, capTop, capBrim);
  avatar.scale.setScalar(0.82);
  avatar.visible = false;
  scene.add(avatar);

  const confetti = [];
  function burstConfetti(pos) {
    const cols = [0xff5d5d, 0xffd93d, 0x6fce3e, 0x74b9ff, 0xa55eea, 0xff8fab];
    for (let i = 0; i < 42; i++) {
      const m = new THREE.Mesh(
        new THREE.PlaneGeometry(0.45, 0.45),
        new THREE.MeshBasicMaterial({ color: cols[i % cols.length], side: THREE.DoubleSide, transparent: true })
      );
      m.position.copy(pos).add(new THREE.Vector3(0, 2.5, 0));
      const a = Math.random() * Math.PI * 2;
      confetti.push({
        m,
        vel: new THREE.Vector3(Math.cos(a) * (2 + Math.random() * 4), 6 + Math.random() * 5, Math.sin(a) * (2 + Math.random() * 4)),
        spin: new THREE.Vector3(Math.random() * 8, Math.random() * 8, Math.random() * 8),
        life: 1.7,
      });
      scene.add(m);
    }
  }

  // fountains list is used above — declared here via hoisting-safe pattern
  // (moved up) — see `fountains`
  // eslint-disable-next-line no-use-before-define
  // ---------- state ----------
  let startCell = null;      // {x,z}
  let destShop = null;
  let pendingDestId = null;
  let route = null;          // { points:[Vector3], length }
  let avatarState = null;    // { seg, t, waitUntil, celebrated }
  let editing = false;
  const clockEl = { last: performance.now() };

  function cellWorld(c) { return new THREE.Vector3(wx(c.x + 0.5), 0, wz(c.z + 0.5)); }

  function setStart(cell, silent) {
    startCell = cell;
    pinGroup.visible = true;
    const p = cellWorld(cell);
    pinGroup.position.set(p.x, 0, p.z);
    if (!silent) showToast("📍 You are here!");
    if (pendingDestId) {
      const s = shopsById[pendingDestId];
      pendingDestId = null;
      setDest(s);
      return;
    }
    if (destShop) computeRoute();
    renderStatus();
  }

  function setDest(shop) {
    if (!shop._door) { showToast("That spot has no door 😅"); return; }
    if (destShop && destShop._mesh) clearPulse(destShop);
    destShop = shop;
    computeRoute();
    renderStatus();
  }

  function clearRoute(keepStart) {
    if (destShop) clearPulse(destShop);
    destShop = null; route = null; avatarState = null;
    avatar.visible = false; flagGroup.visible = false;
    routeArrows.forEach((a) => routeGroup.remove(a.m));
    routeArrows = [];
    if (!keepStart) { startCell = null; pinGroup.visible = false; }
    renderStatus();
  }

  function clearPulse(shop) {
    shop._mesh.material.emissive.setHex(0x000000);
  }

  function computeRoute() {
    if (!startCell || !destShop) return;
    routeArrows.forEach((a) => routeGroup.remove(a.m));
    routeArrows = [];
    const cells = astar(startCell, { x: destShop._door.x, z: destShop._door.z });
    if (!cells) { showToast("Hmm, no walkable path found."); route = null; return; }
    const pts = smoothPath(cells).map(cellWorld);
    let length = 0;
    for (let i = 1; i < pts.length; i++) length += pts[i].distanceTo(pts[i - 1]);
    route = { points: pts, length };

    // arrow breadcrumbs
    const geo = new THREE.PlaneGeometry(2.3, 2.3);
    geo.rotateX(-Math.PI / 2);
    let travelled = 0, next = 1.6, idx = 0;
    for (let i = 1; i < pts.length; i++) {
      const a = pts[i - 1], b = pts[i];
      const seg = b.clone().sub(a), segLen = seg.length();
      const dir = seg.clone().normalize();
      while (next <= travelled + segLen) {
        const t = (next - travelled) / segLen;
        const p = a.clone().lerp(b, t);
        const m = new THREE.Mesh(geo, new THREE.MeshBasicMaterial({
          map: arrowTex, transparent: true, color: 0xff5d5d, depthWrite: false,
        }));
        m.position.set(p.x, 0.14, p.z);
        m.rotation.y = Math.atan2(-dir.x, -dir.z);
        m.renderOrder = 2;
        routeGroup.add(m);
        routeArrows.push({ m, i: idx++ });
        next += 2.6;
      }
      travelled += segLen;
    }

    // destination flag on the roof
    flagGroup.position.set(wx(destShop.x + destShop.w / 2), destShop._h + 0.5, wz(destShop.z + destShop.d / 2));
    flagGroup.visible = true;

    // avatar starts walking
    avatar.visible = true;
    avatarState = { dist: 0, waitUntil: 0, celebrated: false };

    // glide camera toward the route midpoint
    const mid = pts[Math.floor(pts.length / 2)];
    tweenTarget(new THREE.Vector3(mid.x, 0, mid.z));
    renderStatus();
  }

  // ---------- camera tween ----------
  let targetTween = null;
  function tweenTarget(to) {
    targetTween = { from: controls.target.clone(), to, t: 0 };
  }
  let camTween = null;
  function resetView() {
    camTween = { fromP: camera.position.clone(), toP: HOME_POS.clone(), fromT: controls.target.clone(), toT: HOME_TARGET.clone(), t: 0 };
  }

  // ---------- UI ----------
  const statusEl = $("status"), toastEl = $("toast");
  let toastTimer = null;
  function showToast(msg, ms) {
    toastEl.textContent = msg;
    toastEl.classList.add("show");
    clearTimeout(toastTimer);
    toastTimer = setTimeout(() => toastEl.classList.remove("show"), ms || 2300);
  }

  function catChip(shop) {
    const cat = MAP.categories[shop.cat];
    return `<span class="chip-cat" style="background:${shop._color}22">${cat.label}</span>`;
  }

  function renderStatus() {
    if (editing) { statusEl.style.display = "none"; return; }
    statusEl.style.display = "block";
    if (!startCell) {
      const gates = MAP.gates.map((g) =>
        `<button class="btn" data-gate="${g.id}">⛩ ${g.name}</button>`).join("");
      statusEl.innerHTML = `
        <span class="step-label">Step 1 of 2</span>
        <h2>Where are you standing? 📍</h2>
        <p>Tap your spot on a walkway — or pick the gate you came in through.</p>
        <div class="row">${gates}</div>`;
      statusEl.querySelectorAll("[data-gate]").forEach((b) => {
        b.addEventListener("click", () => {
          const g = MAP.gates.find((x) => x.id === b.dataset.gate);
          const c = snapToWalkable(g.x, g.z, 8);
          if (c) setStart(c);
        });
      });
      return;
    }
    if (!destShop || !route) {
      statusEl.innerHTML = `
        <span class="step-label">Step 2 of 2</span>
        <h2>Now tap the shop you want 🏬</h2>
        <p>Tap any building or search for it above. Tap a walkway again to move your pin.</p>`;
      return;
    }
    const mins = Math.max(1, Math.round(route.length / WALK_SPEED_MPS / 60));
    statusEl.innerHTML = `
      <span class="step-label">Let's go!</span>
      <h2>🧭 ${escapeHtml(destShop.name)}${catChip(destShop)}</h2>
      <div id="route-stats">
        <div class="stat"><b>${Math.round(route.length)} m</b><span>distance</span></div>
        <div class="stat"><b>~${mins} min</b><span>on foot</span></div>
      </div>
      <div class="row">
        <button id="btn-newdest" class="btn sun">🏬 New shop</button>
        <button id="btn-clear" class="btn danger">✕ Clear</button>
      </div>`;
    $("btn-newdest").addEventListener("click", () => {
      clearPulse(destShop);
      destShop = null; route = null; avatarState = null;
      avatar.visible = false; flagGroup.visible = false;
      routeArrows.forEach((a) => routeGroup.remove(a.m)); routeArrows = [];
      renderStatus();
      showToast("Tap the shop you want to visit");
    });
    $("btn-clear").addEventListener("click", () => clearRoute(false));
  }

  function escapeHtml(s) {
    return s.replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  }

  // legend
  (function buildLegend() {
    const el = $("legend");
    const items = [
      ["Retail", MAP.retailPalette[0]],
      ["Food & Drink", MAP.categories.food.color],
      ["Services", MAP.categories.services.color],
      ["Anchor Store", "#54a0ff"],
      ["Bank", MAP.categories.bank.color],
      ["Event Hall", MAP.categories.event.color],
      ["Offices", MAP.categories.admin.color],
    ];
    items.forEach(([label, color]) => {
      const row = document.createElement("div");
      row.className = "l-row";
      row.innerHTML = `<span class="swatch" style="background:${color}"></span>${label}`;
      el.appendChild(row);
    });
  })();

  // search
  const searchEl = $("search"), resultsEl = $("search-results");
  function renderResults(q) {
    const query = q.trim().toLowerCase();
    if (!query) { resultsEl.classList.remove("open"); resultsEl.innerHTML = ""; return; }
    const hits = MAP.shops.filter((s) => s.name.toLowerCase().includes(query)).slice(0, 12);
    if (!hits.length) {
      resultsEl.innerHTML = `<div class="result" style="cursor:default">No shops match “${escapeHtml(q)}”</div>`;
      resultsEl.classList.add("open");
      return;
    }
    resultsEl.innerHTML = hits.map((s) =>
      `<div class="result" data-id="${s.id}" tabindex="0">
         <span class="swatch" style="background:${s._color}"></span>
         ${escapeHtml(s.name)}<small>${MAP.categories[s.cat].label}</small>
       </div>`).join("");
    resultsEl.classList.add("open");
    resultsEl.querySelectorAll("[data-id]").forEach((row) => {
      row.addEventListener("click", () => {
        const shop = shopsById[row.dataset.id];
        resultsEl.classList.remove("open");
        searchEl.value = "";
        searchEl.blur();
        if (editing) { openRename(shop); return; }
        if (!startCell) {
          pendingDestId = shop.id;
          showToast(`First — tap the map where YOU are, then I'll route you to ${shop.name}`, 3200);
          renderStatus();
        } else {
          setDest(shop);
        }
      });
    });
  }
  searchEl.addEventListener("input", () => renderResults(searchEl.value));
  searchEl.addEventListener("focus", () => renderResults(searchEl.value));
  document.addEventListener("pointerdown", (e) => {
    if (!e.target.closest("#searchwrap")) resultsEl.classList.remove("open");
  });

  // ---------- picking ----------
  const raycaster = new THREE.Raycaster();
  const pointer = new THREE.Vector2();
  let downX = 0, downY = 0, downTime = 0;
  renderer.domElement.addEventListener("pointerdown", (e) => {
    downX = e.clientX; downY = e.clientY; downTime = performance.now();
    hideHint();
  });
  renderer.domElement.addEventListener("pointerup", (e) => {
    if (Math.hypot(e.clientX - downX, e.clientY - downY) > 9) return;
    if (performance.now() - downTime > 600) return;
    onTap(e.clientX, e.clientY);
  });

  function onTap(cx, cy) {
    pointer.x = (cx / window.innerWidth) * 2 - 1;
    pointer.y = -(cy / window.innerHeight) * 2 + 1;
    raycaster.setFromCamera(pointer, camera);
    const hits = raycaster.intersectObjects(scene.children, true);
    for (const hit of hits) {
      const o = hit.object;
      if (o.userData && o.userData.shopId) { tapShop(shopsById[o.userData.shopId]); return; }
      if (o.userData && o.userData.groundish) { tapGround(hit.point); return; }
      // sprites without shopId (court/gate labels) — fall through
      if (o.isSprite) continue;
    }
  }

  function tapShop(shop) {
    if (editing) { openRename(shop); return; }
    if (!startCell) {
      // locating yourself by the shop you're standing in front of
      if (shop._door) {
        setStart({ x: shop._door.x, z: shop._door.z }, true);
        showToast(`📍 Starting from ${shop.name}`);
      }
      return;
    }
    setDest(shop);
  }

  function tapGround(point) {
    if (editing) return;
    const mx2 = point.x + CX, mz2 = point.z + CZ;
    const cell = snapToWalkable(mx2, mz2, 4);
    if (!cell) { showToast("Tap a walkway or a shop 🙂"); return; }
    setStart(cell);
  }

  // ---------- edit mode ----------
  const editbar = $("editbar"), titleChip = $("title-chip");
  function setEditing(on) {
    editing = on;
    editbar.classList.toggle("open", on);
    titleChip.classList.toggle("editable", on);
    $("btn-edit").style.display = on ? "none" : "";
    renderStatus();
    if (on) { clearRoute(false); showToast("Tap any shop to rename it"); }
  }
  if (!IS_EDITOR) $("btn-edit").style.display = "none"; // public link: use-only, no editing
  $("btn-edit").addEventListener("click", () => setEditing(true));
  $("btn-done").addEventListener("click", () => setEditing(false));
  titleChip.addEventListener("click", () => {
    if (!editing) return;
    openModal("Rename the mall", "Shown in the title bar", mallName, (v) => {
      mallName = v;
      $("mall-name").textContent = mallName.toUpperCase();
      saveCustom();
    });
  });

  function openRename(shop) {
    pendingLogo = undefined; // undefined = unchanged, null = remove, string = new data-URI
    setLogoPreview(logos[shop.id] || null);
    $("modal-logo").style.display = "block";
    openModal("Edit shop", `${MAP.categories[shop.cat].label} · currently “${shop.name}”`, shop.name, (v) => {
      shop.name = v;
      if (pendingLogo !== undefined) {
        if (pendingLogo) logos[shop.id] = pendingLogo;
        else { delete logos[shop.id]; delete logoImgs[shop.id]; }
      }
      refreshLabel(shop);
      saveCustom();
      showToast(`Saved “${v}” ✔`);
    });
  }

  // logo picker inside the modal
  let pendingLogo;
  const logoPreview = $("logo-preview");
  function setLogoPreview(uri) {
    logoPreview.innerHTML = uri ? `<img src="${uri}" alt="logo">` : "no<br>logo";
    $("btn-logo-remove").style.display = uri ? "" : "none";
  }
  $("btn-logo-upload").addEventListener("click", () => $("file-logo").click());
  $("btn-logo-remove").addEventListener("click", () => { pendingLogo = null; setLogoPreview(null); });
  $("file-logo").addEventListener("change", (e) => {
    const file = e.target.files[0];
    e.target.value = "";
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      const img = new Image();
      img.onload = () => {
        // downscale to a small square so saves & exports stay light
        const S = 128;
        const c = document.createElement("canvas");
        c.width = S; c.height = S;
        const g = c.getContext("2d");
        const k = Math.min(S / img.width, S / img.height);
        const w = img.width * k, h = img.height * k;
        g.drawImage(img, (S - w) / 2, (S - h) / 2, w, h);
        pendingLogo = c.toDataURL("image/png");
        setLogoPreview(pendingLogo);
      };
      img.onerror = () => showToast("Couldn't read that image ✕");
      img.src = reader.result;
    };
    reader.readAsDataURL(file);
  });

  const backdrop = $("modal-backdrop"), modalInput = $("modal-input");
  let modalSave = null;
  function openModal(title, sub, value, onSave) {
    $("modal-title").textContent = title;
    $("modal-sub").textContent = sub;
    modalInput.value = value;
    modalSave = onSave;
    backdrop.classList.add("open");
    setTimeout(() => { modalInput.focus(); modalInput.select(); }, 60);
  }
  function closeModal() { backdrop.classList.remove("open"); modalSave = null; $("modal-logo").style.display = "none"; }
  $("modal-cancel").addEventListener("click", closeModal);
  backdrop.addEventListener("pointerdown", (e) => { if (e.target === backdrop) closeModal(); });
  $("modal-save").addEventListener("click", commitModal);
  modalInput.addEventListener("keydown", (e) => {
    if (e.key === "Enter") commitModal();
    if (e.key === "Escape") closeModal();
  });
  function commitModal() {
    const v = modalInput.value.trim();
    if (v && modalSave) modalSave(v);
    closeModal();
  }

  // export / import / reset
  // Export produces customizations.js — drop it in the repo to publish your
  // names & logos to everyone who opens the public link.
  $("btn-export").addEventListener("click", () => {
    const names = {};
    MAP.shops.forEach((s) => { names[s.id] = s.name; });
    const js = "window.MALL_CUSTOM = " + JSON.stringify({ mallName, names, logos }, null, 2) + ";\n";
    const blob = new Blob([js], { type: "text/javascript" });
    const a = document.createElement("a");
    a.href = URL.createObjectURL(blob);
    a.download = "customizations.js";
    a.click();
    URL.revokeObjectURL(a.href);
    showToast("customizations.js exported — put it in the repo to publish ⬇", 3200);
  });
  $("btn-import").addEventListener("click", () => $("file-import").click());
  $("file-import").addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      try {
        let text = reader.result.trim();
        if (text.startsWith("window.MALL_CUSTOM")) {
          text = text.slice(text.indexOf("=") + 1).trim().replace(/;\s*$/, "");
        }
        applyCustom(JSON.parse(text));
        $("mall-name").textContent = mallName.toUpperCase();
        MAP.shops.forEach(refreshLabel);
        saveCustom();
        showToast("Customizations imported ✔");
      } catch (err) {
        showToast("That file doesn't look like an exported map ✕");
      }
    };
    reader.readAsText(file);
    e.target.value = "";
  });
  $("btn-resetnames").addEventListener("click", () => {
    localStorage.removeItem(STORE_KEY);
    location.reload();
  });

  $("btn-view").addEventListener("click", resetView);

  // hint
  let hintHidden = false;
  function hideHint() {
    if (hintHidden) return;
    hintHidden = true;
    $("hint").classList.add("hide");
  }
  setTimeout(hideHint, 7000);

  // debug / test handles
  window.__mall = {
    camera, controls, scene, setStart, setDest, shopsById, snapToWalkable, logos, refreshLabel,
    IS_EDITOR,
    get route() { return route; }, get startCell() { return startCell; },
  };

  // title
  $("mall-name").textContent = mallName.toUpperCase();
  $("floor-label").textContent = MAP.floorLabel + (IS_EDITOR ? " · ✏️ Editor" : "");
  renderStatus();

  // ---------- resize ----------
  window.addEventListener("resize", () => {
    camera.aspect = window.innerWidth / window.innerHeight;
    camera.updateProjectionMatrix();
    renderer.setSize(window.innerWidth, window.innerHeight);
  });

  // ---------- animation loop ----------
  const reduceMotion = window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function animate() {
    requestAnimationFrame(animate);
    const now = performance.now();
    const dt = Math.min(0.05, (now - clockEl.last) / 1000);
    clockEl.last = now;
    const t = now / 1000;

    controls.update();

    if (!reduceMotion) {
      clouds.forEach((c) => {
        c.position.x += c.userData.speed * dt;
        if (c.position.x > 300) c.position.x = -300;
      });
      fountains.forEach((f) => {
        f.userData.jet.scale.y = 1 + Math.sin(t * 3 + f.position.x) * 0.15;
      });
      // pin bounce + ring pulse
      if (pinGroup.visible) {
        pinGroup.position.y = Math.abs(Math.sin(t * 2.6)) * 0.9;
        const s = 1 + ((t * 1.2) % 1) * 1.6;
        pinRing.scale.setScalar(s);
        pinRing.material.opacity = 0.75 * (1 - ((t * 1.2) % 1));
        pinRing.position.y = 0.12 - pinGroup.position.y; // keep ring on the floor
      }
      if (flagGroup.visible) {
        flagGroup.userData.flag.rotation.y = Math.sin(t * 4) * 0.22;
      }
    }

    // destination pulse
    if (destShop && destShop._mesh) {
      const k = (Math.sin(t * 5) + 1) / 2;
      destShop._mesh.material.emissive.setHex(0xffffff);
      destShop._mesh.material.emissiveIntensity = 0.06 + k * 0.16;
    }

    // route arrows marching
    routeArrows.forEach((a) => {
      const phase = (t * 1.6 - a.i * 0.22) % 1;
      a.m.material.opacity = 0.45 + 0.55 * Math.max(0, Math.sin(phase * Math.PI));
    });

    // avatar walking
    if (route && avatarState && avatar.visible) {
      const pts = route.points;
      if (avatarState.waitUntil > now) {
        // celebrating at the door — wave!
        armL.rotation.z = Math.sin(t * 10) * 0.5 + 2.6;
        armR.rotation.z = -Math.sin(t * 10) * 0.5 - 2.6;
        legL.rotation.x = legR.rotation.x = 0;
      } else {
        if (avatarState.waitUntil !== 0) { // restart the loop
          avatarState.dist = 0; avatarState.waitUntil = 0;
          armL.rotation.z = armR.rotation.z = 0;
        }
        avatarState.dist += AVATAR_SPEED * dt;
        let d = avatarState.dist, placed = false;
        for (let i = 1; i < pts.length; i++) {
          const segLen = pts[i].distanceTo(pts[i - 1]);
          if (d <= segLen) {
            const p = pts[i - 1].clone().lerp(pts[i], d / segLen);
            avatar.position.set(p.x, 0, p.z);
            const dir = pts[i].clone().sub(pts[i - 1]).normalize();
            const targetYaw = Math.atan2(dir.x, dir.z);
            let dy = targetYaw - avatar.rotation.y;
            while (dy > Math.PI) dy -= Math.PI * 2;
            while (dy < -Math.PI) dy += Math.PI * 2;
            avatar.rotation.y += dy * Math.min(1, dt * 10);
            placed = true;
            break;
          }
          d -= segLen;
        }
        if (!placed) { // arrived
          const end = pts[pts.length - 1];
          avatar.position.set(end.x, 0, end.z);
          avatarState.waitUntil = now + 1800;
          if (!avatarState.celebrated) {
            avatarState.celebrated = true;
            if (!reduceMotion) burstConfetti(end);
          }
        }
        // walk cycle
        const sw = Math.sin(t * 11) * 0.75;
        legL.rotation.x = sw; legR.rotation.x = -sw;
        armL.rotation.x = -sw * 0.8; armR.rotation.x = sw * 0.8;
        avatar.position.y = Math.abs(Math.sin(t * 11)) * 0.12;
      }
    }

    // confetti
    for (let i = confetti.length - 1; i >= 0; i--) {
      const c = confetti[i];
      c.life -= dt;
      if (c.life <= 0) { scene.remove(c.m); confetti.splice(i, 1); continue; }
      c.vel.y -= 12 * dt;
      c.m.position.addScaledVector(c.vel, dt);
      c.m.rotation.x += c.spin.x * dt;
      c.m.rotation.y += c.spin.y * dt;
      c.m.material.opacity = Math.min(1, c.life);
    }

    // camera tweens
    if (targetTween) {
      targetTween.t += dt / 0.8;
      const k = targetTween.t >= 1 ? 1 : 1 - Math.pow(1 - targetTween.t, 3);
      controls.target.lerpVectors(targetTween.from, targetTween.to, k);
      if (targetTween.t >= 1) targetTween = null;
    }
    if (camTween) {
      camTween.t += dt / 0.9;
      const k = camTween.t >= 1 ? 1 : 1 - Math.pow(1 - camTween.t, 3);
      camera.position.lerpVectors(camTween.fromP, camTween.toP, k);
      controls.target.lerpVectors(camTween.fromT, camTween.toT, k);
      if (camTween.t >= 1) camTween = null;
    }

    // label LOD (cheap, every 12th frame)
    if ((animate.frame = (animate.frame || 0) + 1) % 12 === 0) {
      const camPos = camera.position;
      const v = new THREE.Vector3();
      labelSprites.forEach((e) => {
        if (e.always || !e.thr) { e.spr.visible = true; return; }
        e.spr.getWorldPosition(v);
        e.spr.visible = camPos.distanceTo(v) < e.thr;
      });
    }

    renderer.render(scene, camera);
  }
  animate();
})();
