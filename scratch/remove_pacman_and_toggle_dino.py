import re

file_path = "HMS-Tracker-UI/src/components/shared/ModernLiquidLoginForm.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Update HTML Arcade HUD: remove exitArcadeBtn and update text to 'Type dino123 to exit'
old_hud = """      <!-- Arcade HUD Controls (Exit back to water) -->
      <div id="arcadeHud" class="hidden absolute top-3.5 right-3.5 z-30 flex items-center gap-1.5">
        <span id="arcadeBadge" class="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold tracking-wider uppercase bg-black/75 text-white border border-white/20 backdrop-blur-md">
          PAC-MAN
        </span>
        <button
          type="button"
          id="exitArcadeBtn"
          title="Return to Liquid Water (or type 'water')"
          class="px-2.5 py-1 rounded-full text-[10px] font-medium bg-black/75 hover:bg-white/20 text-white/90 border border-white/20 backdrop-blur-md transition-colors cursor-pointer"
        >
          Exit
        </button>
      </div>"""

new_hud = """      <!-- Arcade HUD Controls -->
      <div id="arcadeHud" class="hidden absolute top-3.5 right-3.5 z-30 flex items-center gap-1.5 pointer-events-none select-none">
        <span id="arcadeBadge" class="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold tracking-wider uppercase bg-black/75 text-white border border-white/20 backdrop-blur-md">
          CHROME DINO
        </span>
        <span class="px-2.5 py-1 rounded-full text-[10px] font-mono bg-black/75 text-amber-300 border border-white/20 backdrop-blur-md">
          Type dino123 to exit
        </span>
      </div>"""

assert old_hud in content, "old_hud not found"
content = content.replace(old_hud, new_hud, 1)

# 2. Update PAC-MAN engine section: remove lines 1794-2115 (from `// --- 3A. GOOGLE DOODLE PAC-MAN ENGINE ---` to before `// --- 3B. CHROME DINO RUNNER ENGINE`)
pacman_pattern = re.compile(
    r'\s*// --- 3A\. GOOGLE DOODLE PAC-MAN ENGINE ---.*?'
    r'(?=\s*// --- 3B\. CHROME DINO RUNNER ENGINE)',
    re.DOTALL
)
match_pacman = pacman_pattern.search(content)
assert match_pacman is not None, "pacman block not found"
content = content[:match_pacman.start()] + "\n\n" + content[match_pacman.end():]

# 3. Update arcade loop to only draw dino:
old_loop_check = """        if (activeArcadeGame === 'pacman') {
          stepPacMan(dt, nowSec);
          drawPacMan(rect.width, rect.height, nowSec);
        } else if (activeArcadeGame === 'dino') {
          stepDino(dt, rect.width);
          drawDino(rect.width, rect.height, nowSec);
        }"""
new_loop_check = """        if (activeArcadeGame === 'dino') {
          stepDino(dt, rect.width);
          drawDino(rect.width, rect.height, nowSec);
        }"""
assert old_loop_check in content, "old_loop_check not found"
content = content.replace(old_loop_check, new_loop_check, 1)

# 4. Update activateArcadeMode and exitArcadeMode
old_activate = """      function activateArcadeMode(mode) {
        activeArcadeGame = mode;
        lastArcadeFrameTime = performance.now();
        liquidPanel.classList.add('arcade-active');
        brandOverlay.classList.add('hidden');
        arcadeCanvas.classList.remove('hidden');
        arcadeHud.classList.remove('hidden');

        if (mode === 'pacman') {
          arcadeBadge.textContent = 'GOOGLE PAC-MAN';
          resetPacManGame(false);
          showToast('Cheat code pac123: Google Pac-Man activated!');
        } else if (mode === 'dino') {
          arcadeBadge.textContent = 'CHROME DINO';
          resetDinoGame();
          showToast('Cheat code dino123: Chrome Dino Runner activated!');
        }

        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        arcadeLoopId = requestAnimationFrame(runArcadeLoop);
      }

      function exitArcadeMode() {
        if (!activeArcadeGame) return;
        activeArcadeGame = null;
        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        liquidPanel.classList.remove('arcade-active');
        arcadeCanvas.classList.add('hidden');
        arcadeHud.classList.add('hidden');
        brandOverlay.classList.remove('hidden');
        triggerCapillarySplash(0.5, 0.5, 1.2);
        showToast('Returned to optical liquid surface');
      }

      exitArcadeBtn.addEventListener('click', exitArcadeMode);

      // Touch / Tap Controls on Arcade Canvas
      let touchStart = null;
      arcadeCanvas.addEventListener('pointerdown', (e) => {
        touchStart = { x: e.clientX, y: e.clientY };
        if (activeArcadeGame === 'pacman' && pacState && pacState.gameOver) {
          resetPacManGame(false);
        } else if (activeArcadeGame === 'dino') {
          dinoJump();
        }
      });

      arcadeCanvas.addEventListener('pointerup', (e) => {
        if (activeArcadeGame === 'pacman' && pacState && touchStart) {
          const dx = e.clientX - touchStart.x;
          const dy = e.clientY - touchStart.y;
          if (Math.hypot(dx, dy) > 18) {
            if (Math.abs(dx) > Math.abs(dy)) {
              pacState.pacman.nextDir = { x: dx > 0 ? 1 : -1, y: 0 };
            } else {
              pacState.pacman.nextDir = { x: 0, y: dy > 0 ? 1 : -1 };
            }
          }
        }
        touchStart = null;
      });"""

