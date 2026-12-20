// ==========================================
// 7. CONTROLS, HUD & 165Hz MAIN LOOP
// ==========================================
const touchState = {
  moveTouchId: null,
  lastX: 0,
  lastY: 0,
  laserHeld: false
};

function screenToCanvas(clientX, clientY) {
  const rect = canvas.getBoundingClientRect();
  return {
    x: (clientX - rect.left) * (W / rect.width),
    y: (clientY - rect.top) * (H / rect.height)
  };
}

canvas.addEventListener('touchstart', e => {
  e.preventDefault();
  sfx.unlock();

  if (state.mode === 'TITLE' || state.mode === 'GAMEOVER' || state.mode === 'ALLCLEAR') {
    startGame();
    return;
  }

  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (touchState.moveTouchId === null) {
      touchState.moveTouchId = t.identifier;
      const pos = screenToCanvas(t.clientX, t.clientY);
      touchState.lastX = pos.x;
      touchState.lastY = pos.y;
    }
  }
}, { passive: false });

canvas.addEventListener('touchmove', e => {
  e.preventDefault();
  if (state.mode !== 'PLAYING' && state.mode !== 'STAGE_CLEAR') return;

  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === touchState.moveTouchId) {
      const pos = screenToCanvas(t.clientX, t.clientY);
      const sensitivity = touchState.laserHeld ? 0.92 : 1.22;
      const dx = (pos.x - touchState.lastX) * sensitivity;
      const dy = (pos.y - touchState.lastY) * sensitivity;

      player.x = Math.max(28, Math.min(W - 28, player.x + dx));
      player.y = Math.max(100, Math.min(H - 125, player.y + dy));
      player.vx = dx * 28;
      player.vy = dy * 28;

      touchState.lastX = pos.x;
      touchState.lastY = pos.y;
    }
  }
}, { passive: false });

function handleTouchEnd(e) {
  for (let i = 0; i < e.changedTouches.length; i++) {
    const t = e.changedTouches[i];
    if (t.identifier === touchState.moveTouchId) {
      touchState.moveTouchId = null;
    }
  }
}
canvas.addEventListener('touchend', handleTouchEnd, { passive: false });
canvas.addEventListener('touchcancel', handleTouchEnd, { passive: false });

let mouseDown = false;
canvas.addEventListener('mousedown', e => {
  sfx.unlock();
  if (state.mode === 'TITLE' || state.mode === 'GAMEOVER' || state.mode === 'ALLCLEAR') {
    startGame();
    return;
  }
  mouseDown = true;
  const pos = screenToCanvas(e.clientX, e.clientY);
  touchState.lastX = pos.x;
  touchState.lastY = pos.y;
});
window.addEventListener('mousemove', e => {
  if (!mouseDown || (state.mode !== 'PLAYING' && state.mode !== 'STAGE_CLEAR')) return;
  const pos = screenToCanvas(e.clientX, e.clientY);
  const sens = touchState.laserHeld ? 0.85 : 1.0;
  const dx = (pos.x - touchState.lastX) * sens;
  const dy = (pos.y - touchState.lastY) * sens;
  player.x = Math.max(28, Math.min(W - 28, player.x + dx));
  player.y = Math.max(100, Math.min(H - 125, player.y + dy));
  player.vx = dx * 28;
  touchState.lastX = pos.x;
  touchState.lastY = pos.y;
});
window.addEventListener('mouseup', () => { mouseDown = false; });

const btnLaser = document.getElementById('btn-laser');
const btnBomb = document.getElementById('btn-bomb');

window.addEventListener('keydown', e => {
  if (e.code === 'ShiftLeft' || e.code === 'KeyZ') {
    touchState.laserHeld = true;
    btnLaser.classList.add('active');
  } else if (e.code === 'KeyX' || e.code === 'Space') {
    triggerBomb();
  }
});
window.addEventListener('keyup', e => {
  if (e.code === 'ShiftLeft' || e.code === 'KeyZ') {
    touchState.laserHeld = false;
    btnLaser.classList.remove('active');
  }
});

btnLaser.addEventListener('touchstart', e => {
  e.preventDefault();
  e.stopPropagation();
  sfx.unlock();
  touchState.laserHeld = true;
  btnLaser.classList.add('active');
}, { passive: false });
btnLaser.addEventListener('touchend', e => {
  e.preventDefault();
  e.stopPropagation();
  touchState.laserHeld = false;
  btnLaser.classList.remove('active');
}, { passive: false });
btnLaser.addEventListener('touchcancel', () => {
  touchState.laserHeld = false;
  btnLaser.classList.remove('active');
});
btnLaser.addEventListener('mousedown', e => {
  e.stopPropagation();
  sfx.unlock();
  touchState.laserHeld = true;
  btnLaser.classList.add('active');
});
btnLaser.addEventListener('mouseup', e => {
  e.stopPropagation();
  touchState.laserHeld = false;
  btnLaser.classList.remove('active');
});

