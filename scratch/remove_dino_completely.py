import re

file_path = "HMS-Tracker-UI/src/components/shared/ModernLiquidLoginForm.tsx"

with open(file_path, "r", encoding="utf-8") as f:
    content = f.read()

# 1. Clean up CSS: remove .liquid-panel.arcade-active, #arcadeCanvas, #arcadeHud
old_css_arcade = """    .liquid-panel.arcade-active {
      cursor: default;
      background: #000000;
    }

    .liquid-panel canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    /* Dino Arcade Canvas smooth fade in / out */
    #arcadeCanvas {
      transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      opacity: 1;
      transform: scale(1);
    }

    #arcadeCanvas.arcade-fading-out {
      opacity: 0 !important;
      transform: scale(0.96) !important;
      pointer-events: none;
    }

    #arcadeHud {
      transition: opacity 0.35s ease;
      opacity: 1;
    }

    #arcadeHud.arcade-fading-out {
      opacity: 0 !important;
      pointer-events: none;
    }

    /* Brand overlay smooth fade */
    #brandOverlay {
      transition: opacity 0.4s cubic-bezier(0.16, 1, 0.3, 1), transform 0.4s cubic-bezier(0.16, 1, 0.3, 1);
      opacity: 1;
      transform: translateY(0);
    }

    #brandOverlay.faded-out {
      opacity: 0 !important;
      transform: translateY(10px) scale(0.97) !important;
      pointer-events: none;
    }"""

new_css_arcade = """    .liquid-panel canvas {
      position: absolute;
      inset: 0;
      width: 100%;
      height: 100%;
      display: block;
    }

    #brandOverlay {
      position: relative;
      z-index: 10;
      display: flex;
      flex-direction: column;
      align-items: center;
      pointer-events: none;
      transition: transform 0.2s ease-out;
    }"""

assert old_css_arcade in content, "old_css_arcade not found"
content = content.replace(old_css_arcade, new_css_arcade, 1)

# 2. Clean up HTML: remove #arcadeCanvas and #arcadeHud
old_html_arcade = """      <!-- Playable Arcade Canvas (Hidden until 'dino123' cheat code is typed) -->
      <canvas id="arcadeCanvas" class="hidden z-20"></canvas>

      <!-- Arcade HUD Controls -->
      <div id="arcadeHud" class="hidden absolute top-3.5 right-3.5 z-30 flex items-center gap-2 select-none">
        <span id="arcadeBadge" class="px-2.5 py-1 rounded-full text-[10px] font-mono font-semibold tracking-wider uppercase bg-black/80 text-white border border-white/20 backdrop-blur-md shadow-lg">
          CHROME DINO
        </span>
        <button
          type="button"
          id="hudExitDinoBtn"
          title="Type dino123 or Esc to return to liquid optical water"
          class="px-2.5 py-1 rounded-full text-[10px] font-mono bg-black/80 hover:bg-white/20 text-amber-300 border border-amber-400/30 hover:border-amber-400/80 backdrop-blur-md shadow-lg transition-all cursor-pointer flex items-center gap-1.5 active:scale-95"
        >
          <span>Type dino123</span>
          <span class="text-white/60 hover:text-white font-bold">✕</span>
        </button>
      </div>"""

assert old_html_arcade in content, "old_html_arcade not found"
content = content.replace(old_html_arcade, "", 1)

# 3. Clean up JS: Remove section 3 (arcade & dino engine) from script
arcade_pattern = re.compile(
    r'\s*// =========================================================================\s*'
    r'// 3\. PLAYABLE ARCADE GAMES INSIDE LEFT PANEL.*?'
    r'(?=\s*// =========================================================================\s*// 4\. KEYBOARD CHEAT-CODE LISTENER)',
    re.DOTALL
)
match_arcade = arcade_pattern.search(content)
assert match_arcade is not None, "arcade block not found in JS"
content = content[:match_arcade.start()] + "\n\n" + content[match_arcade.end():]

# 4. Clean up Keydown listener: remove dino, arrow/space intercepts, and simplify to cheat codes (red, blue, green)
old_keydown = """      // =========================================================================
      // 4. KEYBOARD CHEAT-CODE LISTENER ('red', 'blue', 'green', 'dino123')
      // =========================================================================
      let cheatBuffer = '';

      window.addEventListener('keydown', (e) => {
        // If Escape key is pressed anywhere while Dino is active, exit gracefully with fade!
        if (activeArcadeGame && e.key === 'Escape') {
          exitArcadeMode();
          return;
        }

        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        const isTypingInInput = activeTag === 'input' || activeTag === 'textarea';

        // Arcade gameplay controls when Dino runner is running
        if (activeArcadeGame && !isTypingInInput) {
          if (activeArcadeGame === 'dino' && dinoState) {
            // Jump or Duck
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

        // Collect letters for cheats
        if (e.key && e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
          cheatBuffer = (cheatBuffer + e.key.toLowerCase()).slice(-16);

          if (cheatBuffer.endsWith('dino123') || (activeArcadeGame && cheatBuffer.endsWith('dino'))) {
            // Typing dino123 (or dino while active) toggles the game on / off!
            if (activeArcadeGame === 'dino') {
              exitArcadeMode();
            } else if (!isTypingInInput) {
              activateArcadeMode('dino');
            }
            cheatBuffer = '';
            return;
          }

          if (isTypingInInput) return;

          if (cheatBuffer.endsWith('blue')) {
            applyColorPalette(PRESET_THEMES[1], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('red') || cheatBuffer.endsWith('wine')) {
            applyColorPalette(PRESET_THEMES[0], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('green') || cheatBuffer.endsWith('emerald')) {
            applyColorPalette(PRESET_THEMES[2], true);
            cheatBuffer = '';
          } else if (cheatBuffer.endsWith('water') || cheatBuffer.endsWith('liquid') || cheatBuffer.endsWith('exit')) {
            if (activeArcadeGame) exitArcadeMode();
            cheatBuffer = '';
          }
        }
      });

      window.addEventListener('keyup', (e) => {
        if (activeArcadeGame === 'dino' && dinoState && (e.key === 'ArrowDown' || e.key === 's' || e.key === 'S')) {
          dinoState.isDucking = false;
        }
      });"""

