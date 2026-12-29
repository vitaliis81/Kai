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

// Сидящий золотистый ретривер, воссозданный по фотографии для MindAR.
// Плоскость открытки: X/Y, высота над открыткой: +Z.
function makeGoldenRetriever() {
  const dog = new THREE.Group();

  const coatMain = new THREE.MeshStandardMaterial({ color: 0xf4e0b9, roughness: 0.85, metalness: 0.02 });
  const coatChest = new THREE.MeshStandardMaterial({ color: 0xfff3dc, roughness: 0.9, metalness: 0.01 });
  const coatGold = new THREE.MeshStandardMaterial({ color: 0xe6c48c, roughness: 0.82, metalness: 0.02 });
  const earMat = new THREE.MeshStandardMaterial({ color: 0xdcb374, roughness: 0.85, metalness: 0.02 });
  const muzzleMat = new THREE.MeshStandardMaterial({ color: 0xfbf0db, roughness: 0.8, metalness: 0.02 });
  const noseMat = new THREE.MeshStandardMaterial({ color: 0x4a3531, roughness: 0.45, metalness: 0.05 });
  const lipMat = new THREE.MeshStandardMaterial({ color: 0x221b1a, roughness: 0.5 });
  const tongueMat = new THREE.MeshStandardMaterial({ color: 0xe88393, roughness: 0.4 });
  const eyeMat = new THREE.MeshStandardMaterial({ color: 0x16100c, roughness: 0.2, metalness: 0.1 });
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

  // 1. Туловище
  ellipsoid(dog, coatMain, [0, -0.18, 0.52], [0.56, 0.58, 0.52], [0.2, 0, 0], 32);
  ellipsoid(dog, coatMain, [0, 0.02, 0.98], [0.48, 0.46, 0.56], [-0.15, 0, 0], 32);
  ellipsoid(dog, coatGold, [0, -0.25, 0.85], [0.45, 0.42, 0.48], [0.25, 0, 0], 24);

  // Пышная светлая грудка
  const chestGroup = new THREE.Group();
  chestGroup.position.set(0, 0.28, 1.05);
  dog.add(chestGroup);

  ellipsoid(chestGroup, coatChest, [0, 0.06, -0.05], [0.43, 0.34, 0.46], [-0.2, 0, 0], 28);
  const fluffOffsets = [
    [0, 0.14, 0.18, 0.16, 0.12, 0.24, 0.1],
    [-0.16, 0.11, 0.12, 0.13, 0.11, 0.22, -0.15],
    [0.16, 0.11, 0.12, 0.13, 0.11, 0.22, 0.15],
    [-0.11, 0.15, -0.12, 0.14, 0.11, 0.25, -0.1],
    [0.11, 0.15, -0.12, 0.14, 0.11, 0.25, 0.1],
    [0, 0.17, -0.28, 0.15, 0.11, 0.24, 0],
  ];
  for (const [fx, fy, fz, sx, sy, sz, rz] of fluffOffsets) {
    ellipsoid(chestGroup, coatChest, [fx, fy, fz], [sx, sy, sz], [-0.15, 0, rz], 16);
  }

  // Шея
  ellipsoid(dog, coatMain, [0, 0.14, 1.48], [0.36, 0.36, 0.34], [-0.1, 0, 0], 24);

  // 2. Передние прямые лапы и подушечки
  for (const side of [-1, 1]) {
    ellipsoid(dog, coatMain, [side * 0.27, 0.18, 0.72], [0.16, 0.17, 0.56], [-0.06, side * 0.04, 0], 22);
    ellipsoid(dog, coatChest, [side * 0.28, 0.06, 0.68], [0.11, 0.14, 0.38], [-0.05, 0, 0], 16);
    ellipsoid(dog, coatChest, [side * 0.27, 0.34, 0.12], [0.17, 0.23, 0.12], [0, 0, side * -0.05], 20);
    for (let t = -1; t <= 1; t++) {
      ellipsoid(
        dog,
        coatMain,
        [side * 0.27 + t * 0.048, 0.49, 0.09],
        [0.042, 0.08, 0.065],
        [0.2, 0, 0],
        12
      );
    }
  }

  // 3. Задние согнутые лапы по бокам
  for (const side of [-1, 1]) {
    ellipsoid(dog, coatGold, [side * 0.46, -0.16, 0.38], [0.22, 0.36, 0.32], [0.35, 0, side * -0.25], 22);
    ellipsoid(dog, coatChest, [side * 0.50, 0.12, 0.11], [0.15, 0.22, 0.11], [0, 0, side * -0.22], 18);
  }

  // 4. Пушистый хвост
  const tailPivot = new THREE.Group();
  tailPivot.position.set(0, -0.58, 0.24);
  tailPivot.rotation.z = -0.35;
  dog.add(tailPivot);

  ellipsoid(tailPivot, coatMain, [0, -0.25, -0.04], [0.16, 0.32, 0.14], [-0.15, 0, 0], 20);
  ellipsoid(tailPivot, coatChest, [0, -0.52, -0.06], [0.19, 0.34, 0.15], [-0.08, 0, 0], 20);
  ellipsoid(tailPivot, coatChest, [0, -0.76, -0.04], [0.14, 0.24, 0.12], [0.05, 0, 0], 18);

  // 5. Голова золотистого ретривера
  const headGroup = new THREE.Group();
  headGroup.position.set(0, 0.22, 1.82);
  headGroup.rotation.z = 0.08;
  dog.add(headGroup);

  ellipsoid(headGroup, coatMain, [0, 0, 0.04], [0.43, 0.42, 0.39], [0, 0, 0], 32);
  ellipsoid(headGroup, coatGold, [0, 0.06, 0.25], [0.34, 0.32, 0.22], [0.15, 0, 0], 24);
  ellipsoid(headGroup, coatMain, [-0.24, 0.12, -0.06], [0.22, 0.24, 0.21], [0, 0, 0], 20);
  ellipsoid(headGroup, coatMain, [0.24, 0.12, -0.06], [0.22, 0.24, 0.21], [0, 0, 0], 20);

  ellipsoid(headGroup, muzzleMat, [0, 0.36, -0.04], [0.23, 0.28, 0.18], [-0.08, 0, 0], 28);
  ellipsoid(headGroup, muzzleMat, [-0.10, 0.42, -0.08], [0.14, 0.20, 0.13], [0, 0, 0.12], 20);
  ellipsoid(headGroup, muzzleMat, [0.10, 0.42, -0.08], [0.14, 0.20, 0.13], [0, 0, -0.12], 20);

  ellipsoid(headGroup, noseMat, [0, 0.61, 0.04], [0.115, 0.085, 0.08], [0, 0, 0], 22);
  ellipsoid(headGroup, shineMat, [-0.035, 0.66, 0.08], [0.028, 0.015, 0.015], [0, 0, 0], 10);

  ellipsoid(headGroup, lipMat, [0, 0.39, -0.15], [0.16, 0.18, 0.07], [0.25, 0, 0], 20);
  ellipsoid(headGroup, muzzleMat, [0, 0.36, -0.21], [0.15, 0.20, 0.07], [0.32, 0, 0], 20);
  const tongue = ellipsoid(headGroup, tongueMat, [0, 0.46, -0.18], [0.095, 0.15, 0.04], [0.42, 0, 0], 18);

  for (const side of [-1, 1]) {
    const earPivot = new THREE.Group();
    earPivot.position.set(side * 0.37, 0.02, 0.12);
    earPivot.rotation.set(0.12, side * 0.22, side * -0.18);
    headGroup.add(earPivot);

    ellipsoid(earPivot, earMat, [side * 0.06, 0.04, -0.22], [0.11, 0.23, 0.28], [0, 0, 0], 22);
    ellipsoid(earPivot, coatGold, [side * 0.04, 0.06, -0.18], [0.08, 0.18, 0.22], [0, 0, 0], 16);
  }

  const eyes = [];
  for (const side of [-1, 1]) {
    const brow = ellipsoid(headGroup, coatGold, [side * 0.18, 0.24, 0.22], [0.085, 0.04, 0.035], [0, 0, side * -0.2], 14);
    const eye = ellipsoid(headGroup, eyeMat, [side * 0.185, 0.28, 0.15], [0.056, 0.056, 0.056], [0, 0, 0], 20);
    const catchlight = ellipsoid(headGroup, shineMat, [side * 0.17, 0.32, 0.18], [0.018, 0.016, 0.018], [0, 0, 0], 10);
    eyes.push({ eye, catchlight, brow });
  }

  dog.userData.head = headGroup;
  dog.userData.tail = tailPivot;
  dog.userData.chest = chestGroup;
  dog.userData.tongue = tongue;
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
  renderer.toneMappingExposure = 1.05;

  const hemiLight = new THREE.HemisphereLight(0xfffaf0, 0x8a7968, 1.35);
  hemiLight.position.set(0, 0, 5);
  scene.add(hemiLight);

  const dirLight = new THREE.DirectionalLight(0xffffff, 1.25);
  dirLight.position.set(1.8, 2.5, 4.0);
  scene.add(dirLight);

  const rimLight = new THREE.DirectionalLight(0xffe7c2, 0.6);
  rimLight.position.set(-2.0, -1.5, 2.5);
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
    if (Math.abs(x) < 0.8 && Math.abs(y) < 0.9) {
      x += x >= 0 ? 0.9 : -0.9;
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

    if (retriever.userData.tail) {
      retriever.userData.tail.rotation.z = -0.35 + Math.sin(elapsed * 7.0) * 0.45;
    }

    if (retriever.userData.chest) {
      const breath = 1 + Math.sin(elapsed * 2.4) * 0.025;
      retriever.userData.chest.scale.set(breath, breath, 1);
    }

    if (retriever.userData.head) {
      retriever.userData.head.rotation.y = Math.sin(elapsed * 1.3) * 0.09;
      retriever.userData.head.rotation.z = 0.08 + Math.sin(elapsed * 0.9) * 0.05;
      retriever.userData.head.rotation.x = Math.sin(elapsed * 1.7) * 0.03;
    }

    if (retriever.userData.tongue) {
      retriever.userData.tongue.scale.y = 0.15 + Math.sin(elapsed * 4.8) * 0.01;
    }

    if (retriever.userData.eyes) {
      const blinkCycle = elapsed % 3.5;
      const isBlinking = blinkCycle > 3.35;
      for (const item of retriever.userData.eyes) {
        item.eye.scale.z = isBlinking ? 0.008 : 0.056;
        item.catchlight.visible = !isBlinking;
      }
    }

    for (const item of flakes) {
      const p = item.mesh.position;
      p.z -= item.speed * dt;
      p.x += Math.sin(elapsed * 0.8 + item.sway) * 0.0009;
      p.y += Math.cos(elapsed * 0.55 + item.sway) * 0.0007;
      if (p.z < 0.12) {
        p.z = 2.5 + Math.random() * 0.5;
        let nx = (Math.random() - 0.5) * 4.8;
        let ny = (Math.random() - 0.5) * 5.0;
        if (Math.abs(nx) < 0.8 && Math.abs(ny) < 0.9) {
          nx += nx >= 0 ? 0.9 : -0.9;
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
