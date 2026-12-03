(function () {
  const img = document.getElementById('lightbox-img');
  const halo = document.getElementById('lightbox-img-halo');
  const container = img ? img.offsetParent : null; 

  if (!img || !halo) return;

  function syncGeometry() {
    if (!img.offsetWidth || !img.offsetHeight) return; 
    halo.style.top = img.offsetTop + 'px';
    halo.style.left = img.offsetLeft + 'px';
    halo.style.width = img.offsetWidth + 'px';
    halo.style.height = img.offsetHeight + 'px';
  }

  function updateHalo() {
    const src = img.getAttribute('src');

    if (!src) {
      halo.classList.remove('is-visible');
      return;
    }

    halo.classList.remove('is-visible');

    const preload = new Image();
    preload.onload = () => {
      if (img.getAttribute('src') !== src) return;
      halo.style.backgroundImage = `url("${src}")`;
      requestAnimationFrame(() => {
        syncGeometry();
        halo.classList.add('is-visible');
      });
    };
    preload.src = src;
  }

  const srcObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.attributeName === 'src') {
        updateHalo();
        break;
      }
    }
  });
  srcObserver.observe(img, { attributes: true, attributeFilter: ['src'] });

  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => syncGeometry());
    resizeObserver.observe(img);
    if (container) resizeObserver.observe(container);
  } else {
    window.addEventListener('resize', syncGeometry);
  }

  if (img.getAttribute('src')) updateHalo();
})();