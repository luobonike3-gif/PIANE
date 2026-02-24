import React, { useRef, useEffect, useState, useCallback } from 'react';
import { 
  GameStatus, 
  Player, 
  Bullet, 
  Enemy, 
  PowerUp, 
  EnemyType, 
  PowerUpType, 
  Particle,
  GameState
} from '../types';
import { 
  CANVAS_WIDTH, 
  CANVAS_HEIGHT, 
  PLAYER_SIZE, 
  PLAYER_SPEED, 
  PLAYER_INITIAL_HEALTH,
  INVINCIBILITY_DURATION,
  BULLET_SPEED,
  BULLET_WIDTH,
  BULLET_HEIGHT,
  ENEMY_CONFIGS,
  POWERUP_CONFIGS
} from '../constants';
import { createExplosion, updateParticles } from '../utils/particles';

interface GameCanvasProps {
  gameState: GameState;
  setGameState: React.Dispatch<React.SetStateAction<GameState>>;
  onAchievementUnlock: (id: string) => void;
}

const GameCanvas: React.FC<GameCanvasProps> = ({ gameState, setGameState, onAchievementUnlock }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const requestRef = useRef<number>(null);
  
  // Game Entities
  const playerRef = useRef<Player>({
    x: CANVAS_WIDTH / 2 - PLAYER_SIZE / 2,
    y: CANVAS_HEIGHT - PLAYER_SIZE - 20,
    width: PLAYER_SIZE,
    height: PLAYER_SIZE,
    speed: PLAYER_SPEED,
    invincible: false,
    invincibleTimer: 0,
    powerUps: {
      tripleShot: 0,
      shield: false,
    }
  });

  const bulletsRef = useRef<Bullet[]>([]);
  const enemiesRef = useRef<Enemy[]>([]);
  const powerUpsRef = useRef<PowerUp[]>([]);
  const particlesRef = useRef<Particle[]>([]);
  const starsRef = useRef<{x: number, y: number, size: number, speed: number, color: string}[]>([]);
  const nebulaeRef = useRef<{x: number, y: number, size: number, color: string, opacity: number}[]>([]);
  const trailRef = useRef<{x: number, y: number, opacity: number}[]>([]);
  
  // Image Assets
  const imagesRef = useRef<{
    player: HTMLImageElement | null;
    enemyBasic: HTMLImageElement | null;
    enemyFast: HTMLImageElement | null;
    enemyHeavy: HTMLImageElement | null;
  }>({
    player: null,
    enemyBasic: null,
    enemyFast: null,
    enemyHeavy: null,
  });

  const [imagesLoaded, setImagesLoaded] = useState(false);

  // Load Images
  useEffect(() => {
    const loadImage = (src: string): Promise<HTMLImageElement> => {
      return new Promise((resolve) => {
        const img = new Image();
        img.src = src;
        img.onload = () => resolve(img);
        img.onerror = () => resolve(null as any); // Silently fail and use fallback
      });
    };

    Promise.all([
      loadImage('https://raw.githubusercontent.com/Eiyeron/space-shooter-redux/master/PNG/playerShip1_orange.png'),
      loadImage('https://raw.githubusercontent.com/Eiyeron/space-shooter-redux/master/PNG/Enemies/enemyBlack1.png'),
      loadImage('https://raw.githubusercontent.com/Eiyeron/space-shooter-redux/master/PNG/Enemies/enemyBlue2.png'),
      loadImage('https://raw.githubusercontent.com/Eiyeron/space-shooter-redux/master/PNG/Enemies/enemyRed5.png'),
    ]).then(([player, basic, fast, heavy]) => {
      imagesRef.current = {
        player: player || imagesRef.current.player,
        enemyBasic: basic || imagesRef.current.enemyBasic,
        enemyFast: fast || imagesRef.current.enemyFast,
        enemyHeavy: heavy || imagesRef.current.enemyHeavy,
      };
      setImagesLoaded(true);
    });
  }, []);
  const keysRef = useRef<Record<string, boolean>>({});
  const touchRef = useRef<{x: number, y: number} | null>(null);
  const lastShotTimeRef = useRef<number>(0);

  // Stats tracking for achievements
  const enemiesDestroyedRef = useRef(0);

  // Initialize space environment
  useEffect(() => {
    // Stars
    const stars = [];
    for (let i = 0; i < 150; i++) {
      const colors = ['#ffffff', '#818cf8', '#f472b6', '#fbbf24'];
      stars.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        size: Math.random() * 2 + 0.5,
        speed: Math.random() * 1.5 + 0.2,
        color: colors[Math.floor(Math.random() * colors.length)],
      });
    }
    starsRef.current = stars;

    // Nebulae
    const nebulae = [];
    for (let i = 0; i < 5; i++) {
      nebulae.push({
        x: Math.random() * CANVAS_WIDTH,
        y: Math.random() * CANVAS_HEIGHT,
        size: Math.random() * 300 + 200,
        color: i % 2 === 0 ? 'rgba(16, 185, 129, 0.05)' : 'rgba(168, 85, 247, 0.05)',
        opacity: Math.random() * 0.5 + 0.2,
      });
    }
    nebulaeRef.current = nebulae;
  }, []);

  const spawnEnemy = useCallback(() => {
    if (gameState.status !== GameStatus.PLAYING) return;

    const types = [EnemyType.BASIC, EnemyType.BASIC, EnemyType.BASIC, EnemyType.FAST, EnemyType.HEAVY];
    const type = types[Math.floor(Math.random() * types.length)];
    const config = ENEMY_CONFIGS[type];
    
    // Level scaling
    const speedBoost = (gameState.level - 1) * 0.2;
    const healthBoost = Math.floor((gameState.level - 1) / 3);

    enemiesRef.current.push({
      x: Math.random() * (CANVAS_WIDTH - config.width),
      y: -config.height,
      width: config.width,
      height: config.height,
      speed: config.speed + speedBoost,
      type,
      health: config.health + healthBoost,
      maxHealth: config.health + healthBoost,
      points: config.points,
      color: config.color,
    });
  }, [gameState.level, gameState.status]);

  const spawnPowerUp = useCallback((x: number, y: number) => {
    const type = Math.random() > 0.5 ? PowerUpType.TRIPLE_SHOT : PowerUpType.SHIELD;
    const config = POWERUP_CONFIGS[type];
    powerUpsRef.current.push({
      x,
      y,
      width: 20,
      height: 20,
      speed: 1.5,
      type,
      color: config.color,
    });
  }, []);

  const shoot = useCallback(() => {
    if (gameState.status !== GameStatus.PLAYING) return;
    
    const p = playerRef.current;
    const now = Date.now();
    const shootDelay = p.powerUps.tripleShot > 0 ? 150 : 250; // Faster shooting with powerup

    if (now - lastShotTimeRef.current < shootDelay) return;
    lastShotTimeRef.current = now;

    if (p.powerUps.tripleShot > 0) {
      // Triple shot
      const angles = [-0.2, 0, 0.2];
      angles.forEach(angle => {
        bulletsRef.current.push({
          x: p.x + p.width / 2 - BULLET_WIDTH / 2,
          y: p.y,
          width: BULLET_WIDTH,
          height: BULLET_HEIGHT,
          speed: BULLET_SPEED,
          damage: 1,
          angle,
        });
      });
    } else {
      // Single shot
      bulletsRef.current.push({
        x: p.x + p.width / 2 - BULLET_WIDTH / 2,
        y: p.y,
        width: BULLET_WIDTH,
        height: BULLET_HEIGHT,
        speed: BULLET_SPEED,
        damage: 1,
        angle: 0,
      });
    }
  }, [gameState.status]);

  // Handle Input
  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      keysRef.current[e.code] = true;
      if (e.code === 'Space') shoot();
      if (e.code === 'KeyP') {
        setGameState(prev => ({
          ...prev,
          status: prev.status === GameStatus.PLAYING ? GameStatus.PAUSED : 
                  prev.status === GameStatus.PAUSED ? GameStatus.PLAYING : prev.status
        }));
      }
    };
    const handleKeyUp = (e: KeyboardEvent) => keysRef.current[e.code] = false;

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    return () => {
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
    };
  }, [shoot, setGameState]);

  // Touch controls
  const handleTouchStart = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    touchRef.current = { x: touch.clientX, y: touch.clientY };
    shoot();
  };

  const handleTouchMove = (e: React.TouchEvent) => {
    const touch = e.touches[0];
    if (touchRef.current) {
      const dx = touch.clientX - touchRef.current.x;
      const dy = touch.clientY - touchRef.current.y;
      
      const p = playerRef.current;
      p.x = Math.max(0, Math.min(CANVAS_WIDTH - p.width, p.x + dx));
      p.y = Math.max(0, Math.min(CANVAS_HEIGHT - p.height, p.y + dy));
      
      touchRef.current = { x: touch.clientX, y: touch.clientY };
    }
  };

  const handleTouchEnd = () => {
    touchRef.current = null;
  };

  // Game Loop
  const update = useCallback(() => {
    if (gameState.status !== GameStatus.PLAYING) return;

    const p = playerRef.current;

    // Player movement
    if (keysRef.current['ArrowLeft'] || keysRef.current['KeyA']) p.x -= p.speed;
    if (keysRef.current['ArrowRight'] || keysRef.current['KeyD']) p.x += p.speed;
    if (keysRef.current['ArrowUp'] || keysRef.current['KeyW']) p.y -= p.speed;
    if (keysRef.current['ArrowDown'] || keysRef.current['KeyS']) p.y += p.speed;

    // Boundary check
    p.x = Math.max(0, Math.min(CANVAS_WIDTH - p.width, p.x));
    p.y = Math.max(0, Math.min(CANVAS_HEIGHT - p.height, p.y));

    // Update trail
    trailRef.current.unshift({ x: p.x, y: p.y, opacity: 0.5 });
    if (trailRef.current.length > 10) trailRef.current.pop();
    trailRef.current.forEach(t => t.opacity -= 0.05);
    trailRef.current = trailRef.current.filter(t => t.opacity > 0);

    // Invincibility timer
    if (p.invincible) {
      p.invincibleTimer--;
      if (p.invincibleTimer <= 0) p.invincible = false;
    }

    // Powerup timers
    if (p.powerUps.tripleShot > 0) p.powerUps.tripleShot--;

    // Update stars
    starsRef.current.forEach(s => {
      s.y += s.speed;
      if (s.y > CANVAS_HEIGHT) {
        s.y = 0;
        s.x = Math.random() * CANVAS_WIDTH;
      }
    });

    // Update nebulae (very slow movement)
    nebulaeRef.current.forEach(n => {
      n.y += 0.1;
      if (n.y - n.size > CANVAS_HEIGHT) {
        n.y = -n.size;
        n.x = Math.random() * CANVAS_WIDTH;
      }
    });

    // Update bullets
    bulletsRef.current = bulletsRef.current.filter(b => {
      b.x += Math.sin(b.angle) * b.speed;
      b.y -= Math.cos(b.angle) * b.speed;
      return b.y > -20 && b.x > -20 && b.x < CANVAS_WIDTH + 20;
    });

    // Update enemies
    enemiesRef.current = enemiesRef.current.filter(e => {
      e.y += e.speed;
      
      // Add a small trail for fast enemies
      if (e.type === EnemyType.FAST && Math.random() > 0.5) {
        particlesRef.current.push({
          x: e.x + e.width / 2,
          y: e.y,
          vx: (Math.random() - 0.5) * 1,
          vy: -e.speed * 0.5,
          life: 0.5,
          maxLife: 0.5,
          color: '#60a5fa',
          size: Math.random() * 2,
        });
      }

      // Check if escaped
      if (e.y > CANVAS_HEIGHT) {
        setGameState(prev => ({ ...prev, score: Math.max(0, prev.score - 50) }));
        return false;
      }
      return true;
    });

    // Update powerups
    powerUpsRef.current = powerUpsRef.current.filter(pu => {
      pu.y += pu.speed;
      return pu.y < CANVAS_HEIGHT;
    });

    // Update particles
    particlesRef.current = updateParticles(particlesRef.current);

    // Collision Detection: Bullets vs Enemies
    bulletsRef.current.forEach((b, bIdx) => {
      enemiesRef.current.forEach((e, eIdx) => {
        if (
          b.x < e.x + e.width &&
          b.x + b.width > e.x &&
          b.y < e.y + e.height &&
          b.y + b.height > e.y
        ) {
          // Hit!
          e.health -= b.damage;
          bulletsRef.current.splice(bIdx, 1);
          
          if (e.health <= 0) {
            // Destroyed
            enemiesDestroyedRef.current++;
            particlesRef.current.push(...createExplosion(e.x + e.width/2, e.y + e.height/2, e.color));
            setGameState(prev => ({ ...prev, score: prev.score + e.points }));
            enemiesRef.current.splice(eIdx, 1);

            // Chance to drop powerup
            if (Math.random() < 0.1) spawnPowerUp(e.x, e.y);

            // Achievements
            if (enemiesDestroyedRef.current === 1) onAchievementUnlock('first_blood');
            if (enemiesDestroyedRef.current === 50) onAchievementUnlock('unstoppable');
          }
        }
      });
    });

    // Collision Detection: Player vs Enemies
    if (!p.invincible) {
      enemiesRef.current.forEach((e, eIdx) => {
        if (
          p.x < e.x + e.width &&
          p.x + p.width > e.x &&
          p.y < e.y + e.height &&
          p.y + p.height > e.y
        ) {
          if (p.powerUps.shield) {
            p.powerUps.shield = false;
            particlesRef.current.push(...createExplosion(p.x + p.width/2, p.y + p.height/2, '#a855f7', 20));
          } else {
            setGameState(prev => ({ ...prev, health: prev.health - 1 }));
            if (gameState.health <= 1) {
              setGameState(prev => ({ ...prev, status: GameStatus.GAMEOVER }));
            }
          }
          
          p.invincible = true;
          p.invincibleTimer = INVINCIBILITY_DURATION;
          enemiesRef.current.splice(eIdx, 1);
          particlesRef.current.push(...createExplosion(e.x + e.width/2, e.y + e.height/2, e.color));
        }
      });
    }

    // Collision Detection: Player vs PowerUps
    powerUpsRef.current.forEach((pu, puIdx) => {
      if (
        p.x < pu.x + pu.width &&
        p.x + p.width > pu.x &&
        p.y < pu.y + pu.height &&
        p.y + p.height > pu.y
      ) {
        if (pu.type === PowerUpType.TRIPLE_SHOT) {
          p.powerUps.tripleShot = POWERUP_CONFIGS.TRIPLE_SHOT.duration;
        } else if (pu.type === PowerUpType.SHIELD) {
          p.powerUps.shield = true;
        }
        
        if (p.powerUps.tripleShot > 0 && p.powerUps.shield) onAchievementUnlock('shield_master');
        
        powerUpsRef.current.splice(puIdx, 1);
      }
    });

    // Level progression
    const nextLevelScore = gameState.level * 2000;
    if (gameState.score >= nextLevelScore) {
      setGameState(prev => ({ ...prev, level: prev.level + 1 }));
      enemiesRef.current = []; // Clear screen
      if (gameState.level + 1 === 3) onAchievementUnlock('survivor');
    }

    if (gameState.score >= 5000) onAchievementUnlock('ace');

  }, [gameState.status, gameState.level, gameState.score, gameState.health, setGameState, spawnPowerUp, onAchievementUnlock]);

  const draw = useCallback((ctx: CanvasRenderingContext2D) => {
    ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

    // Draw nebulae
    nebulaeRef.current.forEach(n => {
      const gradient = ctx.createRadialGradient(n.x, n.y, 0, n.x, n.y, n.size);
      gradient.addColorStop(0, n.color);
      gradient.addColorStop(1, 'transparent');
      ctx.fillStyle = gradient;
      ctx.globalAlpha = n.opacity;
      ctx.fillRect(n.x - n.size, n.y - n.size, n.size * 2, n.size * 2);
    });
    ctx.globalAlpha = 1;

    // Draw stars
    starsRef.current.forEach(s => {
      ctx.fillStyle = s.color;
      ctx.globalAlpha = s.speed / 2;
      ctx.beginPath();
      ctx.arc(s.x, s.y, s.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw particles
    particlesRef.current.forEach(p => {
      ctx.globalAlpha = p.life;
      ctx.fillStyle = p.color;
      ctx.beginPath();
      ctx.arc(p.x, p.y, p.size, 0, Math.PI * 2);
      ctx.fill();
    });
    ctx.globalAlpha = 1;

    // Draw powerups
    powerUpsRef.current.forEach(pu => {
      ctx.fillStyle = pu.color;
      ctx.shadowBlur = 15;
      ctx.shadowColor = pu.color;
      ctx.beginPath();
      ctx.arc(pu.x + pu.width/2, pu.y + pu.height/2, pu.width/2, 0, Math.PI * 2);
      ctx.fill();
      
      // Inner glow
      ctx.fillStyle = 'white';
      ctx.beginPath();
      ctx.arc(pu.x + pu.width/2, pu.y + pu.height/2, pu.width/4, 0, Math.PI * 2);
      ctx.fill();
      
      ctx.shadowBlur = 0;
    });

    // Draw enemies
    enemiesRef.current.forEach(e => {
      const enemyImg = e.type === EnemyType.BASIC ? imagesRef.current.enemyBasic :
                       e.type === EnemyType.FAST ? imagesRef.current.enemyFast :
                       imagesRef.current.enemyHeavy;

      ctx.save();
      if (enemyImg) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = e.color;
        ctx.drawImage(enemyImg, e.x, e.y, e.width, e.height);
      } else {
        // Fallback to detailed vector drawing
        ctx.shadowBlur = 15;
        ctx.shadowColor = e.color;
        ctx.fillStyle = e.color;

        if (e.type === EnemyType.BASIC) {
          // Predator Style
          ctx.beginPath();
          ctx.moveTo(e.x + e.width / 2, e.y + e.height); // Nose
          ctx.lineTo(e.x, e.y + e.height * 0.2); // Wing L
          ctx.lineTo(e.x + e.width * 0.3, e.y); // Back L
          ctx.lineTo(e.x + e.width * 0.7, e.y); // Back R
          ctx.lineTo(e.x + e.width, e.y + e.height * 0.2); // Wing R
          ctx.closePath();
          ctx.fill();
          
          // Engine
          ctx.fillStyle = '#60a5fa';
          ctx.beginPath();
          ctx.arc(e.x + e.width / 2, e.y, e.width / 4, 0, Math.PI);
          ctx.fill();
        } else if (e.type === EnemyType.FAST) {
          // Interceptor Style
          ctx.beginPath();
          ctx.moveTo(e.x + e.width / 2, e.y + e.height); // Nose
          ctx.lineTo(e.x + e.width * 0.2, e.y + e.height * 0.5);
          ctx.lineTo(e.x, e.y); // Tail L
          ctx.lineTo(e.x + e.width, e.y); // Tail R
          ctx.lineTo(e.x + e.width * 0.8, e.y + e.height * 0.5);
          ctx.closePath();
          ctx.fill();
          
          // Fast Engine
          ctx.fillStyle = '#93c5fd';
          const flicker = Math.random() * 5;
          ctx.fillRect(e.x + e.width * 0.4, e.y - flicker, e.width * 0.2, flicker + 5);
        } else {
          // Heavy Fortress Style
          ctx.beginPath();
          ctx.roundRect(e.x, e.y, e.width, e.height * 0.7, 5);
          ctx.fill();
          
          // Front cannons
          ctx.fillStyle = '#450a0a';
          ctx.fillRect(e.x + 5, e.y + e.height * 0.6, 8, 10);
          ctx.fillRect(e.x + e.width - 13, e.y + e.height * 0.6, 8, 10);
          
          // Pulsing Core
          const pulse = Math.sin(Date.now() / 150) * 3;
          ctx.fillStyle = '#f87171';
          ctx.shadowColor = '#ef4444';
          ctx.shadowBlur = 10 + pulse;
          ctx.beginPath();
          ctx.arc(e.x + e.width / 2, e.y + e.height * 0.35, e.width * 0.15 + pulse/4, 0, Math.PI * 2);
          ctx.fill();
        }
      }
      ctx.restore();

      // Draw health bar for heavy
      if (e.type === EnemyType.HEAVY) {
        ctx.fillStyle = 'rgba(255, 255, 255, 0.3)';
        ctx.fillRect(e.x, e.y - 10, e.width, 4);
        ctx.fillStyle = '#ef4444';
        ctx.fillRect(e.x, e.y - 10, (e.health / e.maxHealth) * e.width, 4);
      }
      
      ctx.shadowBlur = 0;
    });

    // Draw bullets
    ctx.fillStyle = '#fde047';
    bulletsRef.current.forEach(b => {
      ctx.save();
      ctx.translate(b.x + b.width/2, b.y + b.height/2);
      ctx.rotate(b.angle);
      ctx.shadowBlur = 15;
      ctx.shadowColor = '#fde047';
      ctx.fillRect(-b.width/2, -b.height/2, b.width, b.height);
      
      // Bullet core
      ctx.fillStyle = 'white';
      ctx.fillRect(-b.width/4, -b.height/2, b.width/2, b.height);
      
      ctx.restore();
    });

    // Draw player
    const p = playerRef.current;
    if (!p.invincible || Math.floor(Date.now() / 100) % 2 === 0) {
      ctx.save();
      
      // Draw Trail
      trailRef.current.forEach((t, i) => {
        ctx.globalAlpha = t.opacity;
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(t.x + p.width / 2, t.y);
        ctx.lineTo(t.x, t.y + p.height);
        ctx.lineTo(t.x + p.width, t.y + p.height);
        ctx.closePath();
        ctx.fill();
      });
      ctx.globalAlpha = 1;

      if (imagesRef.current.player) {
        ctx.shadowBlur = 15;
        ctx.shadowColor = '#10b981';
        ctx.drawImage(imagesRef.current.player, p.x, p.y, p.width, p.height);
      } else {
        // Fallback to detailed vector drawing
        ctx.shadowBlur = 25;
        ctx.shadowColor = '#10b981';
        
        // Draw engine fire (Plasma style)
        const fireHeight = 15 + Math.random() * 15;
        const gradient = ctx.createLinearGradient(p.x + p.width/2, p.y + p.height, p.x + p.width/2, p.y + p.height + fireHeight);
        gradient.addColorStop(0, '#34d399');
        gradient.addColorStop(0.5, '#fbbf24');
        gradient.addColorStop(1, 'transparent');
        ctx.fillStyle = gradient;
        
        // Main engine
        ctx.beginPath();
        ctx.moveTo(p.x + p.width * 0.3, p.y + p.height);
        ctx.lineTo(p.x + p.width * 0.5, p.y + p.height + fireHeight);
        ctx.lineTo(p.x + p.width * 0.7, p.y + p.height);
        ctx.fill();

        // Side wings
        ctx.fillStyle = '#065f46';
        ctx.beginPath();
        ctx.moveTo(p.x, p.y + p.height * 0.8);
        ctx.lineTo(p.x - 10, p.y + p.height + 5);
        ctx.lineTo(p.x + 10, p.y + p.height);
        ctx.closePath();
        ctx.fill();
        
        ctx.beginPath();
        ctx.moveTo(p.x + p.width, p.y + p.height * 0.8);
        ctx.lineTo(p.x + p.width + 10, p.y + p.height + 5);
        ctx.lineTo(p.x + p.width - 10, p.y + p.height);
        ctx.closePath();
        ctx.fill();

        // Main ship body
        ctx.fillStyle = '#10b981';
        ctx.beginPath();
        ctx.moveTo(p.x + p.width / 2, p.y); // Nose
        ctx.lineTo(p.x + p.width * 0.2, p.y + p.height * 0.3); // Shoulder L
        ctx.lineTo(p.x, p.y + p.height); // Bottom L
        ctx.lineTo(p.x + p.width / 2, p.y + p.height * 0.8); // Inner notch
        ctx.lineTo(p.x + p.width, p.y + p.height); // Bottom R
        ctx.lineTo(p.x + p.width * 0.8, p.y + p.height * 0.3); // Shoulder R
        ctx.closePath();
        ctx.fill();

        // Cockpit / Energy Core
        const corePulse = Math.sin(Date.now() / 200) * 2;
        ctx.fillStyle = '#ecfdf5';
        ctx.shadowColor = '#6ee7b7';
        ctx.shadowBlur = 15 + corePulse;
        ctx.beginPath();
        ctx.arc(p.x + p.width / 2, p.y + p.height * 0.5, p.width * 0.12 + corePulse/4, 0, Math.PI * 2);
        ctx.fill();
        
        // Detail lines
        ctx.strokeStyle = '#064e3b';
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(p.x + p.width / 2, p.y + 5);
        ctx.lineTo(p.x + p.width / 2, p.y + p.height * 0.4);
        ctx.stroke();
      }

      // Draw shield
      if (p.powerUps.shield) {
        ctx.strokeStyle = 'rgba(168, 85, 247, 0.8)';
        ctx.lineWidth = 3;
        ctx.shadowColor = '#a855f7';
        ctx.shadowBlur = 20;
        ctx.beginPath();
        ctx.arc(p.x + p.width / 2, p.y + p.height / 2, p.width * 0.8, 0, Math.PI * 2);
        ctx.stroke();
        
        // Shield ripples
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.arc(p.x + p.width / 2, p.y + p.height / 2, p.width * (0.8 + Math.sin(Date.now() / 200) * 0.05), 0, Math.PI * 2);
        ctx.stroke();
      }

      ctx.restore();
    }

  }, []);

  const animate = useCallback(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    update();
    draw(ctx);
    requestRef.current = requestAnimationFrame(animate);
  }, [update, draw]);

  useEffect(() => {
    requestRef.current = requestAnimationFrame(animate);
    return () => {
      if (requestRef.current) cancelAnimationFrame(requestRef.current);
    };
  }, [animate]);

  // Spawn loop
  useEffect(() => {
    if (gameState.status !== GameStatus.PLAYING) return;
    
    const spawnInterval = setInterval(() => {
      spawnEnemy();
    }, Math.max(500, 1500 - (gameState.level * 100)));

    return () => clearInterval(spawnInterval);
  }, [gameState.status, gameState.level, spawnEnemy]);

  return (
    <div className="relative w-full h-full flex items-center justify-center bg-black overflow-hidden rounded-xl border border-white/10 shadow-2xl">
      <canvas
        ref={canvasRef}
        width={CANVAS_WIDTH}
        height={CANVAS_HEIGHT}
        className="max-w-full max-h-full object-contain cursor-none"
        onTouchStart={handleTouchStart}
        onTouchMove={handleTouchMove}
        onTouchEnd={handleTouchEnd}
      />
    </div>
  );
};

export default GameCanvas;
