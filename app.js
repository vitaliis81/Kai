import * as THREE from "three";
import { MindARThree } from "mindar-image-three";

const container = document.querySelector("#ar-container");
const intro = document.querySelector("#intro");
const message = document.querySelector("#message");
const status = document.querySelector("#status");
const startButton = document.querySelector("#start");
const replayButton = document.querySelector("#replay");

let mindarThree;
let started = false;

// Процедурная генерация текстуры шерсти (мягкие ворсинки + естественные переходы оттенков)
function createFurTexture(baseHex, lightHex, darkHex, size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  ctx.fillStyle = baseHex;
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 65; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 18 + Math.random() * 42;
    const grad = ctx.createRadialGradient(x, y, 2, x, y, r);
    grad.addColorStop(0, Math.random() > 0.45 ? lightHex : darkHex);
    grad.addColorStop(1, "rgba(255,255,255,0)");
    ctx.globalAlpha = 0.14;
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.lineWidth = 1.1;
  for (let i = 0; i < 2600; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const len = 6 + Math.random() * 14;
    const sway = (Math.random() - 0.5) * 4;
    ctx.strokeStyle = Math.random() > 0.48 ? lightHex : darkHex;
    ctx.globalAlpha = 0.22 + Math.random() * 0.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + sway * 0.6, y + len * 0.5, x + sway, y + len);
    ctx.stroke();
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Новогодняя текстура для галстука (праздничная шотландка с золотыми нитями и снежинками)
function createFestiveTieTexture(size = 256) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");

  // Глубокий праздничный красный фон
  ctx.fillStyle = "#b81422";
  ctx.fillRect(0, 0, size, size);

  // Зелёные и тёмно-бордовые полосы (тартан)
  ctx.fillStyle = "rgba(18, 92, 46, 0.55)";
  for (let i = 0; i < size; i += 48) {
    ctx.fillRect(i, 0, 18, size);
    ctx.fillRect(0, i, size, 18);
  }

  // Тонкие золотые нити
  ctx.strokeStyle = "#f7d468";
  ctx.lineWidth = 2;
  for (let i = 9; i < size; i += 48) {
    ctx.beginPath();
    ctx.moveTo(i, 0);
    ctx.lineTo(i, size);
    ctx.stroke();

    ctx.beginPath();
    ctx.moveTo(0, i);
    ctx.lineTo(size, i);
    ctx.stroke();
  }

  // Маленькие золотые звёздочки/снежинки в клетках
  ctx.fillStyle = "#fff3c4";
  for (let x = 33; x < size; x += 48) {
    for (let y = 33; y < size; y += 48) {
      ctx.beginPath();
      ctx.arc(x, y, 2.5, 0, Math.PI * 2);
      ctx.fill();
    }
  }

  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.repeat.set(2, 3);
  tex.colorSpace = THREE.SRGBColorSpace;
  return tex;
}

// Рельефная карта неровностей для мочки носа
function createNoseBumpTexture(size = 128) {
  const canvas = document.createElement("canvas");
  canvas.width = size;
  canvas.height = size;
  const ctx = canvas.getContext("2d");
  ctx.fillStyle = "#808080";
  ctx.fillRect(0, 0, size, size);

  for (let i = 0; i < 420; i++) {
    const x = Math.random() * size;
    const y = Math.random() * size;
    const r = 1.5 + Math.random() * 2.5;
    ctx.fillStyle = Math.random() > 0.35 ? "#b8b8b8" : "#4a4a4a";
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
  }
  const tex = new THREE.CanvasTexture(canvas);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  return tex;
}

