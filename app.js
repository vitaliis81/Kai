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

  // Мягкие тональные пятна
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

  // Тонкие штрихи шерстинок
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

// Детализированный сидящий золотистый ретривер по фото
// Плоскость открытки: X/Y, высота над открыткой: +Z
function makeGoldenRetriever() {
  const dog = new THREE.Group();

  const furMainTex = createFurTexture("#f2ddb6", "#fff4dc", "#dcc08e");
  const furChestTex = createFurTexture("#fbf0d9", "#ffffff", "#e7d2aa");
  const furGoldTex = createFurTexture("#e4c189", "#f6e2be", "#c99f62");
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

  // Вспомогательная функция для пушистых прядей шерсти (конусообразные мягкие прядки)
  function furTuft(parent, material, pos, scale, rot = [0, 0, 0]) {
    const geo = new THREE.ConeGeometry(1, 2.2, 12, 1);
    const mesh = new THREE.Mesh(geo, material);
    mesh.position.set(...pos);
    mesh.scale.set(...scale);
    mesh.rotation.set(...rot);
    parent.add(mesh);
    return mesh;
  }

  // 1. Анатомическое туловище в сидячей позе
  ellipsoid(dog, coatMain, [0, -0.20, 0.50], [0.54, 0.56, 0.50], [0.22, 0, 0], 32); // Таз
  ellipsoid(dog, coatMain, [0, 0.02, 0.98], [0.47, 0.45, 0.56], [-0.14, 0, 0], 32); // Грудная клетка
  ellipsoid(dog, coatGold, [0, -0.24, 0.88], [0.44, 0.40, 0.50], [0.24, 0, 0], 24); // Спина и холка
  ellipsoid(dog, coatMain, [0, 0.12, 1.46], [0.35, 0.35, 0.34], [-0.12, 0, 0], 28); // Шея

  // Пышная волнистая шерсть на груди и воротнике (как на фото)
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.26, 1.06);
  dog.add(chestGroup);

  ellipsoid(chestGroup, coatChest, [0, 0.05, -0.02], [0.42, 0.32, 0.46], [-0.18, 0, 0], 28);

  // Многослойные мягкие пряди на грудке и шее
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

  // Пушистый воротник вокруг шеи
  for (let i = -3; i <= 3; i++) {
    const angle = i * 0.36;
    const nx = Math.sin(angle) * 0.34;
    const ny = Math.cos(angle) * 0.32 + 0.12;
    furTuft(dog, coatChest, [nx, ny, 1.46], [0.09, 0.14, 0.07], [1.7, 0, -angle]);
  }

  // 2. Передние лапы с рельефными пальцами, коготками и пушистыми очёсами
  for (const side of [-1, 1]) {
    // Плечо и предплечье
    ellipsoid(dog, coatMain, [side * 0.26, 0.18, 0.72], [0.155, 0.165, 0.56], [-0.05, side * 0.04, 0], 24);
    // Сустав запястья
    ellipsoid(dog, coatMain, [side * 0.26, 0.24, 0.22], [0.125, 0.13, 0.14], [0, 0, 0], 18);

    // Пушистые очёсы (бахрома шерсти) по задней стороне передних лап
    for (let h = 0; h < 4; h++) {
      furTuft(
        dog,
        coatChest,
        [side * 0.29, 0.04, 0.85 - h * 0.16],
        [0.07, 0.13, 0.06],
        [2.2, 0, side * 0.25]
      );
    }

    // Свод лапы
    ellipsoid(dog, coatChest, [side * 0.26, 0.34, 0.11], [0.16, 0.22, 0.11], [0, 0, side * -0.04], 22);

    // 4 выраженных пальца с тёмными коготками
    const toeOffsets = [-0.075, -0.025, 0.025, 0.075];
    for (let idx = 0; idx < toeOffsets.length; idx++) {
      const tx = side * 0.26 + toeOffsets[idx];
      const forwardBoost = (idx === 1 || idx === 2) ? 0.03 : 0.0;
      ellipsoid(dog, coatMain, [tx, 0.48 + forwardBoost, 0.085], [0.036, 0.078, 0.062], [0.22, 0, 0], 14);
      // Маленький тёмный коготок на кончике пальца
      ellipsoid(dog, lipMat, [tx, 0.55 + forwardBoost, 0.05], [0.012, 0.026, 0.014], [0.45, 0, 0], 8);
    }
  }

  // 3. Задние согнутые лапы по бокам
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

  // 4. Пушистый хвост с подвесом из длинной шерсти
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.56, 0.24);
  tailPivot.rotation.z = -0.38;
  dog.add(tailPivot);

  ellipsoid(tailPivot, coatMain, [0, -0.24, -0.03], [0.15, 0.30, 0.13], [-0.12, 0, 0], 20);
  ellipsoid(tailPivot, coatChest, [0, -0.50, -0.05], [0.18, 0.32, 0.14], [-0.06, 0, 0], 20);
  ellipsoid(tailPivot, coatChest, [0, -0.74, -0.03], [0.13, 0.22, 0.11], [0.05, 0, 0], 18);

  // Пушистые перья шерсти на хвосте
  for (let i = 0; i < 5; i++) {
    furTuft(
      tailPivot,
      coatChest,
      [-0.08, -0.22 - i * 0.12, -0.06],
      [0.08, 0.16, 0.06],
      [1.8, 0, -0.55]
    );
  }

  // 5. Выразительная голова золотистого ретривера
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.22, 1.82);
  headGroup.rotation.z = 0.07;
  dog.add(headGroup);

  // Черепная коробка, затылок и мягкий переход ото лба к морде (стоп)
  ellipsoid(headGroup, coatMain, [0, -0.02, 0.05], [0.41, 0.40, 0.38], [0, 0, 0], 32);
  ellipsoid(headGroup, coatGold, [0, 0.05, 0.26], [0.32, 0.30, 0.21], [0.18, 0, 0], 26); // Темечко
  // Надбровные валики (создают живое, умное выражение морды)
  ellipsoid(headGroup, coatMain, [-0.14, 0.22, 0.21], [0.14, 0.12, 0.11], [0.22, -0.15, 0.15], 20);
  ellipsoid(headGroup, coatMain, [0.14, 0.22, 0.21], [0.14, 0.12, 0.11], [0.22, 0.15, -0.15], 20);

  // Скулы и пушистые щёки
  ellipsoid(headGroup, coatMain, [-0.25, 0.08, -0.05], [0.21, 0.23, 0.20], [0, 0, 0.12], 22);
  ellipsoid(headGroup, coatMain, [0.25, 0.08, -0.05], [0.21, 0.23, 0.20], [0, 0, -0.12], 22);
  furTuft(headGroup, coatChest, [-0.34, -0.02, -0.14], [0.09, 0.14, 0.08], [2.1, 0, -0.4]);
  furTuft(headGroup, coatChest, [0.34, -0.02, -0.14], [0.09, 0.14, 0.08], [2.1, 0, 0.4]);

  // Спинка носа и морда (+Y вперед)
  ellipsoid(headGroup, muzzleMat, [0, 0.35, -0.02], [0.21, 0.27, 0.165], [-0.06, 0, 0], 28);
  // Мягкие округлые брыли (верхние губы)
  ellipsoid(headGroup, muzzleMat, [-0.105, 0.42, -0.075], [0.135, 0.195, 0.125], [0.04, 0, 0.14], 22);
  ellipsoid(headGroup, muzzleMat, [0.105, 0.42, -0.075], [0.135, 0.195, 0.125], [0.04, 0, -0.14], 22);

  // Детализированная мочка носа с ноздрями и влажным бликом
  const noseGroup = new THREE.Group();
  noseGroup.position.set(0, 0.60, 0.045);
  headGroup.add(noseGroup);

  ellipsoid(noseGroup, noseMat, [0, 0, 0], [0.112, 0.082, 0.076], [0, 0, 0], 26);
  ellipsoid(noseGroup, noseMat, [-0.048, 0.015, 0.012], [0.065, 0.055, 0.055], [0, 0, 0], 18);
  ellipsoid(noseGroup, noseMat, [0.048, 0.015, 0.012], [0.065, 0.055, 0.055], [0, 0, 0], 18);
  // Ноздри
  ellipsoid(noseGroup, nostrilMat, [-0.048, 0.068, 0.012], [0.026, 0.016, 0.022], [0, 0.25, -0.2], 14);
  ellipsoid(noseGroup, nostrilMat, [0.048, 0.068, 0.012], [0.026, 0.016, 0.022], [0, -0.25, 0.2], 14);
  // Влажные блики на спинке носа
  ellipsoid(noseGroup, shineMat, [-0.032, 0.042, 0.066], [0.032, 0.016, 0.010], [-0.3, 0, 0.2], 10);
  ellipsoid(noseGroup, shineMat, [0.032, 0.042, 0.066], [0.024, 0.012, 0.008], [-0.3, 0, -0.2], 10);

  // Улыбающаяся пасть, тёмная обводка губ, зубки и розовый язычок
  ellipsoid(headGroup, mouthInnerMat, [0, 0.38, -0.145], [0.155, 0.175, 0.065], [0.24, 0, 0], 22);
  // Тёмная пигментированная кайма губ (как на фото у ретривера)
  const upperLipRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.165, 0.018, 10, 28, Math.PI * 1.05),
    lipMat
  );
  upperLipRim.position.set(0, 0.36, -0.125);
  upperLipRim.rotation.set(Math.PI * 0.88, 0, -0.025);
  headGroup.add(upperLipRim);

  // Нижняя челюсть и подбородок
  ellipsoid(headGroup, muzzleMat, [0, 0.35, -0.215], [0.145, 0.195, 0.068], [0.32, 0, 0], 22);
  const lowerLipRim = new THREE.Mesh(
    new THREE.TorusGeometry(0.145, 0.016, 10, 24, Math.PI),
    lipMat
  );
  lowerLipRim.position.set(0, 0.34, -0.185);
  lowerLipRim.rotation.set(Math.PI * 0.82, 0, 0);
  headGroup.add(lowerLipRim);

  // Маленькие белые зубки на нижней челюсти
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

  // Мягкий розовый язычок с продольной ложбинкой
  const tongueGroup = new THREE.Group();
  tongueGroup.position.set(0, 0.45, -0.175);
  tongueGroup.rotation.set(0.42, 0, 0);
  headGroup.add(tongueGroup);

  ellipsoid(tongueGroup, tongueMat, [0, 0, 0], [0.092, 0.155, 0.036], [0, 0, 0], 20);
  ellipsoid(tongueGroup, mouthInnerMat, [0, 0.02, 0.028], [0.014, 0.10, 0.012], [0, 0, 0], 10);

  // Висячие мягкие уши ретривера с бахромой шерсти
  const ears = [];
  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.36, 0.01, 0.14);
    earPivot.rotation.set(0.12, side * 0.22, side * -0.16);
    headGroup.add(earPivot);

    // Основание и полотно уха (сужается книзу)
    ellipsoid(earPivot, earMat, [side * 0.05, 0.03, -0.16], [0.105, 0.22, 0.22], [0, 0, 0], 22);
    ellipsoid(earPivot, earMat, [side * 0.06, 0.04, -0.30], [0.085, 0.17, 0.16], [0.08, 0, 0], 18);
    ellipsoid(earPivot, coatGold, [side * 0.03, 0.05, -0.18], [0.075, 0.17, 0.20], [0, 0, 0], 16);

    // Мягкие прядки шерсти по краю ушей
    furTuft(earPivot, coatMain, [side * 0.07, -0.10, -0.26], [0.05, 0.11, 0.05], [1.6, 0, side * 0.2]);
    furTuft(earPivot, coatMain, [side * 0.06, 0.02, -0.38], [0.055, 0.10, 0.05], [1.55, 0, 0]);
    ears.push(earPivot);
  }

  // 6. Глубокие, выразительные, «влажные» глаза (многослойные)
  const eyes = [];
  for (const side of [-1, 1]) {
    const eyeSocket = new THREE.Group();
    // Позиция глаз с учётом анатомии ретривера
    eyeSocket.position.set(side * 0.182, 0.278, 0.155);
    eyeSocket.rotation.set(-0.22, side * 0.24, side * -0.08);
    headGroup.add(eyeSocket);

    // Тёмная подводка век (делает взгляд глубоким и добрым)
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

    // Глазное яблоко (тёмно-карий белок)
    const eyeball = ellipsoid(eyeSocket, scleraMat, [0, 0, 0], [0.058, 0.058, 0.056], [0, 0, 0], 24);
    // Тёплая орехово-каряя радужка
    const iris = ellipsoid(eyeSocket, irisMat, [0, 0.024, 0.004], [0.044, 0.042, 0.044], [0, 0, 0], 22);
    // Глубокий чёрный зрачок
    const pupil = ellipsoid(eyeSocket, pupilMat, [0, 0.036, 0.005], [0.026, 0.025, 0.026], [0, 0, 0], 18);
    // Прозрачная глянцевая роговица поверх глаза
    const cornea = ellipsoid(eyeSocket, corneaMat, [0, 0.006, 0.002], [0.061, 0.061, 0.059], [0, 0, 0], 22);

    // Главный яркий блик (отражение неба/окна) + второй мягкий блик снизу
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

    // Веко для моргания (в цвет шерсти, опускается при моргании)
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

  return dog;
}

