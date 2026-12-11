import { drawMiniStar, drawSpaceHelmetOnCanvas } from './avatar';
import { getCircuitById } from './circuits';
import { soundEngine } from './sound';
import {
  CircuitConfig,
  CircuitId,
  GameScreen,
  HudSnapshot,
  PowerUpType,
  RaceSummary,
  SpeedMode,
} from './types';

type EntityKind =
  | 'coin'
  | 'starbit'
  | 'question_box'
  | 'launch_ramp'
  | 'goomba'
  | 'koopa'
  | 'boo'
  | 'bullet_bill'
  | 'boss_hazard';

interface TrackEntity {
  id: number;
  kind: EntityKind;
  laneX: number; // -0.88 .. 0.88
  dist: number; // world distance along track
  vx: number; // lateral speed (for goombas / koopas / boos)
  vz: number; // forward/backward relative speed (bullet bill moves toward player!)
  color: string;
  phase: number;
  collected: boolean;
  zapped: boolean;
  zapVx: number;
  zapVy: number;
  zapTime: number;
}

interface StarShellProjectile {
  id: number;
  laneX: number;
  dist: number;
  speed: number;
  spin: number;
  active: boolean;
}

interface RivalKart {
  id: string;
  name: string;
  color: string;
  trim: string;
  laneX: number;
  targetLaneX: number;
  dist: number;
  baseSpeedFactor: number;
  phase: number;
}

interface Particle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  size: number;
  color: string;
  life: number;
  maxLife: number;
  shape: 'circle' | 'star' | 'ring';
}

interface StarBg {
  x: number;
  y: number;
  r: number;
  phase: number;
  speed: number;
  color: string;
}

interface ShootingComet {
  x: number;
  y: number;
  vx: number;
  vy: number;
  life: number;
}

const STARBIT_COLORS = ['#f472b6', '#facc15', '#38bdf8', '#4ade80', '#fb923c', '#c084fc'];

const CHEERS_COIN = [
  '¡Genial, Esteban!',
  '¡Qué crack, Esteban!',
  '¡Súper piloto, Esteban!',
];

const CHEERS_JUMP = [
  '¡¡A VOLAR, ESTEBAN!!',
  '¡¡SÚPER SALTO, ESTEBAN!!',
  '¡¡HASTA LAS ESTRELLAS, ESTEBAN!!',
];

const CHEERS_TURBO = [
  '¡¡TURBO ESTELAR, ESTEBAN!!',
  '¡¡A TODA VELOCIDAD, ESTEBAN!!',
];

const CHEERS_STAR = [
  '¡¡ESTRELLA ARCOÍRIS!! ¡INVENCIBLE, ESTEBAN!',
  '¡¡NADIE PARA A ESTEBAN!!',
];

export class GalaxyKartEngine {
  private canvas: HTMLCanvasElement;
  private ctx: CanvasRenderingContext2D;
  private rafId: number | null = null;
  private lastTimestamp = 0;

  private screen: GameScreen = 'TITLE';
  private circuit: CircuitConfig = getCircuitById('rainbow');
  private speedMode: SpeedMode = 'easy';
  private avatarImg: HTMLImageElement | null = null;

  // Callbacks to React UI
  private onHudUpdate: (snapshot: HudSnapshot) => void;
  private onFinish: (summary: RaceSummary) => void;

  // Controls
  private input = {
    left: false,
    right: false,
    up: false,
    down: false,
  };

  // Race state
  private time = 0;
  private raceElapsed = 0;
  private countdownTimer = 0;
  private lastCountdownShown = 4;

  // Player kart state
  private playerX = 0; // -0.88 .. 0.88
  private playerVx = 0;
  private playerTilt = 0;
  private playerDist = 0;
  private playerSpeed = 0;
  private currentLap = 1;
  private coins = 0;
  private starBits = 0;
  private villainsZapped = 0;

  // Effects & Power-ups
  private heldPowerUp: PowerUpType | null = null;
  private rouletteTimer = 0;
  private rouletteResult: PowerUpType | null = null;
  private turboLeft = 0;
  private starLeft = 0;
  private flyTimer = 0;
  private flyDuration = 2.05;
  private spinTimer = 0;
  private invulnTimer = 0;
  private cameraShake = 0;

  // Encouragement message
  private cheerMessage: string | null = null;
  private cheerTimer = 0;

  // Bullet Bill warning
  private bulletWarning: { lane: number; timeLeft: number; spawned: boolean } | null = null;
  private nextBulletDist = 420;

  // Boss Bowser Jr.
  private bossActive = false;
  private bossDefeated = false;
  private bossHp = 2;
  private bossMaxHp = 2;
  private bossLaneX = 0;
  private bossTargetX = 0;
  private bossDropTimer = 2.0;
  private bossHitFlash = 0;
  private bossFlyOffTimer = 0;

  // Track entities
  private nextEntityId = 1;
  private entities: TrackEntity[] = [];
  private shells: StarShellProjectile[] = [];
  private rivals: RivalKart[] = [];
  private particles: Particle[] = [];
  private stars: StarBg[] = [];
  private comets: ShootingComet[] = [];

  private nextSpawnDist = 80;
  private lastHudPush = 0;
  private lastPosition = 4;
  private titleScroll = 0;

  constructor(
    canvas: HTMLCanvasElement,
    onHudUpdate: (snapshot: HudSnapshot) => void,
    onFinish: (summary: RaceSummary) => void
  ) {
    this.canvas = canvas;
    const context = canvas.getContext('2d');
    if (!context) {
      throw new Error('Could not acquire 2D canvas context');
    }
    this.ctx = context;
    this.onHudUpdate = onHudUpdate;
    this.onFinish = onFinish;

    this.initStarfield();
    this.resize();
    this.startLoop();
  }

  private initStarfield() {
    this.stars = [];
    const colors = ['#ffffff', '#fef08a', '#bae6fd', '#fbcfe8', '#ddd6fe'];
    for (let i = 0; i < 95; i++) {
      this.stars.push({
        x: Math.random(),
        y: Math.random() * 0.44,
        r: 0.9 + Math.random() * 2.1,
        phase: Math.random() * Math.PI * 2,
        speed: 1.5 + Math.random() * 3.5,
        color: colors[i % colors.length],
      });
    }
  }

  public setAvatarImage(img: HTMLImageElement | null) {
    this.avatarImg = img;
  }

  public setPreviewCircuit(circuitId: CircuitId) {
    this.circuit = getCircuitById(circuitId);
  }

  public setControl(key: 'left' | 'right' | 'up' | 'down', active: boolean) {
    this.input[key] = active;
  }

  public resize() {
    const parent = this.canvas.parentElement;
    if (!parent) return;
    const dpr = Math.min(window.devicePixelRatio || 1, 2);
    const w = parent.clientWidth || window.innerWidth;
    const h = parent.clientHeight || window.innerHeight;
    this.canvas.width = Math.max(1, Math.floor(w * dpr));
    this.canvas.height = Math.max(1, Math.floor(h * dpr));
    this.ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  }

  public startRace(circuitId: CircuitId, speedMode: SpeedMode) {
    soundEngine.unlock();
    this.circuit = getCircuitById(circuitId);
    this.speedMode = speedMode;
    this.screen = 'COUNTDOWN';
    this.countdownTimer = 3.2;
    this.lastCountdownShown = 4;
    this.raceElapsed = 0;

    // Reset player
    this.playerX = 0;
    this.playerVx = 0;
    this.playerTilt = 0;
    this.playerDist = 0;
    this.playerSpeed = 0;
    this.currentLap = 1;
    this.coins = 0;
    this.starBits = 0;
    this.villainsZapped = 0;

    this.heldPowerUp = null;
    this.rouletteTimer = 0;
    this.rouletteResult = null;
    this.turboLeft = 0;
    this.starLeft = 0;
    this.flyTimer = 0;
    this.spinTimer = 0;
    this.invulnTimer = 0;
    this.cameraShake = 0;

    this.cheerMessage = '¡Prepárate, Esteban!';
    this.cheerTimer = 2.0;

    this.bulletWarning = null;
    this.nextBulletDist = speedMode === 'easy' ? 460 : 340;

    // Boss reset
    this.bossActive = false;
    this.bossDefeated = false;
    this.bossMaxHp = this.circuit.bossHitsRequired;
    this.bossHp = this.bossMaxHp;
    this.bossLaneX = 0;
    this.bossTargetX = 0;
    this.bossDropTimer = 1.8;
    this.bossHitFlash = 0;
    this.bossFlyOffTimer = 0;

    // Entities & rivals
    this.entities = [];
    this.shells = [];
    this.particles = [];
    this.nextSpawnDist = 65;

    this.rivals = [
      {
        id: 'luma',
        name: 'Destello',
        color: '#facc15',
        trim: '#fef08a',
        laneX: -0.45,
        targetLaneX: -0.45,
        dist: 18,
        baseSpeedFactor: speedMode === 'easy' ? 0.87 : 0.94,
        phase: 0,
      },
      {
        id: 'toad',
        name: 'Toad Espacial',
        color: '#ef4444',
        trim: '#ffffff',
        laneX: 0.45,
        targetLaneX: 0.45,
        dist: 34,
        baseSpeedFactor: speedMode === 'easy' ? 0.9 : 0.97,
        phase: 2.1,
      },
      {
        id: 'yoshi',
        name: 'Yoshi Cósmico',
        color: '#22c55e',
        trim: '#86efac',
        laneX: 0.05,
        targetLaneX: -0.2,
        dist: 48,
        baseSpeedFactor: speedMode === 'easy' ? 0.93 : 1.0,
        phase: 4.2,
      },
    ];
    this.lastPosition = 4;

    // Pre-populate opening track stretch so track looks rich right at countdown!
    this.populateAhead(this.playerDist + 320);

    soundEngine.stopMusic();
    this.pushHud(true);
  }

  public pause() {
    if (this.screen === 'PLAYING') {
      this.screen = 'PAUSED';
      soundEngine.stopMusic();
      this.pushHud(true);
    }
  }

  public resume() {
    if (this.screen === 'PAUSED') {
      this.screen = 'PLAYING';
      soundEngine.startMusic(this.starLeft > 0 ? 'star' : 'race', this.circuit.id);
      this.pushHud(true);
    }
  }

  public goToTitle() {
    this.screen = 'TITLE';
    soundEngine.stopMusic();
    this.input = { left: false, right: false, up: false, down: false };
    this.pushHud(true);
  }