// Детализированный сидящий золотистый ретривер в шапочке Санты и новогоднем галстуке
function makeGoldenRetriever() {
  const dog = new THREE.Group();

  const furMainTex = createFurTexture("#f2ddb6", "#fff4dc", "#dcc08e");
  const furChestTex = createFurTexture("#fbf0d9", "#ffffff", "#e7d2aa");
  const furGoldTex = createFurTexture("#e4c189", "#f6e2be", "#c99f62");
  const tieTex = createFestiveTieTexture();
  const noseBump = createNoseBumpTexture();

  const coatMain = new THREE.MeshStandardMaterial({
    map: furMainTex,
    bumpMap: furMainTex,
    bumpScale: 0.015,
    roughness: 0.88,
    metalness: 0.01
  });
  const coatChest = new THREE.MeshStandardMaterial({
    map: furChestTex,
    bumpMap: furChestTex,
    bumpScale: 0.018,
    roughness: 0.92,
    metalness: 0.0
  });
  const coatGold = new THREE.MeshStandardMaterial({
    map: furGoldTex,
    bumpMap: furGoldTex,
    bumpScale: 0.015,
    roughness: 0.85,
    metalness: 0.02
  });
  const earMat = new THREE.MeshStandardMaterial({
    map: furGoldTex,
    bumpMap: furGoldTex,
    bumpScale: 0.014,
    color: 0xf0d5a8,
    roughness: 0.86,
    metalness: 0.02
  });
  const muzzleMat = new THREE.MeshStandardMaterial({
    map: furChestTex,
    bumpMap: furChestTex,
    bumpScale: 0.008,
    color: 0xfff8eb,
    roughness: 0.78,
    metalness: 0.01
  });
  const noseMat = new THREE.MeshStandardMaterial({
    color: 0x4b3532,
    bumpMap: noseBump,
    bumpScale: 0.012,
    roughness: 0.32,
    metalness: 0.08
  });
  const nostrilMat = new THREE.MeshStandardMaterial({ color: 0x1a1110, roughness: 0.7 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x241a19, roughness: 0.38, metalness: 0.05 });
  const mouthInnerMat = new THREE.MeshStandardMaterial({ color: 0x5c2329, roughness: 0.6 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xeb8495, roughness: 0.32, metalness: 0.04 });
  const toothMat = new THREE.MeshStandardMaterial({ color: 0xfbf8f0, roughness: 0.25 });

  // Материалы для шапочки Санты и новогоднего галстука
  const santaVelvetMat = new THREE.MeshStandardMaterial({
    color: 0xc91828,
    roughness: 0.65,
    metalness: 0.05
  });
  const santaFluffMat = new THREE.MeshStandardMaterial({
    map: furChestTex,
    bumpMap: furChestTex,
    bumpScale: 0.022,
    color: 0xffffff,
    roughness: 0.92,
    metalness: 0.0
  });
  const tieFabricMat = new THREE.MeshStandardMaterial({
    map: tieTex,
    bumpMap: tieTex,
    bumpScale: 0.006,
    roughness: 0.55,
    metalness: 0.12
  });
  const goldBellMat = new THREE.MeshStandardMaterial({
    color: 0xf5c84c,
    roughness: 0.25,
    metalness: 0.75
  });

  // Материалы для выразительных живых глаз
  const scleraMat = new THREE.MeshStandardMaterial({ color: 0x3b281c, roughness: 0.35 });
  const irisMat = new THREE.MeshStandardMaterial({ color: 0x5c3618, roughness: 0.2, metalness: 0.05 });
  const pupilMat = new THREE.MeshStandardMaterial({ color: 0x0b0806, roughness: 0.1 });
  const corneaMat = new THREE.MeshPhysicalMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.28,
    roughness: 0.05,
    metalness: 0.0,
    reflectivity: 1.0,
    clearcoat: 1.0,
    clearcoatRoughness: 0.04
  });
  const eyelidMat = new THREE.MeshStandardMaterial({ color: 0x261b17, roughness: 0.55 });
  const shineMat = new THREE.MeshBasicMaterial({ color: 0xffffff, toneMapped: false });

  function ellipsoid(parent, material, pos, scale, rot = [0, 0, 0], segments = 24) {
    const mesh = new THREE.Mesh(
      new THREE.SphereGeometry(1, segments, Math.max(12, segments - 4)),
      material
    );
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rot);
    parent.add(mesh);
    return mesh;
  }

  function furTuft(parent, material, pos, scale, rot = [0, 0, 0]) {
    const geo = new THREE.ConeGeometry(1, 2.2, 12, 1);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rot);
    parent.add(mesh);
    return mesh;
  }

  // 1. Туловище
  ellipsoid(dog, coatMain, [0, -0.20, 0.50], [0.54, 0.56, 0.50], [0.22, 0, 0], 32);
  ellipsoid(dog, coatMain, [0, 0.02, 0.98], [0.47, 0.45, 0.56], [-0.14, 0, 0], 32);
  ellipsoid(dog, coatGold, [0, -0.24, 0.88], [0.44, 0.40, 0.50], [0.24, 0, 0], 24);
  ellipsoid(dog, coatMain, [0, 0.12, 1.46], [0.35, 0.35, 0.34], [-0.12, 0, 0], 28);

  // Пышная грудка
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.26, 1.06);
  dog.add(chestGroup);

  ellipsoid(chestGroup, coatChest, [0, 0.05, -0.02], [0.42, 0.32, 0.46], [-0.18, 0, 0], 28);

  const chestTufts = [
    [0, 0.22, 0.24, 0.13, 0.16, 0.09, [1.65, 0, 0]],
    [-0.15, 0.19, 0.20, 0.12, 0.15, 0.08, [1.62, 0, -0.18]],
    [0.15, 0.19, 0.20, 0.12, 0.15, 0.08, [1.62, 0, 0.18]],
    [0, 0.26, 0.02, 0.14, 0.18, 0.10, [1.72, 0, 0.05]],
    [-0.17, 0.22, -0.02, 0.12, 0.16, 0.09, [1.68, 0, -0.22]],
    [0.17, 0.22, -0.02, 0.12, 0.16, 0.09, [1.68, 0, 0.22]],
    [0, 0.27, -0.22, 0.15, 0.19, 0.10, [1.78, 0, -0.06]],
    [-0.14, 0.24, -0.25, 0.12, 0.17, 0.09, [1.75, 0, -0.15]],
    [0.14, 0.24, -0.25, 0.12, 0.17, 0.09, [1.75, 0, 0.15]],
    [0, 0.23, -0.42, 0.13, 0.16, 0.09, [1.85, 0, 0.04]]
  ];
  for (const [tx, ty, tz, sx, sy, sz, rot] of chestTufts) {
    furTuft(chestGroup, coatChest, [tx, ty, tz], [sx, sy, sz], rot);
  }

  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.36;
    const nx = Math.sin(angle) * 0.34;
    const ny = Math.cos(angle) * 0.32 + 0.12;
    furTuft(dog, coatChest, [nx, ny, 1.46], [0.09, 0.14, 0.07], [1.7, 0, -angle]);
  }

  // Новогодний галстук на шее и грудке
  const tieCollar = new THREE.Mesh(
    new THREE.TorusGeometry(0.365, 0.032, 12, 36),
    tieFabricMat
  );
  tieCollar.position.set(0, 0.13, 1.45);
  tieCollar.rotation.set(-0.14, 0, 0);
  dog.add(tieCollar);

  const tiePivot = new THREE.Group();
  tiePivot.position.set(0, 0.48, 1.41);
  tiePivot.rotation.set(-0.18, 0, 0);
  dog.add(tiePivot);

  // Узел галстука
  ellipsoid(tiePivot, tieFabricMat, [0, 0.02, -0.02], [0.075, 0.055, 0.068], [0, 0, 0], 18);

  // Золотой бубенчик под узлом галстука
  const bell = ellipsoid(tiePivot, goldBellMat, [0, 0.055, -0.07], [0.032, 0.032, 0.032], [0, 0, 0], 16);
  ellipsoid(tiePivot, lipMat, [0, 0.082, -0.075], [0.012, 0.008, 0.012], [0, 0, 0], 10);

  // Лопасть (полотно) галстука, аккуратно лежащая поверх пушистой грудки
  const tieBladeShape = new THREE.Shape();
  tieBladeShape.moveTo(-0.042, 0);
  tieBladeShape.lineTo(0.042, 0);
  tieBladeShape.lineTo(0.095, -0.44);
  tieBladeShape.lineTo(0, -0.55);
  tieBladeShape.lineTo(-0.095, -0.44);
  tieBladeShape.closePath();

  const tieBladeGeo = new THREE.ExtrudeGeometry(tieBladeShape, {
    depth: 0.018,
    bevelEnabled: true,
    bevelSegments: 3,
    steps: 1,
    bevelSize: 0.008,
    bevelThickness: 0.008
  });
  const tieBlade = new THREE.Mesh(tieBladeGeo, tieFabricMat);
  // Разворачиваем лопасть так, чтобы она спускалась по +Y/-Z вдоль груди
  tieBlade.position.set(0, 0.035, -0.06);
  tieBlade.rotation.set(Math.PI * 0.42, 0, 0);
  tiePivot.add(tieBlade);

  // 2. Передние лапы
  for (const side of [-1, 1]) {
    ellipsoid(dog, coatMain, [side * 0.26, 0.18, 0.72], [0.155, 0.165, 0.56], [-0.05, side * 0.04, 0], 24);
    ellipsoid(dog, coatMain, [side * 0.26, 0.24, 0.22], [0.125, 0.13, 0.14], [0, 0, 0], 18);

    for (let h = 0; h < 4; h++) {
      furTuft(
        dog,
        coatChest,
        [side * 0.29, 0.04, 0.85 - h * 0.16],
        [0.07, 0.13, 0.06],
        [2.2, 0, side * 0.25]
      );
    }

    ellipsoid(dog, coatChest, [side * 0.26, 0.34, 0.11], [0.16, 0.22, 0.11], [0, 0, side * -0.04], 22);

    const toeOffsets = [-0.075, -0.025, 0.025, 0.075];
    for (let idx = 0; idx < toeOffsets.length; idx++) {
      const tx = side * 0.26 + toeOffsets[idx];
      const forwardBoost = (idx === 1 || idx === 2) ? 0.03 : 0.0;
      ellipsoid(dog, coatMain, [tx, 0.48 + forwardBoost, 0.085], [0.036, 0.078, 0.062], [0.22, 0, 0], 14);
      ellipsoid(dog, lipMat, [tx, 0.55 + forwardBoost, 0.05], [0.012, 0.026, 0.014], [0.45, 0, 0], 8);
    }
  }

  // 3. Задние согнутые лапы
  for (const side of [-1, 1]) {
    ellipsoid(dog, coatGold, [side * 0.45, -0.16, 0.38], [0.21, 0.35, 0.31], [0.35, 0, side * -0.24], 24);
    ellipsoid(dog, coatMain, [side * 0.48, 0.02, 0.22], [0.15, 0.24, 0.16], [0.15, 0, side * -0.20], 18);
    ellipsoid(dog, coatChest, [side * 0.49, 0.14, 0.10], [0.145, 0.21, 0.10], [0, 0, side * -0.20], 20);
    for (let t = -1; t <= 1; t++) {
      ellipsoid(
        dog,
        coatMain,
        [side * 0.49 + t * 0.042, 0.30, 0.08],
        [0.034, 0.068, 0.055],
        [0.2, 0, side * -0.20],
        12
      );
    }
  }

  // 4. Пушистый хвост
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.56, 0.24);
  tailPivot.rotation.z = -0.38;
  dog.add(tailPivot);

  ellipsoid(tailPivot, coatMain, [0, -0.24, -0.03], [0.15, 0.30, 0.13], [-0.12, 0, 0], 20);
  ellipsoid(tailPivot, coatChest, [0, -0.50, -0.05], [0.18, 0.32, 0.14], [-0.06, 0, 0], 20);
  ellipsoid(tailPivot, coatChest, [0, -0.74, -0.03], [0.13, 0.22, 0.11], [0.05, 0, 0], 18);

  for (let i = 0; i < 5; i++) {
    furTuft(
      tailPivot,
      coatChest,
      [-0.08, -0.22 - i * 0.12, -0.06],
      [0.08, 0.16, 0.06],
      [1.8, 0, -0.55]
    );
  }

  // 5. Голова золотистого ретривера
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.22, 1.82);
  headGroup.rotation.z = 0.07;
  dog.add(headGroup);

  ellipsoid(headGroup, coatMain, [0, -0.02, 0.05], [0.41, 0.40, 0.38], [0, 0, 0], 32);
  ellipsoid(headGroup, coatGold, [0, 0.05, 0.26], [0.32, 0.30, 0.21], [0.18, 0, 0], 26);
  ellipsoid(headGroup, coatMain, [-0.14, 0.22, 0.21], [0.14, 0.12, 0.11], [0.22, -0.15, 0.15], 20);
  ellipsoid(headGroup, coatMain, [0.14, 0.22, 0.21], [0.14, 0.12, 0.11], [0.22, 0.15, -0.15], 20);

  ellipsoid(headGroup, coatMain, [-0.25, 0.08, -0.05], [0.21, 0.23, 0.20], [0, 0, 0.12], 22);
  ellipsoid(headGroup, coatMain, [0.25, 0.08, -0.05], [0.21, 0.23, 0.20], [0, 0, -0.12], 22);
  furTuft(headGroup, coatChest, [-0.34, -0.02, -0.14], [0.09, 0.14, 0.08], [2.1, 0, -0.4]);
  furTuft(headGroup, coatChest, [0.34, -0.02, -0.14], [0.09, 0.14, 0.08], [2.1, 0, 0.4]);

  // Праздничная шапочка Санты (слегка набок на макушке, с пушистой опушкой и помпоном)
  const hatGroup = new THREE.Group();
  hatGroup.position.set(-0.04, 0.0, 0.34);
  hatGroup.rotation.set(-0.18, 0.16, 0.08);
  headGroup.add(hatGroup);

  // Белый пушистый ободок шапки (состоит из множества мягких пушистых шариков)
  const brimCount = 18;
  for (let i = 0; i < brimCount; i++) {
    const a = (i / brimCount) * Math.PI * 2;
    const bx = Math.cos(a) * 0.28;
    const by = Math.sin(a) * 0.27;
    const r = 0.068 + Math.sin(i * 3.1) * 0.01;
    ellipsoid(hatGroup, santaFluffMat, [bx, by, 0], [r, r, r * 0.85], [0, 0, 0], 14);
  }

  // Красный бархатный колпак, изогнутый набок к левому уху
  const hatBase = new THREE.Mesh(
    new THREE.ConeGeometry(0.26, 0.44, 24),
    santaVelvetMat
  );
  hatBase.position.set(-0.02, -0.01, 0.21);
  hatBase.rotation.set(Math.PI * 0.5, 0, 0.15);
  hatGroup.add(hatBase);

  // Изгиб колпака в сторону
  const hatBend = ellipsoid(hatGroup, santaVelvetMat, [-0.11, -0.03, 0.39], [0.13, 0.13, 0.16], [0.1, -0.55, 0], 18);
  const hatTip = new THREE.Mesh(
    new THREE.ConeGeometry(0.11, 0.26, 20),
    santaVelvetMat
  );
  hatTip.position.set(-0.23, -0.05, 0.37);
  hatTip.rotation.set(Math.PI * 0.5, 0, 1.15);
  hatGroup.add(hatTip);

  // Пушистый белый помпон на кончике колпака (будет покачиваться при движении!)
  const pomponPivot = new THREE.Group();
  pomponPivot.position.set(-0.34, -0.07, 0.32);
  hatGroup.add(pomponPivot);

  ellipsoid(pomponPivot, santaFluffMat, [0, 0, 0], [0.085, 0.085, 0.085], [0, 0, 0], 18);
  for (let p = 0; p < 6; p++) {
    const pa = (p / 6) * Math.PI * 2;
    ellipsoid(
      pomponPivot,
      santaFluffMat,
      [Math.cos(pa) * 0.045, Math.sin(pa) * 0.045, (p % 2 === 0 ? 0.03 : -0.03)],
      [0.052, 0.052, 0.052],
      [0, 0, 0],
      10
    );
  }

  // Морда (+Y вперед)
  ellipsoid(headGroup, muzzleMat, [0, 0.35, -0.02], [0.21, 0.27, 0.165], [-0.06, 0, 0], 28);
  ellipsoid(headGroup, muzzleMat, [-0.105, 0.42, -0.075], [0.135, 0.195, 0.125], [0.04, 0, 0.14], 22);
  ellipsoid(headGroup, muzzleMat, [0.105, 0.42, -0.075], [0.135, 0.195, 0.125], [0.04, 0, -0.14], 22);

  // Мочка носа с ноздрями и влажным бликом
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.60, 0.045);
  headGroup.add(noseGroup);

  ellipsoid(noseGroup, noseMat, [0, 0, 0], [0.112, 0.082, 0.076], [0, 0, 0], 26);
  ellipsoid(noseGroup, noseMat, [-0.048, 0.015, 0.012], [0.065, 0.055, 0.055], [0, 0, 0], 18);
  ellipsoid(noseGroup, noseMat, [0.048, 0.015, 0.012], [0.065, 0.055, 0.055], [0, 0, 0], 18);
  ellipsoid(noseGroup, nostrilMat, [-0.048, 0.068, 0.012], [0.026, 0.016, 0.022], [0, 0.25, -0.2], 14);
  ellipsoid(noseGroup, nostrilMat, [0.048, 0.068, 0.012], [0.026, 0.016, 0.022], [0, -0.25, 0.2], 14);
  ellipsoid(noseGroup, shineMat, [-0.032, 0.042, 0.066], [0.032, 0.016, 0.010], [-0.3, 0, 0.2], 10);
  ellipsoid(noseGroup, shineMat, [0.032, 0.042, 0.066], [0.024, 0.012, 0.008], [-0.3, 0, -0.2], 10);

  // Улыбающаяся пасть, губы, зубки и язычок
  ellipsoid(headGroup, mouthInnerMat, [0, 0.38, -0.145], [0.155, 0.175, 0.065], [0.24, 0, 0], 22);
  const upperLipRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.018, 10, 28, Math.PI * 1.05),
    lipMat
  );
  upperLipRim.position.set(0, 0.36, -0.125);
  upperLipRim.rotation.set(Math.PI * 0.88, 0, -0.025);
  headGroup.add(upperLipRim);

  ellipsoid(headGroup, muzzleMat, [0, 0.35, -0.215], [0.145, 0.195, 0.068], [0.32, 0, 0], 22);
  const lowerLipRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.016, 10, 24, Math.PI),
    lipMat
  );
  lowerLipRim.position.set(0, 0.34, -0.185);
  lowerLipRim.rotation.set(Math.PI * 0.82, 0, 0);
  headGroup.add(lowerLipRim);

  for (let t = -2; t <= 2; t++) {
    ellipsoid(
      headGroup,
      toothMat,
      [t * 0.022, 0.49, -0.185],
      [0.011, 0.016, 0.018],
      [0.2, 0, 0],
      8
    );
  }

  const tongueGroup = new THREE.Group();
  tongueGroup.position.set(0, 0.45, -0.175);
  tongueGroup.rotation.set(0.42, 0, 0);
  headGroup.add(tongueGroup);

  ellipsoid(tongueGroup, tongueMat, [0, 0, 0], [0.092, 0.155, 0.036], [0, 0, 0], 20);
  ellipsoid(tongueGroup, mouthInnerMat, [0, 0.02, 0.028], [0.014, 0.10, 0.012], [0, 0, 0], 10);

  // Висячие мягкие уши ретривера
  const ears = [];
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.36, 0.01, 0.14);
    earPivot.rotation.set(0.12, side * 0.22, side * -0.16);
    headGroup.add(earPivot);

    ellipsoid(earPivot, earMat, [side * 0.05, 0.03, -0.16], [0.105, 0.22, 0.22], [0, 0, 0], 22);
    ellipsoid(earPivot, earMat, [side * 0.06, 0.04, -0.30], [0.085, 0.17, 0.16], [0.08, 0, 0], 18);
    ellipsoid(earPivot, coatGold, [side * 0.03, 0.05, -0.18], [0.075, 0.17, 0.20], [0, 0, 0], 16);

    furTuft(earPivot, coatMain, [side * 0.07, -0.10, -0.26], [0.05, 0.11, 0.05], [1.6, 0, side * 0.2]);
    furTuft(earPivot, coatMain, [side * 0.06, 0.02, -0.38], [0.055, 0.10, 0.05], [1.55, 0, 0]);
    ears.push(earPivot);
  }

  // 6. Глубокие выразительные глаза
  const eyes = [];
  for (const side of [-1, 1]) {
    const eyeSocket = new THREE.Group();
    eyeSocket.position.set(side * 0.182, 0.278, 0.155);
    eyeSocket.rotation.set(-0.22, side * 0.24, side * -0.08);
    headGroup.add(eyeSocket);

    const upperLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.062, 0.011, 10, 24, Math.PI * 1.15),
      eyelidMat
    );
    upperLid.position.set(0, 0.005, 0.006);
    upperLid.rotation.set(Math.PI * 0.42, 0, -0.2);
    eyeSocket.add(upperLid);

    const lowerLid = new THREE.Mesh(
      new THREE.TorusGeometry(0.060, 0.009, 10, 24, Math.PI * 1.05),
      eyelidMat
    );
    lowerLid.position.set(0, 0.005, -0.004);
    lowerLid.rotation.set(-Math.PI * 0.45, 0, -0.1);
    eyeSocket.add(lowerLid);

    const eyeball = ellipsoid(eyeSocket, scleraMat, [0, 0, 0], [0.058, 0.058, 0.056], [0, 0, 0], 24);
    const iris = ellipsoid(eyeSocket, irisMat, [0, 0.024, 0.004], [0.044, 0.042, 0.044], [0, 0, 0], 22);
    const pupil = ellipsoid(eyeSocket, pupilMat, [0, 0.036, 0.005], [0.026, 0.025, 0.026], [0, 0, 0], 18);
    const cornea = ellipsoid(eyeSocket, corneaMat, [0, 0.006, 0.002], [0.061, 0.061, 0.059], [0, 0, 0], 22);

    const mainShine = ellipsoid(
      eyeSocket,
      shineMat,
      [-0.017, 0.048, 0.021],
      [0.016, 0.011, 0.015],
      [-0.3, 0, 0.2],
      12
    );
    const subShine = ellipsoid(
      eyeSocket,
      shineMat,
      [0.018, 0.046, -0.016],
      [0.008, 0.006, 0.008],
      [0.2, 0, -0.2],
      10
    );

    const blinkLid = ellipsoid(
      eyeSocket,
      coatMain,
      [0, 0.004, 0.003],
      [0.062, 0.062, 0.001],
      [0, 0, 0],
      18
    );
    blinkLid.visible = false;

    eyes.push({ eyeSocket, eyeball, iris, pupil, cornea, mainShine, subShine, blinkLid });
  }

  dog.userData.head = headGroup;
  dog.userData.tail = tailPivot;
  dog.userData.chest = chestGroup;
  dog.userData.tongue = tongueGroup;
  dog.userData.ears = ears;
  dog.userData.eyes = eyes;
  dog.userData.pompon = pomponPivot;
  dog.userData.tie = tiePivot;

  return dog;
}