new_activate = """      function activateArcadeMode(mode = 'dino') {
        activeArcadeGame = 'dino';
        lastArcadeFrameTime = performance.now();
        liquidPanel.classList.add('arcade-active');
        brandOverlay.classList.add('hidden');
        arcadeCanvas.classList.remove('hidden');
        arcadeHud.classList.remove('hidden');
        arcadeBadge.textContent = 'CHROME DINO';
        resetDinoGame();
        showToast('Chrome Dino Runner active! Type dino123 again to exit.');

        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        arcadeLoopId = requestAnimationFrame(runArcadeLoop);
      }

      function exitArcadeMode() {
        if (!activeArcadeGame) return;
        activeArcadeGame = null;
        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        liquidPanel.classList.remove('arcade-active');
        arcadeCanvas.classList.add('hidden');
        arcadeHud.classList.add('hidden');
        brandOverlay.classList.remove('hidden');
        triggerCapillarySplash(0.5, 0.5, 1.2);
        showToast('Returned to optical liquid surface');
      }

      if (exitArcadeBtn) {
        exitArcadeBtn.addEventListener('click', exitArcadeMode);
      }

      // Touch / Tap Controls on Arcade Canvas for Dino Jump
      arcadeCanvas.addEventListener('pointerdown', () => {
        if (activeArcadeGame === 'dino') {
          dinoJump();
        }
      });"""

assert old_activate in content, "old_activate not found"
content = content.replace(old_activate, new_activate, 1)

# 5. Update keydown listener: remove pacman, and enable typing dino123 to toggle off!
old_keydown = """        // Arcade gameplay controls when an Easter-egg game is running
        if (activeArcadeGame && !isTypingInInput) {
          if (e.key === 'Escape') {
            exitArcadeMode();
            return;
          }
          if (activeArcadeGame === 'pacman' && pacState) {
            if (['ArrowUp', 'ArrowDown', 'ArrowLeft', 'ArrowRight', ' '].includes(e.key)) {
              e.preventDefault();
            }
            if (pacState.gameOver && e.key === ' ') {
              resetPacManGame(false);
              return;
            }
            if (e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') pacState.pacman.nextDir = { x: 0, y: -1 };
            else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') pacState.pacman.nextDir = { x: 0, y: 1 };
            else if (e.key === 'ArrowLeft' || e.key === 'a' || e.key === 'A') pacState.pacman.nextDir = { x: -1, y: 0 };
            else if (e.key === 'ArrowRight' || e.key === 'd' || e.key === 'D') pacState.pacman.nextDir = { x: 1, y: 0 };
          } else if (activeArcadeGame === 'dino' && dinoState) {
            if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
              e.preventDefault();
            }
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
              dinoJump();
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
              dinoState.isDucking = true;
            }
          }
        }

        // Ignore cheat codes while user is typing email or password
        if (isTypingInInput) return;

        if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
          cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-16);

          if (cheatBuffer.endsWith('blue')) {
            applyColorPalette(PRESET_THEMES[1], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('red') || cheatBuffer.endsWith('wine')) {
            applyColorPalette(PRESET_THEMES[0], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('green') || cheatBuffer.endsWith('emerald')) {
            applyColorPalette(PRESET_THEMES[2], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('pac123')) {
            activateArcadeMode('pacman');
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('dino123')) {
            activateArcadeMode('dino');
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('water') || cheatBuffer.endsWith('liquid')) {
            exitArcadeMode();
            cheatBuffer = '';
          }
        }"""

new_keydown = """        // Arcade gameplay controls when Dino runner is running
        if (activeArcadeGame && !isTypingInInput) {
          if (e.key === 'Escape') {
            exitArcadeMode();
            return;
          }
          if (activeArcadeGame === 'dino' && dinoState) {
            // Check for jump / duck
            if (['ArrowUp', 'ArrowDown', ' '].includes(e.key)) {
              e.preventDefault();
            }
            if (e.key === ' ' || e.key === 'ArrowUp' || e.key === 'w' || e.key === 'W') {
              dinoJump();
            } else if (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S') {
              dinoState.isDucking = true;
            }
          }
        }

        // Ignore cheat codes while user is typing in form inputs
        if (isTypingInInput) return;

        if (e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
          cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-16);

          if (cheatBuffer.endsWith('blue')) {
            applyColorPalette(PRESET_THEMES[1], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('red') || cheatBuffer.endsWith('wine')) {
            applyColorPalette(PRESET_THEMES[0], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('green') || cheatBuffer.endsWith('emerald')) {
            applyColorPalette(PRESET_THEMES[2], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('dino123')) {
            // Typing dino123 toggles the game on and off!
            if (activeArcadeGame === 'dino') {
              exitArcadeMode();
            } else {
              activateArcadeMode('dino');
            }
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('water') || cheatBuffer.endsWith('liquid') || cheatBuffer.endsWith('exit')) {
            exitArcadeMode();
            cheatBuffer = '';
          }
        }"""

