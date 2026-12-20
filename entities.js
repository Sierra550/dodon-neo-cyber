// ==========================================
// 5. PLAYER, MEGA-BEAM, ENEMIES & BOSSES
// ==========================================
function resetPlayer() {
  player.x = W / 2;
  player.y = H * 0.80;
  player.vx = 0;
  player.vy = 0;
  player.bank = 0;
  player.hp = 3;
  player.bombs = 3;
  player.invuln = 2.0;
  player.power = 1;
  player.laserRamp = 0;
  player.wingmen = new Array(
    { x: player.x - 32, y: player.y + 12 },
    { x: player.x + 32, y: player.y + 12 }
  );
}

function triggerBomb() {
  if (state.mode !== 'PLAYING' || player.bombs <= 0 || state.bombFlash > 0.2) return;
  player.bombs--;
  player.invuln = Math.max(player.invuln, 2.8);
  state.bombFlash = 1.0;
  sfx.playBomb();
  addScreenShake(24);
  state.hitstop = 0.05;

  for (const b of enemyBullets) {
    spawnHitSparks(b.x, b.y, -Math.PI / 2, '#9ee8ff');
    state.score += 60;
  }
  enemyBullets.length = 0;

  for (const e of enemies) {
    damageEnemy(e, 340, e.x, e.y, true);
  }
}

function updatePlayer(dt) {
  if (player.invuln > 0) player.invuln -= dt;

  player.laserMode = touchState.laserHeld && state.mode === 'PLAYING';
  if (player.laserMode) {
    player.laserRamp = Math.min(1.0, player.laserRamp + dt * 5.5);
  } else {
    player.laserRamp = Math.max(0.0, player.laserRamp - dt * 8.0);
  }

  sfx.setLaserBeam(player.laserRamp > 0.05, player.power >= 2);

  player.vx *= 0.80;
  player.vy *= 0.80;

  const targetBank = Math.max(-1, Math.min(1, player.vx / 420));
  player.bank += (targetBank - player.bank) * Math.min(1, 15 * dt);

  if (Math.abs(player.bank) > 0.25 && Math.random() < 0.75) {
    const span = 26 * (1 - Math.abs(player.bank) * 0.22);
    contrails.push({ x: player.x - span, y: player.y + 12, life: 0.32, maxLife: 0.32 });
    contrails.push({ x: player.x + span, y: player.y + 12, life: 0.32, maxLife: 0.32 });
  }

  const spread = player.laserMode ? 14 : 34;
  const targets = new Array(
    { x: player.x - spread, y: player.y + (player.laserMode ? -14 : 12) },
    { x: player.x + spread, y: player.y + (player.laserMode ? -14 : 12) }
  );
  for (let i = 0; i < 2; i++) {
    player.wingmen[i].x += (targets[i].x - player.wingmen[i].x) * Math.min(1, 20 * dt);
    player.wingmen[i].y += (targets[i].y - player.wingmen[i].y) * Math.min(1, 20 * dt);
  }

  if (player.laserRamp > 0.05) {
    const beamHalfWidth = (22 + player.power * 7) * player.laserRamp;
    let closestY = -20;
    let hitTarget = null;

    for (const e of enemies) {
      if (e.y < player.y - 10 && Math.abs(e.x - player.x) <= e.r + beamHalfWidth * 0.78) {
        const contactY = e.y + e.r * 0.55;
        if (contactY > closestY) {
          closestY = contactY;
          hitTarget = e;
        }
      }
    }

    player.laserEndY = closestY;
    player.laserHitEnemy = hitTarget;

    if (hitTarget) {
      const dps = (380 + player.power * 140) * player.laserRamp;
      damageEnemy(hitTarget, dps * dt, player.x + (Math.random() - 0.5) * 18, closestY, false);
      addScreenShake(0.65);
      addLight(player.x, closestY, 85, 'rgba(90, 230, 255, 0.85)', 0.04);

      if (Math.random() < 0.75) {
        spawnHitSparks(
          player.x + (Math.random() - 0.5) * beamHalfWidth * 1.2,
          closestY,
          Math.PI / 2 + (Math.random() - 0.5) * 1.4,
          player.power >= 2 ? '#ff8ce6' : '#8ceeff'
        );
      }
    }
  } else {
    player.laserEndY = -20;
    player.laserHitEnemy = null;
  }

  player.fireTimer -= dt;
  if (player.fireTimer <= 0) {
    player.fireTimer = player.laserMode ? 0.085 : 0.058;
    if (!player.laserMode) sfx.playShot();
    addLight(player.x, player.y - 22, 42, 'rgba(255, 195, 90, 0.35)', 0.04);

    if (!player.laserMode) {
      playerBullets.push({ x: player.x - 7, y: player.y - 18, vx: -18, vy: -1320, dmg: 12, type: 'tracer' });
      playerBullets.push({ x: player.x + 7, y: player.y - 18, vx: 18, vy: -1320, dmg: 12, type: 'tracer' });
      spawnShellCasing(player.x - 11, player.y, -1);
      spawnShellCasing(player.x + 11, player.y, 1);

      if (player.power >= 2) {
        playerBullets.push({ x: player.x - 15, y: player.y - 12, vx: -115, vy: -1260, dmg: 10, type: 'tracer' });
        playerBullets.push({ x: player.x + 15, y: player.y - 12, vx: 115, vy: -1260, dmg: 10, type: 'tracer' });
        playerBullets.push({ x: player.x - 22, y: player.y - 6, vx: -220, vy: -1200, dmg: 9, type: 'tracer' });
        playerBullets.push({ x: player.x + 22, y: player.y - 6, vx: 220, vy: -1200, dmg: 9, type: 'tracer' });
      }
      for (const w of player.wingmen) {
        playerBullets.push({ x: w.x, y: w.y - 10, vx: (w.x - player.x) * 1.8, vy: -1240, dmg: 9, type: 'plasma' });
      }
    }
  }
}

