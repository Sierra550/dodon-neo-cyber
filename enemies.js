// ==========================================
// 6. ENEMIES, BOSSES & PROJECTILES (PART 1)
// ==========================================
function spawnEnemy(type, x, y, pattern = 'straight') {
  const stgMult = 1 + state.stageIndex * 0.22;
  const stg = STAGES.at(Math.min(STAGES.length - 1, state.stageIndex));

  let cfg = { hp: Math.round(24 * stgMult), r: 14, score: 350, speed: 220 + state.stageIndex * 14 };
  if (type === 'gunship') {
    cfg = { hp: Math.round(105 * stgMult), r: 23, score: 1400, speed: 112 + state.stageIndex * 8 };
  } else if (type === 'cruiser') {
    cfg = { hp: Math.round(360 * stgMult), r: 38, score: 5200, speed: 62 };
  } else if (type === 'boss') {
    cfg = { hp: stg.bossHp, r: Math.round(74 * stg.bossScale), score: 60000 + state.stageIndex * 25000, speed: 50 };
  }

  enemies.push({
    type,
    stageNum: stg.num,
    x, y,
    vx: 0,
    vy: cfg.speed,
    hp: cfg.hp,
    maxHp: cfg.hp,
    r: cfg.r,
    score: cfg.score,
    pattern,
    timer: 0,
    fireTimer: 0.55 + Math.random() * 0.65,
    flash: 0,
    telegraph: 0,
    phase: 0,
    turretAngle: Math.PI / 2
  });
}

function updateWaveDirector(dt) {
  if (state.mode !== 'PLAYING' || state.bossActive) return;

  const stg = STAGES.at(Math.min(STAGES.length - 1, state.stageIndex));
  state.stageTime += dt;

  if (state.stageTime >= stg.duration && !state.bossActive) {
    state.bossActive = true;
    state.warningTimer = 3.4;
    sfx.playWarning();
    spawnEnemy('boss', W / 2, -135, 'boss');
    return;
  }

  const interval = Math.max(1.65, 2.35 - state.stageIndex * 0.11);
  const waveStep = Math.floor(state.stageTime / interval);
  if (waveStep > state.waveIndex) {
    state.waveIndex = waveStep;
    const roll = (waveStep + state.stageIndex) % 6;

    if (roll === 1) {
      for (let i = -3; i <= 3; i++) {
        spawnEnemy('scout', W / 2 + i * 78, -30 - Math.abs(i) * 26, 'sine');
      }
    } else if (roll === 2) {
      spawnEnemy('gunship', W * 0.24, -40, 'hover');
      spawnEnemy('gunship', W * 0.50, -70, 'hover');
      spawnEnemy('gunship', W * 0.76, -40, 'hover');
    } else if (roll === 3) {
      for (let i = 0; i < 6; i++) {
        spawnEnemy('scout', 80 + i * 48, -30 - i * 32, 'diagRight');
      }
    } else if (roll === 4) {
      spawnEnemy('cruiser', W * 0.32, -65, 'hover');
      spawnEnemy('cruiser', W * 0.68, -65, 'hover');
    } else if (roll === 5) {
      for (let i = 0; i < 6; i++) {
        spawnEnemy('scout', W - 80 - i * 48, -30 - i * 32, 'diagLeft');
      }
    } else {
      spawnEnemy('cruiser', W * 0.5, -60, 'hover');
      spawnEnemy('gunship', W * 0.2, -45, 'hover');
      spawnEnemy('gunship', W * 0.8, -45, 'hover');
    }
  }
}

function fireEnemySpread(x, y, count, spreadAngle, speed, baseAngle = null, color = '#ff5733', r = 4.2) {
  const aim = baseAngle !== null ? baseAngle : Math.atan2(player.y - y, player.x - x);
  for (let i = 0; i < count; i++) {
    const offset = count === 1 ? 0 : (i / (count - 1) - 0.5) * spreadAngle;
    const a = aim + offset;
    enemyBullets.push({
      x, y,
      vx: Math.cos(a) * speed,
      vy: Math.sin(a) * speed,
      r,
      color,
      grazed: false
    });
  }
}

