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

  // Nombre de flocons proportionnel à la surface de l'écran (plafonné)
  function flakeCount() {
    return Math.min(90, Math.floor((width * height) / 18000));
  }

  function resize() {
    width = canvas.width = window.innerWidth;
    height = canvas.height = window.innerHeight;
  }

  function createFlake() {
    const radius = Math.random() * 3 + 1; // tailles variées : 1px à 4px

    // Texture granuleuse : chaque flocon est un petit amas de grains fixes
    // (générés une fois, pas à chaque frame) pour un rendu "crunchy" et stable.
    const grainCount = Math.max(4, Math.round(radius * 4));
    const grains = Array.from({ length: grainCount }, () => {
      const angle = Math.random() * Math.PI * 2;
      const dist = Math.random() * radius;
      return {
        dx: Math.cos(angle) * dist,
        dy: Math.sin(angle) * dist,
        r: Math.random() * 0.6 + 0.2,
        alpha: Math.random() * 0.5 + 0.5,
      };
    });

    return {
      x: Math.random() * width,
      y: Math.random() * height,
      radius,
      grains,
      speedY: radius * 0.09 + 0.12,  // chute bien plus lente
      swayAmplitude: Math.random() * 0.6 + 0.3, // amplitude du balancement
      swaySpeed: Math.random() * 0.004 + 0.002, // vitesse du balancement, lente et douce
      drift: Math.random() * Math.PI * 2,
      rotation: Math.random() * Math.PI * 2,
      rotationSpeed: (Math.random() - 0.5) * 0.004,
      opacity: Math.random() * 0.5 + 0.4,
    };
  }

  function init() {
    resize();
    flakes = Array.from({ length: flakeCount() }, createFlake);
  }

  function draw() {
    ctx.clearRect(0, 0, width, height);
    ctx.fillStyle = '#ffffff';

    for (const flake of flakes) {
      ctx.save();
      ctx.translate(flake.x, flake.y);
      ctx.rotate(flake.rotation);

      // Rendu granuleux : un amas de petits points fixes plutôt qu'un disque lisse
      for (const grain of flake.grains) {
        ctx.globalAlpha = flake.opacity * grain.alpha;
        ctx.beginPath();
        ctx.arc(grain.dx, grain.dy, grain.r, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.restore();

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
