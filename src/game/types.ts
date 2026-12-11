export type GameScreen = 'TITLE' | 'COUNTDOWN' | 'PLAYING' | 'PAUSED' | 'PODIUM';

export type SpeedMode = 'easy' | 'turbo';

export type CircuitId = 'rainbow' | 'luma' | 'bowser';

export type PowerUpType = 'mushroom' | 'star' | 'shell';

export type AvatarMode = 'photo' | 'default';

export interface CircuitConfig {
  id: CircuitId;
  name: string;
  subtitle: string;
  accentColor: string;
  secondaryColor: string;
  skyTop: string;
  skyMid: string;
  skyBottom: string;
  nebulaA: string;
  nebulaB: string;
  roadMode: 'rainbow' | 'crystal' | 'fortress';
  totalDistance: number;
  laps: number;
  enemyDensity: number;
  bossName: string;
  bossHitsRequired: number;
  musicBpm: number;
}

export interface HudSnapshot {
  screen: GameScreen;
  circuitId: CircuitId;
  speedMode: SpeedMode;
  countdown: number; // 3, 2, 1, 0 ("¡YA!")
  lap: number;
  totalLaps: number;
  progress: number; // 0..1
  position: number; // 1..4
  coins: number;
  starBits: number;
  villainsZapped: number;
  speedKmh: number;
  heldPowerUp: PowerUpType | null;
  rouletteActive: boolean;
  rouletteDisplay: PowerUpType | null;
  activeTurboLeft: number; // seconds
  activeStarLeft: number; // seconds
  isFlying: boolean;
  cheerMessage: string | null;
  bulletWarning: {
    lane: number; // -1..1 normalized track X
    timeLeft: number;
  } | null;
  bossStatus: {
    active: boolean;
    hp: number;
    maxHp: number;
    defeated: boolean;
  };
}

export interface RaceSummary {
  circuitId: CircuitId;
  speedMode: SpeedMode;
  position: number;
  coins: number;
  starBits: number;
  villainsZapped: number;
  bossDefeated: boolean;
  timeSeconds: number;
  starsEarned: 1 | 2 | 3;
}