function updateEnemies(dt) {
  for (let i = enemies.length - 1; i >= 0; i--) {
    const e = enemies.at(i);
    e.timer += dt;
    if (e.flash > 0) e.flash -= dt;
    if (e.telegraph > 0) e.telegraph -= dt;
    e.turretAngle = Math.atan2(player.y - e.y, player.x - e.x);

    if (e.pattern === 'sine') {
      e.y += e.vy * dt;
      e.x += Math.sin(e.timer * 3.1) * 170 * dt;
    } else if (e.pattern === 'diagRight') {
      e.y += e.vy * 0.92 * dt;
      e.x += 125 * dt;
    } else if (e.pattern === 'diagLeft') {
      e.y += e.vy * 0.92 * dt;
      e.x -= 125 * dt;
    } else if (e.pattern === 'hover') {
      const targetY = e.type === 'cruiser' ? 255 : 335;
      if (e.y < targetY) {
        e.y += e.vy * dt;
      } else {
        e.x += Math.sin(e.timer * 1.45) * 85 * dt;
        if (e.timer > 11.5) e.y += 145 * dt;
      }
    } else if (e.pattern === 'boss') {
      if (e.y < 265) {
        e.y += 72 * dt;
      } else {
        const speedMult = 0.8 + state.stageIndex * 0.12;
        e.x = W / 2 + Math.sin(e.timer * speedMult) * 195;
        e.y = 265 + Math.cos(e.timer * speedMult * 2) * 30;
      }
    } else {
      e.y += e.vy * dt;
    }

    if (e.hp < e.maxHp * 0.42 && Math.random() < 0.38) {
      particles.push({
        type: 'smoke',
        x: e.x + (Math.random() - 0.5) * e.r,
        y: e.y,
        vx: (Math.random() - 0.5) * 24,
        vy: 58,
        size: 7.5,
        life: 0.45,
        maxLife: 0.45,
        drag: 0.96,
        color: '#1b222c'
      });
    }

    e.fireTimer -= dt;
    if (e.fireTimer > 0 && e.fireTimer < 0.22) {
      e.telegraph = 0.22;
    }

    const spdBoost = 1 + state.stageIndex * 0.08;
    if (e.fireTimer <= 0 && e.y > 40 && e.y < H - 210) {
      if (e.type === 'scout') {
        e.fireTimer = Math.max(1.1, 1.65 - state.stageIndex * 0.08);
        fireEnemySpread(e.x, e.y + 12, 1 + (state.stageIndex >= 3 ? 1 : 0), 0.16, 330 * spdBoost, null, '#ff6a3d');
      } else if (e.type === 'gunship') {
        e.fireTimer = Math.max(0.95, 1.35 - state.stageIndex * 0.06);
        fireEnemySpread(e.x, e.y + 16, 3 + (state.stageIndex >= 4 ? 2 : 0), 0.48, 315 * spdBoost, null, '#ff9436');
      } else if (e.type === 'cruiser') {
        e.fireTimer = Math.max(1.05, 1.45 - state.stageIndex * 0.06);
        const ways = 4 + Math.floor(state.stageIndex / 2);
        fireEnemySpread(e.x - 24, e.y + 18, ways, 0.62, 300 * spdBoost, null, '#ff4d4d');
        fireEnemySpread(e.x + 24, e.y + 18, ways, 0.62, 300 * spdBoost, null, '#ff4d4d');
      } else if (e.type === 'boss') {
        updateBossPatterns(e, spdBoost);
      }
    }

    if (e.y > H + 130 || e.x < -130 || e.x > W + 130) {
      enemies.splice(i, 1);
    }
  }
}