btnBomb.addEventListener('touchstart', e => {
  e.preventDefault();
  e.stopPropagation();
  sfx.unlock();
  triggerBomb();
}, { passive: false });
btnBomb.addEventListener('mousedown', e => {
  e.stopPropagation();
  triggerBomb();
});

document.getElementById('btn-sound').addEventListener('click', e => {
  const on = sfx.toggle();
  e.target.textContent = on ? 'SOUND: ON' : 'SOUND: OFF';
});
document.getElementById('btn-pause').addEventListener('click', () => togglePause());

function startStage(idx) {
  state.stageIndex = idx;
  state.stageTime = 0;
  state.waveIndex = 0;
  state.bossActive = false;
  state.warningTimer = 0;
  state.stageBannerTimer = 3.2;
  enemyBullets.length = 0;
  enemies.length = 0;
}

function startGame() {
  state.mode = 'PLAYING';
  state.score = 0;
  state.combo = 0;
  state.comboTimer = 0;
  state.shake = 0;
  state.hitstop = 0;
  state.bombFlash = 0;

  playerBullets.length = 0;
  enemyBullets.length = 0;
  enemies.length = 0;
  items.length = 0;
  particles.length = 0;
  casings.length = 0;
  shockwaves.length = 0;
  contrails.length = 0;

  resetPlayer();
  startStage(0);
}

function togglePause() {
  if (state.mode === 'PLAYING') {
    state.mode = 'PAUSED';
    sfx.setLaserBeam(false);
    document.getElementById('btn-pause').textContent = 'RESUME';
  } else if (state.mode === 'PAUSED') {
    state.mode = 'PLAYING';
    document.getElementById('btn-pause').textContent = 'PAUSE';
  }
}

function drawHUD() {
  const stg = STAGES[Math.min(STAGES.length - 1, state.stageIndex)];

  ctx.fillStyle = 'rgba(5, 11, 20, 0.76)';
  ctx.fillRect(0, 0, W, 78);
  ctx.strokeStyle = 'rgba(95, 185, 255, 0.28)';
  ctx.lineWidth = 1;
  ctx.beginPath();
  ctx.moveTo(0, 78);
  ctx.lineTo(W, 78);
  ctx.stroke();

  ctx.textAlign = 'left';
  ctx.fillStyle = '#7bb4e8';
  ctx.font = '12px monospace';
  ctx.fillText('SCORE', 18, 26);
  ctx.fillStyle = '#ffffff';
  ctx.font = 'bold 25px monospace';
  ctx.fillText(String(state.score).padStart(8, '0'), 18, 56);

  ctx.fillStyle = '#7bb4e8';
  ctx.font = '12px monospace';
  ctx.fillText('HI-SCORE', 195, 26);
  ctx.fillStyle = '#9ed4ff';
  ctx.font = 'bold 21px monospace';
  ctx.fillText(String(state.hiScore).padStart(8, '0'), 195, 55);

  ctx.fillStyle = stg.accent;
  ctx.font = 'bold 13px monospace';
  ctx.fillText(`STAGE ${stg.num} / 6`, 18, 100);

  if (state.combo > 1 && state.comboTimer > 0) {
    ctx.fillStyle = '#ffbe44';
    ctx.font = 'bold 20px monospace';
    ctx.fillText(`${state.combo} HIT CHAIN`, 18, 128);
  }

  ctx.textAlign = 'center';
  ctx.fillStyle = '#7bb4e8';
  ctx.font = '12px monospace';
  ctx.fillText('ARMOR', W / 2 - 76, H - 56);
  for (let i = 0; i < 3; i++) {
    ctx.fillStyle = i < player.hp ? '#4de2ff' : 'rgba(77, 226, 255, 0.16)';
    ctx.fillRect(W / 2 - 128 + i * 36, H - 44, 28, 10);
  }

  ctx.fillStyle = '#7bb4e8';
  ctx.fillText('BOMB', W / 2 + 76, H - 56);
  for (let i = 0; i < 5; i++) {
    ctx.fillStyle = i < player.bombs ? '#ff9f43' : 'rgba(255, 159, 67, 0.16)';
    ctx.fillRect(W / 2 + 18 + i * 24, H - 44, 18, 10);
  }

  const boss = enemies.find(e => e.type === 'boss');
  if (boss) {
    const ratio = Math.max(0, boss.hp / boss.maxHp);
    ctx.textAlign = 'left';
    ctx.fillStyle = stg.accent;
    ctx.font = 'bold 12px monospace';
    ctx.fillText(`${stg.bossName}  —  ${stg.bossSub}`, 48, 106);

    ctx.fillStyle = 'rgba(0, 0, 0, 0.72)';
    ctx.fillRect(48, 114, W - 96, 13);
    ctx.fillStyle = ratio > 0.35 ? '#ff4757' : '#ffa502';
    ctx.fillRect(48, 114, (W - 96) * ratio, 13);
    ctx.strokeStyle = 'rgba(255, 255, 255, 0.5)';
    ctx.strokeRect(48, 114, W - 96, 13);
  }

  if (state.stageBannerTimer > 0 && state.mode === 'PLAYING') {
    const alpha = Math.min(1, state.stageBannerTimer);
    ctx.save();
    ctx.fillStyle = `rgba(6, 14, 26, ${0.72 * alpha})`;
    ctx.fillRect(0, H * 0.28, W, 110);
    ctx.strokeStyle = stg.accent;
    ctx.globalAlpha = alpha;
    ctx.beginPath();
    ctx.moveTo(0, H * 0.28);
    ctx.lineTo(W, H * 0.28);
    ctx.moveTo(0, H * 0.28 + 110);
    ctx.lineTo(W, H * 0.28 + 110);
    ctx.stroke();

    ctx.textAlign = 'center';
    ctx.fillStyle = stg.accent;
    ctx.font = 'bold 30px monospace';
    ctx.fillText(stg.code, W / 2, H * 0.28 + 48);
    ctx.fillStyle = '#e6f2ff';
    ctx.font = '18px sans-serif';
    ctx.fillText(stg.sub, W / 2, H * 0.28 + 82);
    ctx.restore();
  }

  if (state.warningTimer > 0) {
    const pulse = Math.abs(Math.sin(state.warningTimer * 8));
    ctx.fillStyle = `rgba(220, 25, 45, ${0.26 * pulse})`;
    ctx.fillRect(0, H * 0.38, W, 120);
    ctx.fillStyle = `rgba(255, 230, 230, ${0.5 + 0.5 * pulse})`;
    ctx.font = 'bold 34px monospace';
    ctx.textAlign = 'center';
    ctx.fillText('WARNING // TARGET APPROACHING', W / 2, H * 0.38 + 52);
    ctx.font = '17px monospace';
    ctx.fillText(stg.bossName, W / 2, H * 0.38 + 86);
  }

  if (state.bombFlash > 0) {
    ctx.fillStyle = `rgba(215, 248, 255, ${state.bombFlash * 0.68})`;
    ctx.fillRect(0, 0, W, H);
  }

  const vig = ctx.createRadialGradient(W / 2, H / 2, H * 0.38, W / 2, H / 2, H * 0.72);
  vig.addColorStop(0, 'rgba(0,0,0,0)');
  vig.addColorStop(1, 'rgba(0,4,10,0.48)');
  ctx.fillStyle = vig;
  ctx.fillRect(0, 0, W, H);
}

