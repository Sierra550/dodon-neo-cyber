// ==========================================
// 3. REALISTIC ENVIRONMENTS & PARTICLE EFFECTS
// ==========================================
const terrainProps = [];
const cloudLayers = [];
let groundScroll = 0;

function initEnvironment() {
  terrainProps.length = 0;
  cloudLayers.length = 0;

  for (let i = 0; i < 80; i++) {
    const tier = i < 52 ? 0 : 1;
    const w = tier === 0 ? 44 + Math.random() * 58 : 38 + Math.random() * 50;
    const h = tier === 0 ? 52 + Math.random() * 75 : 46 + Math.random() * 70;
    const windows = [];
    const cols = Math.floor(w / 7);
    const rows = Math.floor(h / 8);
    for (let r = 1; r < rows - 1; r++) {
      for (let c = 1; c < cols - 1; c++) {
        if (Math.random() < 0.24) {
          windows.push({
            x: c * 7,
            y: r * 8,
            cool: Math.random() < 0.7
          });
        }
      }
    }
    terrainProps.push({
      x: Math.random() * (W + 100) - 50,
      y: Math.random() * (H + 300) - 150,
      w, h, tier,
      beaconPhase: Math.random() * Math.PI * 2,
      windows
    });
  }

  for (let i = 0; i < 24; i++) {
    cloudLayers.push({
      x: Math.random() * W,
      y: Math.random() * H,
      r: 100 + Math.random() * 170,
      speed: 1.4 + Math.random() * 2.1,
      alpha: 0.04 + Math.random() * 0.06
    });
  }
}

function updateEnvironment(dt, scrollMult) {
  groundScroll = (groundScroll + 56 * scrollMult * dt) % 120;

  for (const b of terrainProps) {
    const spd = (b.tier === 0 ? 48 : 76) * scrollMult;
    b.y += spd * dt;
    b.beaconPhase += dt * 4.5;
    if (b.y > H + 40) {
      b.y = -b.h - 40;
      b.x = Math.random() * (W + 80) - 40;
    }
  }

  for (const c of cloudLayers) {
    c.y += c.speed * 72 * scrollMult * dt;
    c.x += Math.sin(c.y * 0.004) * 16 * dt;
    if (c.y - c.r > H) {
      c.y = -c.r;
      c.x = Math.random() * W;
    }
  }
}

