"use client";

import { useEffect, useRef, useState, useCallback } from "react";

const W = 400;
const H = 600;

function rnd(a: number, b: number) {
  return Math.random() * (b - a) + a;
}
function rndInt(a: number, b: number) {
  return Math.floor(rnd(a, b + 1));
}

// Parallax layer interface
interface ParallaxLayer {
  stars: { x: number; y: number; size: number; brightness: number }[];
  speed: number;
}

interface Star {
  x: number;
  y: number;
  speed: number;
  size: number;
}

interface Bullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  type: "normal" | "laser" | "spread" | "missile";
  target?: Enemy | null;
}

interface Enemy {
  x: number;
  y: number;
  w: number;
  h: number;
  hp: number;
  maxHp: number;
  type: "basic" | "fast" | "tank" | "boss";
  speed: number;
  points: number;
  angle?: number;
  phase?: number;
  attackTimer?: number;
  pattern?: number;
}

interface EnemyBullet {
  x: number;
  y: number;
  vx: number;
  vy: number;
}

interface PowerUp {
  x: number;
  y: number;
  type: "health" | "rapid" | "spread" | "shield" | "bomb" | "missile";
  speed: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}

// Ship types with skins
interface ShipSkin {
  id: string;
  name: string;
  primaryColor: string;
  secondaryColor: string;
  unlockScore: number;
}

interface ShipType {
  id: "fighter" | "tank" | "speeder";
  name: string;
  description: string;
  color: string;
  hp: number;
  speed: number;
  fireRate: number;
  missiles: number;
  unlockScore: number;
  skins: ShipSkin[];
}

const SHIP_TYPES: ShipType[] = [
  {
    id: "fighter",
    name: "CAZA",
    description: "Equilibrado en todo",
    color: "#00fff2",
    hp: 3,
    speed: 6,
    fireRate: 12,
    missiles: 3,
    unlockScore: 0,
    skins: [
      { id: "default", name: "Clasico", primaryColor: "#00fff2", secondaryColor: "#1a1a2e", unlockScore: 0 },
      { id: "gold", name: "Dorado", primaryColor: "#ffd700", secondaryColor: "#3d2800", unlockScore: 5000 },
      { id: "neon", name: "Neon", primaryColor: "#00ff00", secondaryColor: "#002200", unlockScore: 15000 },
    ],
  },
  {
    id: "tank",
    name: "TANQUE",
    description: "Mas vida, mas lento",
    color: "#ff3366",
    hp: 5,
    speed: 4,
    fireRate: 15,
    missiles: 5,
    unlockScore: 3000,
    skins: [
      { id: "default", name: "Clasico", primaryColor: "#ff3366", secondaryColor: "#1a1a2e", unlockScore: 0 },
      { id: "crimson", name: "Carmesi", primaryColor: "#dc143c", secondaryColor: "#2d0a0a", unlockScore: 8000 },
      { id: "purple", name: "Purpura", primaryColor: "#9400d3", secondaryColor: "#1a002e", unlockScore: 20000 },
    ],
  },
  {
    id: "speeder",
    name: "VELOZ",
    description: "Rapido, menos vida",
    color: "#ffff00",
    hp: 2,
    speed: 9,
    fireRate: 8,
    missiles: 2,
    unlockScore: 5000,
    skins: [
      { id: "default", name: "Clasico", primaryColor: "#ffff00", secondaryColor: "#1a1a2e", unlockScore: 0 },
      { id: "orange", name: "Naranja", primaryColor: "#ff8800", secondaryColor: "#2e1a00", unlockScore: 10000 },
      { id: "white", name: "Fantasma", primaryColor: "#ffffff", secondaryColor: "#333333", unlockScore: 25000 },
    ],
  },
];

// Ranks system
interface Rank {
  name: string;
  minXP: number;
  color: string;
}

const RANKS: Rank[] = [
  { name: "Novato", minXP: 0, color: "#888888" },
  { name: "Cadete", minXP: 1000, color: "#00ff88" },
  { name: "Piloto", minXP: 5000, color: "#00fff2" },
  { name: "Capitan", minXP: 15000, color: "#ffff00" },
  { name: "Comandante", minXP: 35000, color: "#ff8800" },
  { name: "Leyenda", minXP: 75000, color: "#ff00ff" },
];

// Achievements
interface Achievement {
  id: string;
  name: string;
  description: string;
  icon: string;
  condition: (stats: PlayerStats) => boolean;
}

interface PlayerStats {
  totalKills: number;
  totalScore: number;
  bossesDefeated: number;
  gamesPlayed: number;
  maxCombo: number;
  perfectLevels: number;
  missileKills: number;
  dashesUsed: number;
}

const ACHIEVEMENTS: Achievement[] = [
  { id: "first_blood", name: "Primera Sangre", description: "Elimina tu primer enemigo", icon: "X", condition: (s) => s.totalKills >= 1 },
  { id: "hunter", name: "Cazador", description: "Elimina 100 enemigos", icon: "C", condition: (s) => s.totalKills >= 100 },
  { id: "destroyer", name: "Destructor", description: "Elimina 500 enemigos", icon: "D", condition: (s) => s.totalKills >= 500 },
  { id: "boss_slayer", name: "Mata Jefes", description: "Derrota tu primer jefe", icon: "B", condition: (s) => s.bossesDefeated >= 1 },
  { id: "boss_hunter", name: "Cazador de Jefes", description: "Derrota 5 jefes", icon: "J", condition: (s) => s.bossesDefeated >= 5 },
  { id: "combo_master", name: "Maestro Combo", description: "Alcanza combo x15", icon: "M", condition: (s) => s.maxCombo >= 15 },
  { id: "high_scorer", name: "Alta Puntuacion", description: "Alcanza 10,000 puntos", icon: "H", condition: (s) => s.totalScore >= 10000 },
  { id: "veteran", name: "Veterano", description: "Juega 10 partidas", icon: "V", condition: (s) => s.gamesPlayed >= 10 },
  { id: "missile_expert", name: "Experto Misiles", description: "Elimina 20 enemigos con misiles", icon: "R", condition: (s) => s.missileKills >= 20 },
  { id: "dash_master", name: "Maestro Dash", description: "Usa el dash 50 veces", icon: "E", condition: (s) => s.dashesUsed >= 50 },
];

// Leaderboard entry
interface LeaderboardEntry {
  name: string;
  score: number;
  ship: string;
  level: number;
  date: string;
}

interface GameState {
  player: {
    x: number;
    y: number;
    w: number;
    h: number;
    hp: number;
    maxHp: number;
    shield: boolean;
    shieldTime: number;
    rapidFire: boolean;
    rapidFireTime: number;
    spreadShot: boolean;
    spreadShotTime: number;
    invincible: boolean;
    invincibleTime: number;
    shipType: ShipType;
    skin: ShipSkin;
    speed: number;
    fireRate: number;
    missiles: number;
    maxMissiles: number;
    dashCooldown: number;
    isDashing: boolean;
    dashTime: number;
    dashDirection: { x: number; y: number };
  };
  bullets: Bullet[];
  enemyBullets: EnemyBullet[];
  enemies: Enemy[];
  powerUps: PowerUp[];
  particles: Particle[];
  stars: Star[];
  parallaxLayers: ParallaxLayer[];
  score: number;
  highScore: number;
  level: number;
  wave: number;
  combo: number;
  comboTimer: number;
  maxCombo: number;
  screenShake: number;
  lastShot: number;
  gameTime: number;
  bossActive: boolean;
  kills: number;
  damageTaken: number;
}

type Screen = "menu" | "selectShip" | "selectSkin" | "playing" | "paused" | "gameOver" | "shop" | "leaderboard" | "achievements" | "modeSelect";
type GameMode = "normal" | "infinite" | "timed" | "zen";

const COLORS = {
  cyan: "#00fff2",
  pink: "#ff00ff",
  yellow: "#ffff00",
  red: "#ff3366",
  green: "#00ff88",
  white: "#ffffff",
  orange: "#ff8800",
  purple: "#9400d3",
};

