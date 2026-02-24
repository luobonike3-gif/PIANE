export enum GameStatus {
  START = 'START',
  PLAYING = 'PLAYING',
  PAUSED = 'PAUSED',
  GAMEOVER = 'GAMEOVER',
}

export enum EnemyType {
  BASIC = 'BASIC',
  FAST = 'FAST',
  HEAVY = 'HEAVY',
}

export enum PowerUpType {
  TRIPLE_SHOT = 'TRIPLE_SHOT',
  SHIELD = 'SHIELD',
}

export interface Achievement {
  id: string;
  title: string;
  description: string;
  unlocked: boolean;
}

export interface GameState {
  score: number;
  health: number;
  level: number;
  status: GameStatus;
  achievements: Achievement[];
  highScore: number;
}

export interface Point {
  x: number;
  y: number;
}

export interface Entity extends Point {
  width: number;
  height: number;
  speed: number;
}

export interface Player extends Entity {
  invincible: boolean;
  invincibleTimer: number;
  powerUps: {
    tripleShot: number; // duration
    shield: boolean;
  };
}

export interface Bullet extends Entity {
  damage: number;
  angle: number;
}

export interface Enemy extends Entity {
  type: EnemyType;
  health: number;
  maxHealth: number;
  points: number;
  color: string;
}

export interface PowerUp extends Entity {
  type: PowerUpType;
  color: string;
}

export interface Particle extends Point {
  vx: number;
  vy: number;
  life: number;
  maxLife: number;
  color: string;
  size: number;
}
