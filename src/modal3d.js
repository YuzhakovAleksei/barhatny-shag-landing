import * as THREE from 'three';
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js';
import { buildStairModel } from './stairModels.js';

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

  const defaultCameraPos = new THREE.Vector3(2.4, 1.85, 2.8);
  const defaultTarget = new THREE.Vector3(0, 0.95, 0);

  function ensureRenderer() {
    if (renderer) return;

    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: true,
    });
    renderer.setPixelRatio(Math.min(window.devicePixelRatio || 1, 2));
    renderer.shadowMap.enabled = true;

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

    // Если пользователь начал крутить руками — отключаем автоповорот, чтобы не мешать
    controls.addEventListener('start', () => {
      autoRotate = false;
      updateAutoRotateButton();
    });

    const ambient = new THREE.HemisphereLight(0xffffff, 0xd8dce3, 1.15);
    scene.add(ambient);

    const dirLight = new THREE.DirectionalLight(0xffffff, 1.35);
    dirLight.position.set(3.5, 5.5, 4);
    dirLight.castShadow = true;
    scene.add(dirLight);

    const grid = new THREE.GridHelper(5, 10, 0xcbd2dc, 0xe4e7ec);
    scene.add(grid);

    pivotGroup = new THREE.Group();
    scene.add(pivotGroup);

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

  function setModel(type, label) {
    ensureRenderer();
    if (titleEl) titleEl.textContent = `3D-модель: ${label}`;

    while (pivotGroup.children.length > 0) {
      pivotGroup.remove(pivotGroup.children[0]);
    }

    const model = buildStairModel(type);
    pivotGroup.add(model);

    autoRotate = true;
    updateAutoRotateButton();
    resetCamera();
    resizeRenderer();
  }

  function renderLoop() {
    if (!isOpen) return;
    animationId = requestAnimationFrame(renderLoop);

    // Медленное вращение вокруг вертикальной оси камеры (оси Y)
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
      open(btn.dataset.open3d, btn.dataset.label || btn.dataset.open3d);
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