export default function SpaceBlasterGame() {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const gsRef = useRef<GameState | null>(null);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef<{ x: number; y: number; active: boolean }>({
    x: 0,
    y: 0,
    active: false,
  });
  const animationRef = useRef<number>(0);

  const [screen, setScreen] = useState<Screen>("menu");
  const [gameMode, setGameMode] = useState<GameMode>("normal");
  const [displayScore, setDisplayScore] = useState(0);
  const [displayHighScore, setDisplayHighScore] = useState(0);
  const [displayLevel, setDisplayLevel] = useState(1);
  const [isMuted, setIsMuted] = useState(false);
  const [showControls, setShowControls] = useState(false);
  const [username, setUsername] = useState("");
  const [selectedShip, setSelectedShip] = useState<ShipType>(SHIP_TYPES[0]);
  const [selectedSkin, setSelectedSkin] = useState<ShipSkin>(SHIP_TYPES[0].skins[0]);
  const [inputError, setInputError] = useState("");
  const [playerXP, setPlayerXP] = useState(0);
  const [playerStats, setPlayerStats] = useState<PlayerStats>({
    totalKills: 0,
    totalScore: 0,
    bossesDefeated: 0,
    gamesPlayed: 0,
    maxCombo: 0,
    perfectLevels: 0,
    missileKills: 0,
    dashesUsed: 0,
  });
  const [unlockedAchievements, setUnlockedAchievements] = useState<string[]>([]);
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [newAchievement, setNewAchievement] = useState<Achievement | null>(null);
  const [timedModeTime, setTimedModeTime] = useState(120);
  const [shopCoins, setShopCoins] = useState(0);

  const audioContextRef = useRef<AudioContext | null>(null);
  const musicOscillatorRef = useRef<OscillatorNode | null>(null);
  const musicGainRef = useRef<GainNode | null>(null);

  // Get current rank
  const getCurrentRank = useCallback(() => {
    for (let i = RANKS.length - 1; i >= 0; i--) {
      if (playerXP >= RANKS[i].minXP) return RANKS[i];
    }
    return RANKS[0];
  }, [playerXP]);

  // Check if ship is unlocked
  const isShipUnlocked = useCallback((ship: ShipType) => {
    return playerXP >= ship.unlockScore;
  }, [playerXP]);

  // Check if skin is unlocked
  const isSkinUnlocked = useCallback((skin: ShipSkin) => {
    return playerXP >= skin.unlockScore;
  }, [playerXP]);

  // Play synthesized voice
  const playVoice = useCallback((text: string) => {
    if (isMuted || typeof window === 'undefined') return;
    try {
      const utterance = new SpeechSynthesisUtterance(text);
      utterance.rate = 1.2;
      utterance.pitch = 0.8;
      utterance.volume = 0.5;
      window.speechSynthesis.speak(utterance);
    } catch {
      // Speech synthesis not available
    }
  }, [isMuted]);

  const playSound = useCallback(
    (type: "shoot" | "explosion" | "powerup" | "hit" | "levelup" | "gameover" | "boss" | "missile" | "dash") => {
      if (isMuted) return;
      if (!audioContextRef.current) {
        audioContextRef.current = new (window.AudioContext ||
          (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
      }
      const ctx = audioContextRef.current;
      const oscillator = ctx.createOscillator();
      const gainNode = ctx.createGain();
      oscillator.connect(gainNode);
      gainNode.connect(ctx.destination);

      switch (type) {
        case "shoot":
          oscillator.frequency.setValueAtTime(800, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(200, ctx.currentTime + 0.1);
          gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.1);
          break;
        case "explosion":
          oscillator.type = "sawtooth";
          oscillator.frequency.setValueAtTime(150, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(50, ctx.currentTime + 0.3);
          gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.3);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.3);
          break;
        case "powerup":
          oscillator.frequency.setValueAtTime(400, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(800, ctx.currentTime + 0.15);
          gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.15);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.15);
          break;
        case "hit":
          oscillator.type = "square";
          oscillator.frequency.setValueAtTime(200, ctx.currentTime);
          gainNode.gain.setValueAtTime(0.08, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.05);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.05);
          break;
        case "levelup":
          oscillator.frequency.setValueAtTime(523, ctx.currentTime);
          oscillator.frequency.setValueAtTime(659, ctx.currentTime + 0.1);
          oscillator.frequency.setValueAtTime(784, ctx.currentTime + 0.2);
          gainNode.gain.setValueAtTime(0.12, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.4);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.4);
          break;
        case "gameover":
          oscillator.type = "sawtooth";
          oscillator.frequency.setValueAtTime(300, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(100, ctx.currentTime + 0.5);
          gainNode.gain.setValueAtTime(0.15, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.5);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.5);
          break;
        case "boss":
          oscillator.type = "sawtooth";
          oscillator.frequency.setValueAtTime(100, ctx.currentTime);
          oscillator.frequency.setValueAtTime(150, ctx.currentTime + 0.2);
          oscillator.frequency.setValueAtTime(100, ctx.currentTime + 0.4);
          gainNode.gain.setValueAtTime(0.2, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.6);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.6);
          break;
        case "missile":
          oscillator.type = "sawtooth";
          oscillator.frequency.setValueAtTime(200, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(600, ctx.currentTime + 0.2);
          gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.2);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.2);
          break;
        case "dash":
          oscillator.frequency.setValueAtTime(1000, ctx.currentTime);
          oscillator.frequency.exponentialRampToValueAtTime(500, ctx.currentTime + 0.1);
          gainNode.gain.setValueAtTime(0.1, ctx.currentTime);
          gainNode.gain.exponentialRampToValueAtTime(0.01, ctx.currentTime + 0.1);
          oscillator.start(ctx.currentTime);
          oscillator.stop(ctx.currentTime + 0.1);
          break;
      }
    },
    [isMuted]
  );

  // Background music
  const startMusic = useCallback(() => {
    if (isMuted || musicOscillatorRef.current) return;
    if (!audioContextRef.current) {
      audioContextRef.current = new (window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    }
    const ctx = audioContextRef.current;
    
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    const lfo = ctx.createOscillator();
    const lfoGain = ctx.createGain();
    
    lfo.frequency.value = 4;
    lfoGain.gain.value = 50;
    lfo.connect(lfoGain);
    lfoGain.connect(osc.frequency);
    
    osc.type = "triangle";
    osc.frequency.value = 110;
    gain.gain.value = 0.03;
    
    osc.connect(gain);
    gain.connect(ctx.destination);
    
    lfo.start();
    osc.start();
    
    musicOscillatorRef.current = osc;
    musicGainRef.current = gain;
  }, [isMuted]);

  const stopMusic = useCallback(() => {
    if (musicOscillatorRef.current) {
      musicOscillatorRef.current.stop();
      musicOscillatorRef.current = null;
    }
  }, []);

  const createParticles = useCallback(
    (gs: GameState, x: number, y: number, count: number, color: string, speed = 3) => {
      for (let i = 0; i < count; i++) {
        const angle = rnd(0, Math.PI * 2);
        const velocity = rnd(1, speed);
        gs.particles.push({
          x,
          y,
          vx: Math.cos(angle) * velocity,
          vy: Math.sin(angle) * velocity,
          life: rnd(20, 40),
          maxLife: 40,
          color,
          size: rnd(2, 5),
        });
      }
    },
    []
  );

  const spawnBoss = useCallback((gs: GameState) => {
    playSound("boss");
    playVoice("Alerta! Jefe enemigo!");
    
    const bossHp = 30 + gs.level * 10;
    const boss: Enemy = {
      x: W / 2,
      y: -80,
      w: 100,
      h: 80,
      hp: bossHp,
      maxHp: bossHp,
      type: "boss",
      speed: 1,
      points: 2000 + gs.level * 500,
      phase: 0,
      attackTimer: 0,
      pattern: 0,
    };
    gs.enemies.push(boss);
    gs.bossActive = true;
  }, [playSound, playVoice]);

  const spawnEnemy = useCallback((gs: GameState) => {
    if (gs.bossActive) return;
    
    const types: Array<"basic" | "fast" | "tank"> = ["basic", "fast", "tank"];
    const weights = [0.5, 0.3, 0.2];
    let rand = Math.random();
    let type: "basic" | "fast" | "tank" = "basic";
    for (let i = 0; i < types.length; i++) {
      if (rand < weights[i]) {
        type = types[i];
        break;
      }
      rand -= weights[i];
    }

    const level = gs.level;
    let enemy: Enemy;

    switch (type) {
      case "fast":
        enemy = {
          x: rnd(30, W - 30),
          y: -30,
          w: 25,
          h: 25,
          hp: 1 + Math.floor(level / 3),
          maxHp: 1 + Math.floor(level / 3),
          type: "fast",
          speed: 4 + level * 0.3,
          points: 150,
          angle: rnd(-0.5, 0.5),
        };
        break;
      case "tank":
        enemy = {
          x: rnd(40, W - 40),
          y: -40,
          w: 45,
          h: 45,
          hp: 5 + level,
          maxHp: 5 + level,
          type: "tank",
          speed: 1 + level * 0.1,
          points: 300,
        };
        break;
      default:
        enemy = {
          x: rnd(25, W - 25),
          y: -25,
          w: 30,
          h: 30,
          hp: 2 + Math.floor(level / 2),
          maxHp: 2 + Math.floor(level / 2),
          type: "basic",
          speed: 2 + level * 0.2,
          points: 100,
        };
    }

    gs.enemies.push(enemy);
  }, []);

  const spawnPowerUp = useCallback((gs: GameState, x: number, y: number) => {
    if (Math.random() > 0.18) return;
    const types: Array<"health" | "rapid" | "spread" | "shield" | "bomb" | "missile"> = [
      "health", "rapid", "spread", "shield", "bomb", "missile",
    ];
    gs.powerUps.push({
      x,
      y,
      type: types[rndInt(0, types.length - 1)],
      speed: 2,
    });
  }, []);

  const initGame = useCallback(() => {
    const stars: Star[] = [];
    for (let i = 0; i < 100; i++) {
      stars.push({
        x: rnd(0, W),
        y: rnd(0, H),
        speed: rnd(1, 4),
        size: rnd(1, 3),
      });
    }

    // Create parallax layers
    const parallaxLayers: ParallaxLayer[] = [];
    for (let layer = 0; layer < 3; layer++) {
      const layerStars: ParallaxLayer["stars"] = [];
      const count = 20 + layer * 15;
      for (let i = 0; i < count; i++) {
        layerStars.push({
          x: rnd(0, W),
          y: rnd(0, H),
          size: 1 + layer * 0.5,
          brightness: 0.3 + layer * 0.2,
        });
      }
      parallaxLayers.push({
        stars: layerStars,
        speed: 0.5 + layer * 0.8,
      });
    }

    const savedHighScore = localStorage.getItem("spaceBlasterHighScore");

    gsRef.current = {
      player: {
        x: W / 2,
        y: H - 80,
        w: 40,
        h: 45,
        hp: selectedShip.hp,
        maxHp: selectedShip.hp,
        shield: false,
        shieldTime: 0,
        rapidFire: false,
        rapidFireTime: 0,
        spreadShot: false,
        spreadShotTime: 0,
        invincible: true,
        invincibleTime: 120,
        shipType: selectedShip,
        skin: selectedSkin,
        speed: selectedShip.speed,
        fireRate: selectedShip.fireRate,
        missiles: selectedShip.missiles,
        maxMissiles: selectedShip.missiles,
        dashCooldown: 0,
        isDashing: false,
        dashTime: 0,
        dashDirection: { x: 0, y: 0 },
      },
      bullets: [],
      enemyBullets: [],
      enemies: [],
      powerUps: [],
      particles: [],
      stars,
      parallaxLayers,
      score: 0,
      highScore: savedHighScore ? parseInt(savedHighScore) : 0,
      level: 1,
      wave: 0,
      combo: 0,
      comboTimer: 0,
      maxCombo: 0,
      screenShake: 0,
      lastShot: 0,
      gameTime: 0,
      bossActive: false,
      kills: 0,
      damageTaken: 0,
    };

    setDisplayHighScore(gsRef.current.highScore);
    if (gameMode === "timed") {
      setTimedModeTime(120);
    }
  }, [selectedShip, selectedSkin, gameMode]);

  const shoot = useCallback(
    (gs: GameState) => {
      const now = gs.gameTime;
      const baseCooldown = gs.player.fireRate;
      const cooldown = gs.player.rapidFire ? Math.floor(baseCooldown / 2) : baseCooldown;
      if (now - gs.lastShot < cooldown) return;
      gs.lastShot = now;

      playSound("shoot");

      if (gs.player.spreadShot) {
        const angles = [-0.3, -0.15, 0, 0.15, 0.3];
        angles.forEach(angle => {
          gs.bullets.push({
            x: gs.player.x,
            y: gs.player.y - gs.player.h / 2,
            vx: Math.sin(angle) * 3,
            vy: -12,
            type: "spread",
          });
        });
      } else {
        gs.bullets.push({
          x: gs.player.x,
          y: gs.player.y - gs.player.h / 2,
          vx: 0,
          vy: -14,
          type: gs.player.rapidFire ? "laser" : "normal",
        });
      }
    },
    [playSound]
  );

  const shootMissile = useCallback(
    (gs: GameState) => {
      if (gs.player.missiles <= 0) return;
      gs.player.missiles--;
      playSound("missile");

      // Find closest enemy
      let closestEnemy: Enemy | null = null;
      let closestDist = Infinity;
      gs.enemies.forEach(enemy => {
        const dist = Math.hypot(enemy.x - gs.player.x, enemy.y - gs.player.y);
        if (dist < closestDist) {
          closestDist = dist;
          closestEnemy = enemy;
        }
      });

      gs.bullets.push({
        x: gs.player.x,
        y: gs.player.y - gs.player.h / 2,
        vx: 0,
        vy: -8,
        type: "missile",
        target: closestEnemy,
      });
    },
    [playSound]
  );

  const dash = useCallback(
    (gs: GameState, dirX: number, dirY: number) => {
      if (gs.player.dashCooldown > 0 || gs.player.isDashing) return;
      
      playSound("dash");
      gs.player.isDashing = true;
      gs.player.dashTime = 8;
      gs.player.invincible = true;
      gs.player.invincibleTime = 10;
      
      const len = Math.hypot(dirX, dirY) || 1;
      gs.player.dashDirection = { x: (dirX / len) * 20, y: (dirY / len) * 20 };
      gs.player.dashCooldown = 45;
      
      // Create dash particles
      for (let i = 0; i < 10; i++) {
        createParticles(gs, gs.player.x, gs.player.y, 1, gs.player.skin.primaryColor, 2);
      }
      
      // Update stats
      setPlayerStats(prev => ({ ...prev, dashesUsed: prev.dashesUsed + 1 }));
    },
    [playSound, createParticles]
  );

  const activateBomb = useCallback(
    (gs: GameState) => {
      playSound("explosion");
      gs.screenShake = 20;

      gs.enemies.forEach((enemy) => {
        if (enemy.type !== "boss") {
          gs.score += enemy.points;
          createParticles(gs, enemy.x, enemy.y, 15, COLORS.orange);
        } else {
          enemy.hp -= 10;
        }
      });
      gs.enemies = gs.enemies.filter(e => e.type === "boss");

      for (let i = 0; i < 50; i++) {
        createParticles(gs, W / 2, H / 2, 1, COLORS.yellow, 10);
      }
    },
    [playSound, createParticles]
  );

  // Check achievements
  const checkAchievements = useCallback((stats: PlayerStats) => {
    ACHIEVEMENTS.forEach(achievement => {
      if (!unlockedAchievements.includes(achievement.id) && achievement.condition(stats)) {
        setUnlockedAchievements(prev => [...prev, achievement.id]);
        setNewAchievement(achievement);
        setTimeout(() => setNewAchievement(null), 3000);
      }
    });
  }, [unlockedAchievements]);

  // Add to leaderboard
  const addToLeaderboard = useCallback((score: number, level: number) => {
    const newEntry: LeaderboardEntry = {
      name: username,
      score,
      ship: selectedShip.name,
      level,
      date: new Date().toLocaleDateString(),
    };
    
    setLeaderboard(prev => {
      const updated = [...prev, newEntry].sort((a, b) => b.score - a.score).slice(0, 10);
      localStorage.setItem("spaceBlasterLeaderboard", JSON.stringify(updated));
      return updated;
    });
  }, [username, selectedShip.name]);

  const gameLoop = useCallback(() => {
    const gs = gsRef.current;
    const canvas = canvasRef.current;
    if (!gs || !canvas || screen !== "playing") return;

    const ctx = canvas.getContext("2d");
    if (!ctx) return;

    gs.gameTime++;

    // Timed mode countdown
    if (gameMode === "timed" && gs.gameTime % 60 === 0) {
      setTimedModeTime(prev => {
        if (prev <= 1) {
          // Time's up - end game
          playSound("gameover");
          if (gs.score > gs.highScore) {
            gs.highScore = gs.score;
            localStorage.setItem("spaceBlasterHighScore", gs.highScore.toString());
          }
          addToLeaderboard(gs.score, gs.level);
          setDisplayScore(gs.score);
          setDisplayHighScore(gs.highScore);
          setScreen("gameOver");
          return 0;
        }
        return prev - 1;
      });
    }

    // Update parallax layers
    gs.parallaxLayers.forEach(layer => {
      layer.stars.forEach(star => {
        star.y += layer.speed;
        if (star.y > H) {
          star.y = 0;
          star.x = rnd(0, W);
        }
      });
    });

    // Update stars
    gs.stars.forEach((star) => {
      star.y += star.speed;
      if (star.y > H) {
        star.y = 0;
        star.x = rnd(0, W);
      }
    });

    // Handle dash
    if (gs.player.isDashing && gs.player.dashTime > 0) {
      gs.player.x += gs.player.dashDirection.x;
      gs.player.y += gs.player.dashDirection.y;
      gs.player.dashTime--;
      if (gs.player.dashTime <= 0) {
        gs.player.isDashing = false;
      }
    }

    // Dash cooldown
    if (gs.player.dashCooldown > 0) gs.player.dashCooldown--;

    // Player movement (if not dashing)
    if (!gs.player.isDashing) {
      const keys = keysRef.current;
      const touch = touchRef.current;
      const speed = gs.player.speed;

      let moveX = 0;
      let moveY = 0;

      if (touch.active) {
        const dx = touch.x - gs.player.x;
        const dy = touch.y - gs.player.y;
        const dist = Math.sqrt(dx * dx + dy * dy);
        if (dist > 5) {
          gs.player.x += (dx / dist) * speed;
          gs.player.y += (dy / dist) * speed;
        }
      } else {
        if (keys["ArrowLeft"] || keys["a"]) moveX = -1;
        if (keys["ArrowRight"] || keys["d"]) moveX = 1;
        if (keys["ArrowUp"] || keys["w"]) moveY = -1;
        if (keys["ArrowDown"] || keys["s"]) moveY = 1;

        gs.player.x += moveX * speed;
        gs.player.y += moveY * speed;

        // Dash with Shift
        if (keys["Shift"] && (moveX !== 0 || moveY !== 0)) {
          dash(gs, moveX, moveY);
        }
      }
    }

    gs.player.x = Math.max(gs.player.w / 2, Math.min(W - gs.player.w / 2, gs.player.x));
    gs.player.y = Math.max(gs.player.h / 2, Math.min(H - gs.player.h / 2, gs.player.y));

    // Auto-shoot or space (not in zen mode)
    if (gameMode !== "zen" && (keysRef.current[" "] || keysRef.current["Space"] || touchRef.current.active)) {
      shoot(gs);
    }

    // Missile with E key
    if (keysRef.current["e"] || keysRef.current["E"]) {
      if (gs.gameTime % 30 === 0) {
        shootMissile(gs);
      }
    }

    // Update power-up timers
    if (gs.player.shieldTime > 0) {
      gs.player.shieldTime--;
      if (gs.player.shieldTime <= 0) gs.player.shield = false;
    }
    if (gs.player.rapidFireTime > 0) {
      gs.player.rapidFireTime--;
      if (gs.player.rapidFireTime <= 0) gs.player.rapidFire = false;
    }
    if (gs.player.spreadShotTime > 0) {
      gs.player.spreadShotTime--;
      if (gs.player.spreadShotTime <= 0) gs.player.spreadShot = false;
    }
    if (gs.player.invincibleTime > 0 && !gs.player.isDashing) {
      gs.player.invincibleTime--;
      if (gs.player.invincibleTime <= 0) gs.player.invincible = false;
    }

    // Combo timer
    if (gs.comboTimer > 0) {
      gs.comboTimer--;
      if (gs.comboTimer <= 0) gs.combo = 0;
    }

    // Spawn enemies (not in zen mode)
    if (gameMode !== "zen") {
      // Boss every 5 levels
      if (gs.level % 5 === 0 && !gs.bossActive && gs.enemies.filter(e => e.type === "boss").length === 0 && gs.gameTime % 60 === 0) {
        const shouldSpawnBoss = gs.kills >= gs.level * 10;
        if (shouldSpawnBoss) {
          spawnBoss(gs);
        }
      }

      // Regular enemies
      if (!gs.bossActive) {
        const spawnRate = Math.max(30, 90 - gs.level * 5);
        if (gs.gameTime % spawnRate === 0) {
          const enemyCount = gameMode === "infinite" ? 2 + Math.floor(gs.level / 2) : 1 + Math.floor(gs.level / 3);
          for (let i = 0; i < enemyCount; i++) {
            spawnEnemy(gs);
          }
        }
      }
    }

    // Update bullets
    gs.bullets = gs.bullets.filter((b) => {
      b.x += b.vx;
      b.y += b.vy;

      // Missile homing
      if (b.type === "missile" && b.target) {
        const target = b.target;
        if (gs.enemies.includes(target)) {
          const dx = target.x - b.x;
          const dy = target.y - b.y;
          const angle = Math.atan2(dy, dx);
          b.vx += Math.cos(angle) * 0.5;
          b.vy += Math.sin(angle) * 0.5;
          const speed = Math.hypot(b.vx, b.vy);
          if (speed > 12) {
            b.vx = (b.vx / speed) * 12;
            b.vy = (b.vy / speed) * 12;
          }
        }
      }

      return b.y > -10 && b.y < H + 10 && b.x > -10 && b.x < W + 10;
    });

    // Update enemy bullets
    gs.enemyBullets = gs.enemyBullets.filter((b) => {
      b.x += b.vx;
      b.y += b.vy;
      return b.y > -10 && b.y < H + 10;
    });

    // Update enemies
    gs.enemies = gs.enemies.filter((e) => {
      if (e.type === "boss") {
        // Boss behavior
        if (e.y < 80) {
          e.y += e.speed;
        } else {
          // Boss movement pattern
          e.phase = (e.phase || 0) + 0.02;
          e.x = W / 2 + Math.sin(e.phase) * (W / 3);

          // Boss attacks
          e.attackTimer = (e.attackTimer || 0) + 1;
          if (e.attackTimer % 30 === 0) {
            // Shoot at player
            const dx = gs.player.x - e.x;
            const dy = gs.player.y - e.y;
            const dist = Math.hypot(dx, dy);
            gs.enemyBullets.push({
              x: e.x,
              y: e.y + e.h / 2,
              vx: (dx / dist) * 5,
              vy: (dy / dist) * 5,
            });
          }
          if (e.attackTimer % 90 === 0) {
            // Spread attack
            for (let i = -3; i <= 3; i++) {
              gs.enemyBullets.push({
                x: e.x,
                y: e.y + e.h / 2,
                vx: i * 1.5,
                vy: 4,
              });
            }
          }
        }
        return true;
      }

      e.y += e.speed;
      if (e.type === "fast" && e.angle) {
        e.x += Math.sin(gs.gameTime * 0.1) * 2;
      }
      return e.y < H + 50;
    });

    // Update power-ups
    gs.powerUps = gs.powerUps.filter((p) => {
      p.y += p.speed;
      return p.y < H + 30;
    });

    // Update particles
    gs.particles = gs.particles.filter((p) => {
      p.x += p.vx;
      p.y += p.vy;
      p.life--;
      p.vy += 0.1;
      return p.life > 0;
    });

    // Screen shake decay
    if (gs.screenShake > 0) gs.screenShake *= 0.9;

    // Collision: bullets vs enemies
    gs.bullets.forEach((bullet, bi) => {
      gs.enemies.forEach((enemy, ei) => {
        const dx = bullet.x - enemy.x;
        const dy = bullet.y - enemy.y;
        if (Math.abs(dx) < enemy.w / 2 + 5 && Math.abs(dy) < enemy.h / 2 + 5) {
          gs.bullets.splice(bi, 1);
          const damage = bullet.type === "missile" ? 5 : 1;
          enemy.hp -= damage;

          if (enemy.hp <= 0) {
            playSound("explosion");
            if (enemy.type !== "boss") {
              gs.enemies.splice(ei, 1);
            }
            gs.combo++;
            gs.comboTimer = 60;
            if (gs.combo > gs.maxCombo) gs.maxCombo = gs.combo;
            const comboMultiplier = Math.min(gs.combo, 10);
            gs.score += enemy.points * comboMultiplier;
            gs.kills++;
            createParticles(gs, enemy.x, enemy.y, enemy.type === "boss" ? 30 : 12, COLORS.orange);
            spawnPowerUp(gs, enemy.x, enemy.y);

            // Update stats
            const isMissileKill = bullet.type === "missile";
            setPlayerStats(prev => ({
              ...prev,
              totalKills: prev.totalKills + 1,
              missileKills: isMissileKill ? prev.missileKills + 1 : prev.missileKills,
              maxCombo: Math.max(prev.maxCombo, gs.combo),
            }));

            if (enemy.type === "boss") {
              gs.bossActive = false;
              gs.enemies.splice(ei, 1);
              playVoice("Jefe derrotado!");
              setPlayerStats(prev => ({
                ...prev,
                bossesDefeated: prev.bossesDefeated + 1,
              }));
              // Big score bonus
              gs.score += 5000;
            }

            // Level up
            const levelThreshold = gameMode === "infinite" ? gs.level * 1500 : gs.level * 2000;
            if (gs.score > levelThreshold) {
              gs.level++;
              playSound("levelup");
              playVoice(`Nivel ${gs.level}!`);
              setDisplayLevel(gs.level);
              
              // Perfect level bonus (no damage taken)
              if (gs.damageTaken === 0) {
                gs.score += 1000;
                setPlayerStats(prev => ({ ...prev, perfectLevels: prev.perfectLevels + 1 }));
              }
              gs.damageTaken = 0;
            }
          } else {
            playSound("hit");
            createParticles(gs, bullet.x, bullet.y, 3, COLORS.yellow);
          }
        }
      });
    });

    // Collision: enemy bullets vs player
    if (!gs.player.invincible && !gs.player.isDashing) {
      gs.enemyBullets.forEach((bullet, bi) => {
        const dx = gs.player.x - bullet.x;
        const dy = gs.player.y - bullet.y;
        if (Math.abs(dx) < gs.player.w / 3 && Math.abs(dy) < gs.player.h / 3) {
          gs.enemyBullets.splice(bi, 1);
          if (gs.player.shield) {
            gs.player.shield = false;
            gs.player.shieldTime = 0;
            createParticles(gs, bullet.x, bullet.y, 5, COLORS.green);
            playSound("hit");
          } else {
            gs.player.hp--;
            gs.player.invincible = true;
            gs.player.invincibleTime = 90;
            gs.screenShake = 10;
            gs.damageTaken++;
            createParticles(gs, gs.player.x, gs.player.y, 5, COLORS.red);
            playSound("hit");

            if (gs.player.hp <= 0) {
              handleGameOver(gs);
              return;
            }
          }
        }
      });
    }

    // Collision: player vs enemies
    if (!gs.player.invincible && !gs.player.isDashing) {
      gs.enemies.forEach((enemy, ei) => {
        const dx = gs.player.x - enemy.x;
        const dy = gs.player.y - enemy.y;
        if (
          Math.abs(dx) < (gs.player.w + enemy.w) / 2 - 5 &&
          Math.abs(dy) < (gs.player.h + enemy.h) / 2 - 5
        ) {
          if (gs.player.shield) {
            gs.player.shield = false;
            gs.player.shieldTime = 0;
            if (enemy.type !== "boss") {
              gs.enemies.splice(ei, 1);
            }
            createParticles(gs, enemy.x, enemy.y, 10, COLORS.cyan);
            playSound("hit");
          } else {
            gs.player.hp--;
            gs.player.invincible = true;
            gs.player.invincibleTime = 90;
            gs.screenShake = 15;
            gs.damageTaken++;
            if (enemy.type !== "boss") {
              gs.enemies.splice(ei, 1);
            }
            createParticles(gs, gs.player.x, gs.player.y, 8, COLORS.red);
            playSound("hit");

            if (gs.player.hp <= 0) {
              handleGameOver(gs);
              return;
            }
          }
        }
      });
    }

    // Collision: player vs power-ups
    gs.powerUps.forEach((powerUp, pi) => {
      const dx = gs.player.x - powerUp.x;
      const dy = gs.player.y - powerUp.y;
      if (Math.abs(dx) < 30 && Math.abs(dy) < 30) {
        playSound("powerup");
        gs.powerUps.splice(pi, 1);
        createParticles(gs, powerUp.x, powerUp.y, 8, COLORS.green);

        switch (powerUp.type) {
          case "health":
            gs.player.hp = Math.min(gs.player.hp + 1, gs.player.maxHp);
            break;
          case "rapid":
            gs.player.rapidFire = true;
            gs.player.rapidFireTime = 600;
            break;
          case "spread":
            gs.player.spreadShot = true;
            gs.player.spreadShotTime = 600;
            break;
          case "shield":
            gs.player.shield = true;
            gs.player.shieldTime = 900;
            break;
          case "bomb":
            activateBomb(gs);
            break;
          case "missile":
            gs.player.missiles = Math.min(gs.player.missiles + 2, gs.player.maxMissiles + 3);
            break;
        }
      }
    });

    // Update display
    setDisplayScore(gs.score);

    // Drawing
    ctx.save();

    // Screen shake
    if (gs.screenShake > 0.5) {
      ctx.translate(rnd(-gs.screenShake, gs.screenShake), rnd(-gs.screenShake, gs.screenShake));
    }

    // Background gradient
    const gradient = ctx.createLinearGradient(0, 0, 0, H);
    gradient.addColorStop(0, "#0a0815");
    gradient.addColorStop(0.5, "#0d0a1f");
    gradient.addColorStop(1, "#1a0a2e");
    ctx.fillStyle = gradient;
    ctx.fillRect(0, 0, W, H);

    // Draw parallax layers
    gs.parallaxLayers.forEach(layer => {
      layer.stars.forEach(star => {
        ctx.fillStyle = `rgba(255, 255, 255, ${star.brightness})`;
        ctx.beginPath();
        ctx.arc(star.x, star.y, star.size, 0, Math.PI * 2);
        ctx.fill();
      });
    });

    // Draw nebula effect
    ctx.globalAlpha = 0.1;
    const nebulaGradient = ctx.createRadialGradient(W * 0.3, H * 0.4, 0, W * 0.3, H * 0.4, 200);
    nebulaGradient.addColorStop(0, "#ff00ff");
    nebulaGradient.addColorStop(1, "transparent");
    ctx.fillStyle = nebulaGradient;
    ctx.fillRect(0, 0, W, H);
    ctx.globalAlpha = 1;

    // Draw stars
    gs.stars.forEach((star) => {
      const alpha = star.speed / 4;
      ctx.fillStyle = `rgba(255, 255, 255, ${alpha})`;
      ctx.beginPath();
      ctx.arc(star.x, star.y, star.size / 2, 0, Math.PI * 2);
      ctx.fill();
    });

    // Draw particles
    gs.particles.forEach((p) => {
      const alpha = p.life / p.maxLife;
      ctx.globalAlpha = alpha;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size * alpha, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw power-ups
    gs.powerUps.forEach((p) => {
      ctx.save();
      ctx.translate(p.x, p.y);
      ctx.rotate(gs.gameTime * 0.05);

      let color = COLORS.white;
      let symbol = "?";
      switch (p.type) {
        case "health": color = COLORS.red; symbol = "+"; break;
        case "rapid": color = COLORS.yellow; symbol = "R"; break;
        case "spread": color = COLORS.cyan; symbol = "S"; break;
        case "shield": color = COLORS.green; symbol = "O"; break;
        case "bomb": color = COLORS.orange; symbol = "B"; break;
        case "missile": color = COLORS.purple; symbol = "M"; break;
      }

      ctx.shadowColor = color;
      ctx.shadowBlur = 15;
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(0, -12);
      ctx.lineTo(10, 0);
      ctx.lineTo(0, 12);
      ctx.lineTo(-10, 0);
      ctx.closePath();
      ctx.fill();

      ctx.shadowBlur = 0;
      ctx.fillStyle = "#000";
      ctx.font = "bold 10px sans-serif";
      ctx.textAlign = "center";
      ctx.textBaseline = "middle";
      ctx.fillText(symbol, 0, 1);

      ctx.restore();
    });

    // Draw enemy bullets
    gs.enemyBullets.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);
      ctx.shadowColor = COLORS.red;
      ctx.shadowBlur = 10;
      ctx.fillStyle = COLORS.red;
      ctx.beginPath();
      ctx.arc(0, 0, 5, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();
    });

    // Draw enemies
    gs.enemies.forEach((e) => {
      ctx.save();
      ctx.translate(e.x, e.y);

      let color = COLORS.pink;
      if (e.type === "fast") color = COLORS.yellow;
      if (e.type === "tank") color = COLORS.red;
      if (e.type === "boss") color = COLORS.purple;

      ctx.shadowColor = color;
      ctx.shadowBlur = 10;
      ctx.fillStyle = color;

      if (e.type === "basic") {
        ctx.beginPath();
        ctx.moveTo(0, -e.h / 2);
        ctx.lineTo(e.w / 2, e.h / 3);
        ctx.lineTo(e.w / 4, e.h / 2);
        ctx.lineTo(-e.w / 4, e.h / 2);
        ctx.lineTo(-e.w / 2, e.h / 3);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === "fast") {
        ctx.beginPath();
        ctx.moveTo(0, -e.h / 2);
        ctx.lineTo(e.w / 2, e.h / 2);
        ctx.lineTo(-e.w / 2, e.h / 2);
        ctx.closePath();
        ctx.fill();
      } else if (e.type === "tank") {
        ctx.fillRect(-e.w / 2, -e.h / 2, e.w, e.h);
        ctx.fillStyle = "#000";
        ctx.fillRect(-e.w / 3, -e.h / 3, e.w / 1.5, e.h / 1.5);
      } else if (e.type === "boss") {
        // Boss design
        ctx.beginPath();
        ctx.moveTo(0, -e.h / 2);
        ctx.lineTo(e.w / 2, -e.h / 4);
        ctx.lineTo(e.w / 2, e.h / 4);
        ctx.lineTo(e.w / 4, e.h / 2);
        ctx.lineTo(-e.w / 4, e.h / 2);
        ctx.lineTo(-e.w / 2, e.h / 4);
        ctx.lineTo(-e.w / 2, -e.h / 4);
        ctx.closePath();
        ctx.fill();

        // Boss eye
        ctx.shadowBlur = 20;
        ctx.fillStyle = COLORS.red;
        ctx.beginPath();
        ctx.arc(0, 0, 15, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = "#000";
        ctx.beginPath();
        ctx.arc(0, 0, 8, 0, Math.PI * 2);
        ctx.fill();
      }

      ctx.shadowBlur = 0;

      // Health bar
      if (e.hp < e.maxHp) {
        const barWidth = e.type === "boss" ? e.w : e.w;
        ctx.fillStyle = "#333";
        ctx.fillRect(-barWidth / 2, -e.h / 2 - 8, barWidth, 4);
        ctx.fillStyle = e.type === "boss" ? COLORS.purple : COLORS.green;
        ctx.fillRect(-barWidth / 2, -e.h / 2 - 8, (barWidth * e.hp) / e.maxHp, 4);
      }

      ctx.restore();
    });

    // Draw bullets
    gs.bullets.forEach((b) => {
      ctx.save();
      ctx.translate(b.x, b.y);

      if (b.type === "laser") {
        ctx.shadowColor = COLORS.yellow;
        ctx.shadowBlur = 8;
        ctx.fillStyle = COLORS.yellow;
        ctx.fillRect(-2, -10, 4, 20);
      } else if (b.type === "spread") {
        ctx.shadowColor = COLORS.cyan;
        ctx.shadowBlur = 8;
        ctx.fillStyle = COLORS.cyan;
        ctx.beginPath();
        ctx.arc(0, 0, 4, 0, Math.PI * 2);
        ctx.fill();
      } else if (b.type === "missile") {
        ctx.shadowColor = COLORS.orange;
        ctx.shadowBlur = 12;
        ctx.fillStyle = COLORS.orange;
        // Missile shape
        ctx.beginPath();
        ctx.moveTo(0, -8);
        ctx.lineTo(4, 4);
        ctx.lineTo(0, 2);
        ctx.lineTo(-4, 4);
        ctx.closePath();
        ctx.fill();
        // Flame trail
        ctx.fillStyle = COLORS.yellow;
        ctx.beginPath();
        ctx.moveTo(-2, 4);
        ctx.lineTo(0, 10 + Math.random() * 4);
        ctx.lineTo(2, 4);
        ctx.closePath();
        ctx.fill();
      } else {
        ctx.shadowColor = gs.player.skin.primaryColor;
        ctx.shadowBlur = 10;
        ctx.fillStyle = gs.player.skin.primaryColor;
        ctx.fillRect(-2, -8, 4, 16);
      }

      ctx.restore();
    });

    // Draw player
    const showPlayer = !gs.player.invincible || Math.floor(gs.gameTime / 4) % 2 === 0;
    if (showPlayer) {
      ctx.save();
      ctx.translate(gs.player.x, gs.player.y);

      const shipColor = gs.player.skin.primaryColor;
      const shipBg = gs.player.skin.secondaryColor;

      // Dash trail
      if (gs.player.isDashing) {
        ctx.globalAlpha = 0.5;
        for (let i = 1; i <= 3; i++) {
          ctx.fillStyle = shipColor;
          ctx.globalAlpha = 0.2 / i;
          ctx.beginPath();
          ctx.arc(-gs.player.dashDirection.x * i * 2, -gs.player.dashDirection.y * i * 2, 15 - i * 3, 0, Math.PI * 2);
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      }

      // Engine glow
      ctx.shadowColor = shipColor;
      ctx.shadowBlur = 20;
      ctx.fillStyle = shipColor;
      ctx.beginPath();
      ctx.moveTo(-8, gs.player.h / 2 - 5);
      ctx.lineTo(0, gs.player.h / 2 + 10 + Math.sin(gs.gameTime * 0.5) * 5);
      ctx.lineTo(8, gs.player.h / 2 - 5);
      ctx.closePath();
      ctx.fill();

      // Ship body
      ctx.shadowColor = shipColor;
      ctx.shadowBlur = 15;
      ctx.fillStyle = shipBg;
      ctx.strokeStyle = shipColor;
      ctx.lineWidth = 2;

      if (gs.player.shipType.id === "fighter") {
        ctx.beginPath();
        ctx.moveTo(0, -gs.player.h / 2);
        ctx.lineTo(gs.player.w / 2, gs.player.h / 3);
        ctx.lineTo(gs.player.w / 3, gs.player.h / 2);
        ctx.lineTo(-gs.player.w / 3, gs.player.h / 2);
        ctx.lineTo(-gs.player.w / 2, gs.player.h / 3);
        ctx.closePath();
      } else if (gs.player.shipType.id === "tank") {
        ctx.beginPath();
        ctx.moveTo(0, -gs.player.h / 2);
        ctx.lineTo(gs.player.w / 2 + 5, 0);
        ctx.lineTo(gs.player.w / 2, gs.player.h / 2);
        ctx.lineTo(-gs.player.w / 2, gs.player.h / 2);
        ctx.lineTo(-gs.player.w / 2 - 5, 0);
        ctx.closePath();
      } else {
        ctx.beginPath();
        ctx.moveTo(0, -gs.player.h / 2 - 5);
        ctx.lineTo(gs.player.w / 3, gs.player.h / 4);
        ctx.lineTo(gs.player.w / 4, gs.player.h / 2);
        ctx.lineTo(-gs.player.w / 4, gs.player.h / 2);
        ctx.lineTo(-gs.player.w / 3, gs.player.h / 4);
        ctx.closePath();
      }
      ctx.fill();
      ctx.stroke();

      // Cockpit
      ctx.fillStyle = shipColor;
      ctx.beginPath();
      ctx.ellipse(0, -5, 6, 10, 0, 0, Math.PI * 2);
      ctx.fill();

      // Low HP warning visual
      if (gs.player.hp === 1 && Math.floor(gs.gameTime / 10) % 2 === 0) {
        ctx.strokeStyle = COLORS.red;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.5;
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      // Shield
      if (gs.player.shield) {
        ctx.strokeStyle = COLORS.green;
        ctx.lineWidth = 3;
        ctx.globalAlpha = 0.5 + Math.sin(gs.gameTime * 0.2) * 0.3;
        ctx.beginPath();
        ctx.arc(0, 0, 35, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = 1;
      }

      ctx.restore();
    }

    // HUD
    ctx.shadowBlur = 0;

    // Score
    ctx.fillStyle = COLORS.white;
    ctx.font = "bold 14px var(--font-pixel), monospace";
    ctx.textAlign = "left";
    ctx.fillText(`${gs.score}`, 10, 22);

    // Player name and rank
    const rank = getCurrentRank();
    ctx.fillStyle = rank.color;
    ctx.font = "bold 8px var(--font-pixel), monospace";
    ctx.fillText(rank.name.toUpperCase(), 10, 34);
    ctx.fillStyle = gs.player.skin.primaryColor;
    ctx.font = "bold 10px var(--font-pixel), monospace";
    ctx.fillText(username.toUpperCase().slice(0, 10), 10, 46);

    // Level / Time
    ctx.fillStyle = COLORS.cyan;
    ctx.textAlign = "right";
    ctx.font = "bold 14px var(--font-pixel), monospace";
    if (gameMode === "timed") {
      const mins = Math.floor(timedModeTime / 60);
      const secs = timedModeTime % 60;
      ctx.fillStyle = timedModeTime <= 30 ? COLORS.red : COLORS.cyan;
      ctx.fillText(`${mins}:${secs.toString().padStart(2, "0")}`, W - 10, 22);
    } else {
      ctx.fillText(`LVL ${gs.level}`, W - 10, 22);
    }

    // Mode indicator
    ctx.fillStyle = COLORS.yellow;
    ctx.font = "8px var(--font-pixel), monospace";
    ctx.fillText(gameMode.toUpperCase(), W - 10, 34);

    // Boss HP bar
    if (gs.bossActive) {
      const boss = gs.enemies.find(e => e.type === "boss");
      if (boss) {
        ctx.fillStyle = "#333";
        ctx.fillRect(50, 55, W - 100, 8);
        ctx.fillStyle = COLORS.purple;
        ctx.fillRect(50, 55, (W - 100) * (boss.hp / boss.maxHp), 8);
        ctx.fillStyle = COLORS.white;
        ctx.font = "bold 10px var(--font-pixel), monospace";
        ctx.textAlign = "center";
        ctx.fillText("JEFE", W / 2, 52);
      }
    }

    // Combo
    if (gs.combo > 1) {
      ctx.fillStyle = COLORS.yellow;
      ctx.textAlign = "center";
      ctx.font = "bold 14px var(--font-pixel), monospace";
      ctx.fillText(`${gs.combo}x COMBO!`, W / 2, 25);
    }

    // Health
    for (let i = 0; i < gs.player.maxHp; i++) {
      ctx.fillStyle = i < gs.player.hp ? COLORS.red : "#333";
      ctx.fillRect(10 + i * 18, H - 25, 14, 10);
    }

    // Missiles
    ctx.fillStyle = COLORS.orange;
    ctx.font = "bold 10px sans-serif";
    ctx.textAlign = "left";
    ctx.fillText(`M:${gs.player.missiles}`, 10, H - 35);

    // Dash cooldown indicator
    if (gs.player.dashCooldown > 0) {
      ctx.fillStyle = "#333";
      ctx.fillRect(60, H - 25, 30, 10);
      ctx.fillStyle = COLORS.cyan;
      ctx.fillRect(60, H - 25, 30 * (1 - gs.player.dashCooldown / 45), 10);
    } else {
      ctx.fillStyle = COLORS.cyan;
      ctx.fillRect(60, H - 25, 30, 10);
    }
    ctx.fillStyle = "#000";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("DASH", 75, H - 17);

    // Power-up indicators
    let indicatorX = W - 25;
    if (gs.player.rapidFire) {
      ctx.fillStyle = COLORS.yellow;
      ctx.fillRect(indicatorX, H - 25, 18, 12);
      ctx.fillStyle = "#000";
      ctx.font = "8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("R", indicatorX + 9, H - 16);
      indicatorX -= 22;
    }
    if (gs.player.spreadShot) {
      ctx.fillStyle = COLORS.cyan;
      ctx.fillRect(indicatorX, H - 25, 18, 12);
      ctx.fillStyle = "#000";
      ctx.font = "8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("S", indicatorX + 9, H - 16);
      indicatorX -= 22;
    }
    if (gs.player.shield) {
      ctx.fillStyle = COLORS.green;
      ctx.fillRect(indicatorX, H - 25, 18, 12);
      ctx.fillStyle = "#000";
      ctx.font = "8px sans-serif";
      ctx.textAlign = "center";
      ctx.fillText("O", indicatorX + 9, H - 16);
    }

    ctx.restore();

    animationRef.current = requestAnimationFrame(gameLoop);
  }, [
    screen,
    gameMode,
    timedModeTime,
    playSound,
    playVoice,
    shoot,
    shootMissile,
    dash,
    spawnEnemy,
    spawnBoss,
    spawnPowerUp,
    createParticles,
    activateBomb,
    getCurrentRank,
    addToLeaderboard,
    username,
  ]);

  const handleGameOver = useCallback((gs: GameState) => {
    playSound("gameover");
    stopMusic();
    
    if (gs.score > gs.highScore) {
      gs.highScore = gs.score;
      localStorage.setItem("spaceBlasterHighScore", gs.highScore.toString());
    }
    
    // Update XP and stats
    const earnedXP = Math.floor(gs.score / 10);
    setPlayerXP(prev => {
      const newXP = prev + earnedXP;
      localStorage.setItem("spaceBlasterXP", newXP.toString());
      return newXP;
    });
    
    setPlayerStats(prev => {
      const newStats = {
        ...prev,
        totalScore: prev.totalScore + gs.score,
        gamesPlayed: prev.gamesPlayed + 1,
      };
      localStorage.setItem("spaceBlasterStats", JSON.stringify(newStats));
      checkAchievements(newStats);
      return newStats;
    });
    
    addToLeaderboard(gs.score, gs.level);
    setShopCoins(prev => prev + Math.floor(gs.score / 100));
    
    setDisplayScore(gs.score);
    setDisplayHighScore(gs.highScore);
    setScreen("gameOver");
  }, [playSound, stopMusic, addToLeaderboard, checkAchievements]);

  const goToShipSelect = useCallback(() => {
    if (!username.trim()) {
      setInputError("Ingresa tu nombre para jugar");
      return;
    }
    setInputError("");
    setScreen("modeSelect");
  }, [username]);

  const selectMode = useCallback((mode: GameMode) => {
    setGameMode(mode);
    setScreen("selectShip");
  }, []);

  const startGame = useCallback(() => {
    initGame();
    setDisplayScore(0);
    setDisplayLevel(1);
    setScreen("playing");
    startMusic();
  }, [initGame, startMusic]);

  const togglePause = useCallback(() => {
    if (screen === "playing") {
      setScreen("paused");
      stopMusic();
    } else if (screen === "paused") {
      setScreen("playing");
      startMusic();
    }
  }, [screen, startMusic, stopMusic]);

  useEffect(() => {
    if (screen === "playing") {
      animationRef.current = requestAnimationFrame(gameLoop);
    }
    return () => {
      if (animationRef.current) {
        cancelAnimationFrame(animationRef.current);
      }
    };
  }, [screen, gameLoop]);

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.key] = true;
      if (e.key === "Escape") togglePause();
      if (e.key === " " || e.key === "ArrowUp" || e.key === "ArrowDown") e.preventDefault();
    };
    const handleKeyUp = (e: KeyboardEvent) => {
      keysRef.current[e.key] = false;
    };

    window.addEventListener("keydown", handleKeyDown);
    window.addEventListener("keyup", handleKeyUp);

    return () => {
      window.removeEventListener("keydown", handleKeyDown);
      window.removeEventListener("keyup", handleKeyUp);
    };
  }, [togglePause]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;

    const getPos = (e: TouchEvent) => {
      const rect = canvas.getBoundingClientRect();
      const scaleX = W / rect.width;
      const scaleY = H / rect.height;
      return {
        x: (e.touches[0].clientX - rect.left) * scaleX,
        y: (e.touches[0].clientY - rect.top) * scaleY,
      };
    };

    const handleTouchStart = (e: TouchEvent) => {
      e.preventDefault();
      const pos = getPos(e);
      touchRef.current = { ...pos, active: true };
    };
    const handleTouchMove = (e: TouchEvent) => {
      e.preventDefault();
      const pos = getPos(e);
      touchRef.current = { ...pos, active: true };
    };
    const handleTouchEnd = () => {
      touchRef.current.active = false;
    };

    canvas.addEventListener("touchstart", handleTouchStart, { passive: false });
    canvas.addEventListener("touchmove", handleTouchMove, { passive: false });
    canvas.addEventListener("touchend", handleTouchEnd);

    return () => {
      canvas.removeEventListener("touchstart", handleTouchStart);
      canvas.removeEventListener("touchmove", handleTouchMove);
      canvas.removeEventListener("touchend", handleTouchEnd);
    };
  }, []);

  // Load saved data on mount
  useEffect(() => {
    const savedHighScore = localStorage.getItem("spaceBlasterHighScore");
    if (savedHighScore) setDisplayHighScore(parseInt(savedHighScore));
    
    const savedXP = localStorage.getItem("spaceBlasterXP");
    if (savedXP) setPlayerXP(parseInt(savedXP));
    
    const savedStats = localStorage.getItem("spaceBlasterStats");
    if (savedStats) setPlayerStats(JSON.parse(savedStats));
    
    const savedAchievements = localStorage.getItem("spaceBlasterAchievements");
    if (savedAchievements) setUnlockedAchievements(JSON.parse(savedAchievements));
    
    const savedLeaderboard = localStorage.getItem("spaceBlasterLeaderboard");
    if (savedLeaderboard) setLeaderboard(JSON.parse(savedLeaderboard));
  }, []);

  // Save achievements when they change
  useEffect(() => {
    if (unlockedAchievements.length > 0) {
      localStorage.setItem("spaceBlasterAchievements", JSON.stringify(unlockedAchievements));
    }
  }, [unlockedAchievements]);

  // Generate share code
  const generateShareCode = useCallback(() => {
    const code = btoa(`${username}|${displayScore}|${selectedShip.id}|${displayLevel}`);
    navigator.clipboard.writeText(code);
    alert("Codigo copiado! Compartelo con tus amigos.");
  }, [username, displayScore, selectedShip.id, displayLevel]);

  const rank = getCurrentRank();

  return (
    <div className="flex flex-col items-center justify-center min-h-screen bg-background p-4">
      {/* Achievement notification */}
      {newAchievement && (
        <div className="fixed top-4 left-1/2 -translate-x-1/2 z-50 bg-card border border-primary p-4 rounded-lg shadow-[0_0_20px_rgba(0,255,242,0.5)] animate-pulse">
          <p className="text-primary text-sm font-bold" style={{ fontFamily: "var(--font-pixel), monospace" }}>
            LOGRO DESBLOQUEADO!
          </p>
          <p className="text-foreground text-xs mt-1">{newAchievement.name}</p>
        </div>
      )}

      <div className="relative">
        {/* Sound toggle */}
        <button
          onClick={() => {
            setIsMuted(!isMuted);
            if (!isMuted) stopMusic();
          }}
          className="absolute -top-10 right-0 p-2 text-muted-foreground hover:text-foreground min-w-[44px] min-h-[44px]"
        >
          {isMuted ? "🔇" : "🔊"}
        </button>

        <canvas
          ref={canvasRef}
          width={W}
          height={H}
          className="border-2 border-primary rounded-lg shadow-[0_0_30px_rgba(0,255,242,0.3)] max-w-full"
          style={{ maxHeight: "80vh", aspectRatio: `${W}/${H}` }}
        />

        {/* Menu Screen */}
        {screen === "menu" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 rounded-lg p-4 overflow-y-auto">
            <h1 className="text-2xl md:text-3xl font-bold text-primary mb-1 text-center" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              SPACE
            </h1>
            <h1 className="text-2xl md:text-3xl font-bold text-accent mb-4 text-center" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              BLASTER
            </h1>

            {/* Player rank */}
            <div className="text-center mb-3">
              <p className="text-xs text-muted-foreground">Tu rango</p>
              <p className="font-bold" style={{ color: rank.color, fontFamily: "var(--font-pixel), monospace" }}>
                {rank.name}
              </p>
              <p className="text-xs text-muted-foreground">XP: {playerXP.toLocaleString()}</p>
            </div>

            {displayHighScore > 0 && (
              <p className="text-muted-foreground mb-3 text-sm">
                Record: {displayHighScore.toLocaleString()}
              </p>
            )}

            <div className="w-full max-w-[280px] mb-3">
              <label className="block text-sm text-muted-foreground mb-1 text-center">
                Tu nombre de piloto
              </label>
              <input
                type="text"
                value={username}
                onChange={(e) => {
                  setUsername(e.target.value);
                  setInputError("");
                }}
                placeholder="Ingresa tu nombre..."
                maxLength={15}
                className="w-full px-4 py-3 bg-input border border-border rounded-lg text-foreground 
                         text-center text-lg focus:outline-none focus:ring-2 focus:ring-primary
                         placeholder:text-muted-foreground"
                style={{ fontSize: "16px" }}
              />
              {inputError && (
                <p className="text-destructive text-xs mt-1 text-center">{inputError}</p>
              )}
            </div>

            <button
              onClick={goToShipSelect}
              className="px-8 py-4 bg-primary text-primary-foreground font-bold rounded-lg 
                       hover:scale-105 transition-transform active:scale-95 mb-3
                       shadow-[0_0_20px_rgba(0,255,242,0.5)] min-h-[52px] w-full max-w-[280px]"
              style={{ fontFamily: "var(--font-pixel), monospace" }}
            >
              JUGAR
            </button>

            <div className="flex gap-2 mb-3">
              <button
                onClick={() => setScreen("leaderboard")}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm min-h-[44px]"
              >
                Ranking
              </button>
              <button
                onClick={() => setScreen("achievements")}
                className="px-4 py-2 bg-secondary text-secondary-foreground rounded-lg text-sm min-h-[44px]"
              >
                Logros
              </button>
            </div>

            <button
              onClick={() => setShowControls(!showControls)}
              className="text-muted-foreground hover:text-foreground transition-colors text-sm min-h-[44px] px-4"
            >
              {showControls ? "Ocultar controles" : "Ver controles"}
            </button>

            {showControls && (
              <div className="mt-3 text-xs text-muted-foreground text-center space-y-1">
                <p>Flechas / WASD: Mover</p>
                <p>Espacio: Disparar</p>
                <p>E: Misil</p>
                <p>Shift + Direccion: Dash</p>
                <p>ESC: Pausar</p>
              </div>
            )}
          </div>
        )}

        {/* Mode Select Screen */}
        {screen === "modeSelect" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 rounded-lg p-4">
            <h2 className="text-xl font-bold text-primary mb-4" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              MODO DE JUEGO
            </h2>

            <div className="flex flex-col gap-3 w-full max-w-[300px]">
              <button
                onClick={() => selectMode("normal")}
                className="p-4 rounded-lg border-2 border-primary bg-primary/10 hover:bg-primary/20 text-left min-h-[70px]"
              >
                <p className="font-bold text-foreground" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                  NORMAL
                </p>
                <p className="text-xs text-muted-foreground">Progresion clasica con jefes</p>
              </button>

              <button
                onClick={() => selectMode("infinite")}
                className="p-4 rounded-lg border-2 border-yellow-500 bg-yellow-500/10 hover:bg-yellow-500/20 text-left min-h-[70px]"
              >
                <p className="font-bold text-foreground" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                  INFINITO
                </p>
                <p className="text-xs text-muted-foreground">Sin fin, dificultad creciente</p>
              </button>

              <button
                onClick={() => selectMode("timed")}
                className="p-4 rounded-lg border-2 border-red-500 bg-red-500/10 hover:bg-red-500/20 text-left min-h-[70px]"
              >
                <p className="font-bold text-foreground" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                  CONTRARRELOJ
                </p>
                <p className="text-xs text-muted-foreground">2 minutos, maximo puntaje</p>
              </button>

              <button
                onClick={() => selectMode("zen")}
                className="p-4 rounded-lg border-2 border-green-500 bg-green-500/10 hover:bg-green-500/20 text-left min-h-[70px]"
              >
                <p className="font-bold text-foreground" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                  ZEN
                </p>
                <p className="text-xs text-muted-foreground">Sin enemigos, solo relax</p>
              </button>
            </div>

            <button
              onClick={() => setScreen("menu")}
              className="mt-4 text-muted-foreground hover:text-foreground transition-colors text-sm min-h-[44px] px-4"
            >
              Volver
            </button>
          </div>
        )}

        {/* Ship Selection Screen */}
        {screen === "selectShip" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 rounded-lg p-4 overflow-y-auto">
            <h2 className="text-lg font-bold text-primary mb-1" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              PILOTO: {username.toUpperCase()}
            </h2>
            <p className="text-muted-foreground text-sm mb-3">Elige tu nave</p>

            <div className="flex flex-col gap-2 w-full max-w-[300px] mb-3">
              {SHIP_TYPES.map((ship) => {
                const unlocked = isShipUnlocked(ship);
                return (
                  <button
                    key={ship.id}
                    onClick={() => unlocked && setSelectedShip(ship)}
                    disabled={!unlocked}
                    className={`p-3 rounded-lg border-2 transition-all min-h-[60px] text-left
                              ${!unlocked ? "opacity-50 cursor-not-allowed border-border bg-card" :
                                selectedShip.id === ship.id 
                                  ? "border-primary bg-primary/20 shadow-[0_0_15px_rgba(0,255,242,0.3)]" 
                                  : "border-border bg-card hover:border-muted-foreground"}`}
                  >
                    <div className="flex items-center gap-3">
                      <div 
                        className="w-8 h-8 rounded-full flex items-center justify-center"
                        style={{ backgroundColor: ship.color + "33", border: `2px solid ${ship.color}` }}
                      >
                        {unlocked ? (
                          <svg width="16" height="16" viewBox="0 0 24 24" fill={ship.color}>
                            <path d="M12 2L8 12L12 22L16 12L12 2Z" />
                          </svg>
                        ) : (
                          <span className="text-xs">🔒</span>
                        )}
                      </div>
                      <div>
                        <p className="font-bold text-foreground text-sm" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                          {ship.name}
                        </p>
                        <p className="text-xs text-muted-foreground">
                          {unlocked ? ship.description : `Desbloquea con ${ship.unlockScore} XP`}
                        </p>
                      </div>
                    </div>
                    {unlocked && (
                      <div className="flex gap-3 mt-1 text-xs text-muted-foreground">
                        <span>HP:{ship.hp}</span>
                        <span>VEL:{ship.speed}</span>
                        <span>MIS:{ship.missiles}</span>
                      </div>
                    )}
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setScreen("selectSkin")}
              className="px-6 py-3 bg-secondary text-secondary-foreground rounded-lg mb-3 min-h-[48px] text-sm"
            >
              Elegir skin
            </button>

            <button
              onClick={startGame}
              className="px-8 py-4 bg-primary text-primary-foreground font-bold rounded-lg 
                       hover:scale-105 transition-transform active:scale-95 mb-2
                       shadow-[0_0_20px_rgba(0,255,242,0.5)] min-h-[52px]"
              style={{ fontFamily: "var(--font-pixel), monospace" }}
            >
              INICIAR MISION
            </button>

            <button
              onClick={() => setScreen("modeSelect")}
              className="text-muted-foreground hover:text-foreground transition-colors text-sm min-h-[44px] px-4"
            >
              Volver
            </button>
          </div>
        )}

        {/* Skin Selection Screen */}
        {screen === "selectSkin" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 rounded-lg p-4 overflow-y-auto">
            <h2 className="text-lg font-bold text-primary mb-3" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              SKINS - {selectedShip.name}
            </h2>

            <div className="flex flex-col gap-2 w-full max-w-[300px] mb-4">
              {selectedShip.skins.map((skin) => {
                const unlocked = isSkinUnlocked(skin);
                return (
                  <button
                    key={skin.id}
                    onClick={() => unlocked && setSelectedSkin(skin)}
                    disabled={!unlocked}
                    className={`p-3 rounded-lg border-2 transition-all min-h-[50px] text-left flex items-center gap-3
                              ${!unlocked ? "opacity-50 cursor-not-allowed border-border bg-card" :
                                selectedSkin.id === skin.id 
                                  ? "border-primary bg-primary/20" 
                                  : "border-border bg-card hover:border-muted-foreground"}`}
                  >
                    <div 
                      className="w-10 h-10 rounded-lg flex items-center justify-center"
                      style={{ backgroundColor: skin.secondaryColor, border: `2px solid ${skin.primaryColor}` }}
                    >
                      <svg width="20" height="20" viewBox="0 0 24 24" fill={skin.primaryColor}>
                        <path d="M12 2L8 12L12 22L16 12L12 2Z" />
                      </svg>
                    </div>
                    <div>
                      <p className="font-bold text-foreground text-sm">{skin.name}</p>
                      {!unlocked && (
                        <p className="text-xs text-muted-foreground">Requiere {skin.unlockScore} XP</p>
                      )}
                    </div>
                  </button>
                );
              })}
            </div>

            <button
              onClick={() => setScreen("selectShip")}
              className="text-muted-foreground hover:text-foreground transition-colors text-sm min-h-[44px] px-4"
            >
              Volver
            </button>
          </div>
        )}

        {/* Paused Screen */}
        {screen === "paused" && (
          <div className="absolute inset-0 flex flex-col items-center justify-center bg-background/95 rounded-lg">
            <h2 className="text-2xl font-bold text-primary mb-6" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              PAUSA
            </h2>

            <button
              onClick={() => setScreen("playing")}
              className="px-8 py-4 bg-primary text-primary-foreground font-bold rounded-lg 
                       hover:scale-105 transition-transform active:scale-95 mb-3 min-h-[52px]"
              style={{ fontFamily: "var(--font-pixel), monospace" }}
            >
              CONTINUAR
            </button>

            <button
              onClick={() => {
                stopMusic();
                setScreen("menu");
              }}
              className="px-6 py-3 bg-secondary text-secondary-foreground rounded-lg 
                       hover:scale-105 transition-transform active:scale-95 min-h-[48px]"
            >
              Menu Principal
            </button>
          </div>
        )}

        {/* Game Over Screen */}
        {screen === "gameOver" && (
          <div className="absolute inset-0 flex flex-col items-center bg-background/95 rounded-lg p-4 overflow-y-auto">
            <h2 className="text-xl font-bold text-destructive mt-4 mb-2" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              GAME OVER
            </h2>

            <p className="text-sm text-muted-foreground">Piloto: {username}</p>
            <p className="text-sm text-muted-foreground mb-2">Nave: {selectedShip.name}</p>

            <p className="text-3xl font-bold text-foreground">{displayScore.toLocaleString()}</p>
            <p className="text-muted-foreground text-sm mb-2">puntos</p>

            {displayScore >= displayHighScore && displayScore > 0 && (
              <p className="text-accent mb-2 animate-pulse text-sm" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                NUEVO RECORD!
              </p>
            )}

            <p className="text-sm text-muted-foreground mb-3">Nivel: {displayLevel}</p>

            <div className="flex gap-2 mb-3">
              <button
                onClick={startGame}
                className="px-6 py-3 bg-primary text-primary-foreground font-bold rounded-lg 
                         hover:scale-105 transition-transform active:scale-95 min-h-[48px] text-sm"
                style={{ fontFamily: "var(--font-pixel), monospace" }}
              >
                REINTENTAR
              </button>

              <button
                onClick={generateShareCode}
                className="px-4 py-3 bg-secondary text-secondary-foreground rounded-lg 
                         hover:scale-105 transition-transform active:scale-95 min-h-[48px] text-sm"
              >
                Compartir
              </button>
            </div>

            <button
              onClick={() => setScreen("selectShip")}
              className="text-muted-foreground hover:text-foreground text-sm min-h-[44px] mb-2"
            >
              Cambiar nave
            </button>

            <button
              onClick={() => setScreen("menu")}
              className="text-muted-foreground hover:text-foreground text-sm min-h-[44px] mb-3"
            >
              Menu Principal
            </button>

            {/* Credits */}
            <div className="border-t border-border pt-3 mt-2 text-center w-full">
              <p className="text-xs text-muted-foreground mb-1">- CREDITOS -</p>
              <p className="text-base text-primary font-bold" style={{ fontFamily: "var(--font-pixel), monospace" }}>
                Creador: Andres Pulido
              </p>
              <p className="text-xs text-muted-foreground mt-2">SPACE BLASTER v2.0</p>
            </div>
          </div>
        )}

        {/* Leaderboard Screen */}
        {screen === "leaderboard" && (
          <div className="absolute inset-0 flex flex-col items-center bg-background/95 rounded-lg p-4 overflow-y-auto">
            <h2 className="text-xl font-bold text-primary mb-4" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              RANKING
            </h2>

            {leaderboard.length === 0 ? (
              <p className="text-muted-foreground text-sm">Sin puntajes todavia</p>
            ) : (
              <div className="w-full max-w-[300px] space-y-2">
                {leaderboard.map((entry, index) => (
                  <div
                    key={index}
                    className={`p-2 rounded-lg border ${index === 0 ? "border-yellow-500 bg-yellow-500/10" : 
                      index === 1 ? "border-gray-400 bg-gray-400/10" :
                      index === 2 ? "border-orange-600 bg-orange-600/10" : "border-border bg-card"}`}
                  >
                    <div className="flex justify-between items-center">
                      <span className="font-bold text-foreground">#{index + 1} {entry.name}</span>
                      <span className="text-primary font-bold">{entry.score.toLocaleString()}</span>
                    </div>
                    <div className="flex justify-between text-xs text-muted-foreground">
                      <span>{entry.ship} - Lvl {entry.level}</span>
                      <span>{entry.date}</span>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <button
              onClick={() => setScreen("menu")}
              className="mt-4 text-muted-foreground hover:text-foreground transition-colors text-sm min-h-[44px] px-4"
            >
              Volver
            </button>
          </div>
        )}

        {/* Achievements Screen */}
        {screen === "achievements" && (
          <div className="absolute inset-0 flex flex-col items-center bg-background/95 rounded-lg p-4 overflow-y-auto">
            <h2 className="text-xl font-bold text-primary mb-4" style={{ fontFamily: "var(--font-pixel), monospace" }}>
              LOGROS
            </h2>

            <div className="w-full max-w-[300px] space-y-2">
              {ACHIEVEMENTS.map((achievement) => {
                const unlocked = unlockedAchievements.includes(achievement.id);
                return (
                  <div
                    key={achievement.id}
                    className={`p-3 rounded-lg border ${unlocked ? "border-primary bg-primary/10" : "border-border bg-card opacity-60"}`}
                  >
                    <div className="flex items-center gap-3">
                      <div className={`w-10 h-10 rounded-full flex items-center justify-center text-lg font-bold ${unlocked ? "bg-primary text-primary-foreground" : "bg-muted text-muted-foreground"}`}>
                        {achievement.icon}
                      </div>
                      <div>
                        <p className="font-bold text-foreground text-sm">{achievement.name}</p>
                        <p className="text-xs text-muted-foreground">{achievement.description}</p>
                      </div>
                    </div>
                  </div>
                );
              })}
            </div>

            <p className="text-sm text-muted-foreground mt-4">
              {unlockedAchievements.length} / {ACHIEVEMENTS.length} desbloqueados
            </p>

            <button
              onClick={() => setScreen("menu")}
              className="mt-4 text-muted-foreground hover:text-foreground transition-colors text-sm min-h-[44px] px-4"
            >
              Volver
            </button>
          </div>
        )}
      </div>

      {/* Mobile controls hint */}
      {screen === "playing" && (
        <p className="text-xs text-muted-foreground mt-2 md:hidden">
          Toca y arrastra para mover. Doble tap para dash.
        </p>
      )}
    </div>
  );
}