function buildScene() {
  const { scene, camera, renderer } = mindarThree;
  scene.background = null;
  scene.fog = null;
  renderer.setClearColor(0x000000, 0);
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.08;

  // Студийный трёхточечный свет для объёма шерсти и блеска глаз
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

  // Мягкие снежинки вокруг собаки
  const flakes = [];
  const snowMaterial = new THREE.MeshBasicMaterial({
    color: 0xffffff,
    transparent: true,
    opacity: 0.82,
    depthTest: true,
    depthWrite: false
  });
  const snowGeo = new THREE.SphereGeometry(1, 8, 6);
  for (let i = 0; i < 75; i++) {
    const radius = 0.032 + Math.random() * 0.04;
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

    // 1. Радостное виляние пушистым хвостом
    if (retriever.userData.tail) {
      retriever.userData.tail.rotation.z = -0.38 + Math.sin(elapsed * 7.2) * 0.44;
    }

    // 2. Дыхание грудной клетки
    if (retriever.userData.chest) {
      const breath = 1 + Math.sin(elapsed * 2.5) * 0.026;
      retriever.userData.chest.scale.set(breath, breath, 1);
    }

    // 3. Живые наклоны и повороты головы + лёгкое покачивание ушек
    if (retriever.userData.head) {
      const headYaw = Math.sin(elapsed * 1.25) * 0.085;
      const headTilt = 0.07 + Math.sin(elapsed * 0.85) * 0.055;
      const headPitch = Math.sin(elapsed * 1.65) * 0.032;
      retriever.userData.head.rotation.set(headPitch, headYaw, headTilt);

      if (retriever.userData.ears) {
        retriever.userData.ears[0].rotation.x = 0.12 + Math.sin(elapsed * 1.65 - 0.4) * 0.04;
        retriever.userData.ears[1].rotation.x = 0.12 + Math.sin(elapsed * 1.65 - 0.4) * 0.04;
      }
    }

    // 4. Небольшое движение язычка
    if (retriever.userData.tongue) {
      retriever.userData.tongue.scale.y = 1 + Math.sin(elapsed * 5.0) * 0.05;
    }

    // 5. Естественное моргание и микро-движение взгляда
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
