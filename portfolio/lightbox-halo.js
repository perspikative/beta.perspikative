/* ═══════════════════════════════════════════════════════════════
   HALO LUMINEUX AUTOUR DU DESSIN EN LIGHTBOX
   ───────────────────────────────────────────────────────────────
   Le halo est simplement l'image elle-même, floutée et plus saturée,
   calée en arrière-plan EXACTEMENT sur le rectangle réel affiché par
   #lightbox-img (sa largeur/hauteur/position telles que rendues, pas
   celles de son conteneur). C'est indispensable car les dessins ont
   tous des formats différents : sans ce calage, le halo prendrait la
   taille du cadre plutôt que celle du dessin et débordait n'importe
   où selon le format.

   Comme le flou ne diffuse les pixels que sur une distance limitée,
   seule la bande proche des bords du dessin "fuit" visuellement dans
   le halo — ce qui donne naturellement un contour coloré par les
   teintes dominantes des bords, sans analyse de pixels.
   ═══════════════════════════════════════════════════════════════ */

(function () {
  const img = document.getElementById('lightbox-img');
  const halo = document.getElementById('lightbox-img-halo');
  const container = img ? img.offsetParent : null; // .lightbox-left normalement

  if (!img || !halo) return;

  // Pose le halo très exactement sur le rectangle rendu de l'image
  // (gère les formats portrait/paysage, et tout redimensionnement).
  function syncGeometry() {
    if (!img.offsetWidth || !img.offsetHeight) return; // image masquée / pas encore rendue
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

    // Petite temporisation : on masque le halo le temps que la nouvelle
    // image soit posée en fond, pour éviter un flash de l'ancienne couleur
    halo.classList.remove('is-visible');

    const preload = new Image();
    preload.onload = () => {
      // On vérifie que src n'a pas déjà changé entre temps (navigation rapide)
      if (img.getAttribute('src') !== src) return;
      halo.style.backgroundImage = `url("${src}")`;
      // Le rectangle de #lightbox-img ne prend sa taille finale (selon le
      // format du dessin) qu'une fois l'image elle-même chargée/rendue :
      // on recale donc la géométrie juste avant d'afficher le halo.
      requestAnimationFrame(() => {
        syncGeometry();
        halo.classList.add('is-visible');
      });
    };
    preload.src = src;
  }

  // Déclenché à chaque fois que script.js modifie l'attribut src
  // (ouverture de la lightbox, flèches précédent/suivant)
  const srcObserver = new MutationObserver((mutations) => {
    for (const mutation of mutations) {
      if (mutation.attributeName === 'src') {
        updateHalo();
        break;
      }
    }
  });
  srcObserver.observe(img, { attributes: true, attributeFilter: ['src'] });

  // Recale le halo si la taille affichée de l'image change (resize de la
  // fenêtre, rotation mobile, changement de mise en page responsive…)
  if (typeof ResizeObserver !== 'undefined') {
    const resizeObserver = new ResizeObserver(() => syncGeometry());
    resizeObserver.observe(img);
    if (container) resizeObserver.observe(container);
  } else {
    window.addEventListener('resize', syncGeometry);
  }

  // Au cas où l'image serait déjà chargée au moment où ce script s'exécute
  if (img.getAttribute('src')) updateHalo();
})();