function drawEnvironment() {
  const stg = STAGES[Math.min(STAGES.length - 1, state.stageIndex)];

  const bgGrad = ctx.createLinearGradient(0, 0, 0, H);
  bgGrad.addColorStop(0, stg.skyTop);
  bgGrad.addColorStop(1, stg.skyBot);
  ctx.fillStyle = bgGrad;
  ctx.fillRect(0, 0, W, H);

  if (stg.theme === 'ocean') {
    ctx.strokeStyle = 'rgba(56, 242, 178, 0.09)';
    ctx.lineWidth = 1.2;
    for (let y = groundScroll - 120; y < H; y += 60) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.bezierCurveTo(W * 0.33, y + 12, W * 0.66, y - 12, W, y);
      ctx.stroke();
    }
    const piers = new Array(120, 520);
    for (const px of piers) {
      ctx.fillStyle = '#0b1a26';
      ctx.fillRect(px, 0, 80, H);
      ctx.strokeStyle = 'rgba(130, 210, 255, 0.22)';
      ctx.setLineDash(new Array(14, 14));
      ctx.beginPath();
      ctx.moveTo(px + 40, groundScroll - 120);
      ctx.lineTo(px + 40, H);
      ctx.stroke();
      ctx.setLineDash(new Array());
    }
  } else if (stg.theme === 'foundry') {
    const channels = new Array(160, 540);
    for (const lx of channels) {
      const lg = ctx.createLinearGradient(lx - 24, 0, lx + 24, 0);
      lg.addColorStop(0, 'rgba(255, 80, 20, 0.05)');
      lg.addColorStop(0.5, 'rgba(255, 145, 40, 0.36)');
      lg.addColorStop(1, 'rgba(255, 80, 20, 0.05)');
      ctx.fillStyle = lg;
      ctx.fillRect(lx - 24, 0, 48, H);
    }
  } else if (stg.theme === 'fortress' || stg.theme === 'core') {
    ctx.strokeStyle = stg.theme === 'core' ? 'rgba(255, 56, 92, 0.18)' : 'rgba(197, 122, 255, 0.16)';
    ctx.lineWidth = 1.5;
    for (let y = groundScroll - 120; y < H; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(180, y + 60);
      ctx.lineTo(540, y + 60);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  } else {
    ctx.strokeStyle = 'rgba(65, 130, 195, 0.12)';
    ctx.lineWidth = 1;
    for (let y = groundScroll - 120; y < H; y += 120) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }
  }

  if (stg.theme !== 'clouds') {
    const camX = W / 2 + (player.x - W / 2) * 0.18;
    const camY = H * 0.55;

    for (let tier = 0; tier <= 1; tier++) {
      for (const b of terrainProps) {
        if (b.tier !== tier) continue;
        const heightScale = tier === 0 ? 0.045 : 0.12;
        const offsetX = (b.x + b.w / 2 - camX) * heightScale;
        const offsetY = (b.y + b.h / 2 - camY) * heightScale;

        ctx.fillStyle = 'rgba(0,0,0,0.52)';
        ctx.fillRect(b.x + 8, b.y + 11, b.w, b.h);

        const wallColor = stg.theme === 'foundry' ? '#1c0d09' : (stg.theme === 'core' ? '#1c080e' : '#0a1424');
        const roofColor = stg.theme === 'foundry' ? '#29140e' : (stg.theme === 'core' ? '#290c14' : '#112138');
        const edgeColor = stg.theme === 'foundry' ? 'rgba(255,120,60,0.22)' : (stg.theme === 'core' ? 'rgba(255,65,100,0.25)' : 'rgba(95,175,245,0.22)');

        ctx.fillStyle = wallColor;
        ctx.beginPath();
        ctx.moveTo(b.x, b.y);
        ctx.lineTo(b.x + b.w, b.y);
        ctx.lineTo(b.x + b.w + offsetX, b.y + offsetY);
        ctx.lineTo(b.x + offsetX, b.y + offsetY);
        ctx.closePath();
        ctx.fill();

        const rx = b.x + offsetX;
        const ry = b.y + offsetY;
        ctx.fillStyle = roofColor;
        ctx.fillRect(rx, ry, b.w, b.h);
        ctx.strokeStyle = edgeColor;
        ctx.lineWidth = 0.8;
        ctx.strokeRect(rx, ry, b.w, b.h);

        for (const win of b.windows) {
          ctx.fillStyle = stg.theme === 'foundry' || stg.theme === 'core'
            ? 'rgba(255, 130, 70, 0.35)'
            : (win.cool ? 'rgba(135, 210, 255, 0.32)' : 'rgba(255, 185, 95, 0.35)');
          ctx.fillRect(rx + win.x, ry + win.y, 2.8, 3.5);
        }
      }
    }
  }

  const cloudMult = stg.theme === 'clouds' ? 3.2 : 1.0;
  for (const c of cloudLayers) {
    const a = Math.min(0.28, c.alpha * cloudMult);
    const g = ctx.createRadialGradient(c.x, c.y, 10, c.x, c.y, c.r);
    g.addColorStop(0, `rgba(175, 215, 250, ${a})`);
    g.addColorStop(1, 'rgba(175, 215, 250, 0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(c.x, c.y, c.r, 0, Math.PI * 2);
    ctx.fill();
  }
}

// ==========================================
// 4. PARTICLES, SHELLS & EXPLOSIONS
// ==========================================
const particles = [];
const casings = [];
const shockwaves = [];
const dynamicLights = [];
const contrails = [];