  public usePowerUp() {
    if (this.screen !== 'PLAYING') return;
    if (this.rouletteTimer > 0) return;
    if (!this.heldPowerUp) return;

    const power = this.heldPowerUp;
    this.heldPowerUp = null;

    if (power === 'mushroom') {
      this.turboLeft = 3.2;
      this.cameraShake = 0.25;
      soundEngine.playTurbo();
      this.showCheer(CHEERS_TURBO[Math.floor(Math.random() * CHEERS_TURBO.length)], 1.9);
      this.spawnKartBurst('#fb923c', 18);
    } else if (power === 'star') {
      this.starLeft = 6.5;
      this.invulnTimer = 6.5;
      this.spinTimer = 0;
      soundEngine.playLaunchStar();
      soundEngine.startMusic('star', this.circuit.id);
      this.showCheer(CHEERS_STAR[Math.floor(Math.random() * CHEERS_STAR.length)], 2.2);
      this.spawnKartBurst('#facc15', 24);
    } else if (power === 'shell') {
      soundEngine.playShellShoot();
      this.shells.push({
        id: this.nextEntityId++,
        laneX: this.playerX,
        dist: this.playerDist + 14,
        speed: this.getBaseCruiseSpeed() * 2.55,
        spin: 0,
        active: true,
      });
      this.showCheer('¡Caparazón Estelar lanzado, Esteban!', 1.5);
      this.spawnKartBurst('#38bdf8', 14);
    }

    this.pushHud(true);
  }

  private showCheer(msg: string, duration = 1.7) {
    this.cheerMessage = msg;
    this.cheerTimer = duration;
  }

  private getBaseCruiseSpeed(): number {
    // Units of track distance per second
    const modeBase = this.speedMode === 'easy' ? 48 : 66;
    const coinBonus = Math.min(this.coins, 20) * 0.22;
    return modeBase + coinBonus;
  }

