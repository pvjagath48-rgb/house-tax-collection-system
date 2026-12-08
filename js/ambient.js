(function () {
  const video = document.getElementById('ambientVideo');
  const reducedMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  if (!video || !HTMLCanvasElement.prototype.captureStream || reducedMotion) return;

  const isSmallScreen = window.matchMedia('(max-width: 700px), (pointer: coarse)').matches;
  const frameRate = isSmallScreen ? 12 : 20;
  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d');
  if (!context) return;

  canvas.width = isSmallScreen ? 720 : 960;
  canvas.height = isSmallScreen ? 405 : 540;

  const width = canvas.width;
  const height = canvas.height;
  const background = document.createElement('canvas');
  background.width = width;
  background.height = height;
  const backgroundContext = background.getContext('2d');
  if (!backgroundContext) return;

  const backgroundGradient = backgroundContext.createLinearGradient(0, 0, width, height);
  backgroundGradient.addColorStop(0, '#071a12');
  backgroundGradient.addColorStop(0.55, '#0b2d20');
  backgroundGradient.addColorStop(1, '#06150f');
  backgroundContext.fillStyle = backgroundGradient;
  backgroundContext.fillRect(0, 0, width, height);

  backgroundContext.strokeStyle = 'rgba(167, 245, 204, 0.075)';
  backgroundContext.lineWidth = 1;
  for (let x = -width; x < width * 2; x += 64) {
    backgroundContext.beginPath();
    backgroundContext.moveTo(x, 0);
    backgroundContext.lineTo(x - 180, height);
    backgroundContext.stroke();
  }
  for (let y = 52; y < height; y += 52) {
    backgroundContext.beginPath();
    backgroundContext.moveTo(0, y);
    backgroundContext.lineTo(width, y);
    backgroundContext.stroke();
  }

  const particleCount = isSmallScreen ? 20 : 30;
  const particles = Array.from({ length: particleCount }, function (_, index) {
    return {
      x: (index * 197 + 41) % width,
      y: (index * 113 + 73) % height,
      radius: 1 + (index % 3) * 0.6,
      speed: 0.16 + (index % 5) * 0.06,
      phase: index * 0.7
    };
  });

  let pointerX = 0;
  let pointerY = 0;
  let elapsed = 0;
  let frameId;
  let timeoutId;
  let isVisible = false;
  let heroObserver;
  const stream = canvas.captureStream(frameRate);
  video.srcObject = stream;

  function drawFrame() {
    frameId = null;
    if (!isVisible || document.hidden) return;

    elapsed += 1 / frameRate;
    context.drawImage(background, 0, 0);

    [
      { x: width * 0.72 + Math.sin(elapsed) * 60 + pointerX, y: height * 0.29 + pointerY, size: width * 0.3, color: 'rgba(27, 180, 111, 0.24)' },
      { x: width * 0.28 - pointerX * 0.4, y: height * 0.79 - pointerY, size: width * 0.25, color: 'rgba(36, 118, 89, 0.2)' }
    ].forEach(function (glow) {
      const gradient = context.createRadialGradient(glow.x, glow.y, 0, glow.x, glow.y, glow.size);
      gradient.addColorStop(0, glow.color);
      gradient.addColorStop(1, 'rgba(7, 26, 18, 0)');
      context.fillStyle = gradient;
      context.fillRect(0, 0, width, height);
    });

    context.strokeStyle = 'rgba(121, 233, 177, 0.24)';
    context.lineWidth = 2;
    context.shadowColor = 'rgba(78, 201, 143, 0.65)';
    context.shadowBlur = 10;
    context.beginPath();
    context.moveTo(0, height * 0.71);
    context.bezierCurveTo(width * 0.26, height * 0.63 + Math.sin(elapsed) * 12, width * 0.45, height * 0.86, width * 0.65, height * 0.72);
    context.bezierCurveTo(width * 0.85, height * 0.61, width * 0.92, height * 0.79 + Math.cos(elapsed) * 10, width, height * 0.64);
    context.stroke();
    context.shadowBlur = 0;

    particles.forEach(function (particle) {
      const y = (particle.y - elapsed * particle.speed * 90 + height) % height;
      const pulse = 0.45 + Math.sin(elapsed * 2 + particle.phase) * 0.28;
      context.beginPath();
      context.arc(particle.x, y, particle.radius, 0, Math.PI * 2);
      context.fillStyle = `rgba(186, 255, 218, ${pulse})`;
      context.fill();
    });

    timeoutId = window.setTimeout(function () {
      timeoutId = null;
      frameId = window.requestAnimationFrame(drawFrame);
    }, 1000 / frameRate);
  }

  function stopAnimation() {
    isVisible = false;
    if (timeoutId) {
      window.clearTimeout(timeoutId);
      timeoutId = null;
    }
    if (frameId) {
      window.cancelAnimationFrame(frameId);
      frameId = null;
    }
    video.pause();
  }

  function startAnimation() {
    if (isVisible || document.hidden) return;
    isVisible = true;
    frameId = window.requestAnimationFrame(drawFrame);
    video.play().catch(function () {
      video.classList.add('ambient-disabled');
      stopAnimation();
    });
  }

  if (window.matchMedia('(pointer: fine)').matches) {
    window.addEventListener('pointermove', function (event) {
      pointerX = (event.clientX / window.innerWidth - 0.5) * 22;
      pointerY = (event.clientY / window.innerHeight - 0.5) * 14;
    }, { passive: true });
  }

  const hero = video.closest('.hero-section');
  if ('IntersectionObserver' in window && hero) {
    heroObserver = new IntersectionObserver(function (entries) {
      if (entries[0].isIntersecting) {
        startAnimation();
      } else {
        stopAnimation();
      }
    });
    heroObserver.observe(hero);
  } else {
    startAnimation();
  }

  document.addEventListener('visibilitychange', function () {
    if (document.hidden) {
      stopAnimation();
      if (heroObserver) heroObserver.unobserve(hero);
    } else if (heroObserver) {
      heroObserver.observe(hero);
    } else if (!hero || (
      hero.getBoundingClientRect().top < window.innerHeight &&
      hero.getBoundingClientRect().bottom > 0
    )) {
      startAnimation();
    }
  });
})();