function addLight(x, y, r, color, life = 0.08) {
  dynamicLights.push({ x, y, r, color, life, maxLife: life });
}

function spawnShellCasing(x, y, side) {
  casings.push({
    x, y,
    vx: side * (50 + Math.random() * 45),
    vy: 35 + Math.random() * 55,
    rot: Math.random() * Math.PI * 2,
    vrot: (Math.random() - 0.5) * 24,
    life: 0.58
  });
}

function spawnExplosion(x, y, scale = 1.0, isCyber = false) {
  sfx.playExplosion(scale);
  addScreenShake(scale * 8.5);
  addLight(x, y, 130 * scale, isCyber ? 'rgba(80, 225, 255, 0.9)' : 'rgba(255, 155, 55, 0.92)', 0.2);

  shockwaves.push({
    x, y,
    r: 6,
    maxR: 92 * scale,
    life: 0.35,
    maxLife: 0.35,
    color: isCyber ? '100, 230, 255' : '255, 195, 110'
  });

  const count = Math.floor(24 * scale);
  for (let i = 0; i < count; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (40 + Math.random() * 220) * Math.sqrt(scale);
    const isSpark = i % 2 === 0;
    particles.push({
      type: isSpark ? 'spark' : 'fire',
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      size: isSpark ? (1.4 + Math.random() * 1.8) : (6 + Math.random() * 12) * scale,
      life: (isSpark ? 0.32 : 0.44) + Math.random() * 0.22,
      maxLife: 0.66,
      drag: isSpark ? 0.94 : 0.90,
      color: isCyber
        ? (isSpark ? '#b5f4ff' : '#1e90ff')
        : (isSpark ? '#ffd685' : '#ff5e1a')
    });
  }

  const smokeCount = Math.floor(10 * scale);
  for (let i = 0; i < smokeCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = (14 + Math.random() * 70) * Math.sqrt(scale);
    particles.push({
      type: 'smoke',
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd + 25,
      size: (11 + Math.random() * 15) * scale,
      life: 0.75 + Math.random() * 0.5,
      maxLife: 1.25,
      drag: 0.93,
      color: '#1b222c'
    });
  }

  const debrisCount = Math.floor(6 * scale);
  for (let i = 0; i < debrisCount; i++) {
    const ang = Math.random() * Math.PI * 2;
    const spd = 70 + Math.random() * 180;
    particles.push({
      type: 'debris',
      x, y,
      vx: Math.cos(ang) * spd,
      vy: Math.sin(ang) * spd,
      rot: Math.random() * Math.PI * 2,
      vrot: (Math.random() - 0.5) * 18,
      size: 3.2 + Math.random() * 4.8,
      life: 0.65 + Math.random() * 0.35,
      maxLife: 1.0,
      drag: 0.96,
      color: '#7689a1'
    });
  }
}

function spawnHitSparks(x, y, angle, color = '#ffcf70') {
  for (let i = 0; i < 4; i++) {
    const a = angle + (Math.random() - 0.5) * 1.3;
    const spd = 85 + Math.random() * 165;
    particles.push({
      type: 'spark',
      x, y,
      vx: Math.cos(a) * spd,
      vy: Math.sin(a) * spd,
      size: 1.6,
      life: 0.14 + Math.random() * 0.1,
      maxLife: 0.24,
      drag: 0.91,
      color
    });
  }
}

