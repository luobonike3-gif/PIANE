export const CANVAS_WIDTH = 800;
export const CANVAS_HEIGHT = 600;

export const PLAYER_SIZE = 40;
export const PLAYER_SPEED = 5;
export const PLAYER_INITIAL_HEALTH = 3;
export const INVINCIBILITY_DURATION = 120; // frames

export const BULLET_SPEED = 7;
export const BULLET_WIDTH = 4;
export const BULLET_HEIGHT = 12;

export const ENEMY_CONFIGS = {
  BASIC: {
    speed: 2,
    health: 1,
    points: 100,
    color: '#3b82f6', // blue-500
    width: 30,
    height: 30,
  },
  FAST: {
    speed: 4,
    health: 1,
    points: 150,
    color: '#facc15', // yellow-400
    width: 25,
    height: 25,
  },
  HEAVY: {
    speed: 1.2,
    health: 3,
    points: 300,
    color: '#ef4444', // red-500
    width: 45,
    height: 45,
  },
};

export const POWERUP_CONFIGS = {
  TRIPLE_SHOT: {
    color: '#10b981', // emerald-500
    duration: 600, // 10 seconds at 60fps
  },
  SHIELD: {
    color: '#a855f7', // purple-500
  },
};

export const INITIAL_ACHIEVEMENTS = [
  { id: 'first_blood', title: '第一滴血', description: '击毁第一架敌机', unlocked: false },
  { id: 'survivor', title: '生存者', description: '达到第3关', unlocked: false },
  { id: 'ace', title: '王牌飞行员', description: '分数超过5000', unlocked: false },
  { id: 'shield_master', title: '护盾大师', description: '同时拥有护盾和三向子弹', unlocked: false },
  { id: 'unstoppable', title: '势不可挡', description: '一局内击毁50架敌机', unlocked: false },
];
