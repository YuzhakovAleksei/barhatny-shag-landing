import * as THREE from 'three';

const metalMaterial = new THREE.MeshStandardMaterial({
  color: 0x2a2f38,
  metalness: 0.72,
  roughness: 0.32,
});

const accentMetalMaterial = new THREE.MeshStandardMaterial({
  color: 0xb83227,
  metalness: 0.55,
  roughness: 0.38,
});

const woodMaterial = new THREE.MeshStandardMaterial({
  color: 0xc89662,
  metalness: 0.05,
  roughness: 0.65,
});

function createSteps(count, stepWidth, stepDepth, stepThickness, rise, xOffset = 0, zOffset = 0) {
  const group = new THREE.Group();
  const stepGeo = new THREE.BoxGeometry(stepWidth, stepThickness, stepDepth);

  for (let i = 0; i < count; i++) {
    const mesh = new THREE.Mesh(stepGeo, woodMaterial);
    const y = (i + 1) * rise - stepThickness / 2;
    const z = -i * (stepDepth * 0.78) + zOffset;
    mesh.position.set(xOffset, y, z);
    mesh.castShadow = true;
    mesh.receiveShadow = true;
    group.add(mesh);
  }

  return group;
}

export function buildStairModel(type) {
  const root = new THREE.Group();
  const stepsCount = 10;
  const stepWidth = 1.05;
  const stepDepth = 0.3;
  const stepThickness = 0.05;
  const rise = 0.2;
  const totalHeight = stepsCount * rise;
  const totalRun = (stepsCount - 1) * (stepDepth * 0.78);
  const length = Math.hypot(totalHeight, totalRun);
  const angle = Math.atan2(totalHeight, totalRun);

  if (type === 'monocosour') {
    // Центральная балка монокосоура + ступени по центру
    const beamGeo = new THREE.BoxGeometry(0.14, 0.18, length);
    const beam = new THREE.Mesh(beamGeo, accentMetalMaterial);
    beam.position.set(0, totalHeight * 0.45, -totalRun * 0.45);
    beam.rotation.x = angle;
    beam.castShadow = true;
    root.add(beam);

    const basePlate = new THREE.Mesh(new THREE.BoxGeometry(0.36, 0.03, 0.36), metalMaterial);
    basePlate.position.set(0, 0.015, 0.15);
    root.add(basePlate);

    root.add(createSteps(stepsCount, stepWidth, stepDepth, stepThickness, rise, 0, 0));
  } else if (type === 'doublecosour') {
    // Две несущие балки под краями ступеней
    const offsetX = stepWidth * 0.36;
    const beamGeo = new THREE.BoxGeometry(0.08, 0.16, length);

    [-offsetX, offsetX].forEach((xPos) => {
      const beam = new THREE.Mesh(beamGeo, metalMaterial);
      beam.position.set(xPos, totalHeight * 0.45, -totalRun * 0.45);
      beam.rotation.x = angle;
      beam.castShadow = true;
      root.add(beam);
    });

    root.add(createSteps(stepsCount, stepWidth, stepDepth, stepThickness, rise, 0, 0));
  } else {
    // Тетива: две боковые щеки по краям, ступени между ними
    const sideOffset = stepWidth * 0.5 + 0.03;
    const stringerGeo = new THREE.BoxGeometry(0.05, 0.24, length * 1.04);

    [-sideOffset, sideOffset].forEach((xPos) => {
      const stringer = new THREE.Mesh(stringerGeo, metalMaterial);
      stringer.position.set(xPos, totalHeight * 0.48, -totalRun * 0.46);
      stringer.rotation.x = angle;
      stringer.castShadow = true;
      root.add(stringer);
    });

    root.add(createSteps(stepsCount, stepWidth, stepDepth, stepThickness, rise, 0, 0));
  }

  // Центрируем модель в сцене
  const box = new THREE.Box3().setFromObject(root);
  const center = box.getCenter(new THREE.Vector3());
  root.position.set(-center.x, -box.min.y, -center.z);

  return root;
}