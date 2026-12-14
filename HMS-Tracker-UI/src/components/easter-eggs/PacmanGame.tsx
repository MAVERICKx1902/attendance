import React, { useEffect, useRef, useState, useCallback } from 'react';
import { X, Volume2, VolumeX, RotateCcw } from 'lucide-react';

export interface PacmanGameProps {
  onExit: () => void;
}

// 19x22 Maze Grid
// 1 = Wall, 2 = Pellet, 3 = Power Pellet, 0 = Empty/Tunnel, 4 = Ghost House
const MAZE_GRID = [
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1],
  [1,3,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,3,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,2,1,1,1,1,1,2,1,2,1,1,2,1],
  [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
  [1,1,1,1,2,1,1,1,0,1,0,1,1,1,2,1,1,1,1],
  [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
  [1,1,1,1,2,1,0,1,1,4,1,1,0,1,2,1,1,1,1],
  [0,0,0,0,2,0,0,1,4,4,4,1,0,0,2,0,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
  [0,0,0,1,2,1,0,0,0,0,0,0,0,1,2,1,0,0,0],
  [1,1,1,1,2,1,0,1,1,1,1,1,0,1,2,1,1,1,1],
  [1,2,2,2,2,2,2,2,2,1,2,2,2,2,2,2,2,2,1],
  [1,2,1,1,2,1,1,1,2,1,2,1,1,1,2,1,1,2,1],
  [1,3,2,1,2,2,2,2,2,0,2,2,2,2,2,1,2,3,1],
  [1,1,2,1,2,1,2,1,1,1,1,1,2,1,2,1,2,1,1],
  [1,2,2,2,2,1,2,2,2,1,2,2,2,1,2,2,2,2,1],
  [1,2,1,1,1,1,1,1,2,1,2,1,1,1,1,1,1,2,1],
  [1,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,2,1],
  [1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1,1]
];

const COLS = 19;
const ROWS = 22;

interface Ghost {
  id: string;
  name: string;
  x: number;
  y: number;
  dirX: number;
  dirY: number;
  baseColor: string;
  isFrightened: boolean;
  frightenedTimer: number;
  isEaten: boolean;
  homeX: number;
  homeY: number;
}

export const PacmanGame: React.FC<PacmanGameProps> = ({ onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('attendo_pacman_hi') || '1200', 10);
  });
  const [lives, setLives] = useState(3);
  const [gameOver, setGameOver] = useState(false);
  const [soundEnabled, setSoundEnabled] = useState(true);

  // Audio Context Ref for procedural sound synthesis
  const audioCtxRef = useRef<AudioContext | null>(null);

  const initAudio = useCallback(() => {
    if (!audioCtxRef.current) {
      const AudioCtx = window.AudioContext || (window as any).webkitAudioContext;
      if (AudioCtx) {
        audioCtxRef.current = new AudioCtx();
      }
    }
  }, []);

  const playChompSound = useCallback(
    (highPitch: boolean) => {
      if (!soundEnabled) return;
      initAudio();
      const ctx = audioCtxRef.current;
      if (!ctx || ctx.state === 'suspended') {
        ctx?.resume();
        return;
      }
      try {
        const osc = ctx.createOscillator();
        const gain = ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(highPitch ? 480 : 320, ctx.currentTime);
        osc.frequency.exponentialRampToValueAtTime(140, ctx.currentTime + 0.08);
        gain.gain.setValueAtTime(0.08, ctx.currentTime);
        gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.08);
        osc.connect(gain);
        gain.connect(ctx.destination);
        osc.start();
        osc.stop(ctx.currentTime + 0.09);
      } catch (err) {}
    },
    [soundEnabled, initAudio]
  );

  const playPowerSound = useCallback(() => {
    if (!soundEnabled) return;
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sine';
      osc.frequency.setValueAtTime(220, ctx.currentTime);
      osc.frequency.linearRampToValueAtTime(880, ctx.currentTime + 0.25);
      gain.gain.setValueAtTime(0.12, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.25);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.26);
    } catch (err) {}
  }, [soundEnabled, initAudio]);

  const playDeathSound = useCallback(() => {
    if (!soundEnabled) return;
    initAudio();
    const ctx = audioCtxRef.current;
    if (!ctx) return;
    try {
      const osc = ctx.createOscillator();
      const gain = ctx.createGain();
      osc.type = 'sawtooth';
      osc.frequency.setValueAtTime(500, ctx.currentTime);
      osc.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.55);
      gain.gain.setValueAtTime(0.15, ctx.currentTime);
      gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.55);
      osc.connect(gain);
      gain.connect(ctx.destination);
      osc.start();
      osc.stop(ctx.currentTime + 0.56);
    } catch (err) {}
  }, [soundEnabled, initAudio]);

  // Main Game Loop & State
  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    // Deep clone maze
    let maze = MAZE_GRID.map(row => [...row]);

    // Pacman state
    let pacman = {
      x: 9,
      y: 16,
      dirX: 0,
      dirY: 0,
      nextDirX: 0,
      nextDirY: 0,
      mouthAngle: 0.2,
      mouthSpeed: 0.04,
      mouthClosing: false
    };

    // 4 Ghosts: Blinky (Red), Pinky (Pink), Inky (Cyan), Clyde (Orange)
    let ghosts: Ghost[] = [
      { id: 'blinky', name: 'Blinky', x: 9, y: 8, dirX: 1, dirY: 0, baseColor: '#FF0000', isFrightened: false, frightenedTimer: 0, isEaten: false, homeX: 9, homeY: 8 },
      { id: 'pinky',  name: 'Pinky',  x: 8, y: 10, dirX: 0, dirY: -1, baseColor: '#FFB8FF', isFrightened: false, frightenedTimer: 0, isEaten: false, homeX: 8, homeY: 10 },
      { id: 'inky',   name: 'Inky',   x: 9, y: 10, dirX: 0, dirY: -1, baseColor: '#00FFFF', isFrightened: false, frightenedTimer: 0, isEaten: false, homeX: 9, homeY: 10 },
      { id: 'clyde',  name: 'Clyde',  x: 10, y: 10, dirX: -1, dirY: 0, baseColor: '#FFB852', isFrightened: false, frightenedTimer: 0, isEaten: false, homeX: 10, homeY: 10 }
    ];

    let currentScore = 0;
    let currentLives = 3;
    let chompToggle = false;
    let pelletsLeft = 0;
    maze.forEach(r => r.forEach(c => { if (c === 2 || c === 3) pelletsLeft++; }));

    let lastTime = performance.now();
    let moveAccum = 0;
    let ghostAccum = 0;
    const MOVE_INTERVAL = 145; // ms per cell move for pacman
    const GHOST_INTERVAL = 175;

    let animId: number;

    const canMoveTo = (tx: number, ty: number) => {
      // Wrap-around tunnels
      if (tx < 0 || tx >= COLS) return true;
      if (ty < 0 || ty >= ROWS) return false;
      return maze[ty][tx] !== 1;
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      initAudio();
      switch (e.key) {
        case 'ArrowUp':
        case 'w':
        case 'W':
          pacman.nextDirX = 0;
          pacman.nextDirY = -1;
          e.preventDefault();
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          pacman.nextDirX = 0;
          pacman.nextDirY = 1;
          e.preventDefault();
          break;
        case 'ArrowLeft':
        case 'a':
        case 'A':
          pacman.nextDirX = -1;
          pacman.nextDirY = 0;
          e.preventDefault();
          break;
        case 'ArrowRight':
        case 'd':
        case 'D':
          pacman.nextDirX = 1;
          pacman.nextDirY = 0;
          e.preventDefault();
          break;
        case 'Escape':
          onExit();
          break;
      }
    };

    window.addEventListener('keydown', handleKeyDown);

    // Touch Swipe Handling
    let touchStartX = 0;
    let touchStartY = 0;
    const handleTouchStart = (e: TouchEvent) => {
      initAudio();
      touchStartX = e.touches[0].clientX;
      touchStartY = e.touches[0].clientY;
    };
    const handleTouchEnd = (e: TouchEvent) => {
      const dx = e.changedTouches[0].clientX - touchStartX;
      const dy = e.changedTouches[0].clientY - touchStartY;
      if (Math.abs(dx) > Math.abs(dy)) {
        if (dx > 20) { pacman.nextDirX = 1; pacman.nextDirY = 0; }
        else if (dx < -20) { pacman.nextDirX = -1; pacman.nextDirY = 0; }
      } else {
        if (dy > 20) { pacman.nextDirX = 0; pacman.nextDirY = 1; }
        else if (dy < -20) { pacman.nextDirX = 0; pacman.nextDirY = -1; }
      }
    };

    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });
    canvas.addEventListener('touchend', handleTouchEnd, { passive: true });

    // Main Update & Render
    const update = (time: number) => {
      const dt = time - lastTime;
      lastTime = time;

      moveAccum += dt;
      ghostAccum += dt;

      // Pacman Movement
      if (moveAccum >= MOVE_INTERVAL) {
        moveAccum -= MOVE_INTERVAL;

        // Try queued direction first
        if (canMoveTo(pacman.x + pacman.nextDirX, pacman.y + pacman.nextDirY)) {
          pacman.dirX = pacman.nextDirX;
          pacman.dirY = pacman.nextDirY;
        }

        if (canMoveTo(pacman.x + pacman.dirX, pacman.y + pacman.dirY)) {
          pacman.x += pacman.dirX;
          pacman.y += pacman.dirY;

          // Wrap-around tunnel
          if (pacman.x < 0) pacman.x = COLS - 1;
          if (pacman.x >= COLS) pacman.x = 0;

          // Eat pellet
          const cell = maze[pacman.y][pacman.x];
          if (cell === 2) {
            maze[pacman.y][pacman.x] = 0;
            currentScore += 10;
            pelletsLeft--;
            setScore(currentScore);
            chompToggle = !chompToggle;
            playChompSound(chompToggle);
          } else if (cell === 3) {
            // Power Pellet!
            maze[pacman.y][pacman.x] = 0;
            currentScore += 50;
            pelletsLeft--;
            setScore(currentScore);
            playPowerSound();
            ghosts.forEach(g => {
              if (!g.isEaten) {
                g.isFrightened = true;
                g.frightenedTimer = 38; // ~6 seconds
              }
            });
          }

          if (pelletsLeft <= 0) {
            // Level cleared! Respawn pellets
            maze = MAZE_GRID.map(row => [...row]);
            maze.forEach(r => r.forEach(c => { if (c === 2 || c === 3) pelletsLeft++; }));
            pacman.x = 9;
            pacman.y = 16;
          }
        }
      }

      // Ghosts AI Movement
      if (ghostAccum >= GHOST_INTERVAL) {
        ghostAccum -= GHOST_INTERVAL;

        ghosts.forEach(ghost => {
          if (ghost.frightenedTimer > 0) {
            ghost.frightenedTimer--;
            if (ghost.frightenedTimer <= 0) ghost.isFrightened = false;
          }

          if (ghost.isEaten) {
            // Return to home
            if (ghost.x === ghost.homeX && ghost.y === ghost.homeY) {
              ghost.isEaten = false;
              ghost.isFrightened = false;
            } else {
              ghost.dirX = Math.sign(ghost.homeX - ghost.x);
              ghost.dirY = ghost.dirX === 0 ? Math.sign(ghost.homeY - ghost.y) : 0;
              ghost.x += ghost.dirX;
              ghost.y += ghost.dirY;
              return;
            }
          }

          // Available movement directions
          const dirs = [
            { x: 0, y: -1 },
            { x: 0, y: 1 },
            { x: -1, y: 0 },
            { x: 1, y: 0 }
          ].filter(d => {
            // Prevent exact 180 reverse unless trapped
            if (d.x === -ghost.dirX && d.y === -ghost.dirY) return false;
            return canMoveTo(ghost.x + d.x, ghost.y + d.y);
          });

          if (dirs.length > 0) {
            let chosen = dirs[Math.floor(Math.random() * dirs.length)];
            // Target pacman when not frightened
            if (!ghost.isFrightened && Math.random() < 0.65) {
              dirs.sort((a, b) => {
                const distA = Math.hypot(ghost.x + a.x - pacman.x, ghost.y + a.y - pacman.y);
                const distB = Math.hypot(ghost.x + b.x - pacman.x, ghost.y + b.y - pacman.y);
                return distA - distB;
              });
              chosen = dirs[0];
            }
            ghost.dirX = chosen.x;
            ghost.dirY = chosen.y;
            ghost.x += ghost.dirX;
            ghost.y += ghost.dirY;
            if (ghost.x < 0) ghost.x = COLS - 1;
            if (ghost.x >= COLS) ghost.x = 0;
          }
        });

        // Collision Check: Pacman vs Ghosts
        ghosts.forEach(ghost => {
          if (ghost.x === pacman.x && ghost.y === pacman.y) {
            if (ghost.isFrightened && !ghost.isEaten) {
              // Ghost Eaten!
              ghost.isEaten = true;
              currentScore += 200;
              setScore(currentScore);
              playPowerSound();
            } else if (!ghost.isEaten) {
              // Pacman Caught!
              playDeathSound();
              currentLives--;
              setLives(currentLives);
              if (currentLives <= 0) {
                setGameOver(true);
                if (currentScore > highScore) {
                  setHighScore(currentScore);
                  localStorage.setItem('attendo_pacman_hi', currentScore.toString());
                }
              } else {
                pacman.x = 9;
                pacman.y = 16;
                pacman.dirX = 0;
                pacman.dirY = 0;
                ghosts.forEach(g => { g.x = g.homeX; g.y = g.homeY; });
              }
            }
          }
        });
      }

      // Animated Pacman Mouth
      if (pacman.mouthClosing) {
        pacman.mouthAngle -= pacman.mouthSpeed;
        if (pacman.mouthAngle <= 0.04) pacman.mouthClosing = false;
      } else {
        pacman.mouthAngle += pacman.mouthSpeed;
        if (pacman.mouthAngle >= 0.35) pacman.mouthClosing = true;
      }

      // ================= RENDER PASS =================
      const cellW = canvas.width / COLS;
      const cellH = canvas.height / ROWS;

      // Dark arcade background
      ctx.fillStyle = '#05070e';
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Draw Maze Walls & Pellets
      for (let r = 0; r < ROWS; r++) {
        for (let c = 0; c < COLS; c++) {
          const val = maze[r][c];
          const x = c * cellW;
          const y = r * cellH;

          if (val === 1) {
            // Double-lined neon blue wall
            ctx.strokeStyle = '#0044FF';
            ctx.lineWidth = 2.5;
            ctx.strokeRect(x + 2, y + 2, cellW - 4, cellH - 4);
            ctx.fillStyle = '#061033';
            ctx.fillRect(x + 3, y + 3, cellW - 6, cellH - 6);
          } else if (val === 2) {
            // Pellet
            ctx.fillStyle = '#FFB897';
            ctx.beginPath();
            ctx.arc(x + cellW / 2, y + cellH / 2, 2.2, 0, Math.PI * 2);
            ctx.fill();
          } else if (val === 3) {
            // Blinking Power Pellet
            const pulse = (Math.sin(time * 0.008) + 1) * 0.5;
            ctx.fillStyle = `rgba(255, 184, 151, ${0.4 + pulse * 0.6})`;
            ctx.beginPath();
            ctx.arc(x + cellW / 2, y + cellH / 2, 5.5 + pulse * 1.5, 0, Math.PI * 2);
            ctx.fill();
          } else if (val === 4) {
            // Ghost house gate
            ctx.fillStyle = '#FFB8FF';
            ctx.fillRect(x, y + cellH / 2 - 1, cellW, 2);
          }
        }
      }

      // Draw Ghosts
      ghosts.forEach(g => {
        const gx = g.x * cellW + cellW / 2;
        const gy = g.y * cellH + cellH / 2;
        const radius = cellW * 0.42;

        if (g.isEaten) {
          // Just eyes
          ctx.fillStyle = '#FFFFFF';
          ctx.beginPath();
          ctx.arc(gx - 3, gy - 2, 3, 0, Math.PI * 2);
          ctx.arc(gx + 3, gy - 2, 3, 0, Math.PI * 2);
          ctx.fill();
          ctx.fillStyle = '#0000FF';
          ctx.beginPath();
          ctx.arc(gx - 3 + g.dirX, gy - 2 + g.dirY, 1.5, 0, Math.PI * 2);
          ctx.arc(gx + 3 + g.dirX, gy - 2 + g.dirY, 1.5, 0, Math.PI * 2);
          ctx.fill();
          return;
        }

        // Ghost Body
        let color = g.baseColor;
        if (g.isFrightened) {
          color = g.frightenedTimer < 12 && Math.floor(time / 160) % 2 === 0 ? '#FFFFFF' : '#0033FF';
        }

        ctx.fillStyle = color;
        ctx.beginPath();
        ctx.arc(gx, gy - 2, radius, Math.PI, 0, false);
        ctx.lineTo(gx + radius, gy + radius);
        // Tentacle waves
        ctx.lineTo(gx + radius * 0.5, gy + radius * 0.7);
        ctx.lineTo(gx, gy + radius);
        ctx.lineTo(gx - radius * 0.5, gy + radius * 0.7);
        ctx.lineTo(gx - radius, gy + radius);
        ctx.closePath();
        ctx.fill();

        // Eyes
        ctx.fillStyle = '#FFFFFF';
        ctx.beginPath();
        ctx.arc(gx - 4, gy - 3, 3.2, 0, Math.PI * 2);
        ctx.arc(gx + 4, gy - 3, 3.2, 0, Math.PI * 2);
        ctx.fill();

        ctx.fillStyle = g.isFrightened ? '#FF8888' : '#0000AA';
        ctx.beginPath();
        ctx.arc(gx - 4 + g.dirX * 1.5, gy - 3 + g.dirY * 1.5, 1.6, 0, Math.PI * 2);
        ctx.arc(gx + 4 + g.dirX * 1.5, gy - 3 + g.dirY * 1.5, 1.6, 0, Math.PI * 2);
        ctx.fill();
      });

      // Draw Pac-Man
      if (currentLives > 0) {
        const px = pacman.x * cellW + cellW / 2;
        const py = pacman.y * cellH + cellH / 2;
        const radius = cellW * 0.44;

        let baseRot = 0;
        if (pacman.dirX === 1) baseRot = 0;
        else if (pacman.dirX === -1) baseRot = Math.PI;
        else if (pacman.dirY === 1) baseRot = Math.PI * 0.5;
        else if (pacman.dirY === -1) baseRot = Math.PI * 1.5;

        ctx.fillStyle = '#FFD700';
        ctx.beginPath();
        ctx.arc(
          px,
          py,
          radius,
          baseRot + pacman.mouthAngle * Math.PI,
          baseRot + (2 - pacman.mouthAngle) * Math.PI
        );
        ctx.lineTo(px, py);
        ctx.closePath();
        ctx.fill();
      }

      if (!gameOver) {
        animId = requestAnimationFrame(update);
      }
    };

    animId = requestAnimationFrame(update);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      canvas.removeEventListener('touchstart', handleTouchStart);
      canvas.removeEventListener('touchend', handleTouchEnd);
    };
  }, [onExit, gameOver, playChompSound, playPowerSound, playDeathSound, initAudio, highScore]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between bg-[#05070e] select-none p-3 font-mono text-white overflow-hidden rounded-[20px]">
      {/* Top HUD: Score & Controls */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 z-20">
        <div className="flex items-center gap-4 text-xs font-bold tracking-wider">
          <div className="text-amber-300">
            1UP <span className="text-white text-sm ml-1">{score}</span>
          </div>
          <div className="text-slate-400">
            HIGH <span className="text-white text-sm ml-1">{Math.max(score, highScore)}</span>
          </div>
        </div>

        {/* PAC-MAN Badge + Exit Button */}
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-widest bg-yellow-400/20 text-yellow-300 border border-yellow-400/40 shadow-sm animate-pulse">
            PAC-MAN
          </span>
          <button
            type="button"
            onClick={() => setSoundEnabled(!soundEnabled)}
            className="p-1.5 rounded-lg bg-white/10 hover:bg-white/20 text-slate-300 transition-colors"
            title="Toggle Sound"
          >
            {soundEnabled ? <Volume2 className="w-3.5 h-3.5" /> : <VolumeX className="w-3.5 h-3.5" />}
          </button>
          <button
            type="button"
            onClick={onExit}
            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-colors flex items-center gap-1 text-[11px] font-semibold"
            title="Exit Arcade"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Arcade Maze Canvas */}
      <div className="relative flex-1 w-full flex items-center justify-center max-w-[340px] my-auto">
        <canvas
          ref={canvasRef}
          width={285}
          height={330}
          className="rounded-lg shadow-2xl border border-blue-900/40"
        />

        {/* Game Over Modal */}
        {gameOver && (
          <div className="absolute inset-0 bg-black/85 backdrop-blur-sm flex flex-col items-center justify-center p-4 rounded-lg z-30 space-y-3">
            <h2 className="text-2xl font-black text-rose-500 tracking-wider">GAME OVER</h2>
            <p className="text-xs text-slate-300">Final Score: <strong className="text-yellow-400">{score}</strong></p>
            <div className="flex gap-2 pt-2">
              <button
                type="button"
                onClick={() => {
                  setGameOver(false);
                  setLives(3);
                  setScore(0);
                }}
                className="px-3.5 py-1.5 bg-yellow-400 text-black font-bold text-xs rounded-full hover:bg-yellow-300 transition-all flex items-center gap-1.5 shadow-lg"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Play Again</span>
              </button>
              <button
                type="button"
                onClick={onExit}
                className="px-3.5 py-1.5 bg-white/15 text-white font-semibold text-xs rounded-full hover:bg-white/25 transition-all"
              >
                Return to Water
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Bottom HUD: Remaining Lives & Controls hint */}
      <div className="w-full flex items-center justify-between px-3 py-1 text-[11px] text-slate-400 z-20">
        <div className="flex items-center gap-1.5">
          <span className="text-[10px] uppercase font-bold text-slate-500 mr-1">Lives:</span>
          {Array.from({ length: Math.max(0, lives) }).map((_, i) => (
            <span key={i} className="inline-block w-3.5 h-3.5 rounded-full bg-yellow-400 shadow-sm" />
          ))}
        </div>
        <span className="text-[10px] text-slate-500">Arrow keys / WASD / Swipe</span>
      </div>
    </div>
  );
};

export default PacmanGame;
