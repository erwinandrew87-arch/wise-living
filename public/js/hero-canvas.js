let activeAnimationFrame = null;

export function mountHeroCanvas(canvas) {
  if (!canvas) return () => {};
  const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
  const ctx = canvas.getContext('2d');
  if (!ctx) return () => {};

  const palette = ['#0284C7', '#4F46E5', '#E11D48', '#F59E0B', '#10B981', '#0891B2'];
  let width = 0;
  let height = 0;
  const mouse = { x: -9999, y: -9999 };
  const particles = Array.from({ length: 34 }, (_, i) => ({
    x: Math.random(),
    y: Math.random(),
    vx: (Math.random() - 0.5) * 0.00035,
    vy: (Math.random() - 0.5) * 0.00035,
    r: 2.2 + (i % 4) * 1.1,
    color: palette[i % palette.length],
    alpha: 0.18 + (i % 5) * 0.05
  }));

  function resize() {
    const rect = canvas.getBoundingClientRect();
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    width = Math.max(rect.width, 320);
    height = Math.max(rect.height, 320);
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  function onMove(e) {
    const rect = canvas.getBoundingClientRect();
    mouse.x = e.clientX - rect.left;
    mouse.y = e.clientY - rect.top;
  }

  function onLeave() {
    mouse.x = -9999;
    mouse.y = -9999;
  }

  function drawFrame() {
    ctx.clearRect(0, 0, width, height);

    // Subtle soft aura blobs
    const grad1 = ctx.createRadialGradient(width * 0.82, height * 0.25, 10, width * 0.82, height * 0.25, width * 0.45);
    grad1.addColorStop(0, 'rgba(8, 145, 178, 0.11)');
    grad1.addColorStop(1, 'rgba(8, 145, 178, 0)');
    ctx.fillStyle = grad1;
    ctx.fillRect(0, 0, width, height);

    const grad2 = ctx.createRadialGradient(width * 0.15, height * 0.78, 10, width * 0.15, height * 0.78, width * 0.42);
    grad2.addColorStop(0, 'rgba(79, 70, 229, 0.09)');
    grad2.addColorStop(1, 'rgba(79, 70, 229, 0)');
    ctx.fillStyle = grad2;
    ctx.fillRect(0, 0, width, height);

    for (let i = 0; i < particles.length; i++) {
      const p = particles[i];
      if (!reduced) {
        p.x += p.vx;
        p.y += p.vy;
        if (p.x < 0.02 || p.x > 0.98) p.vx *= -1;
        if (p.y < 0.02 || p.y > 0.98) p.vy *= -1;
      }
      const px = p.x * width;
      const py = p.y * height;

      const dxm = mouse.x - px;
      const dym = mouse.y - py;
      const distMouse = Math.hypot(dxm, dym);
      const drawX = distMouse < 150 ? px - dxm * 0.04 : px;
      const drawY = distMouse < 150 ? py - dym * 0.04 : py;

      for (let j = i + 1; j < particles.length; j++) {
        const q = particles[j];
        const qx = q.x * width;
        const qy = q.y * height;
        const dist = Math.hypot(drawX - qx, drawY - qy);
        if (dist < 135) {
          ctx.beginPath();
          ctx.moveTo(drawX, drawY);
          ctx.lineTo(qx, qy);
          ctx.strokeStyle = `rgba(15, 41, 66, ${(1 - dist / 135) * 0.075})`;
          ctx.lineWidth = 1;
          ctx.stroke();
        }
      }

      ctx.beginPath();
      ctx.arc(drawX, drawY, p.r, 0, Math.PI * 2);
      ctx.fillStyle = p.color;
      ctx.globalAlpha = p.alpha;
      ctx.fill();
      ctx.globalAlpha = 1;
    }

    if (!reduced && !document.hidden) {
      activeAnimationFrame = requestAnimationFrame(drawFrame);
    }
  }

  resize();
  window.addEventListener('resize', resize);
  canvas.parentElement?.addEventListener('mousemove', onMove);
  canvas.parentElement?.addEventListener('mouseleave', onLeave);
  drawFrame();

  return () => {
    if (activeAnimationFrame) cancelAnimationFrame(activeAnimationFrame);
    window.removeEventListener('resize', resize);
    canvas.parentElement?.removeEventListener('mousemove', onMove);
    canvas.parentElement?.removeEventListener('mouseleave', onLeave);
  };
}

export function openBreathingAnchor(onContinue = null) {
  const root = document.querySelector('#breath-root');
  if (!root) return;

  root.innerHTML = `
    <div class="breath-backdrop" role="dialog" aria-modal="true" aria-label="Latihan jeda napas">
      <div class="breath-card">
        <span class="eyebrow">Jeda Kesadaran · 10 Detik</span>
        <h2>Tarik napas sejenak sebelum melangkah</h2>
        <p class="muted">Ikuti ritme lingkaran ini agar pikiran lebih tenang dan jujur pada diri sendiri.</p>
        <div class="breath-stage">
          <div class="breath-ring outer"></div>
          <div class="breath-ring inner"></div>
          <div class="breath-core">
            <strong id="breath-cue">Tarik Napas</strong>
            <span id="breath-count">4</span>
          </div>
        </div>
        <div class="breath-actions">
          <button class="btn ghost" id="breath-close">Tutup</button>
          ${onContinue ? '<button class="btn primary" id="breath-next">Saya siap melanjutkan →</button>' : ''}
        </div>
      </div>
    </div>
  `;

  const cue = root.querySelector('#breath-cue');
  const count = root.querySelector('#breath-count');
  const phases = [
    ['Tarik Napas', 4],
    ['Tahan Lembut', 2],
    ['Hembuskan', 4]
  ];
  let phaseIndex = 0;
  let secLeft = phases[0][1];

  const interval = setInterval(() => {
    secLeft -= 1;
    if (secLeft <= 0) {
      phaseIndex = (phaseIndex + 1) % phases.length;
      secLeft = phases[phaseIndex][1];
    }
    if (cue && count) {
      cue.textContent = phases[phaseIndex][0];
      count.textContent = String(secLeft);
    }
  }, 1000);

  const cleanup = () => {
    clearInterval(interval);
    root.innerHTML = '';
  };

  root.querySelector('#breath-close')?.addEventListener('click', cleanup);
  root.querySelector('#breath-next')?.addEventListener('click', () => {
    cleanup();
    if (onContinue) onContinue();
  });
}