// Система праздничных 3D-салютов вокруг собаки
function createFireworksSystem(parentGroup) {
  const fireworks = [];
  const palettes = [
    [0xffd54f, 0xff6f00, 0xfff8e1], // Золото и янтарь
    [0xff4081, 0xf50057, 0xff80ab], // Малиново-розовый
    [0x40c4ff, 0x00b0ff, 0xe1f5fe], // Небесно-голубой
    [0x69f0ae, 0x00e676, 0xb9f6ca], // Изумрудный
    [0xea80fc, 0xd500f9, 0xf3e5f5]  // Сиренево-фиолетовый
  ];

  const sparkGeo = new THREE.SphereGeometry(1, 6, 6);

  function spawnBurst(origin) {
    const palette = palettes[Math.floor(Math.random() * palettes.length)];
    const count = 42;
    const particles = [];

    // Яркая вспышка в центре залпа
    const flashMat = new THREE.MeshBasicMaterial({
      color: 0xffffff,
      transparent: true,
      opacity: 1.0,
      blending: THREE.AdditiveBlending,
      depthWrite: false
    });
    const flash = new THREE.Mesh(sparkGeo, flashMat);
    flash.position.copy(origin);
    flash.scale.setScalar(0.18);
    flash.renderOrder = 30;
    parentGroup.add(flash);

    for (let i = 0; i < count; i++) {
      const color = palette[i % palette.length];
      const mat = new THREE.MeshBasicMaterial({
        color,
        transparent: true,
        opacity: 1.0,
        blending: THREE.AdditiveBlending,
        depthWrite: false
      });
      const mesh = new THREE.Mesh(sparkGeo, mat);
      mesh.position.copy(origin);
      const size = 0.028 + Math.random() * 0.025;
      mesh.scale.setScalar(size);
      mesh.renderOrder = 30;
      parentGroup.add(mesh);

      // Сферическое распределение искр
      const u = Math.random();
      const v = Math.random();
      const theta = u * 2.0 * Math.PI;
      const phi = Math.acos(2.0 * v - 1.0);
      const speed = 0.85 + Math.random() * 0.75;

      const vx = Math.sin(phi) * Math.cos(theta) * speed;
      const vy = Math.sin(phi) * Math.sin(theta) * speed;
      const vz = Math.cos(phi) * speed * 0.85 + 0.25;

      particles.push({ mesh, vx, vy, vz, baseSize: size });
    }

    fireworks.push({
      age: 0,
      maxAge: 1.35 + Math.random() * 0.35,
      flash,
      particles
    });
  }

  let nextSpawnTimer = 0.2;

  function update(dt) {
    nextSpawnTimer -= dt;
    if (nextSpawnTimer <= 0) {
      // Взрываем салюты слева, справа и позади/выше ретривера, не закрывая морду
      const side = Math.random() > 0.5 ? 1 : -1;
      const bx = side * (0.95 + Math.random() * 0.95);
      const by = -0.5 + (Math.random() - 0.5) * 1.1;
      const bz = 1.65 + Math.random() * 0.95;
      spawnBurst(new THREE.Vector3(bx, by, bz));
      nextSpawnTimer = 0.65 + Math.random() * 0.65;
    }

    for (let i = fireworks.length - 1; i >= 0; i--) {
      const fw = fireworks[i];
      fw.age += dt;
      const t = fw.age / fw.maxAge;

      if (t >= 1) {
        parentGroup.remove(fw.flash);
        fw.flash.material.dispose();
        for (const p of fw.particles) {
          parentGroup.remove(p.mesh);
          p.mesh.material.dispose();
        }
        fireworks.splice(i, 1);
        continue;
      }

      // Вспышка быстро затухает в начале
      if (fw.flash.visible) {
        const flashT = Math.min(fw.age / 0.22, 1);
        fw.flash.material.opacity = 1 - flashT;
        fw.flash.scale.setScalar(0.18 + flashT * 0.24);
        if (flashT >= 1) fw.flash.visible = false;
      }

      // Движение искр с торможением в воздухе и лёгкой гравитацией вниз (-Z)
      const drag = Math.pow(0.28, dt);
      const alpha = t < 0.65 ? 1.0 : Math.max(0, 1.0 - (t - 0.65) / 0.35);

      for (const p of fw.particles) {
        p.vx *= drag;
        p.vy *= drag;
        p.vz = p.vz * drag - 0.55 * dt;

        p.mesh.position.x += p.vx * dt;
        p.mesh.position.y += p.vy * dt;
        p.mesh.position.z += p.vz * dt;

        // Мерцание искр на излёте
        const twinkle = 0.75 + 0.35 * Math.sin(fw.age * 28 + p.baseSize * 100);
        p.mesh.material.opacity = alpha * twinkle;
        p.mesh.scale.setScalar(p.baseSize * (1 - t * 0.55));
      }
    }
  }

  return { update };
}

