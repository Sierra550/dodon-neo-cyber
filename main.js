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

