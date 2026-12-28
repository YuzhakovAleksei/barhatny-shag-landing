import * as THREE from 'three';
import { GLTFLoader } from 'three/examples/jsm/loaders/GLTFLoader.js';

const BASE = import.meta.env.BASE_URL || '/';

const MODEL_PATHS = {
  monocosour: `${BASE}monocosour.glb`,
  doublecosour: `${BASE}doublecosour.glb`,
  tetiva: `${BASE}tetiva.glb`,
};

const loader = new GLTFLoader();
const modelCache = new Map();

function normalizeAndCloneModel(sourceScene) {
  const clone = sourceScene.clone(true);
  clone.traverse((child) => {
    if (child.isMesh) {
      child.castShadow = true;
      child.receiveShadow = true;
    }
  });

  const wrapper = new THREE.Group();
  wrapper.add(clone);

  wrapper.updateMatrixWorld(true);
  const box = new THREE.Box3().setFromObject(wrapper);
  if (!box.isEmpty()) {
    const size = box.getSize(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;
    const targetSize = 2.4;
    const scale = targetSize / maxDim;

    clone.scale.setScalar(scale);
    wrapper.updateMatrixWorld(true);

    const scaledBox = new THREE.Box3().setFromObject(wrapper);
    const center = scaledBox.getCenter(new THREE.Vector3());

    // Центрируем по X и Z (ось вращения Y), а низ ставим на Y = 0
    clone.position.x -= center.x;
    clone.position.z -= center.z;
    clone.position.y -= scaledBox.min.y;
  }

  return wrapper;
}

export function loadStairModel(type) {
  const path = MODEL_PATHS[type];
  if (!path) {
    return Promise.reject(new Error(`Неизвестный тип лестницы: ${type}`));
  }

  if (modelCache.has(type)) {
    return Promise.resolve(normalizeAndCloneModel(modelCache.get(type)));
  }

  return new Promise((resolve, reject) => {
    loader.load(
      path,
      (gltf) => {
        modelCache.set(type, gltf.scene);
        resolve(normalizeAndCloneModel(gltf.scene));
      },
      undefined,
      (err) => {
        console.error('GLB load failed:', path, err);
        reject(err);
      },
    );
  });
}