function updateBossPatterns(e, spdBoost) {
  e.phase = (e.phase + 1) % 6;
  const stg = e.stageNum;
  const enraged = e.hp < e.maxHp * 0.45;
  e.fireTimer = enraged ? 0.46 : 0.62;

  if (e.phase === 0 || e.phase === 3) {
    const rings = 18 + stg * 3;
    const offset = e.timer * (0.85 + stg * 0.15);
    for (let k = 0; k < rings; k++) {
      const a = offset + (k / rings) * Math.PI * 2;
      enemyBullets.push({
        x: e.x, y: e.y + 10,
        vx: Math.cos(a) * (265 * spdBoost),
        vy: Math.sin(a) * (265 * spdBoost),
        r: 4.5,
        color: stg === 6 ? '#ff385c' : '#4de2ff',
        grazed: false
      });
    }
  } else if (e.phase === 1 || e.phase === 4) {
    const ways = 5 + Math.floor(stg / 2);
    fireEnemySpread(e.x - 46, e.y + 26, ways, 0.72, 355 * spdBoost, null, '#ff683b', 4.6);
    fireEnemySpread(e.x + 46, e.y + 26, ways, 0.72, 355 * spdBoost, null, '#ff683b', 4.6);
  } else {
    const cols = 7 + stg;
    for (let c = 0; c < cols; c++) {
      const bx = (W / (cols + 1)) * (c + 1) + Math.sin(e.timer * 3 + c) * 18;
      enemyBullets.push({
        x: bx, y: e.y + 30,
        vx: Math.sin(e.timer * 2 + c) * 45,
        vy: (320 + (c % 2) * 55) * spdBoost,
        r: 4.0,
        color: '#ffd147',
        grazed: false
      });
    }
  }
}