assert old_keydown in content, "old_keydown not found"
content = content.replace(old_keydown, new_keydown, 1)

# 6. Update exposed helpers on window:
old_window_helpers = """      window.__triggerCapillarySplash = triggerCapillarySplash;
      window.__applyCanvasTheme = (themeId) => {
        const t = PRESET_THEMES.find(p => p.id === themeId);
        if (t) applyColorPalette(t, true);
      };
      window.__applyCustomTint = (hex) => {
        applyColorPalette(buildWaterPaletteFromHex(hex), false);
      };
      window.__showCanvasToast = showToast;
      window.__activateArcadeMode = activateArcadeMode;
      window.__setWaterAmbience = (mode) => {
        ambienceMode = mode;
        if (mode !== 'calm') triggerCapillarySplash(0.5, 0.5, 0.95);
      };"""

new_window_helpers = """      window.__triggerCapillarySplash = triggerCapillarySplash;
      window.__applyCanvasTheme = (themeId) => {
        const t = PRESET_THEMES.find(p => p.id === themeId);
        if (t) applyColorPalette(t, true);
      };
      window.__applyCustomTint = (hex) => {
        applyColorPalette(buildWaterPaletteFromHex(hex), false);
      };
      window.__showCanvasToast = showToast;
      window.__activateArcadeMode = activateArcadeMode;
      window.__exitArcadeMode = exitArcadeMode;
      window.__isDinoActive = () => activeArcadeGame === 'dino';
      window.__setWaterAmbience = (mode) => {
        ambienceMode = mode;
        if (mode !== 'calm') triggerCapillarySplash(0.5, 0.5, 0.95);
      };"""

assert old_window_helpers in content, "old_window_helpers not found"
content = content.replace(old_window_helpers, new_window_helpers, 1)

# 7. Update cleanupEngine
old_cleanup = """        delete window.__triggerCapillarySplash;
        delete window.__applyCanvasTheme;
        delete window.__applyCustomTint;
        delete window.__showCanvasToast;
        delete window.__activateArcadeMode;
        delete window.__setWaterAmbience;"""

new_cleanup = """        delete window.__triggerCapillarySplash;
        delete window.__applyCanvasTheme;
        delete window.__applyCustomTint;
        delete window.__showCanvasToast;
        delete window.__activateArcadeMode;
        delete window.__exitArcadeMode;
        delete window.__isDinoActive;
        delete window.__setWaterAmbience;"""

assert old_cleanup in content, "old_cleanup not found"
content = content.replace(old_cleanup, new_cleanup, 1)

# 8. Update React Popover (Themes tab): remove pac123 button and update dino123 button
old_popover_buttons = """                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => window.__activateArcadeMode?.('pacman')}
                      className="px-2 py-1 rounded bg-amber-950/70 border border-amber-700/60 text-amber-300 hover:bg-amber-900 transition-colors"
                    >
                      🕹️ PAC-MAN (pac123)
                    </button>
                    <button
                      type="button"
                      onClick={() => window.__activateArcadeMode?.('dino')}
                      className="px-2 py-1 rounded bg-stone-800 border border-stone-600 text-stone-200 hover:bg-stone-700 transition-colors"
                    >
                      🦖 Dino Runner (dino123)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        window.__triggerCapillarySplash?.(0.5, 0.5, 1.3);
                        window.__showCanvasToast?.('Raindrop dropped onto liquid mirror');
                      }}
                      className="px-2 py-1 rounded bg-white/10 hover:bg-white/20 text-white transition-colors"
                    >
                      💧 Drop Raindrop
                    </button>
                  </div>"""

new_popover_buttons = """                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
                    <button
                      type="button"
                      onClick={() => {
                        if (window.__isDinoActive?.()) {
                          window.__exitArcadeMode?.();
                        } else {
                          window.__activateArcadeMode?.('dino');
                        }
                      }}
                      className="px-2.5 py-1 rounded-lg bg-stone-800 hover:bg-stone-700 border border-stone-600 text-stone-200 transition-colors flex items-center gap-1.5"
                    >
                      🦖 Dino Runner (dino123)
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        window.__triggerCapillarySplash?.(0.5, 0.5, 1.3);
                        window.__showCanvasToast?.('Raindrop dropped onto liquid mirror');
                      }}
                      className="px-2.5 py-1 rounded-lg bg-white/10 hover:bg-white/20 text-white transition-colors flex items-center gap-1.5"
                    >
                      💧 Drop Raindrop
                    </button>
                  </div>"""

assert old_popover_buttons in content, "old_popover_buttons not found"
content = content.replace(old_popover_buttons, new_popover_buttons, 1)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("PAC-MAN removed and Dino123 toggle configured successfully!")
