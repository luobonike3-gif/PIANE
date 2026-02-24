import React, { useState, useEffect, useCallback } from 'react';
import { motion, AnimatePresence } from 'motion/react';
import { 
  Trophy, 
  Heart, 
  Play, 
  Pause, 
  RotateCcw, 
  Shield, 
  Zap, 
  Gamepad2, 
  Info,
  ChevronRight
} from 'lucide-react';
import GameCanvas from './components/GameCanvas';
import { GameStatus, GameState, Achievement } from './types';
import { PLAYER_INITIAL_HEALTH, INITIAL_ACHIEVEMENTS } from './constants';

export default function App() {
  const [gameState, setGameState] = useState<GameState>({
    score: 0,
    health: PLAYER_INITIAL_HEALTH,
    level: 1,
    status: GameStatus.START,
    achievements: INITIAL_ACHIEVEMENTS,
    highScore: parseInt(localStorage.getItem('tina_high_score') || '0'),
  });

  const [lastAchievement, setLastAchievement] = useState<Achievement | null>(null);

  const handleAchievementUnlock = useCallback((id: string) => {
    setGameState(prev => {
      const achievement = prev.achievements.find(a => a.id === id);
      if (achievement && !achievement.unlocked) {
        const updatedAchievements = prev.achievements.map(a => 
          a.id === id ? { ...a, unlocked: true } : a
        );
        setLastAchievement(achievement);
        setTimeout(() => setLastAchievement(null), 3000);
        return { ...prev, achievements: updatedAchievements };
      }
      return prev;
    });
  }, []);

  const startGame = () => {
    setGameState(prev => ({
      ...prev,
      score: 0,
      health: PLAYER_INITIAL_HEALTH,
      level: 1,
      status: GameStatus.PLAYING,
    }));
  };

  const restartGame = () => {
    startGame();
  };

  useEffect(() => {
    if (gameState.status === GameStatus.GAMEOVER) {
      if (gameState.score > gameState.highScore) {
        localStorage.setItem('tina_high_score', gameState.score.toString());
        setGameState(prev => ({ ...prev, highScore: prev.score }));
      }
    }
  }, [gameState.status, gameState.score, gameState.highScore]);

  return (
    <div className="min-h-screen bg-[#050505] text-white font-sans selection:bg-emerald-500/30 overflow-hidden flex flex-col lg:flex-row">
      {/* Sidebar for Desktop */}
      <aside className="hidden lg:flex flex-col w-80 border-r border-white/10 bg-black/40 backdrop-blur-xl p-6 gap-8 overflow-y-auto">
        <div className="space-y-2">
          <h1 className="text-3xl font-bold tracking-tighter bg-gradient-to-br from-emerald-400 to-cyan-400 bg-clip-text text-transparent">
            TINA 星际先锋
          </h1>
          <p className="text-xs text-white/40 uppercase tracking-widest font-semibold">Star Pioneer v1.0</p>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider flex items-center gap-2">
            <Gamepad2 size={16} /> 操作指南
          </h2>
          <div className="grid grid-cols-2 gap-2 text-xs">
            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <span className="block text-white/40 mb-1">移动</span>
              <span className="font-mono text-emerald-400">WASD / 方向键</span>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <span className="block text-white/40 mb-1">射击</span>
              <span className="font-mono text-emerald-400">空格键</span>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <span className="block text-white/40 mb-1">暂停</span>
              <span className="font-mono text-emerald-400">P 键</span>
            </div>
            <div className="p-3 rounded-lg bg-white/5 border border-white/10">
              <span className="block text-white/40 mb-1">移动端</span>
              <span className="font-mono text-emerald-400">触摸拖拽</span>
            </div>
          </div>
        </div>

        <div className="space-y-4">
          <h2 className="text-sm font-semibold text-white/60 uppercase tracking-wider flex items-center gap-2">
            <Zap size={16} /> 道具说明
          </h2>
          <div className="space-y-2">
            <div className="flex items-center gap-3 p-3 rounded-xl bg-emerald-500/10 border border-emerald-500/20">
              <div className="w-8 h-8 rounded-full bg-emerald-500 flex items-center justify-center shadow-[0_0_15px_rgba(16,185,129,0.5)]">
                <Zap size={16} className="text-black" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-emerald-400">三向子弹</p>
                <p className="text-white/40">大幅增强火力覆盖范围</p>
              </div>
            </div>
            <div className="flex items-center gap-3 p-3 rounded-xl bg-purple-500/10 border border-purple-500/20">
              <div className="w-8 h-8 rounded-full bg-purple-500 flex items-center justify-center shadow-[0_0_15px_rgba(168,85,247,0.5)]">
                <Shield size={16} className="text-black" />
              </div>
              <div className="text-xs">
                <p className="font-bold text-purple-400">能量护盾</p>
                <p className="text-white/40">抵挡一次敌机撞击伤害</p>
              </div>
            </div>
          </div>
        </div>

        <div className="mt-auto pt-6 border-t border-white/10">
          <div className="flex items-center justify-between text-xs text-white/40">
            <span>最高得分</span>
            <span className="font-mono text-white font-bold">{gameState.highScore}</span>
          </div>
        </div>
      </aside>

      {/* Main Game Area */}
      <main className="flex-1 relative flex flex-col p-4 lg:p-8 gap-4">
        {/* HUD */}
        <div className="flex items-center justify-between bg-white/5 backdrop-blur-md border border-white/10 rounded-2xl p-4 lg:px-8">
          <div className="flex items-center gap-6">
            <div className="space-y-1">
              <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Score</p>
              <p className="text-2xl font-mono font-bold text-emerald-400 tracking-tighter">{gameState.score.toString().padStart(6, '0')}</p>
            </div>
            <div className="h-8 w-px bg-white/10 hidden sm:block" />
            <div className="space-y-1 hidden sm:block">
              <p className="text-[10px] uppercase tracking-widest text-white/40 font-bold">Level</p>
              <p className="text-2xl font-mono font-bold text-cyan-400">{gameState.level}</p>
            </div>
          </div>

          <div className="flex items-center gap-4">
            <div className="flex gap-1">
              {[...Array(PLAYER_INITIAL_HEALTH)].map((_, i) => (
                <Heart 
                  key={i} 
                  size={20} 
                  className={i < gameState.health ? "text-red-500 fill-red-500 drop-shadow-[0_0_8px_rgba(239,68,68,0.6)]" : "text-white/10"} 
                />
              ))}
            </div>
            <button 
              onClick={() => setGameState(prev => ({ 
                ...prev, 
                status: prev.status === GameStatus.PLAYING ? GameStatus.PAUSED : 
                        prev.status === GameStatus.PAUSED ? GameStatus.PLAYING : prev.status 
              }))}
              className="p-2 rounded-full hover:bg-white/10 transition-colors"
            >
              {gameState.status === GameStatus.PAUSED ? <Play size={20} /> : <Pause size={20} />}
            </button>
          </div>
        </div>

        {/* Game Canvas Container */}
        <div className="flex-1 relative min-h-[400px]">
          <GameCanvas 
            gameState={gameState} 
            setGameState={setGameState} 
            onAchievementUnlock={handleAchievementUnlock}
          />

          {/* Overlays */}
          <AnimatePresence>
            {gameState.status === GameStatus.START && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 flex items-center justify-center bg-black/60 backdrop-blur-sm rounded-xl"
              >
                <div className="text-center space-y-8 max-w-md px-6">
                  <motion.div
                    initial={{ y: 20 }}
                    animate={{ y: 0 }}
                    className="space-y-2"
                  >
                    <h2 className="text-5xl font-black tracking-tighter italic">TINA</h2>
                    <p className="text-emerald-400 font-bold tracking-[0.3em] uppercase">星际先锋</p>
                  </motion.div>
                  
                  <p className="text-sm text-white/60 leading-relaxed">
                    驾驶最先进的 Tina 号战机，在无尽的星海中抵御外星敌机的入侵。收集能量核心，解锁终极火力。
                  </p>

                  <button 
                    onClick={startGame}
                    className="group relative px-8 py-4 bg-emerald-500 text-black font-bold rounded-full overflow-hidden transition-all hover:scale-105 active:scale-95 shadow-[0_0_30px_rgba(16,185,129,0.4)]"
                  >
                    <span className="relative z-10 flex items-center gap-2">
                      开始航行 <ChevronRight size={20} />
                    </span>
                    <div className="absolute inset-0 bg-gradient-to-r from-emerald-400 to-cyan-400 opacity-0 group-hover:opacity-100 transition-opacity" />
                  </button>

                  <div className="lg:hidden grid grid-cols-2 gap-4 pt-4">
                    <div className="text-left space-y-1">
                      <p className="text-[10px] text-white/40 uppercase font-bold">移动</p>
                      <p className="text-xs">触摸拖拽战机</p>
                    </div>
                    <div className="text-left space-y-1">
                      <p className="text-[10px] text-white/40 uppercase font-bold">射击</p>
                      <p className="text-xs">点击屏幕发射</p>
                    </div>
                  </div>
                </div>
              </motion.div>
            )}

            {gameState.status === GameStatus.PAUSED && (
              <motion.div 
                initial={{ opacity: 0 }}
                animate={{ opacity: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 flex items-center justify-center bg-black/40 backdrop-blur-md rounded-xl"
              >
                <div className="text-center space-y-6">
                  <h2 className="text-4xl font-bold tracking-tighter">游戏暂停</h2>
                  <div className="flex gap-4">
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, status: GameStatus.PLAYING }))}
                      className="px-8 py-3 bg-white text-black font-bold rounded-full hover:scale-105 transition-transform"
                    >
                      继续游戏
                    </button>
                    <button 
                      onClick={() => setGameState(prev => ({ ...prev, status: GameStatus.START }))}
                      className="px-8 py-3 bg-white/10 border border-white/20 font-bold rounded-full hover:bg-white/20 transition-all"
                    >
                      退出
                    </button>
                  </div>
                </div>
              </motion.div>
            )}

            {gameState.status === GameStatus.GAMEOVER && (
              <motion.div 
                initial={{ opacity: 0, scale: 0.9 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0 }}
                className="absolute inset-0 z-20 flex items-center justify-center bg-black/80 backdrop-blur-xl rounded-xl"
              >
                <div className="text-center space-y-8 max-w-lg px-6">
                  <div className="space-y-2">
                    <h2 className="text-6xl font-black tracking-tighter text-red-500 italic">MISSION FAILED</h2>
                    <p className="text-white/40 uppercase tracking-widest font-bold">战机已坠毁</p>
                  </div>

                  <div className="grid grid-cols-2 gap-4">
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                      <p className="text-[10px] text-white/40 uppercase font-bold mb-1">最终得分</p>
                      <p className="text-3xl font-mono font-bold text-emerald-400">{gameState.score}</p>
                    </div>
                    <div className="p-4 rounded-2xl bg-white/5 border border-white/10">
                      <p className="text-[10px] text-white/40 uppercase font-bold mb-1">到达关卡</p>
                      <p className="text-3xl font-mono font-bold text-cyan-400">{gameState.level}</p>
                    </div>
                  </div>

                  <div className="space-y-4">
                    <p className="text-[10px] text-white/40 uppercase font-bold tracking-widest">获得成就</p>
                    <div className="flex flex-wrap justify-center gap-2">
                      {gameState.achievements.filter(a => a.unlocked).map(a => (
                        <div key={a.id} className="px-3 py-1.5 rounded-full bg-emerald-500/10 border border-emerald-500/30 text-[10px] font-bold text-emerald-400 flex items-center gap-1.5">
                          <Trophy size={12} /> {a.title}
                        </div>
                      ))}
                      {gameState.achievements.filter(a => a.unlocked).length === 0 && (
                        <p className="text-xs text-white/20">本次飞行未解锁成就</p>
                      )}
                    </div>
                  </div>

                  <button 
                    onClick={restartGame}
                    className="flex items-center gap-2 mx-auto px-10 py-4 bg-white text-black font-bold rounded-full hover:scale-105 active:scale-95 transition-all shadow-[0_0_30px_rgba(255,255,255,0.2)]"
                  >
                    <RotateCcw size={20} /> 再次尝试
                  </button>
                </div>
              </motion.div>
            )}
          </AnimatePresence>

          {/* Achievement Popup */}
          <AnimatePresence>
            {lastAchievement && (
              <motion.div
                initial={{ y: 100, opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: -20, opacity: 0 }}
                className="absolute bottom-8 left-1/2 -translate-x-1/2 z-50 flex items-center gap-4 p-4 bg-emerald-500 text-black rounded-2xl shadow-[0_0_40px_rgba(16,185,129,0.5)] min-w-[280px]"
              >
                <div className="w-12 h-12 rounded-xl bg-black/10 flex items-center justify-center">
                  <Trophy size={24} />
                </div>
                <div>
                  <p className="text-[10px] uppercase font-black opacity-60">成就解锁</p>
                  <p className="font-bold text-lg leading-tight">{lastAchievement.title}</p>
                  <p className="text-xs opacity-80">{lastAchievement.description}</p>
                </div>
              </motion.div>
            )}
          </AnimatePresence>
        </div>

        {/* Mobile Info Bar */}
        <div className="lg:hidden flex items-center justify-between text-[10px] text-white/40 px-2">
          <div className="flex items-center gap-4">
            <span>最高分: {gameState.highScore}</span>
            <span>成就: {gameState.achievements.filter(a => a.unlocked).length}/{gameState.achievements.length}</span>
          </div>
          <div className="flex items-center gap-1">
            <Info size={10} /> 触摸控制
          </div>
        </div>
      </main>
    </div>
  );
}
