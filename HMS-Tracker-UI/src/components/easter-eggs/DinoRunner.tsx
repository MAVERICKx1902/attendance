import React, { useEffect, useRef, useState } from 'react';
import { X, RotateCcw } from 'lucide-react';

export interface DinoRunnerProps {
  onExit: () => void;
}

interface Obstacle {
  x: number;
  type: 'cactus_small' | 'cactus_double' | 'cactus_tall' | 'pterodactyl';
  y: number;
  width: number;
  height: number;
  frame?: number;
}

interface Cloud {
  x: number;
  y: number;
  speed: number;
}

export const DinoRunner: React.FC<DinoRunnerProps> = ({ onExit }) => {
  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(() => {
    return parseInt(localStorage.getItem('attendo_dino_hi') || '0', 10);
  });
  const [gameOver, setGameOver] = useState(false);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    let animId: number;
    let currentScore = 0;
    let isGameOver = false;
    let speed = 6.2;
    let groundOffset = 0;

    // Dino Physics & State
    const GROUND_Y = 195;
    let dino = {
      x: 35,
      y: GROUND_Y,
      width: 24,
      height: 26,
      velY: 0,
      isJumping: false,
      isDucking: false,
      runFrame: 0,
      runTimer: 0
    };

    // Obstacles & Clouds
    let obstacles: Obstacle[] = [];
    let clouds: Cloud[] = [
      { x: 50, y: 35, speed: 0.6 },
      { x: 180, y: 55, speed: 0.4 },
      { x: 310, y: 28, speed: 0.5 }
    ];

    let spawnTimer = 0;
    let lastTime = performance.now();

    const jump = () => {
      if (!dino.isJumping && !isGameOver) {
        dino.velY = -10.2;
        dino.isJumping = true;
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      switch (e.key) {
        case ' ':
        case 'ArrowUp':
        case 'w':
        case 'W':
          e.preventDefault();
          if (isGameOver) {
            restart();
          } else {
            jump();
          }
          break;
        case 'ArrowDown':
        case 's':
        case 'S':
          e.preventDefault();
          if (!dino.isJumping) {
            dino.isDucking = true;
            dino.height = 16;
            dino.width = 30;
          }
          break;
        case 'Escape':
          onExit();
          break;
      }
    };

    const handleKeyUp = (e: KeyboardEvent) => {
      if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
        dino.isDucking = false;
        dino.height = 26;
        dino.width = 24;
      }
    };

    const handleTouchStart = (e: TouchEvent) => {
      if (isGameOver) {
        restart();
      } else {
        jump();
      }
    };

    window.addEventListener('keydown', handleKeyDown);
    window.addEventListener('keyup', handleKeyUp);
    canvas.addEventListener('touchstart', handleTouchStart, { passive: true });

    const restart = () => {
      currentScore = 0;
      setScore(0);
      isGameOver = false;
      setGameOver(false);
      speed = 6.2;
      obstacles = [];
      dino.y = GROUND_Y;
      dino.velY = 0;
      dino.isJumping = false;
      dino.isDucking = false;
      dino.height = 26;
      dino.width = 24;
    };

    // Main 60fps Loop
    const loop = (time: number) => {
      const dt = Math.min((time - lastTime) / 1000, 0.033);
      lastTime = time;

      if (!isGameOver) {
        // Increment Score
        currentScore += 0.15;
        const roundedScore = Math.floor(currentScore);
        setScore(roundedScore);

        // Progressive speed acceleration
        speed = 6.2 + Math.min(6.5, roundedScore * 0.005);

        // Ground scroll
        groundOffset = (groundOffset + speed) % 360;

        // Dino Physics
        if (dino.isJumping) {
          dino.velY += 28.0 * dt; // Gravity
          dino.y += dino.velY;

          if (dino.y >= GROUND_Y) {
            dino.y = GROUND_Y;
            dino.velY = 0;
            dino.isJumping = false;
          }
        }

        // Leg running animation
        dino.runTimer += dt;
        if (dino.runTimer >= 0.08) {
          dino.runTimer = 0;
          dino.runFrame = (dino.runFrame + 1) % 2;
        }

        // Move Clouds
        clouds.forEach(c => {
          c.x -= c.speed;
          if (c.x < -60) c.x = canvas.width + 20;
        });

        // Spawn Obstacles
        spawnTimer += dt;
        const minSpawnTime = Math.max(1.1, 2.2 - speed * 0.08);
        if (spawnTimer >= minSpawnTime) {
          spawnTimer = 0;
          const r = Math.random();
          let obsType: Obstacle['type'] = 'cactus_small';
          let obsH = 22;
          let obsW = 12;
          let obsY = GROUND_Y - obsH + dino.height;

          if (r < 0.35) {
            obsType = 'cactus_small';
            obsW = 12;
            obsH = 22;
            obsY = GROUND_Y - obsH + dino.height;
          } else if (r < 0.65) {
            obsType = 'cactus_double';
            obsW = 22;
            obsH = 24;
            obsY = GROUND_Y - obsH + dino.height;
          } else if (r < 0.82) {
            obsType = 'cactus_tall';
            obsW = 14;
            obsH = 30;
            obsY = GROUND_Y - obsH + dino.height;
          } else if (roundedScore > 80) {
            // Pterodactyl flying at low or mid altitude
            obsType = 'pterodactyl';
            obsW = 24;
            obsH = 16;
            obsY = Math.random() < 0.5 ? GROUND_Y - 8 : GROUND_Y - 26; // low (must duck) or mid
          }

          obstacles.push({
            x: canvas.width + 20,
            y: obsY,
            width: obsW,
            height: obsH,
            type: obsType,
            frame: 0
          });
        }

        // Move Obstacles & Collision Check
        for (let i = obstacles.length - 1; i >= 0; i--) {
          const obs = obstacles[i];
          obs.x -= speed;

          if (obs.type === 'pterodactyl') {
            obs.frame = Math.floor(time / 140) % 2;
          }

          // AABB Collision Detection (with slight forgiveness padding)
          const pad = 3;
          const dinoBox = {
            left: dino.x + pad,
            right: dino.x + dino.width - pad,
            top: dino.y - (dino.height - 24) + pad,
            bottom: dino.y + 24 - pad
          };

          const obsBox = {
            left: obs.x + pad,
            right: obs.x + obs.width - pad,
            top: obs.y + pad,
            bottom: obs.y + obs.height - pad
          };

          if (
            dinoBox.left < obsBox.right &&
            dinoBox.right > obsBox.left &&
            dinoBox.top < obsBox.bottom &&
            dinoBox.bottom > obsBox.top
          ) {
            // Collision!
            isGameOver = true;
            setGameOver(true);
            if (roundedScore > highScore) {
              setHighScore(roundedScore);
              localStorage.setItem('attendo_dino_hi', roundedScore.toString());
            }
          }

          // Remove offscreen obstacles
          if (obs.x < -50) {
            obstacles.splice(i, 1);
          }
        }
      }

      // ================= DRAW CANVAS PASS =================
      ctx.fillStyle = '#0a0d14'; // desert dark night
      ctx.fillRect(0, 0, canvas.width, canvas.height);

      // Clouds
      ctx.fillStyle = '#1e2638';
      clouds.forEach(c => {
        ctx.beginPath();
        ctx.arc(c.x, c.y, 8, 0, Math.PI * 2);
        ctx.arc(c.x + 10, c.y - 4, 11, 0, Math.PI * 2);
        ctx.arc(c.x + 22, c.y, 9, 0, Math.PI * 2);
        ctx.fill();
      });

      // Ground Line with Pebbles
      const groundLevel = GROUND_Y + 24;
      ctx.strokeStyle = '#334155';
      ctx.lineWidth = 1.5;
      ctx.beginPath();
      ctx.moveTo(0, groundLevel);
      ctx.lineTo(canvas.width, groundLevel);
      ctx.stroke();

      // Pebbles
      ctx.fillStyle = '#475569';
      for (let i = 0; i < canvas.width; i += 32) {
        const px = (i - groundOffset + canvas.width * 2) % canvas.width;
        ctx.fillRect(px, groundLevel + 4, 3, 1.5);
        ctx.fillRect(px + 12, groundLevel + 7, 2, 1);
      }

      // Draw Dino (Pixel Style)
      ctx.fillStyle = '#E2E8F0';
      const dx = dino.x;
      const dy = dino.y;

      if (dino.isDucking) {
        // Ducking T-Rex
        ctx.fillRect(dx, dy + 10, 24, 12);
        ctx.fillRect(dx + 20, dy + 12, 10, 8); // head
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(dx + 27, dy + 13, 2, 2); // eye
        ctx.fillStyle = '#E2E8F0';
        // Legs
        if (dino.runFrame === 0) {
          ctx.fillRect(dx + 4, dy + 22, 4, 4);
        } else {
          ctx.fillRect(dx + 16, dy + 22, 4, 4);
        }
      } else {
        // Standing / Running T-Rex
        // Body & Tail
        ctx.fillRect(dx + 4, dy + 4, 14, 14);
        ctx.fillRect(dx, dy + 8, 5, 4); // tail
        // Head
        ctx.fillRect(dx + 12, dy - 6, 12, 12);
        ctx.fillRect(dx + 16, dy - 2, 8, 8); // snout
        ctx.fillStyle = '#0a0d14';
        ctx.fillRect(dx + 20, dy - 4, 2, 2); // eye
        ctx.fillStyle = '#E2E8F0';
        // Arm
        ctx.fillRect(dx + 15, dy + 8, 4, 2);
        // Legs
        if (dino.isJumping) {
          ctx.fillRect(dx + 6, dy + 18, 3, 6);
          ctx.fillRect(dx + 13, dy + 18, 3, 6);
        } else if (dino.runFrame === 0) {
          ctx.fillRect(dx + 6, dy + 18, 3, 6);
          ctx.fillRect(dx + 13, dy + 18, 3, 3);
        } else {
          ctx.fillRect(dx + 6, dy + 18, 3, 3);
          ctx.fillRect(dx + 13, dy + 18, 3, 6);
        }
      }

      // Draw Obstacles
      obstacles.forEach(obs => {
        if (obs.type === 'pterodactyl') {
          // Pterodactyl with animated flapping wings
          ctx.fillStyle = '#94A3B8';
          ctx.fillRect(obs.x + 8, obs.y + 4, 12, 6); // body
          ctx.fillRect(obs.x + 2, obs.y + 6, 6, 3);  // beak
          if (obs.frame === 0) {
            // Wings Up
            ctx.fillRect(obs.x + 10, obs.y - 6, 4, 10);
            ctx.fillRect(obs.x + 14, obs.y - 8, 3, 8);
          } else {
            // Wings Down
            ctx.fillRect(obs.x + 10, obs.y + 8, 4, 10);
            ctx.fillRect(obs.x + 14, obs.y + 10, 3, 8);
          }
        } else {
          // Cactus (Green or Slate)
          ctx.fillStyle = '#10B981';
          ctx.fillRect(obs.x + obs.width / 2 - 2, obs.y, 4, obs.height);
          // Arms
          ctx.fillRect(obs.x, obs.y + 6, 4, 8);
          ctx.fillRect(obs.x, obs.y + 12, obs.width / 2, 3);
          if (obs.type === 'cactus_double') {
            ctx.fillRect(obs.x + obs.width - 4, obs.y + 4, 4, 8);
            ctx.fillRect(obs.x + obs.width / 2, obs.y + 10, obs.width / 2, 3);
          }
        }
      });

      animId = requestAnimationFrame(loop);
    };

    animId = requestAnimationFrame(loop);

    return () => {
      cancelAnimationFrame(animId);
      window.removeEventListener('keydown', handleKeyDown);
      window.removeEventListener('keyup', handleKeyUp);
      canvas.removeEventListener('touchstart', handleTouchStart);
    };
  }, [onExit, highScore]);

  return (
    <div className="relative w-full h-full flex flex-col items-center justify-between bg-[#0a0d14] select-none p-3 font-mono text-white overflow-hidden rounded-[20px]">
      {/* Top HUD */}
      <div className="w-full flex items-center justify-between px-3 py-1.5 z-20">
        <div className="flex items-center gap-4 text-xs font-bold tracking-wider">
          <div className="text-emerald-400">
            SCORE <span className="text-white text-sm ml-1">{score.toString().padStart(5, '0')}</span>
          </div>
          <div className="text-slate-500">
            HI <span className="text-slate-300 text-sm ml-1">{Math.max(score, highScore).toString().padStart(5, '0')}</span>
          </div>
        </div>

        {/* DINO Badge + Exit */}
        <div className="flex items-center gap-2">
          <span className="px-2.5 py-0.5 rounded-full text-[10px] font-extrabold tracking-widest bg-emerald-500/20 text-emerald-300 border border-emerald-500/40 shadow-sm animate-pulse">
            T-REX DINO
          </span>
          <button
            type="button"
            onClick={onExit}
            className="p-1.5 rounded-lg bg-rose-500/20 hover:bg-rose-500/30 text-rose-300 border border-rose-500/30 transition-colors flex items-center gap-1 text-[11px] font-semibold"
            title="Exit Runner"
          >
            <X className="w-3.5 h-3.5" />
            <span>Exit</span>
          </button>
        </div>
      </div>

      {/* Runner Canvas */}
      <div className="relative flex-1 w-full flex items-center justify-center max-w-[340px] my-auto">
        <canvas
          ref={canvasRef}
          width={320}
          height={235}
          className="rounded-lg shadow-2xl border border-slate-800"
        />

        {/* Game Over Overlay */}
        {gameOver && (
          <div className="absolute inset-0 bg-black/80 backdrop-blur-sm flex flex-col items-center justify-center p-4 rounded-lg z-30 space-y-3">
            <h2 className="text-xl font-black text-rose-500 tracking-wider">GAME OVER</h2>
            <p className="text-xs text-slate-300">Score: <strong className="text-emerald-400">{score}</strong></p>
            <div className="flex gap-2 pt-1">
              <button
                type="button"
                onClick={() => {
                  // restart triggered by space/click
                }}
                className="px-3.5 py-1.5 bg-emerald-500 text-black font-bold text-xs rounded-full hover:bg-emerald-400 transition-all flex items-center gap-1.5 shadow-lg"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Space to Restart</span>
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

      {/* Bottom Controls Hint */}
      <div className="w-full flex items-center justify-between px-3 py-1 text-[10px] text-slate-500 z-20">
        <span>Space / Up / Tap = Jump</span>
        <span>Down / S = Duck</span>
      </div>
    </div>
  );
};

export default DinoRunner;
