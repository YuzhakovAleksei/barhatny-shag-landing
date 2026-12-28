import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { HDRLoader } from 'three/examples/jsm/loaders/HDRLoader.js';
import { loadStairModel } from './stairModels.js';

export function initStair3DModal({ modalSelector, canvasSelector }) {
  const modal = document.querySelector(modalSelector);
  const canvas = document.querySelector(canvasSelector);
  if (!modal || !canvas) return;

  const titleEl = modal.querySelector('#model3dTitle');
  const autoRotateBtn = modal.querySelector('#model3dAutoRotate');
  const resetViewBtn = modal.querySelector('#model3dReset');

  let renderer = null;
  let scene = null;
  let camera = null;
  let controls = null;
  let pivotGroup = null;
  let animationId = null;
  let isOpen = false;
  let autoRotate = true;
  let envMapPromise = null;
  let loadToken = 0;

  const defaultCameraPos = new THREE.Vector3(2.4, 1.85, 2.8);
  const defaultTarget = new THREE.Vector3(0, 0.95, 0);

  function ensureEnvironment() {
    if (envMapPromise) return envMapPromise;

    const pmrem = new THREE.PMREMGenerator(renderer);
    pmrem.compileEquirectangularShader();

    envMapPromise = new Promise((resolve) => {
    new HDRLoader().load(
      './Apartment_Stairs.hdr',
      (hdrTexture) => {
        hdrTexture.mapping = THREE.EquirectangularReflectionMapping;
        const envRT = pmrem.fromEquirectangular(hdrTexture);
        hdrTexture.dispose();
        pmrem.dispose();
        resolve(envRT.texture);
      },
      undefined,
      (err) => {
        console.warn('Не удалось загрузить HDRI:', err);
        pmrem.dispose();
        resolve(null);
      },
    );
    }).then((envTexture) => {
      if (envTexture && scene) {
        scene.environment = envTexture;
        scene.environmentIntensity = 0.85;
      }
      return envTexture;
    });

    return envMapPromise;
  }

  function ensureRenderer() {
    if (renderer) return;

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;
    renderer.outputColorSpace = THREE.SRGBColorSpace;
    renderer.toneMapping = THREE.ACESFilmicToneMapping;
    renderer.toneMappingExposure = 1.0;

    scene = new THREE.Scene();
    scene.background = new THREE.Color(0xf5f6f8);

    camera = new THREE.PerspectiveCamera(42, 16 / 10, 0.1, 100);
    camera.position.copy(defaultCameraPos);

    controls = new OrbitControls(camera, canvas);
    controls.enableDamping = true;
    controls.dampingFactor = 0.06;
    controls.target.copy(defaultTarget);
    controls.minDistance = 1.4;
    controls.maxDistance = 8;

    controls.addEventListener('start', () => {
      autoRotate = false;
      updateAutoRotateButton();
    });

    const ambient = new THREE.HemisphereLight(0xffffff, 0xd8dce3, 0.65);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 0.9);
    dirLight.position.set(3.5, 5.5, 4);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const grid = new THREE.GridHelper(5, 10, 0xcbd2dc, 0xe4e7ec);
    scene.add(grid);

    pivotGroup = new THREE.Group();
    scene.add(pivotGroup);

    ensureEnvironment();
    window.addEventListener('resize', resizeRenderer);
  }

  function resizeRenderer() {
    if (!renderer || !camera || !isOpen) return;
    const rect = canvas.getBoundingClientRect();
    const width = Math.max(rect.width, 300);
    const height = Math.max(rect.height, 240);
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function updateAutoRotateButton() {
    if (!autoRotateBtn) return;
    autoRotateBtn.textContent = autoRotate ? 'Автоповорот: вкл' : 'Автоповорот: выкл';
    autoRotateBtn.setAttribute('aria-pressed', String(autoRotate));
  }

  function resetCamera() {
    if (!camera || !controls) return;
    camera.position.copy(defaultCameraPos);
    controls.target.copy(defaultTarget);
    controls.update();
  }

  function fitCameraToObject(object) {
    if (!camera || !controls || !object) return;

    object.updateMatrixWorld(true);
    const box = new THREE.Box3().setFromObject(object);
    if (box.isEmpty()) {
      resetCamera();
      return;
    }

    const size = box.getSize(new THREE.Vector3());
    const center = box.getCenter(new THREE.Vector3());
    const maxDim = Math.max(size.x, size.y, size.z) || 1;

    const fovRad = THREE.MathUtils.degToRad(camera.fov);
    const fitHeightDistance = size.y / (2 * Math.tan(fovRad / 2));
    const fitWidthDistance = size.x / (2 * Math.tan(fovRad / 2)) / Math.max(camera.aspect, 0.5);
    const distance = Math.max(fitHeightDistance, fitWidthDistance, maxDim) * 1.25;

    const direction = defaultCameraPos.clone().sub(defaultTarget).normalize();
    camera.position.copy(center).addScaledVector(direction, distance);
    camera.near = Math.max(0.05, distance / 100);
    camera.far = Math.max(100, distance * 20);
    camera.updateProjectionMatrix();

    controls.target.copy(center);
    controls.minDistance = maxDim * 0.4;
    controls.maxDistance = maxDim * 6;
    controls.update();
  }


  function replacePivotModel(model) {
    while (pivotGroup.children.length > 0) {
      pivotGroup.remove(pivotGroup.children[0]);
    }
    pivotGroup.rotation.y = 0;
    pivotGroup.add(model);
  }

  async function setModel(type, label) {
    ensureRenderer();

    const currentToken = ++loadToken;
    if (titleEl) {
      titleEl.textContent = `3D-модель: ${label}`;
    }

    // Очищаем сцену перед загрузкой нового .glb, чтобы не оставались старые меши
    replacePivotModel(new THREE.Group());
    autoRotate = true;
    updateAutoRotateButton();
    resetCamera();
    resizeRenderer();

    try {
      const loadedModel = await loadStairModel(type);

      // Модалку могли закрыть или уже переключить на другой тип лестницы
      if (!isOpen || currentToken !== loadToken) return;

      if (!loadedModel || !(loadedModel instanceof THREE.Object3D)) {
        throw new Error(`Пустой или некорректный объект модели для типа "${type}"`);
      }

      replacePivotModel(loadedModel);
      fitCameraToObject(loadedModel);
      resizeRenderer();
    } catch (err) {
      if (!isOpen || currentToken !== loadToken) return;
      console.error(`[modal3d] Ошибка загрузки 3D-модели (${type}):`, err);
      replacePivotModel(new THREE.Group());
    }
  }



  function renderLoop() {
    if (!isOpen) return;
    animationId = requestAnimationFrame(renderLoop);

    if (autoRotate && pivotGroup) {
      pivotGroup.rotation.y += 0.005;
    }

    controls.update();
    renderer.render(scene, camera);
  }

  function open(type, label) {
    isOpen = true;
    modal.classList.add('is-open');
    modal.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';

    setModel(type, label);
    renderLoop();
  }

  function close() {
    isOpen = false;
    loadToken += 1;
    modal.classList.remove('is-open');
    modal.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    if (animationId) {
      cancelAnimationFrame(animationId);
      animationId = null;
    }
  }

  document.querySelectorAll('[data-open-3d]').forEach((btn) => {
    btn.addEventListener('click', () => {
      const rawType = btn.getAttribute('data-open-3d') || btn.dataset.open3d;
      const type = rawType ? rawType.trim() : '';
      const label = (btn.dataset.label || type || 'Модель').trim();

      if (!type) {
        console.error('[modal3d] Не задан тип модели на кнопке:', btn);
        return;
      }

      open(type, label);
    });
  });



  if (autoRotateBtn) {
    autoRotateBtn.addEventListener('click', () => {
      autoRotate = !autoRotate;
      updateAutoRotateButton();
    });
  }

  if (resetViewBtn) {
    resetViewBtn.addEventListener('click', () => {
      resetCamera();
    });
  }

  modal.addEventListener('click', (e) => {
    if (e.target.matches('[data-close-3d]')) close();
  });

  document.addEventListener('keydown', (e) => {
    if (isOpen && e.key === 'Escape') close();
  });
}