function drawOverlayScreen() {
  if (state.mode === 'TITLE') {
    ctx.fillStyle = 'rgba(4, 9, 18, 0.72)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#6ec6ff';
    ctx.font = '16px monospace';
    ctx.fillText('6-STAGE HEAVY BULLET-HELL EDITION', W / 2, H * 0.33);

    ctx.fillText('6-STAGE HEAVY BULLET-HELL EDITION', W / 2, H * 0.33);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 48px monospace';
    ctx.fillText('DODON NEO CYBER', W / 2, H * 0.385);

    ctx.fillStyle = '#ff6b4a';
    ctx.font = 'bold 16px monospace';
    ctx.fillText('TYPE-A "CRIMSON HORNET" READY', W / 2, H * 0.43);

    ctx.fillStyle = '#9ed4ff';
    ctx.font = 'bold 21px sans-serif';
    ctx.fillText('画面をタップして出撃（全6ステージ）', W / 2, H * 0.52);

    ctx.fillStyle = 'rgba(195, 225, 248, 0.88)';
    ctx.font = '15px sans-serif';
    ctx.fillText('画面スライドで機体操作（オートショット）', W / 2, H * 0.60);
    ctx.fillText('左下 [LASER] 長押しで極太メガビーム照射', W / 2, H * 0.635);
    ctx.fillText('右下 [BOMB] で緊急ハイパーボム', W / 2, H * 0.67);

  } else if (state.mode === 'STAGE_CLEAR') {
    const stg = STAGES[state.stageIndex];
    ctx.fillStyle = 'rgba(4, 10, 20, 0.65)';
    ctx.fillRect(0, H * 0.36, W, 175);

    ctx.textAlign = 'center';
    ctx.fillStyle = stg.accent;
    ctx.font = 'bold 36px monospace';
    ctx.fillText(`STAGE 0${stg.num} CLEAR!`, W / 2, H * 0.36 + 58);

    ctx.fillStyle = '#ffffff';
    ctx.font = '20px monospace';
    ctx.fillText(`STAGE BONUS: +${(stg.num * 25000).toLocaleString()} PTS`, W / 2, H * 0.36 + 102);

    ctx.fillStyle = '#9ed4ff';
    ctx.font = '16px sans-serif';
    ctx.fillText(`次期作戦空域 STAGE 0${stg.num + 1} へ突入...`, W / 2, H * 0.36 + 142);

  } else if (state.mode === 'ALLCLEAR') {
    ctx.fillStyle = 'rgba(4, 10, 22, 0.82)';
    ctx.fillRect(0, 0, W, H);

    ctx.textAlign = 'center';
    ctx.fillStyle = '#4de2ff';
    ctx.font = 'bold 20px monospace';
    ctx.fillText('ALL 6 STAGES COMPLETED', W / 2, H * 0.34);

    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 46px monospace';
    ctx.fillText('MISSION ACCOMPLISHED', W / 2, H * 0.40);

    ctx.fillStyle = '#ffbe44';
    ctx.font = 'bold 28px monospace';
    ctx.fillText(`FINAL SCORE: ${state.score.toLocaleString()}`, W / 2, H * 0.48);

    ctx.fillStyle = '#9ed4ff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('画面をタップして再出撃', W / 2, H * 0.58);

  } else if (state.mode === 'PAUSED') {
    ctx.fillStyle = 'rgba(4, 9, 18, 0.68)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ffffff';
    ctx.font = 'bold 40px monospace';
    ctx.fillText('SYSTEM PAUSED', W / 2, H * 0.48);

  } else if (state.mode === 'GAMEOVER') {
    ctx.fillStyle = 'rgba(10, 4, 8, 0.80)';
    ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center';
    ctx.fillStyle = '#ff5e6c';
    ctx.font = 'bold 44px monospace';
    ctx.fillText('AIRCRAFT LOST', W / 2, H * 0.39);

    ctx.fillStyle = '#9ed4ff';
    ctx.font = '18px monospace';
    ctx.fillText(`REACHED STAGE 0${state.stageIndex + 1} / 6`, W / 2, H * 0.44);

    ctx.fillStyle = '#ffffff';
    ctx.font = '24px monospace';
    ctx.fillText(`FINAL SCORE: ${state.score.toLocaleString()}`, W / 2, H * 0.495);

    ctx.fillStyle = '#9ed4ff';
    ctx.font = 'bold 20px sans-serif';
    ctx.fillText('画面をタップして再出撃', W / 2, H * 0.58);
  }
}