function damageEnemy(e, dmg, hitX, hitY, playHitSound = true) {
  e.hp -= dmg;
  e.flash = 0.045;
  if (playHitSound) {
    spawnHitSparks(hitX, hitY, Math.PI / 2 + (Math.random() - 0.5) * 0.8);
    sfx.playHit(e.type === 'cruiser' || e.type === 'boss');
  }

  if (e.hp <= 0) {
    const idx = enemies.indexOf(e);
    if (idx !== -1) enemies.splice(idx, 1);

    const scale = e.type === 'boss' ? 3.4 : (e.type === 'cruiser' ? 1.65 : (e.type === 'gunship' ? 1.15 : 0.85));
    spawnExplosion(e.x, e.y, scale, e.type === 'boss');

    state.combo++;
    state.comboTimer = 2.6;
    const mult = 1 + Math.min(5, state.combo * 0.12);
    state.score += Math.floor(e.score * mult);
    if (state.score > state.hiScore) {
      state.hiScore = state.score;
      localStorage.setItem('dodon_6stg_hi', state.hiScore);
    }

    if (e.type === 'boss') {
      state.hitstop = 0.12;
      state.bossActive = false;
      enemyBullets.length = 0;
      items.push({ x: e.x - 24, y: e.y, type: 'bomb', vy: 110 });
      items.push({ x: e.x + 24, y: e.y, type: 'power', vy: 110 });

      if (state.stageIndex < STAGES.length - 1) {
        state.mode = 'STAGE_CLEAR';
        state.stageClearTimer = 3.6;
        sfx.setLaserBeam(false);
      } else {
        state.mode = 'ALLCLEAR';
        sfx.setLaserBeam(false);
      }
    } else if (Math.random() < 0.16) {
      items.push({ x: e.x, y: e.y, type: 'power', vy: 135 });
    }
  }
}
// ==========================================
// 6. ENEMIES, BOSSES & PROJECTILES (PART 2)
// ==========================================
function drawEnemies() {
  for (const e of enemies) {
    ctx.save();
    ctx.translate(e.x, e.y);

    const hitWhite = e.flash > 0;

    ctx.fillStyle = 'rgba(0, 0, 0, 0.44)';
    ctx.beginPath();
    ctx.arc(18, 22, e.r * 0.88, 0, Math.PI * 2);
    ctx.fill();

    if (e.type === 'scout') {
      ctx.fillStyle = hitWhite ? '#ffffff' : '#354150';
      ctx.beginPath();
      ctx.moveTo(0, 20);
      ctx.lineTo(7, 8);
      ctx.lineTo(22, -4);
      ctx.lineTo(19, -12);
      ctx.lineTo(7, -8);
      ctx.lineTo(4, -18);
      ctx.lineTo(-4, -18);
      ctx.lineTo(-7, -8);
      ctx.lineTo(-19, -12);
      ctx.lineTo(-22, -4);
      ctx.lineTo(-7, 8);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#92a8c2';
      ctx.lineWidth = 1.1;
      ctx.stroke();

      ctx.fillStyle = '#ff4733';
      ctx.beginPath();
      ctx.arc(0, 6, 3.2, 0, Math.PI * 2);
      ctx.fill();

    } else if (e.type === 'gunship') {
      ctx.fillStyle = hitWhite ? '#ffffff' : '#2a3442';
      ctx.beginPath();
      ctx.moveTo(0, 28);
      ctx.lineTo(12, 16);
      ctx.lineTo(32, 6);
      ctx.lineTo(30, -8);
      ctx.lineTo(13, -14);
      ctx.lineTo(8, -24);
      ctx.lineTo(-8, -24);
      ctx.lineTo(-13, -14);
      ctx.lineTo(-30, -8);
      ctx.lineTo(-32, 6);
      ctx.lineTo(-12, 16);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#8fa6bf';
      ctx.lineWidth = 1.4;
      ctx.stroke();

      const pods = new Array(-22, 22);
      for (const sx of pods) {
        ctx.fillStyle = '#192029';
        ctx.fillRect(sx - 5, -8, 10, 14);
        ctx.strokeStyle = '#ff7b29';
        ctx.lineWidth = 1;
        ctx.strokeRect(sx - 5, -8, 10, 14);
      }

      ctx.save();
      ctx.rotate(e.turretAngle - Math.PI / 2);
      ctx.fillStyle = '#55677d';
      ctx.fillRect(-4, -4, 8, 14);
      ctx.fillStyle = '#ff8c38';
      ctx.beginPath();
      ctx.arc(0, 0, 4.5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

    } else if (e.type === 'cruiser') {
      const cGrad = ctx.createLinearGradient(-48, -36, 48, 44);
      cGrad.addColorStop(0, hitWhite ? '#fff' : '#212a36');
      cGrad.addColorStop(0.5, hitWhite ? '#fff' : '#435366');
      cGrad.addColorStop(1, hitWhite ? '#fff' : '#212a36');
      ctx.fillStyle = cGrad;

      ctx.beginPath();
      ctx.moveTo(0, 46);
      ctx.lineTo(24, 34);
      ctx.lineTo(48, 10);
      ctx.lineTo(42, -32);
      ctx.lineTo(18, -40);
      ctx.lineTo(-18, -40);
      ctx.lineTo(-42, -32);
      ctx.lineTo(-48, 10);
      ctx.lineTo(-24, 34);
      ctx.closePath();
      ctx.fill();
      ctx.strokeStyle = '#849db8';
      ctx.lineWidth = 1.8;
      ctx.stroke();

      ctx.strokeStyle = 'rgba(12, 18, 26, 0.7)';
      ctx.lineWidth = 1.2;
      ctx.strokeRect(-26, -24, 52, 42);

      const turrets = new Array(-22, 22);
      for (const tx of turrets) {
        ctx.save();
        ctx.translate(tx, 10);
        ctx.rotate(e.turretAngle - Math.PI / 2);
        ctx.fillStyle = '#1b222c';
        ctx.beginPath();
        ctx.arc(0, 0, 7, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#b4c9e0';
        ctx.fillRect(-3.5, 0, 2, 13);
        ctx.fillRect(1.5, 0, 2, 13);
        ctx.restore();
      }

    } else if (e.type === 'boss') {
      drawRealisticBoss(e, hitWhite);
    }

    if (e.telegraph > 0) {
      ctx.fillStyle = 'rgba(255, 220, 120, 0.75)';
      ctx.beginPath();
      ctx.arc(0, e.r * 0.45, 14, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }
}

function drawRealisticBoss(e, hitWhite) {
  const stg = STAGES.at(Math.min(STAGES.length - 1, e.stageNum - 1));
  ctx.scale(stg.bossScale, stg.bossScale);

  const palettes = new Array(
    new Array('#1e2733', '#495b70', '#89a7c7'),
    new Array('#162a33', '#355c6e', '#6cd4c2'),
    new Array('#2e1b14', '#633827', '#ff8c42'),
    new Array('#232c3d', '#54688a', '#99c7ff'),
    new Array('#221a36', '#4c3b75', '#c58aff'),
    new Array('#2b1218', '#692332', '#ff4769')
  );
  const pal = palettes.at(stg.num - 1);
  const darkC = pal.at(0);
  const midC = pal.at(1);
  const rimC = pal.at(2);

  const hullGrad = ctx.createLinearGradient(-115, -60, 115, 70);
  hullGrad.addColorStop(0, hitWhite ? '#ffffff' : darkC);
  hullGrad.addColorStop(0.5, hitWhite ? '#ffffff' : midC);
  hullGrad.addColorStop(1, hitWhite ? '#ffffff' : darkC);

  ctx.fillStyle = hullGrad;
  ctx.beginPath();
  ctx.moveTo(0, 76);
  ctx.lineTo(28, 62);
  ctx.lineTo(44, 72);
  ctx.lineTo(62, 46);
  ctx.lineTo(116, 18);
  ctx.lineTo(122, -16);
  ctx.lineTo(94, -54);
  ctx.lineTo(42, -68);
  ctx.lineTo(22, -58);
  ctx.lineTo(-22, -58);
  ctx.lineTo(-42, -68);
  ctx.lineTo(-94, -54);
  ctx.lineTo(-122, -16);
  ctx.lineTo(-116, 18);
  ctx.lineTo(-62, 46);
  ctx.lineTo(-44, 72);
  ctx.lineTo(-28, 62);
  ctx.closePath();
  ctx.fill();

  ctx.strokeStyle = rimC;
  ctx.lineWidth = 2.2;
  ctx.stroke();

  ctx.fillStyle = hitWhite ? '#ffffff' : darkC;
  ctx.beginPath();
  ctx.moveTo(0, 52);
  ctx.lineTo(54, 24);
  ctx.lineTo(48, -38);
  ctx.lineTo(-48, -38);
  ctx.lineTo(-54, 24);
  ctx.closePath();
  ctx.fill();
  ctx.strokeStyle = 'rgba(220, 240, 255, 0.35)';
  ctx.lineWidth = 1.2;
  ctx.stroke();

  const sides = new Array(-1, 1);
  for (const side of sides) {
    ctx.fillStyle = '#0d1218';
    ctx.fillRect(side * 58 - 12, -26, 24, 30);
    ctx.fillStyle = stg.accent;
    for (let v = 0; v < 4; v++) {
      ctx.fillRect(side * 58 - 9, -22 + v * 7, 18, 2.5);
    }

    ctx.fillStyle = '#e69d19';
    ctx.fillRect(side * 34 - 5, 44, 10, 4);
    ctx.fillStyle = '#14181f';
    ctx.fillRect(side * 34 - 2, 44, 4, 4);
  }

  const turretCoords = new Array(
    { x: -46, y: 26 },
    { x: 46, y: 26 },
    { x: -82, y: -4 },
    { x: 82, y: -4 }
  );
  for (const tc of turretCoords) {
    ctx.save();
    ctx.translate(tc.x, tc.y);
    ctx.rotate(e.turretAngle - Math.PI / 2);

    ctx.fillStyle = '#18202b';
    ctx.beginPath();
    ctx.arc(0, 0, 10, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = rimC;
    ctx.lineWidth = 1.3;
    ctx.stroke();

    ctx.fillStyle = '#cbd9e8';
    ctx.fillRect(-5, 0, 3, 18);
    ctx.fillRect(2, 0, 3, 18);
    ctx.restore();
  }

  const corePulse = 24 + Math.sin(state.time * 12) * 3;
  ctx.fillStyle = stg.accent;
  ctx.beginPath();
  ctx.arc(0, 8, corePulse * 0.75, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffffff';
  ctx.beginPath();
  ctx.arc(0, 8, corePulse * 0.35, 0, Math.PI * 2);
  ctx.fill();

  ctx.save();
  ctx.translate(0, 8);
  ctx.rotate(state.time * 1.4);
  ctx.strokeStyle = 'rgba(255, 255, 255, 0.55)';
  ctx.lineWidth = 2.5;
  ctx.setLineDash(new Array(12, 8));
  ctx.beginPath();
  ctx.arc(0, 0, 22, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();
}

function updateProjectiles(dt) {
  for (let i = playerBullets.length - 1; i >= 0; i--) {
    const b = playerBullets.at(i);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y < -40) {
      playerBullets.splice(i, 1);
      continue;
    }

    for (let j = enemies.length - 1; j >= 0; j--) {
      const e = enemies.at(j);
      const dx = b.x - e.x;
      const dy = b.y - e.y;
      if (dx * dx + dy * dy <= (e.r + 6) * (e.r + 6)) {
        damageEnemy(e, b.dmg, b.x, b.y, true);
        playerBullets.splice(i, 1);
        break;
      }
    }
  }

  for (let i = enemyBullets.length - 1; i >= 0; i--) {
    const b = enemyBullets.at(i);
    b.x += b.vx * dt;
    b.y += b.vy * dt;
    if (b.y > H + 30 || b.y < -30 || b.x < -30 || b.x > W + 30) {
      enemyBullets.splice(i, 1);
      continue;
    }

    const dx = b.x - player.x;
    const dy = b.y - player.y;
    const distSq = dx * dx + dy * dy;

    if (!b.grazed && distSq < player.grazeRadius * player.grazeRadius && distSq > (player.radius + b.r) * (player.radius + b.r)) {
      b.grazed = true;
      state.score += 180;
      spawnHitSparks(player.x + dx * 0.5, player.y + dy * 0.5, Math.atan2(dy, dx), '#8ce8ff');
    }

    if (player.invuln <= 0 && distSq <= (player.radius + b.r - 1) * (player.radius + b.r - 1)) {
      enemyBullets.splice(i, 1);
      handlePlayerHit();
    }
  }

  for (let i = items.length - 1; i >= 0; i--) {
    const it = items.at(i);
    it.y += it.vy * dt;
    const dx = it.x - player.x;
    const dy = it.y - player.y;
    if (dx * dx + dy * dy < 44 * 44) {
      if (it.type === 'power') {
        player.power = Math.min(2, player.power + 1);
        state.score += 1500;
      } else if (it.type === 'bomb') {
        player.bombs = Math.min(5, player.bombs + 1);
        state.score += 3000;
      }
      addLight(player.x, player.y, 75, 'rgba(100, 255, 180, 0.85)', 0.18);
      items.splice(i, 1);
      continue;
    }
    if (it.y > H + 30) items.splice(i, 1);
  }
}

function handlePlayerHit() {
  player.hp--;
  player.invuln = 2.5;
  state.combo = 0;
  state.hitstop = 0.08;
  spawnExplosion(player.x, player.y, 1.45, true);

  if (player.hp <= 0) {
    state.mode = 'GAMEOVER';
    sfx.setLaserBeam(false);
  } else {
    for (let i = enemyBullets.length - 1; i >= 0; i--) {
      const b = enemyBullets.at(i);
      const dx = b.x - player.x;
      const dy = b.y - player.y;
      if (dx * dx + dy * dy < 220 * 220) enemyBullets.splice(i, 1);
    }
  }
}

function drawProjectiles() {
  ctx.save();
  ctx.globalCompositeOperation = 'lighter';

  for (const b of playerBullets) {
    if (b.type === 'plasma') {
      ctx.fillStyle = '#66d9ff';
      ctx.fillRect(b.x - 2, b.y - 10, 4, 20);
    } else {
      ctx.strokeStyle = '#ffcf5c';
      ctx.lineWidth = 2.6;
      ctx.beginPath();
      ctx.moveTo(b.x, b.y);
      ctx.lineTo(b.x - b.vx * 0.025, b.y + 34);
      ctx.stroke();
    }
  }

  for (const b of enemyBullets) {
    ctx.fillStyle = b.color;
    ctx.beginPath();
    ctx.arc(b.x, b.y, b.r * 1.45, 0, Math.PI * 2);
    ctx.fill();

