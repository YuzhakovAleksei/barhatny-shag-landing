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

export function loadStairModel(type) {
  const path = MODEL_PATHS[type];
  if (!path) {
    return Promise.reject(new Error(`Неизвестный тип лестницы: ${type}`));
  }

  if (modelCache.has(type)) {
    return Promise.resolve(modelCache.get(type).clone(true));
  }

  return new Promise((resolve, reject) => {
    loader.load(
      path,
      (gltf) => {
        modelCache.set(type, gltf.scene);
        resolve(gltf.scene.clone(true));
      },
      undefined,
      (err) => {
        console.error('GLB load failed:', path, err);
        reject(err);
      },
    );
  });
}