function buildScene() {
  const { scene, camera, renderer } = mindarThree;
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  const hemiLight = new THREE.HemisphereLight(0xfffdf8, 0x7d6b58, 1.3);
  hemiLight.position.set(0, 0, 5);
  scene.add(hemiLight);

  const keyLight = new THREE.DirectionalLight(0xffffff, 1.45);
  keyLight.position.set(1.6, 2.8, 4.2);
  scene.add(keyLight);

  const fillLight = new THREE.DirectionalLight(0xfff1dc, 0.55);
  fillLight.position.set(-2.2, 1.5, 2.8);
  scene.add(fillLight);

  const rimLight = new THREE.DirectionalLight(0xffe4bc, 0.7);
  rimLight.position.set(-1.5, -2.2, 2.5);
  scene.add(rimLight);

  const anchor = mindarThree.addAnchor(0);
  const content = new THREE.Group();
  content.rotation.z = -Math.PI;
  content.scale.setScalar(0.24);
  content.position.set(0, -0.05, 0.04);
  anchor.group.add(content);

  const retriever = makeGoldenRetriever();
  retriever.position.set(0, 0, 0);
  content.add(retriever);

  // Праздничные салюты вокруг ретривера
  const fireworksSystem = createFireworksSystem(content);

  // Снежинки
  const flakes = [];
  const snowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    depthTest: true,
    depthWrite: false
  });
  const snowGeo = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 70; i++) {
    const radius = 0.030 + Math.random() * 0.038;
    const flake = new THREE.Mesh(snowGeo, snowMaterial);
    flake.scale.setScalar(radius);

    let x = (Math.random() - 0.5) * 4.8;
    let y = (Math.random() - 0.5) * 5.0;
    if (Math.abs(x) < 0.85 && Math.abs(y) < 0.95) {
      x += x >= 0 ? 0.95 : -0.95;
    }

    flake.position.set(x, y, 0.3 + Math.random() * 2.4);
    flake.renderOrder = 20;
    content.add(flake);
    flakes.push({ mesh: flake, speed: 0.24 + Math.random() * 0.24, sway: Math.random() * Math.PI * 2 });
  }

  const clock = new THREE.Clock();
  let elapsed = 0;

  renderer.setAnimationLoop(() => {
    const dt = Math.min(clock.getDelta(), 0.05);
    elapsed += dt;

    // Салюты
    fireworksSystem.update(dt);

    // 1. Радостное виляние пушистым хвостом
    if (retriever.userData.tail) {
      retriever.userData.tail.rotation.z = -0.38 + Math.sin(elapsed * 7.2) * 0.44;
    }

    // 2. Дыхание грудной клетки и лёгкое покачивание галстука
    if (retriever.userData.chest) {
      const breath = 1 + Math.sin(elapsed * 2.5) * 0.026;
      retriever.userData.chest.scale.set(breath, breath, 1);
    }
    if (retriever.userData.tie) {
      retriever.userData.tie.rotation.x = -0.18 + Math.sin(elapsed * 2.5) * 0.035;
      retriever.userData.tie.rotation.z = Math.sin(elapsed * 1.4) * 0.04;
    }

    // 3. Живые наклоны головы, ушек и покачивание помпона на шапочке Санты
    if (retriever.userData.head) {
      const headYaw = Math.sin(elapsed * 1.25) * 0.085;
      const headTilt = 0.07 + Math.sin(elapsed * 0.85) * 0.055;
      const headPitch = Math.sin(elapsed * 1.65) * 0.032;
      retriever.userData.head.rotation.set(headPitch, headYaw, headTilt);

      if (retriever.userData.ears) {
        retriever.userData.ears[0].rotation.x = 0.12 + Math.sin(elapsed * 1.65 - 0.4) * 0.04;
        retriever.userData.ears[1].rotation.x = 0.12 + Math.sin(elapsed * 1.65 - 0.4) * 0.04;
      }

      if (retriever.userData.pompon) {
        retriever.userData.pompon.position.z = 0.32 + Math.sin(elapsed * 3.3 - 0.5) * 0.022;
        retriever.userData.pompon.position.x = -0.34 + Math.cos(elapsed * 1.7) * 0.015;
      }
    }

    // 4. Движение язычка
    if (retriever.userData.tongue) {
      retriever.userData.tongue.scale.y = 1 + Math.sin(elapsed * 5.0) * 0.05;
    }

    // 5. Моргание и движение глаз
    if (retriever.userData.eyes) {
      const blinkCycle = elapsed % 3.8;
      const isBlinking = blinkCycle > 3.64;
      const lookX = Math.sin(elapsed * 1.1) * 0.004;
      const lookZ = Math.cos(elapsed * 0.9) * 0.003;

      for (const item of retriever.userData.eyes) {
        item.blinkLid.visible = isBlinking;
        if (isBlinking) {
          item.blinkLid.scale.z = 0.061;
        }
        item.iris.position.x = lookX;
        item.iris.position.z = 0.004 + lookZ;
        item.pupil.position.x = lookX * 1.15;
        item.pupil.position.z = 0.005 + lookZ * 1.15;
      }
    }

    // Анимация снежинок
    for (const item of flakes) {
      const p = item.mesh.position;
      p.z -= item.speed * dt;
      p.x += Math.sin(elapsed * 0.8 + item.sway) * 0.0009;
      p.y += Math.cos(elapsed * 0.55 + item.sway) * 0.0007;
      if (p.z < 0.12) {
        p.z = 2.5 + Math.random() * 0.5;
        let nx = (Math.random() - 0.5) * 4.8;
        let ny = (Math.random() - 0.5) * 5.0;
        if (Math.abs(nx) < 0.85 && Math.abs(ny) < 0.95) {
          nx += nx >= 0 ? 0.95 : -0.95;
        }
        p.x = nx;
        p.y = ny;
      }
    }

    renderer.render(scene, camera);
  });

  anchor.onTargetFound = () => {
    status.textContent = "Открытка распознана — поздравление запущено!";
    message.classList.remove("hidden");
  };
  anchor.onTargetLost = () => {
    status.textContent = "Наведи камеру на открытку, чтобы увидеть поздравление.";
    message.classList.add("hidden");
  };
}

async function startAR() {
  startButton.disabled = true;
  status.textContent = "Запускаем камеру…";
  try {
    if (!mindarThree) {
      mindarThree = new MindARThree({
        container,
        imageTargetSrc: "./targets.mind",
        uiLoading: "no",
        uiScanning: "no",
        uiError: "no"
      });
      buildScene();
    }
    await mindarThree.start();
    started = true;
    intro.classList.add("hidden");
    status.textContent = "Наведи камеру на лицевую сторону открытки.";
  } catch (error) {
    console.error(error);
    status.textContent = "Не удалось запустить AR. Проверь разрешение камеры и подключение к интернету.";
    startButton.disabled = false;
  }
}

startButton.addEventListener("click", startAR);
replayButton.addEventListener("click", () => {
  message.classList.add("hidden");
  status.textContent = "Наведи камеру на открытку.";
  if (!started) intro.classList.remove("hidden");
});
