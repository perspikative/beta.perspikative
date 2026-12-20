/* ------------------------------------------------------------------
   Effet "neige" en fond de page — Perspikative
   Petites boules de neige de tailles variées qui tombent lentement.
   Autonome : crée son propre <canvas>, pas de CSS à ajouter ailleurs.
------------------------------------------------------------------- */
(function () {
  // Respecte les préférences d'accessibilité (mouvement réduit)
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return;

  const canvas = document.createElement('canvas');
  canvas.id = 'snow-canvas';
  Object.assign(canvas.style, {
    position: 'fixed',
    top: '0',
    left: '0',
    width: '100%',
    height: '100%',
    pointerEvents: 'none',
    zIndex: '1', // ajuste si besoin pour passer derrière/devant certains éléments
  });
  document.body.appendChild(canvas);

  const ctx = canvas.getContext('2d');
  let width, height;
  let flakes = [];

  // Sélecteurs CSS des zones où la neige ne doit jamais tomber.
  // Ajoute ici d'autres sélecteurs ('.ma-section', '#mon-id', ...) si besoin.
  const EXCLUDE_SELECTORS = ['footer'];

  // Largeur (en px) de la zone de fondu autour de ces éléments : plus c'est grand,
  // plus la neige apparaît/disparaît en douceur plutôt que d'un coup.
  const FADE_DISTANCE = 10;
  // Vitesse de la transition elle-même (0-1, plus petit = plus doux/progressif)
  const FADE_EASING = 0.06;

  function getExcludedRects() {
    const rects = [];
    for (const selector of EXCLUDE_SELECTORS) {
      document.querySelectorAll(selector).forEach((el) => {
        const rect = el.getBoundingClientRect();
        if (rect.width > 0 && rect.height > 0) rects.push(rect);
      });
    }
    return rects;
  }

  // Facteur de visibilité (0 à 1) d'un point selon sa proximité avec les zones
  // protégées : 1 loin d'elles, 0 une fois bien à l'intérieur, et un dégradé
  // doux sur toute la largeur FADE_DISTANCE autour du bord.
  function visibilityAt(x, y, rects) {
    let factor = 1;
    for (const rect of rects) {
      const dx = Math.max(rect.left - x, x - rect.right, 0);
      const dy = Math.max(rect.top - y, y - rect.bottom, 0);
      const outsideDist = Math.sqrt(dx * dx + dy * dy);
      let signedDist = outsideDist;
      if (outsideDist === 0) {
        const insideDist = Math.min(x - rect.left, rect.right - x, y - rect.top, rect.bottom - y);
        signedDist = -insideDist;
      }
      const local = Math.min(1, Math.max(0, (signedDist + FADE_DISTANCE / 2) / FADE_DISTANCE));
      factor = Math.min(factor, local);
    }
    return factor;
  }

  // Nombre de flocons proportionnel à la surface de l'écran (plafonné)
  function flakeCount() {
    return Math.min(65, Math.floor((width * height) / 24000));
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createFlake() {
    const radius = Math.random() * 5 + 2.5; // tailles variées, plus grosses : 2.5px à 7.5px

    // Texture granuleuse : chaque flocon est un petit amas de grains fixes
    // (générés une fois, pas à chaque frame) pour un rendu "crunchy" et stable.
    // La racine carrée répartit les grains uniformément dans le disque plutôt
    // que de les concentrer au centre, pour garder un contour bien rond.
    const grainCount = Math.max(8, Math.round(radius * 6.5));
    const grains = Array.from({ length: grainCount }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.sqrt(Math.random()) * radius * 0.92;
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        r: Math.random() * 0.6 + 0.25,
        alpha: Math.random() * 0.3 + 0.7, // grains plus denses, presque tous bien visibles
      };
    });

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius,
      grains,
      speedY: radius * 0.08 + 0.16,  // chute lente, légèrement accélérée
      visibility: 1, // facteur de fondu courant (s'ajuste en douceur vers sa cible)
      swayAmplitude: Math.random() * 0.6 + 0.3, // amplitude du balancement
      swaySpeed: Math.random() * 0.004 + 0.002, // vitesse du balancement, lente et douce
      drift: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.004,
      opacity: Math.random() * 0.2 + 0.8, // à peine transparent, bien chargé en neige
    };
  }

  function init() {
    resize();
    flakes = Array.from({ length: flakeCount() }, createFlake);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';

    // Recalculé à chaque frame pour suivre le scroll et le redimensionnement.
    const excludedRects = getExcludedRects();

    for (const flake of flakes) {
      // Fondu doux : on avance la visibilité actuelle vers sa cible petit à
      // petit (plutôt que de basculer net à 0 ou 1), pour une apparition et
      // une disparition en douceur près des zones protégées.
      const targetVisibility = visibilityAt(flake.x, flake.y, excludedRects);
      flake.visibility += (targetVisibility - flake.visibility) * FADE_EASING;

      if (flake.visibility > 0.01) {
        ctx.save();
        ctx.translate(flake.x, flake.y);
        ctx.rotate(flake.rotation);

        // Rendu granuleux : un amas de petits points fixes plutôt qu'un disque lisse
        for (const grain of flake.grains) {
          ctx.globalAlpha = flake.opacity * grain.alpha * flake.visibility;
          ctx.beginPath();
          ctx.arc(grain.dx, grain.dy, grain.r, 0, Math.PI * 2);
          ctx.fill();
        }

        ctx.restore();
      }

      // Chute lente et balancement doux et ample pour un mouvement gracieux
      flake.y += flake.speedY;
      flake.drift += flake.swaySpeed;
      flake.x += Math.sin(flake.drift) * flake.swayAmplitude;
      flake.rotation += flake.rotationSpeed;

      // Recyclage en haut quand un flocon sort de l'écran
      if (flake.y > height + flake.radius) {
        flake.y = -flake.radius;
        flake.x = Math.random() * width;
      }
      if (flake.x > width + flake.radius) flake.x = -flake.radius;
      if (flake.x < -flake.radius) flake.x = width + flake.radius;
    }

    ctx.globalAlpha = 1;
    requestAnimationFrame(draw);
  }

  window.addEventListener('resize', () => {
    resize();
    // Réajuste le nombre de flocons si l'écran change beaucoup
    const target = flakeCount();
    if (flakes.length < target) {
      flakes = flakes.concat(Array.from({ length: target - flakes.length }, createFlake));
    } else {
      flakes.length = target;
    }
  });

  init();
  requestAnimationFrame(draw);
})();