function drawMegaLaser() {
  if (player.laserRamp <= 0.02) return;

  const r = player.laserRamp;
  const isHyper = player.power >= 2;
  const pulse = Math.sin(state.time * 55) * 4.5 + Math.cos(state.time * 31) * 2.5;
  const baseHalfW = ((isHyper ? 28 : 21) + pulse * 0.45) * r;
  const startY = player.y - 24;
  const endY = player.laserEndY;

  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  const outerW = baseHalfW * 2.35;
  const outerGrad = ctx.createLinearGradient(player.x - outerW, 0, player.x + outerW, 0);
  if (isHyper) {
    outerGrad.addColorStop(0, 'rgba(255, 40, 140, 0)');
    outerGrad.addColorStop(0.25, 'rgba(255, 60, 160, 0.28)');
    outerGrad.addColorStop(0.5, 'rgba(255, 130, 220, 0.55)');
    outerGrad.addColorStop(0.75, 'rgba(255, 60, 160, 0.28)');
    outerGrad.addColorStop(1, 'rgba(255, 40, 140, 0)');
  } else {
    outerGrad.addColorStop(0, 'rgba(0, 140, 255, 0)');
    outerGrad.addColorStop(0.25, 'rgba(20, 175, 255, 0.30)');
    outerGrad.addColorStop(0.5, 'rgba(90, 230, 255, 0.58)');
    outerGrad.addColorStop(0.75, 'rgba(20, 175, 255, 0.30)');
    outerGrad.addColorStop(1, 'rgba(0, 140, 255, 0)');
  }
  ctx.fillStyle = outerGrad;
  ctx.fillRect(player.x - outerW, endY, outerW * 2, startY - endY);

  const mainGrad = ctx.createLinearGradient(player.x - baseHalfW, 0, player.x + baseHalfW, 0);
  if (isHyper) {
    mainGrad.addColorStop(0, 'rgba(255, 50, 130, 0)');
    mainGrad.addColorStop(0.2, 'rgba(255, 95, 185, 0.85)');
    mainGrad.addColorStop(0.5, '#ffffff');
    mainGrad.addColorStop(0.8, 'rgba(255, 95, 185, 0.85)');
    mainGrad.addColorStop(1, 'rgba(255, 50, 130, 0)');
  } else {
    mainGrad.addColorStop(0, 'rgba(30, 190, 255, 0)');
    mainGrad.addColorStop(0.2, 'rgba(70, 225, 255, 0.88)');
    mainGrad.addColorStop(0.5, '#ffffff');
    mainGrad.addColorStop(0.8, 'rgba(70, 225, 255, 0.88)');
    mainGrad.addColorStop(1, 'rgba(30, 190, 255, 0)');
  }
  ctx.fillStyle = mainGrad;
  ctx.fillRect(player.x - baseHalfW, endY, baseHalfW * 2, startY - endY);

  const coreW = baseHalfW * 0.42;
  ctx.fillStyle = 'rgba(255, 255, 255, 0.96)';
  ctx.fillRect(player.x - coreW, endY, coreW * 2, startY - endY);

  ctx.strokeStyle = isHyper ? 'rgba(255, 210, 245, 0.85)' : 'rgba(190, 248, 255, 0.85)';
  ctx.lineWidth = 2.6;
  for (let strand = 0; strand < 2; strand++) {
    ctx.beginPath();
    const phase = state.time * 28 + strand * Math.PI;
    for (let y = startY; y >= endY; y -= 18) {
      const wave = Math.sin(y * 0.032 + phase) * (baseHalfW * 0.95);
      if (y === startY) ctx.moveTo(player.x + wave, y);
      else ctx.lineTo(player.x + wave, y);
    }
    ctx.stroke();
  }

  for (const w of player.wingmen) {
    ctx.strokeStyle = isHyper ? '#ff8ce6' : '#7ae8ff';
    ctx.lineWidth = 5 * r;
    ctx.beginPath();
    ctx.moveTo(w.x, w.y - 6);
    ctx.lineTo(player.x, startY - 12);
    ctx.stroke();
  }

  const flareR = (34 + pulse) * r;
  const flare = ctx.createRadialGradient(player.x, startY, 2, player.x, startY, flareR);
  flare.addColorStop(0, '#ffffff');
  flare.addColorStop(0.4, isHyper ? 'rgba(255, 90, 190, 0.9)' : 'rgba(70, 220, 255, 0.9)');
  flare.addColorStop(1, 'rgba(0, 0, 0, 0)');
  ctx.fillStyle = flare;
  ctx.beginPath();
  ctx.arc(player.x, startY, flareR, 0, Math.PI * 2);
  ctx.fill();

  if (player.laserHitEnemy) {
    const impR = (42 + pulse * 1.4) * r;
    const imp = ctx.createRadialGradient(player.x, endY, 3, player.x, endY, impR);
    imp.addColorStop(0, '#ffffff');
    imp.addColorStop(0.35, isHyper ? 'rgba(255, 110, 200, 0.95)' : 'rgba(90, 235, 255, 0.95)');
    imp.addColorStop(1, 'rgba(0, 0, 0, 0)');
    ctx.fillStyle = imp;
    ctx.beginPath();
    ctx.arc(player.x, endY, impR, 0, Math.PI * 2);
    ctx.fill();

    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 2.5;
    ctx.beginPath();
    ctx.ellipse(player.x, endY, impR * 0.95, impR * 0.34, 0, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

function drawPlayer() {
  if (player.invuln > 0 && Math.floor(player.invuln * 20) % 2 === 0) return;

  for (let i = 0; i < player.wingmen.length; i++) {
    const w = player.wingmen[i];
    const side = i === 0 ? -1 : 1;
    ctx.save();
    ctx.translate(w.x, w.y);

    const tg = ctx.createLinearGradient(0, 5, 0, 22);
    tg.addColorStop(0, 'rgba(110, 230, 255, 0.95)');
    tg.addColorStop(1, 'rgba(110, 230, 255, 0)');
    ctx.fillStyle = tg;
    ctx.fillRect(-2.5, 5, 5, 15 + Math.random() * 5);

    ctx.fillStyle = '#2b3746';
    ctx.strokeStyle = '#8aa4c2';
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(0, -11);
    ctx.lineTo(6, -4);
    ctx.lineTo(7, 6);
    ctx.lineTo(-7, 6);
    ctx.lineTo(-6, -4);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    ctx.fillStyle = '#d93829';
    ctx.fillRect(side * 2 - 1.5, -3, 3, 5);
    ctx.fillStyle = '#c4d6eb';
    ctx.fillRect(-2.5, -14, 1.5, 4);
    ctx.fillRect(1.0, -14, 1.5, 4);
    ctx.restore();
  }

  ctx.save();
  ctx.translate(player.x, player.y);
  const scaleX = (1 - Math.abs(player.bank) * 0.22) * 0.92;
  const scaleY = 0.92;
  ctx.scale(scaleX, scaleY);

  ctx.fillStyle = 'rgba(0, 0, 0, 0.46)';
  ctx.beginPath();
  ctx.moveTo(22, -16);
  ctx.lineTo(54, 14);
  ctx.lineTo(24, 34);
  ctx.lineTo(-12, 26);
  ctx.closePath();
  ctx.fill();

  const thrustLen = (player.laserMode ? 22 : 34) + Math.random() * 14;
  const nozzles = new Array(-7.5, 7.5);
  for (const ox of nozzles) {
    const grad = ctx.createLinearGradient(ox, 20, ox, 20 + thrustLen);
    grad.addColorStop(0, '#ffffff');
    grad.addColorStop(0.22, '#6be0ff');
    grad.addColorStop(0.65, 'rgba(35, 120, 255, 0.45)');
    grad.addColorStop(1, 'rgba(35, 120, 255, 0)');
    ctx.fillStyle = grad;
    ctx.beginPath();
    ctx.moveTo(ox - 4.2, 20);
    ctx.lineTo(ox + 4.2, 20);
    ctx.lineTo(ox, 20 + thrustLen);
    ctx.closePath();
    ctx.fill();

    ctx.fillStyle = '#1b222c';
    ctx.fillRect(ox - 4.5, 17, 9, 5);
    ctx.strokeStyle = '#6d829c';
    ctx.lineWidth = 0.9;
    ctx.strokeRect(ox - 4.5, 17, 9, 5);
  }

  const missiles = new Array(-24, 24);
  for (const mx of missiles) {
    ctx.fillStyle = '#9aaec4';
    ctx.fillRect(mx - 1.5, -10, 3, 18);
    ctx.fillStyle = '#e03e2d';
    ctx.fillRect(mx - 1.5, -12, 3, 3);
  }

  const wingGrad = ctx.createLinearGradient(-42, 0, 42, 0);
  wingGrad.addColorStop(0, '#2a3545');
  wingGrad.addColorStop(0.25, '#5b6e87');
  wingGrad.addColorStop(0.5, '#7e93ad');
  wingGrad.addColorStop(0.75, '#5b6e87');
  wingGrad.addColorStop(1, '#2a3545');

  ctx.fillStyle = wingGrad;
  ctx.beginPath();
  ctx.moveTo(0, -34);
  ctx.lineTo(10, -14);
  ctx.lineTo(22, -16);
  ctx.lineTo(42, -4);
  ctx.lineTo(39, 8);
  ctx.lineTo(18, 12);
  ctx.lineTo(15, 22);
  ctx.lineTo(9, 19);
  ctx.lineTo(-9, 19);
  ctx.lineTo(-15, 22);
  ctx.lineTo(-18, 12);
  ctx.lineTo(-39, 8);
  ctx.lineTo(-42, -4);
  ctx.lineTo(-22, -16);
  ctx.lineTo(-10, -14);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = '#b4cae3';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.strokeStyle = 'rgba(15, 23, 34, 0.65)';
  ctx.lineWidth = 0.9;
  ctx.beginPath();
  ctx.moveTo(-14, -10);
  ctx.lineTo(-36, 0);
  ctx.moveTo(14, -10);
  ctx.lineTo(36, 0);
  ctx.moveTo(-12, 4);
  ctx.lineTo(-32, 6);
  ctx.moveTo(12, 4);
  ctx.lineTo(32, 6);
  ctx.stroke();

  ctx.fillStyle = '#d93829';
  ctx.beginPath();
  ctx.moveTo(-25, -8);
  ctx.lineTo(-35, -3);
  ctx.lineTo(-33, 2);
  ctx.lineTo(-23, -3);
  ctx.closePath();
  ctx.fill();

  ctx.beginPath();
  ctx.moveTo(25, -8);
  ctx.lineTo(35, -3);
  ctx.lineTo(33, 2);
  ctx.lineTo(23, -3);
  ctx.closePath();
  ctx.fill();

  ctx.fillStyle = '#ff3b30';
  ctx.fillRect(-41, -2, 2.5, 4);
  ctx.fillStyle = '#34c759';
  ctx.fillRect(38.5, -2, 2.5, 4);

  const fuseGrad = ctx.createLinearGradient(-8, -36, 8, 20);
  fuseGrad.addColorStop(0, '#9eb3cc');
  fuseGrad.addColorStop(0.5, '#667a94');
  fuseGrad.addColorStop(1, '#394759');
  ctx.fillStyle = fuseGrad;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(6.5, -16);
  ctx.lineTo(8, 17);
  ctx.lineTo(-8, 17);
  ctx.lineTo(-6.5, -16);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = '#cfe2f7';
  ctx.lineWidth = 0.9;
  ctx.stroke();

  ctx.strokeStyle = '#e2effc';
  ctx.lineWidth = 1.4;
  ctx.beginPath();
  ctx.moveTo(0, -38);
  ctx.lineTo(0, -45);
  ctx.stroke();

  const canopyGrad = ctx.createLinearGradient(-4, -20, 4, -4);
  canopyGrad.addColorStop(0, '#fff3b0');
  canopyGrad.addColorStop(0.35, '#d48817');
  canopyGrad.addColorStop(0.75, '#4a2c06');
  canopyGrad.addColorStop(1, '#1c1204');
  ctx.fillStyle = canopyGrad;
  ctx.beginPath();
  ctx.ellipse(0, -12, 3.6, 10.5, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#2c3847';
  ctx.lineWidth = 1.1;
  ctx.stroke();

  ctx.fillStyle = 'rgba(255, 255, 255, 0.78)';
  ctx.beginPath();
  ctx.ellipse(-1.1, -15, 1.0, 4.2, -0.15, 0, Math.PI * 2);
  ctx.fill();

  ctx.restore();

  if (player.laserMode) {
    ctx.save();
    ctx.strokeStyle = 'rgba(255, 65, 85, 0.95)';
    ctx.lineWidth = 1.8;
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius + 3.5, 0, Math.PI * 2);
    ctx.stroke();

    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(player.x, player.y, player.radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }
}
