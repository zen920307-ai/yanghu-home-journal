import * as T from './three.js';
export function start(view) {
  const host = view.querySelector('.scene');
  const renderer = new T.WebGLRenderer({ antialias: true, alpha: true });
  renderer.setPixelRatio(Math.min(2, devicePixelRatio));
  host.append(renderer.domElement);
  const scene = new T.Scene(),
    camera = new T.OrthographicCamera(-1, 1, 1, -1, 1, 5500);
  const mats = new Map(),
    unit = new T.BoxGeometry(),
    floorMeshes = [],
    panels = [];
  function material(color) {
    if (!mats.has(color)) mats.set(color, new T.MeshStandardMaterial({ color, roughness: 0.82 }));
    return mats.get(color);
  }
  function mesh(geometry, color, x, y, z) {
    const obj = new T.Mesh(geometry, typeof color === 'string' ? material(color) : color);
    obj.position.set(x, y, z);
    scene.add(obj);
    return obj;
  }
  function box(x, z, width, depth, height, color, y = 0) {
    const o = mesh(unit, color, x, y + height / 2, z);
    o.scale.set(width, height, depth);
    return o;
  }
  function disc(x, z, r, height, color, y = 0) {
    return mesh(new T.CylinderGeometry(r, r, height, 48), color, x, y + height / 2, z);
  }
  const wood = '#886044',
    ivory = '#fff6e6',
    brown = '#472f24',
    stone = '#c4b39c',
    metal = '#3b3c37',
    soft = '#e5d6bc';
  scene.add(new T.HemisphereLight(0xfff6ea, 0xeedac6, 1.7));
  const sun = new T.DirectionalLight(0xfff4de, 2.1);
  sun.position.set(-350, 950, 630);
  scene.add(sun);
  function polygon(path, color, y, thickness) {
    const pairs = path.match(/[MHVL][^MHVLZ]+/g);
    let x = 0,
      z = 0;
    const points = pairs.map((command) => {
      const a = command.slice(1).split(' ').map(Number);
      if (command[0] === 'H') x = a[0];
      else if (command[0] === 'V') z = a[0];
      else [x, z] = a;
      return new T.Vector2(x, -z);
    });
    const geo = new T.ExtrudeGeometry(new T.Shape(points), { depth: thickness, bevelEnabled: false });
    geo.rotateX(-Math.PI / 2);
    return mesh(geo, color, 0, y, 0);
  }
  for (const room of ROOMS) {
    const o = polygon(room.path, wet.split(' ').includes(room.id) ? '#b4beb9' : '#ede5d9', -9, 9);
    o.userData.id = room.id;
    floorMeshes.push(o);
  }
  const lines = [];
  for (let x = 225; x < 1154; x += 65) {
    const top = x < 422 ? 816 : x < 861 ? 435 : x < 1024 ? 460 : 395;
    const bottom = x < 780 ? 1151 : Math.min(1196, 1196 - Math.max(0, x - 1100) * 0.77);
    lines.push(x, 0.12, top, x, 0.12, bottom);
  }
  for (let z = 414; z < 1196; z += 32.5) {
    lines.push(
      z < 435 ? 1024 : z < 816 ? 422 : z < 1151 ? 215 : 780,
      0.12,
      z,
      1154 - Math.max(0, z - 1154) * 1.29,
      0.12,
      z,
    );
    if (z >= 435 && z < 460) lines.splice(-3, 3, 861, 0.12, z, 1024, 0.12, z, 1154, 0.12, z);
  }
  const joints = new T.LineSegments(
    new T.BufferGeometry().setAttribute('position', new T.Float32BufferAttribute(lines, 3)),
    new T.LineBasicMaterial({ color: 0x877a67, opacity: 0.23, transparent: true }),
  );
  scene.add(joints);
  const walls = [];
  function wall(x, z, u, v, h = 78, c = '#f4ead7', w = 6) {
    const o = box((x + u) / 2, (z + v) / 2, Math.hypot(x - u, z - v) + 1, w, h, c);
    o.rotation.y = -Math.atan2(v - z, u - x);
    walls.push(o);
    return o;
  }
  // All retained segments and openings follow the dimensioned SVG.
  for (const part of new DOMParser()
    .parseFromString('<svg>' + bayDrawing + '</svg>', 'image/svg+xml')
    .querySelectorAll('path')) {
    if (!['5', '7', '8'].includes(part.getAttribute('stroke-width'))) continue;
    if (part.getAttribute('d').includes('A')) continue;
    let x, z;
    for (const token of part.getAttribute('d').match(/[MHVL][^MHVL]+/g)) {
      const a = token.slice(1).trim().split(/ +/).map(Number);
      const u = token[0] === 'V' ? x : a[0],
        v = token[0] === 'H' ? z : token[0] === 'V' ? a[0] : a[1];
      if (token[0] !== 'M')
        wall(
          x,
          z,
          u,
          v,
          part.getAttribute('stroke-width') === '8' ? 90 : 76,
          part.getAttribute('stroke-width') === '8' ? '#817667' : ivory,
        );
      x = u;
      z = v;
    }
  }
  const glass = new T.MeshPhysicalMaterial({
    color: '#87bfce',
    transparent: true,
    opacity: 0.21,
    depthWrite: false,
  });
  function windowRun(x, z, u, v, num, base = 0) {
    const h = 105 - base;
    const panel = box(
      (x + u) / 2,
      (z + v) / 2,
      Math.abs(x - u) || 2,
      Math.abs(z - v) || 2,
      h,
      glass,
      base,
    );
    panels.push(panel);
    for (let i = 0; i <= num; i++)
      panels.push(box(x + ((u - x) * i) / num, z + ((v - z) * i) / num, 2, 2, h, metal, base));
    panels.push(
      box((x + u) / 2, (z + v) / 2, Math.abs(x - u) || 2, Math.abs(z - v) || 2, 2, metal, 104),
    );
  }
  windowRun(1153, 646, 1153, 1049, 6);
  windowRun(1153, 1073, 1153, 1151, 1);
  windowRun(797, 1195, 1093, 1195, 5);
  windowRun(896, 460, 982, 460, 2, 46);
  windowRun(1042, 395, 1135, 395, 2, 46);
  windowRun(1154, 452, 1154, 588, 2, 40);
  for (const [a, b, z, sign] of [
    [458, 568, 435, -1],
    [592, 676, 435, -1],
    [691, 854, 435, -1],
    [225, 316, 1151, 1],
    [332, 574, 1151, 1],
    [589, 769, 1151, 1],
  ]) {
    box((a + b) / 2, z + sign * 11, b - a, 22, 24, stone);
    windowRun(a, z + sign * 22, b, z + sign * 22, 3, 24);
    for (const x of [a, b]) wall(x, z, x, z + sign * 22);
  }
  function cabinet(x, z, w, d, h, count = 4) {
    box(x, z, w, d, h, ivory);
    for (let i = 1; i < count; i++) {
      if (w > d) box(x - w / 2 + (i * w) / count, z, 0.8, d + 0.5, h + 0.4, stone);
      else box(x, z - d / 2 + (i * d) / count, w + 0.5, 0.8, h + 0.4, stone);
    }
  }
  cabinet(348, 835, 244, 28, 100, 8);
  cabinet(233, 885, 25, 65, 90, 3);
  for (const z of [741, 802]) cabinet(502, z, 140, 18, 80, 5);
  cabinet(505, 711, 130, 19, 23);
  box(505, 711, 130, 20, 2, wood, 23);
  cabinet(880, 541, 28, 144, 45);
  cabinet(955, 475, 122, 24, 45);
  cabinet(1085, 414, 109, 29, 98);
  cabinet(768, 644, 145, 26, 44);
  box(768, 644, 147, 27, 3, wood, 44);
  box(1012, 558, 166, 43, 45, wood);
  box(1012, 558, 173, 48, 4, '#e4d6c4', 45);
  box(951, 475, 42, 16, 2, metal, 45);
  for (let z of [522, 542]) disc(880, z, 7, 1, metal, 45);
  disc(928, 713, 17, 38, brown);
  disc(928, 713, 41, 4, wood, 38);
  for (let i = 0; i < 6; i++) {
    const a = (i * Math.PI) / 3,
      x = 928 + 58 * Math.cos(a),
      z = 713 + 58 * Math.sin(a);
    disc(x, z, 9, 22, brown);
    disc(x, z, 12, 5, soft, 22);
    box(x + 10 * Math.cos(a), z + 10 * Math.sin(a), 21, 3, 19, wood, 24).rotation.y = Math.PI / 2 - a;
  }
  // Left media elevation is continuous across the bathroom and study.
  box(788, 954, 9, 206, 99, wood);
  box(794, 954, 4, 136, 74, '#161b1e', 24);
  box(798, 954, 21, 202, 8, brown, 5);
  box(800, 958, 4, 83, 7, '#211710', 14);
  box(803, 958, 2, 78, 2, new T.MeshBasicMaterial({ color: '#ffad53' }), 15);
  box(914, 978, 166, 202, 1, '#d3baa0');
  polygon('M963 856H1021V1064L975 1075L940 1054L960 1000L970 964L963 951Z', soft, 2, 21);
  for (let i = 0; i < 4; i++) box(1013, 882 + i * 51, 14, 50, 19, ivory, 22);
  box(991, 862, 55, 11, 15, ivory, 23);
  box(962, 875, 4, 20, 28, brown);
  box(962, 875, 20, 21, 2, wood, 28);
  for (let z of [891, 918, 1026])
    box(1001, z, 10, 21, 18, z === 918 ? brown : wood, 23).rotation.z = 0.26;
  function bed(x, z, width, direction) {
    box(x, z, 112, width, 13, wood);
    box(x, z, 110, width - 2, 13, ivory, 13);
    box(x - direction * 16, z, 70, width, 3, '#b1ac96', 26);
    box(x + direction * 56, z, 6, width + 28, 59, wood);
    for (let side of [-1, 1]) {
      box(x + direction * 36, z + side * width * 0.22, 25, width * 0.4, 7, '#fffaf3', 26);
      disc(x + direction * 42, z + side * (width / 2 + 12), 9, 23, wood);
    }
  }
  bed(522, 1044, 99, 1);
  bed(485, 526, 79, -1);
  bed(797, 520, 66, 1);
  cabinet(343, 1044, 22, 70, 39);
  cabinet(502, 605, 126, 24, 94);
  cabinet(783, 606, 139, 22, 39);
  box(610, 1049, 36, 151, 40, wood);
  cabinet(760, 1050, 29, 147, 96);
  for (const z of [1014, 1081]) {
    box(603, z, 5, 40, 23, metal, 45);
    disc(646, z, 14, 23, brown);
  }
  for (const [x, z] of [
    [220, 928],
    [676, 819],
    [589, 439],
  ]) {
    box(x + 25, z + 20, 40, 22, 40, ivory);
    disc(x + 24, z + 21, 9, 5, '#f9f8f3', 40);
    disc(x + 70, z + 37, 11, 22, ivory);
    box(x + 70, z + 24, 22, 8, 32, ivory);
  }
  const targets = {
    living: [934, 985],
    master: [450, 990],
    closet: [362, 880],
    kitchen: [1007, 516],
    entry: [512, 671],
    store: [509, 768],
    study: [682, 1045],
    guest: [631, 489],
    ensuite: [725, 895],
    bath: [266, 1037],
    dining: [813, 722],
    child: [768, 530],
    parents: [506, 520],
  };
  const tags = ROOMS.map((r) => {
    let tag = document.createElement('span');
    tag.textContent = r.name.split(' ·')[0];
    host.append(tag);
    return [tag, r.id];
  });
  let yaw = -0.22,
    elev = 1.1,
    scale = 1,
    center = [684, 795],
    chosen = 'living';
  function render() {
    const w = host.clientWidth,
      h = host.clientHeight;
    if (!w || !h) return;
    renderer.setSize(w, h, false);
    const extent = Math.max(1160 / w, 1150 / h) / scale;
    Object.assign(camera, {
      left: (-w * extent) / 2,
      right: (w * extent) / 2,
      top: (h * extent) / 2,
      bottom: (-h * extent) / 2,
    });
    camera.position.set(
      center[0] + 2000 * Math.sin(yaw) * Math.cos(elev),
      2000 * Math.sin(elev),
      center[1] + 2000 * Math.cos(yaw) * Math.cos(elev),
    );
    camera.lookAt(center[0], 0, center[1]);
    camera.updateProjectionMatrix();
    camera.updateMatrixWorld();
    for (const [tag, id] of tags) {
      let [x, z] = targets[id];
      let p = new T.Vector3(x, 50, z).project(camera);
      tag.hidden =
        scale > 1.6 ||
        elev < 0.72 ||
        (w < 520 && !['master', 'living', 'dining', 'kitchen', 'study'].includes(id));
      tag.style.left = (1 + p.x) * 50 + '%';
      tag.style.top = (1 - p.y) * 50 + '%';
    }
    for (const o of floorMeshes) {
      o.material = material(
        o.userData.id === chosen
          ? '#d8cbb2'
          : wet.split(' ').includes(o.userData.id)
            ? '#b4beb9'
            : '#ede5d9',
      );
    }
    renderer.render(scene, camera);
    view.dataset.id = chosen;
    el('place').textContent = ROOMS.find((r) => r.id === chosen).name + ' · 点下方按钮进入设计全景';
  }
  const resize = new ResizeObserver(render);
  resize.observe(host);
  const canvas = renderer.domElement;
  let down;
  canvas.onpointerdown = (e) => {
    down = [e.clientX, e.clientY, yaw, elev];
    canvas.setPointerCapture(e.pointerId);
  };
  canvas.onpointermove = (e) => {
    if (!down) return;
    yaw = down[2] - (e.clientX - down[0]) * 0.009;
    elev = T.MathUtils.clamp(down[3] + (e.clientY - down[1]) * 0.006, 0.23, 1.569);
    render();
  };
  canvas.onpointercancel = () => (down = null);
  canvas.onpointerup = (e) => {
    if (down && Math.hypot(e.clientX - down[0], e.clientY - down[1]) < 6) {
      const b = canvas.getBoundingClientRect(),
        ray = new T.Raycaster();
      ray.setFromCamera(
        new T.Vector2(
          (2 * (e.clientX - b.left)) / b.width - 1,
          1 - (2 * (e.clientY - b.top)) / b.height,
        ),
        camera,
      );
      const hit = ray.intersectObjects(floorMeshes)[0];
      if (hit) {
        chosen = hit.object.userData.id;
        center = targets[chosen];
        scale = 2.35;
      }
    }
    down = null;
    render();
  };
  const action = (name, fn) =>
    (view.querySelector('[data-' + name + ']').onclick = () => {
      fn();
      render();
    });
  action('reset', () => {
    center = [684, 795];
    scale = 1.15;
    yaw = 0;
    elev = 1.569;
  });
  action('switch', () => {
    center = [684, 795];
    scale = 1;
    yaw = -0.22;
    elev = 1.1;
  });
  action('plus', () => (scale = Math.min(scale * 1.3, 5)));
  action('minus', () => (scale = Math.max(scale / 1.3, 0.7)));
  view.dispose = () => {
    resize.disconnect();
    scene.traverse((o) => {
      o.geometry?.dispose();
      o.material?.dispose();
    });
    renderer.dispose();
  };
  render();
}
