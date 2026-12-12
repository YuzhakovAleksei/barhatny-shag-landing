export function initLightbox({ gridSelector, lightboxSelector }) {
  const grid = document.querySelector(gridSelector);
  const lightbox = document.querySelector(lightboxSelector);
  if (!grid || !lightbox) return;

  const imgEl = lightbox.querySelector('#lightboxImg');
  const captionEl = lightbox.querySelector('#lightboxCaption');
  let items = [];
  let currentIndex = 0;

  function getVisibleTriggers() {
    return Array.from(grid.querySelectorAll('.gallery-item:not(.is-hidden) .gallery-trigger'));
  }

  function showAt(index) {
    items = getVisibleTriggers();
    if (!items.length) return;
    currentIndex = (index + items.length) % items.length;
    const trigger = items[currentIndex];
    const src = trigger.dataset.src;
    const caption = trigger.dataset.caption || '';

    imgEl.src = src;
    imgEl.alt = caption;
    captionEl.textContent = caption;
  }

  function open(index) {
    showAt(index);
    lightbox.classList.add('is-open');
    lightbox.setAttribute('aria-hidden', 'false');
    document.body.style.overflow = 'hidden';
  }

  function close() {
    lightbox.classList.remove('is-open');
    lightbox.setAttribute('aria-hidden', 'true');
    document.body.style.overflow = '';
    imgEl.src = '';
  }

  grid.addEventListener('click', (e) => {
    const trigger = e.target.closest('.gallery-trigger');
    if (!trigger) return;
    const visible = getVisibleTriggers();
    const idx = visible.indexOf(trigger);
    if (idx !== -1) open(idx);
  });

  lightbox.addEventListener('click', (e) => {
    if (e.target.matches('[data-close]')) close();
    if (e.target.matches('[data-prev]')) showAt(currentIndex - 1);
    if (e.target.matches('[data-next]')) showAt(currentIndex + 1);
  });

  document.addEventListener('keydown', (e) => {
    if (!lightbox.classList.contains('is-open')) return;
    if (e.key === 'Escape') close();
    if (e.key === 'ArrowLeft') showAt(currentIndex - 1);
    if (e.key === 'ArrowRight') showAt(currentIndex + 1);
  });
}