function updateParticles(dt) {
  for (let i = particles.length - 1; i >= 0; i--) {
    const p = particles[i];
    p.life -= dt;
    if (p.life <= 0) {
      particles.splice(i, 1);
      continue;
    }
    p.vx *= Math.pow(p.drag, dt * 60);
    p.vy *= Math.pow(p.drag, dt * 60);
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    if (p.type === 'smoke') p.size += 18 * dt;
    if (p.type === 'debris') p.rot += p.vrot * dt;
  }

  for (let i = casings.length - 1; i >= 0; i--) {
    const c = casings[i];
    c.life -= dt;
    if (c.life <= 0) {
      casings.splice(i, 1);
      continue;
    }
    c.vy += 290 * dt;
    c.x += c.vx * dt;
    c.y += c.vy * dt;
    c.rot += c.vrot * dt;
  }

  for (let i = contrails.length - 1; i >= 0; i--) {
    const ct = contrails[i];
    ct.life -= dt;
    ct.y += 145 * dt;
    if (ct.life <= 0) contrails.splice(i, 1);
  }

  for (let i = shockwaves.length - 1; i >= 0; i--) {
    const s = shockwaves[i];
    s.life -= dt;
    if (s.life <= 0) {
      shockwaves.splice(i, 1);
      continue;
    }
    const t = 1 - s.life / s.maxLife;
    s.r = 6 + (s.maxR - 6) * (1 - Math.pow(1 - t, 3));
  }

  for (let i = dynamicLights.length - 1; i >= 0; i--) {
    dynamicLights[i].life -= dt;
    if (dynamicLights[i].life <= 0) dynamicLights.splice(i, 1);
  }
}

function drawParticles() {
  for (const ct of contrails) {
    const alpha = (ct.life / ct.maxLife) * 0.28;
    ctx.fillStyle = `rgba(215, 238, 255, ${alpha})`;
    ctx.beginPath();
    ctx.arc(ct.x, ct.y, 1.8, 0, Math.PI * 2);
    ctx.fill();
  }

  for (const p of particles) {
    if (p.type === 'smoke') {
      const alpha = Math.min(0.44, (p.life / p.maxLife) * 0.52);
      ctx.fillStyle = `rgba(20, 26, 34, ${alpha})`;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'debris') {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(p.rot);
      ctx.fillStyle = p.color;
      ctx.fillRect(-p.size / 2, -p.size / 3, p.size, p.size * 0.6);
      ctx.restore();
    }
  }

  for (const c of casings) {
    ctx.save();
    ctx.translate(c.x, c.y);
    ctx.rotate(c.rot);
    ctx.fillStyle = `rgba(235, 190, 95, ${Math.min(1, c.life * 2)})`;
    ctx.fillRect(-2, -0.8, 4, 1.6);
    ctx.restore();
  }

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const p of particles) {
    if (p.type === 'fire') {
      const ratio = p.life / p.maxLife;
      const g = ctx.createRadialGradient(p.x, p.y, 0, p.x, p.y, p.size);
      g.addColorStop(0, `rgba(255, 245, 200, ${ratio})`);
      g.addColorStop(0.4, p.color);
      g.addColorStop(1, 'rgba(0,0,0,0)');
      ctx.fillStyle = g;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    } else if (p.type === 'spark') {
      ctx.strokeStyle = p.color;
      ctx.lineWidth = p.size;
      ctx.beginPath();
      ctx.moveTo(p.x, p.y);
      ctx.lineTo(p.x - p.vx * 0.035, p.y - p.vy * 0.035);
      ctx.stroke();
    }
  }

  for (const s of shockwaves) {
    const alpha = (s.life / s.maxLife) * 0.72;
    ctx.strokeStyle = `rgba(${s.color}, ${alpha})`;
    ctx.lineWidth = 2.6 * (s.life / s.maxLife);
    ctx.beginPath();
    ctx.arc(s.x, s.y, s.r, 0, Math.PI * 2);
    ctx.stroke();
  }

  for (const l of dynamicLights) {
    const alpha = l.life / l.maxLife;
    const g = ctx.createRadialGradient(l.x, l.y, 0, l.x, l.y, l.r);
    g.addColorStop(0, l.color.replace(/[\d.]+\)$/, `${alpha})`));
    g.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(l.x, l.y, l.r, 0, Math.PI * 2);
    ctx.fill();
  }

  ctx.restore();
}
