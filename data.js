// ==========================================
// 2. CANVAS SETUP, 6-STAGE DATA & GAME STATE
// ==========================================
const canvas = document.getElementById('gameCanvas');
const ctx = canvas.getContext('2d');

const W = 720;
const H = 1440;
canvas.width = W;
canvas.height = H;

const STAGES = [
  {
    num: 1,
    code: 'STAGE 01 // METROPOLIS NIGHT',
    sub: '沿岸工業都市・夜間強襲作戦',
    bossName: 'TYPE-01 // GOLIATH MK-I',
    bossSub: '重装甲対空制圧機動要塞',
    skyTop: '#030812', skyBot: '#091628',
    theme: 'city',
    duration: 28,
    bossHp: 4200,
    bossScale: 1.0,
    accent: '#4de2ff'
  },
  {
    num: 2,
    code: 'STAGE 02 // NAVAL DOCKYARD',
    sub: '第7軍港・大型艦隊泊地突破',
    bossName: 'TYPE-02 // LEVIATHAN-B',
    bossSub: '超弩級双胴強襲揚陸艦',
    skyTop: '#020c14', skyBot: '#072236',
    theme: 'ocean',
    duration: 30,
    bossHp: 5600,
    bossScale: 1.06,
    accent: '#38f2b2'
  },
  {
    num: 3,
    code: 'STAGE 03 // SMELTING FOUNDRY',
    sub: '地下溶鉱炉・重工業プラント地帯',
    bossName: 'TYPE-03 // VULCAN CORE',
    bossSub: '熱核炉心防衛重機動兵器',
    skyTop: '#120503', skyBot: '#290c06',
    theme: 'foundry',
    duration: 32,
    bossHp: 7200,
    bossScale: 1.12,
    accent: '#ff7b38'
  },
  {
    num: 4,
    code: 'STAGE 04 // STRATOSPHERE CLOUD',
    sub: '成層圏雲海・高高度迎撃空域',
    bossName: 'TYPE-04 // VALKYRIE-X',
    bossSub: '試作型高機動戦略爆撃機',
    skyTop: '#081326', skyBot: '#1b355c',
    theme: 'clouds',
    duration: 34,
    bossHp: 8800,
    bossScale: 1.15,
    accent: '#82c8ff'
  },
  {
    num: 5,
    code: 'STAGE 05 // ORBITAL ELEVATOR',
    sub: '軌道エレベーター・中央防衛中枢',
    bossName: 'TYPE-05 // AEGIS COMMAND',
    bossSub: '統合防空システム中枢ユニット',
    skyTop: '#090617', skyBot: '#191038',
    theme: 'fortress',
    duration: 36,
    bossHp: 10800,
    bossScale: 1.22,
    accent: '#c57aff'
  },
  {
    num: 6,
    code: 'FINAL STAGE // HIVE CORE',
    sub: '最終決戦・極限兵器中枢「蜂ノ巣」',
    bossName: 'TRUE CORE // DOOM-BEE',
    bossSub: '最終決戦型無人自律殲滅兵器',
    skyTop: '#140206', skyBot: '#30050e',
    theme: 'core',
    duration: 38,
    bossHp: 14500,
    bossScale: 1.30,
    accent: '#ff385c'
  }
];

const state = {
  mode: 'TITLE',
  score: 0,
  hiScore: Number(localStorage.getItem('dodon_6stg_hi') || 0),
  combo: 0,
  comboTimer: 0,
  stageIndex: 0,
  stageTime: 0,
  stageBannerTimer: 0,
  stageClearTimer: 0,
  waveIndex: 0,
  bossActive: false,
  warningTimer: 0,
  shake: 0,
  hitstop: 0,
  bombFlash: 0,
  time: 0
};

function addScreenShake(amount) {
  state.shake = Math.min(28, state.shake + amount);
}

const player = {
  x: W / 2,
  y: H * 0.80,
  vx: 0,
  vy: 0,
  bank: 0,
  radius: 4.0,
  grazeRadius: 28,
  hp: 3,
  bombs: 3,
  invuln: 0,
  fireTimer: 0,
  laserMode: false,
  laserRamp: 0,
  laserEndY: 0,
  laserHitEnemy: null,
  power: 1,
  wingmen: []
};

const playerBullets = [];
const enemyBullets = [];
const enemies = [];
const items = [];
