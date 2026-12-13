import './style.css';
import { initLightbox } from './lightbox.js';
import { initStair3DModal } from './modal3d.js';

initLightbox({
  gridSelector: '#galleryGrid',
  lightboxSelector: '#lightbox',
});

initStair3DModal({
  modalSelector: '#model3dModal',
  canvasSelector: '#model3dCanvas',
});

// Переключение отдельных галерей по типам лестниц и ограждениям
const filterButtons = document.querySelectorAll('.filter-btn');
const galleryItems = document.querySelectorAll('.gallery-item');

function applyCategory(category) {
  filterButtons.forEach((btn) => {
    const isCurrent = btn.dataset.filter === category;
    btn.classList.toggle('is-active', isCurrent);
    btn.setAttribute('aria-selected', String(isCurrent));
  });

  galleryItems.forEach((item) => {
    item.classList.toggle('is-hidden', item.dataset.category !== category);
  });
}

filterButtons.forEach((btn) => {
  btn.addEventListener('click', () => {
    applyCategory(btn.dataset.filter);
  });
});

const initialBtn = document.querySelector('.filter-btn.is-active') || filterButtons[0];
if (initialBtn) {
  applyCategory(initialBtn.dataset.filter);
}