initEnvironment();
let lastTime = performance.now();

function loop(now) {
  requestAnimationFrame(loop);
  const rawDt = Math.min(0.05, (now - lastTime) / 1000);
  lastTime = now;

  if (state.mode === 'PAUSED') {
    drawOverlayScreen();
    return;
  }

  if (state.hitstop > 0) {
    state.hitstop -= rawDt;
    return;
  }

  const dt = rawDt;
  state.time += dt;
  if (state.shake > 0) state.shake = Math.max(0, state.shake - 46 * dt);
  if (state.bombFlash > 0) state.bombFlash = Math.max(0, state.bombFlash - 1.8 * dt);
  if (state.warningTimer > 0) state.warningTimer = Math.max(0, state.warningTimer - dt);
  if (state.stageBannerTimer > 0) state.stageBannerTimer = Math.max(0, state.stageBannerTimer - dt);
  if (state.comboTimer > 0) {
    state.comboTimer -= dt;
    if (state.comboTimer <= 0) state.combo = 0;
  }

  if (state.mode === 'STAGE_CLEAR') {
    state.stageClearTimer -= dt;
    if (state.stageClearTimer <= 0) {
      state.score += (state.stageIndex + 1) * 25000;
      state.mode = 'PLAYING';
      startStage(state.stageIndex + 1);
    }
  }

  const activePlay = state.mode === 'PLAYING' || state.mode === 'STAGE_CLEAR';
  updateEnvironment(dt, activePlay ? 1.15 : 0.45);

  if (activePlay) {
    updatePlayer(dt);
    updateWaveDirector(dt);
    updateEnemies(dt);
    updateProjectiles(dt);
  }
  updateParticles(dt);

  ctx.save();
  if (state.shake > 0) {
    const sx = (Math.random() - 0.5) * state.shake;
    const sy = (Math.random() - 0.5) * state.shake;
    ctx.translate(sx, sy);
  }

  drawEnvironment();
  drawProjectiles();
  drawEnemies();
  if (activePlay) {
    drawMegaLaser();
    drawPlayer();
  }
  drawParticles();
  ctx.restore();

  drawHUD();
  drawOverlayScreen();
}

requestAnimationFrame(loop);