new_keydown = """      // =========================================================================
      // 3. KEYBOARD CHEAT-CODE LISTENER ('red', 'blue', 'green')
      // =========================================================================
      let cheatBuffer = '';

      window.addEventListener('keydown', (e) => {
        const activeTag = document.activeElement ? document.activeElement.tagName.toLowerCase() : '';
        const isTypingInInput = activeTag === 'input' || activeTag === 'textarea';
        if (isTypingInInput) return;

        if (e.key && e.key.length === 1 && /[a-zA-Z0-9]/.test(e.key)) {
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
          }
        }
      });"""

assert old_keydown in content, "old_keydown not found"
content = content.replace(old_keydown, new_keydown, 1)

# 5. Remove `if (!activeArcadeGame)` checks in theme switch and login execution
old_switch_check = """          if (!activeArcadeGame) {
            triggerCapillarySplash(0.5, 0.5, 0.9);
          }"""
new_switch_check = """          triggerCapillarySplash(0.5, 0.5, 0.9);"""
assert old_switch_check in content, "old_switch_check not found"
content = content.replace(old_switch_check, new_switch_check, 1)

old_login_check = """        if (!activeArcadeGame) {
          triggerCapillarySplash(0.5, 0.5, 1.25);
        }"""
new_login_check = """        triggerCapillarySplash(0.5, 0.5, 1.25);"""
assert old_login_check in content, "old_login_check not found"
content = content.replace(old_login_check, new_login_check, 1)

# 6. Clean up window helpers and cleanupEngine
old_helpers = """      window.__triggerCapillarySplash = triggerCapillarySplash;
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
      };




      cleanupEngine = () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        if (arcadeLoopId) cancelAnimationFrame(arcadeLoopId);
        if (audioCtx) {
          try { audioCtx.close(); } catch (_) {}
        }
        delete window.__triggerCapillarySplash;
        delete window.__applyCanvasTheme;
        delete window.__applyCustomTint;
        delete window.__showCanvasToast;
        delete window.__activateArcadeMode;
        delete window.__exitArcadeMode;
        delete window.__isDinoActive;
        delete window.__setWaterAmbience;
      };"""

new_helpers = """      window.__triggerCapillarySplash = triggerCapillarySplash;
      window.__applyCanvasTheme = (themeId) => {
        const t = PRESET_THEMES.find(p => p.id === themeId);
        if (t) applyColorPalette(t, true);
      };
      window.__applyCustomTint = (hex) => {
        applyColorPalette(buildWaterPaletteFromHex(hex), false);
      };
      window.__showCanvasToast = showToast;
      window.__setWaterAmbience = (mode) => {
        ambienceMode = mode;
        if (mode !== 'calm') triggerCapillarySplash(0.5, 0.5, 0.95);
      };

      cleanupEngine = () => {
        if (animationFrameId) cancelAnimationFrame(animationFrameId);
        delete window.__triggerCapillarySplash;
        delete window.__applyCanvasTheme;
        delete window.__applyCustomTint;
        delete window.__showCanvasToast;
        delete window.__setWaterAmbience;
      };"""

assert old_helpers in content, "old_helpers not found"
content = content.replace(old_helpers, new_helpers, 1)

# 7. Update React Popover Themes tab: remove Dino Runner button, keep clean Liquid Water Effects
old_popover_arcade = """                {/* Arcade & Cheats */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <div className="text-[10.5px] font-medium mb-1.5 opacity-80">
                    Arcade & Cheat Modes
                  </div>
                  <div className="flex flex-wrap gap-1.5 text-[10px] font-mono">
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
                  </div>
                </div>"""

new_popover_arcade = """                {/* Liquid Water Interactive Actions */}
                <div className="pt-2 border-t border-white/10 [.theme-light_&]:border-black/10">
                  <div className="text-[10.5px] font-medium mb-1.5 opacity-80">
                    Water Surface Ripple
                  </div>
                  <button
                    type="button"
                    onClick={() => {
                      window.__triggerCapillarySplash?.(0.5, 0.5, 1.3);
                      window.__showCanvasToast?.('Raindrop dropped onto liquid mirror');
                    }}
                    className="w-full py-2 px-3 rounded-xl bg-white/10 hover:bg-white/20 text-white font-medium text-xs transition-colors flex items-center justify-center gap-2"
                  >
                    <span>💧</span>
                    <span>Drop Ambient Raindrop</span>
                  </button>
                </div>"""

assert old_popover_arcade in content, "old_popover_arcade not found"
content = content.replace(old_popover_arcade, new_popover_arcade, 1)

with open(file_path, "w", encoding="utf-8") as f:
    f.write(content)

print("Dino123 game and all arcade code removed successfully!")