  private startLoop() {
    this.lastTimestamp = performance.now();
    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0.001, (now - this.lastTimestamp) / 1000));
      this.lastTimestamp = now;
      this.update(dt);
      this.render();
      this.rafId = window.requestAnimationFrame(tick);
    };
    this.rafId = window.requestAnimationFrame(tick);
  }

  public destroy() {
    if (this.rafId !== null) {
      window.cancelAnimationFrame(this.rafId);
      this.rafId = null;
    }
    soundEngine.stopMusic();
  }

  private update(dt: number) {
    this.time += dt;

    // Periodic shooting comets in sky
    if (Math.random() < dt * 0.45 && this.comets.length < 3) {
      this.comets.push({
        x: Math.random() * 0.8 + 0.1,
        y: Math.random() * 0.22 + 0.04,
        vx: (Math.random() > 0.5 ? 1 : -1) * (0.28 + Math.random() * 0.25),
        vy: 0.08 + Math.random() * 0.08,
        life: 1.0,
      });
    }
    for (let i = this.comets.length - 1; i >= 0; i--) {
      const c = this.comets[i];
      c.x += c.vx * dt;
      c.y += c.vy * dt;
      c.life -= dt * 0.9;
      if (c.life <= 0) this.comets.splice(i, 1);
    }

    if (this.screen === 'TITLE' || this.screen === 'PODIUM') {
      this.titleScroll += dt * 36;
      return;
    }

    if (this.screen === 'PAUSED') {
      return;
    }

    // Countdown before green light
    if (this.screen === 'COUNTDOWN') {
      this.countdownTimer -= dt;
      const shown = Math.ceil(this.countdownTimer);
      if (shown !== this.lastCountdownShown && shown >= 1 && shown <= 3) {
        this.lastCountdownShown = shown;
        soundEngine.playCountdown(false);
        this.pushHud(true);
      }
      if (this.countdownTimer <= 0) {
        this.screen = 'PLAYING';
        this.lastCountdownShown = 0;
        soundEngine.playCountdown(true);
        soundEngine.startMusic('race', this.circuit.id);
        this.showCheer('¡¡¡VAMOS, ESTEBAN!!!', 1.8);
        this.turboLeft = 0.8; // Mini launch boost!
        this.pushHud(true);
      }
      return;
    }

    // Active race update
    this.raceElapsed += dt;

    if (this.cheerTimer > 0) {
      this.cheerTimer -= dt;
      if (this.cheerTimer <= 0) {
        this.cheerMessage = null;
      }
    }

    if (this.cameraShake > 0) {
      this.cameraShake = Math.max(0, this.cameraShake - dt);
    }

    if (this.invulnTimer > 0) {
      this.invulnTimer = Math.max(0, this.invulnTimer - dt);
    }

    if (this.spinTimer > 0) {
      this.spinTimer = Math.max(0, this.spinTimer - dt);
    }

    if (this.turboLeft > 0) {
      this.turboLeft = Math.max(0, this.turboLeft - dt);
    }

    if (this.starLeft > 0) {
      const prevStar = this.starLeft;
      this.starLeft = Math.max(0, this.starLeft - dt);
      if (prevStar > 0 && this.starLeft === 0) {
        soundEngine.startMusic('race', this.circuit.id);
      }
    }

    if (this.flyTimer > 0) {
      this.flyTimer = Math.max(0, this.flyTimer - dt);
    }

    // Power-up roulette animation
    if (this.rouletteTimer > 0) {
      this.rouletteTimer -= dt;
      if (this.rouletteTimer <= 0) {
        this.rouletteTimer = 0;
        this.heldPowerUp = this.rouletteResult;
        this.rouletteResult = null;
        soundEngine.playPowerReady();
        this.pushHud(true);
      }
    }

    // Steering (smooth, forgiving, super responsive for a 6-year-old)
    const steerDir = (this.input.right ? 1 : 0) - (this.input.left ? 1 : 0);
    const steerAccel = this.speedMode === 'easy' ? 6.5 : 7.6;
    const maxLatSpeed = this.speedMode === 'easy' ? 1.38 : 1.62;

    if (steerDir !== 0) {
      this.playerVx += steerDir * steerAccel * dt;
      this.playerVx = Math.max(-maxLatSpeed, Math.min(maxLatSpeed, this.playerVx));
    } else {
      // Snappy return to straight driving so kids don't slide endlessly
      this.playerVx *= Math.pow(0.0012, dt);
      if (Math.abs(this.playerVx) < 0.02) this.playerVx = 0;
    }

    this.playerX += this.playerVx * dt;

    // Gentle cosmic guardrails (never fall into void!)
    const maxLane = 0.85;
    if (this.playerX < -maxLane) {
      this.playerX = -maxLane;
      this.playerVx = Math.max(0, -this.playerVx * 0.25);
    } else if (this.playerX > maxLane) {
      this.playerX = maxLane;
      this.playerVx = Math.min(0, -this.playerVx * 0.25);
    }

    this.playerTilt += (steerDir * 0.22 - this.playerTilt) * Math.min(1, dt * 11);

    // Speed calculation (auto-accelerate + optional up/down)
    let targetSpeed = this.getBaseCruiseSpeed();
    if (this.input.up) targetSpeed *= 1.12;
    if (this.input.down) targetSpeed *= 0.7;
    if (this.turboLeft > 0) targetSpeed *= 1.52;
    if (this.starLeft > 0) targetSpeed *= 1.34;
    if (this.flyTimer > 0) targetSpeed *= 1.48;
    if (this.spinTimer > 0) targetSpeed *= 0.56;

    this.playerSpeed += (targetSpeed - this.playerSpeed) * Math.min(1, dt * 5.2);
    this.playerDist += this.playerSpeed * dt;

    // Lap tracking
    const lapLength = this.circuit.totalDistance / this.circuit.laps;
    const newLap = Math.min(this.circuit.laps, Math.floor(this.playerDist / lapLength) + 1);
    if (newLap > this.currentLap) {
      this.currentLap = newLap;
      soundEngine.playLapComplete();
      if (this.currentLap === this.circuit.laps) {
        this.showCheer('¡¡ÚLTIMA VUELTA, ESTEBAN!! ¡TÚ PUEDES!', 2.5);
      } else {
        this.showCheer(`¡Vuelta ${this.currentLap}! ¡Sigue así, Esteban!`, 2.0);
      }
      this.spawnKartBurst('#facc15', 22);
    }

    // Spawn upcoming track items/villains
    this.populateAhead(this.playerDist + 340);

    // Bullet Bill warning + spawn system
    const progress = this.playerDist / this.circuit.totalDistance;
    if (
      !this.bulletWarning &&
      this.playerDist >= this.nextBulletDist &&
      progress < 0.93
    ) {
      // Pick a lane near Esteban (but fair!)
      const warnLane = Math.max(-0.7, Math.min(0.7, this.playerX + (Math.random() - 0.5) * 0.5));
      this.bulletWarning = {
        lane: warnLane,
        timeLeft: this.speedMode === 'easy' ? 1.85 : 1.25,
        spawned: false,
      };
      soundEngine.playWarningBeep();
      this.nextBulletDist = this.playerDist + (this.speedMode === 'easy' ? 430 : 300);
    }

    if (this.bulletWarning) {
      this.bulletWarning.timeLeft -= dt;
      if (this.bulletWarning.timeLeft <= 0) {
        const lane = this.bulletWarning.lane;
        this.entities.push({
          id: this.nextEntityId++,
          kind: 'bullet_bill',
          laneX: lane,
          dist: this.playerDist + 230,
          vx: 0,
          vz: -(this.speedMode === 'easy' ? 42 : 60),
          color: '#1e293b',
          phase: 0,
          collected: false,
          zapped: false,
          zapVx: 0,
          zapVy: 0,
          zapTime: 0,
        });
        this.bulletWarning = null;
      }
    }

    // Bowser Jr. boss logic
    const bossStartProgress = this.circuit.id === 'bowser' ? 0.48 : 0.68;
    if (!this.bossActive && !this.bossDefeated && progress >= bossStartProgress && progress < 0.95) {
      this.bossActive = true;
      this.bossLaneX = 0;
      this.bossTargetX = 0.45;
      this.bossDropTimer = 1.6;
      this.showCheer('¡Cuidado, Esteban! ¡Apareció Bowser Jr.!', 2.5);
      soundEngine.playWarningBeep();
    }

    if (this.bossActive) {
      if (this.bossHitFlash > 0) this.bossHitFlash = Math.max(0, this.bossHitFlash - dt);

      if (this.bossDefeated) {
        this.bossFlyOffTimer += dt;
        if (this.bossFlyOffTimer > 2.2) {
          this.bossActive = false;
        }
      } else {
        // Glide smoothly left and right in front of Esteban
        this.bossLaneX += (this.bossTargetX - this.bossLaneX) * Math.min(1, dt * 2.2);
        if (Math.abs(this.bossLaneX - this.bossTargetX) < 0.08) {
          this.bossTargetX = (Math.random() * 1.3 - 0.65);
        }

        this.bossDropTimer -= dt;
        if (this.bossDropTimer <= 0 && progress < 0.95) {
          this.bossDropTimer = this.speedMode === 'easy' ? 2.35 : 1.55;
          this.entities.push({
            id: this.nextEntityId++,
            kind: 'boss_hazard',
            laneX: this.bossLaneX,
            dist: this.playerDist + 95,
            vx: 0,
            vz: 0,
            color: '#f97316',
            phase: Math.random() * Math.PI * 2,
            collected: false,
            zapped: false,
            zapVx: 0,
            zapVy: 0,
            zapTime: 0,
          });
        }

        // If Esteban has Rainbow Star and passes near boss lane, he can ram Bowser Jr.!
        if (this.starLeft > 0 && Math.abs(this.playerX - this.bossLaneX) < 0.25 && this.bossHitFlash <= 0) {
          this.damageBoss();
        }
      }
    }

    // Update Rivals
    const baseCruise = this.getBaseCruiseSpeed();
    for (const r of this.rivals) {
      r.phase += dt * 1.4;
      // Gentle smart pacing so rivals stay excitingly close without frustrating a 6-year-old
      const gap = r.dist - this.playerDist;
      let speedMul = r.baseSpeedFactor;
      if (gap > 95) speedMul *= 0.84;
      if (gap < -80) speedMul *= 1.12;
      // In easy mode, slightly slow rivals on final stretch so Esteban gets a heroic finish!
      if (this.speedMode === 'easy' && progress > 0.82 && gap > 0) {
        speedMul *= 0.86;
      }

      r.dist += baseCruise * speedMul * dt;
      if (Math.random() < dt * 0.7) {
        r.targetLaneX = Math.max(-0.72, Math.min(0.72, (Math.random() - 0.5) * 1.4));
      }
      r.laneX += (r.targetLaneX - r.laneX) * Math.min(1, dt * 1.6);
    }

    const pos = this.computePosition();
    if (pos < this.lastPosition && this.raceElapsed > 2.5) {
      if (pos === 1) {
        this.showCheer('¡¡PRIMERO!! ¡¡ESTEBAN VA EN CABEZA!!', 2.0);
      } else {
        this.showCheer('¡Qué adelantamiento, Esteban!', 1.4);
      }
    }
    this.lastPosition = pos;

    // Update Star Shells
    for (let i = this.shells.length - 1; i >= 0; i--) {
      const sh = this.shells[i];
      sh.dist += sh.speed * dt;
      sh.spin += dt * 18;

      // Gentle auto-homing toward nearest enemy ahead or Bowser Jr.
      let targetX: number | null = null;
      let nearestDelta = 170;

      if (this.bossActive && !this.bossDefeated) {
        const bossDist = this.playerDist + 95;
        const dBoss = bossDist - sh.dist;
        if (dBoss > -10 && dBoss < 130) {
          targetX = this.bossLaneX;
          nearestDelta = dBoss;
          if (Math.abs(dBoss) < 15 && Math.abs(sh.laneX - this.bossLaneX) < 0.36) {
            sh.active = false;
            this.damageBoss();
          }
        }
      }

      if (sh.active) {
        for (const e of this.entities) {
          if (e.zapped || e.collected) continue;
          if (!this.isEnemy(e.kind)) continue;
          const d = e.dist - sh.dist;
          if (d > -8 && d < nearestDelta) {
            nearestDelta = d;
            targetX = e.laneX;
          }
          if (Math.abs(e.dist - sh.dist) < 14 && Math.abs(e.laneX - sh.laneX) < 0.32) {
            this.zapEntity(e);
            sh.active = false;
            break;
          }
        }
      }

      if (targetX !== null) {
        sh.laneX += (targetX - sh.laneX) * Math.min(1, dt * 7.5);
      }

      if (!sh.active || sh.dist > this.playerDist + 320) {
        this.shells.splice(i, 1);
      }
    }

    // Update Entities & Collisions
    for (let i = this.entities.length - 1; i >= 0; i--) {
      const e = this.entities[i];
      e.phase += dt * 4.5;

      if (e.zapped) {
        e.zapTime += dt;
        e.laneX += e.zapVx * dt;
        if (e.zapTime > 0.9) {
          this.entities.splice(i, 1);
        }
        continue;
      }

      // Entity movement
      if (e.vx !== 0) {
        e.laneX += e.vx * dt;
        if (e.laneX < -0.78 || e.laneX > 0.78) {
          e.vx = -e.vx;
          e.laneX = Math.max(-0.78, Math.min(0.78, e.laneX));
        }
      }
      if (e.vz !== 0) {
        e.dist += e.vz * dt;
      }

      // Check collision with Esteban's kart
      const relDist = e.dist - this.playerDist;
      const laneDiff = Math.abs(e.laneX - this.playerX);

      if (!e.collected && relDist > -9 && relDist < 12) {
        const hitWidth =
          e.kind === 'launch_ramp'
            ? 0.36
            : e.kind === 'coin' || e.kind === 'starbit'
            ? 0.28
            : e.kind === 'question_box'
            ? 0.3
            : 0.21;

        if (laneDiff < hitWidth) {
          this.handleEntityCollision(e);
        }
      }

      if (e.collected || e.dist < this.playerDist - 25) {
        this.entities.splice(i, 1);
      }
    }

    // Update Particles
    for (let i = this.particles.length - 1; i >= 0; i--) {
      const p = this.particles[i];
      p.life -= dt;
      p.x += p.vx * dt;
      p.y += p.vy * dt;
      p.vy += 120 * dt;
      if (p.life <= 0) this.particles.splice(i, 1);
    }

    // Check Finish Line!
    if (this.playerDist >= this.circuit.totalDistance) {
      this.finishRace();
      return;
    }

    // Throttled HUD sync to React (~20Hz)
    if (this.time - this.lastHudPush > 0.05) {
      this.pushHud(false);
    }
  }

  private isEnemy(kind: EntityKind): boolean {
    return (
      kind === 'goomba' ||
      kind === 'koopa' ||
      kind === 'boo' ||
      kind === 'bullet_bill' ||
      kind === 'boss_hazard'
    );
  }

  private handleEntityCollision(e: TrackEntity) {
    if (e.kind === 'coin') {
      e.collected = true;
      this.coins++;
      soundEngine.playCoin();
      this.spawnKartBurst('#facc15', 7);
      if (this.coins > 0 && this.coins % 15 === 0) {
        this.showCheer(CHEERS_COIN[Math.floor(Math.random() * CHEERS_COIN.length)], 1.5);
      }
      return;
    }

    if (e.kind === 'starbit') {
      e.collected = true;
      this.starBits++;
      soundEngine.playStarBit();
      this.spawnKartBurst(e.color, 8);
      return;
    }

    if (e.kind === 'launch_ramp') {
      if (this.flyTimer <= 0.1) {
        this.flyTimer = this.flyDuration;
        soundEngine.playLaunchStar();
        this.showCheer(CHEERS_JUMP[Math.floor(Math.random() * CHEERS_JUMP.length)], 1.9);
        this.spawnKartBurst('#38bdf8', 22);
        // Bonus star bits for taking the ramp!
        this.starBits += 3;
      }
      return;
    }

    if (e.kind === 'question_box') {
      e.collected = true;
      soundEngine.playQuestionBox();
      this.spawnKartBurst('#facc15', 14);
      if (!this.heldPowerUp && this.rouletteTimer <= 0) {
        // Weight Star Shell higher during Bowser Jr. boss fight so Esteban can zap him!
        const pool: PowerUpType[] =
          this.bossActive && !this.bossDefeated
            ? ['shell', 'shell', 'star', 'mushroom']
            : ['mushroom', 'star', 'shell'];
        this.rouletteResult = pool[Math.floor(Math.random() * pool.length)];
        this.rouletteTimer = 0.58;
        this.pushHud(true);
      } else {
        // Already holding a power? Give bonus coins!
        this.coins += 3;
      }
      return;
    }

    // Enemies!
    if (this.isEnemy(e.kind)) {
      // Flying over ground enemies keeps Esteban completely safe!
      if (this.flyTimer > 0.18 && e.kind !== 'boo') {
        return;
      }

      // Invincible with Rainbow Star!
      if (this.starLeft > 0) {
        this.zapEntity(e);
        return;
      }

      // Brief grace invulnerability after a previous bump
      if (this.invulnTimer > 0) {
        return;
      }

      // Comical gentle bump for 6-year-old
      e.collected = true;
      this.spinTimer = 0.85;
      this.invulnTimer = 2.0;
      this.cameraShake = 0.3;
      soundEngine.playBump();
      this.spawnKartBurst('#fb7185', 14);
      this.showCheer('¡Ups! ¡Sigue adelante, Esteban!', 1.5);
    }
  }

  private zapEntity(e: TrackEntity) {
    if (e.zapped) return;
    e.zapped = true;
    e.zapTime = 0;
    e.zapVx = (Math.random() > 0.5 ? 1 : -1) * (1.8 + Math.random() * 1.2);
    e.zapVy = -260;
    this.villainsZapped++;
    this.starBits += 2;
    soundEngine.playEnemyZap();
    this.spawnKartBurst('#facc15', 16);
    this.showCheer('¡Toma ya, Esteban! ¡Bien hecho!', 1.4);
  }

  private damageBoss() {
    this.bossHp = Math.max(0, this.bossHp - 1);
    this.bossHitFlash = 0.7;
    this.cameraShake = 0.35;
    soundEngine.playBossHit();
    this.spawnKartBurst('#fb923c', 26);

    if (this.bossHp <= 0) {
      this.bossDefeated = true;
      this.bossFlyOffTimer = 0;
      this.villainsZapped += 3;
      this.coins += 10;
      this.starBits += 10;
      soundEngine.playLapComplete();
      this.showCheer('¡¡ESTEBAN VENCIÓ A BOWSER JR.!! ¡¡CAMPEÓN!!', 2.8);
    } else {
      this.showCheer('¡GOLPE DIRECTO A BOWSER JR., ESTEBAN!', 1.9);
    }
    this.pushHud(true);
  }

  private populateAhead(targetDist: number) {
    const endSafeDist = this.circuit.totalDistance - 85;
    while (this.nextSpawnDist < targetDist && this.nextSpawnDist < endSafeDist) {
      const d = this.nextSpawnDist;
      const roll = Math.random();

      if (roll < 0.24) {
        // Arc of 4 shiny coins
        const startLane = (Math.random() - 0.5) * 1.1;
        const curveDir = startLane > 0 ? -0.14 : 0.14;
        for (let k = 0; k < 4; k++) {
          this.entities.push({
            id: this.nextEntityId++,
            kind: 'coin',
            laneX: Math.max(-0.76, Math.min(0.76, startLane + k * curveDir)),
            dist: d + k * 14,
            vx: 0,
            vz: 0,
            color: '#facc15',
            phase: k * 0.6,
            collected: false,
            zapped: false,
            zapVx: 0,
            zapVy: 0,
            zapTime: 0,
          });
        }
        this.nextSpawnDist += 64;
      } else if (roll < 0.44) {
        // Colorful Super Mario Galaxy Star Bits cluster
        const lane = (Math.random() - 0.5) * 1.25;
        for (let k = 0; k < 3; k++) {
          this.entities.push({
            id: this.nextEntityId++,
            kind: 'starbit',
            laneX: Math.max(-0.78, Math.min(0.78, lane + (k - 1) * 0.22)),
            dist: d + k * 12,
            vx: 0,
            vz: 0,
            color: STARBIT_COLORS[Math.floor(Math.random() * STARBIT_COLORS.length)],
            phase: k * 0.9,
            collected: false,
            zapped: false,
            zapVx: 0,
            zapVy: 0,
            zapTime: 0,
          });
        }
        this.nextSpawnDist += 56;
      } else if (roll < 0.62) {
        // Row of 2-3 glowing Question Boxes ("?")
        const lanes = [-0.52, 0, 0.52];
        for (const l of lanes) {
          this.entities.push({
            id: this.nextEntityId++,
            kind: 'question_box',
            laneX: l,
            dist: d,
            vx: 0,
            vz: 0,
            color: '#fbbf24',
            phase: l * 2,
            collected: false,
            zapped: false,
            zapVx: 0,
            zapVy: 0,
            zapTime: 0,
          });
        }
        this.nextSpawnDist += 78;
      } else if (roll < 0.74) {
        // Launch Star Ramp!
        const rampLane = (Math.random() - 0.5) * 0.9;
        this.entities.push({
          id: this.nextEntityId++,
          kind: 'launch_ramp',
          laneX: rampLane,
          dist: d,
          vx: 0,
          vz: 0,
          color: '#38bdf8',
          phase: 0,
          collected: false,
          zapped: false,
          zapVx: 0,
          zapVy: 0,
          zapTime: 0,
        });
        // Add an enemy right past the ramp so flying over it feels awesome!
        this.entities.push({
          id: this.nextEntityId++,
          kind: 'goomba',
          laneX: rampLane,
          dist: d + 34,
          vx: 0.16,
          vz: 0,
          color: '#a16207',
          phase: 0,
          collected: false,
          zapped: false,
          zapVx: 0,
          zapVy: 0,
          zapTime: 0,
        });
        this.nextSpawnDist += 88;
      } else {
        // Classic Mario Villain: Goomba Espacial, Koopa, or Boo!
        const vRoll = Math.random();
        const kind: EntityKind = vRoll < 0.4 ? 'goomba' : vRoll < 0.74 ? 'koopa' : 'boo';
        const lane = (Math.random() - 0.5) * 1.3;
        const latSpeed =
          kind === 'goomba'
            ? (this.speedMode === 'easy' ? 0.18 : 0.28)
            : kind === 'koopa'
            ? (this.speedMode === 'easy' ? 0.24 : 0.36)
            : (this.speedMode === 'easy' ? 0.15 : 0.24);

        this.entities.push({
          id: this.nextEntityId++,
          kind,
          laneX: lane,
          dist: d,
          vx: (Math.random() > 0.5 ? 1 : -1) * latSpeed,
          vz: 0,
          color: kind === 'koopa' ? (Math.random() > 0.5 ? '#22c55e' : '#ef4444') : '#a16207',
          phase: Math.random() * Math.PI * 2,
          collected: false,
          zapped: false,
          zapVx: 0,
          zapVy: 0,
          zapTime: 0,
        });

        // Pair with a friendly coin line on the opposite side to guide steering!
        const safeLane = lane > 0 ? -0.45 : 0.45;
        this.entities.push({
          id: this.nextEntityId++,
          kind: 'coin',
          laneX: safeLane,
          dist: d,
          vx: 0,
          vz: 0,
          color: '#facc15',
          phase: 0,
          collected: false,
          zapped: false,
          zapVx: 0,
          zapVy: 0,
          zapTime: 0,
        });

        const spacing = (this.speedMode === 'easy' ? 76 : 56) / this.circuit.enemyDensity;
        this.nextSpawnDist += spacing;
      }
    }
  }

  private computePosition(): number {
    let ahead = 0;
    for (const r of this.rivals) {
      if (r.dist > this.playerDist) ahead++;
    }
    return ahead + 1;
  }

  private finishRace() {
    this.screen = 'PODIUM';
    soundEngine.stopMusic();
    soundEngine.playVictoryFanfare();
    setTimeout(() => {
      if (this.screen === 'PODIUM') {
        soundEngine.startMusic('podium', this.circuit.id);
      }
    }, 1150);

    const position = this.computePosition();
    const starsEarned: 1 | 2 | 3 =
      position === 1 ? 3 : position === 2 ? 2 : 1;

    this.pushHud(true);
    this.onFinish({
      circuitId: this.circuit.id,
      speedMode: this.speedMode,
      position,
      coins: this.coins,
      starBits: this.starBits,
      villainsZapped: this.villainsZapped,
      bossDefeated: this.bossDefeated,
      timeSeconds: Math.round(this.raceElapsed),
      starsEarned,
    });
  }

  private spawnKartBurst(color: string, count: number) {
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    const px = this.getPlayerScreenX(w);
    const py = h * 0.77 - this.getFlyHeightPx(h);
    for (let i = 0; i < count; i++) {
      const ang = (Math.PI * 2 * i) / count + Math.random() * 0.4;
      const spd = 70 + Math.random() * 190;
      this.particles.push({
        x: px,
        y: py,
        vx: Math.cos(ang) * spd,
        vy: Math.sin(ang) * spd - 60,
        size: 4 + Math.random() * 6,
        color,
        life: 0.45 + Math.random() * 0.35,
        maxLife: 0.8,
        shape: Math.random() > 0.35 ? 'star' : 'circle',
      });
    }
  }

  private pushHud(force: boolean) {
    if (!force && this.time - this.lastHudPush < 0.045) return;
    this.lastHudPush = this.time;

    const rouletteOptions: PowerUpType[] = ['mushroom', 'star', 'shell'];
    const rouletteDisplay =
      this.rouletteTimer > 0
        ? rouletteOptions[Math.floor(this.time * 16) % 3]
        : this.heldPowerUp;

    this.onHudUpdate({
      screen: this.screen,
      circuitId: this.circuit.id,
      speedMode: this.speedMode,
      countdown: this.screen === 'COUNTDOWN' ? Math.max(0, Math.ceil(this.countdownTimer)) : 0,
      lap: this.currentLap,
      totalLaps: this.circuit.laps,
      progress: Math.min(1, Math.max(0, this.playerDist / this.circuit.totalDistance)),
      position: this.computePosition(),
      coins: this.coins,
      starBits: this.starBits,
      villainsZapped: this.villainsZapped,
      speedKmh: Math.round(this.playerSpeed * 2.6),
      heldPowerUp: this.heldPowerUp,
      rouletteActive: this.rouletteTimer > 0,
      rouletteDisplay,
      activeTurboLeft: this.turboLeft,
      activeStarLeft: this.starLeft,
      isFlying: this.flyTimer > 0,
      cheerMessage: this.cheerMessage,
      bulletWarning: this.bulletWarning
        ? { lane: this.bulletWarning.lane, timeLeft: this.bulletWarning.timeLeft }
        : null,
      bossStatus: {
        active: this.bossActive && !this.bossDefeated,
        hp: this.bossHp,
        maxHp: this.bossMaxHp,
        defeated: this.bossDefeated,
      },
    });
  }

  // ===== PSEUDO-3D TRACK MATH =====

  private getRoadCurveOffset(normDepth: number, worldDist: number, screenW: number): number {
    // normDepth: 0 at player bottom, 1 at horizon
    const curveStrength = Math.sin(worldDist * 0.0045) * 0.72 + Math.cos(worldDist * 0.0021) * 0.4;
    return curveStrength * Math.pow(normDepth, 1.95) * screenW * 0.24;
  }

  private projectTrackPoint(relDist: number, laneX: number, w: number, h: number) {
    // relDist: 0 at player kart, up to 240 at horizon
    const maxVis = 240;
    const clamped = Math.max(-18, Math.min(maxVis, relDist));
    // Perspective factor p: 1 near player, 0.08 at horizon
    const depth = Math.max(0, clamped / maxVis); // 0..1
    const persp = 1 / (1 + depth * 5.8); // 1.0 down to ~0.147

    const horizonY = h * 0.34;
    const playerY = h * 0.80;
    const y = horizonY + (playerY - horizonY) * persp;

    const roadHalfBottom = Math.min(w * 0.44, 420);
    const roadHalfAtDepth = roadHalfBottom * persp;

    const worldRef = this.screen === 'TITLE' || this.screen === 'PODIUM' ? this.titleScroll : this.playerDist;
    const curveShift = this.getRoadCurveOffset(1 - persp, worldRef, w);
    const playerCameraShift = -this.playerX * roadHalfBottom * 0.22 * (1 - persp * 0.35);

    const centerX = w * 0.5 + curveShift + playerCameraShift;
    const x = centerX + laneX * roadHalfAtDepth;

    return { x, y, scale: persp, roadHalf: roadHalfAtDepth, centerX };
  }

  private getPlayerScreenX(w: number): number {
    const p = this.projectTrackPoint(0, this.playerX, w, this.canvas.clientHeight || window.innerHeight);
    return p.x;
  }

  private getFlyHeightPx(h: number): number {
    if (this.flyTimer <= 0) return 0;
    const t = 1 - this.flyTimer / this.flyDuration; // 0..1
    return Math.sin(t * Math.PI) * Math.min(h * 0.22, 165);
  }

  // ===== RENDERING =====

  private render() {
    const ctx = this.ctx;
    const w = this.canvas.clientWidth || window.innerWidth;
    const h = this.canvas.clientHeight || window.innerHeight;
    if (w <= 0 || h <= 0) return;

    ctx.save();
    if (this.cameraShake > 0) {
      const mag = this.cameraShake * 16;
      ctx.translate((Math.random() - 0.5) * mag, (Math.random() - 0.5) * mag);
    }

    this.drawCosmicSky(ctx, w, h);
    this.drawGalaxyRoad(ctx, w, h);

    if (this.screen !== 'TITLE' && this.screen !== 'PODIUM') {
      this.drawWorldObjects(ctx, w, h);
      this.drawPlayerKart(ctx, w, h);
      this.drawParticles(ctx);
      if (this.turboLeft > 0 || this.starLeft > 0 || this.flyTimer > 0) {
        this.drawSpeedLines(ctx, w, h);
      }
    } else {
      // Decorative floating Lumas on title backdrop
      this.drawDecorativeTitleLumas(ctx, w, h);
    }

    ctx.restore();
  }

  private drawCosmicSky(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const c = this.circuit;
    const horizonY = h * 0.36;

    const skyGrad = ctx.createLinearGradient(0, 0, 0, h);
    skyGrad.addColorStop(0, c.skyTop);
    skyGrad.addColorStop(0.38, c.skyMid);
    skyGrad.addColorStop(0.75, c.skyBottom);
    skyGrad.addColorStop(1, '#050816');
    ctx.fillStyle = skyGrad;
    ctx.fillRect(0, 0, w, h);

    // Nebula blooms
    const neb1 = ctx.createRadialGradient(w * 0.22, h * 0.18, 10, w * 0.22, h * 0.18, w * 0.36);
    neb1.addColorStop(0, c.nebulaA);
    neb1.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb1;
    ctx.fillRect(0, 0, w, h * 0.65);

    const neb2 = ctx.createRadialGradient(w * 0.78, h * 0.2, 10, w * 0.78, h * 0.2, w * 0.38);
    neb2.addColorStop(0, c.nebulaB);
    neb2.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = neb2;
    ctx.fillRect(0, 0, w, h * 0.65);

    // Twinkling stars
    for (const s of this.stars) {
      const alpha = 0.35 + 0.65 * Math.abs(Math.sin(this.time * s.speed + s.phase));
      ctx.fillStyle = s.color;
      ctx.globalAlpha = alpha;
      ctx.beginPath();
      ctx.arc(s.x * w, s.y * h, s.r, 0, Math.PI * 2);
      ctx.fill();
    }
    ctx.globalAlpha = 1;

    // Shooting comets
    for (const comet of this.comets) {
      const cx = comet.x * w;
      const cy = comet.y * h;
      const tailX = cx - comet.vx * 110;
      const tailY = cy - comet.vy * 110;
      const grad = ctx.createLinearGradient(cx, cy, tailX, tailY);
      grad.addColorStop(0, `rgba(254, 240, 138, ${comet.life})`);
      grad.addColorStop(1, 'rgba(56, 189, 248, 0)');
      ctx.strokeStyle = grad;
      ctx.lineWidth = 3;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.moveTo(cx, cy);
      ctx.lineTo(tailX, tailY);
      ctx.stroke();
    }

    // Circuit-specific Mario Galaxy Planets with parallax
    const parallax = -this.playerX * 26;
    if (c.id === 'rainbow') {
      // Candy Saturn planet on left
      this.drawRingedPlanet(ctx, w * 0.16 + parallax, horizonY * 0.56, Math.min(w, h) * 0.08, '#f472b6', '#a855f7', '#fde047');
      // Mini Mario Galaxy grassy star planetoid on right
      this.drawMiniGalaxyPlanet(ctx, w * 0.83 + parallax * 0.8, horizonY * 0.52, Math.min(w, h) * 0.068, '#38bdf8', '#4ade80');
      // Distant glowing moon
      this.drawGlowingOrb(ctx, w * 0.52 + parallax * 0.5, horizonY * 0.38, Math.min(w, h) * 0.042, '#fef08a', '#f59e0b');
    } else if (c.id === 'luma') {
      // Giant golden Star Planet
      this.drawGlowingOrb(ctx, w * 0.78 + parallax, horizonY * 0.54, Math.min(w, h) * 0.085, '#fef08a', '#f59e0b');
      // Crystal teal ringed planet
      this.drawRingedPlanet(ctx, w * 0.19 + parallax * 0.8, horizonY * 0.52, Math.min(w, h) * 0.068, '#22d3ee', '#2563eb', '#facc15');
      // Floating Luma Observatory sparkle
      drawMiniStar(ctx, w * 0.5 + parallax * 0.5, horizonY * 0.32, Math.min(w, h) * 0.04, '#fde047');
    } else {
      // Fiery Magma Planet & Ringed Volcanic Moon
      this.drawGlowingOrb(ctx, w * 0.22 + parallax, horizonY * 0.54, Math.min(w, h) * 0.085, '#fb923c', '#b91c1c');
      this.drawRingedPlanet(ctx, w * 0.82 + parallax * 0.8, horizonY * 0.52, Math.min(w, h) * 0.068, '#7c2d12', '#450a0a', '#fb923c');
    }

    // Horizon glow band
    const hGlow = ctx.createLinearGradient(0, horizonY - 26, 0, horizonY + 38);
    hGlow.addColorStop(0, 'rgba(0,0,0,0)');
    hGlow.addColorStop(0.5, c.nebulaB);
    hGlow.addColorStop(1, 'rgba(0,0,0,0)');
    ctx.fillStyle = hGlow;
    ctx.fillRect(0, horizonY - 26, w, 64);
  }

  private drawRingedPlanet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    c1: string,
    c2: string,
    ringColor: string
  ) {
    ctx.save();
    // Back half of ring
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = Math.max(4, r * 0.22);
    ctx.globalAlpha = 0.7;
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.95, r * 0.44, -0.24, Math.PI, Math.PI * 2);
    ctx.stroke();

    // Planet body
    ctx.globalAlpha = 1;
    const g = ctx.createRadialGradient(x - r * 0.35, y - r * 0.35, r * 0.1, x, y, r);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();

    // Front half of ring
    ctx.strokeStyle = ringColor;
    ctx.lineWidth = Math.max(4, r * 0.22);
    ctx.beginPath();
    ctx.ellipse(x, y, r * 1.95, r * 0.44, -0.24, 0, Math.PI);
    ctx.stroke();
    ctx.restore();
  }

  private drawMiniGalaxyPlanet(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    ocean: string,
    grass: string
  ) {
    ctx.save();
    ctx.shadowColor = ocean;
    ctx.shadowBlur = 18;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, grass);
    g.addColorStop(0.65, '#16a34a');
    g.addColorStop(1, '#1e3a8a');
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.shadowBlur = 0;

    // Cute orbiting tiny star
    const orbitAngle = this.time * 1.4;
    const sx = x + Math.cos(orbitAngle) * r * 1.45;
    const sy = y + Math.sin(orbitAngle) * r * 0.55;
    drawMiniStar(ctx, sx, sy, Math.max(5, r * 0.22), '#fef08a');
    ctx.restore();
  }

  private drawGlowingOrb(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    c1: string,
    c2: string
  ) {
    ctx.save();
    ctx.shadowColor = c1;
    ctx.shadowBlur = 24;
    const g = ctx.createRadialGradient(x - r * 0.3, y - r * 0.3, r * 0.1, x, y, r);
    g.addColorStop(0, c1);
    g.addColorStop(1, c2);
    ctx.fillStyle = g;
    ctx.beginPath();
    ctx.arc(x, y, r, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawGalaxyRoad(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const segs = 38;
    const maxVis = 240;
    const worldDist =
      this.screen === 'TITLE' || this.screen === 'PODIUM' ? this.titleScroll : this.playerDist;

    const finishRelDist = this.circuit.totalDistance - this.playerDist;

    for (let i = segs - 1; i >= 0; i--) {
      const dNear = (i / segs) * maxVis;
      const dFar = ((i + 1) / segs) * maxVis;

      const pNear = this.projectTrackPoint(dNear, 0, w, h);
      const pFar = this.projectTrackPoint(dFar, 0, w, h);

      const stripeIndex = Math.floor((worldDist + dNear) / 14);
      const alt = stripeIndex % 2 === 0;

      // Outer road polygon
      const nL = pNear.centerX - pNear.roadHalf;
      const nR = pNear.centerX + pNear.roadHalf;
      const fL = pFar.centerX - pFar.roadHalf;
      const fR = pFar.centerX + pFar.roadHalf;

      if (this.circuit.roadMode === 'rainbow') {
        // 6 longitudinal rainbow lanes!
        const rainbowColors = ['#ef4444', '#fb923c', '#facc15', '#4ade80', '#38bdf8', '#a855f7'];
        for (let b = 0; b < 6; b++) {
          const t0 = b / 6;
          const t1 = (b + 1) / 6;
          ctx.fillStyle = rainbowColors[b];
          ctx.globalAlpha = alt ? 0.88 : 0.76;
          ctx.beginPath();
          ctx.moveTo(nL + (nR - nL) * t0, pNear.y + 0.8);
          ctx.lineTo(nL + (nR - nL) * t1, pNear.y + 0.8);
          ctx.lineTo(fL + (fR - fL) * t1, pFar.y);
          ctx.lineTo(fL + (fR - fL) * t0, pFar.y);
          ctx.closePath();
          ctx.fill();
        }
        ctx.globalAlpha = 1;
      } else if (this.circuit.roadMode === 'crystal') {
        ctx.fillStyle = alt ? '#1d4ed8' : '#1e40af';
        ctx.beginPath();
        ctx.moveTo(nL, pNear.y + 0.8);
        ctx.lineTo(nR, pNear.y + 0.8);
        ctx.lineTo(fR, pFar.y);
        ctx.lineTo(fL, pFar.y);
        ctx.closePath();
        ctx.fill();

        // Luminous center star-crystal lane
        ctx.fillStyle = alt ? 'rgba(56, 189, 248, 0.45)' : 'rgba(250, 204, 21, 0.3)';
        ctx.beginPath();
        ctx.moveTo(pNear.centerX - pNear.roadHalf * 0.34, pNear.y + 0.8);
        ctx.lineTo(pNear.centerX + pNear.roadHalf * 0.34, pNear.y + 0.8);
        ctx.lineTo(pFar.centerX + pFar.roadHalf * 0.34, pFar.y);
        ctx.lineTo(pFar.centerX - pFar.roadHalf * 0.34, pFar.y);
        ctx.closePath();
        ctx.fill();
      } else {
        // Bowser's cosmic fortress road
        ctx.fillStyle = alt ? '#27272a' : '#18181b';
        ctx.beginPath();
        ctx.moveTo(nL, pNear.y + 0.8);
        ctx.lineTo(nR, pNear.y + 0.8);
        ctx.lineTo(fR, pFar.y);
        ctx.lineTo(fL, pFar.y);
        ctx.closePath();
        ctx.fill();

        // Glowing magma center lines
        ctx.fillStyle = alt ? 'rgba(249, 115, 22, 0.55)' : 'rgba(239, 68, 68, 0.28)';
        ctx.beginPath();
        ctx.moveTo(pNear.centerX - pNear.roadHalf * 0.06, pNear.y + 0.8);
        ctx.lineTo(pNear.centerX + pNear.roadHalf * 0.06, pNear.y + 0.8);
        ctx.lineTo(pFar.centerX + pFar.roadHalf * 0.06, pFar.y);
        ctx.lineTo(pFar.centerX - pFar.roadHalf * 0.06, pFar.y);
        ctx.closePath();
        ctx.fill();
      }

      // Subtle glossy horizontal grid shimmer
      if (alt) {
        ctx.strokeStyle = 'rgba(255, 255, 255, 0.16)';
        ctx.lineWidth = Math.max(1, pNear.scale * 2);
        ctx.beginPath();
        ctx.moveTo(nL, pNear.y);
        ctx.lineTo(nR, pNear.y);
        ctx.stroke();
      }

      // Checkered Finish Line banner when approaching goal!
      if (
        this.screen !== 'TITLE' &&
        finishRelDist >= dNear &&
        finishRelDist <= dFar + 6
      ) {
        const checks = 10;
        for (let k = 0; k < checks; k++) {
          const t0 = k / checks;
          const t1 = (k + 1) / checks;
          ctx.fillStyle = k % 2 === 0 ? '#ffffff' : '#0f172a';
          ctx.beginPath();
          ctx.moveTo(nL + (nR - nL) * t0, pNear.y + 0.8);
          ctx.lineTo(nL + (nR - nL) * t1, pNear.y + 0.8);
          ctx.lineTo(fL + (fR - fL) * t1, pFar.y);
          ctx.lineTo(fL + (fR - fL) * t0, pFar.y);
          ctx.closePath();
          ctx.fill();
        }
      }

      // Glowing side guardrails (curbs)
      const curbW_n = Math.max(4, pNear.roadHalf * 0.065);
      const curbW_f = Math.max(2, pFar.roadHalf * 0.065);
      const curbColor =
        this.circuit.roadMode === 'fortress'
          ? alt
            ? '#fb923c'
            : '#ef4444'
          : alt
          ? '#fef08a'
          : '#ffffff';

      ctx.fillStyle = curbColor;
      // Left curb
      ctx.beginPath();
      ctx.moveTo(nL - curbW_n, pNear.y + 0.8);
      ctx.lineTo(nL, pNear.y + 0.8);
      ctx.lineTo(fL, pFar.y);
      ctx.lineTo(fL - curbW_f, pFar.y);
      ctx.closePath();
      ctx.fill();
      // Right curb
      ctx.beginPath();
      ctx.moveTo(nR, pNear.y + 0.8);
      ctx.lineTo(nR + curbW_n, pNear.y + 0.8);
      ctx.lineTo(fR + curbW_f, pFar.y);
      ctx.lineTo(fR, pFar.y);
      ctx.closePath();
      ctx.fill();

      // Floating roadside stars / Lumas every 6 stripes
      if (stripeIndex % 6 === 0 && i % 3 === 0 && pNear.scale > 0.22) {
        const starR = Math.max(4, 13 * pNear.scale);
        const bob = Math.sin(this.time * 4 + stripeIndex) * 7 * pNear.scale;
        drawMiniStar(ctx, nL - pNear.roadHalf * 0.22, pNear.y - 18 * pNear.scale + bob, starR, '#fde047');
        drawMiniStar(ctx, nR + pNear.roadHalf * 0.22, pNear.y - 18 * pNear.scale - bob, starR, '#38bdf8');
      }
    }
  }

  private drawDecorativeTitleLumas(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const lumas = [
      { x: w * 0.14, y: h * 0.62, color: '#facc15', phase: 0 },
      { x: w * 0.86, y: h * 0.58, color: '#38bdf8', phase: 1.8 },
      { x: w * 0.22, y: h * 0.26, color: '#f472b6', phase: 3.1 },
    ];
    for (const l of lumas) {
      const bob = Math.sin(this.time * 2.6 + l.phase) * 12;
      this.drawLumaCharacter(ctx, l.x, l.y + bob, 20, l.color);
    }
  }

  private drawWorldObjects(ctx: CanvasRenderingContext2D, w: number, h: number) {
    // Collect all drawable world items and sort far-to-near for crisp painter's order
    type DrawItem = { relDist: number; draw: () => void };
    const list: DrawItem[] = [];

    // Entities
    for (const e of this.entities) {
      const rel = e.dist - this.playerDist;
      if (rel < -12 || rel > 235) continue;
      list.push({
        relDist: rel,
        draw: () => this.drawTrackEntity(ctx, e, rel, w, h),
      });
    }

    // Rivals
    for (const r of this.rivals) {
      const rel = r.dist - this.playerDist;
      if (rel < -6 || rel > 230) continue;
      list.push({
        relDist: rel,
        draw: () => this.drawRivalKart(ctx, r, rel, w, h),
      });
    }

    // Star Shells
    for (const sh of this.shells) {
      const rel = sh.dist - this.playerDist;
      if (rel < -5 || rel > 235) continue;
      list.push({
        relDist: rel,
        draw: () => this.drawStarShell(ctx, sh, rel, w, h),
      });
    }

    // Bowser Jr. Boss Ship
    if (this.bossActive) {
      const bossRel = 95;
      list.push({
        relDist: bossRel,
        draw: () => this.drawBowserJrBoss(ctx, bossRel, w, h),
      });
    }

    list.sort((a, b) => b.relDist - a.relDist);
    for (const item of list) {
      item.draw();
    }

    // Bullet Bill lane warning indicator directly on the track horizon!
    if (this.bulletWarning) {
      const p = this.projectTrackPoint(145, this.bulletWarning.lane, w, h);
      const pulse = 0.85 + 0.25 * Math.sin(this.time * 22);
      ctx.save();
      ctx.translate(p.x, p.y - 46);
      ctx.scale(pulse, pulse);

      // Bold high-contrast red/yellow caution triangle
      ctx.fillStyle = '#ef4444';
      ctx.strokeStyle = '#fef08a';
      ctx.lineWidth = 4;
      ctx.beginPath();
      ctx.moveTo(0, -34);
      ctx.lineTo(34, 24);
      ctx.lineTo(-34, 24);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();

      ctx.fillStyle = '#ffffff';
      ctx.font = 'bold 28px Fredoka, sans-serif';
      ctx.textAlign = 'center';
      ctx.textBaseline = 'middle';
      ctx.fillText('!', 0, 4);

      ctx.fillStyle = '#fef08a';
      ctx.font = 'bold 14px Fredoka, sans-serif';
      ctx.fillText('¡BILL BALA!', 0, 42);
      ctx.restore();
    }
  }

  private drawTrackEntity(
    ctx: CanvasRenderingContext2D,
    e: TrackEntity,
    relDist: number,
    w: number,
    h: number
  ) {
    const p = this.projectTrackPoint(relDist, e.laneX, w, h);
    const s = p.scale * Math.min(w / 900, 1.15);
    if (s < 0.08) return;

    ctx.save();
    const zapY = e.zapped ? e.zapVy * e.zapTime + 180 * e.zapTime * e.zapTime : 0;
    ctx.translate(p.x, p.y + zapY);
    if (e.zapped) {
      ctx.rotate(e.zapTime * 15);
      ctx.globalAlpha = Math.max(0, 1 - e.zapTime * 1.1);
    }

    // Ground shadow
    if (!e.zapped && e.kind !== 'launch_ramp') {
      ctx.fillStyle = 'rgba(0, 0, 0, 0.35)';
      ctx.beginPath();
      ctx.ellipse(0, 2 * s, 26 * s, 8 * s, 0, 0, Math.PI * 2);
      ctx.fill();
    }

    switch (e.kind) {
      case 'coin': {
        const spinW = Math.max(0.22, Math.abs(Math.cos(e.phase)));
        const bob = Math.sin(e.phase * 1.2) * 8 * s;
        ctx.translate(0, -28 * s + bob);
        ctx.fillStyle = '#facc15';
        ctx.strokeStyle = '#b45309';
        ctx.lineWidth = Math.max(1.5, 3 * s);
        ctx.beginPath();
        ctx.ellipse(0, 0, 20 * s * spinW, 24 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Inner vertical coin shine
        ctx.fillStyle = '#fef08a';
        ctx.fillRect(-3.5 * s * spinW, -11 * s, 7 * s * spinW, 22 * s);
        break;
      }

      case 'starbit': {
        const bob = Math.sin(e.phase * 1.4) * 9 * s;
        ctx.translate(0, -26 * s + bob);
        ctx.rotate(e.phase * 0.7);
        ctx.shadowColor = e.color;
        ctx.shadowBlur = 12 * s;
        drawMiniStar(ctx, 0, 0, 22 * s, e.color);
        ctx.shadowBlur = 0;
        drawMiniStar(ctx, 0, 0, 10 * s, '#ffffff');
        break;
      }

      case 'question_box': {
        const bob = Math.sin(e.phase) * 8 * s;
        const size = 46 * s;
        ctx.translate(0, -34 * s + bob);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 14 * s;
        const g = ctx.createLinearGradient(-size / 2, -size / 2, size / 2, size / 2);
        g.addColorStop(0, '#fef08a');
        g.addColorStop(0.5, '#f59e0b');
        g.addColorStop(1, '#d97706');
        ctx.fillStyle = g;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 3 * s);
        ctx.beginPath();
        ctx.roundRect(-size / 2, -size / 2, size, size, 9 * s);
        ctx.fill();
        ctx.stroke();
        ctx.shadowBlur = 0;

        ctx.fillStyle = '#ffffff';
        ctx.font = `bold ${Math.round(30 * s)}px Fredoka, sans-serif`;
        ctx.textAlign = 'center';
        ctx.textBaseline = 'middle';
        ctx.fillText('?', 0, 2 * s);
        break;
      }

      case 'launch_ramp': {
        const rw = 82 * s;
        const rh = 34 * s;
        // Glowing blue/gold ramp base
        const rg = ctx.createLinearGradient(0, -rh, 0, 8 * s);
        rg.addColorStop(0, '#38bdf8');
        rg.addColorStop(0.5, '#2563eb');
        rg.addColorStop(1, '#facc15');
        ctx.fillStyle = rg;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 3 * s);
        ctx.beginPath();
        ctx.moveTo(-rw * 0.55, 4 * s);
        ctx.lineTo(rw * 0.55, 4 * s);
        ctx.lineTo(rw * 0.36, -rh);
        ctx.lineTo(-rw * 0.36, -rh);
        ctx.closePath();
        ctx.fill();
        ctx.stroke();

        // Spinning Super Mario Galaxy Launch Star above the ramp!
        ctx.save();
        ctx.translate(0, -rh - 24 * s);
        ctx.rotate(this.time * 4);
        ctx.shadowColor = '#facc15';
        ctx.shadowBlur = 18 * s;
        drawMiniStar(ctx, 0, 0, 28 * s, '#facc15');
        drawMiniStar(ctx, 0, 0, 14 * s, '#ffffff');
        ctx.restore();
        break;
      }

      case 'goomba': {
        const waddle = Math.sin(e.phase * 2.2) * 0.14;
        ctx.rotate(waddle);
        ctx.translate(0, -24 * s);

        // Little feet
        ctx.fillStyle = '#451a03';
        ctx.beginPath();
        ctx.ellipse(-12 * s, 21 * s, 10 * s, 6 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(12 * s, 21 * s, 10 * s, 6 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Stem body
        ctx.fillStyle = '#fde68a';
        ctx.beginPath();
        ctx.ellipse(0, 12 * s, 14 * s, 12 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        // Mushroom head
        ctx.fillStyle = '#92400e';
        ctx.beginPath();
        ctx.moveTo(-24 * s, 4 * s);
        ctx.quadraticCurveTo(0, -34 * s, 24 * s, 4 * s);
        ctx.quadraticCurveTo(0, 14 * s, -24 * s, 4 * s);
        ctx.fill();

        // Grumpy cute eyebrows & eyes
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-8 * s, -4 * s, 5 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(8 * s, -4 * s, 5 * s, 7 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.arc(-7 * s, -4 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.arc(7 * s, -4 * s, 2.6 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.strokeStyle = '#0f172a';
        ctx.lineWidth = Math.max(1.5, 3 * s);
        ctx.beginPath();
        ctx.moveTo(-15 * s, -12 * s);
        ctx.lineTo(-2 * s, -8 * s);
        ctx.moveTo(15 * s, -12 * s);
        ctx.lineTo(2 * s, -8 * s);
        ctx.stroke();

        // Space bubble helmet around Goomba!
        ctx.strokeStyle = 'rgba(186, 230, 253, 0.9)';
        ctx.fillStyle = 'rgba(186, 230, 253, 0.2)';
        ctx.lineWidth = Math.max(1.5, 2.5 * s);
        ctx.beginPath();
        ctx.arc(0, -4 * s, 29 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();
        break;
      }

      case 'koopa': {
        const bob = Math.abs(Math.sin(e.phase * 1.8)) * 6 * s;
        ctx.translate(0, -22 * s - bob);

        // Turtle shell
        ctx.fillStyle = e.color;
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(1.5, 3 * s);
        ctx.beginPath();
        ctx.ellipse(0, 2 * s, 24 * s, 20 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        ctx.stroke();

        // Shell hex pattern
        ctx.strokeStyle = 'rgba(0,0,0,0.35)';
        ctx.lineWidth = Math.max(1, 2 * s);
        ctx.beginPath();
        ctx.arc(0, 2 * s, 10 * s, 0, Math.PI * 2);
        ctx.stroke();

        // Yellow Koopa head popping above
        ctx.fillStyle = '#fde047';
        ctx.beginPath();
        ctx.arc(0, -18 * s, 13 * s, 0, Math.PI * 2);
        ctx.fill();

        // Cool blue space visor!
        ctx.fillStyle = '#38bdf8';
        ctx.beginPath();
        ctx.roundRect(-11 * s, -23 * s, 22 * s, 8 * s, 4 * s);
        ctx.fill();
        break;
      }

      case 'boo': {
        const bob = Math.sin(e.phase * 1.5) * 14 * s;
        ctx.translate(0, -40 * s + bob);
        ctx.globalAlpha = 0.72 + 0.24 * Math.sin(e.phase);

        // Round white ghost body
        ctx.fillStyle = '#f8fafc';
        ctx.shadowColor = '#bae6fd';
        ctx.shadowBlur = 12 * s;
        ctx.beginPath();
        ctx.arc(0, 0, 26 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;

        // Stubby side arms
        ctx.beginPath();
        ctx.ellipse(-25 * s, 2 * s, 9 * s, 6 * s, -0.3, 0, Math.PI * 2);
        ctx.ellipse(25 * s, 2 * s, 9 * s, 6 * s, 0.3, 0, Math.PI * 2);
        ctx.fill();

        // Mischievous eyes & big pink tongue
        ctx.fillStyle = '#0f172a';
        ctx.beginPath();
        ctx.ellipse(-8 * s, -6 * s, 3.5 * s, 5.5 * s, 0, 0, Math.PI * 2);
        ctx.ellipse(8 * s, -6 * s, 3.5 * s, 5.5 * s, 0, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = '#1e293b';
        ctx.beginPath();
        ctx.arc(0, 6 * s, 11 * s, 0, Math.PI);
        ctx.fill();
        ctx.fillStyle = '#fb7185';
        ctx.beginPath();
        ctx.ellipse(0, 12 * s, 7 * s, 8 * s, 0, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'bullet_bill': {
        ctx.translate(0, -34 * s);

        // Glowing thruster smoke behind
        ctx.fillStyle = 'rgba(251, 146, 60, 0.75)';
        ctx.beginPath();
        ctx.arc(0, -14 * s, 18 * s, 0, Math.PI * 2);
        ctx.fill();

        // Sleek glossy black bullet body facing Esteban
        const bg = ctx.createRadialGradient(-8 * s, -8 * s, 4 * s, 0, 0, 32 * s);
        bg.addColorStop(0, '#475569');
        bg.addColorStop(0.6, '#1e293b');
        bg.addColorStop(1, '#020617');
        ctx.fillStyle = bg;
        ctx.beginPath();
        ctx.arc(0, 0, 30 * s, 0, Math.PI * 2);
        ctx.fill();

        // Iconic white cartoon eyes with grumpy brow
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.ellipse(-11 * s, -3 * s, 8 * s, 10 * s, -0.2, 0, Math.PI * 2);
        ctx.ellipse(11 * s, -3 * s, 8 * s, 10 * s, 0.2, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(-9 * s, -2 * s, 3.8 * s, 0, Math.PI * 2);
        ctx.arc(9 * s, -2 * s, 3.8 * s, 0, Math.PI * 2);
        ctx.fill();

        // White clenched gloves on sides
        ctx.fillStyle = '#ffffff';
        ctx.beginPath();
        ctx.arc(-32 * s, 6 * s, 9 * s, 0, Math.PI * 2);
        ctx.arc(32 * s, 6 * s, 9 * s, 0, Math.PI * 2);
        ctx.fill();
        break;
      }

      case 'boss_hazard': {
        // Bouncing Bowser Jr. spiky fireball!
        const bounce = Math.abs(Math.sin(e.phase * 2.4)) * 18 * s;
        ctx.translate(0, -22 * s - bounce);
        ctx.shadowColor = '#f97316';
        ctx.shadowBlur = 16 * s;
        ctx.fillStyle = '#ef4444';
        ctx.beginPath();
        ctx.arc(0, 0, 21 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.fillStyle = '#fef08a';
        ctx.beginPath();
        ctx.arc(0, 0, 11 * s, 0, Math.PI * 2);
        ctx.fill();
        ctx.shadowBlur = 0;
        break;
      }
    }

    ctx.restore();
  }

  private drawStarShell(
    ctx: CanvasRenderingContext2D,
    sh: StarShellProjectile,
    relDist: number,
    w: number,
    h: number
  ) {
    const p = this.projectTrackPoint(relDist, sh.laneX, w, h);
    const s = p.scale * Math.min(w / 900, 1.15);
    ctx.save();
    ctx.translate(p.x, p.y - 22 * s);
    ctx.rotate(sh.spin);
    ctx.shadowColor = '#38bdf8';
    ctx.shadowBlur = 18 * s;
    ctx.fillStyle = '#0ea5e9';
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = Math.max(2, 3 * s);
    ctx.beginPath();
    ctx.arc(0, 0, 24 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
    drawMiniStar(ctx, 0, 0, 15 * s, '#facc15');
    ctx.restore();
  }

  private drawRivalKart(
    ctx: CanvasRenderingContext2D,
    r: RivalKart,
    relDist: number,
    w: number,
    h: number
  ) {
    const p = this.projectTrackPoint(relDist, r.laneX, w, h);
    const s = p.scale * Math.min(w / 900, 1.12);
    if (s < 0.1) return;

    ctx.save();
    ctx.translate(p.x, p.y);

    // Shadow
    ctx.fillStyle = 'rgba(0,0,0,0.4)';
    ctx.beginPath();
    ctx.ellipse(0, 4 * s, 38 * s, 11 * s, 0, 0, Math.PI * 2);
    ctx.fill();

    // Wheels
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.roundRect(-38 * s, -18 * s, 14 * s, 22 * s, 4 * s);
    ctx.roundRect(24 * s, -18 * s, 14 * s, 22 * s, 4 * s);
    ctx.fill();

    // Kart chassis
    ctx.fillStyle = r.color;
    ctx.strokeStyle = r.trim;
    ctx.lineWidth = Math.max(1.5, 3 * s);
    ctx.beginPath();
    ctx.roundRect(-28 * s, -24 * s, 56 * s, 24 * s, 10 * s);
    ctx.fill();
    ctx.stroke();

    // Cute character head
    if (r.id === 'luma') {
      this.drawLumaCharacter(ctx, 0, -40 * s, 18 * s, '#fde047');
    } else if (r.id === 'toad') {
      // Toad mushroom cap
      ctx.fillStyle = '#ffffff';
      ctx.beginPath();
      ctx.arc(0, -42 * s, 19 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(-8 * s, -45 * s, 6 * s, 0, Math.PI * 2);
      ctx.arc(8 * s, -45 * s, 6 * s, 0, Math.PI * 2);
      ctx.arc(0, -35 * s, 5 * s, 0, Math.PI * 2);
      ctx.fill();
    } else {
      // Yoshi head
      ctx.fillStyle = '#22c55e';
      ctx.beginPath();
      ctx.arc(0, -42 * s, 17 * s, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = '#ef4444';
      ctx.beginPath();
      ctx.arc(0, -56 * s, 6 * s, 0, Math.PI * 2);
      ctx.fill();
    }

    ctx.restore();
  }

  private drawBowserJrBoss(
    ctx: CanvasRenderingContext2D,
    relDist: number,
    w: number,
    h: number
  ) {
    const p = this.projectTrackPoint(relDist, this.bossLaneX, w, h);
    const s = Math.max(0.55, p.scale * 1.45) * Math.min(w / 900, 1.15);

    ctx.save();
    const bob = Math.sin(this.time * 4.5) * 14 * s;
    const flyOffset = this.bossDefeated ? -this.bossFlyOffTimer * 260 : 0;
    ctx.translate(p.x, p.y - 84 * s + bob + flyOffset);

    if (this.bossDefeated) {
      ctx.rotate(this.bossFlyOffTimer * 12);
      ctx.scale(Math.max(0.15, 1 - this.bossFlyOffTimer * 0.42), Math.max(0.15, 1 - this.bossFlyOffTimer * 0.42));
    } else if (this.bossHitFlash > 0 && Math.floor(this.time * 24) % 2 === 0) {
      ctx.filter = 'brightness(1.8)';
    }

    // Koopa Clown Car saucer ship
    ctx.fillStyle = '#f8fafc';
    ctx.strokeStyle = '#1e293b';
    ctx.lineWidth = Math.max(2, 3.5 * s);
    ctx.beginPath();
    ctx.arc(0, 16 * s, 44 * s, 0, Math.PI);
    ctx.lineTo(-44 * s, 12 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();

    // Clown Car green rim
    ctx.fillStyle = '#22c55e';
    ctx.beginPath();
    ctx.ellipse(0, 12 * s, 46 * s, 12 * s, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // Silly Clown Car painted face on hull
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-14 * s, 28 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.arc(14 * s, 28 * s, 4.5 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = '#ef4444';
    ctx.lineWidth = Math.max(2, 4 * s);
    ctx.beginPath();
    ctx.arc(0, 34 * s, 14 * s, 0.1 * Math.PI, 0.9 * Math.PI);
    ctx.stroke();

    // Spinning propeller underneath
    const propW = 28 * s * Math.abs(Math.cos(this.time * 25));
    ctx.fillStyle = '#facc15';
    ctx.fillRect(-propW, 60 * s, propW * 2, 6 * s);

    // Bowser Jr. riding inside!
    // Green spiky shell behind
    ctx.fillStyle = '#16a34a';
    ctx.beginPath();
    ctx.arc(0, -10 * s, 22 * s, Math.PI, 0);
    ctx.fill();

    // Head
    ctx.fillStyle = '#84cc16';
    ctx.beginPath();
    ctx.arc(0, -16 * s, 20 * s, 0, Math.PI * 2);
    ctx.fill();

    // Red hair tuft & tiny horns
    ctx.fillStyle = '#ef4444';
    ctx.beginPath();
    ctx.arc(0, -37 * s, 9 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#fef9c3';
    ctx.beginPath();
    ctx.moveTo(-14 * s, -30 * s);
    ctx.lineTo(-22 * s, -42 * s);
    ctx.lineTo(-6 * s, -34 * s);
    ctx.closePath();
    ctx.fill();
    ctx.beginPath();
    ctx.moveTo(14 * s, -30 * s);
    ctx.lineTo(22 * s, -42 * s);
    ctx.lineTo(6 * s, -34 * s);
    ctx.closePath();
    ctx.fill();

    // Signature white bandana with drawn grin
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.roundRect(-16 * s, -12 * s, 32 * s, 16 * s, 6 * s);
    ctx.fill();
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = Math.max(1.5, 2.2 * s);
    ctx.beginPath();
    ctx.moveTo(-10 * s, -4 * s);
    ctx.lineTo(-5 * s, 0);
    ctx.lineTo(0, -4 * s);
    ctx.lineTo(5 * s, 0);
    ctx.lineTo(10 * s, -4 * s);
    ctx.stroke();

    // Eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.arc(-7 * s, -20 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.arc(7 * s, -20 * s, 3.2 * s, 0, Math.PI * 2);
    ctx.fill();

    ctx.restore();
  }

  private drawLumaCharacter(
    ctx: CanvasRenderingContext2D,
    x: number,
    y: number,
    r: number,
    color: string
  ) {
    ctx.save();
    ctx.translate(x, y);
    ctx.shadowColor = color;
    ctx.shadowBlur = 12;
    drawMiniStar(ctx, 0, 0, r * 1.15, color);
    ctx.shadowBlur = 0;

    // Cute vertical oval Luma eyes
    ctx.fillStyle = '#0f172a';
    ctx.beginPath();
    ctx.ellipse(-r * 0.26, -r * 0.05, r * 0.12, r * 0.24, 0, 0, Math.PI * 2);
    ctx.ellipse(r * 0.26, -r * 0.05, r * 0.12, r * 0.24, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = '#ffffff';
    ctx.beginPath();
    ctx.arc(-r * 0.24, -r * 0.13, r * 0.05, 0, Math.PI * 2);
    ctx.arc(r * 0.28, -r * 0.13, r * 0.05, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();
  }

  private drawPlayerKart(ctx: CanvasRenderingContext2D, w: number, h: number) {
    const px = this.getPlayerScreenX(w);
    const baseY = h * 0.77;
    const flyHeight = this.getFlyHeightPx(h);
    const py = baseY - flyHeight;
    const s = Math.max(0.75, Math.min(w / 920, 1.18));

    // Ground shadow stays on the track even when flying!
    ctx.save();
    const shadowScale = Math.max(0.45, 1 - flyHeight / 260);
    ctx.fillStyle = 'rgba(0, 0, 0, 0.42)';
    ctx.beginPath();
    ctx.ellipse(px, baseY + 18 * s, 58 * s * shadowScale, 16 * s * shadowScale, 0, 0, Math.PI * 2);
    ctx.fill();
    ctx.restore();

    // Blink lightly when recovering from a bump
    if (this.invulnTimer > 0 && this.starLeft <= 0 && Math.floor(this.time * 18) % 2 === 0) {
      return;
    }

    ctx.save();
    ctx.translate(px, py);

    // Fun spin when bumped or launching!
    if (this.spinTimer > 0) {
      ctx.rotate(this.spinTimer * Math.PI * 4.5);
    } else if (this.flyTimer > 0) {
      const t = 1 - this.flyTimer / this.flyDuration;
      ctx.rotate(Math.sin(t * Math.PI * 2) * 0.18 + this.playerTilt);
      ctx.scale(1.12, 1.12);
    } else {
      ctx.rotate(this.playerTilt);
    }

    const rainbowHue = (this.time * 420) % 360;
    const isRainbow = this.starLeft > 0;
    const isTurbo = this.turboLeft > 0 || this.flyTimer > 0;

    // Rocket thruster flames!
    const flameLen = (isTurbo ? 46 : isRainbow ? 38 : 20) * s + Math.sin(this.time * 45) * 8 * s;
    for (const side of [-22 * s, 22 * s]) {
      const fg = ctx.createLinearGradient(side, 10 * s, side, 10 * s + flameLen);
      if (isRainbow) {
        fg.addColorStop(0, '#ffffff');
        fg.addColorStop(0.4, `hsl(${rainbowHue}, 100%, 60%)`);
        fg.addColorStop(1, 'rgba(255,255,255,0)');
      } else if (isTurbo) {
        fg.addColorStop(0, '#fef08a');
        fg.addColorStop(0.5, '#fb923c');
        fg.addColorStop(1, 'rgba(239,68,68,0)');
      } else {
        fg.addColorStop(0, '#bae6fd');
        fg.addColorStop(0.6, '#38bdf8');
        fg.addColorStop(1, 'rgba(56,189,248,0)');
      }
      ctx.fillStyle = fg;
      ctx.beginPath();
      ctx.moveTo(side - 9 * s, 10 * s);
      ctx.lineTo(side + 9 * s, 10 * s);
      ctx.lineTo(side, 14 * s + flameLen);
      ctx.closePath();
      ctx.fill();
    }

    // Wide rear wheels
    ctx.fillStyle = '#0f172a';
    ctx.strokeStyle = '#475569';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.roundRect(-56 * s, -16 * s, 20 * s, 32 * s, 6 * s);
    ctx.roundRect(36 * s, -16 * s, 20 * s, 32 * s, 6 * s);
    ctx.fill();
    ctx.stroke();

    // Kart chassis (vibrant red-blue-gold Star Kart, cycles rainbow with Star!)
    const bodyPrimary = isRainbow ? `hsl(${rainbowHue}, 95%, 56%)` : '#ef4444';
    const bodyAccent = isRainbow ? `hsl(${(rainbowHue + 120) % 360}, 95%, 60%)` : '#2563eb';

    if (isRainbow) {
      ctx.shadowColor = `hsl(${rainbowHue}, 100%, 65%)`;
      ctx.shadowBlur = 24;
    }

    ctx.fillStyle = bodyPrimary;
    ctx.strokeStyle = '#ffffff';
    ctx.lineWidth = 3 * s;
    ctx.beginPath();
    ctx.moveTo(-42 * s, 14 * s);
    ctx.lineTo(42 * s, 14 * s);
    ctx.lineTo(34 * s, -22 * s);
    ctx.lineTo(-34 * s, -22 * s);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.shadowBlur = 0;

    // Blue cosmic spoiler wing with golden star
    ctx.fillStyle = bodyAccent;
    ctx.beginPath();
    ctx.roundRect(-36 * s, -6 * s, 72 * s, 16 * s, 8 * s);
    ctx.fill();
    drawMiniStar(ctx, 0, 2 * s, 9 * s, '#facc15');

    // Twin silver exhaust pipes
    ctx.fillStyle = '#cbd5e1';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 2 * s;
    ctx.beginPath();
    ctx.roundRect(-30 * s, 4 * s, 15 * s, 14 * s, 4 * s);
    ctx.roundRect(15 * s, 4 * s, 15 * s, 14 * s, 4 * s);
    ctx.fill();
    ctx.stroke();

    // Esteban's blue astronaut racer shoulders & white gloves
    ctx.fillStyle = '#2563eb';
    ctx.beginPath();
    ctx.ellipse(0, -24 * s, 26 * s, 14 * s, 0, Math.PI, 0);
    ctx.fill();

    // White racer gloves holding wheel
    ctx.fillStyle = '#ffffff';
    ctx.strokeStyle = '#0f172a';
    ctx.lineWidth = 1.8 * s;
    ctx.beginPath();
    ctx.arc(-22 * s, -28 * s, 7 * s, 0, Math.PI * 2);
    ctx.arc(22 * s, -28 * s, 7 * s, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();

    // ESTEBAN'S CIRCULAR SPACE HELMET PORTRAIT!
    const bounceY = Math.sin(this.time * 14) * 2.2 * s;
    drawSpaceHelmetOnCanvas(ctx, 0, -56 * s + bounceY, 33 * s, this.avatarImg, {
      rainbowGlow: isRainbow,
      rainbowHue,
      showAntenna: true,
      tilt: this.playerTilt * 0.4,
    });

    ctx.restore();
  }

  private drawParticles(ctx: CanvasRenderingContext2D) {
    for (const p of this.particles) {
      const alpha = Math.max(0, p.life / p.maxLife);
      ctx.save();
      ctx.globalAlpha = alpha;
      if (p.shape === 'star') {
        drawMiniStar(ctx, p.x, p.y, p.size, p.color);
      } else {
        ctx.fillStyle = p.color;
        ctx.beginPath();
        ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
        ctx.fill();
      }
      ctx.restore();
    }
  }

  private drawSpeedLines(ctx: CanvasRenderingContext2D, w: number, h: number) {
    ctx.save();
    ctx.strokeStyle = this.starLeft > 0 ? 'rgba(250, 204, 21, 0.35)' : 'rgba(255, 255, 255, 0.25)';
    ctx.lineWidth = 2.5;
    const cx = w * 0.5;
    const cy = h * 0.34;
    for (let i = 0; i < 14; i++) {
      const ang = (i / 14) * Math.PI * 2 + this.time * 1.4;
      const r1 = Math.min(w, h) * (0.28 + ((this.time * 2 + i * 0.3) % 0.35));
      const r2 = r1 + 65;
      ctx.beginPath();
      ctx.moveTo(cx + Math.cos(ang) * r1, cy + Math.sin(ang) * r1);
      ctx.lineTo(cx + Math.cos(ang) * r2, cy + Math.sin(ang) * r2);
      ctx.stroke();
    }
    ctx.restore();
  }
}
